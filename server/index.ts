import type { ServerWebSocket } from 'bun';
import {
  MAX_PLAYERS,
  PROTOCOL,
  MOVE_SPEED,
  SEAT_HUES,
  SNAPSHOT_HZ,
  clampToWorld,
  PARTY_SIZE,
  cleanName, cleanLook, isGear, isToken, type Look,
  type ClientMessage,
  type PlayerState,
  type ServerMessage,
} from '../shared/protocol.ts';
import { openStore } from './store.ts';

// 5198 while developing; the stable copy for playtesting runs its own server on 5200.
const PORT = Number(process.env.GAME_PORT) || 5198;
// Each copy keeps its own characters, so trying things out never touches the ones that are played.
const store = openStore(process.env.GAME_DB || `${import.meta.dir}/../data/glowmere-${PORT}.sqlite`);

interface Seat {
  id: number;
  joined: boolean;
  /** The protocol version the client joined with. */
  version: number;
  /** The players who have asked this one into their party and not been answered yet. */
  asked: Set<number>;
  /** How many steps in a row were refused as too long. */
  refused: number;
  /** The token the character joined with; the party it was in is remembered under it. */
  key: string;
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
    if (m.t === 'join') {
      const spot = (n: unknown): number | undefined => (typeof n === 'number' && Number.isFinite(n) ? n : undefined);
      return { t: 'join', name: cleanName(m.name), look: cleanLook(m.look), v: typeof m.v === 'number' ? m.v : 1, key: isToken(m.key) ? m.key : undefined, x: spot(m.x), z: spot(m.z) };
    }
    // A character to keep or to fetch: the store looks at every part of it itself.
    if (m.t === 'keep' && (m.op === 'register' || m.op === 'login' || m.op === 'save' || m.op === 'overview') && typeof m.user === 'string' && typeof m.pin === 'string') {
      return { t: 'keep', op: m.op, user: m.user, pin: m.pin, name: typeof m.name === 'string' ? m.name : undefined, look: m.look as Look | undefined, state: m.state as Record<string, string> | undefined, rev: typeof m.rev === 'number' ? m.rev : undefined };
    }
    if (m.t === 'invite' && Number.isInteger(m.to)) return { t: 'invite', to: m.to as number };
    if (m.t === 'accept' && Number.isInteger(m.from)) return { t: 'accept', from: m.from as number };
    if (m.t === 'leave') return { t: 'leave' };
    if (m.t === 'give' && Number.isInteger(m.to) && isToken(m.item)) return { t: 'give', to: m.to as number, item: m.item, back: m.back === true };
    if (m.t === 'move') {
      const { x, z, ry } = m;
      if (typeof x !== 'number' || typeof z !== 'number' || typeof ry !== 'number') return null;
      if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(ry)) return null;
      // The height of a jump is only for show; it is kept within what a jump can reach.
      const y = typeof m.y === 'number' && Number.isFinite(m.y) ? Math.min(Math.max(m.y, 0), 2) : 0;
      // Health and level are shown to the others as they are told; they decide nothing on the server.
      const within = (value: unknown, low: number, high: number, fallback: number): number =>
        typeof value === 'number' && Number.isFinite(value) ? Math.min(Math.max(value, low), high) : fallback;
      return { t: 'move', x, z, ry, moving: m.moving === true, y, hp: within(m.hp, 0, 1, 1), level: Math.round(within(m.level, 1, 99, 1)), gear: isGear(m.gear) ? m.gear : undefined };
    }
    if (m.t === 'step' && isToken(m.ware) && isToken(m.id)) return { t: 'step', ware: m.ware, id: m.id };
    if (m.t === 'take' && isToken(m.quest)) return { t: 'take', quest: m.quest };
    if (m.t === 'hit' && Number.isInteger(m.foe) && typeof m.amount === 'number' && Number.isFinite(m.amount)) return { t: 'hit', foe: m.foe as number, amount: m.amount };
    if (m.t === 'act' && isToken(m.kind)) return { t: 'act', kind: m.kind, foe: Number.isInteger(m.foe) ? (m.foe as number) : undefined, skill: isToken(m.skill) ? m.skill : undefined, amount: typeof m.amount === 'number' && Number.isFinite(m.amount) ? Math.min(Math.max(m.amount, 0), 2000) : undefined };
    if (m.t === 'foes' && Array.isArray(m.list) && m.list.length <= 80) {
      const rows = m.list.filter((row): row is number[] => Array.isArray(row) && row.length <= 12 && row.every((n) => typeof n === 'number' && Number.isFinite(n)));
      if (rows.length === m.list.length) return { t: 'foes', list: rows };
    }
  } catch {
    // not JSON: ignored like any other unknown message
  }
  return null;
}

/**
 * Parties. Everyone shares the one world, but nobody is in a party by joining: one player asks another,
 * the other says yes. Quests are shared within a party only.
 */
let nextParty = 1;
/** Which party each character was in, by its token, for as long as the server runs: a reload brings a player back into it. */
const remembered = new Map<string, number>();
const keyOf = (id: number): string => [...sockets].find((ws) => ws.data.id === id)?.data.key ?? '';
const members = (party: number): PlayerState[] => [...players.values()].filter((p) => p.party === party);

function invite(ws: ServerWebSocket<Seat>, to: number): void {
  const me = players.get(ws.data.id);
  const target = [...sockets].find((other) => other.data.joined && other.data.id === to);
  const them = players.get(to);
  if (!me || !target || !them || to === ws.data.id) return;
  // Already together, or no room left: nothing to ask.
  if (me.party && (me.party === them.party || members(me.party).length >= PARTY_SIZE)) return;
  target.data.asked.add(ws.data.id);
  send(target, { t: 'invited', from: ws.data.id, name: me.name });
}

function accept(ws: ServerWebSocket<Seat>, from: number): void {
  const me = players.get(ws.data.id);
  const host = players.get(from);
  if (!me || !host || !ws.data.asked.delete(from)) return;
  if (host.party && members(host.party).length >= PARTY_SIZE) return;
  leave(ws.data.id);
  if (!host.party) host.party = nextParty++;
  me.party = host.party;
  for (const id of [from, ws.data.id]) if (keyOf(id)) remembered.set(keyOf(id), host.party);
}

/** Out of the party. A party of one is no party: whoever is left alone is on their own again too. */
function leave(id: number): void {
  const me = players.get(id);
  if (!me || !me.party) return;
  const was = me.party;
  me.party = 0;
  remembered.delete(keyOf(id));
  const left = members(was);
  if (left.length === 1) {
    left[0].party = 0;
    remembered.delete(keyOf(left[0].id));
  }
}

function join(ws: ServerWebSocket<Seat>, name: string, look: Look, at?: { x: number; z: number }): void {
  if (ws.data.joined) return;
  const there = [...players.values()];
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
    // A newcomer arrives on the South Way, a little outside the village, and walks in from there. Whoever has
    // been here before is put back where they stood (see `resume`).
    x: Math.sin(angle) * 2,
    z: 40 + Math.cos(angle) * 2,
    ry: Math.PI,
    moving: false,
    y: 0,
    hp: 1,
    level: 1,
    party: remembered.get(ws.data.key) ?? 0,
  });
  // Back where they stood when they left, if their game says where that was.
  const player = players.get(ws.data.id);
  if (player && at) [player.x, player.z] = clampToWorld(at.x, at.z);
  ws.data.joined = true;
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
  // If the game keeps saying the player is somewhere else for a second, it is believed: otherwise a player whose
  // connection dropped would stand in the wrong place for everyone else for good.
  if (Math.hypot(x - player.x, z - player.z) <= allowed || ++ws.data.refused > 12) {
    player.x = x;
    player.z = z;
    ws.data.refused = 0;
  }
  player.ry = m.ry;
  if (m.gear !== undefined) player.gear = m.gear;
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
    if (new URL(request.url).pathname.endsWith('/ws') && server.upgrade(request, { data: { id: nextId++, joined: false, version: 1, asked: new Set<number>(), key: '', refused: 0, lastMove: 0 } })) {
      return undefined;
    }
    return new Response('Glowmere game server', { status: 200 });
  },
  websocket: {
    // Wide enough for a character's saved state; every other message is checked for its own size.
    maxPayloadLength: 400_000,
    open(ws) {
      sockets.add(ws);
    },
    message(ws, raw) {
      const m = parse(raw);
      if (!m) return;
      if (m.t === 'keep') {
        void store.answer(m).then((reply) => send(ws, reply), () => send(ws, { t: 'kept', ok: false, why: 'bad' }));
        return;
      }
      if (m.t === 'join') {
        ws.data.version = m.v ?? 1;
        ws.data.key = m.key ?? '';
        join(ws, m.name, m.look, m.x !== undefined && m.z !== undefined ? { x: m.x, z: m.z } : undefined);
      }
      else if (m.t === 'move') move(ws, m);
      else if (m.t === 'invite') invite(ws, m.to);
      else if (m.t === 'accept') accept(ws, m.from);
      else if (m.t === 'leave') leave(ws.data.id);
      else if (m.t === 'give') {
        // A thing handed over goes to that one player; their game puts it into their bag.
        const target = [...sockets].find((other) => other.data.joined && other.data.id === m.to && other !== ws);
        const giver = players.get(ws.data.id);
        if (target && giver) send(target, { t: 'given', from: ws.data.id, name: giver.name, item: m.item, back: m.back === true });
      }
      else if (ws.data.joined) {
        // A quest step or a quest taken is passed on to everyone else; each game decides whether it counts there.
        // Quest steps, quests taken, the creatures' state and hits on them are passed on as they are; each game decides what they mean there.
        const told: ServerMessage = { ...m, from: ws.data.id };
        // The creatures' state and hits are newer than quest sharing: a page that was not reloaded would not understand them.
        const needs = m.t === 'step' || m.t === 'take' ? 1 : PROTOCOL;
        // Quests are a party's business. The creatures, the blows on them and what the figures do are everybody's.
        const mine = players.get(ws.data.id)?.party ?? 0;
        const within = m.t === 'step' || m.t === 'take';
        for (const other of sockets) {
          if (other === ws || !other.data.joined || other.data.version < needs) continue;
          if (within && (!mine || players.get(other.data.id)?.party !== mine)) continue;
          send(other, told);
        }
      }
    },
    close(ws) {
      // Going offline is not leaving the party: it is remembered, so a reload brings the player back into it.
      players.delete(ws.data.id);
      sockets.delete(ws);
    },
  },
});

setInterval(() => {
  if (sockets.size === 0) return;
  const state = JSON.stringify({ t: 'state', players: [...players.values()] } satisfies ServerMessage);
  for (const ws of sockets) if (ws.data.joined) ws.send(state);
}, 1000 / SNAPSHOT_HZ);

console.log(`Glowmere server on 127.0.0.1:${PORT}`);
