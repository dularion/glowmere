import { FIELDS } from './fieldplan.ts';
import { innRooms, innScale } from './tavern.ts';
import { WORLD_RADIUS, ZONE_IDS, zoneAt, zoneDisc, type ZoneId } from '../shared/protocol.ts';
import { DOORS, INNS, LANDS, doorToward, landChart, planMark } from './lands.ts';
import { ISLE, ISLETS, LAKE, QUARTERS, RUNS, isleRim, lakeRim, riverBank } from './townplan.ts';
import { MAINLAND, NECK, NECK_WAY, isleShore, mainlandShore } from './isleplan.ts';
import { tr } from './lang.ts';
import { describe, hideTip, showTipAt } from './tip.ts';
import { TURNING, hourNow, phaseAt, type Phase } from './daylight.ts';
import { buildAtlas, oddsLook, sheetId, type View } from './worldmap.ts';
import { METRES, areaOf, world, type Area } from './worldplan.ts';
import { CAMPS, levelsIn } from './combat.ts';
import { NPCS } from './quests.ts';
import { icon } from './bag.ts';
import type { Found } from './finder.ts';
import type { Target } from './village.ts';
import { grassTexture, stoneTexture } from './textures.ts';
import { CAVE, ELDERS, HALLS, POND, WAYS, pondRim } from './world.ts';

/**
 * The round minimap and the big map. Both draw the same picture of the land. A land's map is there from the
 * start, as a sketch in ink on old paper; what the player walks near is coloured in, with all its detail, and
 * named places are discovered by reaching them.
 */

const EXTENT = WORLD_RADIUS + 6;
/** How many metres of no man's land lie between two lands' gates on a region's sheet. */
const REALM_GAP = 14;
/** How each land looks on the realm's sheet: the tint of its ground, and what stands on it in ink. A land not listed is woodland. */
const REALM_LOOKS: Partial<Record<ZoneId, { tint: string; sign: 'trees' | 'willows' | 'town' | 'palms' }>> = {
  glade: { tint: '#8fa672', sign: 'trees' },
  road: { tint: '#b9a85e', sign: 'willows' },
  town: { tint: '#c4936a', sign: 'town' },
  isle: { tint: '#dcc070', sign: 'palms' },
  fields: { tint: '#d2b55c', sign: 'trees' },
  drove: { tint: '#c2b06a', sign: 'trees' },
  spire: { tint: '#b9a67a', sign: 'town' },
  tangle: { tint: '#8fae62', sign: 'palms' },
  gloom: { tint: '#8a8f7c', sign: 'trees' },
  frost: { tint: '#dfe6ee', sign: 'trees' },
  stagwall: { tint: '#c9b48a', sign: 'town' },
};
/** How each crop of the Sheaflands is inked on that land's map. */
const CROP_INK = { corn: '#b9a23e', wheat: '#d9bd62', stubble: '#c2a878', blight: '#5a4c60' } as const;
const CELLS = 96;
const SIGHT = 24;

/** How many metres the minimap shows to each side, from closest to widest. */
const SPANS = [18, 32, 56, 95];
const SPAN_KEY = 'glimmerholt.minimap';

/** A running quest's letter, by its place in the list: A for the first. The map and the quest list use the same. */
/** The type of the number on a quest's mark: figures of one height. The quest list's badges use the same (`.quest-gem`). */
const BADGE_TYPE = "'Times New Roman', Times, serif";
/**
 * A quest's mark, drawn round the pen's origin: its number from the list on a round badge of radius `r`. The quest
 * the player picked out is bright gold in a glow and a little larger; the others are dark with a golden rim and
 * a golden number (Antonia, 2026-12-29: golden and numbered, and the picked one highlighted).
 */
/** How large the round mark of a gathering place is on a map, in dots. */
const FIND_R = 9;
/** The bag's icons as the maps draw them, each loaded once; nothing until it has come. */
const FIND_ART = new Map<string, HTMLImageElement>();
function findArt(item: string): HTMLImageElement | null {
  let picture = FIND_ART.get(item);
  if (!picture) {
    picture = new Image();
    picture.src = `${import.meta.env.BASE_URL}icons/${item}.png`;
    FIND_ART.set(item, picture);
  }
  return picture.complete && picture.naturalWidth ? picture : null;
}

/**
 * A dungeon's sign on a map (Antonia, 2026-12-30: "On the map, dungeon should have a special icon"): a round of
 * dark red in a golden rim, the colours of the ribbon a frame wears in a dungeon, with a black archway in it and a
 * golden keystone over the arch. Drawn round nought; `r` is its radius in the pen's own units.
 */
function dungeonSign(pen: CanvasRenderingContext2D, r: number): void {
  pen.save();
  pen.shadowColor = 'rgba(214, 60, 72, 0.75)';
  pen.shadowBlur = r * 0.9;
  const cloth = pen.createRadialGradient(0, -r * 0.3, r * 0.1, 0, 0, r);
  cloth.addColorStop(0, '#a52a3a');
  cloth.addColorStop(1, '#4a0f18');
  pen.beginPath();
  pen.arc(0, 0, r, 0, Math.PI * 2);
  pen.fillStyle = cloth;
  pen.fill();
  pen.shadowBlur = 0;
  pen.lineWidth = r * 0.2;
  pen.strokeStyle = '#e0b85a';
  pen.stroke();
  // The archway: a doorway with a round head, black.
  const [half, foot, spring] = [r * 0.42, r * 0.58, -r * 0.08];
  pen.beginPath();
  pen.moveTo(-half, foot);
  pen.lineTo(-half, spring);
  pen.arc(0, spring, half, Math.PI, 0);
  pen.lineTo(half, foot);
  pen.closePath();
  pen.fillStyle = '#12060a';
  pen.fill();
  pen.lineWidth = r * 0.1;
  pen.strokeStyle = '#e0b85a';
  pen.stroke();
  // The keystone.
  pen.beginPath();
  pen.arc(0, spring - half - r * 0.12, r * 0.1, 0, Math.PI * 2);
  pen.fillStyle = '#ffe3a3';
  pen.fill();
  pen.restore();
}
/** How large the sign is on a land's maps, in the map's own pixels. */
const DUNGEON_SIGN = 13;
/** The ways out of a land that lead into a dungeon: where each door stands and which dungeon lies behind it. */
const dungeonDoors = (zone: ZoneId): { x: number; z: number; to: ZoneId }[] =>
  DOORS.filter((door) => door.zone === zone && LANDS[zoneAt(door.to[0])].dungeon).map((door) => ({ x: door.x, z: door.z, to: zoneAt(door.to[0]) }));

function badge(pen: CanvasRenderingContext2D, text: string, active: boolean, r: number): void {
  if (active) {
    r *= 1.15;
    const glow = pen.createRadialGradient(0, 0, r * 0.9, 0, 0, r * 2.4);
    glow.addColorStop(0, 'rgba(255, 214, 80, 0.8)');
    glow.addColorStop(1, 'rgba(255, 214, 80, 0)');
    pen.fillStyle = glow;
    pen.beginPath();
    pen.arc(0, 0, r * 2.4, 0, Math.PI * 2);
    pen.fill();
  }
  // A dark disc under it, so the badge stands out from the land.
  pen.beginPath();
  pen.arc(0, 0, r * 1.43, 0, Math.PI * 2);
  pen.fillStyle = 'rgba(6, 14, 17, 0.88)';
  pen.fill();
  pen.beginPath();
  pen.arc(0, 0, r, 0, Math.PI * 2);
  pen.fillStyle = active ? '#ffd23a' : '#3b2508';
  pen.strokeStyle = active ? '#fff1b8' : '#e2b04e';
  pen.lineWidth = r * 0.25;
  pen.fill();
  pen.stroke();
  // The game's own type has figures of uneven height, some hanging under the line: in a small disc they sit
  // askew. So the number is set in figures of one height, and by its own ink, not by the font's line.
  pen.font = `700 ${Math.round(r * 1.5)}px ${BADGE_TYPE}`;
  pen.textAlign = 'center';
  pen.textBaseline = 'alphabetic';
  pen.fillStyle = active ? '#2a1a00' : '#ffd98a';
  const ink = pen.measureText(text);
  pen.fillText(text, (ink.actualBoundingBoxLeft - ink.actualBoundingBoxRight) / 2, (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2);
}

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
  ...CAMPS.filter((camp) => !camp.inside && !camp.wild).map((camp) => ({ name: camp.name, x: camp.x, z: camp.z, reach: 12 })),
];
const DISCOVERY_XP = 15;
/**
 * The lands whose map is a painting in public/maps, each with the mark of the plan it was painted from
 * (`planMark` in lands.ts). A land whose plan has changed since shows its drawn map until it is painted again.
 */
const PAINTED: Partial<Record<ZoneId, string>> = { town: 'gkb180' };
/** The ground of an open land on its drawn map: deep meadow. */
const MEADOW = '#2f6a4a';
/** What lies under ground and has not been found yet: drawn in, but only as a breath of pale ink. */
const SKETCH_INK = 'rgba(190, 172, 132, 0.17)';

export interface MapsHost {
  name: string;
  me: { x: number; z: number; ry: number };
  /**
   * The way the view looks, as a walker's facing. The player's arrow on both maps points there, not where the
   * figure faces (a playtester, 2026-12-30: "the minimap should rotate with my camera movement not with the
   * direction my character is facing"): it is the way W leads.
   */
  heading(): number;
  targets: Target[];
  /** The area the player is in: each has a map of its own. */
  zone(): ZoneId;
  /** The player's level: the maps hold every place's levels against it. */
  level(): number;
  /** The other players, each with the hue of their party frame. */
  others(): { x: number; z: number; hue: number; friend: boolean; name: string; level: number }[];
  /**
   * Where the running quests want the player to go: the quest's number in the list, the spot itself in whichever
   * land it lies, and whether it is ready to hand in. How a map shows a spot that is not in its land is the map's
   * own affair (`inSight`).
   */
  objectives(): { n: number; x: number; z: number; ready: boolean; /** The quest the player has picked out: its mark is the bright one. */ active: boolean }[];
  /** A quest's mark was clicked: the quest with this number in the list is picked out, or let go again. */
  pick(n: number): void;
  /** The card of the quest with this number in the list, shown when its mark on a map is pointed at. */
  about(n: number): { title: string; lines: string[] } | null;
  /**
   * The gathering places the character has gathered at before (herbs, veins, dig sites): each is marked with the
   * icon of what is gathered there, paler while it is empty.
   */
  finds(): { x: number; z: number; item: string; name: string; away: boolean }[];
  /** What the map's search finds for what was typed: people, trades, wares, gathering places, houses, lands (src/finder.ts). */
  search(query: string): Found[];
  /**
   * While the player walks as a spirit (src/spirit.ts): where the body lies. The maps then mark that and nothing
   * else, with a small grave.
   */
  grave(): { x: number; z: number } | null;
  toast(text: string): void;
  gain(xp: number): void;
}

export interface Maps {
  update(): void;
  toggleBig(): void;
  /** Closes the big map. True when it was open. */
  closeBig(): boolean;
  /**
   * For whoever may travel by the map (the workshop): opens the big map to pick a place on. The map is walked
   * through as ever; the first click on a land's own map is handed to `done` as a spot of the world, and the map
   * closes. Closed without a choice, it hands on nothing.
   */
  pickPlace(done: (spot: Place | null) => void): void;
}

/** A spot of the world that was picked on a land's map. */
export type Place = { zone: ZoneId; x: number; z: number };

export function buildMaps(host: MapsHost): Maps {
  const mini = document.getElementById('minimap') as HTMLCanvasElement;
  const here = document.getElementById('minimap-name');
  const big = document.getElementById('bigmap-canvas') as HTMLCanvasElement;
  const panel = document.getElementById('bigmap') as HTMLElement;
  const key = `glimmerholt.map.${host.name}`;
  /**
   * What the map's search found and the player chose (Antonia, 2026-12-29: "it highlights on the map in a special
   * way until you turn it off again"): its places are lit on both maps until it is let go. Kept on the device.
   */
  const soughtKey = `glimmerholt.sought.${host.name}`;
  let sought: Found | null = null;
  try {
    sought = JSON.parse(localStorage.getItem(soughtKey) ?? 'null') as Found | null;
  } catch {
    sought = null;
  }

  let seen: Uint8Array = new Uint8Array(CELLS * CELLS);
  let found = new Set<string>();
  /** What has been seen of the open lands beyond the glade, each on a grid of its own. */
  const seenBeyond = new Map<ZoneId, Uint8Array>();
  const cells = (text: string): Uint8Array => Uint8Array.from(text, (c) => (c === '1' ? 1 : 0));
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as { seen?: string; found?: string[]; lands?: Record<string, string> } | null;
    if (saved?.seen?.length === CELLS * CELLS) seen = cells(saved.seen);
    if (Array.isArray(saved?.found)) found = new Set(saved.found.filter((name) => PLACES.some((p) => p.name === name)));
    for (const [zone, text] of Object.entries(saved?.lands ?? {})) if (zone in LANDS && text.length === CELLS * CELLS) seenBeyond.set(zone as ZoneId, cells(text));
  } catch {
    // unreadable map: start as a sketch
  }
  const save = (): void =>
    localStorage.setItem(key, JSON.stringify({ seen: Array.from(seen).join(''), found: [...found], lands: Object.fromEntries([...seenBeyond].map(([zone, grid]) => [zone, Array.from(grid).join('')])) }));

  /** The square of land a zone's map shows: its middle and half its width. */
  /**
   * The sheet an open land's map is drawn on. `half` is how far the grid of what was walked reaches from the middle
   * (it must not change: saved maps are kept by it); `wide` is how far the drawing reaches, which is further, so that
   * the land's uneven coast has room.
   */
  const sheetOf = (zone: ZoneId): { x: number; z: number; half: number; wide: number } => {
    const disc = zoneDisc(zone);
    return zone === 'glade' ? { x: 0, z: 0, half: EXTENT, wide: Math.round(WORLD_RADIUS * 1.26) } : { x: disc.x, z: 0, half: disc.r + 6, wide: Math.round(disc.r * 1.26) };
  };
  /**
   * No land is a circle on its map: its coast wanders in and out, each land's its own way. This is how far it lies
   * from the land's middle looking the way of an angle, as a share of the land's reach; it is never nearer than a
   * walker can get.
   */
  const coast = (zone: ZoneId, a: number): number => {
    const own = ZONE_IDS.indexOf(zone) * 1.7 + 0.6;
    return 1.1 + 0.045 * Math.sin(2 * a + own) + 0.035 * Math.sin(3 * a + own * 2.3) + 0.025 * Math.sin(5 * a + own * 3.1) + 0.015 * Math.sin(9 * a + own * 1.3) + 0.01 * Math.sin(14 * a + own * 4.2);
  };
  /** Traces a land's coast as a closed path. */
  function outline(pen: CanvasRenderingContext2D, zone: ZoneId): void {
    const disc = zoneDisc(zone);
    pen.beginPath();
    for (let k = 0; k <= 240; k++) {
      const a = (k / 240) * Math.PI * 2;
      const out = disc.r * coast(zone, a);
      pen[k ? 'lineTo' : 'moveTo'](disc.x + Math.sin(a) * out, disc.z + Math.cos(a) * out);
    }
    pen.closePath();
  }
  /** How far from its middle a land's big map shows: a small inside, such as an inn, fills the sheet as a wide land does. */
  const spanOf = (zone: ZoneId): number => (LANDS[zone].warren ? LANDS[zone].warren.r + 8 : sheetOf(zone).wide + 2);
  /** What has been seen of an open land, one cell for a few steps each way. */
  const seenOf = (zone: ZoneId): Uint8Array => {
    if (zone === 'glade') return seen;
    let grid = seenBeyond.get(zone);
    if (!grid) seenBeyond.set(zone, (grid = new Uint8Array(CELLS * CELLS)));
    return grid;
  };
  let lastCell = '';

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
  /** A warren's map: all of it as a faint sketch, the tunnels and chambers found so far in full ink, and the way out. */
  function warrenLand(pen: CanvasRenderingContext2D, zone: ZoneId): void {
    const warren = LANDS[zone].warren;
    if (!warren) return;
    const rooms = roomsOf(zone);
    const [tunnelInk, roomInk] = LANDS[zone].ink ?? ['#3d4a4d', '#4a595d'];
    pen.lineCap = 'round';
    for (const [from, to] of warren.tunnels) {
      if (INNS[zone]) break;
      const a = warren.rooms.find((r) => r.id === from);
      const b = warren.rooms.find((r) => r.id === to);
      if (!a || !b) continue;
      pen.beginPath();
      pen.moveTo(a.x, a.z);
      pen.lineTo(b.x, b.z);
      pen.strokeStyle = rooms.has(from) || rooms.has(to) ? tunnelInk : SKETCH_INK;
      pen.lineWidth = 6.2;
      pen.stroke();
    }
    for (const room of warren.rooms) {
      pen.beginPath();
      if (INNS[zone]) {
        const [left, north, right, south] = innRooms[room.id];
        pen.rect(warren.x + left * innScale, north * innScale, (right - left) * innScale, (south - north) * innScale);
      } else pen.arc(room.x, room.z, room.r, 0, Math.PI * 2);
      pen.fillStyle = rooms.has(room.id) ? roomInk : SKETCH_INK;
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
  /**
   * Pirate Cove's sea: everything round the island's coast, the bay included (the lagoon is one of its plan's
   * waters). And what lies in it to the east and south: the mainland's coast across the channel, the Neck that
   * leads over to it, and the Landward Gate across the Neck.
   */
  function isleSea(pen: CanvasRenderingContext2D, cx: number, zone: ZoneId): void {
    pen.save();
    outline(pen, zone);
    pen.clip();
    pen.fillStyle = '#3f7f90';
    pen.beginPath();
    // A wide square round everything with the coast as a hole in it: what lies between the two is water.
    pen.rect(cx - 400, -400, 800, 800);
    for (let k = 0; k <= 180; k++) {
      const a = (k / 180) * Math.PI * 2;
      let out = 150;
      while (out > 0 && isleShore(Math.sin(a) * out, Math.cos(a) * out) < 0) out -= 1;
      pen[k ? 'lineTo' : 'moveTo'](cx + Math.sin(a) * out, Math.cos(a) * out);
    }
    pen.closePath();
    pen.fill('evenodd');
    // The mainland: from its coast outwards, as far as this land's map reaches.
    pen.fillStyle = MEADOW;
    pen.beginPath();
    const [first, last] = [MAINLAND.from - MAINLAND.fade, MAINLAND.to + MAINLAND.fade];
    for (let bearing = first; bearing <= last; bearing += 2) {
      const [sx, sz] = [Math.sin((bearing * Math.PI) / 180), -Math.cos((bearing * Math.PI) / 180)];
      let out = 100;
      while (out < 420 && mainlandShore(sx * out, sz * out) < 0) out += 1;
      pen[bearing === first ? 'moveTo' : 'lineTo'](cx + sx * out, sz * out);
    }
    for (let bearing = last; bearing >= first; bearing -= 8) pen.lineTo(cx + Math.sin((bearing * Math.PI) / 180) * 420, -Math.cos((bearing * Math.PI) / 180) * 420);
    pen.closePath();
    pen.fill();
    // The Neck is a bar of sand, and the gate a dark stroke across it.
    pen.lineCap = 'round';
    pen.strokeStyle = '#c9b48a';
    pen.lineWidth = NECK.half * 1.7;
    pen.beginPath();
    pen.moveTo(cx + NECK.from[0], NECK.from[1]);
    pen.lineTo(cx + NECK.to[0], NECK.to[1]);
    pen.stroke();
    const [gx, gz] = [NECK.from[0] + NECK_WAY[0] * NECK.gate, NECK.from[1] + NECK_WAY[1] * NECK.gate];
    pen.strokeStyle = '#3a2a1a';
    pen.lineWidth = 2.4;
    pen.beginPath();
    pen.moveTo(cx + gx + NECK_WAY[1] * 9, gz - NECK_WAY[0] * 9);
    pen.lineTo(cx + gx - NECK_WAY[1] * 9, gz + NECK_WAY[0] * 9);
    pen.stroke();
    pen.restore();
  }
  /** Amberford's water: the lake with its islands, the river along the south, the channel and the stream. */
  function townWater(pen: CanvasRenderingContext2D, cx: number, reach: number, zone: ZoneId): void {
    const rim = (out: (a: number) => number, x: number, z: number): void => {
      for (let k = 0; k <= 72; k++) {
        const a = (k / 72) * Math.PI * 2;
        pen[k ? 'lineTo' : 'moveTo'](cx + x + Math.sin(a) * out(a), z + Math.cos(a) * out(a));
      }
      pen.closePath();
    };
    pen.save();
    outline(pen, zone);
    pen.clip();
    pen.fillStyle = '#3f7f90';
    pen.strokeStyle = '#3f7f90';
    // The lake is filled round its islands: what lies inside an inner outline stays land.
    pen.beginPath();
    rim(lakeRim, LAKE.x, LAKE.z);
    rim(isleRim, ISLE.x, ISLE.z);
    for (const islet of ISLETS) rim(() => islet.r, islet.x, islet.z);
    pen.fill('evenodd');
    pen.beginPath();
    // The river runs out to the coast on both sides and fills everything south of its bank.
    for (let x = -reach * 1.3; x <= reach * 1.3; x += 6) pen.lineTo(cx + x, riverBank(x));
    pen.lineTo(cx + reach * 1.3, reach * 1.3);
    pen.lineTo(cx - reach * 1.3, reach * 1.3);
    pen.fill();
    pen.lineJoin = 'round';
    for (const run of RUNS) {
      pen.beginPath();
      run.line.forEach(([x, z], k) => pen[k ? 'lineTo' : 'moveTo'](cx + x, z));
      pen.lineWidth = run.half * 2;
      pen.stroke();
    }
    pen.restore();
  }
  /** An open land's map: meadow, water, ways, squares and the roofs of its buildings. */
  function openLand(pen: CanvasRenderingContext2D, zone: ZoneId): void {
    const chart = landChart(zone);
    if (!chart) return;
    const disc = zoneDisc(zone);
    outline(pen, zone);
    // Farm country is pale pasture where the other lands are deep meadow, and its fields lie on it as tilted patches.
    pen.fillStyle = zone === 'frost' ? '#dbe3ec' : zone === 'fields' || zone === 'drove' || zone === 'spire' ? '#7f9552' : MEADOW;
    pen.fill();
    if (zone === 'fields') {
      for (const field of FIELDS) {
        pen.save();
        pen.translate(disc.x + field.x, field.z);
        pen.rotate(field.turn);
        pen.fillStyle = CROP_INK[field.crop];
        pen.fillRect(-field.w / 2, -field.d / 2, field.w, field.d);
        // Furrows across the patch.
        pen.strokeStyle = 'rgba(40, 28, 12, 0.28)';
        pen.lineWidth = 0.5;
        for (let v = -field.d / 2 + 2; v < field.d / 2; v += 3) {
          pen.beginPath();
          pen.moveTo(-field.w / 2, v);
          pen.lineTo(field.w / 2, v);
          pen.stroke();
        }
        pen.restore();
      }
    }
    for (const water of chart.waters) {
      pen.beginPath();
      pen.arc(water.x, water.z, water.r, 0, Math.PI * 2);
      pen.fillStyle = '#3f7f90';
      pen.fill();
    }
    pen.lineCap = 'round';
    if (zone === 'town') townWater(pen, disc.x, disc.r + 4, zone);
    if (zone === 'isle') isleSea(pen, disc.x, zone);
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
  /**
   * A land's map as a painting, where one was made (public/maps/<zone>.webp, painted from the land's exact plan):
   * it takes the place of the drawn map. Until it has loaded, the drawn one shows.
   */
  const paintings = new Map<ZoneId, HTMLImageElement>();
  /** Each land's plan mark, worked out once. */
  const planMarks = new Map<ZoneId, string>();
  const markOf = (zone: ZoneId): string => planMarks.get(zone) ?? (planMarks.set(zone, planMark(zone)), planMarks.get(zone) ?? '');
  function paintingOf(zone: ZoneId): HTMLImageElement | null {
    if (PAINTED[zone] === undefined || PAINTED[zone] !== markOf(zone)) return null;
    let picture = paintings.get(zone);
    if (!picture) {
      picture = new Image();
      // The sketch of what was not walked yet is made from the land's picture: it is made anew from the painting.
      picture.addEventListener('load', () => veils.delete(zone));
      picture.src = `${import.meta.env.BASE_URL}maps/${zone}.webp`;
      paintings.set(zone, picture);
    }
    return picture.complete && picture.naturalWidth > 0 ? picture : null;
  }
  /** An open land in full colour, as if all of it had been walked. */
  function painted(pen: CanvasRenderingContext2D, zone: ZoneId): void {
    const picture = paintingOf(zone);
    const sheet = sheetOf(zone);
    if (picture) {
      // The painting covers the land a walker reaches; the coast round it is plain meadow.
      outline(pen, zone);
      pen.fillStyle = '#2f6a4a';
      pen.fill();
      pen.drawImage(picture, sheet.x - sheet.half, sheet.z - sheet.half, sheet.half * 2, sheet.half * 2);
    }
    else if (zone === 'glade') land(pen);
    else openLand(pen, zone);
  }
  /** Draws the land of an area, whatever kind it is: under ground chamber by chamber, under the sky in colour where it was walked and as a sketch elsewhere. */
  function landOf(pen: CanvasRenderingContext2D, zone: ZoneId): void {
    if (LANDS[zone].warren) return warrenLand(pen, zone);
    painted(pen, zone);
    const sheet = sheetOf(zone);
    pen.imageSmoothingEnabled = true;
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(veilOf(zone), sheet.x - sheet.wide, sheet.z - sheet.wide, sheet.wide * 2, sheet.wide * 2);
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
    // Under the sky the land is coloured in round the walker, cell by cell.
    const sheet = sheetOf(zone);
    const cellSize = (sheet.half * 2) / CELLS;
    const [mx, mz] = [Math.floor((x - sheet.x + sheet.half) / cellSize), Math.floor((z - sheet.z + sheet.half) / cellSize)];
    if (`${zone} ${mx} ${mz}` === lastCell) return false;
    lastCell = `${zone} ${mx} ${mz}`;
    const grid = seenOf(zone);
    const reach = Math.ceil(SIGHT / cellSize);
    let changed = false;
    for (let cz = Math.max(mz - reach, 0); cz <= Math.min(mz + reach, CELLS - 1); cz++) {
      for (let cx = Math.max(mx - reach, 0); cx <= Math.min(mx + reach, CELLS - 1); cx++) {
        const wx = sheet.x - sheet.half + (cx + 0.5) * cellSize;
        const wz = sheet.z - sheet.half + (cz + 0.5) * cellSize;
        if (!grid[cx + cz * CELLS] && Math.hypot(wx - x, wz - z) < SIGHT) {
          grid[cx + cz * CELLS] = 1;
          changed = true;
        }
      }
    }
    for (const place of zone === 'glade' ? PLACES : []) {
      if (found.has(place.name) || Math.hypot(place.x - x, place.z - z) > place.reach) continue;
      found.add(place.name);
      changed = true;
      host.toast(`Discovered: ${place.name}  +${DISCOVERY_XP} XP`);
      host.gain(DISCOVERY_XP);
    }
    if (changed) {
      veils.get(zone)?.redraw();
      save();
    }
    return changed;
  }

  /**
   * What has not been walked yet is not hidden: it shows as a sketch, the same land drawn in brown ink on old
   * paper, without its colours. Each land's sketch is made once from its full picture; the veil is that sketch
   * with holes where the walker has been, and is laid over the coloured map.
   */
  const SHEET = 640;
  const veils = new Map<ZoneId, { veil: HTMLCanvasElement; redraw(): void }>();
  function veilOf(zone: ZoneId): HTMLCanvasElement {
    const known = veils.get(zone);
    if (known) return known.veil;
    const sheet = sheetOf(zone);
    const canvas = (size: number): HTMLCanvasElement => Object.assign(document.createElement('canvas'), { width: size, height: size });
    const [sketch, veil, holes] = [canvas(SHEET), canvas(SHEET), canvas(CELLS)];
    const pen = sketch.getContext('2d', { willReadFrequently: true });
    if (pen) {
      pen.scale(SHEET / (sheet.wide * 2), SHEET / (sheet.wide * 2));
      pen.translate(sheet.wide - sheet.x, sheet.wide - sheet.z);
      painted(pen, zone);
      pen.setTransform(1, 0, 0, 1, 0, 0);
      const image = pen.getImageData(0, 0, SHEET, SHEET);
      // Sepia, and light: every dot becomes a shade between brown ink and pale parchment, by how light the land
      // is there, and most of it stays near the paper, so the sheet reads as light old parchment with the land
      // drawn on it in ink. Water counts as a little darker than it is, so that it still reads as water now
      // that its blue is gone. Of the land's own colour almost nothing is kept.
      const [ink, paper] = [[104, 72, 40], [226, 199, 146]];
      const tones = new Float32Array(SHEET * SHEET);
      const counts = new Uint32Array(256);
      for (let i = 0, at = 0; i < image.data.length; i += 4, at++) {
        const [r, g, b] = [image.data[i], image.data[i + 1], image.data[i + 2]];
        tones[at] = Math.min(Math.max(r * 0.3 + g * 0.59 + b * 0.11 - Math.max(b - (r + g) / 2, 0) * 0.35, 0), 255);
        counts[Math.round(tones[at])]++;
      }
      // The darkest and the lightest that occur, a few stray dots aside: the shades are spread between those,
      // so a dark drawn map and a light painted one both keep their detail.
      const shadeAt = (share: number): number => {
        let seen = 0;
        for (let shade = 0; shade < 256; shade++) if ((seen += counts[shade]) >= SHEET * SHEET * share) return shade;
        return 255;
      };
      const [low, high] = [shadeAt(0.03), Math.max(shadeAt(0.97), shadeAt(0.03) + 1)];
      for (let i = 0, at = 0; i < image.data.length; i += 4, at++) {
        const grey = image.data[i] * 0.3 + image.data[i + 1] * 0.59 + image.data[i + 2] * 0.11;
        const share = Math.min(Math.max((tones[at] - low) / (high - low), 0), 1) ** 0.5;
        for (let k = 0; k < 3; k++) image.data[i + k] = ink[k] + (paper[k] - ink[k]) * share + (image.data[i + k] - grey) * 0.06;
      }
      pen.putImageData(image, 0, 0);
    }
    const redraw = (): void => {
      const grid = seenOf(zone);
      const dots = holes.getContext('2d');
      const lay = veil.getContext('2d');
      if (!dots || !lay) return;
      const image = dots.createImageData(CELLS, CELLS);
      for (let i = 0; i < grid.length; i++) image.data[i * 4 + 3] = grid[i] ? 255 : 0;
      dots.putImageData(image, 0, 0);
      lay.globalCompositeOperation = 'copy';
      lay.drawImage(sketch, 0, 0);
      // What was walked is taken out of the sketch. Its edge is soft: one cell of the grid is stretched smoothly
      // over many dots. The grid covers the land a walker reaches; the coast beyond it always stays a sketch.
      lay.globalCompositeOperation = 'destination-out';
      lay.imageSmoothingEnabled = true;
      lay.imageSmoothingQuality = 'high';
      lay.filter = `blur(${Math.round((SHEET / CELLS) * 0.8 * (sheet.half / sheet.wide))}px)`;
      const [from, across] = [((sheet.wide - sheet.half) / (sheet.wide * 2)) * SHEET, (sheet.half / sheet.wide) * SHEET];
      lay.drawImage(holes, from, from, across, across);
      lay.filter = 'none';
    };
    redraw();
    veils.set(zone, { veil, redraw });
    return veil;
  }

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
    outline(pen, 'glade');
    pen.fillStyle = '#1d4638';
    pen.fill();
    const meadow = pen.createRadialGradient(0, 0, 6, 0, 0, 27);
    meadow.addColorStop(0, '#5f9a68');
    meadow.addColorStop(0.75, '#3f7d5a');
    meadow.addColorStop(1, 'rgba(29, 70, 56, 0)');
    disc(0, 0, 27, meadow);
    pen.globalCompositeOperation = 'multiply';
    outline(pen, 'glade');
    pen.fillStyle = brushed(pen, grassTile, 14);
    pen.fill();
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
  }

  /** `reach` is how far the map shows around the player; what lies further is marked at the rim, in its direction. */
  /**
   * Where the running quests send the player, as the map of one land shows it. A quest in that land stands at its
   * own place. The small map leads the walker (`guide`): there a quest elsewhere stands at the door that leads
   * towards it. The big map shows a land as it is: a quest under it or behind one of its doors stands at that
   * door, but a quest in another land is on that land's own map and not at the gate towards it (Antonia,
   * 2026-12-29). The map of an inside marks the way out for whatever lies outside.
   */
  function inSight(land: ZoneId, guide: boolean): ReturnType<MapsHost['objectives']> {
    const warren = LANDS[land].warren;
    return host.objectives()
      .flatMap((goal) => {
        const at = standsOn(land, guide, goal.x, goal.z);
        return at ? [{ ...goal, ...at }] : [];
      })
      // Inside the cave a badge only shows in a chamber the player has found: the rest has to be explored.
      .filter((goal) => !warren || roomsOf(land).has(warren.roomAt(goal.x, goal.z)?.id ?? warren.rooms[0].id));
  }

  /**
   * Where a spot of the world stands on the map of one land: itself, in that land; else the door towards it, where
   * the map shows such a thing (the small map always, the big map for what lies under the land or behind one of
   * its doors, an inside's map for whatever lies outside); else nowhere.
   */
  function standsOn(land: ZoneId, guide: boolean, x: number, z: number): { x: number; z: number } | null {
    const at = zoneAt(x);
    if (at === land) return { x, z };
    // The open land an inside lies in, however deep.
    let open = at;
    for (let over = above(open); over; over = above(over)) open = over;
    if (!guide && !LANDS[land].warren && open !== land) return null;
    const door = doorToward(land, at);
    return door ? { x: door.x, z: door.z } : null;
  }
  /** The mark of what the search shows, drawn round nought in a map's dots: a pale ring that beats, and a bright star in it. */
  function beacon(pen: CanvasRenderingContext2D, size = 1): void {
    const beat = (performance.now() / 1200) % 1;
    pen.save();
    pen.scale(size, size);
    pen.beginPath();
    pen.arc(0, 0, 9 + beat * 11, 0, Math.PI * 2);
    pen.lineWidth = 2.4;
    pen.strokeStyle = `rgba(150, 255, 236, ${0.9 * (1 - beat)})`;
    pen.stroke();
    pen.beginPath();
    pen.arc(0, 0, 9, 0, Math.PI * 2);
    pen.fillStyle = 'rgba(8, 30, 34, 0.72)';
    pen.fill();
    pen.lineWidth = 1.6;
    pen.strokeStyle = '#96ffec';
    pen.stroke();
    pen.beginPath();
    for (let i = 0; i < 8; i++) {
      const [r, turn] = [i % 2 ? 2.3 : 7.2, (i / 8) * Math.PI * 2 - Math.PI / 2];
      pen[i ? 'lineTo' : 'moveTo'](Math.cos(turn) * r, Math.sin(turn) * r);
    }
    pen.closePath();
    pen.fillStyle = '#eafffb';
    pen.fill();
    pen.restore();
  }
  /** A spirit's one mark, where its body lies: a pale headstone on a dark ground, in a ring that beats. */
  function headstone(pen: CanvasRenderingContext2D, size = 1): void {
    const beat = (performance.now() / 1500) % 1;
    pen.save();
    pen.scale(size, size);
    pen.beginPath();
    pen.arc(0, 0, 11 + beat * 12, 0, Math.PI * 2);
    pen.lineWidth = 2.2;
    pen.strokeStyle = `rgba(226, 238, 255, ${0.85 * (1 - beat)})`;
    pen.stroke();
    pen.beginPath();
    pen.arc(0, 0, 11, 0, Math.PI * 2);
    pen.fillStyle = 'rgba(10, 14, 22, 0.86)';
    pen.fill();
    pen.lineWidth = 1.6;
    pen.strokeStyle = '#e2eeff';
    pen.stroke();
    // The stone: upright, round at the top, on a low mound.
    pen.beginPath();
    pen.moveTo(-4.2, 5.4);
    pen.lineTo(-4.2, -1.6);
    pen.arc(0, -1.6, 4.2, Math.PI, 0);
    pen.lineTo(4.2, 5.4);
    pen.closePath();
    pen.fillStyle = '#eef4ff';
    pen.fill();
    pen.fillStyle = '#9fb0c6';
    pen.fillRect(-6.6, 5.4, 13.2, 1.7);
    pen.fillStyle = '#5d6c80';
    pen.fillRect(-2.2, -2.2, 4.4, 1.1);
    pen.fillRect(-2.2, 0.4, 4.4, 1.1);
    pen.restore();
  }
  /** The mark of what the maps point out: a spirit's grave, or else the search's own. */
  const pointOut = (pen: CanvasRenderingContext2D, size: number): void => (host.grave() ? headstone(pen, size) : beacon(pen, size));
  /**
   * What the search shows, as the map of one land shows it: each place once, a place in another land at the door
   * towards it. For a spirit that is its body and nothing else.
   */
  function soughtOn(land: ZoneId, guide: boolean): { x: number; z: number }[] {
    const seen = new Map<string, { x: number; z: number }>();
    const grave = host.grave();
    for (const spot of grave ? [grave] : (sought?.spots ?? [])) {
      const at = standsOn(land, guide, spot.x, spot.z);
      if (at) seen.set(`${at.x},${at.z}`, at);
    }
    return [...seen.values()];
  }

  type Goal = ReturnType<typeof inSight>[number];
  /**
   * The quest marks that stand on a map itself, in world metres. Marks that would lie on one another (two quests
   * handed in to one person, three behind one door) are set side by side in the order of their numbers. `unit` is
   * how many metres one dot of the map is, `reach` how far the map shows round the player. The picked quest's
   * comes last, so it is drawn over the others.
   */
  function goalsOn(land: ZoneId, guide: boolean, unit: number, reach: number): Goal[] {
    const gap = unit * 24;
    const placed: Goal[] = [];
    for (const goal of inSight(land, guide).filter((one) => Math.hypot(one.x - host.me.x, one.z - host.me.z) <= reach).sort((a, b) => a.n - b.n)) {
      let x = goal.x;
      while (placed.some((other) => Math.hypot(other.x - x, other.z - goal.z) < gap)) x += gap;
      placed.push({ ...goal, x });
    }
    return placed.sort((a, b) => Number(a.active) - Number(b.active));
  }

  /** As an angle, how far apart two marks on the small map's rim are set that point the same way. */
  const RIM_GAP = 0.25;
  /**
   * The quest marks on the small map's rim, for what lies out of view, in the canvas's own dots. Two that point the
   * same way stand beside each other; a mark that would lie under the land's name tag or a zoom button is set
   * further in, where it can be seen.
   */
  function onRim(): { goal: Goal; x: number; y: number }[] {
    const size = mini.width - 2 * MINI_MARGIN;
    const mid = MINI_MARGIN + size / 2;
    const out = size / 2 - 3;
    const reach = SPANS[span] * 0.875;
    const box = mini.getBoundingClientRect();
    const k = box.width ? mini.width / box.width : 1;
    const covers = [here, document.getElementById('minimap-in'), document.getElementById('minimap-out'), document.getElementById('minimap-hour')].flatMap((part) => {
      const rect = part && !part.hidden ? part.getBoundingClientRect() : null;
      return rect?.width ? [{ left: (rect.left - box.left) * k - 10, right: (rect.right - box.left) * k + 10, top: (rect.top - box.top) * k - 10, bottom: (rect.bottom - box.top) * k + 10 }] : [];
    });
    const placed: { goal: Goal; angle: number; x: number; y: number }[] = [];
    for (const goal of inSight(host.zone(), true).filter((one) => Math.hypot(one.x - host.me.x, one.z - host.me.z) > reach).sort((a, b) => a.n - b.n)) {
      let angle = Math.atan2(goal.z - host.me.z, goal.x - host.me.x);
      const taken = (): boolean => placed.some((other) => Math.abs(Math.atan2(Math.sin(other.angle - angle), Math.cos(other.angle - angle))) < RIM_GAP);
      for (let tries = 0; taken() && tries < 24; tries++) angle += RIM_GAP;
      let r = out;
      const at = (): { x: number; y: number } => ({ x: mid + Math.cos(angle) * r, y: mid + Math.sin(angle) * r });
      const hidden = (): boolean => covers.some((cover) => at().x > cover.left && at().x < cover.right && at().y > cover.top && at().y < cover.bottom);
      while (hidden() && r > out - 44) r -= 2;
      placed.push({ goal, angle, ...at() });
    }
    return placed.sort((a, b) => Number(a.goal.active) - Number(b.goal.active));
  }

  /** Where the quest marks are on a map's canvas, in its own dots: the small map's or the big one's. */
  /** Something on a map that can be pointed at: where it is on the canvas, in its own dots, and the card that tells about it. */
  interface Spot {
    x: number;
    y: number;
    r: number;
    card(): { title: string; lines: string[] } | null;
    /** What a click on it does, where it does anything. */
    act?(): void;
  }
  /**
   * Everything on a map that tells something when it is pointed at, the foremost first: quest marks, other
   * players and the people of the land. Creatures are on no map: where they are is found by looking.
   */
  function spots(small: boolean): Spot[] {
    if (!small && realm) {
      // On the realm only the ways in to what lies under ground or behind a door tell their name.
      const view = realmView(big.width);
      return insides().flatMap((inside) => {
        const at = view.spot(inside.zone, inside.x, inside.z);
        return at ? [{ x: at.x, y: at.y, r: 9, card: () => ({ title: inside.name, lines: [...(LANDS[inside.to].dungeon ? ['Dungeon'] : []), known(inside.to), 'Click to see its map'] }) }] : [];
      });
    }
    const zone = small ? host.zone() : shown();
    const me = host.me;
    // From a place in the world to a place on the canvas. On the small map what lies beyond the rim is left out,
    // or with `rim` set on the rim in its direction, the way it is drawn.
    let place: (x: number, z: number, rim?: number) => { x: number; y: number; far: boolean } | null;
    if (small) {
      const size = mini.width - 2 * MINI_MARGIN;
      const scale = size / (SPANS[span] * 2);
      const reach = SPANS[span] * 0.875;
      const mid = MINI_MARGIN + size / 2;
      place = (x, z, rim) => {
        const [dx, dz] = [x - me.x, z - me.z];
        const away = Math.hypot(dx, dz);
        if (away <= reach) return { x: mid + dx * scale, y: mid + dz * scale, far: false };
        return rim === undefined ? null : { x: mid + (dx / away) * rim, y: mid + (dz / away) * rim, far: true };
      };
    } else {
      const disc = zoneDisc(zone);
      const inside = zone !== 'glade';
      const scale = big.width / (spanOf(zone) * 2);
      place = (x, z) => ({ x: big.width / 2 + (x - (inside ? disc.x : 0)) * scale, y: big.height / 2 + (z - (inside ? disc.z : 0)) * scale, far: false });
    }
    const list: Spot[] = [];
    const rim = (mini.width - 2 * MINI_MARGIN) / 2;
    // The quest marks, where they are drawn: on the map itself, and on the small map's rim for what is out of view.
    for (const goal of goalsOn(zone, small, small ? (SPANS[span] * 2) / (mini.width - 2 * MINI_MARGIN) : (spanOf(zone) * 2) / big.width, small ? SPANS[span] * 0.875 : Infinity)) {
      const at = place(goal.x, goal.z);
      if (at) list.push({ x: at.x, y: at.y, r: 15, card: () => host.about(goal.n), act: () => host.pick(goal.n) });
    }
    if (small) for (const mark of onRim()) list.push({ x: mark.x, y: mark.y, r: 9.5, card: () => host.about(mark.goal.n), act: () => host.pick(mark.goal.n) });
    for (const other of host.others()) {
      if (zoneAt(other.x) !== zone) continue;
      // A party mate too far off sits on the small map's rim; anyone else shows only while in view.
      const at = place(other.x, other.z, other.friend ? rim * 0.875 : undefined);
      if (at) list.push({ x: at.x, y: at.y, r: other.friend ? 9 : 5, card: () => ({ title: other.name, lines: [`Level ${other.level}`, other.friend ? 'In your party' : 'Another player'] }) });
    }
    for (const door of dungeonDoors(zone)) {
      const at = place(door.x, door.z);
      if (at) list.push({ x: at.x, y: at.y, r: DUNGEON_SIGN + 1, card: () => ({ title: LANDS[door.to].name, lines: ['Dungeon', 'What falls there stays down while anybody is inside.', 'Go with a party.'] }) });
    }
    for (const find of host.finds()) {
      if (zoneAt(find.x) !== zone) continue;
      const at = place(find.x, find.z);
      if (at) list.push({ x: at.x, y: at.y, r: FIND_R + 1, card: () => ({ title: find.name, lines: [find.away ? 'Gathered for now. It comes back.' : 'You have gathered here before.'] }) });
    }
    for (const spot of soughtOn(zone, small)) {
      const at = place(spot.x, spot.z);
      if (at) list.push({ x: at.x, y: at.y, r: 12, card: () => (host.grave() ? { title: 'Your body', lines: ['Walk there to live again.'] } : { title: sought?.title ?? '', lines: [sought?.line ?? '', 'Your search shows this. Switch it off at the map.'].filter(Boolean) }) });
    }
    for (const target of host.grave() ? [] : host.targets) {
      if (!target.npc || zoneAt(target.x) !== zone) continue;
      const at = place(target.x, target.z);
      if (!at) continue;
      const person = NPCS[target.npc];
      const what = target.marked === 'turnIn' ? 'Waits for you to hand in a quest' : target.marked === 'offer' ? 'Has a quest for you' : target.marked === 'waiting' ? 'Waits for you to finish a quest' : null;
      list.push({ x: at.x, y: at.y, r: target.marked ? 11 : 5, card: () => ({ title: person.name, lines: [...(person.role ? [person.role] : []), ...(person.wares ? ['Merchant'] : []), ...(what ? [what] : [])] }) });
    }
    return list;
  }
  // Pointing at anything marked, on either map, shows a card about it.
  /** Where a pointer is on a map's canvas, in the canvas's own dots, and the marked thing under it. */
  const under = (canvas: HTMLCanvasElement, small: boolean, event: MouseEvent): { box: DOMRect; k: number; x: number; y: number; hit: Spot | undefined } => {
    const box = canvas.getBoundingClientRect();
    const k = canvas.width / box.width;
    const [x, y] = [(event.clientX - box.left) * k, (event.clientY - box.top) * k];
    return { box, k, x, y, hit: spots(small).find((spot) => Math.hypot(spot.x - x, spot.y - y) <= spot.r + 2) };
  };
  for (const [canvas, small] of [[mini, true], [big, false]] as const) {
    // A click on a quest's mark picks that quest out.
    canvas.addEventListener('click', (event) => {
      // While a place to travel to is picked on the big map, a click there means the place, not the mark on it.
      if (!small && picking) return;
      under(canvas, small, event).hit?.act?.();
    });
    canvas.addEventListener('pointermove', (event) => {
      const { box, k, x, y, hit } = under(canvas, small, event);
      const card = hit ? hit.card() : null;
      // On the realm's sheet the lands themselves are pointed at: the one under the pointer lights up and says how much of it is known.
      const land = !small && realm ? landAt(x, y, canvas.width) : null;
      if (!small && realm && (card ? null : land) !== pointed) {
        pointed = card ? null : land;
        drawBig();
      }
      canvas.classList.toggle('map-opening', !small && realm && (!!card || !!land));
      canvas.classList.toggle('map-pointing', !!card && !(!small && realm));
      if (!card && land) {
        // A land says what levels live in it, in the colour of how they stand to the player's own.
        const levels = levelsIn(land);
        return showTipAt(new DOMRect(event.clientX - 7, event.clientY - 7, 14, 14), LANDS[land].name, [...(levels ? oddsLook(levels, host.level()).lines : []), known(land), 'Click to see its map']);
      }
      if (!hit || !card) return hideTip();
      showTipAt(new DOMRect(box.left + (hit.x - hit.r) / k, box.top + (hit.y - hit.r) / k, (2 * hit.r) / k, (2 * hit.r) / k), card.title, card.lines);
    });
    canvas.addEventListener('pointerleave', () => {
      canvas.classList.remove('map-pointing', 'map-opening');
      hideTip();
      if (!small && pointed) {
        pointed = null;
        drawBig();
      }
    });
  }

  function marks(pen: CanvasRenderingContext2D, unit: number, reach: number, here: ZoneId = host.zone()): void {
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
    // A spirit's map shows no people.
    for (const target of host.grave() ? [] : host.targets) {
      if (target.npc && zoneAt(target.x) === here) {
        if (target.marked) sign(target.x, target.z, target.marked === 'turnIn' ? '!' : '?', target.marked === 'waiting');
        else dot(target.x, target.z, unit * 2.2, '#b9b3a3');
      }
      // Things a quest wants are not drawn one by one; the numbered badge says where to look.
    }
    const { x, z } = host.me;
    const ry = host.heading();
    // The way into a dungeon wears the dungeon's sign, on the big map always and on the small one while it is in view.
    for (const door of dungeonDoors(here)) {
      if (Math.hypot(door.x - x, door.z - z) > reach) continue;
      pen.save();
      pen.translate(door.x, door.z);
      pen.scale(unit, unit);
      dungeonSign(pen, DUNGEON_SIGN);
      pen.restore();
    }
    // The gathering places found so far: the bag's icon of what grows or lies there, in a small round frame.
    for (const find of host.finds()) {
      if (zoneAt(find.x) !== here || Math.hypot(find.x - x, find.z - z) > reach) continue;
      const picture = findArt(find.item);
      if (!picture) continue;
      pen.save();
      pen.translate(find.x, find.z);
      pen.scale(unit, unit);
      pen.globalAlpha = find.away ? 0.55 : 1;
      pen.beginPath();
      pen.arc(0, 0, FIND_R, 0, Math.PI * 2);
      pen.save();
      pen.clip();
      pen.drawImage(picture, -FIND_R, -FIND_R, FIND_R * 2, FIND_R * 2);
      pen.restore();
      pen.lineWidth = 1.2;
      pen.strokeStyle = find.away ? '#6b7478' : '#c9a25a';
      pen.stroke();
      pen.restore();
    }
    // What the search was asked to show: its own mark, unlike any other on the map.
    for (const at of soughtOn(here, Number.isFinite(reach))) {
      if (Math.hypot(at.x - x, at.z - z) > reach) continue;
      pen.save();
      pen.translate(at.x, at.z);
      pen.scale(unit, unit);
      // On the big map, where a land is small, the mark is larger.
      pointOut(pen, Number.isFinite(reach) ? 1 : 1.5);
      pen.restore();
    }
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
    // Where to go for each running quest: a round badge with the quest's number from the list.
    // The small map has a reach and leads the walker; the big map, which has none, shows the land as it is.
    // What lies beyond the small map's rim is not drawn on it: it gets a small mark on the rim (`onRim`).
    for (const goal of goalsOn(here, Number.isFinite(reach), unit, reach)) {
      const gx = goal.x;
      const gz = goal.z;
      // A quest that is ready to hand in shows as the golden `!`, in a glow if it is the picked one.
      if (goal.ready) {
        if (goal.active) dot(gx, gz, unit * 15, 'rgba(255, 214, 80, 0.45)');
        sign(gx, gz, '!', false);
        continue;
      }
      pen.save();
      pen.translate(gx, gz);
      pen.scale(unit, unit);
      badge(pen, String(goal.n), goal.active, 10.5);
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
  // The wheel zooms over the land's name tag as well: it lies on the small map's rim.
  for (const part of [mini, here]) {
    part?.addEventListener('wheel', (event) => {
      event.preventDefault();
      zoom(Math.sign(event.deltaY));
    });
  }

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
    marks(pen, 1 / scale, reach);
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
    // The mark sits on the gold rim, half on the map and half outside it.
    for (const mark of onRim()) {
      pen.save();
      pen.translate(mark.x - MINI_MARGIN, mark.y - MINI_MARGIN);
      badge(pen, mark.goal.ready ? '!' : String(mark.goal.n), mark.goal.active, 6.8);
      pen.restore();
    }
    // What the search shows and is out of view: its mark, small, on the rim towards the nearest of it.
    const { x: mx, z: mz } = host.me;
    const near = soughtOn(host.zone(), true).map((at) => ({ ...at, away: Math.hypot(at.x - mx, at.z - mz) })).sort((a, b) => a.away - b.away)[0];
    if (near && near.away > reach) {
      pen.save();
      pen.translate(size / 2 + ((near.x - mx) / near.away) * (size / 2 - 1), size / 2 + ((near.z - mz) / near.away) * (size / 2 - 1));
      // A spirit's grave is the one thing its map shows: it may be larger.
      pointOut(pen, host.grave() ? 0.82 : 0.62);
      pen.restore();
    }
  }

  /** Writes an area's name into its map like on an old chart: spaced, slanted, in faded ink. */
  function inked(pen: CanvasRenderingContext2D, size: number, name: string, y: number, x = size / 2, tall = 0.04, onPaper = false): void {
    pen.save();
    pen.font = `italic 600 ${Math.round(size * tall)}px 'Cormorant Garamond', Georgia, serif`;
    pen.textAlign = 'center';
    pen.letterSpacing = `${Math.round(size * tall * 0.3)}px`;
    // On a painted map the paper is light: the names are written in brown ink. On a drawn one they are pale.
    pen.fillStyle = onPaper ? `rgba(48, 28, 12, ${tall < 0.04 ? 0.9 : 0.6})` : tall < 0.04 ? 'rgba(244, 236, 208, 0.62)' : 'rgba(232, 222, 190, 0.34)';
    if (onPaper) {
      // A pale edge round each letter, so the brown ink stands out from the brown paper under it.
      pen.lineJoin = 'round';
      pen.lineWidth = size * tall * 0.16;
      pen.strokeStyle = 'rgba(244, 226, 184, 0.55)';
      pen.strokeText(tr(name), x, y);
    }
    pen.fillText(tr(name), x, y);
    pen.restore();
  }

  /**
   * A land's name on its map: gold capitals on a ribbon at the foot of the sheet, its middle a little raised and
   * its two ends folded back into swallow tails.
   */
  function ribbon(pen: CanvasRenderingContext2D, size: number, name: string, at?: { x: number; y: number; tall: number }): void {
    const text = tr(name).toUpperCase();
    const tall = at?.tall ?? size * 0.052;
    pen.save();
    pen.font = `700 ${Math.round(tall * 0.6)}px 'Cormorant Garamond', Georgia, serif`;
    pen.letterSpacing = `${Math.round(tall * 0.17)}px`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    const wide = Math.max(pen.measureText(text).width + tall * 1.5, at ? 0 : size * 0.22);
    const [cx, cy] = at ? [at.x, at.y] : [size / 2, size - tall * 1.3];
    const [bow, drop, tail] = [tall * 0.13, tall * 0.3, tall * 0.9];
    pen.lineJoin = 'round';
    pen.lineWidth = Math.max(size * 0.0022, 1);
    pen.strokeStyle = '#24150a';
    pen.shadowColor = 'rgba(0, 0, 0, 0.55)';
    pen.shadowBlur = tall * 0.3;
    pen.shadowOffsetY = tall * 0.1;
    // The two tails first: they lie behind the band and a little lower.
    for (const side of [-1, 1]) {
      const edge = cx + (side * wide) / 2;
      const [inner, end] = [edge - side * tall * 0.44, edge + side * tail];
      const [top, foot] = [cy - tall / 2 + bow + drop, cy + tall / 2 + bow + drop];
      pen.beginPath();
      pen.moveTo(inner, top);
      pen.lineTo(end, top + bow);
      pen.lineTo(end - side * tall * 0.36, (top + foot) / 2 + bow);
      pen.lineTo(end, foot + bow);
      pen.lineTo(inner, foot);
      pen.closePath();
      pen.fillStyle = '#5b3f1d';
      pen.fill();
      pen.stroke();
    }
    pen.shadowColor = 'transparent';
    // The fold that joins each tail to the band.
    for (const side of [-1, 1]) {
      const edge = cx + (side * wide) / 2;
      pen.beginPath();
      pen.moveTo(edge, cy + tall / 2 + bow);
      pen.lineTo(edge - side * tall * 0.44, cy + tall / 2 + bow + drop);
      pen.lineTo(edge - side * tall * 0.44, cy + tall / 2 + bow * 0.6);
      pen.closePath();
      pen.fillStyle = '#2a1a0b';
      pen.fill();
    }
    // The band: both long edges bow upwards in the middle.
    const band = (inset: number): void => {
      pen.beginPath();
      pen.moveTo(cx - wide / 2 + inset, cy - tall / 2 + bow + inset);
      pen.quadraticCurveTo(cx, cy - tall / 2 - bow + inset, cx + wide / 2 - inset, cy - tall / 2 + bow + inset);
      pen.lineTo(cx + wide / 2 - inset, cy + tall / 2 + bow - inset);
      pen.quadraticCurveTo(cx, cy + tall / 2 - bow - inset, cx - wide / 2 + inset, cy + tall / 2 + bow - inset);
      pen.closePath();
    };
    const cloth = pen.createLinearGradient(0, cy - tall / 2, 0, cy + tall / 2 + bow);
    cloth.addColorStop(0, '#9a7436');
    cloth.addColorStop(0.45, '#7c5a28');
    cloth.addColorStop(1, '#54391a');
    band(0);
    pen.fillStyle = cloth;
    pen.fill();
    pen.stroke();
    // A fine line of gold just inside the edge.
    band(tall * 0.1);
    pen.lineWidth = Math.max(size * 0.0012, 0.75);
    pen.strokeStyle = 'rgba(240, 208, 130, 0.5)';
    pen.stroke();
    const gold = pen.createLinearGradient(0, cy - tall * 0.3, 0, cy + tall * 0.3);
    gold.addColorStop(0, '#fbeab0');
    gold.addColorStop(1, '#d9a548');
    pen.shadowColor = 'rgba(20, 10, 2, 0.85)';
    pen.shadowBlur = 0;
    pen.shadowOffsetY = Math.max(size * 0.0016, 1);
    pen.fillStyle = gold;
    pen.fillText(text, cx, cy + tall * 0.04);
    pen.restore();
  }

  /**
   * Zoomed out, the big map shows the whole realm: every open land in its place, each set against the gate that
   * leads to it, so the ways run on from one into the next. Caves, cellars and other insides have no place of
   * their own; they are marked where their door is.
   */
  let realm = false;
  /** The land whose map is looked at, when it is another than the one the player stands in. */
  let looking: ZoneId | null = null;
  const shown = (): ZoneId => looking ?? host.zone();
  /** The land of the realm's sheet that the pointer is over. */
  let pointed: ZoneId | null = null;
  /** Who waits for a place to be picked on the map (`pickPlace`), while someone does. */
  let picking: ((spot: Place | null) => void) | null = null;
  /** The land whose region's sheet is shown. */
  let regional: ZoneId | null = null;
  /** The land the map is about: the one whose region's sheet is shown, or the one whose own map is. */
  const beheld = (): ZoneId => (realm ? (regional ?? host.zone()) : shown());
  /**
   * The area of the world the map is in (src/worldplan.ts): its sheet is what used to be the realm's, with the
   * game's lands that lie in it set out on the area's own ground (Antonia, 2026-12-29: the Lantern Isle is a
   * round isle with its lands on it and mountains for the rest; Pirate Cove is a town on a continent's coast and
   * no island of its own).
   */
  const region = (): Area | null => areaOf(beheld());
  const open = (zone: ZoneId): boolean => !LANDS[zone].warren;
  /**
   * Where the open lands of one region lie to each other, in metres from the first of them: each is set against
   * the gate that leads to it. A land that is only sailed to lies in another region.
   */
  const groups = new Map<ZoneId, Map<ZoneId, { x: number; z: number }>>();
  function groupOf(first: ZoneId): Map<ZoneId, { x: number; z: number }> {
    const kept = groups.get(first);
    if (kept) return kept;
    const at = new Map<ZoneId, { x: number; z: number }>([[first, { x: 0, z: 0 }]]);
    for (let grew = true; grew; ) {
      grew = false;
      for (const door of DOORS) {
        const to = zoneAt(door.to[0]);
        const from = at.get(door.zone);
        if (!from || at.has(to) || door.ship || LANDS[door.zone].warren || LANDS[to].warren) continue;
        const back = DOORS.find((one) => one.zone === to && !one.ship && zoneAt(one.to[0]) === door.zone);
        if (!back) continue;
        const [here, there] = [zoneDisc(door.zone), zoneDisc(to)];
        // The two gates face each other over a few steps of no man's land, the way the first one looks out.
        const out = Math.hypot(door.x - here.x, door.z - here.z) || 1;
        at.set(to, { x: from.x + (door.x - here.x) * (1 + REALM_GAP / out) - (back.x - there.x), z: from.z + (door.z - here.z) * (1 + REALM_GAP / out) - (back.z - there.z) });
        grew = true;
      }
    }
    groups.set(first, at);
    return at;
  }
  /** The open lands on the region's sheet that is shown, each with its place among them. */
  function realmPlaces(area: Area | null = region()): Map<ZoneId, { x: number; z: number }> {
    const lands = area?.lands;
    const first = lands?.find(open);
    return new Map(first ? [...groupOf(first)].filter(([zone]) => lands?.includes(zone)) : []);
  }
  /**
   * Where the middle of an open land lies on the world's sheet: the first land of its region at the region's
   * heart, the others from there by their gates. This one place is what every map of the land, of its region
   * and of the world is drawn from.
   */
  function unitOf(zone: ZoneId): [number, number] | null {
    const area = areaOf(zone);
    const first = area?.lands?.find(open);
    const place = first ? groupOf(first).get(zone) : undefined;
    return area?.heart && place ? [area.heart[0] + place.x / METRES, area.heart[1] + place.z / METRES] : null;
  }
  /** A spot of an open land on the world's sheet. */
  function unitAt(zone: ZoneId, x: number, z: number): [number, number] | null {
    const [unit, disc] = [unitOf(zone), zoneDisc(zone)];
    return unit ? [unit[0] + (x - disc.x) / METRES, unit[1] + (z - disc.z) / METRES] : null;
  }
  /** Every way by ship of the game, from pier to pier. */
  const sailings = (): { from: (typeof DOORS)[number]; to: (typeof DOORS)[number] }[] => {
    const piers = DOORS.filter((door) => door.ship && unitOf(door.zone));
    return piers.flatMap((from, i) => piers.slice(i + 1).filter((to) => zoneAt(to.to[0]) === zoneAt(from.to[0])).map((to) => ({ from, to })));
  };
  /** The crossings by ship that leave from a land of the sheet that is shown: its pier, and the pier that is sailed to. */
  function crossings(): { from: (typeof DOORS)[number]; to: (typeof DOORS)[number] }[] {
    const here = realmPlaces();
    return sailings().flatMap(({ from, to }) => (here.has(from.zone) ? [{ from, to }] : here.has(to.zone) ? [{ from: to, to: from }] : []));
  }
  /**
   * From a spot in a land to a spot on the region's sheet. Every open land has its place in the world, so a land
   * of another region comes to lie beyond the sheet's rim.
   */
  function realmView(size: number, area: Area | null = region()): { scale: number; frame: View; spot(zone: ZoneId, x: number, z: number): { x: number; y: number } | null } {
    const frame = area ? atlas.frame(area, size) : { k: 1, ox: 0, oy: 0 };
    return {
      scale: frame.k / METRES,
      frame,
      spot(zone, x, z) {
        const unit = unitAt(zone, x, z);
        return unit ? { x: frame.ox + unit[0] * frame.k, y: frame.oy + unit[1] * frame.k } : null;
      },
    };
  }
  /** The doors from an open land into an inside, with that inside and its name: what the realm marks besides its lands. */
  const insides = (): { zone: ZoneId; to: ZoneId; x: number; z: number; name: string }[] =>
    DOORS.filter((door) => !LANDS[door.zone].warren && LANDS[zoneAt(door.to[0])].warren).map((door) => ({ zone: door.zone, to: zoneAt(door.to[0]), x: door.x, z: door.z, name: LANDS[zoneAt(door.to[0])].name }));
  /** Where the player is, as a spot in an open land: under ground, the door that leads down there. */
  function standing(): { zone: ZoneId; x: number; z: number } {
    let [zone, x, z] = [host.zone(), host.me.x, host.me.z];
    for (let depth = 0; depth < 3 && LANDS[zone].warren; depth++) {
      const door = DOORS.find((one) => zoneAt(one.to[0]) === zone && one.zone !== zone);
      if (!door) break;
      [zone, x, z] = [door.zone, door.x, door.z];
    }
    return { zone, x, z };
  }
  /** The gates of a land that lead on over land into a neighbour: where two lands of the realm meet. */
  const gatesOf = (zone: ZoneId): (typeof DOORS)[number][] => DOORS.filter((door) => door.zone === zone && !door.ship && !LANDS[zoneAt(door.to[0])].warren);
  /** Keeps what is drawn next on a land's own side of its gates, so that a neighbour's fringe does not lie over it. */
  function ownSide(pen: CanvasRenderingContext2D, view: ReturnType<typeof realmView>, zone: ZoneId, size: number): void {
    const disc = zoneDisc(zone);
    for (const door of gatesOf(zone)) {
      const gate = view.spot(zone, door.x, door.z);
      const out = Math.hypot(door.x - disc.x, door.z - disc.z) || 1;
      const [nx, ny] = [(door.x - disc.x) / out, (door.z - disc.z) / out];
      if (!gate) continue;
      const [ex, ey, far] = [gate.x + nx * (REALM_GAP / 2) * view.scale, gate.y + ny * (REALM_GAP / 2) * view.scale, size * 3];
      pen.beginPath();
      pen.moveTo(ex - ny * far, ey + nx * far);
      pen.lineTo(ex + ny * far, ey - nx * far);
      pen.lineTo(ex + ny * far - nx * far, ey - nx * far - ny * far);
      pen.lineTo(ex - ny * far - nx * far, ey + nx * far - ny * far);
      pen.closePath();
      pen.clip();
    }
  }
  /** Draws something of a land in the land's own metres, at its place on the realm's sheet; with `own`, only on its side of its gates. */
  function inLandSpace(pen: CanvasRenderingContext2D, view: ReturnType<typeof realmView>, zone: ZoneId, size: number, own: boolean, draw: () => void): void {
    const disc = zoneDisc(zone);
    const middle = view.spot(zone, disc.x, disc.z);
    if (!middle) return;
    pen.save();
    if (own) ownSide(pen, view, zone, size);
    pen.translate(middle.x, middle.y);
    pen.scale(view.scale, view.scale);
    pen.translate(-disc.x, -disc.z);
    draw();
    pen.restore();
  }
  /** The land of the realm that lies under a spot of its sheet. */
  function landAt(x: number, y: number, size: number): ZoneId | null {
    const view = realmView(size);
    for (const [zone] of realmPlaces()) {
      const disc = zoneDisc(zone);
      const middle = view.spot(zone, disc.x, disc.z);
      if (!middle) continue;
      const [dx, dz] = [(x - middle.x) / view.scale, (y - middle.y) / view.scale];
      if (Math.hypot(dx, dz) > disc.r * coast(zone, Math.atan2(dx, dz))) continue;
      // Beyond one of its gates the ground is the neighbour's.
      const beyond = gatesOf(zone).some((door) => {
        const out = Math.hypot(door.x - disc.x, door.z - disc.z) || 1;
        const [nx, nz] = [(door.x - disc.x) / out, (door.z - disc.z) / out];
        return (dx - (door.x - disc.x) - nx * (REALM_GAP / 2)) * nx + (dz - (door.z - disc.z) - nz * (REALM_GAP / 2)) * nz > 0;
      });
      if (!beyond) return zone;
    }
    return null;
  }
  /**
   * How much of a land the player has seen so far, from 0 to 1: of an open land the ground within its rim, of an
   * inside its chambers.
   */
  function walked(zone: ZoneId): number {
    const warren = LANDS[zone].warren;
    if (warren) return roomsOf(zone).size / Math.max(warren.rooms.length, 1);
    const [grid, sheet, disc] = [seenOf(zone), sheetOf(zone), zoneDisc(zone)];
    let [all, got] = [0, 0];
    for (let i = 0; i < CELLS * CELLS; i++) {
      const [cx, cz] = [(((i % CELLS) + 0.5) / CELLS) * 2 - 1, ((Math.floor(i / CELLS) + 0.5) / CELLS) * 2 - 1];
      if (Math.hypot(cx, cz) * sheet.half > disc.r - 8) continue;
      all++;
      got += grid[i];
    }
    return all ? got / all : 0;
  }
  /** What a card says about how much of a land is known. */
  const known = (zone: ZoneId): string => (walked(zone) > 0 ? `Discovered ${Math.max(Math.round(walked(zone) * 100), 1)} %` : 'Not yet discovered');
  /** Numbers from a seed, the same every time: what is drawn on the realm's sheet does not jump about. */
  const seeded = (seed: number): (() => number) => () => ((seed = (seed * 16807) % 2147483647) % 100000) / 100000;
  /** A small sign in ink, standing on a spot: a tree, a willow, a palm, a house or a tower. `s` is how tall it is. */
  function sign(pen: CanvasRenderingContext2D, kind: 'trees' | 'willows' | 'palms' | 'house' | 'tower', x: number, z: number, s: number): void {
    pen.beginPath();
    if (kind === 'trees') {
      // A fir: two tiers over a short trunk.
      for (const [foot, top, wide] of [[0, 0.62, 0.36], [0.34, 1, 0.26]]) {
        pen.moveTo(x - wide * s, z - foot * s);
        pen.lineTo(x, z - top * s);
        pen.lineTo(x + wide * s, z - foot * s);
        pen.closePath();
      }
      pen.moveTo(x, z);
      pen.lineTo(x, z + 0.16 * s);
    } else if (kind === 'willows') {
      // A round crown with strands hanging from it.
      pen.arc(x, z - 0.62 * s, 0.4 * s, Math.PI, 0);
      for (const out of [-0.4, -0.2, 0.2, 0.4]) {
        pen.moveTo(x + out * s, z - 0.6 * s);
        pen.lineTo(x + out * 1.1 * s, z - (0.18 + Math.abs(out) * 0.3) * s);
      }
      pen.moveTo(x, z - 0.62 * s);
      pen.lineTo(x, z + 0.1 * s);
    } else if (kind === 'palms') {
      // A leaning trunk and five fronds.
      pen.moveTo(x, z);
      pen.quadraticCurveTo(x + 0.04 * s, z - 0.5 * s, x + 0.22 * s, z - 0.95 * s);
      for (const [out, down] of [[-0.5, 0.12], [-0.34, -0.18], [0.02, -0.3], [0.38, -0.14], [0.5, 0.16]]) {
        pen.moveTo(x + 0.22 * s, z - 0.95 * s);
        pen.quadraticCurveTo(x + (0.22 + out * 0.6) * s, z - (1.1 - down * 0.2) * s, x + (0.22 + out) * s, z - (0.95 - down) * s);
      }
    } else {
      // A house under a pointed roof; a tower is the same, taller and slimmer.
      const [wide, tall] = kind === 'tower' ? [0.2, 0.9] : [0.3, 0.4];
      pen.rect(x - wide * s, z - tall * s, wide * 2 * s, tall * s);
      pen.moveTo(x - (wide + 0.08) * s, z - tall * s);
      pen.lineTo(x, z - (tall + (kind === 'tower' ? 0.5 : 0.36)) * s);
      pen.lineTo(x + (wide + 0.08) * s, z - tall * s);
    }
    pen.fill();
    pen.stroke();
  }
  /** A name written across the realm's sheet in brown ink, in capitals: on one line, or on two where it is too long for its room. */
  function lettered(pen: CanvasRenderingContext2D, name: string, x: number, y: number, tall: number, room: number, faint = false): void {
    const text = tr(name).toUpperCase();
    pen.save();
    pen.font = `600 ${Math.round(tall)}px 'Cormorant Garamond', Georgia, serif`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.letterSpacing = `${Math.round(tall * 0.14)}px`;
    let lines = [text];
    // A name a little too long is written smaller; one far too long goes on two lines.
    const fits = room / pen.measureText(text).width;
    if (fits < 0.55 && text.includes(' ')) {
      const words = text.split(' ');
      let cut = 1;
      for (let at = 1; at < words.length; at++) if (Math.abs(words.slice(0, at).join(' ').length - text.length / 2) < Math.abs(words.slice(0, cut).join(' ').length - text.length / 2)) cut = at;
      lines = [words.slice(0, cut).join(' '), words.slice(cut).join(' ')];
    } else if (fits < 1) {
      tall *= fits;
      pen.font = `600 ${Math.round(tall)}px 'Cormorant Garamond', Georgia, serif`;
      pen.letterSpacing = `${Math.round(tall * 0.14)}px`;
    }
    pen.lineJoin = 'round';
    pen.lineWidth = tall * 0.2;
    pen.strokeStyle = `rgba(246, 230, 188, ${faint ? 0.5 : 0.74})`;
    pen.fillStyle = `rgba(52, 30, 10, ${faint ? 0.64 : 0.94})`;
    lines.forEach((line, i) => {
      const at = y + (i - (lines.length - 1) / 2) * tall * 1.02;
      pen.strokeText(line, x, at);
      pen.fillText(line, x, at);
    });
    pen.restore();
  }
  /**
   * The realm's sheet: old paper with the sea hatched in, the lands as plain tinted grounds inside a pale band of
   * shallows, a few signs in ink on each (trees, willows, a town, palms), the ways between their gates, the
   * crossings by ship, and every name written across its land. A land nobody has set foot in yet is left the
   * colour of the paper. It is painted once and kept until something on it changes.
   */
  let sheet: { key: string; canvas: HTMLCanvasElement } | null = null;
  /** The mark of a region's sheet: of the world as its frame shows it, and of where the region's lands lie on it. */
  const regionMark = (size: number, area: Area | null): string =>
    atlas.markOf(size, realmView(size, area).frame, JSON.stringify([area?.heart, [...realmPlaces(area)].map(([zone, at]) => [zone, Math.round(at.x), Math.round(at.z), zoneDisc(zone).r])]));
  /**
   * A region's sheet has two layers, like the world's (src/worldmap.ts): its ground is the painting made of it,
   * if there is one for the plan as it is, or else the concept drawn here; over either lie the names, the ways in
   * to what is under ground, and the ships. `bare` is the concept alone with nothing written on it, of any
   * region and all in full colour: what an image model paints from.
   */
  function realmSheet(size: number, area: Area | null = region(), bare = false): HTMLCanvasElement {
    const lands = [...realmPlaces(area).keys()];
    const picture = bare || !area ? null : atlas.painting(sheetId(area), regionMark(size, area));
    const key = `${size} ${area?.id} ${lands.map((zone) => (walked(zone) > 0 ? 1 : 0)).join('')} ${document.fonts.check("600 20px 'Cormorant Garamond'") ? 1 : 0} ${tr(area?.name ?? '')} ${picture ? 'painted' : 'drawn'}`;
    if (!bare && sheet?.key === key) return sheet.canvas;
    const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
    if (!bare) sheet = { key, canvas };
    const pen = canvas.getContext('2d');
    if (!pen) return canvas;
    const view = realmView(size, area);
    const stain = (x: number, y: number, r: number, colour: string): void => {
      const blot = pen.createRadialGradient(x, y, 0, x, y, r);
      blot.addColorStop(0, colour);
      blot.addColorStop(1, 'rgba(0, 0, 0, 0)');
      pen.fillStyle = blot;
      pen.fillRect(x - r, y - r, r * 2, r * 2);
    };
    // Under the lands lies the world as it is there: the sea, the region's own coast, its neighbours, and what is
    // wild between the lands.
    const rounds = lands.flatMap((zone) => {
      const disc = zoneDisc(zone);
      const at = view.spot(zone, disc.x, disc.z);
      return at ? [{ x: at.x, y: at.y, r: disc.r * view.scale * 1.12 }] : [];
    });
    if (picture) {
      pen.drawImage(picture, 0, 0, size, size);
      atlas.lettering(pen, size, view.frame, area);
    } else pen.drawImage(atlas.ground(size, view.frame, { key: bare ? 'draft' : 'region', focus: area, clear: rounds, names: true, bare }), 0, 0);
    // The concept's lands: each a soft patch of its own ground on the region's, with its ways and a few signs. No
    // line is drawn round a land (Antonia, 2026-12-29: no circles round every land); a painting has them in it.
    for (const zone of picture ? [] : lands) {
      const walkedIn = bare || walked(zone) > 0;
      const look = REALM_LOOKS[zone] ?? { tint: '#a9a070', sign: 'trees' as const };
      const disc = zoneDisc(zone);
      const ink = `rgba(58, 38, 14, ${walkedIn ? 0.66 : 0.3})`;
      inLandSpace(pen, view, zone, size, true, () => {
        outline(pen, zone);
        pen.fillStyle = pen.strokeStyle = walkedIn ? look.tint : '#cfbd8e';
        pen.globalAlpha = 0.86;
        pen.fill();
        // Its edge is no line: the ground thins out into the region's over a stretch of some twenty metres.
        pen.lineJoin = 'round';
        pen.globalAlpha = 0.15;
        for (let wide = 6; wide <= 42; wide += 6) {
          pen.lineWidth = wide;
          pen.stroke();
        }
        pen.globalAlpha = 1;
        pen.save();
        pen.clip();
        // The ground is not one flat colour: lighter and darker patches lie on it.
        const dab = seeded(ZONE_IDS.indexOf(zone) * 977 + 31);
        for (let k = 0; k < 26; k++) {
          const [a, far, r] = [dab() * Math.PI * 2, Math.sqrt(dab()) * disc.r * 1.1, disc.r * (0.12 + dab() * 0.22)];
          stain(disc.x + Math.sin(a) * far, disc.z + Math.cos(a) * far, r, dab() < 0.5 ? 'rgba(70, 48, 20, 0.15)' : 'rgba(250, 236, 190, 0.17)');
        }
        // The ways: from each gate and each pier to the middle of the land, in dashes.
        pen.strokeStyle = ink;
        pen.lineWidth = 2.2;
        pen.lineCap = 'round';
        pen.setLineDash([7, 6]);
        for (const door of DOORS) {
          if (door.zone !== zone || LANDS[zoneAt(door.to[0])].warren) continue;
          pen.beginPath();
          pen.moveTo(door.x, door.z);
          pen.quadraticCurveTo(disc.x + (door.x - disc.x) * 0.5 + (door.z - disc.z) * 0.12, disc.z + (door.z - disc.z) * 0.5 - (door.x - disc.x) * 0.12, disc.x, disc.z);
          pen.stroke();
        }
        pen.setLineDash([]);
        // A land's signs: sprinkled over it, clear of each other and of the band its name is written on.
        pen.fillStyle = walkedIn ? 'rgba(250, 238, 200, 0.5)' : 'rgba(250, 238, 200, 0.25)';
        pen.lineWidth = 1.6;
        pen.lineJoin = 'round';
        const put = seeded(ZONE_IDS.indexOf(zone) * 3571 + 7);
        const stood: [number, number][] = [];
        if (look.sign === 'town') {
          // A town is a huddle of roofs round a tower, above its name.
          const [tx, tz, s] = [disc.x, disc.z - disc.r * 0.36, disc.r * 0.2];
          for (const [dx, dz, kind] of [[-1.15, 0.05, 'house'], [-0.55, -0.12, 'house'], [0.62, -0.08, 'house'], [1.2, 0.08, 'house'], [-0.85, 0.42, 'house'], [0.9, 0.44, 'house'], [0, 0.1, 'tower'], [0.3, 0.5, 'house'], [-0.3, 0.52, 'house']] as const) sign(pen, kind, tx + dx * s, tz + dz * s, s);
          stood.push([tx, tz]);
        }
        for (let tries = 0; tries < 300 && stood.length < 17; tries++) {
          const [a, far] = [put() * Math.PI * 2, Math.sqrt(put()) * disc.r * 0.9];
          const [x, z] = [disc.x + Math.sin(a) * far, disc.z + Math.cos(a) * far];
          if (Math.abs(z - disc.z) < disc.r * 0.2 && Math.abs(x - disc.x) < disc.r * 0.9) continue;
          if (stood.some(([sx, sz], at) => Math.hypot(sx - x, sz - z) < disc.r * (look.sign === 'town' && at === 0 ? 0.5 : 0.21))) continue;
          sign(pen, look.sign === 'town' ? 'trees' : look.sign, x, z, disc.r * 0.14 * (0.8 + put() * 0.45));
          stood.push([x, z]);
        }
        pen.restore();
      });
      // Where two lands meet, a dashed line runs across between them.
      inLandSpace(pen, view, zone, size, false, () => {
        pen.save();
        outline(pen, zone);
        pen.clip();
        pen.strokeStyle = 'rgba(62, 40, 16, 0.6)';
        pen.lineWidth = 2;
        pen.setLineDash([9, 7]);
        for (const door of gatesOf(zone)) {
          const out = Math.hypot(door.x - disc.x, door.z - disc.z) || 1;
          const [nx, nz] = [(door.x - disc.x) / out, (door.z - disc.z) / out];
          const [ex, ez] = [door.x + nx * (REALM_GAP / 2), door.z + nz * (REALM_GAP / 2)];
          pen.beginPath();
          pen.moveTo(ex - nz * disc.r * 2, ez + nx * disc.r * 2);
          pen.lineTo(ex + nz * disc.r * 2, ez - nx * disc.r * 2);
          pen.stroke();
        }
        pen.restore();
      });
    }
    if (bare) return canvas;
    // From here on, what the game writes over the ground, whichever of the two it is.
    // The crossings: from the pier a dashed line runs out to sea towards the harbour that is sailed to, which lies
    // in another region and beyond this sheet; a ship is on the way, and under her the name of where she is bound.
    for (const crossing of crossings()) {
      const [from, to] = [view.spot(crossing.from.zone, crossing.from.x, crossing.from.z), view.spot(crossing.to.zone, crossing.to.x, crossing.to.z)];
      if (!from || !to) continue;
      const far = Math.hypot(to.x - from.x, to.y - from.y) || 1;
      const out = Math.min(far * 0.5, size * 0.16);
      const [sx, sy, s] = [from.x + ((to.x - from.x) / far) * out, from.y + ((to.y - from.y) / far) * out, size * 0.02];
      pen.strokeStyle = 'rgba(58, 38, 14, 0.7)';
      pen.lineWidth = Math.max(size * 0.002, 1.2);
      pen.setLineDash([size * 0.008, size * 0.007]);
      pen.beginPath();
      pen.moveTo(from.x, from.y);
      pen.lineTo(to.x, to.y);
      pen.stroke();
      pen.setLineDash([]);
      pen.fillStyle = '#dccb9e';
      pen.beginPath();
      pen.arc(sx, sy - s * 0.2, s * 1.05, 0, Math.PI * 2);
      pen.fill();
      pen.fillStyle = 'rgba(58, 38, 14, 0.78)';
      pen.beginPath();
      // The hull, the mast and one sail.
      pen.moveTo(sx - s * 0.75, sy);
      pen.quadraticCurveTo(sx, sy + s * 0.55, sx + s * 0.8, sy);
      pen.closePath();
      pen.moveTo(sx - s * 0.02, sy - s * 0.08);
      pen.lineTo(sx - s * 0.02, sy - s * 1.05);
      pen.lineTo(sx + s * 0.6, sy - s * 0.2);
      pen.closePath();
      pen.fill();
      pen.save();
      pen.font = `italic 600 ${Math.round(size * 0.02)}px 'Cormorant Garamond', Georgia, serif`;
      pen.textAlign = 'center';
      pen.lineJoin = 'round';
      pen.lineWidth = size * 0.005;
      pen.strokeStyle = 'rgba(246, 230, 188, 0.8)';
      pen.fillStyle = 'rgba(52, 30, 10, 0.9)';
      pen.strokeText(tr(`To ${LANDS[crossing.to.zone].name}`), sx, sy + s * 1.5);
      pen.fillText(tr(`To ${LANDS[crossing.to.zone].name}`), sx, sy + s * 1.5);
      pen.restore();
    }
    // What lies under ground or behind a door: a dark dot with a pale rim where the way in is.
    for (const inside of insides()) {
      const at = view.spot(inside.zone, inside.x, inside.z);
      if (!at) continue;
      // A dungeon's way in wears the dungeon's sign instead of the dot.
      if (LANDS[inside.to].dungeon) {
        pen.save();
        pen.translate(at.x, at.y);
        dungeonSign(pen, size * 0.013);
        pen.restore();
        continue;
      }
      pen.beginPath();
      pen.arc(at.x, at.y, size * 0.007, 0, Math.PI * 2);
      pen.fillStyle = 'rgba(46, 28, 10, 0.92)';
      pen.strokeStyle = '#f2e2b4';
      pen.lineWidth = size * 0.0026;
      pen.fill();
      pen.stroke();
    }
    // Each land's name across its middle, and the realm's in large letters at the foot.
    // On a painting a name stands on forest, roofs and fields: it is written in full ink, with pale light behind it.
    pen.save();
    if (picture) [pen.shadowColor, pen.shadowBlur] = ['rgba(252, 240, 204, 0.95)', size * 0.014];
    for (const zone of lands) {
      const disc = zoneDisc(zone);
      const at = view.spot(zone, disc.x, disc.z);
      if (!at) continue;
      for (let coat = picture ? 2 : 1; coat > 0; coat--) lettered(pen, LANDS[zone].name, at.x, at.y, Math.min(size * 0.036, disc.r * view.scale * 0.27), disc.r * view.scale * 1.8, !picture && walked(zone) <= 0);
    }
    pen.restore();
    if (area) lettered(pen, area.name, size / 2, size * 0.925, size * 0.064, size * 0.94);
    // The compass and the darkened rim belong to the concept's paper; a painting brings its own.
    if (picture) return canvas;
    // A compass in the corner: four long points, four short, and north named.
    const [cx, cy, c] = [size * 0.895, size * 0.115, size * 0.05];
    pen.fillStyle = 'rgba(58, 38, 14, 0.6)';
    pen.strokeStyle = 'rgba(58, 38, 14, 0.6)';
    pen.lineWidth = Math.max(size * 0.0012, 1);
    for (let k = 0; k < 8; k++) {
      const [a, long] = [(k / 8) * Math.PI * 2, k % 2 ? c * 0.5 : c];
      pen.beginPath();
      pen.moveTo(cx + Math.sin(a) * long, cy - Math.cos(a) * long);
      pen.lineTo(cx + Math.sin(a + 1.57) * c * 0.11, cy - Math.cos(a + 1.57) * c * 0.11);
      pen.lineTo(cx + Math.sin(a - 1.57) * c * 0.11, cy - Math.cos(a - 1.57) * c * 0.11);
      pen.closePath();
      k % 2 ? pen.stroke() : pen.fill();
    }
    pen.beginPath();
    pen.arc(cx, cy, c * 0.62, 0, Math.PI * 2);
    pen.stroke();
    lettered(pen, 'N', cx, cy - c * 1.32, size * 0.026, size);
    // The sheet's rim is darker, as old paper is.
    const rim = pen.createRadialGradient(size / 2, size / 2, size * 0.42, size / 2, size / 2, size * 0.76);
    rim.addColorStop(0, 'rgba(60, 36, 12, 0)');
    rim.addColorStop(1, 'rgba(60, 36, 12, 0.5)');
    pen.fillStyle = rim;
    pen.fillRect(0, 0, size, size);
    return canvas;
  }
  function drawRealm(pen: CanvasRenderingContext2D, size: number): void {
    const view = realmView(size);
    crumbs();
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.drawImage(realmSheet(size), 0, 0);
    // The land under the pointer lights up: a click opens its own map.
    const lit = pointed;
    if (lit) {
      const levels = levelsIn(lit);
      inLandSpace(pen, view, lit, size, true, () => {
        outline(pen, lit);
        // In the colour of how its creatures' levels stand to the player's own; where nothing lives, plain light.
        pen.fillStyle = levels ? oddsLook(levels, host.level()).wash : 'rgba(255, 246, 206, 0.3)';
        pen.strokeStyle = '#fff3c4';
        pen.lineWidth = 4;
        pen.fill();
        pen.stroke();
      });
    }
    const me = standing();
    const here = view.spot(me.zone, me.x, me.z);
    if (here) {
      const unit = size * 0.0012;
      pen.save();
      pen.translate(here.x, here.y);
      pen.rotate(-host.heading() + Math.PI);
      pen.beginPath();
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
  }
  const setRealm = (now: boolean, of?: ZoneId): void => {
    // The region shown is the one of the land that was looked at, unless another is asked for.
    if (now) regional = of ?? shown();
    realm = now;
    if (now) looking = null;
    pointed = null;
    big.classList.remove('map-opening');
    hideTip();
    drawBig();
  };
  /** Opens a land's own map from the realm's sheet: what was found there, and what is still only a sketch. */
  const lookAt = (zone: ZoneId): void => {
    looking = zone === host.zone() ? null : zone;
    setRealm(false);
  };
  /** The sheets above the realm's: the world with its continents, and each continent with its areas (src/worldmap.ts). */
  const atlas = buildAtlas({
    big,
    inks: { seeded, sign, lettered, walked, tr },
    level: () => host.level(),
    where: () => {
      const me = standing();
      return unitAt(me.zone, me.x, me.z);
    },
    beheld,
    region: () => realm,
    showRegion: (zone) => setRealm(true, zone),
    routes: () => sailings().flatMap(({ from, to }) => {
      const [a, b] = [unitAt(from.zone, from.x, from.z), unitAt(to.zone, to.x, to.z)];
      return a && b ? [{ from: a, to: b }] : [];
    }),
    redraw: () => drawBig(),
  });
  /** From a pointer on the big map to a spot on its canvas. */
  const onBig = (event: MouseEvent): { x: number; y: number } => {
    const box = big.getBoundingClientRect();
    return { x: ((event.clientX - box.left) * big.width) / box.width, y: ((event.clientY - box.top) * big.height) / box.height };
  };
  /** What a click on the realm's sheet would open: the inside whose door is under the pointer, or else the land. */
  const opens = (x: number, y: number): ZoneId | null => {
    const view = realmView(big.width);
    const door = insides().find((inside) => {
      const at = view.spot(inside.zone, inside.x, inside.z);
      return at && Math.hypot(at.x - x, at.y - y) <= 11;
    });
    return door?.to ?? landAt(x, y, big.width);
  };
  /** The land an inside is entered from; nothing for a land under the open sky. */
  const above = (zone: ZoneId): ZoneId | null => (LANDS[zone].warren ? (DOORS.find((door) => zoneAt(door.to[0]) === zone && door.zone !== zone)?.zone ?? null) : null);
  /** One step back on the map: from an inside to the land it lies in, from a land to the realm. */
  const up = (): void => {
    if (realm) return;
    const over = above(shown());
    if (over) lookAt(over);
    else if (region()) setRealm(true);
    // A land that lies in no region (the open sea) has the world itself above it.
    else atlas.above(shown()).at(-1)?.go();
  };
  /**
   * The way to where the map is looking, in the panel's head: the realm, the land, and the inside if it is one. Every
   * step before the last is a button that leads back to it, so the map needs no zoom buttons (Antonia, 2026-12-29:
   * plus and minus said nothing about where they led). A right click on the map goes back one step as well.
   */
  let path = '';
  function crumbs(): void {
    const head = panel.querySelector('.panel-title');
    const here = region();
    const steps: { name: string; go?: () => void }[] = here ? [{ name: here.name, go: realm ? undefined : () => setRealm(true) }] : [];
    if (!realm) {
      const lands: ZoneId[] = [shown()];
      for (let over = above(lands[0]); over && lands.length < 4; over = above(over)) lands.unshift(over);
      for (const [at, zone] of lands.entries()) steps.push({ name: LANDS[zone].name, go: at < lands.length - 1 ? () => lookAt(zone) : undefined });
    }
    // Above the realm lies the world: while its sheet or a continent's is shown, the way in the head is theirs.
    if (atlas.shown()) steps.splice(0, steps.length, ...atlas.steps());
    else steps.unshift(...atlas.above(beheld()));
    const key = steps.map((step) => step.name).join(' > ');
    if (!head || key === path) return;
    path = key;
    head.replaceChildren(...steps.flatMap((step, at) => {
      const gap = Object.assign(document.createElement('span'), { className: 'map-crumb-gap', textContent: '›' });
      gap.setAttribute('aria-hidden', 'true');
      const part = Object.assign(document.createElement(step.go ? 'button' : 'span'), { className: step.go ? 'map-crumb' : 'map-crumb-here', textContent: tr(step.name) });
      if (part instanceof HTMLButtonElement) {
        part.type = 'button';
        part.addEventListener('click', () => step.go?.());
      }
      return at ? [gap, part] : [part];
    }));
  }
  big.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    up();
  });
  big.addEventListener('click', (event) => {
    const { x, y } = onBig(event);
    // On a land's own map a click only means something while a place is picked: that place.
    if (!realm) return picking ? picked(placeAt(x, y)) : undefined;
    const zone = opens(x, y);
    if (zone) lookAt(zone);
  });
  /** The spot of the world under a dot of a land's own map: the other way round from how `drawBig` lays the land out. */
  const placeAt = (x: number, y: number): Place => {
    const zone = shown();
    const disc = zoneDisc(zone);
    const scale = big.width / (spanOf(zone) * 2);
    return { zone, x: disc.x + (x - big.width / 2) / scale, z: disc.z + (y - big.height / 2) / scale };
  };
  /** The picking of a place ends: with the place, or with nothing when the map was closed first. */
  function picked(spot: Place | null): void {
    const done = picking;
    if (!done) return;
    picking = null;
    if (spot) panel.hidden = true;
    hideTip();
    aim();
    done?.(spot);
  }
  const hint = document.getElementById('bigmap-hint');
  /**
   * While a place is picked, the map says so in a line over itself, and the pointer over a land's own map, where
   * a click travels, is a cross.
   */
  function aim(): void {
    const here = !!picking && !realm && !atlas.shown();
    big.classList.toggle('map-picking', here);
    panel.classList.toggle('map-travel', !!picking);
    if (!hint) return;
    const line = !picking ? '' : tr(here ? 'Click where you want to go.' : 'Click a land to open its map, then click where you want to go.');
    if (hint.textContent !== line) hint.textContent = line;
    hint.hidden = !picking;
  }
  big.addEventListener('wheel', (event) => {
    event.preventDefault();
    if (event.deltaY > 0) up();
    else if (realm) {
      const { x, y } = onBig(event);
      lookAt(opens(x, y) ?? host.zone());
    }
  }, { passive: false });

  function drawBig(): void {
    const pen = big.getContext('2d');
    if (!pen) return;
    const size = big.width;
    aim();
    if (atlas.shown()) {
      crumbs();
      return atlas.draw(pen, size);
    }
    if (realm) return drawRealm(pen, size);
    const zone = shown();
    const disc = zoneDisc(zone);
    const inside = zone !== 'glade';
    const scale = size / (spanOf(zone) * 2);
    crumbs();
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.fillStyle = LANDS[zone].ink?.[2] ?? '#0a1a20';
    pen.fillRect(0, 0, size, size);
    // An open land lies in the world: round it its map shows what is there, the sea or more of the land.
    const unit = unitOf(zone);
    if (unit) {
      const k = scale * METRES;
      pen.drawImage(atlas.ground(size, { k, ox: size / 2 - unit[0] * k, oy: size / 2 - unit[1] * k }, { key: 'land', focus: areaOf(zone), clear: [{ x: size / 2, y: size / 2, r: disc.r * scale * 1.1 }], names: false }), 0, 0);
    }
    pen.save();
    pen.translate(size / 2, size / 2);
    pen.scale(scale, scale);
    if (inside) {
      // Every other area has a map of its own, centred on its middle.
      pen.translate(-disc.x, -disc.z);
      landOf(pen, zone);
      marks(pen, 1 / scale, Infinity, zone);
      pen.restore();
      const onPaper = paintingOf(zone) !== null;
      // Amberford's quarters are written in where they lie.
      if (zone === 'town') for (const quarter of Object.values(QUARTERS)) inked(pen, size, quarter.name, size / 2 + (quarter.z + 4) * scale, size / 2 + quarter.x * scale, 0.026, onPaper);
      ribbon(pen, size, LANDS[zone].name);
      tally(pen, size, zone);
      return;
    }
    landOf(pen, 'glade');
    pen.restore();
    pen.save();
    pen.translate(size / 2, size / 2);
    pen.scale(scale, scale);
    marks(pen, 1 / scale, Infinity, zone);
    pen.restore();
    ribbon(pen, size, LANDS[zone].name);
    tally(pen, size, zone);
  }
  /** In the corner of a land's own map: how much of it has been seen so far. */
  function tally(pen: CanvasRenderingContext2D, size: number, zone: ZoneId): void {
    pen.save();
    pen.font = `italic 600 ${Math.round(size * 0.026)}px 'Cormorant Garamond', Georgia, serif`;
    pen.textAlign = 'left';
    pen.lineJoin = 'round';
    pen.lineWidth = size * 0.007;
    pen.strokeStyle = 'rgba(8, 16, 20, 0.72)';
    pen.fillStyle = '#f0e2b6';
    pen.strokeText(tr(known(zone)), size * 0.035, size * 0.058);
    pen.fillText(tr(known(zone)), size * 0.035, size * 0.058);
    pen.restore();
  }

  if (import.meta.env.DEV) {
    // For painting the maps: every sheet's concept without lettering, with the name its painting is kept under and
    // the mark it then carries (`PAINTED_SHEETS` in src/worldmap.ts). With `save`, the browser keeps each as a file.
    Object.assign(window, {
      glowmereMapDrafts: (size = 1536, save = false): { id: string; mark: string; url: string }[] => {
        const regions = world().areas.filter((area) => area.heart && area.lands?.some(open));
        const drafts = [
          ...atlas.drafts(size).map((draft) => ({ id: draft.id, mark: draft.mark, url: draft.canvas.toDataURL('image/png') })),
          ...regions.map((area) => ({ id: sheetId(area), mark: regionMark(size, area), url: realmSheet(size, area, true).toDataURL('image/png') })),
        ];
        if (save) for (const draft of drafts) Object.assign(document.createElement('a'), { href: draft.url, download: `${draft.id}.png` }).click();
        return drafts;
      },
    });
  }

  mini.hidden = false;
  const zoomButtons = document.getElementById('minimap-zoom');
  if (zoomButtons) zoomButtons.hidden = false;
  // The tag on the minimap's rim names the land the player is in, in the language the game is shown in.
  const nameLand = (): void => {
    if (!here) return;
    const name = tr(LANDS[host.zone()].name);
    if (here.textContent !== name) here.textContent = name;
    here.hidden = false;
  };
  nameLand();
  // The map's search: what is typed is looked up in everything the game knows a place for; a result that is picked
  // stays lit on both maps (`sought`) until its tag, at the big map or under the small one, is clicked away.
  const field = document.getElementById('map-search') as HTMLInputElement | null;
  const results = document.getElementById('map-found');
  const tags = [document.getElementById('map-sought'), document.getElementById('minimap-sought')].filter((tag): tag is HTMLElement => !!tag);
  const keepSought = (): void => {
    if (sought) localStorage.setItem(soughtKey, JSON.stringify(sought));
    else localStorage.removeItem(soughtKey);
    for (const tag of tags) {
      tag.hidden = !sought;
      tag.textContent = sought ? `${tr(sought.title)} ×` : '';
    }
    drawMini();
    if (!panel.hidden) drawBig();
  };
  for (const tag of tags) {
    tag.addEventListener('click', () => {
      sought = null;
      hideTip();
      keepSought();
    });
    describe(tag, 'Shown on the maps', () => [sought ? `${tr(sought.kind)}: ${tr(sought.title)}` : '', 'Click to stop showing it.'].filter(Boolean));
  }
  const seek = (found: Found): void => {
    if (results) results.hidden = true;
    if (field) field.value = '';
    atlas.leave();
    // A land is its own answer: its map opens. Anything else is lit, and the map turns to where it is: the land
    // that is shown if it is there too, else the player's own, else the first it is found in.
    if (found.land) return lookAt(found.land);
    const lands = [...new Set(found.spots.map((spot) => zoneAt(spot.x)))];
    sought = found;
    if (lands.length) lookAt(!realm && lands.includes(shown()) ? shown() : lands.includes(host.zone()) ? host.zone() : lands[0]);
    keepSought();
  };
  if (field && results) {
    let found: Found[] = [];
    field.addEventListener('input', () => {
      found = host.search(field.value);
      results.replaceChildren(...found.map((one) => {
        const row = document.createElement('li');
        const pick = Object.assign(document.createElement('button'), { type: 'button' as const, className: 'map-found-pick' });
        const words = Object.assign(document.createElement('span'), { className: 'map-found-words' });
        words.append(Object.assign(document.createElement('strong'), { className: 'map-found-title', textContent: tr(one.title) }), Object.assign(document.createElement('span'), { className: 'map-found-line', textContent: [tr(one.kind), one.line].filter(Boolean).join(' · ') }));
        pick.append(one.picture ? icon(one.picture, 'map-found-icon') : Object.assign(document.createElement('span'), { className: 'map-found-icon map-found-blank' }), words);
        pick.addEventListener('click', () => seek(one));
        row.append(pick);
        return row;
      }));
      results.hidden = !found.length;
    });
    field.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && found[0]) seek(found[0]);
      if (event.key === 'Escape') {
        field.value = '';
        results.hidden = true;
        field.blur();
      }
    });
  }
  keepSought();
  // A click on the tag opens the big map (wired with the bar's Map button in src/main.ts).
  if (here) describe(here, 'Map', () => ['Click to open the map. Key M.']);
  // The sign of the hour on the minimap's rim: sun or moon, and on its card the time of day. Only where the day turns.
  const hourMark = document.getElementById('minimap-hour');
  const HOURS: Record<Phase, string> = { night: 'It is night', dawn: 'Day is breaking', day: 'It is day', dusk: 'Evening is falling' };
  const clock = (hour: number): string => `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.floor((hour % 1) * 60)).padStart(2, '0')}`;
  const hourSign = (): void => {
    if (!hourMark || !TURNING) return;
    hourMark.hidden = false;
    const phase = phaseAt(hourNow());
    if (hourMark.dataset.hour !== phase) hourMark.dataset.hour = phase;
  };
  if (hourMark) describe(hourMark, 'Time of day', () => [HOURS[phaseAt(hourNow())], clock(hourNow())]);
  hourSign();
  explore();
  let frame = 0;
  return {
    update() {
      nameLand();
      hourSign();
      const changed = explore();
      // The minimap follows the player; a few redraws a second are enough.
      if (frame++ % 6 === 0 || changed) drawMini();
      if (!panel.hidden && (frame % 12 === 0 || changed)) drawBig();
    },
    toggleBig() {
      panel.hidden = !panel.hidden;
      // Opened, the map always shows the land the player stands in.
      if (!panel.hidden) {
        looking = null;
        setRealm(false);
      } else picked(null);
    },
    closeBig() {
      const open = !panel.hidden;
      panel.hidden = true;
      picked(null);
      return open;
    },
    pickPlace(done) {
      picked(null);
      picking = done;
      panel.hidden = false;
      looking = null;
      setRealm(false);
    },
  };
}
