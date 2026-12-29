/**
 * Pirate Cove's island as plain numbers: its coast, the bay with the pier, the lagoon, Gallows Rock, and from those
 * where a walker can go and how high the ground lies. `src/isle.ts` raises the land from this; the world asks it
 * for heights and water. Everything is measured from the island's middle; north is -z, as everywhere.
 *
 * The island is no land of its own. It lies off the north-western corner of the Hook Coast (src/worldplan.ts): the
 * open sea is to its north and west, and to its east and south the continent lies across a channel, with a bar
 * of sand running over to it (Antonia, 2026-12-29, of the town under its first name: "Brinehook is just a city
 * inside of the continent").
 *
 * And the deck of the Brine Lark, the one piece of ground in the land called the Crossing.
 */

const smooth = (from: number, to: number, x: number): number => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/** The sea's level round the island and under the ship. */
export const SEA = -0.25;
/** How far the land called Pirate Cove reaches: beyond its coast lies open water up to here. */
export const ISLE_REACH = 160;

/** The harbour bay in the north coast, round which the town stands. */
export const BAY = { x: 0, z: -110, r: 31 };
/** The Still Lagoon in the west: a bowl of sea water inside the land. */
export const LAGOON = { x: -66, z: 22, r: 15 };
/** Gallows Rock: a crag in the south-east that nobody climbs. */
export const CRAG = { x: 70, z: 62, r: 21, high: 27 };
/** The pier: a deck on posts from the head of the bay out over the water. The ship lies at its end. */
export const PIER = { x: 0, from: -76, to: -101, half: 1.9, top: 0.95 };
/** Where the Brine Lark lies moored, and where whoever comes off her stands. */
export const MOORING = { x: 6.5, z: -100 };
export const LANDING: [number, number] = [0, -94];

/** How far from the middle the coast lies in a direction: a lopsided round with three headlands. */
const coast = (angle: number): number => 113 + 12 * Math.sin(2 * angle + 0.6) + 8 * Math.sin(3 * angle - 1.1) + 5 * Math.sin(5 * angle + 2);

/** How far inside the coast a spot lies, in metres: above nought on land, below in the sea. */
export function isleShore(x: number, z: number): number {
  const edge = coast(Math.atan2(x, z)) - Math.hypot(x, z);
  // The bay bites into the north coast.
  return Math.min(edge, Math.hypot(x - BAY.x, z - BAY.z) - BAY.r);
}

/**
 * The continent behind Pirate Cove: between which bearings (degrees from north over east) its coast runs along the
 * island's, how wide the channel between the two is, and over how many degrees the coast swings away at each end.
 */
export const MAINLAND = { from: 72, to: 218, channel: 52, fade: 26 };
const bearingOf = (x: number, z: number): number => ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360;
/** How far inside the mainland's coast a spot lies, in metres: above nought on the continent, below in the channel and the open sea. */
export function mainlandShore(x: number, z: number): number {
  const bearing = bearingOf(x, z);
  // Past its two ends the mainland's coast swings out to sea, away from the island, and is gone.
  const past = Math.max(MAINLAND.from - bearing, bearing - MAINLAND.to, 0) / MAINLAND.fade;
  return Math.hypot(x, z) - (coast(Math.atan2(x, z)) + MAINLAND.channel + 9 * Math.sin(bearing * 0.11 + 1.7) + 900 * past * past);
}
/** The height of the mainland's ground: sea bed off its coast, a beach, then jungle slopes that roll and rise into hills. */
export function mainlandHeight(x: number, z: number): number {
  const into = mainlandShore(x, z);
  if (into < 0) return SEA + Math.max(into * 0.2, -5) - 0.05;
  const rolling = 5 * Math.sin(x * 0.031 + 1.3) * Math.cos(z * 0.027 - 0.6) + 2.2 * Math.sin((x - z) * 0.07);
  return SEA + 0.3 + 0.9 * smooth(0, 9, into) + 38 * smooth(12, 230, into) + rolling * smooth(16, 90, into);
}

/**
 * The Neck: a bar of sand from the island's south-eastern shore over the channel to the mainland, dry at every
 * tide. A third of the way over it is shut by the Landward Gate: the way inland is not open yet, and nobody gets
 * round the gate, because the sea lets no swimmer that far out.
 */
export const NECK = { from: [106, 56] as [number, number], to: [177, 94] as [number, number], half: 5.5, gate: 29 };
const neckLong = Math.hypot(NECK.to[0] - NECK.from[0], NECK.to[1] - NECK.from[1]);
/** The way the Neck runs, as a step of one metre. */
export const NECK_WAY: [number, number] = [(NECK.to[0] - NECK.from[0]) / neckLong, (NECK.to[1] - NECK.from[1]) / neckLong];
/** How much of the Neck a spot is: one on its middle line, less towards its two edges, nought beside it. */
export function neckAt(x: number, z: number): number {
  const along = (x - NECK.from[0]) * NECK_WAY[0] + (z - NECK.from[1]) * NECK_WAY[1];
  if (along < -NECK.half || along > neckLong + NECK.half) return 0;
  const aside = Math.abs((x - NECK.from[0]) * NECK_WAY[1] - (z - NECK.from[1]) * NECK_WAY[0]);
  // It is not ruled: a little wider here, a little narrower there.
  return 1 - smooth(0.45, 1, aside / (NECK.half * (1 + 0.2 * Math.sin(along * 0.23 + 0.8))));
}

/** Whether a spot lies under the pier's deck. */
const onPier = (x: number, z: number): boolean => Math.abs(x - PIER.x) < PIER.half && z < PIER.from && z > PIER.to;

/**
 * The height of the island's ground: sea bed outside the coast, a beach, then land that rolls and rises inland,
 * the lagoon's bowl, the crag. Whoever is `afloat` is not lifted onto the pier.
 */
export function isleHeight(x: number, z: number, afloat = false): number {
  const edge = isleShore(x, z);
  const lagoon = Math.hypot(x - LAGOON.x, z - LAGOON.z);
  let land: number;
  if (edge < 0) land = SEA + Math.max(edge * 0.2, -5) - 0.05;
  else {
    const rolling = 2.4 + 2 * Math.sin(x * 0.045 + 1) * Math.cos(z * 0.05 - 0.4) + 1.1 * Math.sin((x + z) * 0.09);
    // Round the lagoon the land lies low, and the lagoon itself goes down under the sea's level.
    const low = 1 - smooth(18, 48, lagoon);
    land = SEA + 0.3 + 0.9 * smooth(0, 9, edge) + smooth(10, 60, edge) * rolling * (1 - 0.88 * low);
    land -= (1 - smooth(LAGOON.r * 0.35, LAGOON.r + 5, lagoon)) * 2.4;
    land += CRAG.high * (1 - smooth(3, CRAG.r, Math.hypot(x - CRAG.x, z - CRAG.z))) ** 1.4;
  }
  // The Neck lifts the channel's bed into a bar of sand that stands out of the water along its middle.
  const neck = neckAt(x, z);
  if (neck > 0) land = Math.max(land, SEA - 1.3 + 1.85 * neck);
  return !afloat && onPier(x, z) ? Math.max(land, PIER.top) : land;
}

/** The level of the water over a spot of the island's land, or none: the sea beyond the coast, and the lagoon. */
export const isleWater = (x: number, z: number): number => (isleShore(x, z) < 1.2 || Math.hypot(x - LAGOON.x, z - LAGOON.z) < LAGOON.r + 4 ? SEA : -Infinity);

/** Whether a spot lies behind the Landward Gate: on the Neck or in the water beside it, on the mainland's side of the palisade. */
function pastGate(x: number, z: number): boolean {
  const [dx, dz] = [x - NECK.from[0], z - NECK.from[1]];
  return dx * NECK_WAY[0] + dz * NECK_WAY[1] > NECK.gate - 0.4 && Math.abs(dx * NECK_WAY[1] - dz * NECK_WAY[0]) < 14;
}

/**
 * Whether a walker or a swimmer can be there at all: on the land, on the pier, and in the water near the coast.
 * Nobody gets behind the Landward Gate: its logs stand across the Neck and out into the water, as far as the sea
 * lets a swimmer come.
 */
export const isleWalkable = (x: number, z: number): boolean => (isleShore(x, z) > -26 || onPier(x, z)) && !pastGate(x, z);

/**
 * How much headway a swimmer makes out to sea: all of it close inshore, less and less further out, none some
 * twenty metres from the coast. The sea holds them in as a wall would, without one.
 */
export const isleCurrent = (x: number, z: number): number => smooth(-22, -9, isleShore(x, z));

/** The deck of the Brine Lark: a strip a walker can pace during the crossing, and its height over the water. */
export const DECK = { halfWide: 2.5, bow: -8.5, stern: 7.5, top: 1.35 };
export const onDeck = (x: number, z: number): boolean => Math.abs(x) < DECK.halfWide - Math.max(0, (DECK.bow + 3.5 - z) * 0.55) && z > DECK.bow && z < DECK.stern;
export const deckHeight = (x: number, z: number): number => (onDeck(x, z) ? DECK.top : -6);
