import { rim } from './rim.ts';
import type { Stead } from './fieldplan.ts';

/**
 * Vinegloom: the land south of the Tangle, where the old road runs inland (Antonia, 2026-12-30: "just have the
 * world look a little less bright. Things just kind of look like the soil and the earth have gotten darker. It's
 * all gloomier, and in the day/night cycles, the day almost looks like night", "The villages are smaller, people
 * huddle together more, and ... maybe even put up a wall because they're scared of the undead on the outside. On
 * the outside, there are these harpies and orcs", "a cave with ghosts ... the spirits of fallen elves or
 * something that fights us", "what has happened there? ... maybe something like pirate-ish").
 *
 * One small village, Staveholt, behind a palisade of logs with its graveyard inside the wall. Outside: the Old
 * Rows, the grave field of an elven watch, where its dead walk; rocks the harpies hold; a burnt farm the orcs
 * camp in; a black mere; the camp a pirate crew left behind forty years ago; and on a hill in the south what is
 * left of the Pale Watch, with the way down into the vaults that sank under it. Levels 26 to 30, for all peoples
 * together. All names are proposals.
 *
 * Everything here is plain numbers in the land's own coordinates (x east, z south), so that the ground, the
 * walking, the map and the creatures all read the same plan. src/lands.ts makes a land of it; what the plan's
 * small things cannot say is built in src/gloomthings.ts.
 */

export const GLOOM_REACH = 160;
/** The gate in the north, where the old road comes in from the Tangle, and the way a walker faces coming in. */
export const GLOOM_GATE = { x: -8, z: -146, r: 9 };
const gateFar = Math.hypot(GLOOM_GATE.x, GLOOM_GATE.z);
export const GLOOM_IN: [number, number] = [-GLOOM_GATE.x / gateFar, -GLOOM_GATE.z / gateFar];

/** Staveholt: the middle of the village, and its palisade as an oval that is longer from west to east. */
export const STAVEHOLT = { x: -40, z: -74, wide: 32, deep: 27 };
/** Where the ways part, a milestone's walk south of the village. */
export const CROSS = { x: 0, z: -14 };
/** The grave field of the watch, the harpies' rocks, the burnt farm, the mere, the pirates' old camp. */
export const ROWS = { x: 46, z: 12, r: 20 };
export const TORS = { x: -106, z: 30, r: 27 };
export const CINDER = { x: 104, z: -56, r: 24 };
export const MERE = { x: 84, z: 42, r: 16 };
export const GULLS = { x: -72, z: 74, r: 18 };
/** The hill of the Pale Watch, and the doorway at its south-east foot that leads down into the Sunken Watch. */
export const WATCH = { x: 26, z: 92, r: 31, top: 10, high: 7 };
export const WATCH_DOOR = { x: 52, z: 111 };
/** The way the doorway looks: out of the hill, to the south-east. */
const doorFar = Math.hypot(WATCH_DOOR.x - WATCH.x, WATCH_DOOR.z - WATCH.z);
export const DOOR_OUT: [number, number] = [(WATCH_DOOR.x - WATCH.x) / doorFar, (WATCH_DOOR.z - WATCH.z) / doorFar];

/** How far the palisade stands from the village's middle in a direction (0 is south, a quarter turn east): an oval that wanders a little. */
export function palisadeAt(turn: number): number {
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const oval = 1 / Math.hypot(sin / STAVEHOLT.wide, cos / STAVEHOLT.deep);
  return oval * (1 + 0.035 * Math.sin(turn * 3 + 0.6) + 0.02 * Math.sin(turn * 7 + 2));
}
/** The one gap in the palisade, in the east, towards the road: its middle, and half its width. */
export const HOLT_GATE = { x: STAVEHOLT.x + palisadeAt(Math.PI / 2), z: STAVEHOLT.z, half: 2.3 };
/** How far a spot lies outside the palisade's line, in metres: below nought it is inside the village. */
export function beyondPalisade(x: number, z: number): number {
  const [dx, dz] = [x - STAVEHOLT.x, z - STAVEHOLT.z];
  return Math.hypot(dx, dz) - palisadeAt(Math.atan2(dx, dz));
}

export const GLOOM_WAYS: [number, number, number, number][] = [
  // The old road: in from the gate, past the village, down to where the ways part.
  [GLOOM_GATE.x, GLOOM_GATE.z, -6, -122], [-6, -122, 2, -100], [2, -100, 6, -74], [6, -74, 4, -46], [4, -46, CROSS.x, CROSS.z],
  // The lane into Staveholt, through the gap in its palisade to the fire in the middle.
  [6, -74, HOLT_GATE.x, HOLT_GATE.z], [HOLT_GATE.x, HOLT_GATE.z, -22, -75], [-22, -75, -33, -75],
  // West to the rocks the harpies hold.
  [CROSS.x, CROSS.z, -34, -6], [-34, -6, -68, 8], [-68, 8, -90, 20],
  // East to the burnt farm.
  [CROSS.x, CROSS.z, 34, -24], [34, -24, 66, -38], [66, -38, 86, -47],
  // South: the old road goes on to the hill of the Pale Watch and up to what is left on it.
  [CROSS.x, CROSS.z, 6, 16], [6, 16, 14, 44], [14, 44, 21, 66], [21, 66, WATCH.x - 1, WATCH.z - 11],
  // Round the hill's east foot to the doorway of the vaults.
  [14, 44, 42, 58], [42, 58, 58, 82], [58, 82, WATCH_DOOR.x + DOOR_OUT[0] * 6, WATCH_DOOR.z + DOOR_OUT[1] * 6],
  // South-west to the camp the pirates left.
  [6, 16, -22, 36], [-22, 36, -48, 56], [-48, 56, GULLS.x + 9, GULLS.z - 6],
];

export const GLOOM_SQUARES: { x: number; z: number; r: number }[] = [];

/**
 * The houses of Staveholt are plank houses as the coast builds them (src/cove.ts), with dark roofs and lit
 * windows; src/gloomthings.ts builds them, and the Pale Watch too (`own`). The burnt farm is of field stone, as
 * the farm country builds, and the orcs hold it (`lair`).
 */
export interface GloomHouse { x: number; z: number; wide: number; deep: number; high: number; roof: string; label?: string; face: number }
const toward = (x: number, z: number, tx: number, tz: number): number => Math.atan2(tx - x, tz - z);
const home = (x: number, z: number, wide: number, deep: number, high: number, roof: string, label?: string): GloomHouse => ({ x, z, wide, deep, high, roof, label, face: toward(x, z, STAVEHOLT.x + 4, STAVEHOLT.z - 1) });
export const GLOOM_HOUSES: GloomHouse[] = [
  home(-42, -93, 9, 6.6, 3.6, '#3f3a36', 'The Long Table'),
  home(-20, -87, 6.4, 5.4, 3.1, '#4a3a30', 'The Gate Watch'),
  home(-20, -59, 6.6, 5.4, 3.1, '#3a3f44', 'The Mending Shed'),
  home(-49, -56, 6.2, 5.2, 3, '#44483a', 'The Herb Loft'),
  home(-56.5, -88.5, 5.6, 4.8, 2.9, '#4a4038'),
  home(-34, -53, 5.4, 4.6, 2.8, '#3c3834'),
];

const stands = (style: Stead, r: number): number => (style === 'tower' ? r + 0.5 : style === 'ruin' ? r * 0.95 : r * 1.3 + 0.5);
export const GLOOM_PLACES: { x: number; z: number; r: number; h: number; label?: string; roof: string; style: Stead | 'own'; face?: number; room: number; lair?: boolean }[] = [
  ...GLOOM_HOUSES.map((house) => ({ x: house.x, z: house.z, r: Math.max(house.wide, house.deep) * 0.55, h: house.high + 2, label: house.label, roof: house.roof, style: 'own' as const, face: house.face, room: Math.max(house.wide, house.deep) * 0.5 + 2.2 })),
  // What is left of the Pale Watch on its hill: no house any more, and held by its dead.
  { x: WATCH.x, z: WATCH.z, r: 8.5, h: 6, label: 'The Pale Watch', roof: '#b9b4a6', style: 'own', room: 10, lair: true },
  // The burnt farm: its house without a roof, and the stump of its barn.
  { x: CINDER.x - 5, z: CINDER.z - 8, r: 5, h: 3.6, label: 'Cinderstead', roof: '#3a342e', style: 'ruin', face: toward(CINDER.x - 5, CINDER.z - 8, CINDER.x, CINDER.z), room: stands('ruin', 5) + 0.8, lair: true },
  { x: CINDER.x + 11, z: CINDER.z + 5, r: 4, h: 3, roof: '#3a342e', style: 'ruin', face: toward(CINDER.x + 11, CINDER.z + 5, CINDER.x, CINDER.z), room: stands('ruin', 4) + 0.8, lair: true },
];

/** The Stillmere: black water in a hollow, south-east of where the ways part. */
export const GLOOM_WATERS = [{ x: MERE.x, z: MERE.z, r: MERE.r }];

export type GloomProp = { kind: string; x: number; z: number; turn?: number; sells?: string; late?: boolean };
export const GLOOM_PROPS: GloomProp[] = [
  // Staveholt: one fire in the middle that never goes out, the smith's forge, a stall, the well, wood for a long winter.
  { kind: 'fire', x: -38, z: -75.5 },
  { kind: 'forge', x: -27, z: -62.5, turn: 2.4 },
  { kind: 'stall', x: -29.5, z: -85, turn: 2.6, sells: 'bread' },
  { kind: 'stonewell', x: -46, z: -71 },
  { kind: 'woodpile', x: -52, z: -84, turn: 0.4 }, { kind: 'woodpile', x: -27, z: -93, turn: 1.9 },
  { kind: 'crates', x: -21.5, z: -66.5 }, { kind: 'cart', x: -18.5, z: -81.5, turn: 1.2 }, { kind: 'trough', x: -41, z: -62, turn: 0.3 },
  // Its graveyard, inside the wall at the west end: where the beaten rise as spirits (src/graveyard.ts).
  { kind: 'graveyard', x: -63.5, z: -72, turn: Math.PI / 2 },
  // The camp the Gilded Gull's landing party left: canvas gone grey, crates nobody came back for.
  { kind: 'tent', x: GULLS.x - 5, z: GULLS.z - 7, turn: 0.7 }, { kind: 'tent', x: GULLS.x + 8, z: GULLS.z + 4, turn: -1.3 }, { kind: 'tent', x: GULLS.x - 9, z: GULLS.z + 6, turn: 2.2 },
  { kind: 'crates', x: GULLS.x + 2, z: GULLS.z - 9 }, { kind: 'crates', x: GULLS.x - 2, z: GULLS.z + 11 },
  // The orcs' fire in the yard of the burnt farm.
  { kind: 'fire', x: CINDER.x + 2, z: CINDER.z },
];

/** Where no tree stands, beyond ways, houses and water. */
export const GLOOM_CLEARINGS = [
  { x: STAVEHOLT.x, z: STAVEHOLT.z, r: STAVEHOLT.wide + 7 }, { x: GLOOM_GATE.x, z: GLOOM_GATE.z, r: 16 }, { x: CROSS.x, z: CROSS.z, r: 7 },
  { x: ROWS.x, z: ROWS.z, r: ROWS.r + 2 }, { x: TORS.x, z: TORS.z, r: TORS.r - 6 }, { x: CINDER.x, z: CINDER.z, r: CINDER.r + 2 },
  { x: MERE.x, z: MERE.z, r: MERE.r + 4 }, { x: GULLS.x, z: GULLS.z, r: GULLS.r + 2 }, { x: WATCH.x, z: WATCH.z, r: WATCH.r - 3 },
  { x: WATCH_DOOR.x + DOOR_OUT[0] * 4, z: WATCH_DOOR.z + DOOR_OUT[1] * 4, r: 10 },
];

/** The boulders on and round the harpies' knolls: where each lies and how large it is. The largest carry the nests. */
export function torRocks(): { x: number; z: number; big: number }[] {
  return Array.from({ length: 38 }, (_, i) => {
    const turn = i * 2.399, out = TORS.r * (0.12 + 0.82 * ((i * 0.618) % 1));
    return { x: TORS.x + Math.sin(turn) * out, z: TORS.z + Math.cos(turn) * out, big: 0.6 + ((i * 7) % 6) * 0.3 };
  });
}

/** The stones of the Old Rows: slim grave stones in six rows, each a little out of true, a few missing and a few fallen. */
export function rowStones(): { x: number; z: number; tall: number; lean: number; down: boolean }[] {
  const stones: { x: number; z: number; tall: number; lean: number; down: boolean }[] = [];
  for (let row = 0; row < 6; row++) for (let n = 0; n < 9; n++) {
    const dice = Math.abs(Math.sin(row * 12.9898 + n * 78.233) * 43758.5453) % 1;
    if (dice < 0.16) continue;
    const [x, z] = [ROWS.x - 15 + n * 3.7 + Math.sin(row * 3 + n) * 0.5, ROWS.z - 13 + row * 5.1 + Math.cos(n * 2 + row) * 0.6];
    if (Math.hypot(x - ROWS.x, z - ROWS.z) > ROWS.r - 1) continue;
    stones.push({ x, z, tall: 1.1 + dice * 0.9, lean: (dice - 0.5) * 0.3, down: dice > 0.9 });
  }
  return stones;
}

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/** The mere's water lies a little under the land round it, so the land itself cuts its edge. */
export const GLOOM_POOL = -0.12;

function fromWays(x: number, z: number): number {
  let near = Infinity;
  for (const [ax, az, bx, bz] of GLOOM_WAYS) {
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0), 1);
    near = Math.min(near, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return near;
}

/** The three knolls of the harpies' rocks: each a low round back, gentle enough to walk over. */
const KNOLLS: [number, number, number, number][] = [[TORS.x - 6, TORS.z - 9, 13, 3.4], [TORS.x + 9, TORS.z + 7, 11, 2.6], [TORS.x - 12, TORS.z + 12, 10, 2.9]];

/**
 * The ground of Vinegloom, in its own coordinates: low dark rises, level wherever something stands (the village,
 * the houses, the small things, the camps, the banks of the mere, the ways a little), the three knolls of the
 * harpies' rocks, the hill of the Pale Watch with a level top (gentle enough to walk up from every side), the
 * mere in a bowl of its own, and at the land's edge hills too steep to climb. The gate stays level.
 */
export function gloomHeight(x: number, z: number): number {
  const wave = Math.sin(x * 0.037 - 0.9) * Math.cos(z * 0.041 + 0.5) * 1.9 + Math.sin((x - z) * 0.026 + 1.1) * 1.2 + Math.sin(x * 0.12 + z * 0.1) * 0.3;
  let room = 999;
  for (const place of GLOOM_PLACES) room = Math.min(room, Math.hypot(x - place.x, z - place.z) - place.r - 4);
  for (const item of GLOOM_PROPS) room = Math.min(room, Math.hypot(x - item.x, z - item.z) - 6);
  room = Math.min(
    room,
    beyondPalisade(x, z) - 5,
    Math.hypot(x - MERE.x, z - MERE.z) - MERE.r - 3,
    Math.hypot(x - CINDER.x, z - CINDER.z) - CINDER.r + 4,
    Math.hypot(x - GULLS.x, z - GULLS.z) - GULLS.r + 3,
    Math.hypot(x - ROWS.x, z - ROWS.z) - ROWS.r + 6,
    Math.hypot(x - WATCH.x, z - WATCH.z) - WATCH.r - 3,
    Math.hypot(x - TORS.x, z - TORS.z) - TORS.r - 2,
    Math.hypot(x - WATCH_DOOR.x, z - WATCH_DOOR.z) - 8,
  );
  const hill = WATCH.high * smooth(WATCH.r, WATCH.top, Math.hypot(x - WATCH.x, z - WATCH.z));
  let knolls = 0;
  for (const [kx, kz, r, high] of KNOLLS) knolls += high * smooth(r, r * 0.25, Math.hypot(x - kx, z - kz));
  let land = wave * smooth(0, 15, room) * (0.55 + 0.45 * smooth(2, 9, fromWays(x, z))) + hill + knolls;
  land -= 1.9 * (1 - smooth(MERE.r * 0.4, MERE.r, Math.hypot(x - MERE.x, z - MERE.z)));
  return land + rim(x, z, GLOOM_REACH, [GLOOM_GATE]);
}

/** The surface of the water over a spot of Vinegloom: far below everything where there is none. */
export function gloomWater(x: number, z: number): number {
  return Math.hypot(x - MERE.x, z - MERE.z) < MERE.r ? GLOOM_POOL : -Infinity;
}

/**
 * What the ground is like at a spot beyond the land's dark floor, each from nought to one: trodden earth inside
 * the palisade and in the two camps, ash round the burnt farm, the pale dry grass of the grave field, the wet
 * black rim of the mere, bare rock on the harpies' knolls, and the old flagstones on top of the Watch's hill.
 */
export function gloomGround(x: number, z: number): { bare: number; ash: number; pale: number; wet: number; rock: number; flags: number } {
  let rock = 0;
  for (const [kx, kz, r] of KNOLLS) rock = Math.max(rock, smooth(r * 0.95, r * 0.4, Math.hypot(x - kx, z - kz)));
  return {
    bare: Math.max(smooth(3, -5, beyondPalisade(x, z)), smooth(GULLS.r, GULLS.r - 9, Math.hypot(x - GULLS.x, z - GULLS.z)) * 0.8),
    ash: smooth(CINDER.r + 4, CINDER.r - 10, Math.hypot(x - CINDER.x, z - CINDER.z) + 3 * Math.sin(Math.atan2(x - CINDER.x, z - CINDER.z) * 3 + 1.2)),
    pale: smooth(ROWS.r + 4, ROWS.r - 8, Math.hypot(x - ROWS.x, z - ROWS.z) + 2.5 * Math.sin(Math.atan2(x - ROWS.x, z - ROWS.z) * 4)),
    wet: smooth(MERE.r + 6, MERE.r + 0.5, Math.hypot(x - MERE.x, z - MERE.z)),
    rock,
    flags: smooth(WATCH.top + 4, WATCH.top - 1, Math.hypot(x - WATCH.x, z - WATCH.z)),
  };
}
