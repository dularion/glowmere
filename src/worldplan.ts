import type { ZoneId } from '../shared/protocol.ts';

/**
 * The whole world as plain numbers (Antonia, 2026-12-29: two large continents, a starting land for every people,
 * the elves' on the island in the north-west, a ship from there to Pirate Cove, which is "just a tiny corner of a
 * continent with 27 more areas", and every area with the levels it is meant for). Its geography and its names
 * are Glowmere's own: nothing here is taken from another game's map. Only an area that names `lands` exists in
 * the game so far; all the others say what is planned, and are data to be changed.
 *
 * Who plays where (Antonia, 2026-12-29: "most things on mainland should be collective - so after a class
 * questline all ... (good ppl) folk should meet there. We need dwarves and gnomes too"): the good peoples are
 * elves, humans, dwarves and gnomes. Each sets out in a land of its own and stays among its kind until its
 * calling's quest line ends, about level 18. Those lands lie in the areas that name `peoples`. The Lantern Isle
 * is the elves' alone (Antonia, 2026-12-29: "shaefland shouldnt be in lantern isle - that is for elves only"):
 * the glade, the Willow Road and Amberford. The humans' homeland is Hearthmoor on Tideworld: the Sheaflands and
 * their own city, Stagwall ("eigene Stadt, groß wie amberford, mit burg und schloss und rittern und so").
 * Emberreach is the other side's, the undead's and the evil peoples' (the same day: "emberreah is supposed to
 * be for the undead and evil side"), so no good people sets out there. The dwarves and the gnomes have their
 * homelands side by side in Tideworld's south-western mountains (she showed a map of dwarven and gnomish lands
 * together in the mountains of a continent: "maybe like this"; only the idea is taken): the Greystair Highlands
 * with the city Hammerdeep for the dwarves, the Hollow Hills with the city Brasswick for the gnomes. Neither is
 * built, and neither people can be played. Every other area belongs to no one people: it is for all of a side
 * together, from level 18 up. With three homelands on Tideworld, what touches one is levelled for whoever steps
 * out of it (19 to 30), and the levels rise from there towards the south-east and the southern tip.
 *
 * The sheet is a square of 1000 by 1000, x to the east and y to the south. A landmass is a ring of points its
 * coast runs through. Its areas are listed row by row from the north, each row from west to east, and find their
 * places by themselves, so that they share the land out evenly; an area that names `at` stands exactly there.
 */

export const WORLD = 'The World of Glowmere';
export const SEA = { name: 'The Dusk Sea', at: [516, 372] as [number, number] };
/**
 * From how many levels above a creature the player learns nothing from it any more. The fight shares the rule
 * (src/combat.ts): a creature teaches less by one part in this many for every level the player is above it.
 */
export const OUTGROWN = 5;
/**
 * How a place's levels stand to the player's own, as the maps show it by colour (Antonia, 2026-12-29). Grey: so
 * far below that no kill there teaches anything. Green: right for the player. Yellow: a little above, much to
 * learn and a real risk of dying. Red: do not go there. Skull: one blow and the player is down.
 */
export type Odds = 'grey' | 'green' | 'yellow' | 'red' | 'skull';
export function oddsOf([low, high]: [number, number], mine: number): Odds {
  if (mine - high >= OUTGROWN) return 'grey';
  const ahead = low - mine;
  return ahead >= 10 ? 'skull' : ahead >= 5 ? 'red' : ahead >= 2 ? 'yellow' : 'green';
}
/** A skull, as the path of a drawing 24 units wide and high (filled even-odd, so the eyes stay open). */
export const SKULL = 'M12 2C7 2 3.5 5.6 3.5 10.2c0 2.6 1.2 4.7 3 6v2.3c0 .8.7 1.5 1.5 1.5h1v-2h1.5v2h3v-2H15v2h1c.8 0 1.5-.7 1.5-1.5v-2.3c1.8-1.3 3-3.4 3-6C20.5 5.6 17 2 12 2zM8.5 13.5a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4zm7 0a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4zM12 13l1.2 2.4h-2.4z';

/** How many metres of a land of the game one unit of the sheet stands for: the one scale every map of the world is drawn to. */
export const METRES = 10.5;

export type People = 'elves' | 'humans' | 'dwarves' | 'gnomes';
/** The good peoples, and which of them a player can be so far (the creator's `folk`, shared/protocol.ts). */
export const PEOPLES: Record<People, { name: string; open: boolean }> = {
  elves: { name: 'the elves', open: true },
  humans: { name: 'the humans', open: true },
  dwarves: { name: 'the dwarves', open: false },
  gnomes: { name: 'the gnomes', open: false },
};
export type Ground = 'wood' | 'willow' | 'jungle' | 'fen' | 'grass' | 'rock' | 'sand' | 'peaks' | 'snow' | 'ash' | 'fields';

export interface Plan {
  name: string;
  /** The levels the area is meant for, from and to. */
  levels: [number, number];
  ground: Ground;
  /** The peoples whose characters set out from here, each in a land of its own. An area without any is for all peoples together. */
  peoples?: People[];
  /** Its city: a city keeps its name in every language. */
  city?: string;
  /** The lands of the game that lie in it, the one whose map a click opens first. Without any, the area is only planned. */
  lands?: ZoneId[];
  at?: [number, number];
  /** Above one, the area takes less of the land than its neighbours: a corner, a cape. */
  slight?: number;
  /**
   * Where the middle of the first of its lands lies on the sheet. The others are set out from there, each against
   * the gate that leads to it, so a land that is added later moves none of the others.
   */
  heart?: [number, number];
  /** What the rest of the area is, where none of its lands lies: mountains, jungle. Without it, the area's own ground. */
  wild?: Ground;
}

export interface Mass {
  id: string;
  name: string;
  /** A continent: its areas are too many to be named on the world's sheet, so it has a sheet of its own. */
  great?: boolean;
  /** The continent an island belongs to: it is shown on that continent's sheet as part of it. */
  of?: string;
  /** How many areas lie side by side in one of its rows. */
  across: number;
  coast: [number, number][];
  areas: Plan[];
}

export const MASSES: Mass[] = [
  {
    id: 'lantern',
    name: 'The Lantern Isle',
    of: 'tideworld',
    across: 1,
    coast: [[98, 93], [124, 97], [142, 116], [155, 138], [153, 163], [138, 180], [126, 198], [102, 208], [75, 201], [53, 188], [43, 164], [41, 138], [55, 116], [73, 98]],
    areas: [{ name: 'The Lantern Isle', levels: [1, 18], ground: 'wood', wild: 'peaks', peoples: ['elves'], city: 'Amberford', lands: ['glade', 'road', 'town', 'cave', 'cellars', 'barrow', 'inn'], at: [94, 150], heart: [126, 124] }],
  },
  {
    id: 'tideworld',
    name: 'Tideworld',
    great: true,
    across: 4,
    coast: [
      [196, 262], [186, 248], [190, 234], [194, 214], [200, 198], [216, 192], [236, 194], [252, 204], [260, 220], [256, 236], [242, 246], [262, 258],
      [300, 242], [342, 231], [384, 239], [424, 258], [452, 286],
      [466, 322], [450, 358], [420, 375], [408, 408], [430, 436], [462, 461], [474, 500], [462, 540], [436, 568], [426, 603], [404, 640], [372, 676], [338, 710],
      [304, 745], [276, 751], [256, 727], [248, 695],
      [222, 664], [188, 631], [156, 593], [132, 550], [122, 503], [134, 459], [160, 430], [148, 395], [126, 361], [130, 322], [152, 291], [176, 272],
    ],
    areas: [
      { name: 'The Hook Coast', levels: [18, 25], ground: 'sand', city: 'Pirate Cove', wild: 'jungle', lands: ['isle', 'tangle', 'grotto', 'hold', 'wilds', 'heron'], at: [222, 220], slight: 1.3, heart: [212, 212] },
      // South of the Hook Coast, where the old road leaves the Tangle: the first land under the Dimming
      // (src/gloomplan.ts). By its gate from the Tangle the land's middle would lie at 237, 258; it is set a few
      // steps south-west of that, so that all of it lies on this area's ground (_automatic_testing/gloom/world.ts).
      { name: 'Vinegloom', levels: [26, 30], ground: 'jungle', lands: ['gloom', 'sunken'], heart: [232, 262] },
      { name: 'Monkeyvale', levels: [23, 27], ground: 'jungle' },
      { name: 'Pearl Strand', levels: [22, 26], ground: 'sand' },
      { name: 'Thunderpalm Cape', levels: [24, 28], ground: 'jungle' },
      { name: 'Redmesa', levels: [34, 38], ground: 'rock' },
      { name: 'Parrotwood', levels: [20, 24], ground: 'jungle' },
      { name: 'Orchid Falls', levels: [27, 31], ground: 'jungle' },
      { name: 'Saltfen', levels: [19, 23], ground: 'fen' },
      { name: 'Bonewhite Dunes', levels: [22, 26], ground: 'sand' },
      { name: 'The Goldgrass', levels: [30, 34], ground: 'grass' },
      { name: 'Tawny Plains', levels: [20, 24], ground: 'grass' },
      // The humans' homeland: the Sheaflands, and east of them their city behind its wall.
      { name: 'Hearthmoor', levels: [1, 18], ground: 'fields', peoples: ['humans'], city: 'Stagwall', lands: ['fields', 'drove', 'spire', 'stagwall', 'granary', 'staginn'], heart: [362, 385] },
      { name: 'Drywind Flats', levels: [19, 23], ground: 'rock' },
      { name: 'Stonecircle Downs', levels: [21, 25], ground: 'grass' },
      { name: 'Millrace Meadows', levels: [22, 26], ground: 'fields' },
      { name: 'Reedwater', levels: [24, 28], ground: 'fen' },
      // The gnomes' homeland, and south-west of it the dwarves': side by side in the mountains of the west.
      { name: 'The Hollow Hills', levels: [1, 18], ground: 'rock', peoples: ['gnomes'], city: 'Brasswick' },
      { name: 'Owlwood', levels: [24, 28], ground: 'wood' },
      { name: 'Heron Lakes', levels: [36, 40], ground: 'fen' },
      { name: 'Lilymere', levels: [44, 48], ground: 'willow', city: 'Mossbridge' },
      // The Whitestair, the valley both peoples set out in, lies on the highlands' side of the border with the Hollow Hills.
      { name: 'Greystair Highlands', levels: [1, 18], ground: 'peaks', peoples: ['dwarves'], city: 'Hammerdeep', lands: ['frost', 'mine'], heart: [190, 572] },
      { name: 'Mistmarsh', levels: [26, 30], ground: 'fen' },
      { name: 'Windharp Moor', levels: [40, 44], ground: 'grass' },
      { name: 'Frostfern Vale', levels: [48, 52], ground: 'wood' },
      { name: 'The Splinter Coast', levels: [30, 34], ground: 'rock' },
      { name: 'Stormhorn', levels: [56, 60], ground: 'peaks' },
      { name: 'Elkwater', levels: [52, 56], ground: 'wood' },
    ],
  },
  {
    id: 'emberreach',
    name: 'Emberreach',
    great: true,
    across: 4,
    coast: [
      [612, 140], [648, 110], [700, 97], [756, 103], [808, 94], [862, 103], [908, 129], [934, 172], [940, 220], [922, 265], [932, 310], [944, 359],
      [930, 409], [906, 452], [914, 500], [896, 548], [864, 590], [828, 630], [792, 671], [752, 706], [718, 721],
      [694, 702], [690, 665], [706, 628], [696, 590], [664, 561], [632, 532], [620, 495], [640, 465], [678, 446], [704, 417], [700, 382], [672, 359], [634, 348],
      [600, 330], [574, 297], [562, 257], [566, 215], [582, 177],
    ],
    areas: [
      { name: 'Frostkettle', levels: [18, 22], ground: 'snow' },
      { name: 'Ironroot Pass', levels: [21, 25], ground: 'peaks' },
      { name: 'Coldtarn', levels: [24, 28], ground: 'peaks' },
      { name: 'Glasswind Peaks', levels: [56, 60], ground: 'snow' },
      { name: 'Harrowfield', levels: [19, 23], ground: 'fields' },
      { name: 'Barleydown', levels: [20, 24], ground: 'fields' },
      { name: 'Pinebarrow', levels: [22, 26], ground: 'wood' },
      { name: 'Snowgoose Shore', levels: [18, 22], ground: 'snow' },
      { name: 'The Applewolds', levels: [22, 26], ground: 'fields' },
      { name: 'The Greywold', levels: [20, 24], ground: 'wood' },
      { name: 'Ravenmere', levels: [24, 28], ground: 'willow' },
      { name: 'Whalebone Strand', levels: [26, 30], ground: 'sand' },
      { name: 'The Sunken Coast', levels: [30, 34], ground: 'fen' },
      { name: 'Greatoak Weald', levels: [28, 32], ground: 'wood' },
      { name: 'Hundred Hollows', levels: [34, 38], ground: 'rock' },
      { name: 'Gullcliff', levels: [32, 36], ground: 'rock' },
      { name: 'Eelgate Marsh', levels: [36, 40], ground: 'fen' },
      { name: 'Thornmarch', levels: [38, 42], ground: 'grass' },
      { name: 'Saltwind Steppe', levels: [40, 44], ground: 'grass' },
      { name: 'Kingfisher Fens', levels: [42, 46], ground: 'fen' },
      { name: 'Ashen Marches', levels: [44, 48], ground: 'ash' },
      { name: 'Cinderfields', levels: [46, 50], ground: 'ash' },
      { name: 'Smokewater', levels: [48, 52], ground: 'fen' },
      { name: 'Obsidian Reach', levels: [52, 56], ground: 'rock' },
      { name: 'Emberhorn', levels: [58, 60], ground: 'ash' },
      { name: 'Cinder Crown', levels: [54, 58], ground: 'ash' },
    ],
  },
  {
    id: 'gulls',
    name: 'The Gull Stones',
    across: 1,
    coast: [[490, 146], [504, 128], [528, 130], [540, 150], [530, 170], [506, 174]],
    areas: [{ name: 'The Gull Stones', levels: [24, 28], ground: 'rock', at: [514, 151] }],
  },
  {
    id: 'mistholm',
    name: 'Mistholm',
    across: 1,
    coast: [[498, 598], [514, 570], [542, 564], [570, 582], [576, 614], [560, 642], [530, 652], [504, 634]],
    areas: [{ name: 'Mistholm', levels: [44, 50], ground: 'wood', at: [537, 608] }],
  },
  // Rocks in the sea that belong to nobody.
  { id: 'rock-a', name: '', across: 1, coast: [[462, 190], [472, 184], [480, 194], [470, 204]], areas: [] },
  { id: 'rock-b', name: '', across: 1, coast: [[544, 182], [554, 180], [557, 190], [547, 194]], areas: [] },
  { id: 'rock-c', name: '', across: 1, coast: [[70, 512], [86, 506], [94, 522], [80, 534], [68, 526]], areas: [] },
  { id: 'rock-d', name: '', across: 1, coast: [[940, 640], [954, 636], [960, 652], [946, 660]], areas: [] },
];

export interface Area extends Plan {
  id: number;
  mass: Mass;
  at: [number, number];
  /** How much of the sheet it covers, in cells of the grid. */
  cells: number;
  /** Its place as the land was shared out by, and its turn among its landmass's areas: both decide where its borders run. */
  site: [number, number];
  turn: number;
}

/** The sheet is worked out on a grid of this many cells a side, each `CELL` wide. */
export const GRID = 250;
export const CELL = 1000 / GRID;

/** Coves and points: the same at the same spot, every time. */
const drift = (x: number, y: number, salt: number): number => Math.sin(x * 0.21 + y * 0.13 + salt) * 0.6 + Math.sin(x * 0.071 - y * 0.093 + salt * 2.3) * 0.4;

/** The coast as it is drawn: a curve through the ring's points that wanders a little. */
function shoreOf(mass: Mass): [number, number][] {
  const ring = mass.coast;
  const n = ring.length;
  const [west, east] = [Math.min(...ring.map((p) => p[0])), Math.max(...ring.map((p) => p[0]))];
  const sway = Math.min(3.2, (east - west) / 14);
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [ring[(i + n - 1) % n]!, ring[i]!, ring[(i + 1) % n]!, ring[(i + 2) % n]!];
    for (let s = 0; s < 14; s++) {
      const t = s / 14;
      const at = (k: 0 | 1): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      const [x, y] = [at(0), at(1)];
      out.push([x + drift(x, y, 1.3) * sway, y + drift(y, x, 2.9) * sway]);
    }
  }
  return out;
}

function within(shore: [number, number][], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = shore.length - 1; i < shore.length; j = i++) {
    const [a, b] = [shore[i]!, shore[j]!];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

/** How far the border between two areas wanders from the line halfway between them. */
const WANDER = 7;

export interface World {
  areas: Area[];
  /** For every cell of the grid the area it belongs to, or -1 for the sea and for rocks that belong to nobody. */
  owner: Int16Array;
  shores: Map<Mass, [number, number][]>;
}

let made: World | undefined;
/** The world worked out: every coast, every area's place and what ground belongs to it. Made on first use and kept. */
export function world(): World {
  if (made) return made;
  const areas: Area[] = [];
  const owner = new Int16Array(GRID * GRID).fill(-1);
  const shores = new Map<Mass, [number, number][]>();
  for (const mass of MASSES) {
    const shore = shoreOf(mass);
    shores.set(mass, shore);
    if (!mass.areas.length) continue;
    const xs = shore.map((p) => p[0]);
    const ys = shore.map((p) => p[1]);
    const cells: number[] = [];
    for (let j = Math.floor(Math.min(...ys) / CELL); j <= Math.min(Math.ceil(Math.max(...ys) / CELL), GRID - 1); j++) {
      for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.min(Math.ceil(Math.max(...xs) / CELL), GRID - 1); i++) {
        if (within(shore, (i + 0.5) * CELL, (j + 0.5) * CELL)) cells.push(j * GRID + i);
      }
    }
    const spot = (cell: number): [number, number] => [((cell % GRID) + 0.5) * CELL, (Math.floor(cell / GRID) + 0.5) * CELL];
    // Every area starts somewhere on the land; the ones without a place of their own then move apart until each
    // sits in the middle of the ground nearest to it.
    const free = mass.areas.filter((plan) => !plan.at);
    const sites: { at: [number, number]; fixed: boolean; slight: number }[] = [
      ...mass.areas.filter((plan) => plan.at).map((plan) => ({ at: plan.at!, fixed: true, slight: plan.slight ?? 1 })),
      ...free.map((_, k) => ({ at: spot(cells[Math.floor(((k + 0.5) * cells.length) / free.length)]!), fixed: false, slight: 1 })),
    ];
    const nearest = (x: number, y: number, wander: number): number => {
      let best = 0;
      let least = Infinity;
      for (let k = 0; k < sites.length; k++) {
        const site = sites[k]!;
        const [dx, dy] = [x - site.at[0], y - site.at[1]];
        let far = Math.sqrt(dx * dx + dy * dy) * site.slight;
        // The border between two areas wanders, as a coast does.
        if (wander) far += drift(x + k * 17, y - k * 11, 0.7) * wander;
        if (far < least) {
          best = k;
          least = far;
        }
      }
      return best;
    };
    for (let round = 0; round < 24 && free.length; round++) {
      const sums = sites.map(() => [0, 0, 0]);
      for (const cell of cells) {
        const [x, y] = spot(cell);
        const sum = sums[nearest(x, y, 0)]!;
        sum[0]! += x;
        sum[1]! += y;
        sum[2]! += 1;
      }
      sites.forEach((site, k) => {
        const sum = sums[k]!;
        if (!site.fixed && sum[2]) site.at = [sum[0]! / sum[2]!, sum[1]! / sum[2]!];
      });
    }
    // The free places are handed out in the order the areas are listed: row by row from the north, west to east.
    const places = sites.filter((site) => !site.fixed).sort((a, b) => a.at[1] - b.at[1]);
    const rows: (typeof places)[] = [];
    for (let k = 0; k < places.length; k += mass.across) rows.push(places.slice(k, k + mass.across).sort((a, b) => a.at[0] - b.at[0]));
    const ordered = rows.flat();
    const first = areas.length;
    const siteOf = new Map<(typeof sites)[number], number>();
    let given = 0;
    for (const plan of mass.areas) {
      const site = plan.at ? sites.find((one) => one.fixed && one.at === plan.at)! : ordered[given++]!;
      siteOf.set(site, areas.length);
      areas.push({ ...plan, id: areas.length, mass, at: [Math.round(site.at[0]), Math.round(site.at[1])], cells: 0, site: site.at, turn: sites.indexOf(site) });
    }
    for (const cell of cells) {
      const [x, y] = spot(cell);
      const id = siteOf.get(sites[nearest(x, y, mass.areas.length > 1 ? WANDER : 0)]!) ?? first;
      owner[cell] = id;
      areas[id]!.cells++;
    }
  }
  return (made = { areas, owner, shores });
}

/** The continent a landmass belongs to: itself, or the one an island names. An island far out at sea belongs to none. */
export const continentOf = (mass: Mass): Mass | null => (mass.great ? mass : (MASSES.find((one) => one.id === mass.of) ?? null));

/** The area a spot of the sheet lies in. */
export function areaAt(x: number, y: number): Area | null {
  if (x < 0 || y < 0 || x >= 1000 || y >= 1000) return null;
  const made = world();
  const id = made.owner[Math.floor(y / CELL) * GRID + Math.floor(x / CELL)]!;
  return id < 0 ? null : made.areas[id]!;
}

/** The area a spot of the sheet lies in, worked out anew and not read from the grid: for sheets that look at the world from close by. */
export function areaNear(x: number, y: number): Area | null {
  const made = world();
  for (const [mass, shore] of made.shores) {
    if (!mass.areas.length || !within(shore, x, y)) continue;
    let best: Area | null = null;
    let least = Infinity;
    for (const area of made.areas) {
      if (area.mass !== mass) continue;
      const far = Math.hypot(x - area.site[0], y - area.site[1]) * (area.slight ?? 1) + (mass.areas.length > 1 ? drift(x + area.turn * 17, y - area.turn * 11, 0.7) * WANDER : 0);
      if (far < least) [best, least] = [area, far];
    }
    return best;
  }
  return null;
}

/**
 * A mark of the world as a sheet shows it: of the stretch of the world's sheet it covers (west, north, east, south)
 * and of every landmass that reaches into it, its coast and what its areas are and where they lie. `more` is
 * whatever else the sheet shows. A painting of a sheet is tied to the mark it was painted from: change the plan
 * there and the mark changes, and the game goes back to the drawn sheet by itself.
 */
export function sheetMark(stretch: [number, number, number, number], more = ''): string {
  const made = world();
  const [west, north, east, south] = stretch;
  const parts: unknown[] = [stretch.map((n) => Math.round(n)), more];
  for (const mass of MASSES) {
    const shore = made.shores.get(mass) ?? [];
    const [xs, ys] = [shore.map((p) => p[0]), shore.map((p) => p[1])];
    if (Math.max(...xs) < west || Math.min(...xs) > east || Math.max(...ys) < north || Math.min(...ys) > south) continue;
    parts.push(mass.coast, made.areas.filter((area) => area.mass === mass).map((area) => [area.ground, area.wild ?? '', Math.round(area.site[0]), Math.round(area.site[1]), area.slight ?? 1]));
  }
  const text = JSON.stringify(parts);
  let mark = 5381;
  for (let i = 0; i < text.length; i++) mark = ((mark * 33) ^ text.charCodeAt(i)) >>> 0;
  return mark.toString(36);
}

/** The area a land of the game lies in. */
export const areaOf = (zone: ZoneId): Area | null => world().areas.find((area) => area.lands?.includes(zone)) ?? null;
