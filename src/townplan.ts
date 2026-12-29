/**
 * Amberford's shape: a town on a lake. The fountain square lies on an island in the middle, with the Town Hall
 * to its south and the inn in its north-east corner; the makers live on the west bank, the market on the east,
 * the fishers on the south shore by the river, and bridges join them.
 * Everything here is plain numbers, in metres east and south of the town's middle, so the ground, the walking, the
 * buildings and the map can all ask the same questions.
 */

import { rim } from './rim.ts';

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

export type Segment = [ax: number, az: number, bx: number, bz: number];

/** The island the square stands on, and the middle the lake is measured from. */
export const ISLE = { x: 0, z: -8, r: 42 };
export const LAKE = { x: 0, z: -8 };
/** How high the water stands; the banks are at nought. */
export const WATER_LEVEL = -0.35;

/** A closed outline from a table of distances, one every twelfth of a turn from south over east, joined smoothly. */
const ring = (table: number[], a: number): number => {
  const at = ((((a / (2 * Math.PI)) % 1) + 1) % 1) * table.length;
  const [i, t] = [Math.floor(at), at - Math.floor(at)];
  const p = (k: number): number => table[(i + k + table.length) % table.length];
  return 0.5 * (2 * p(0) + (p(1) - p(-1)) * t + (2 * p(-1) - 5 * p(0) + 4 * p(1) - p(2)) * t * t + (3 * p(0) - p(-1) - 3 * p(1) + p(2)) * t * t * t);
};
/**
 * The island is no circle: it is widest towards the Town Hall in the south and the inn in the north-east, and
 * drawn in on the north and west. Its bank, every twelfth of a turn from south over east.
 */
const ISLE_RIM = [50.5, 52, 50, 45.5, 45.5, 39, 34, 33, 34, 36.5, 41.5, 46];
/** How wide the water is between the island and the outer bank, the same way: a narrow strait in the east, a bay for each small island in the west. */
const STRAIT = [17, 14, 11, 9.5, 11, 14, 16, 20, 25, 19, 23, 21];
/** How far the island's bank lies from its middle, looking the way of an angle (0 is south, a quarter turn is east). */
export const isleRim = (a: number): number => ring(ISLE_RIM, a) + 0.5 * Math.sin(5 * a + 2.2) + 0.35 * Math.sin(8 * a + 0.4);
export const strait = (a: number): number => ring(STRAIT, a);
/** The lake's outer bank, the same way. */
export const lakeRim = (a: number): number => isleRim(a) + strait(a);

/** Small islands in the lake: one with a pavilion, one with a blossom tree. */
export const ISLETS = [
  { x: -38.8, z: -33.8, r: 6.5 },
  { x: -38.8, z: 33.8, r: 6 },
];

/** Where the river's bank lies at a spot along it; the river is everything south of that. It runs at a slant, nearer the town in the west. */
export const riverBank = (x: number): number => 93 + 0.045 * x + 1.6 * Math.sin(x * 0.06 + 1);

/** Running water narrower than the lake: the channel that drains it into the river, and the stream that feeds it. */
export const RUNS: { line: [number, number][]; half: number }[] = [
  { line: [[35.5, 42.5], [45, 71.5], [46.5, 103]], half: 3.5 },
  { line: [[-111, -109.5], [-69, -79], [-34.5, -46]], half: 2.5 },
];

function fromSegment(x: number, z: number, ax: number, az: number, bx: number, bz: number): number {
  const length = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
  const t = Math.min(Math.max(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / length, 0), 1);
  return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
}

/**
 * A bridge, a landing stage or anything else one walks on over water: from one end to the other, so wide to each
 * side, and how high its middle rises. Stone and wooden bridges arch; a stage lies flat a hand above the water.
 */
export interface Deck {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  half: number;
  rise: number;
  kind: 'stone' | 'wood' | 'stage';
  /** How many arches carry a stone bridge. */
  arches?: number;
}

export const DECKS: Deck[] = [
  // The wide bridge from the north bank to the square, and the two from the banks to east and west. None lies on the other's line.
  { ax: -4, az: -59.7, bx: -0.6, bz: -39.9, half: 3.2, rise: 2.4, kind: 'stone', arches: 3 },
  { ax: -57.3, az: -10.8, bx: -36, bz: -3.9, half: 2.4, rise: 2.2, kind: 'stone', arches: 3 },
  { ax: 44, az: -1.4, bx: 57.2, bz: 0.5, half: 2.4, rise: 2.2, kind: 'stone', arches: 2 },
  // Small ones: to the pavilion's island, over the stream and over the channel.
  { ax: -28.5, az: -23.9, bx: -35, bz: -30.1, half: 1.3, rise: 0.9, kind: 'stone', arches: 1 },
  { ax: -47, az: -52.2, bx: -39.7, bz: -56.9, half: 1.9, rise: 1, kind: 'stone', arches: 1 },
  { ax: 34.8, az: 56.7, bx: 45.9, bz: 57.2, half: 1.9, rise: 1, kind: 'stone', arches: 1 },
  // The fishers' footbridge from the square to the south shore, and their two landing stages on the river.
  { ax: 23.7, az: 36.1, bx: 31.1, bz: 50.9, half: 1.3, rise: 0.9, kind: 'wood' },
  { ax: 10, az: 92.8, bx: 10, bz: 102, half: 1.3, rise: 0.3, kind: 'stage' },
  { ax: 32, az: 92.6, bx: 32, bz: 101.8, half: 1.3, rise: 0.3, kind: 'stage' },
];

/** Stepping stones from the south-west shore to the blossom island. */
export const STONES: { x: number; z: number; r: number }[] = [{ x: -43.3, z: 38.7, r: 0.9 }, { x: -44, z: 39.5, r: 0.9 }, { x: -44.7, z: 40.2, r: 0.9 }];

/** The ways on dry land. Bridges are not among them: they stand in `DECKS`. */
export const WAYS: Segment[] = [
  // From the gate to the north bridge, and the lanes of the north bank.
  [-8, -111.5, -4, -59.7], [-5.5, -78, -34.5, -82], [-5.5, -78, 28, -83],
  // Round the lake, from the north bridge westwards and back.
  [-4.5, -63.5, -34, -62], [-34, -62, -39.7, -56.9], [-47, -52.2, -57.5, -44.5], [-57.5, -44.5, -62.5, -12], [-62.5, -12, -71.5, 20.5], [-71.5, 20.5, -47, 50.5], [-47, 50.5, 9.5, 63], [9.5, 63, 34.8, 56.7], [45.9, 57.2, 56.5, 44], [56.5, 44, 65, 27], [65, 27, 66, 1.5], [66, 1.5, 61, -33.5], [61, -33.5, 33.5, -63.5], [33.5, -63.5, -4.5, -63.5],
  // On the island: from each bridge to the fountain, to the inn's porch and to the two small bridges.
  [-0.6, -39.9, 0, -2], [-36, -3.9, 0, -2], [44, -1.4, 0, -2], [10, 6, 23.7, 36.1], [-12, -10, -28.5, -23.9], [21, -9, 21, -2],
  // The makers' bank and the market bank: a street and a back lane each.
  [-57.3, -10.8, -102.5, -17.5], [-71.5, 20.5, -109, 12.5], [-102.5, -17.5, -109, 12.5], [57.2, 0.5, 107.5, 4.5], [65, 27, 105.5, 30.5], [107.5, 4.5, 105.5, 30.5],
  // The inner shopping lanes and the walks to the shore businesses.
  [-61, -30.5, -103, -37], [65, -17.5, 110, -15], [-61, -30.5, -62.5, -12], [65, -17.5, 66, 1.5], [-100.5, -36.5, -102.5, -17.5], [107, -15, 107.5, 4.5], [-26, -7, -26, -2], [-15, 14, -10, 5], [16, 74.5, 8, 75.5], [17, 83, 8.5, 85.5], [16.5, 79, 21.5, 78.5],
  // The fishers' shore.
  [31.1, 50.9, 33.5, 56.5], [14.5, 61.5, 17, 83], [17, 83, 10, 92.8], [17, 83, 32, 92.6],
];

/** Round, open pavilions: at bridge heads and on the small island. Their floor stands a step above the ground. */
export const PAVILIONS: { x: number; z: number; r: number }[] = [
  { x: -12, z: -71, r: 3.3 }, { x: 2.5, z: -69.5, r: 3.3 }, { x: ISLETS[0].x, z: ISLETS[0].z, r: 3.3 }, { x: -75.5, z: 0.5, r: 3.3 }, { x: 75, z: 14.5, r: 3.3 },
];
export const PAVILION_STEP = 0.45;

/** The fountain stands on the island, where the ways from the three bridges meet. */
export const FOUNTAIN = { x: 0, z: -2, r: 5.5 };
/** The paved squares: round the fountain, the market on the east bank, the makers' yard on the west. */
export const SQUARES = [{ x: FOUNTAIN.x, z: FOUNTAIN.z, r: 13 }, { x: 87, z: 16, r: 8 }, { x: -86.5, z: -0.5, r: 7 }];

/** The Town Hall's terrace: a raised floor reached by the steps on its north side. */
export const TERRACE = { x: 0, z: 24, wide: 22, deep: 14, high: 1.0, steps: { wide: 8, deep: 2.4 } };

/**
 * Stairs that lead down into the ground, to a door in the wall at their foot: where the middle of the top step lies,
 * how wide and how long the well is, how deep its foot lies, and how much of its length is the level landing before
 * the door. They go down towards -z.
 */
export const STAIRWELLS = [{ x: 36, z: -6.6, wide: 2.6, long: 5.2, deep: 2.2, landing: 1.3 }];

/** How far under the ground the floor of a stairwell lies at a spot; nought beside one. */
export function stairDepth(x: number, z: number): number {
  for (const well of STAIRWELLS) {
    const along = well.z - z;
    if (Math.abs(x - well.x) < well.wide / 2 && along > 0 && along < well.long) return well.deep * Math.min(along / (well.long - well.landing), 1);
  }
  return 0;
}

/** What a walker cannot cross: the walls of bridges, the edges of the terrace and the rails of a stairwell. */
export const WALLS: Segment[] = [
  ...DECKS.filter((deck) => deck.kind !== 'stage').flatMap((deck): Segment[] => {
    const length = Math.hypot(deck.bx - deck.ax, deck.bz - deck.az);
    const [ux, uz] = [(deck.bx - deck.ax) / length, (deck.bz - deck.az) / length];
    // A wall to each side, from just behind one end to just before the other.
    return [-1, 1].map((side): Segment => [
      deck.ax + ux * 0.6 - uz * deck.half * side, deck.az + uz * 0.6 + ux * deck.half * side,
      deck.bx - ux * 0.6 - uz * deck.half * side, deck.bz - uz * 0.6 + ux * deck.half * side,
    ]);
  }),
  // The terrace: its back, its two sides, and its front to both sides of the steps.
  [TERRACE.x - TERRACE.wide / 2, TERRACE.z + TERRACE.deep / 2, TERRACE.x + TERRACE.wide / 2, TERRACE.z + TERRACE.deep / 2],
  [TERRACE.x - TERRACE.wide / 2, TERRACE.z - TERRACE.deep / 2, TERRACE.x - TERRACE.wide / 2, TERRACE.z + TERRACE.deep / 2],
  [TERRACE.x + TERRACE.wide / 2, TERRACE.z - TERRACE.deep / 2, TERRACE.x + TERRACE.wide / 2, TERRACE.z + TERRACE.deep / 2],
  [TERRACE.x - TERRACE.wide / 2, TERRACE.z - TERRACE.deep / 2, TERRACE.x - TERRACE.steps.wide / 2, TERRACE.z - TERRACE.deep / 2],
  [TERRACE.x + TERRACE.steps.wide / 2, TERRACE.z - TERRACE.deep / 2, TERRACE.x + TERRACE.wide / 2, TERRACE.z - TERRACE.deep / 2],
  // The steps have a cheek to each side.
  [TERRACE.x - TERRACE.steps.wide / 2, TERRACE.z - TERRACE.deep / 2 - TERRACE.steps.deep + 0.6, TERRACE.x - TERRACE.steps.wide / 2, TERRACE.z - TERRACE.deep / 2],
  [TERRACE.x + TERRACE.steps.wide / 2, TERRACE.z - TERRACE.deep / 2 - TERRACE.steps.deep + 0.6, TERRACE.x + TERRACE.steps.wide / 2, TERRACE.z - TERRACE.deep / 2],
  // A stairwell has a rail along both sides and a wall behind its foot; its top is open.
  ...STAIRWELLS.flatMap((well): Segment[] => {
    const [left, right, top, foot] = [well.x - well.wide / 2 - 0.2, well.x + well.wide / 2 + 0.2, well.z, well.z - well.long - 0.3];
    return [[left, top, left, foot], [right, top, right, foot], [left, foot, right, foot]];
  }),
];

/** How far a spot is from the nearest way on dry land. */
export const nearWay = (x: number, z: number): number => Math.min(...WAYS.map(([ax, az, bx, bz]) => fromSegment(x, z, ax, az, bx, bz)));

/**
 * How far a spot is from the water's edge: above nought on dry land, below it in the water. The lake with its
 * islands, the river, the channel and the stream are one water. A way on dry land always has ground under it.
 */
export function shore(x: number, z: number): number {
  const [dx, dz] = [x - LAKE.x, z - LAKE.z];
  const a = Math.atan2(dx, dz);
  const out = Math.hypot(dx, dz);
  let lake = out - lakeRim(a);
  lake = Math.max(lake, isleRim(a) - out);
  for (const islet of ISLETS) lake = Math.max(lake, islet.r - Math.hypot(x - islet.x, z - islet.z));
  let edge = Math.min(lake, riverBank(x) - z);
  for (const run of RUNS) for (let i = 1; i < run.line.length; i++) edge = Math.min(edge, fromSegment(x, z, ...run.line[i - 1], ...run.line[i]) - run.half);
  return Math.max(edge, 2.6 - nearWay(x, z));
}

/** Where a spot lies on a deck: how far along it (0 to 1) and how far to the side, or nothing when it is not on it. */
function onDeck(deck: Deck, x: number, z: number, slack: number): { along: number; side: number } | null {
  const length = Math.hypot(deck.bx - deck.ax, deck.bz - deck.az);
  const [ux, uz] = [(deck.bx - deck.ax) / length, (deck.bz - deck.az) / length];
  const along = ((x - deck.ax) * ux + (z - deck.az) * uz) / length;
  const side = Math.abs(-(x - deck.ax) * uz + (z - deck.az) * ux);
  return along >= 0 && along <= 1 && side <= deck.half + slack ? { along, side } : null;
}

/** How high a deck stands at a share of its length: an arch for a bridge, a low flat floor for a landing stage. */
export const deckHeight = (deck: Deck, along: number): number => (deck.kind === 'stage' ? deck.rise * smooth(0, 0.18, along) : deck.rise * Math.sin(Math.PI * along) ** 2);

/** What stands on the ground and needs it level under itself: houses and the small things round them. Whoever places them says so here. */
export const LEVEL: { x: number; z: number; r: number }[] = STAIRWELLS.map((well) => ({ x: well.x, z: well.z - well.long / 2, r: well.long / 2 + 2.5 }));

/**
 * The lawns and banks are not flat: they rise and fall in gentle swells, chest high at the most. They ease
 * out to level ground at everything that needs it: ways and squares, houses, pavilions, the terrace and the
 * water's edge. `edge` is the spot's distance from the water, where the caller already knows it.
 */
export function swell(x: number, z: number, edge = shore(x, z)): number {
  const roll = Math.sin(x * 0.085 + 1.3) * Math.cos(z * 0.07 - 0.4) * 0.55 + Math.sin((x + z) * 0.045 + 2) * 0.5 + Math.sin(x * 0.19 - z * 0.16) * 0.14;
  let room = Math.min(nearWay(x, z) - 4.6, edge - 2.2);
  for (const square of SQUARES) room = Math.min(room, Math.hypot(x - square.x, z - square.z) - square.r - 2);
  for (const pavilion of PAVILIONS) room = Math.min(room, Math.hypot(x - pavilion.x, z - pavilion.z) - pavilion.r - 1.5);
  for (const flat of LEVEL) room = Math.min(room, Math.hypot(x - flat.x, z - flat.z) - flat.r);
  room = Math.min(room, Math.max(Math.abs(x - TERRACE.x) - TERRACE.wide / 2, Math.abs(z - TERRACE.z) - TERRACE.deep / 2 - TERRACE.steps.deep) - 2);
  return 1.4 * smooth(-0.3, 1, roll) * smooth(0, 6.5, room);
}

/**
 * How far Amberford reaches from its middle, and the hills its ground is pulled up into there. Along the river in
 * the south the rim stays down: there the town looks out over open water to the horizon, and the hills come down
 * to the bank on either side.
 */
export const TOWN_REACH = 132;
/** Where the gate to the Willow Road stands, in the north, and the gap in the hills behind it through which the way leaves. */
export const TOWN_GATE = { x: -8, z: -110 };
const GATE_GAP = { x: -9.7, z: -134, r: 13 };
export const townRim = (x: number, z: number): number => rim(x, z, TOWN_REACH, [GATE_GAP]) * (1 - smooth(riverBank(x) - 12, riverBank(x) + 1, z));

/**
 * How far out a spot lies in the river, as a swimmer feels it: nothing in the lake and near the bank, more and
 * more the further out and the nearer to where the river leaves the town.
 */
const adrift = (x: number, z: number): number => Math.max(smooth(16, 32, z - riverBank(x)), z > riverBank(x) ? smooth(TOWN_REACH - 24, TOWN_REACH - 8, Math.hypot(x, z)) : 0);

/**
 * Where a swimmer's stroke takes them in the river. Along the south the town is open to the water, and it is the
 * current, not an unseen wall, that keeps a swimmer in: the further out, the less of a stroke that leads further
 * out still is left, until there is no headway at all. Back towards the bank it is as easy as ever.
 */
export function stemmed(fromX: number, fromZ: number, toX: number, toZ: number): { x: number; z: number; held: boolean } {
  const pull = adrift(toX, toZ);
  // A stroke that leads back in, or one where there is no current at all, goes its full length.
  if (pull === 0 || pull < adrift(fromX, fromZ)) return { x: toX, z: toZ, held: false };
  return { x: fromX + (toX - fromX) * (1 - pull), z: fromZ + (toZ - fromZ) * (1 - pull), held: pull > 0.85 };
}

/** The lake's bed and the river's: it falls away from the bank into the deep. */
export const bed = (edge: number): number => -1.7 * smooth(0, 3.6, -edge);

/**
 * How high a walker stands at a spot: on a bridge, a stone, a pavilion's floor, the terrace, or the ground. In open
 * water that is the lake's bed, and the water over it is as deep as the bed lies under `WATER_LEVEL`. Someone who
 * is `afloat` came through the water: a bridge or a stone is then over their head and does not lift them.
 */
export function townHeight(x: number, z: number, afloat = false): number {
  if (!afloat) {
    for (const deck of DECKS) {
      const at = onDeck(deck, x, z, 0.2);
      if (at) return deckHeight(deck, at.along);
    }
    for (const stone of STONES) if (Math.hypot(x - stone.x, z - stone.z) < stone.r) return Math.max(0.08, WATER_LEVEL + 0.25);
  }
  // In a stairwell the floor lies under the ground.
  const down = stairDepth(x, z);
  if (down > 0) return -down;
  for (const pavilion of PAVILIONS) {
    const out = Math.hypot(x - pavilion.x, z - pavilion.z);
    if (out < pavilion.r) return PAVILION_STEP * (1 - smooth(pavilion.r - 0.7, pavilion.r, out));
  }
  const [tx, tz] = [Math.abs(x - TERRACE.x), z - TERRACE.z];
  if (tx <= TERRACE.wide / 2 && Math.abs(tz) <= TERRACE.deep / 2) return TERRACE.high;
  // The steps climb from the square in the north up to the terrace.
  if (tx <= TERRACE.steps.wide / 2 && tz < -TERRACE.deep / 2 && tz > -TERRACE.deep / 2 - TERRACE.steps.deep) return TERRACE.high * (1 - (-TERRACE.deep / 2 - tz) / TERRACE.steps.deep);
  const edge = shore(x, z);
  return (edge > 0 ? swell(x, z, edge) : bed(edge)) + townRim(x, z);
}

/** Whether something built carries a walker over the water at a spot: a bridge, a landing stage or a stepping stone. */
export function spanned(x: number, z: number): boolean {
  return DECKS.some((deck) => onDeck(deck, x, z, -0.3)) || STONES.some((stone) => Math.hypot(x - stone.x, z - stone.z) < stone.r + 0.35);
}

/** How high a parapet or a rail stands over the floor it edges: low enough to be jumped over. */
export const WALL_HIGH = 0.9;

/**
 * Whether a walker can be at a spot: anywhere but in a wall, the water included. The walls are bridge parapets and
 * the terrace's edge, so someone who is `afloat` in the water passes under them, and someone whose `feet` are as
 * high as a wall's top, in the middle of a jump from the floor it edges, passes over it.
 */
export function townWalkable(x: number, z: number, afloat = false, feet = -Infinity): boolean {
  if (afloat && shore(x, z) <= 0) return true;
  return !WALLS.some(([ax, az, bx, bz]) => {
    const length = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
    const t = Math.min(Math.max(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / length, 0), 1);
    const [px, pz] = [ax + (bx - ax) * t, az + (bz - az) * t];
    // Feet are tucked up in a jump, so a little under the top is enough.
    return Math.hypot(x - px, z - pz) < 0.42 && feet < townHeight(px, pz) + WALL_HIGH - 0.18;
  });
}

/** The quarters of the town, by where a spot lies: each has its own paving and its own lamps. */
export type Quarter = 'square' | 'makers' | 'market' | 'fishers' | 'north';
export function quarterOf(x: number, z: number): Quarter {
  const [dx, dz] = [x - ISLE.x, z - ISLE.z];
  const a = Math.atan2(dx, dz);
  if (Math.hypot(dx, dz) < isleRim(a) + strait(a) / 2) return 'square';
  if (Math.abs(a) > 2.3) return 'north';
  if (Math.abs(a) < 0.75) return 'fishers';
  return a < 0 ? 'makers' : 'market';
}
export const QUARTERS: Record<Quarter, { name: string; x: number; z: number; paving: string; lamp: string }> = {
  square: { name: 'Fountain Isle', x: 0, z: -8, paving: '#cdbd9c', lamp: '#ffc667' },
  makers: { name: "Makers' Bank", x: -87, z: 0, paving: '#a89c8c', lamp: '#ff9a4a' },
  market: { name: 'Market Bank', x: 87, z: 16, paving: '#cbb07c', lamp: '#ffd76a' },
  fishers: { name: "Fishers' Shore", x: 3, z: 80, paving: '#9fa9a2', lamp: '#c9ecc4' },
  north: { name: 'Gate Side', x: -6, z: -91, paving: '#b9b0a0', lamp: '#ffc667' },
};
