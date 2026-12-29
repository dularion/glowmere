/**
 * Pirate Cove's island as plain numbers: its coast, the bay with the pier, the lagoon behind the west strand with its
 * plank walk, Gallows Rock, the rise the jungle stands on, and from those where a walker can go and how high the
 * ground lies. `src/isle.ts` raises the land from this; the world asks it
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
/**
 * The Still Lagoon in the west: an arm of the sea behind the west strand, and no pond (Antonia, 2026-12-29: "a pond
 * makes little sense for a beach area"). Its basin lies where the pond lay; a channel runs from it out through
 * the strand to the open sea, and where the channel meets the sea the tide has laid a bar of sand across it,
 * ankle-deep, that a walker along the beach wades over. `x`, `z` and `r` are the basin's middle and its size.
 */
export const LAGOON = { x: -66, z: 22, r: 15 };
/**
 * The lagoon's channel: the spots it runs through from the basin out into the sea (north-west first, past the reeds
 * where the lurkers lie, then west through the strand between two of the places where bottles wash up), half its
 * width in the land and at its mouth, and how deep the water stands over its bar.
 */
export const INLET = { by: [[-88, 5], [-123, 3]] as [number, number][], half: 5.6, mouth: 4.1, bar: 0.34 };
/** Gallows Rock: a crag in the south-east that nobody climbs. */
export const CRAG = { x: 70, z: 62, r: 21, high: 27 };
/** The pier: a deck on posts from the head of the bay out over the water. The ship lies at its end. */
export const PIER = { x: 0, from: -76, to: -101, half: 1.9, top: 0.95 };
/**
 * A walk of planks on posts: from where to where its deck runs, half its width, how high the deck lies, and how
 * long the ramp of planks is that leads up to each end (none where it ends over the water).
 */
export interface Walk {
  from: [number, number];
  to: [number, number];
  half: number;
  top: number;
  ramps: [number, number];
}
/**
 * The walks of the island: the pier, and the plank walk over the lagoon on the way to the Drowned Stair. Whoever
 * is on one stands on its deck; whoever is in the water under it stays there.
 */
export const WALKS: Walk[] = [
  { from: [PIER.x, PIER.from], to: [PIER.x, PIER.to], half: PIER.half, top: PIER.top, ramps: [3.4, 0] },
  { from: [-47.5, 17.1], to: [-85.5, 31.3], half: 1.5, top: 0.72, ramps: [3, 3] },
];
/** Where the Brine Lark lies moored, and where whoever comes off her stands. */
export const MOORING = { x: 6.5, z: -100 };
export const LANDING: [number, number] = [0, -94];

/**
 * The trodden ways of the island, each from one spot to the next: from the pier's head through the town to the
 * grove, the shrine and the south shore, west past the lagoon to the Drowned Stair, east to the wreck, and out to
 * the bay's two horns.
 */
export const TRAILS: [number, number, number, number][] = [
  [0, -76, -2, -40], [-2, -40, 22, 8], [22, 8, 6, 74], [6, 74, 2, 112], [-2, -40, -40, -10], [-40, -10, -50, 18], [-50, 18, -98, 36],
  [22, 8, 86, 10], [6, 74, -40, 78], [-15, -60, -41, -84], [19, -55, 45, -86], [22, 8, 50, 44],
];
/** How far a spot lies from the nearest trodden way, in metres. */
export function trailAway(x: number, z: number): number {
  let least = Infinity;
  for (const [ax, az, bx, bz] of TRAILS) {
    const long = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
    const t = Math.min(Math.max(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / long, 0), 1);
    least = Math.min(least, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
  }
  return least;
}

/**
 * Spots of the island that have to stay clear: where a person stands or a quest's thing lies. Whoever places such
 * things names them here (src/story.ts does, for all of its own), and the island plants no tree and lays no
 * boulder on them (src/isle.ts). Measured from the island's middle, like everything in this file.
 */
export const KEPT_CLEAR: [number, number][] = [];
export const keepClear = (spots: [number, number][]): void => void KEPT_CLEAR.push(...spots);
/** Whether a spot lies within `room` metres of one that has to stay clear. */
export const keptClear = (x: number, z: number, room: number): boolean => KEPT_CLEAR.some(([kx, kz]) => Math.hypot(kx - x, kz - z) < room);

/** How far from the middle the coast lies in a direction: a lopsided round with three headlands. */
const coast = (angle: number): number => 113 + 12 * Math.sin(2 * angle + 0.6) + 8 * Math.sin(3 * angle - 1.1) + 5 * Math.sin(5 * angle + 2);

/** How far inside the open coast a spot lies, in metres, the bay counted as sea: above nought on land, below in the sea. */
export function seaShore(x: number, z: number): number {
  const edge = coast(Math.atan2(x, z)) - Math.hypot(x, z);
  // The bay bites into the north coast.
  return Math.min(edge, Math.hypot(x - BAY.x, z - BAY.z) - BAY.r);
}

/** The channel's middle line, from the basin's middle on, and how long each stretch of it is. */
const inletLine: [number, number][] = [[LAGOON.x, LAGOON.z], ...INLET.by];
const inletLong = inletLine.slice(1).map(([x, z], i) => Math.hypot(x - inletLine[i][0], z - inletLine[i][1]));
const inletWhole = inletLong.reduce((sum, one) => sum + one, 0);
/** How far outside the lagoon's water a spot lies, in metres: above nought on its banks, below in the basin and the channel. */
export function lagoonShore(x: number, z: number): number {
  const [dx, dz] = [x - LAGOON.x, z - LAGOON.z];
  // The basin is no circle: it bulges and draws in round its rim.
  const turn = Math.atan2(dx, dz);
  const basin = Math.hypot(dx, dz) - LAGOON.r * (1 + 0.17 * Math.sin(2 * turn + 0.4) + 0.1 * Math.sin(3 * turn + 1.9));
  // The channel: how far the spot lies from its middle line, and how far along that line the nearest point is.
  let [aside, along, before] = [Infinity, 0, 0];
  inletLong.forEach((long, i) => {
    const [ax, az] = inletLine[i];
    const [wx, wz] = [(inletLine[i + 1][0] - ax) / long, (inletLine[i + 1][1] - az) / long];
    const t = Math.min(Math.max((x - ax) * wx + (z - az) * wz, 0), long);
    const off = Math.hypot(x - ax - wx * t, z - az - wz * t);
    if (off < aside) [aside, along] = [off, before + t];
    before += long;
  });
  // It wanders on its way out, a little wider here and narrower there, and is narrowest where it meets the sea.
  const share = along / inletWhole;
  const channel = aside - (INLET.half + (INLET.mouth - INLET.half) * smooth(0.5, 0.95, share)) * (1 + 0.16 * Math.sin(along * 0.21 + 1.1));
  // Where the two meet, the bank is rounded and has no corner.
  const k = 5;
  const mix = Math.min(Math.max(0.5 + (channel - basin) / (2 * k), 0), 1);
  return channel + (basin - channel) * mix - k * mix * (1 - mix);
}

/** How far inside the land's edge a spot lies, in metres: above nought on land, below in the sea, the bay or the lagoon. */
export const isleShore = (x: number, z: number): number => Math.min(seaShore(x, z), lagoonShore(x, z));

/** Where a spot lies on a walk: how far along its deck from its first end, and how far to the side of its middle. */
function onWalk(walk: Walk, x: number, z: number): { along: number; aside: number; long: number } {
  const long = Math.hypot(walk.to[0] - walk.from[0], walk.to[1] - walk.from[1]);
  const [wx, wz] = [(walk.to[0] - walk.from[0]) / long, (walk.to[1] - walk.from[1]) / long];
  const [dx, dz] = [x - walk.from[0], z - walk.from[1]];
  return { along: dx * wx + dz * wz, aside: Math.abs(dx * wz - dz * wx), long };
}
/**
 * How high the planks lie at a spot, or nothing where there are none: the deck's own height over its length, and
 * on a ramp a height between the ground's and the deck's. `ground` is the land's height there.
 */
function planksAt(x: number, z: number, ground: number): number | null {
  for (const walk of WALKS) {
    const { along, aside, long } = onWalk(walk, x, z);
    if (aside >= walk.half || along <= -walk.ramps[0] || along >= long + walk.ramps[1]) continue;
    if (along >= 0 && along <= long) return walk.top;
    const up = along < 0 ? 1 + along / walk.ramps[0] : 1 - (along - long) / walk.ramps[1];
    return ground + (walk.top - ground) * up;
  }
  return null;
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

/** The rise the jungle stands on: how much higher than the strands the island's middle lies. */
export const RISE = 6.4;
/** The knoll the Light stands on, on the bay's east horn. */
export const KNOLL = { x: 47, z: -92, r: 12.5, high: 3.3 };

/**
 * The height of the island's ground: sea bed outside the coast and in the lagoon, a beach that comes up out of the
 * water without a step, then land that rolls and rises inland to the jungle's rise, the Light's knoll, the crag.
 * Whoever is `afloat` is not lifted onto the planks of a walk.
 */
export function isleHeight(x: number, z: number, afloat = false): number {
  const edge = isleShore(x, z);
  let land: number;
  if (edge < 0) {
    land = SEA + Math.max(edge * 0.2, -5) - 0.05;
    // The bar across the lagoon's channel, some steps inside the line of the coast: the tide runs over it ankle-deep.
    const coastward = seaShore(x, z);
    if (coastward > 0) land = Math.max(land, SEA - INLET.bar - 1.6 * smooth(9, 17, coastward) - 1.6 * (1 - smooth(1.5, 5, coastward)));
  } else {
    const rolling = 2.4 + 2 * Math.sin(x * 0.045 + 1) * Math.cos(z * 0.05 - 0.4) + 1.1 * Math.sin((x + z) * 0.09);
    // Round the lagoon the land lies low.
    const low = 1 - smooth(18, 48, Math.hypot(x - LAGOON.x, z - LAGOON.z));
    land = SEA + 0.06 + 1.14 * smooth(0, 10, edge) + smooth(10, 60, edge) * rolling * (1 - 0.88 * low) + RISE * smooth(34, 92, edge);
    land += KNOLL.high * (1 - smooth(3.5, KNOLL.r, Math.hypot(x - KNOLL.x, z - KNOLL.z))) ** 1.3;
    land += CRAG.high * (1 - smooth(3, CRAG.r, Math.hypot(x - CRAG.x, z - CRAG.z))) ** 1.4;
  }
  // The Neck lifts the channel's bed into a bar of sand that stands out of the water along its middle.
  const neck = neckAt(x, z);
  if (neck > 0) land = Math.max(land, SEA - 1.3 + 1.85 * neck);
  if (afloat) return land;
  return Math.max(land, planksAt(x, z, land) ?? -Infinity);
}

/** The level of the water over a spot of the island's land, or none: the sea beyond the coast, the bay and the lagoon. */
export const isleWater = (x: number, z: number): number => (isleShore(x, z) < 1.2 ? SEA : -Infinity);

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
export const isleWalkable = (x: number, z: number): boolean => (seaShore(x, z) > -26 || planksAt(x, z, 0) !== null) && !pastGate(x, z);

/**
 * How much headway a swimmer makes out to sea: all of it close inshore, less and less further out, none some
 * twenty metres from the coast. The sea holds them in as a wall would, without one.
 */
export const isleCurrent = (x: number, z: number): number => smooth(-22, -9, seaShore(x, z));

/** The deck of the Brine Lark: a strip a walker can pace during the crossing, and its height over the water. */
export const DECK = { halfWide: 2.5, bow: -8.5, stern: 7.5, top: 1.35 };
export const onDeck = (x: number, z: number): boolean => Math.abs(x) < DECK.halfWide - Math.max(0, (DECK.bow + 3.5 - z) * 0.55) && z > DECK.bow && z < DECK.stern;
export const deckHeight = (x: number, z: number): number => (onDeck(x, z) ? DECK.top : -6);
