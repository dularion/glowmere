import { WORLD_RADIUS, zoneAt, zoneDisc, type ZoneId } from '../shared/protocol.ts';
import { LANDS, landChart } from './lands.ts';
import { tr } from './lang.ts';
import { hideTip, showTipAt } from './tip.ts';
import { CAMPS, type Foe } from './combat.ts';
import type { Target } from './village.ts';
import { grassTexture, stoneTexture } from './textures.ts';
import { CAVE, ELDERS, HALLS, POND, WAYS, pondRim } from './world.ts';

/**
 * The round minimap and the big map. Both draw the same picture of the Dawnglade; what the player
 * has not walked near yet stays covered, and named places are discovered by reaching them.
 */

const EXTENT = WORLD_RADIUS + 6;
const CELLS = 96;
const SIGHT = 18;

/** How many metres the minimap shows to each side, from closest to widest. */
const SPANS = [18, 32, 56, 95];
const SPAN_KEY = 'glimmerholt.minimap';

/** A running quest's letter, by its place in the list: A for the first. The map and the quest list use the same. */
export const questLetter = (n: number): string => String.fromCharCode(64 + ((n - 1) % 26) + 1);

/** The room round the small map, in canvas dots, for marks of what lies out of view. */
const MINI_MARGIN = 16;

const PLACES: { name: string; x: number; z: number; reach: number }[] = [
  { name: 'The Stone Ring', x: 0, z: 0, reach: 8 },
  { name: 'Stillwater Pond', x: POND.x, z: POND.z, reach: 10 },
  { name: "Keeper's Hall", x: HALLS[0].x, z: HALLS[0].z, reach: 8 },
  { name: "Lampwright's Hall", x: HALLS[1].x, z: HALLS[1].z, reach: 8 },
  { name: 'Willowpan Kitchen', x: HALLS[2].x, z: HALLS[2].z, reach: 7 },
  { name: 'The South Way', x: 0, z: 44, reach: 8 },
  { name: 'The Pond Way', x: -30, z: 18, reach: 8 },
  { name: 'The Gloom Cave', x: CAVE.x, z: CAVE.z, reach: 12 },
  { name: 'The North Elder', x: ELDERS[1].x, z: ELDERS[1].z, reach: 9 },
  ...CAMPS.filter((camp) => !camp.inside).map((camp) => ({ name: camp.name, x: camp.x, z: camp.z, reach: 12 })),
];
const DISCOVERY_XP = 15;

export interface MapsHost {
  name: string;
  me: { x: number; z: number; ry: number };
  foes: Foe[];
  targets: Target[];
  /** The area the player is in: each has a map of its own. */
  zone(): ZoneId;
  /** The other players, each with the hue of their party frame. */
  others(): { x: number; z: number; hue: number; friend: boolean }[];
  /** Where the running quests want the player to go: the quest's number in the list, a spot, and whether it is ready to hand in. */
  objectives(): { n: number; x: number; z: number; ready: boolean }[];
  /** The card of the quest with this number in the list, shown when its mark on a map is pointed at. */
  about(n: number): { title: string; lines: string[] } | null;
  toast(text: string): void;
  gain(xp: number): void;
}

export interface Maps {
  update(): void;
  toggleBig(): void;
  /** Closes the big map. True when it was open. */
  closeBig(): boolean;
}

export function buildMaps(host: MapsHost): Maps {
  const mini = document.getElementById('minimap') as HTMLCanvasElement;
  const big = document.getElementById('bigmap-canvas') as HTMLCanvasElement;
  const panel = document.getElementById('bigmap') as HTMLElement;
  const key = `glimmerholt.map.${host.name}`;

  let seen = new Uint8Array(CELLS * CELLS);
  let found = new Set<string>();
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as { seen?: string; found?: string[] } | null;
    if (saved?.seen?.length === CELLS * CELLS) seen = Uint8Array.from(saved.seen, (c) => (c === '1' ? 1 : 0));
    if (Array.isArray(saved?.found)) found = new Set(saved.found.filter((name) => PLACES.some((p) => p.name === name)));
  } catch {
    // unreadable map: start covered
  }
  const save = (): void => localStorage.setItem(key, JSON.stringify({ seen: Array.from(seen).join(''), found: [...found] }));

  const cellSize = (EXTENT * 2) / CELLS;
  let lastCell = -1;

  /** Uncovers the cells around the player and finds places. Returns whether anything changed. */
  // Inside the cave the map grows chamber by chamber: a chamber is drawn once the player has stood in it.
  const chambers = new Map<ZoneId, Set<string>>();
  const roomsKey = (zone: ZoneId): string => (zone === 'cave' ? `glimmerholt.den.${host.name}` : `glimmerholt.rooms.${zone}.${host.name}`);
  const roomsOf = (zone: ZoneId): Set<string> => {
    let rooms = chambers.get(zone);
    if (!rooms) {
      rooms = new Set<string>(JSON.parse(localStorage.getItem(roomsKey(zone)) ?? '[]') as string[]);
      chambers.set(zone, rooms);
    }
    return rooms;
  };
  /** A warren's map: the tunnels and chambers found so far, and the way out. */
  function warrenLand(pen: CanvasRenderingContext2D, zone: ZoneId): void {
    const warren = LANDS[zone].warren;
    if (!warren) return;
    const rooms = roomsOf(zone);
    const [tunnelInk, roomInk] = LANDS[zone].ink ?? ['#3d4a4d', '#4a595d'];
    pen.lineCap = 'round';
    for (const [from, to] of warren.tunnels) {
      if (!rooms.has(from) && !rooms.has(to)) continue;
      const a = warren.rooms.find((r) => r.id === from);
      const b = warren.rooms.find((r) => r.id === to);
      if (!a || !b) continue;
      pen.beginPath();
      pen.moveTo(a.x, a.z);
      pen.lineTo(b.x, b.z);
      pen.strokeStyle = tunnelInk;
      pen.lineWidth = 6.2;
      pen.stroke();
    }
    for (const room of warren.rooms) {
      if (!rooms.has(room.id)) continue;
      pen.beginPath();
      pen.arc(room.x, room.z, room.r, 0, Math.PI * 2);
      pen.fillStyle = roomInk;
      pen.fill();
    }
    // The way out, as a pale mark.
    if (rooms.has(warren.rooms[0].id)) {
      pen.beginPath();
      pen.arc(warren.exit[0], warren.exit[1] + 1, 2.2, 0, Math.PI * 2);
      pen.fillStyle = '#9fd0d6';
      pen.fill();
    }
  }
  /** An open land's map: meadow, water, ways, squares and the roofs of its buildings. It is known from the start. */
  function openLand(pen: CanvasRenderingContext2D, zone: ZoneId): void {
    const chart = landChart(zone);
    if (!chart) return;
    const disc = zoneDisc(zone);
    pen.beginPath();
    pen.arc(disc.x, disc.z, disc.r + 4, 0, Math.PI * 2);
    pen.fillStyle = '#2f6a4a';
    pen.fill();
    for (const water of chart.waters) {
      pen.beginPath();
      pen.arc(water.x, water.z, water.r, 0, Math.PI * 2);
      pen.fillStyle = '#3f7f90';
      pen.fill();
    }
    pen.lineCap = 'round';
    for (const [colour, width] of [['#6f6248', 5], ['#c9b48a', 3.4]] as const) {
      for (const [ax, az, bx, bz] of chart.ways) {
        pen.beginPath();
        pen.moveTo(ax, az);
        pen.lineTo(bx, bz);
        pen.strokeStyle = colour;
        pen.lineWidth = width;
        pen.stroke();
      }
    }
    for (const square of chart.squares) {
      pen.beginPath();
      pen.arc(square.x, square.z, square.r, 0, Math.PI * 2);
      pen.fillStyle = '#c9c2ae';
      pen.fill();
    }
    for (const place of chart.places) {
      pen.beginPath();
      pen.arc(place.x, place.z, place.r * 1.25, 0, Math.PI * 2);
      pen.fillStyle = '#1c1612';
      pen.fill();
      pen.beginPath();
      pen.arc(place.x, place.z, place.r * 1.05, 0, Math.PI * 2);
      pen.fillStyle = place.roof;
      pen.fill();
    }
  }
  /** Draws the land of an area, whatever kind it is. */
  function landOf(pen: CanvasRenderingContext2D, zone: ZoneId): void {
    if (zone === 'glade') land(pen);
    else if (LANDS[zone].warren) warrenLand(pen, zone);
    else openLand(pen, zone);
  }

  function explore(): boolean {
    const { x, z } = host.me;
    const zone = host.zone();
    const warren = LANDS[zone].warren;
    if (warren) {
      // Inside a warren the map grows chamber by chamber: a chamber is drawn once the player has stood in it.
      const room = warren.roomAt(x, z);
      const rooms = roomsOf(zone);
      if (!room || rooms.has(room.id)) return false;
      rooms.add(room.id);
      localStorage.setItem(roomsKey(zone), JSON.stringify([...rooms]));
      return true;
    }
    if (zone !== 'glade') return false;
    const here = Math.floor((x + EXTENT) / cellSize) + Math.floor((z + EXTENT) / cellSize) * CELLS;
    if (here === lastCell) return false;
    lastCell = here;
    let changed = false;
    for (let cz = 0; cz < CELLS; cz++) {
      for (let cx = 0; cx < CELLS; cx++) {
        const wx = -EXTENT + (cx + 0.5) * cellSize;
        const wz = -EXTENT + (cz + 0.5) * cellSize;
        if (!seen[cx + cz * CELLS] && Math.hypot(wx - x, wz - z) < SIGHT) {
          seen[cx + cz * CELLS] = 1;
          changed = true;
        }
      }
    }
    for (const place of PLACES) {
      if (found.has(place.name) || Math.hypot(place.x - x, place.z - z) > place.reach) continue;
      found.add(place.name);
      changed = true;
      host.toast(`Discovered: ${place.name}  +${DISCOVERY_XP} XP`);
      host.gain(DISCOVERY_XP);
    }
    if (changed) {
      drawCover();
      save();
    }
    return changed;
  }

  // What has not been seen lies under a soft cover: one pixel per cell, stretched smoothly over the land.
  const cover = document.createElement('canvas');
  cover.width = cover.height = CELLS;
  function drawCover(): void {
    const pen = cover.getContext('2d');
    if (!pen) return;
    const image = pen.createImageData(CELLS, CELLS);
    for (let i = 0; i < seen.length; i++) image.data.set([7, 20, 26, seen[i] ? 0 : 255], i * 4);
    pen.putImageData(image, 0, 0);
  }
  drawCover();

  // The map is painted with the land's own textures: the brushed grass of the ground and the mottled
  // stone of the ways. They are laid over the colours, so the map reads as the glade seen from above.
  const grassTile = grassTexture().image as HTMLCanvasElement;
  const stoneTile = stoneTexture().image as HTMLCanvasElement;
  function brushed(pen: CanvasRenderingContext2D, tile: HTMLCanvasElement, metres: number): CanvasPattern | string {
    const pattern = pen.createPattern(tile, 'repeat');
    if (!pattern) return 'rgba(0, 0, 0, 0)';
    pattern.setTransform(new DOMMatrix().scale(metres / tile.width));
    return pattern;
  }

  /** Draws the glade in world metres; the caller has already set scale and origin. */
  function land(pen: CanvasRenderingContext2D): void {
    const disc = (x: number, z: number, r: number, fill: string | CanvasGradient | CanvasPattern): void => {
      pen.beginPath();
      pen.arc(x, z, r, 0, Math.PI * 2);
      pen.fillStyle = fill;
      pen.fill();
    };

    // Forest floor, then the lighter meadow of the clearing fading out into it.
    disc(0, 0, EXTENT, '#1d4638');
    const meadow = pen.createRadialGradient(0, 0, 6, 0, 0, 27);
    meadow.addColorStop(0, '#5f9a68');
    meadow.addColorStop(0.75, '#3f7d5a');
    meadow.addColorStop(1, 'rgba(29, 70, 56, 0)');
    disc(0, 0, 27, meadow);
    pen.globalCompositeOperation = 'multiply';
    disc(0, 0, EXTENT, brushed(pen, grassTile, 14));
    pen.globalCompositeOperation = 'source-over';

    // The pond is part of the land: an uneven bank of damp earth fading into the grass, dark still water inside
    // it, without a bright rim. Nothing about it should look like a mark.
    const bank = (r: number): void => {
      pen.beginPath();
      for (let k = 0; k <= 48; k++) {
        const a = (k / 48) * Math.PI * 2;
        const out = pondRim(a) + r - POND.r;
        pen.lineTo(POND.x + Math.sin(a) * out, POND.z + Math.cos(a) * out);
      }
      pen.closePath();
    };
    const damp = pen.createRadialGradient(POND.x, POND.z, POND.r * 0.8, POND.x, POND.z, POND.r + 4);
    damp.addColorStop(0, 'rgba(20, 44, 38, 0.85)');
    damp.addColorStop(1, 'rgba(20, 44, 38, 0)');
    disc(POND.x, POND.z, POND.r + 5, damp);
    const water = pen.createRadialGradient(POND.x - 1.5, POND.z - 1.5, 1, POND.x, POND.z, POND.r + 1);
    water.addColorStop(0, '#2c6a6e');
    water.addColorStop(0.7, '#1f5158');
    water.addColorStop(1, '#183f44');
    bank(POND.r);
    pen.fillStyle = water;
    pen.fill();
    pen.globalCompositeOperation = 'multiply';
    bank(POND.r);
    pen.fillStyle = brushed(pen, grassTile, 22);
    pen.fill();
    pen.globalCompositeOperation = 'source-over';

    // Cobbled ways: a dark edge under a pale middle.
    pen.lineCap = 'round';
    for (const [colour, width] of [['#5c574c', 3.2], ['#c9c0ac', 2]] as const) {
      pen.strokeStyle = colour;
      pen.lineWidth = width;
      for (const [ax, az, bx, bz] of WAYS) {
        pen.beginPath();
        pen.moveTo(ax, az);
        pen.lineTo(bx, bz);
        pen.stroke();
      }
    }

    pen.globalCompositeOperation = 'multiply';
    pen.strokeStyle = brushed(pen, stoneTile, 7);
    pen.lineWidth = 3.2;
    for (const [ax, az, bx, bz] of WAYS) {
      pen.beginPath();
      pen.moveTo(ax, az);
      pen.lineTo(bx, bz);
      pen.stroke();
    }
    pen.globalCompositeOperation = 'source-over';

    // The stone ring on its patch of bare earth.
    const earth = pen.createRadialGradient(0, 0, 2, 0, 0, 8.5);
    earth.addColorStop(0, '#b79c6a');
    earth.addColorStop(1, '#8f7a52');
    disc(0, 0, 8.5, earth);
    pen.globalCompositeOperation = 'multiply';
    disc(0, 0, 8.5, brushed(pen, stoneTile, 9));
    pen.globalCompositeOperation = 'source-over';
    // The standing stones are plain grey marks; nothing on the map glows except what a quest points at.
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      disc(Math.sin(a) * 6.4, Math.cos(a) * 6.4, 0.85, '#59636a');
    }

    // No trees on the map: it shows the land, the ways, the water and the halls, and what a quest points at.

    // The halls from above, quiet like the standing stones: a shadow, a stone terrace under the stone texture and
    // a dark slate roof. No bright ring and no glowing teal, which read as marks.
    for (const hall of HALLS) {
      disc(hall.x + 0.6, hall.z + 0.8, hall.r * 1.6, 'rgba(8, 24, 20, 0.45)');
      disc(hall.x, hall.z, hall.r * 1.6, '#7d7868');
      const roof = pen.createRadialGradient(hall.x - hall.r * 0.3, hall.z - hall.r * 0.3, 0.2, hall.x, hall.z, hall.r * 1.2);
      roof.addColorStop(0, '#4b5d5f');
      roof.addColorStop(1, '#2b393c');
      disc(hall.x, hall.z, hall.r * 1.2, roof);
    }
    pen.globalCompositeOperation = 'multiply';
    for (const hall of HALLS) disc(hall.x, hall.z, hall.r * 1.6, brushed(pen, stoneTile, 9));
    pen.globalCompositeOperation = 'source-over';

    pen.imageSmoothingEnabled = true;
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(cover, -EXTENT, -EXTENT, EXTENT * 2, EXTENT * 2);
  }

  /** `reach` is how far the map shows around the player; what lies further is marked at the rim, in its direction. */
  /** Where the running quests send the player, as far as it may be shown. */
  function inSight(): ReturnType<MapsHost['objectives']> {
    const here = host.zone();
    const warren = LANDS[here].warren;
    // Inside the cave a badge only shows in a chamber the player has found: the rest has to be explored.
    return host.objectives().filter((goal) => !warren || roomsOf(here).has(warren.roomAt(goal.x, goal.z)?.id ?? warren.rooms[0].id));
  }

  /** Where the quest marks are on a map's canvas, in its own dots: the small map's or the big one's. */
  function spots(small: boolean): { n: number; x: number; y: number; r: number }[] {
    if (small) {
      const size = mini.width - 2 * MINI_MARGIN;
      const scale = size / (SPANS[span] * 2);
      const reach = SPANS[span] * 0.875;
      const mid = MINI_MARGIN + size / 2;
      return inSight().map((goal) => {
        const [dx, dz] = [goal.x - host.me.x, goal.z - host.me.z];
        const away = Math.hypot(dx, dz);
        if (away <= reach) return { n: goal.n, x: mid + dx * scale, y: mid + dz * scale, r: 15 };
        return { n: goal.n, x: mid + (dx / away) * (size / 2 - 3), y: mid + (dz / away) * (size / 2 - 3), r: 9.5 };
      });
    }
    const zone = host.zone();
    const disc = zoneDisc(zone);
    const inside = zone !== 'glade';
    const scale = big.width / ((inside ? (LANDS[zone].warren?.r ?? disc.r) + 8 : EXTENT) * 2);
    return inSight().map((goal) => ({ n: goal.n, x: big.width / 2 + (goal.x - (inside ? disc.x : 0)) * scale, y: big.height / 2 + (goal.z - (inside ? disc.z : 0)) * scale, r: 15 }));
  }
  // Pointing at a quest's mark, on either map, shows the quest's card.
  for (const [canvas, small] of [[mini, true], [big, false]] as const) {
    canvas.addEventListener('pointermove', (event) => {
      const box = canvas.getBoundingClientRect();
      const k = canvas.width / box.width;
      const [x, y] = [(event.clientX - box.left) * k, (event.clientY - box.top) * k];
      const hit = spots(small).find((spot) => Math.hypot(spot.x - x, spot.y - y) <= spot.r + 2);
      const card = hit ? host.about(hit.n) : null;
      canvas.classList.toggle('map-pointing', !!card);
      if (!hit || !card) return hideTip();
      showTipAt(new DOMRect(box.left + (hit.x - hit.r) / k, box.top + (hit.y - hit.r) / k, (2 * hit.r) / k, (2 * hit.r) / k), card.title, card.lines);
    });
    canvas.addEventListener('pointerleave', () => {
      canvas.classList.remove('map-pointing');
      hideTip();
    });
  }

  function marks(pen: CanvasRenderingContext2D, unit: number, withFoes: boolean, reach: number): void {
    const dot = (x: number, z: number, r: number, fill: string): void => {
      pen.beginPath();
      pen.arc(x, z, r, 0, Math.PI * 2);
      pen.fillStyle = fill;
      pen.strokeStyle = '#0c1a1e';
      pen.lineWidth = unit * 1.3;
      pen.fill();
      pen.stroke();
    };
    /** A golden sign, upright whatever the map's scale: `?` for a new quest, `!` for one to hand in. */
    const sign = (x: number, z: number, glyph: string, silver: boolean): void => {
      pen.save();
      pen.translate(x, z);
      pen.scale(unit, unit);
      pen.font = "700 26px 'Cormorant Garamond', Georgia, serif";
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.lineWidth = 5;
      pen.lineJoin = 'round';
      pen.strokeStyle = silver ? '#20262c' : '#3a2400';
      pen.strokeText(glyph, 0, 0);
      pen.fillStyle = silver ? '#d3dbe2' : '#ffd23a';
      pen.fillText(glyph, 0, 0);
      pen.restore();
    };
    const here = host.zone();
    for (const target of host.targets) {
      if (target.npc && zoneAt(target.x) === here) {
        if (target.marked) sign(target.x, target.z, target.marked === 'turnIn' ? '!' : '?', target.marked === 'waiting');
        else dot(target.x, target.z, unit * 2.2, '#b9b3a3');
      }
      // Things a quest wants are not drawn one by one; the numbered badge says where to look.
    }
    if (withFoes) for (const foe of host.foes) if (foe.mood !== 'gone' && zoneAt(foe.x) === here) dot(foe.x, foe.z, unit * 2.4, '#b8584a');
    const { x, z, ry } = host.me;
    // The other players, in the colour of their party frame. Someone further away than the map shows
    // sits at its rim, in their direction.
    for (const other of host.others()) {
      if (zoneAt(other.x) !== here) continue;
      // Someone who is not in the party is a small grey dot, and only while they are in view.
      if (!other.friend) {
        if (Math.hypot(other.x - x, other.z - z) <= reach) dot(other.x, other.z, unit * 2.6, '#aab4b8');
        continue;
      }
      const away = Math.hypot(other.x - x, other.z - z);
      const pull = away > reach ? reach / away : 1;
      const ox = x + (other.x - x) * pull;
      const oz = z + (other.z - z) * pull;
      // Big enough to find at a glance: a dark rim, a white ring, the friend's colour in the middle.
      dot(ox, oz, unit * 9, '#0c1a1e');
      dot(ox, oz, unit * 7.6, '#ffffff');
      dot(ox, oz, unit * 5.4, `hsl(${other.hue} 90% 60%)`);
    }
    // Where to go for each running quest: a round badge with the quest's letter from the list, on a dark disc so
    // it stands out from the land under it.
    for (const goal of inSight()) {
      const gx = goal.x;
      const gz = goal.z;
      // What lies beyond the small map's rim is not drawn on it: it gets a small mark outside the rim (`beyond`).
      if (Math.hypot(gx - x, gz - z) > reach) continue;
      // A quest that is ready to hand in shows as the golden `!`.
      if (goal.ready) {
        sign(gx, gz, '!', false);
        continue;
      }
      pen.save();
      pen.translate(gx, gz);
      pen.scale(unit, unit);
      pen.beginPath();
      pen.arc(0, 0, 15, 0, Math.PI * 2);
      pen.fillStyle = 'rgba(6, 14, 17, 0.88)';
      pen.fill();
      pen.beginPath();
      pen.arc(0, 0, 10.5, 0, Math.PI * 2);
      pen.fillStyle = '#9ff7e6';
      pen.strokeStyle = '#f2c06b';
      pen.lineWidth = 2.6;
      pen.fill();
      pen.stroke();
      pen.font = "700 16px 'Cormorant Garamond', Georgia, serif";
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.fillStyle = '#07161a';
      pen.fillText(questLetter(goal.n), 0, 1);
      pen.restore();
    }
    pen.save();
    pen.translate(x, z);
    pen.rotate(-ry + Math.PI);
    pen.beginPath();
    // The player's own arrow: golden and larger than everything else that is marked, so it is found at a glance.
    pen.moveTo(0, -unit * 14);
    pen.lineTo(unit * 9.5, unit * 10);
    pen.lineTo(0, unit * 4.5);
    pen.lineTo(-unit * 9.5, unit * 10);
    pen.closePath();
    pen.fillStyle = '#ffd23a';
    pen.strokeStyle = '#2a1a00';
    pen.lineWidth = unit * 2.4;
    pen.lineJoin = 'round';
    pen.fill();
    pen.stroke();
    pen.restore();
  }

  // The minimap zooms in steps, with its two buttons or the wheel over it; the step is remembered on this device.
  let span = Math.min(Math.max(Number(localStorage.getItem(SPAN_KEY) ?? 1) || 0, 0), SPANS.length - 1);
  const zoom = (by: number): void => {
    span = Math.min(Math.max(span + by, 0), SPANS.length - 1);
    localStorage.setItem(SPAN_KEY, String(span));
    drawMini();
  };
  document.getElementById('minimap-in')?.addEventListener('click', () => zoom(-1));
  document.getElementById('minimap-out')?.addEventListener('click', () => zoom(1));
  mini.addEventListener('wheel', (event) => {
    event.preventDefault();
    zoom(Math.sign(event.deltaY));
  });

  function drawMini(): void {
    const pen = mini.getContext('2d');
    if (!pen) return;
    // The round map sits in the middle of its canvas, with a margin round it for what lies out of view.
    const size = mini.width - 2 * MINI_MARGIN;
    const scale = size / (SPANS[span] * 2);
    const reach = SPANS[span] * 0.875;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, mini.width, mini.height);
    pen.translate(MINI_MARGIN, MINI_MARGIN);
    pen.save();
    pen.beginPath();
    pen.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
    pen.clip();
    pen.fillStyle = '#0a1a20';
    pen.fillRect(0, 0, size, size);
    pen.translate(size / 2, size / 2);
    pen.scale(scale, scale);
    pen.translate(-host.me.x, -host.me.z);
    landOf(pen, host.zone());
    marks(pen, 1 / scale, true, reach);
    pen.restore();
    // A soft shade towards the rim, then the frame: dark ring, gold ring, a small N at the top.
    const shade = pen.createRadialGradient(size / 2, size / 2, size * 0.3, size / 2, size / 2, size / 2);
    shade.addColorStop(0, 'rgba(6, 16, 20, 0)');
    shade.addColorStop(1, 'rgba(6, 16, 20, 0.55)');
    pen.fillStyle = shade;
    pen.beginPath();
    pen.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
    pen.fill();
    for (const [colour, width, inset] of [['#10181c', 7, 4], ['#c9a25a', 3, 3], ['#ffe3a3', 1, 2]] as const) {
      pen.beginPath();
      pen.arc(size / 2, size / 2, size / 2 - inset, 0, Math.PI * 2);
      pen.strokeStyle = colour;
      pen.lineWidth = width;
      pen.stroke();
    }
    pen.font = "700 15px 'Cormorant Garamond', Georgia, serif";
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.lineWidth = 4;
    pen.strokeStyle = '#10181c';
    pen.strokeText('N', size / 2, 15);
    pen.fillStyle = '#ffe3a3';
    pen.fillText('N', size / 2, 15);
    // What a quest wants that is not in view yet: a smaller mark across the rim, in its direction. It moves
    // onto the map once the place comes into view.
    for (const goal of inSight()) {
      const away = Math.hypot(goal.x - host.me.x, goal.z - host.me.z);
      if (away <= reach) continue;
      // The mark sits on the gold rim, half on the map and half outside it.
      const out = size / 2 - 3;
      pen.save();
      pen.translate(size / 2 + ((goal.x - host.me.x) / away) * out, size / 2 + ((goal.z - host.me.z) / away) * out);
      pen.beginPath();
      pen.arc(0, 0, 9.5, 0, Math.PI * 2);
      pen.fillStyle = 'rgba(6, 14, 17, 0.9)';
      pen.fill();
      pen.beginPath();
      pen.arc(0, 0, 6.8, 0, Math.PI * 2);
      pen.fillStyle = goal.ready ? '#ffd23a' : '#9ff7e6';
      pen.strokeStyle = '#f2c06b';
      pen.lineWidth = 1.6;
      pen.fill();
      pen.stroke();
      pen.font = "700 11px 'Cormorant Garamond', Georgia, serif";
      pen.fillStyle = '#07161a';
      pen.fillText(goal.ready ? '!' : questLetter(goal.n), 0, 0.5);
      pen.restore();
    }
  }

  /** Writes an area's name into its map like on an old chart: spaced, slanted, in faded ink. */
  function inked(pen: CanvasRenderingContext2D, size: number, name: string, y: number): void {
    pen.save();
    pen.font = `italic 600 ${Math.round(size * 0.04)}px 'Cormorant Garamond', Georgia, serif`;
    pen.textAlign = 'center';
    pen.letterSpacing = `${Math.round(size * 0.012)}px`;
    pen.fillStyle = 'rgba(232, 222, 190, 0.34)';
    pen.fillText(tr(name), size / 2, y);
    pen.restore();
  }

  function drawBig(): void {
    const pen = big.getContext('2d');
    if (!pen) return;
    const size = big.width;
    const zone = host.zone();
    const disc = zoneDisc(zone);
    const inside = zone !== 'glade';
    // A small inside, such as an inn, fills the sheet as a wide one does.
    const scale = size / ((inside ? (LANDS[zone].warren?.r ?? disc.r) + 8 : EXTENT) * 2);
    const title = panel.querySelector('.panel-title');
    if (title) title.textContent = tr(LANDS[zone].name);
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.fillStyle = LANDS[zone].ink?.[2] ?? '#0a1a20';
    pen.fillRect(0, 0, size, size);
    pen.save();
    pen.translate(size / 2, size / 2);
    pen.scale(scale, scale);
    if (inside) {
      // Every other area has a map of its own, centred on its middle.
      pen.translate(-disc.x, -disc.z);
      landOf(pen, zone);
      marks(pen, 1 / scale, false, Infinity);
      pen.restore();
      if (!LANDS[zone].warren) inked(pen, size, LANDS[zone].name, size * 0.2);
      return;
    }
    land(pen);
    pen.restore();
    // The village's name is written into the map like on an old chart: spaced, slanted, in faded ink, under
    // everything that is marked. No other place carries a name; only what a quest points at stands out.
    inked(pen, size, 'The Dawnglade', size / 2 - 54 * scale);
    pen.save();
    pen.translate(size / 2, size / 2);
    pen.scale(scale, scale);
    marks(pen, 1 / scale, false, Infinity);
    pen.restore();
  }

  mini.hidden = false;
  const zoomButtons = document.getElementById('minimap-zoom');
  if (zoomButtons) zoomButtons.hidden = false;
  explore();
  let frame = 0;
  return {
    update() {
      const changed = explore();
      // The minimap follows the player; a few redraws a second are enough.
      if (frame++ % 6 === 0 || changed) drawMini();
      if (!panel.hidden && (frame % 12 === 0 || changed)) drawBig();
    },
    toggleBig() {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) drawBig();
    },
    closeBig() {
      const open = !panel.hidden;
      panel.hidden = true;
      return open;
    },
  };
}
