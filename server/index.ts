import type { ServerWebSocket } from 'bun';
import {
  MAX_PLAYERS,
  PROTOCOL,
  MOVE_SPEED,
  SEAT_HUES,
  SNAPSHOT_HZ,
  clampToWorld,
  HOME_PARTY,
  cleanName, cleanLook, cleanParty, isToken, type Look,
  type ClientMessage,
  type PlayerState,
  type ServerMessage,
} from '../shared/protocol.ts';

// 5198 while developing; the stable copy for playtesting runs its own server on 5200.
const PORT = Number(process.env.GAME_PORT) || 5198;

interface Seat {
  id: number;
  joined: boolean;
  /** The protocol version the client joined with. */
  version: number;
  /** The party's world this player is in. Players in different parties never see each other. */
  room: string;
  lastMove: number;
}

const players = new Map<number, PlayerState>();
const sockets = new Set<ServerWebSocket<Seat>>();
let nextId = 1;

function send(ws: ServerWebSocket<Seat>, message: ServerMessage): void {
  ws.send(JSON.stringify(message));
}

function parse(raw: string | Buffer): ClientMessage | null {
  try {
    const data: unknown = JSON.parse(String(raw));
    if (typeof data !== 'object' || data === null) return null;
    const m = data as Record<string, unknown>;
    // A page from before parties existed names none: it belongs to the home party, as everyone did then.
    if (m.t === 'join') return { t: 'join', name: cleanName(m.name), look: cleanLook(m.look), v: typeof m.v === 'number' ? m.v : 1, room: 'room' in m ? cleanParty(m.room) : HOME_PARTY };
    if (m.t === 'move') {
      const { x, z, ry } = m;
      if (typeof x !== 'number' || typeof z !== 'number' || typeof ry !== 'number') return null;
      if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(ry)) return null;
      // The height of a jump is only for show; it is kept within what a jump can reach.
      const y = typeof m.y === 'number' && Number.isFinite(m.y) ? Math.min(Math.max(m.y, 0), 2) : 0;
      // Health and level are shown to the others as they are told; they decide nothing on the server.
      const within = (value: unknown, low: number, high: number, fallback: number): number =>
        typeof value === 'number' && Number.isFinite(value) ? Math.min(Math.max(value, low), high) : fallback;
      return { t: 'move', x, z, ry, moving: m.moving === true, y, hp: within(m.hp, 0, 1, 1), level: Math.round(within(m.level, 1, 99, 1)) };
    }
    if (m.t === 'step' && isToken(m.ware) && isToken(m.id)) return { t: 'step', ware: m.ware, id: m.id };
    if (m.t === 'take' && isToken(m.quest)) return { t: 'take', quest: m.quest };
    if (m.t === 'hit' && Number.isInteger(m.foe) && typeof m.amount === 'number' && Number.isFinite(m.amount)) return { t: 'hit', foe: m.foe as number, amount: m.amount };
    if (m.t === 'act' && isToken(m.kind)) return { t: 'act', kind: m.kind, foe: Number.isInteger(m.foe) ? (m.foe as number) : undefined, skill: isToken(m.skill) ? m.skill : undefined };
    if (m.t === 'foes' && Array.isArray(m.list) && m.list.length <= 64) {
      const rows = m.list.filter((row): row is number[] => Array.isArray(row) && row.length <= 12 && row.every((n) => typeof n === 'number' && Number.isFinite(n)));
      if (rows.length === m.list.length) return { t: 'foes', list: rows };
    }
  } catch {
    // not JSON: ignored like any other unknown message
  }
  return null;
}

/** The players of one party's world. */
function party(room: string): PlayerState[] {
  return [...sockets].filter((ws) => ws.data.joined && ws.data.room === room).flatMap((ws) => players.get(ws.data.id) ?? []);
}

function join(ws: ServerWebSocket<Seat>, name: string, look: Look, wanted: string): void {
  if (ws.data.joined) return;
  // No party named: a world of one's own.
  const room = wanted.toLowerCase() || `solo-${ws.data.id}`;
  const there = party(room);
  if (there.length >= MAX_PLAYERS) {
    send(ws, { t: 'full' });
    ws.close();
    return;
  }
  const taken = new Set(there.map((p) => p.hue));
  const hue = SEAT_HUES.find((h) => !taken.has(h)) ?? SEAT_HUES[0];
  const angle = Math.random() * Math.PI * 2;
  players.set(ws.data.id, {
    id: ws.data.id,
    look,
    name: name || `Wanderer ${ws.data.id}`,
    hue,
    x: Math.sin(angle) * 3,
    z: 9 + Math.cos(angle) * 3,
    ry: Math.PI,
    moving: false,
    y: 0,
    hp: 1,
    level: 1,
  });
  ws.data.joined = true;
  ws.data.room = room;
  ws.data.lastMove = performance.now();
  send(ws, { t: 'welcome', id: ws.data.id });
}

function move(ws: ServerWebSocket<Seat>, m: Extract<ClientMessage, { t: 'move' }>): void {
  const player = players.get(ws.data.id);
  if (!player) return;
  const now = performance.now();
  const seconds = Math.min((now - ws.data.lastMove) / 1000, 1);
  ws.data.lastMove = now;
  const [x, z] = clampToWorld(m.x, m.z);
  // A step longer than the walking speed allows is dropped, so nobody teleports.
  const allowed = MOVE_SPEED * seconds * 1.5 + 0.5;
  if (Math.hypot(x - player.x, z - player.z) <= allowed) {
    player.x = x;
    player.z = z;
  }
  player.ry = m.ry;
  player.moving = m.moving;
  player.y = m.y;
  player.hp = m.hp;
  player.level = m.level;
}

Bun.serve<Seat>({
  port: PORT,
  // At home only Vite talks to this port; the other devices in the Wi-Fi reach it through Vite's proxy.
  // On the hosted copy it runs in a container of its own and the proxy in front of it reaches it from outside.
  hostname: process.env.GAME_HOST || '127.0.0.1',
  fetch(request, server) {
    // `/ws` at home, `/glowmere/ws` behind the hosted copy's proxy.
    if (new URL(request.url).pathname.endsWith('/ws') && server.upgrade(request, { data: { id: nextId++, joined: false, version: 1, room: '', lastMove: 0 } })) {
      return undefined;
    }
    return new Response('Glowmere game server', { status: 200 });
  },
  websocket: {
    maxPayloadLength: 8192,
    open(ws) {
      sockets.add(ws);
    },
    message(ws, raw) {
      const m = parse(raw);
      if (!m) return;
      if (m.t === 'join') {
        ws.data.version = m.v ?? 1;
        join(ws, m.name, m.look, m.room ?? '');
      }
      else if (m.t === 'move') move(ws, m);
      else if (ws.data.joined) {
        // A quest step or a quest taken is passed on to everyone else; each game decides whether it counts there.
        // Quest steps, quests taken, the creatures' state and hits on them are passed on as they are; each game decides what they mean there.
        const told: ServerMessage = { ...m, from: ws.data.id };
        // The creatures' state and hits are newer than quest sharing: a page that was not reloaded would not understand them.
        const needs = m.t === 'step' || m.t === 'take' ? 1 : PROTOCOL;
        for (const other of sockets) if (other !== ws && other.data.joined && other.data.room === ws.data.room && other.data.version >= needs) send(other, told);
      }
    },
    close(ws) {
      sockets.delete(ws);
      players.delete(ws.data.id);
    },
  },
});

setInterval(() => {
  if (sockets.size === 0) return;
  // Each party's world is told about its own players only.
  const states = new Map<string, string>();
  for (const ws of sockets) {
    if (!ws.data.joined) continue;
    const room = ws.data.room;
    if (!states.has(room)) states.set(room, JSON.stringify({ t: 'state', players: party(room) } satisfies ServerMessage));
    ws.send(states.get(room) as string);
  }
}, 1000 / SNAPSHOT_HZ);

console.log(`Glowmere server on 127.0.0.1:${PORT}`);
