import { rim } from './rim.ts';
import type { Stead } from './fieldplan.ts';

/**
 * The Drovers' Road: the land between the Sheaflands and Stagwall (Antonia, 2026-12-30: "you forgot the in-between
 * between the first-level area and ... that land piece that is kind of like a road towards the city. Right now,
 * the Sheaflands and Stagwall are immediately next to each other. There needs to be an entire thing in between").
 * It is to the humans what the Willow Road is to the elves: a broad green road along which Wheelbrook's corn and
 * cattle go to the city, with the hamlet of Pennycross at its crossroads, the old toll tower that false tollmen
 * have taken, the heath and its standing stones, the colliers' wood, the mere, and the old quarry Stagwall's
 * stone was cut from. All names are proposals.
 *
 * Everything here is plain numbers in the land's own coordinates (x east, z south, the cross of Pennycross near
 * nought), so that the ground, the walking, the map and the creatures all read the same plan. src/lands.ts makes
 * a land of it; its houses are the farm country's (src/stead.ts).
 */

export const DROVE_REACH = 160;
/** The west gate, towards the Sheaflands, and the east gate, towards Stagwall. */
export const DROVE_WEST = { x: -146, z: 6, r: 9 };
export const DROVE_EAST = { x: 146, z: -4, r: 9 };
/** The gate to the Lantern Spire, north of the Drovers' Stones. */
export const SPIRE_DOOR = { x: 12, z: -112 };
/** The market cross the hamlet is named for. */
export const PENNYCROSS = { x: 6, z: 2 };
/** The old toll tower and the camp round it, the stones on the heath, the colliers' kilns, the mere, the quarry. */
export const TOLL_TOWER = { x: -100, z: -86 };
export const HEATH_STONES = { x: 4, z: -92 };
export const KILNS = { x: -66, z: 98 };
export const REEDMERE = { x: 74, z: 100 };
export const QUARRY = { x: 96, z: -78, r: 18 };
/** Where the way to the quarry ends, at its mouth. */
export const QUARRY_MOUTH = { x: 84, z: -60 };

export const DROVE_WAYS: [number, number, number, number][] = [
  // The road itself, from the Sheaflands' gate to Stagwall's: it wanders as a road does that cattle made.
  [-146, 6, -108, -10], [-108, -10, -66, 8], [-66, 8, -28, -4], [-28, -4, 6, 2], [6, 2, 44, 14], [44, 14, 84, -2], [84, -2, 118, 6], [118, 6, 146, -4],
  // North-west to the old toll tower.
  [-66, 8, -80, -40], [-80, -40, -96, -78],
  // North from the cross, over the heath to the stones.
  [6, 2, 12, -44], [12, -44, 4, -84],
  // North-east to the quarry.
  [44, 14, 68, -32], [68, -32, QUARRY_MOUTH.x, QUARRY_MOUTH.z],
  // South-west into the colliers' wood.
  [-28, -4, -44, 44], [-44, 44, -68, 86],
  // South-east to the mere.
  [44, 14, 52, 50], [52, 50, 58, 76],
];

export const DROVE_SQUARES = [{ x: PENNYCROSS.x, z: PENNYCROSS.z, r: 8 }];

/** How wide a house of each kind stands in a walker's way, by its size (as in the Sheaflands). */
const stands = (style: Stead, r: number): number => (style === 'tower' ? r + 0.5 : style === 'ruin' ? r * 0.95 : style === 'mill' ? r * 1.3 + 1.2 : r * 1.3 + 0.5);
const house = (x: number, z: number, r: number, h: number, style: Stead, roof: string, label?: string, face?: number) => ({ x, z, r, h, label, roof, style, face, room: stands(style, r) + 0.8 });
/** Towards a spot, from a house: where its door looks. */
const toward = (x: number, z: number, tx: number, tz: number): number => Math.atan2(tx - x, tz - z);
export const DROVE_PLACES: { x: number; z: number; r: number; h: number; label?: string; roof: string; style: Stead; face?: number; room: number; lair?: boolean }[] = [
  // Pennycross: the drovers' inn, the toll house, a cottage and the long barn, round the cross.
  house(16, -15, 6.4, 4.4, 'hall', '#6a5a4c', "The Drover's Rest", toward(16, -15, PENNYCROSS.x, PENNYCROSS.z)),
  house(-11, -11, 4.6, 3.1, 'cottage', '#5a5f6c', 'The Toll House', toward(-11, -11, PENNYCROSS.x, PENNYCROSS.z)),
  house(-9, 17, 4.2, 3, 'cottage', '#b8964e', undefined, toward(-9, 17, PENNYCROSS.x, PENNYCROSS.z)),
  house(26, 24, 6.2, 4.2, 'barn', '#8a4a3c', "The Drovers' Barn", toward(26, 24, PENNYCROSS.x, PENNYCROSS.z)),
  // Out on the land.
  // The false tollmen hold the tower: it is a lair, not a place where people live.
  { ...house(TOLL_TOWER.x, TOLL_TOWER.z, 3.4, 8, 'tower', '#5a5f6c', 'The Old Toll Tower', toward(TOLL_TOWER.x, TOLL_TOWER.z, -96, -78)), lair: true },
  house(-78, 92, 4.2, 3, 'cottage', '#5a5048', "The Colliers' Hut", toward(-78, 92, -68, 86)),
  house(50, 84, 4, 2.9, 'cottage', '#7a8a5a', 'Sedge Cottage', toward(50, 84, 58, 76)),
  house(70, -54, 5, 3.8, 'ruin', '#5a5048', 'The Winding House', toward(70, -54, 78, -49)),
];

/** The mere in the south-east: one broad pool and two small ones among the reeds. */
export const DROVE_WATERS = [{ x: REEDMERE.x, z: REEDMERE.z, r: 11 }, { x: 90, z: 82, r: 7 }, { x: 56, z: 108, r: 6 }];

export type DroveProp = { kind: string; x: number; z: number; turn?: number; sells?: string; late?: boolean };
export const DROVE_PROPS: DroveProp[] = [
  { kind: 'gate', x: -149, z: 6, turn: Math.PI / 2 }, { kind: 'gate', x: 149, z: -4, turn: Math.PI / 2 },
  // The gate to the Lantern Spire: set down after the land's trees were sown, so it moves none of them.
  { kind: 'gate', x: SPIRE_DOOR.x, z: SPIRE_DOOR.z - 2, turn: 0, late: true },
  // Pennycross: the cross, the well, two stalls, the yard of the inn and the barn's troughs and pen.
  { kind: 'cross', x: PENNYCROSS.x + 1.5, z: PENNYCROSS.z + 1.5 }, { kind: 'stonewell', x: -1.5, z: 7.5 },
  { kind: 'stall', x: 0.5, z: -6, turn: 0.5, sells: 'bread' }, { kind: 'stall', x: 13, z: 7.5, turn: -2.2, sells: 'pots' },
  { kind: 'fire', x: 26.5, z: -9.5 }, { kind: 'woodpile', x: 23.5, z: -21, turn: 0.4 }, { kind: 'crates', x: 20.5, z: -5 },
  { kind: 'trough', x: 15, z: 16, turn: 0.6 }, { kind: 'trough', x: 19, z: 33.5, turn: 2 }, { kind: 'haystack', x: 35, z: 30 }, { kind: 'haystack', x: 37.5, z: 21 },
  { kind: 'cart', x: -3, z: -17, turn: 2.4 }, { kind: 'woodpile', x: -17, z: 13, turn: 1.3 },
  // The graveyard of Pennycross, west of the hamlet: where the beaten rise as spirits (src/graveyard.ts).
  { kind: 'graveyard', x: -27, z: 22, turn: 2.16, late: true },
  // A carter's wreck, half an hour in from the Sheaflands' gate.
  { kind: 'cart', x: -118, z: -1, turn: 0.9 }, { kind: 'crates', x: -114.5, z: 2 },
  // The old toll tower: the false tollmen's tents, their fire and what they took.
  { kind: 'tent', x: TOLL_TOWER.x + 9, z: TOLL_TOWER.z + 6, turn: 0.6 }, { kind: 'tent', x: TOLL_TOWER.x - 6, z: TOLL_TOWER.z + 11, turn: 2.4 }, { kind: 'tent', x: TOLL_TOWER.x + 13, z: TOLL_TOWER.z - 6, turn: 3.7 },
  { kind: 'fire', x: TOLL_TOWER.x + 2, z: TOLL_TOWER.z + 14 }, { kind: 'crates', x: TOLL_TOWER.x + 8, z: TOLL_TOWER.z - 2 }, { kind: 'cart', x: TOLL_TOWER.x - 9, z: TOLL_TOWER.z - 4, turn: 1.1 },
  // A second fire where the tower's way leaves the road: the men who stop the carts.
  { kind: 'fire', x: -70.5, z: -27 }, { kind: 'tent', x: -70.5, z: -34, turn: 4.1 },
  // The stones on the heath.
  { kind: 'stones', x: HEATH_STONES.x, z: HEATH_STONES.z },
  // The colliers' wood: three kilns (they are quest things too), the stacked wood, the cart.
  { kind: 'woodpile', x: KILNS.x - 6, z: KILNS.z - 6, turn: 0.2 }, { kind: 'woodpile', x: KILNS.x + 7, z: KILNS.z + 3, turn: 1.7 }, { kind: 'woodpile', x: KILNS.x - 2, z: KILNS.z + 9, turn: 0.9 },
  { kind: 'cart', x: -61, z: 86, turn: 2.2 }, { kind: 'fire', x: -73, z: 86.5 },
  // The mere: a landing stage, and the herb woman's fire.
  { kind: 'dock', x: 67.2, z: 94, turn: -2.3 }, { kind: 'fire', x: 55.5, z: 80.5 },
  // The quarry: the quarrymen's cart and stacked stone at its mouth.
  { kind: 'cart', x: 80, z: -63.5, turn: 0.4 }, { kind: 'crates', x: 88, z: -68 }, { kind: 'crates', x: 63.5, z: -49 }, { kind: 'woodpile', x: 90, z: -60, turn: 2.6 },
  // A wayside shrine, the last rest before the city.
  { kind: 'shrine', x: 108, z: 15, turn: -0.5 },
];

/** Where no tree stands, beyond ways, houses and water: the hamlet, the camps, the open heath, the quarry, the gates. */
export const DROVE_CLEARINGS = [
  { x: PENNYCROSS.x, z: PENNYCROSS.z, r: 42 }, { x: TOLL_TOWER.x + 2, z: TOLL_TOWER.z + 2, r: 22 }, { x: -74, z: -32, r: 9 },
  { x: HEATH_STONES.x, z: HEATH_STONES.z, r: 13 }, { x: -20, z: -70, r: 30 }, { x: 34, z: -66, r: 28 },
  { x: KILNS.x, z: KILNS.z, r: 15 }, { x: REEDMERE.x, z: REEDMERE.z, r: 24 }, { x: 52, z: 84, r: 10 },
  { x: QUARRY.x, z: QUARRY.z, r: QUARRY.r + 14 }, { x: 74, z: -54, r: 12 },
  { x: DROVE_WEST.x, z: DROVE_WEST.z, r: 16 }, { x: DROVE_EAST.x, z: DROVE_EAST.z, r: 16 }, { x: -117, z: 0, r: 8 }, { x: 108, z: 15, r: 7 },
];

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/** How deep a pool of the mere is in its middle. */
const poolDepth = (r: number): number => Math.min(r * 0.16, 1.7);
/** The mere's water lies a little under the meadow round it, so the land itself cuts its edge. */
export const DROVE_POOL = -0.12;

/** How far a spot is from the nearest way, in metres. */
function fromWays(x: number, z: number): number {
  let near = Infinity;
  for (const [ax, az, bx, bz] of DROVE_WAYS) {
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0), 1);
    near = Math.min(near, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return near;
}

/**
 * The quarry's rock: a horseshoe of cut stone round a level floor, open to the south-west where the way comes
 * in. Nought on the floor and outside, up to nine metres on the rim, with faces too steep for a walker.
 */
function quarryRock(x: number, z: number): number {
  const [dx, dz] = [x - QUARRY.x, z - QUARRY.z];
  const out = Math.hypot(dx, dz);
  // The mouth looks south-west, towards where the way ends.
  const mouth = Math.atan2(QUARRY_MOUTH.x - QUARRY.x, QUARRY_MOUTH.z - QUARRY.z);
  const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - mouth), Math.cos(Math.atan2(dx, dz) - mouth)));
  const wall = smooth(QUARRY.r - 1, QUARRY.r + 2.5, out) * (1 - smooth(QUARRY.r + 9, QUARRY.r + 30, out));
  return 9 * wall * smooth(0.55, 0.95, off);
}

/** Whether a spot lies on the quarry's rock, its faces or its rim: nothing makes its home there. */
export const onQuarryRock = (x: number, z: number): boolean => quarryRock(x, z) > 0.3;

/**
 * The ground of the Drovers' Road, in its own coordinates: long low swells, level wherever something stands
 * (houses, small things, the cross, the banks of the mere, the road itself a little), a rise in the north where
 * the heath lies, the quarry's rock in the north-east, the pools in bowls of their own, and at the land's edge
 * hills too steep to climb. Both gates stay level.
 */
export function droveHeight(x: number, z: number): number {
  const wave = Math.sin(x * 0.041 - 0.7) * Math.cos(z * 0.037 + 0.9) * 1.8 + Math.sin((x - z) * 0.027 + 1.9) * 1.2 + Math.sin(x * 0.1 + z * 0.12) * 0.3;
  let room = 999;
  for (const place of DROVE_PLACES) room = Math.min(room, Math.hypot(x - place.x, z - place.z) - place.r - 4);
  for (const item of DROVE_PROPS) room = Math.min(room, Math.hypot(x - item.x, z - item.z) - 6);
  for (const pool of DROVE_WATERS) room = Math.min(room, Math.hypot(x - pool.x, z - pool.z) - pool.r - 3);
  room = Math.min(room, Math.hypot(x - PENNYCROSS.x, z - PENNYCROSS.z) - 22, Math.hypot(x - QUARRY.x, z - QUARRY.z) - QUARRY.r - 34);
  // The heath: a broad back of land north of the hamlet.
  const heath = 2.6 * smooth(64, 20, Math.hypot((x - 6) * 0.7, z + 76));
  let land = wave * smooth(0, 15, room) * (0.55 + 0.45 * smooth(2, 9, fromWays(x, z))) + heath * smooth(0, 12, room);
  for (const pool of DROVE_WATERS) land -= poolDepth(pool.r) * (1 - smooth(pool.r * 0.35, pool.r, Math.hypot(x - pool.x, z - pool.z)));
  return land + quarryRock(x, z) + rim(x, z, DROVE_REACH, [DROVE_WEST, DROVE_EAST]);
}

/** The surface of the water over a spot of the Drovers' Road: far below everything where there is no pool. */
export function droveWater(x: number, z: number): number {
  return DROVE_WATERS.some((pool) => Math.hypot(x - pool.x, z - pool.z) < pool.r) ? DROVE_POOL : -Infinity;
}

/**
 * What the ground is like at a spot beyond plain pasture, each from nought to one: heather on the heath, the
 * dark floor of the colliers' wood, reed green round the mere, bare stone on the quarry's floor.
 */
export function droveGround(x: number, z: number): { heath: number; soot: number; reed: number; stone: number } {
  return {
    heath: smooth(58, 26, Math.hypot((x - 6) * 0.75, z + 78)) * (0.65 + 0.35 * Math.sin(x * 0.31 + z * 0.23)),
    soot: smooth(34, 8, Math.hypot(x - KILNS.x, z - KILNS.z)),
    reed: smooth(34, 12, Math.hypot(x - 76, z - 96)),
    // The floor and the cut faces round it, banded like stone that was taken out in courses.
    stone: Math.max(smooth(QUARRY.r + 4, QUARRY.r - 4, Math.hypot(x - QUARRY.x, z - QUARRY.z)), smooth(0.2, 1.6, quarryRock(x, z)) * (0.82 + 0.18 * Math.sin(quarryRock(x, z) * 4.2))),
  };
}
