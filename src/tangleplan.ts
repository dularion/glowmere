import { rim } from './rim.ts';
import type { Stead } from './fieldplan.ts';

/**
 * The Tangle: the mainland jungle of the Hook Coast, behind Pirate Cove's Landward Gate (Antonia, 2026-12-30, of
 * the Hook Coast's map: "let's make more use of the rest of this land", and of the sketch that answered it: "the
 * land sketch, please build it"). The four peoples' compact has opened the gate and raised its first camp on the
 * continent, the Four Banners Camp. Round it: three still pools that mirror the sky, flats of dry sand where
 * scorpions the size of carts dig, a ring of old stones under vines, a bald hill the parrots hold, a cove where
 * smugglers land, and in the south-east the gate of leaning trunks into the Howling Wilds, which stood on the
 * island before. Levels 22 to 25, for all peoples together. All names are proposals.
 *
 * Everything here is plain numbers in the land's own coordinates (x east, z south, the fork of its ways near
 * nought), so that the ground, the walking, the map and the creatures all read the same plan. src/lands.ts makes
 * a land of it; what the plan's small things cannot say is built in src/tanglethings.ts.
 */

export const TANGLE_REACH = 160;
/** The Landward Gate as it stands on this side, in the north-west, and the way a walker faces coming in. */
export const TANGLE_GATE = { x: -108, z: -99, r: 9 };
const gateFar = Math.hypot(TANGLE_GATE.x, TANGLE_GATE.z);
export const TANGLE_IN: [number, number] = [-TANGLE_GATE.x / gateFar, -TANGLE_GATE.z / gateFar];
/** The gap in the south where the old road leaves the Tangle for Vinegloom (src/gloomplan.ts): two old pillars, and beyond them the land goes dark. */
export const TANGLE_SOUTH = { x: 4, z: 146, r: 9 };
/** The camp of the four peoples, a short walk in from the gate. */
export const BANNERS = { x: -78, z: -50 };
/** Where the land's ways part. */
export const FORK = { x: -26, z: -16 };
/** The three pools, the flats, the stones, the hill, the cove's beach, and the gate into the Howling Wilds. */
export const POOLS = [{ x: 22, z: -18, r: 11 }, { x: 4, z: -4, r: 7.5 }, { x: 42, z: -8, r: 8.5 }];
export const FLATS = { x: 78, z: -62, r: 28 };
export const STONES = { x: -3, z: 40 };
export const HILL = { x: -48, z: 82, r: 30, high: 9 };
export const COVE = { x: -138, z: 38, r: 34 };
export const LANDING = { x: -98, z: 34 };
/** The gate of leaning trunks: it looks west, at whoever comes up the way; the dark behind it is the east. */
export const WILDS_GATE = { x: 62, z: 66 };

export const TANGLE_WAYS: [number, number, number, number][] = [
  // In from the gate to the camp, and on to the fork.
  [TANGLE_GATE.x, TANGLE_GATE.z, -92, -84], [-92, -84, -80, -60], [-80, -60, BANNERS.x + 4, BANNERS.z + 6], [BANNERS.x + 4, BANNERS.z + 6, -52, -34], [-52, -34, FORK.x, FORK.z],
  // East along the pools to the flats.
  [FORK.x, FORK.z, 0, -24], [0, -24, 26, -36], [26, -36, 52, -50], [52, -50, 64, -56],
  // South to the old stones.
  [FORK.x, FORK.z, -14, 10], [-14, 10, -4, 33],
  // From the stones: south-west up the hill, south-east to the gate of the Wilds.
  [-4, 33, -24, 54], [-24, 54, -40, 72], [-40, 72, HILL.x + 4, HILL.z - 5],
  [-4, 33, 26, 50], [26, 50, WILDS_GATE.x - 7, WILDS_GATE.z],
  // From the camp south-west to the cove.
  [BANNERS.x - 4, BANNERS.z + 8, -90, -20], [-90, -20, -94, 8], [-94, 8, LANDING.x + 2, LANDING.z - 6],
];

/**
 * The old road south: it leaves the way up Parrot Hill a little beyond the old stones, passes the hill's east
 * foot and runs to the gap in the hills. It keeps well clear of the stones, so that what stands there keeps its room. It was laid after the
 * land's trees were sown and takes no part in the sowing (`sown` of the land's plan in src/lands.ts): a tree that
 * would stand on it only loses its size, and no other tree moves.
 */
export const TANGLE_OLD_ROAD: [number, number, number, number][] = [[-24, 54, -19, 82], [-19, 82, -12, 112], [-12, 112, TANGLE_SOUTH.x, TANGLE_SOUTH.z]];

export const TANGLE_SQUARES: { x: number; z: number; r: number }[] = [];

const stands = (style: Stead, r: number): number => (style === 'tower' ? r + 0.5 : style === 'ruin' ? r * 0.95 : r * 1.3 + 0.5);
const house = (x: number, z: number, r: number, h: number, style: Stead, roof: string, label?: string, face?: number) => ({ x, z, r, h, label, roof, style, face, room: stands(style, r) + 0.8 });
const toward = (x: number, z: number, tx: number, tz: number): number => Math.atan2(tx - x, tz - z);
/**
 * Two houses of old stone, both held by what lives there now (a `lair`: no creature keeps away from them as from a
 * house where people live): the lookout the parrots hold, and the roofless house at the old stones.
 */
export const TANGLE_PLACES: { x: number; z: number; r: number; h: number; label?: string; roof: string; style: Stead; face?: number; room: number; lair?: boolean }[] = [
  { ...house(HILL.x, HILL.z, 3, 7.5, 'tower', '#6a5a4c', 'The Old Lookout', toward(HILL.x, HILL.z, HILL.x + 4, HILL.z - 5)), lair: true },
  { ...house(-16, 31, 5, 3.6, 'ruin', '#5a5048', 'The Old Stones', toward(-16, 31, STONES.x, STONES.z)), lair: true },
];

/** The three Mirror Pools, and the cove in the west, whose far half lies under the hills at the land's rim. */
export const TANGLE_WATERS = [...POOLS, { x: COVE.x, z: COVE.z, r: COVE.r }];

export type TangleProp = { kind: string; x: number; z: number; turn?: number; sells?: string; late?: boolean };
export const TANGLE_PROPS: TangleProp[] = [
  // The Four Banners Camp: four tents round a fire, the smith's forge, the sutler's stall, stores and a cart. The
  // way runs through its west side; nothing stands on it.
  { kind: 'fire', x: -71.5, z: -49.5 },
  { kind: 'tent', x: -88, z: -57, turn: 0.9 }, { kind: 'tent', x: -90, z: -44, turn: 2.1 }, { kind: 'tent', x: -64, z: -43, turn: -1.9 }, { kind: 'tent', x: -66, z: -61, turn: -0.6 },
  { kind: 'forge', x: -60, z: -52, turn: -1.4 }, { kind: 'stall', x: -73, z: -60, turn: Math.PI, sells: 'greens' },
  { kind: 'crates', x: -84.5, z: -61 }, { kind: 'crates', x: -57, z: -47.5 }, { kind: 'cart', x: -93, z: -50, turn: 0.4 },
  // The camp's graveyard, west of the tents: where the beaten rise as spirits (src/graveyard.ts).
  { kind: 'graveyard', x: -105, z: -45, turn: Math.PI / 2, late: true },
  // The chronicler's camp by the way south of the fork, a short walk before the old stones.
  { kind: 'tent', x: -21, z: 20, turn: 1.2 }, { kind: 'fire', x: -17.5, z: 21.5 },
  // Smugglers' Landing: their tents above the beach, their fire, what they brought ashore, a landing stage.
  { kind: 'tent', x: LANDING.x + 6, z: LANDING.z - 2, turn: 1.3 }, { kind: 'tent', x: LANDING.x + 4, z: LANDING.z + 9, turn: 2.2 }, { kind: 'tent', x: LANDING.x + 9, z: LANDING.z + 18, turn: 2.9 },
  { kind: 'fire', x: LANDING.x + 1, z: LANDING.z + 4 }, { kind: 'crates', x: LANDING.x - 2, z: LANDING.z - 4 }, { kind: 'crates', x: LANDING.x + 1, z: LANDING.z + 13 },
  { kind: 'dock', x: LANDING.x - 7.5, z: LANDING.z + 5, turn: -Math.PI / 2 },
  // The old stones: a ring of them, east of the roofless house.
  { kind: 'stones', x: STONES.x + 5, z: STONES.z + 5 },
  // A sapper's cart at the edge of the flats, where the way gives out.
  { kind: 'cart', x: 60, z: -49, turn: 2.5 }, { kind: 'crates', x: 63, z: -51.5 },
];

/** Where no tree stands, beyond ways, houses and water. */
export const TANGLE_CLEARINGS = [
  { x: BANNERS.x, z: BANNERS.z, r: 25 }, { x: -105, z: -45, r: 10 }, { x: -18, z: 21, r: 8 }, { x: TANGLE_GATE.x, z: TANGLE_GATE.z, r: 16 },
  { x: FLATS.x, z: FLATS.z, r: FLATS.r + 3 }, { x: 22, z: -2, r: 9 }, ...POOLS.map((pool) => ({ x: pool.x, z: pool.z, r: pool.r + 3.5 })),
  { x: STONES.x, z: STONES.z, r: 17 }, { x: HILL.x, z: HILL.z, r: 25 }, { x: WILDS_GATE.x - 5, z: WILDS_GATE.z, r: 8 },
  { x: LANDING.x + 2, z: LANDING.z + 6, r: 22 }, { x: COVE.x, z: COVE.z, r: COVE.r + 5 },
];

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/** The water of the pools and the cove lies a little under the land round it, so the land itself cuts its edge. */
export const TANGLE_POOL = -0.12;
/** How deep a pool is in its middle; the cove is deep enough to swim and to take a boat. */
const poolDepth = (r: number): number => (r > 20 ? 2.7 : Math.min(r * 0.16, 1.7));

function fromWays(x: number, z: number): number {
  let near = Infinity;
  for (const [ax, az, bx, bz] of TANGLE_WAYS) {
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0), 1);
    near = Math.min(near, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return near;
}

/** How much a spot is part of the flats: one on them, nought well outside. Their edge wanders. */
const onFlats = (x: number, z: number): number => smooth(FLATS.r + 5, FLATS.r - 6, Math.hypot(x - FLATS.x, z - FLATS.z) + 3 * Math.sin(Math.atan2(x - FLATS.x, z - FLATS.z) * 3 + 0.8));

/**
 * The ground of the Tangle, in its own coordinates: rolling jungle floor, level wherever something stands (the
 * camp, the houses, the small things, the banks of the pools, the ways a little), flat sand with low ripples on
 * the Scorpion Flats, the bald back of Parrot Hill (gentle enough to walk up from every side), the pools and the
 * cove in bowls of their own, and at the land's edge hills too steep to climb. The gate stays level.
 */
export function tangleHeight(x: number, z: number, gates = [TANGLE_GATE, TANGLE_SOUTH]): number {
  const wave = Math.sin(x * 0.043 + 0.4) * Math.cos(z * 0.039 - 0.6) * 2.1 + Math.sin((x + z) * 0.029 + 2.3) * 1.3 + Math.sin(x * 0.11 - z * 0.13) * 0.35;
  let room = 999;
  for (const place of TANGLE_PLACES) room = Math.min(room, Math.hypot(x - place.x, z - place.z) - place.r - 4);
  for (const item of TANGLE_PROPS) room = Math.min(room, Math.hypot(x - item.x, z - item.z) - 6);
  for (const pool of TANGLE_WATERS) room = Math.min(room, Math.hypot(x - pool.x, z - pool.z) - pool.r - 3);
  room = Math.min(room, Math.hypot(x - BANNERS.x, z - BANNERS.z) - 20, Math.hypot(x - WILDS_GATE.x, z - WILDS_GATE.z) - 9, Math.hypot(x - HILL.x, z - HILL.z) - HILL.r - 4, Math.hypot(x - STONES.x, z - STONES.z) - 14);
  const flats = onFlats(x, z);
  const hill = HILL.high * smooth(HILL.r, 7, Math.hypot(x - HILL.x, z - HILL.z));
  let land = wave * smooth(0, 15, room) * (0.55 + 0.45 * smooth(2, 9, fromWays(x, z))) * (1 - 0.92 * flats) + flats * 0.22 * Math.sin(x * 0.55 + Math.sin(z * 0.21) * 2.4) + hill;
  for (const pool of TANGLE_WATERS) land -= poolDepth(pool.r) * (1 - smooth(pool.r * 0.4, pool.r, Math.hypot(x - pool.x, z - pool.z)));
  return land + rim(x, z, TANGLE_REACH, gates);
}

/** The ground as it was when the land's trees were sown, before the gap in the south was opened: the sowing still goes by it, so that no tree moved. */
export const tangleSown = (x: number, z: number): number => tangleHeight(x, z, [TANGLE_GATE]);

/** The surface of the water over a spot of the Tangle: far below everything where there is none. */
export function tangleWater(x: number, z: number): number {
  return TANGLE_WATERS.some((pool) => Math.hypot(x - pool.x, z - pool.z) < pool.r) ? TANGLE_POOL : -Infinity;
}

/**
 * What the ground is like at a spot beyond the jungle's green floor, each from nought to one: pale sand on the
 * flats and on the cove's beach, trodden earth in the camp, the wet dark rim of the pools, the deep shade of the
 * old wood in the south-east, bare rock on the hill.
 */
export function tangleGround(x: number, z: number): { sand: number; bare: number; wet: number; deep: number; rock: number } {
  const beach = smooth(COVE.r + 16, COVE.r + 3, Math.hypot(x - COVE.x, z - COVE.z)) * smooth(-120, -112, x + 0.25 * Math.abs(z - COVE.z));
  return {
    sand: Math.max(onFlats(x, z) * (0.9 + 0.1 * Math.sin(x * 0.7 + z * 0.4)), beach),
    bare: smooth(23, 12, Math.hypot(x - BANNERS.x, z - BANNERS.z)),
    wet: Math.max(...POOLS.map((pool) => smooth(pool.r + 5, pool.r + 0.5, Math.hypot(x - pool.x, z - pool.z)))),
    deep: smooth(-10, 70, x + z * 0.7 - 30) * (0.7 + 0.3 * Math.sin(x * 0.09 + z * 0.07)),
    rock: smooth(4, HILL.high, HILL.high * smooth(HILL.r, 7, Math.hypot(x - HILL.x, z - HILL.z))),
  };
}
