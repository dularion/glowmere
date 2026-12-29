/**
 * Brinehook's island as plain numbers: its coast, the bay with the pier, the lagoon, Gallows Rock, and from those
 * where a walker can go and how high the ground lies. `src/isle.ts` raises the land from this; the world asks it
 * for heights and water. Everything is measured from the island's middle; north is -z, as everywhere.
 *
 * And the deck of the Brine Lark, the one piece of ground in the land called the Crossing.
 */

const smooth = (from: number, to: number, x: number): number => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/** The sea's level round the island and under the ship. */
export const SEA = -0.25;
/** How far the land called Brinehook reaches: beyond its coast lies open water up to here. */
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
  return !afloat && onPier(x, z) ? Math.max(land, PIER.top) : land;
}

/** The level of the water over a spot of the island's land, or none: the sea beyond the coast, and the lagoon. */
export const isleWater = (x: number, z: number): number => (isleShore(x, z) < 1.2 || Math.hypot(x - LAGOON.x, z - LAGOON.z) < LAGOON.r + 4 ? SEA : -Infinity);

/** Whether a walker or a swimmer can be there at all: on the land, on the pier, and in the water near the coast. */
export const isleWalkable = (x: number, z: number): boolean => isleShore(x, z) > -26 || onPier(x, z);

/**
 * How much headway a swimmer makes out to sea: all of it close inshore, less and less further out, none some
 * twenty metres from the coast. The sea holds them in as a wall would, without one.
 */
export const isleCurrent = (x: number, z: number): number => smooth(-22, -9, isleShore(x, z));

/** The deck of the Brine Lark: a strip a walker can pace during the crossing, and its height over the water. */
export const DECK = { halfWide: 2.5, bow: -8.5, stern: 7.5, top: 1.35 };
export const onDeck = (x: number, z: number): boolean => Math.abs(x) < DECK.halfWide - Math.max(0, (DECK.bow + 3.5 - z) * 0.55) && z > DECK.bow && z < DECK.stern;
export const deckHeight = (x: number, z: number): number => (onDeck(x, z) ? DECK.top : -6);
