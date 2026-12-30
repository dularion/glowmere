import { rim } from './rim.ts';
import type { Stead } from './fieldplan.ts';

/**
 * Stagwall, the city of the humans (Antonia, 2026-12-29: "eigene Stadt, groß wie amberford, mit burg und schloss
 * und rittern und so"): a walled town of field stone east of the Sheaflands, in Hearthmoor. Its shape is plain
 * numbers, as Amberford's is: the wall and its towers, the streets, the squares, the houses, the castle on its
 * mound in the north-east (the Burg, where the knights are garrisoned), the palace in the east (the Schloss, where
 * the crown sits), the chapel, and the tiltyard in the south. `src/castle.ts` builds the parts, `buildOpen` in
 * `src/lands.ts` raises the land. x runs east, z south, from the middle of the market.
 */

export const STAG_REACH = 160;
/** The land's west gate, in its rim of hills: beyond it lie the Sheaflands. */
export const STAG_GATE = { x: -146, z: 4, r: 9 };
/** The West Gate in the city wall: its passage runs east-west, so wide, between two towers. */
export const WEST_GATE = { x: -100, z: 3, wide: 5 };
/** The castle on its mound, and how high the mound stands. */
export const KEEP = { x: 50, z: -60, rise: 4.6 };
/** The palace, and the tiltyard where the knights ride at the ring. */
export const PALACE = { x: 86, z: 6 };
export const TILTYARD = { x: -12, z: 70 };

/** What stands in Stagwall beyond the houses a village has: a town house, the chapel, the castle and the palace. */
export const COURT_STYLES = ['townhouse', 'chapel', 'keep', 'palace'] as const;
export type Court = (typeof COURT_STYLES)[number];

/**
 * The city wall, from the tower north of the West Gate round by the north, the east and the south to the tower
 * south of it. No stretch is as long as its neighbour and none lies on a circle: the wall follows the ground it
 * was given, as walls do. A tower stands at every corner.
 */
export const STAG_WALL: [number, number][] = [
  [-100, -2.6], [-95, -37], [-73, -69], [-40, -93], [3, -104], [45, -99], [81, -75], [101, -41], [109, 1], [100, 41], [79, 73], [45, 95], [3, 104], [-39, 95], [-75, 70], [-95, 39], [-100, 8.6],
];

export const STAG_WAYS: [number, number, number, number][] = [
  // The King's Way: in from the Sheaflands, through the West Gate, to the market.
  [-146, 4, -100, 3], [-100, 3, -62, -2], [-62, -2, -26, 4], [-26, 4, 0, 0],
  // On to the palace's forecourt.
  [0, 0, 30, 5], [30, 5, 62, 7],
  // Castle Rise: up to the keep on its mound.
  [0, 0, 17, -24], [17, -24, 38, -44],
  // Lance Street: south to the tiltyard.
  [0, 0, -5, 28], [-5, 28, -11, 52],
  // Chapel Lane.
  [-26, 4, -38, -22], [-38, -22, -43, -44],
  // Smiths' Row.
  [30, 5, 41, 33], [41, 33, 36, 58],
  // Guild Row: south from the King's Way into the makers' quarter, where the trades are taught.
  [-70, -1, -69, 27], [-69, 27, -61, 52],
];

export const STAG_SQUARES = [{ x: 0, z: 0, r: 13 }, { x: 67, z: 7, r: 9 }];

type House = { x: number; z: number; r: number; h: number; label?: string; roof: string; style: Stead | Court; face?: number; room: number };
/** Slate as it weathers on a roof: grey with a little green in it, not blue. */
const SLATE = '#59605e';
const TILE = '#a2563c';
const GREY = '#5a5f6c';
const THATCH = '#b8964e';
const SHINGLE = '#6e5a44';
const RUSSET = '#8c4a36';
const OCHRE = '#b0703c';
/** How far from its middle a house keeps people who would otherwise stand in it. */
const stands = (style: Stead | Court, r: number): number => (style === 'keep' ? r * 1.1 : style === 'palace' ? r * 1.25 : style === 'chapel' ? r * 1.2 : style === 'townhouse' ? r * 1.15 : r * 1.3) + 1.2;
const house = (x: number, z: number, r: number, h: number, style: Stead | Court, roof: string, face: number, label?: string): House => ({ x, z, r, h, style, roof, face, label, room: stands(style, r) });
/** The way a front looks: 0 is south, a quarter turn east. */
const [SOUTH, EAST, NORTH, WEST] = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

export const STAG_PLACES: House[] = [
  // The crown and the garrison.
  house(KEEP.x, KEEP.z, 9, 15, 'keep', GREY, SOUTH - 0.64, 'Stagwall Keep'),
  house(PALACE.x, PALACE.z, 15, 9, 'palace', SLATE, WEST, 'The Hart Palace'),
  house(-47, -57, 8, 6.4, 'chapel', SLATE, SOUTH + 0.1, 'Chapel of the First Sheaf'),
  // Round the market.
  house(-17, -17, 5.2, 3.2, 'townhouse', TILE, SOUTH + 0.75, 'The Stag and Lantern'),
  house(22, -12, 4.6, 3, 'townhouse', SLATE, SOUTH - 0.9, "Harnessmaker's"),
  house(-19, 17, 4.8, 3.1, 'townhouse', TILE, NORTH - 0.75, "Quartermaster's Stores"),
  // Towards the palace: the houses of the court.
  house(48, 19, 5.6, 4, 'hall', SLATE, NORTH, 'Hall of Heralds'),
  // Lance Street and the knights' quarter.
  house(8, 58, 6.4, 4.2, 'barn', THATCH, WEST, 'Royal Stables'),
  // Smiths' Row.
  house(55, 36, 5, 3.2, 'cottage', GREY, WEST - 0.2, 'Castle Forge'),
  // Guild Row, the makers' quarter in the south-west: a workshop for each craft, its workplace before the door.
  house(-79, 31, 4.4, 3, 'cottage', THATCH, EAST, 'Tannery'),
  house(-57, 30, 4.6, 3.1, 'townhouse', TILE, WEST, "Weavers' Hall"),
  house(-76, 49, 4.4, 3, 'townhouse', GREY, EAST, "Miners' Lodge"),
  house(-50, 47, 4.4, 3, 'townhouse', SLATE, WEST, "Tinker's Workshop"),
  house(-56, 66, 4.6, 3, 'cottage', THATCH, NORTH, "Apothecary's Shop"),
  // A farm and a watch tower outside the wall, on the road in.
  house(-128, -20, 4.4, 3, 'cottage', THATCH, SOUTH),
  house(-116, 26, 2.6, 9.5, 'tower', GREY, NORTH),
  // The rows along the streets (Antonia, 2026-12-29: "can we make stagwall look more versatile?"): town houses
  // shoulder to shoulder, three or so and then a gap to walk through, each a little different in size and roof.
  // The roofs go by quarter: tile and russet about the market and the King's Way, slate towards the palace,
  // thatch and shingle on Guild Row and by the chapel. Proposed by a script that keeps clear of everything that
  // stood there; move or drop any of them by hand, and run the check.
  house(-82, 7, 3.5, 3.2, 'townhouse', TILE, -3.01),
  house(-82.8, -5.9, 3.8, 3.3, 'townhouse', RUSSET, 0.13),
  house(-72.4, -7.1, 3.6, 3.2, 'townhouse', OCHRE, 0.13),
  house(-67.1, -8.1, 4, 3.1, 'townhouse', TILE, 0.13),
  house(-53.6, -7.2, 3.7, 3.1, 'townhouse', GREY, -0.17),
  house(-48.6, -6.2, 3.5, 2.9, 'townhouse', RUSSET, -0.17),
  house(-43.4, -5.6, 3.8, 3.3, 'townhouse', TILE, -0.17),
  house(28.5, -1.7, 3.6, 3.3, 'townhouse', RUSSET, -0.17),
  house(43.6, -0.9, 4, 3.2, 'townhouse', SLATE, -0.06),
  house(49.1, -0.3, 3.7, 3.2, 'townhouse', GREY, -0.06),
  house(10.6, -25.9, 3.5, 3.1, 'townhouse', GREY, 0.95),
  house(26.9, -24.4, 3.8, 3.1, 'townhouse', RUSSET, -2.38),
  house(30.6, -28.1, 3.6, 3.2, 'townhouse', SLATE, -2.38),
  house(34.8, -31.6, 4, 3.2, 'townhouse', GREY, -2.38),
  house(-13.1, 33.6, 3.7, 3.1, 'townhouse', OCHRE, 1.33),
  house(-14.2, 38.6, 3.5, 3.2, 'townhouse', TILE, 1.33),
  house(-0.4, 36.8, 3.8, 3.2, 'townhouse', GREY, -1.82),
  house(-1.9, 41.9, 3.6, 3.3, 'townhouse', RUSSET, -1.82),
  house(-33.1, -30.9, 4, 3.3, 'townhouse', SHINGLE, -1.35),
  house(-34.6, -36.2, 3.7, 3.2, 'townhouse', TILE, -1.35),
  house(-45.8, -27.7, 3.5, 2.8, 'townhouse', GREY, 1.79),
  house(-48.4, -38, 3.8, 3.0, 'townhouse', THATCH, 1.79),
  house(28.6, 18.9, 3.6, 3.1, 'townhouse', SLATE, 1.95),
  house(30.2, 24.1, 4, 3.3, 'townhouse', RUSSET, 1.95),
  house(34.4, 34, 3.7, 3.1, 'townhouse', SLATE, 1.95),
  house(32.4, 43.8, 3.5, 2.9, 'townhouse', RUSSET, 1.37),
  house(31.1, 48.8, 3.8, 3.1, 'townhouse', OCHRE, 1.37),
  house(-75.8, 16.8, 3.6, 3.3, 'townhouse', TILE, 1.61),
  house(-62.8, 12, 4, 3.0, 'townhouse', GREY, -1.54),
  house(-62.8, 17.5, 3.7, 3.3, 'townhouse', RUSSET, -1.54),
];

/** Small things: the market, the forge, the tiltyard, the stables. `late` is not used here: the land is new. */
export const STAG_PROPS: { kind: string; x: number; z: number; turn?: number; sells?: string; late?: boolean }[] = [
  // The churchyard west of the chapel: where the beaten rise as spirits (src/graveyard.ts).
  { kind: 'graveyard', x: -70, z: -52, turn: 1.28, late: true },
  { kind: 'statue', x: 0, z: 0 },
  { kind: 'stall', x: -7.5, z: -6.5, turn: 0.86, sells: 'bread' }, { kind: 'stall', x: 7.2, z: -7, turn: -0.8, sells: 'fruit' },
  { kind: 'stall', x: 8.2, z: 6.4, turn: -2.3, sells: 'cloth' }, { kind: 'stall', x: -7.8, z: 7, turn: 2.3, sells: 'greens' },
  { kind: 'stonewell', x: -3, z: 10.6 }, { kind: 'cart', x: 10.5, z: -1.5, turn: 1.3 }, { kind: 'crates', x: -11, z: 1.2 },
  // The forge under its lean-to, and what the smith keeps by it.
  { kind: 'forge', x: 47.6, z: 43.4, turn: -1.4 }, { kind: 'woodpile', x: 61.5, z: 43.5, turn: 0.4 }, { kind: 'trough', x: 47.5, z: 31, turn: 0.2 },
  // The stables' yard.
  { kind: 'haystack', x: 15.5, z: 66 }, { kind: 'trough', x: -1.8, z: 63.6, turn: 1.5 }, { kind: 'cart', x: 17, z: 50, turn: 0.3 },
  // The tiltyard: the lists down its middle, two quintains to ride at, a pavilion at either end, and the rack of lances.
  { kind: 'lists', x: TILTYARD.x, z: TILTYARD.z, turn: 0.12 },
  { kind: 'quintain', x: TILTYARD.x - 9, z: TILTYARD.z - 7.5, turn: 0.5 }, { kind: 'quintain', x: TILTYARD.x + 10, z: TILTYARD.z + 7, turn: -2.4 },
  { kind: 'tent', x: TILTYARD.x - 21, z: TILTYARD.z + 4, turn: 1.5 }, { kind: 'tent', x: TILTYARD.x + 18, z: TILTYARD.z + 11, turn: -1.9 },
  { kind: 'lances', x: TILTYARD.x - 3, z: TILTYARD.z - 12.5, turn: 0.1 }, { kind: 'scarecrow', x: -7.6, z: 58.1, turn: 0.4 },
  // Banners: at the gate, on the market, before the palace and at the foot of Castle Rise.
  { kind: 'banner', x: -92, z: -4.6, turn: EAST }, { kind: 'banner', x: -92, z: 10.6, turn: EAST },
  { kind: 'banner', x: -12.6, z: -7, turn: 0.9 }, { kind: 'banner', x: 12.8, z: 6.6, turn: -2.2 },
  { kind: 'banner', x: 60, z: -2.6, turn: WEST }, { kind: 'banner', x: 60, z: 16.6, turn: WEST },
  { kind: 'banner', x: 33.5, z: -47.5, turn: 2.5 }, { kind: 'banner', x: 42.5, z: -41, turn: 2.5 },
  // Braziers where the watch stands at night.
  { kind: 'firebowl', x: -96, z: -1.2 }, { kind: 'firebowl', x: -96, z: 7.2 }, { kind: 'firebowl', x: 70.5, z: 0.6 }, { kind: 'firebowl', x: 70.5, z: 13.4 },
  // The workplaces of the trades (src/workshop.ts), each beside whoever teaches it and turned to face them:
  // tanning rack, loom, gemcutter's bench, tinker's bench and alchemist's bench on Guild Row, the inn's cook fire,
  // the heralds' writing desk and the table of finds by their hall, the rune stone and the infirmary's cot at the chapel.
  { kind: 'rack', x: -72.6, z: 34, turn: 0.79 }, { kind: 'loom', x: -63.2, z: 27.6, turn: -0.79 }, { kind: 'gembench', x: -70, z: 46.5, turn: 0.97 },
  { kind: 'tinkerbench', x: -56.4, z: 44.6, turn: -0.98 }, { kind: 'still', x: -58.5, z: 58.5, turn: -0.94 }, { kind: 'fire', x: -24.5, z: -21 },
  { kind: 'lectern', x: 43, z: 11.2, turn: 2.16 }, { kind: 'finds', x: 55.5, z: 12.5, turn: -2.2 }, { kind: 'runestone', x: -34, z: -47, turn: -0.86 }, { kind: 'cot', x: -57.5, z: -47.5, turn: 0.79 },
  // Street trees in stone kerbs along the King's Way and the streets off the market.
  { kind: 'planter', x: -44, z: 5.5, turn: 0.0 }, { kind: 'planter', x: -17.4, z: 7.1, turn: 1.7 }, { kind: 'planter', x: 18, z: 7.5, turn: 3.4 }, { kind: 'planter', x: 37.7, z: 9.9, turn: 5.1 },
  { kind: 'planter', x: 7.4, z: -18, turn: 0.5 }, { kind: 'planter', x: 19.8, z: -32.7, turn: 2.2 }, { kind: 'planter', x: -7.7, z: 17.9, turn: 3.9 }, { kind: 'planter', x: -33.3, z: -1.4, turn: 5.6 },
  { kind: 'planter', x: -30, z: -15.1, turn: 1.0 }, { kind: 'planter', x: -74.1, z: 7.2, turn: 2.7 },
  // The plain gate in the rim of hills, as the Sheaflands have on their side.
  { kind: 'gate', x: -149, z: 4, turn: Math.PI / 2 },
];

/** Where no tree stands: the market, the forecourt, the castle's mound, the palace, the tiltyard, the road in. */
export const STAG_CLEARINGS = [
  { x: 0, z: 0, r: 20 }, { x: 67, z: 7, r: 14 }, { x: KEEP.x, z: KEEP.z, r: 30 }, { x: PALACE.x, z: PALACE.z, r: 26 }, { x: TILTYARD.x, z: TILTYARD.z, r: 27 },
  { x: -47, z: -57, r: 15 }, { x: STAG_GATE.x, z: STAG_GATE.z, r: 16 }, { x: -108, z: 3, r: 12 }, { x: 8, z: 58, r: 13 },
  // Guild Row and its yards.
  { x: -67, z: 32, r: 11 }, { x: -63, z: 50, r: 12 },
];

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};
/** How far a spot lies from a straight stretch. */
const fromStretch = (x: number, z: number, [ax, az, bx, bz]: [number, number, number, number]): number => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0), 1);
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
/** How far outside the city wall a spot lies; below nought it is inside. */
export function beyondWall(x: number, z: number): number {
  let near = Infinity;
  let inside = false;
  const ring = [...STAG_WALL, STAG_WALL[0]];
  for (let i = 0; i + 1 < ring.length; i++) {
    const [[ax, az], [bx, bz]] = [ring[i], ring[i + 1]];
    near = Math.min(near, fromStretch(x, z, [ax, az, bx, bz]));
    if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) inside = !inside;
  }
  return inside ? -near : near;
}

/**
 * The ground of Stagwall, in the land's own coordinates. Inside the wall it lies level, as a town's ground is
 * made to; the castle stands on a mound with a flat top; outside the wall the pasture rolls, except along the
 * road in; and at the land's edge stand the rim's hills, open at the west gate.
 */
export function stagwallHeight(x: number, z: number): number {
  const mound = KEEP.rise * smooth(31, 14, Math.hypot(x - KEEP.x, z - KEEP.z));
  const wave = Math.sin(x * 0.041 + 0.6) * Math.cos(z * 0.037 - 1.2) * 1.5 + Math.sin((x - z) * 0.027 + 2) * 0.9 + Math.sin(x * 0.12 + z * 0.1) * 0.25;
  let room = Math.min(beyondWall(x, z) - 6, fromStretch(x, z, STAG_WAYS[0]) - 5);
  for (const place of STAG_PLACES) room = Math.min(room, Math.hypot(x - place.x, z - place.z) - place.r - 4);
  return mound + wave * smooth(0, 15, room) + rim(x, z, STAG_REACH, [STAG_GATE]);
}
