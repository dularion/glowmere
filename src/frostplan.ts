import { rim } from './rim.ts';
import type { Stead } from './fieldplan.ts';

/**
 * The Whitestair: a high valley under snow where dwarves and gnomes live side by side (Antonia, 2026-12-30: "create
 * a winter, rocky area for the dwarves and the gnomes. It's supposed to be snowy, with snow bears, snow hares,
 * other snow animals, and snow-related and ice-related tasks. Also, there should be a mine ... rats ... gold ...
 * maybe bandits. Overall, there should also be flickers of the evil creeping in somehow"). It lies in the
 * Greystair Highlands of Tideworld, where the dwarves' homeland meets the gnomes' Hollow Hills, and is meant as
 * the land both peoples set out in once they can be played.
 *
 * In its middle the village of Coldkettle, round a hot spring that never freezes (the Kettle): the dwarves' long
 * hall and forge, and the gnomes' Kettleworks, whose wheel the spring turns. North of it the Brightseam Crag with
 * the mouth of the Brightseam Mine (src/lands.ts: the land `mine`); along the crag to the west the Hanging Ice, a
 * frozen fall. South-west the frozen lake Glassmere with the ice fishers' smokehouse, west of it the Bear Steps.
 * South-east the Hushwood and the bare ridge Windscour. North-east the Grey Drift round the old stamp mill, where
 * the snow has stopped glittering. In the east the Stair Gate, the way up to Hammerdeep, snowed shut. All names
 * are proposals.
 *
 * Everything here is plain numbers in the land's own coordinates (x east, z south, the square of Coldkettle at
 * nought), so that the ground, the walking, the map and the creatures all read the same plan. src/lands.ts makes
 * a land of it. Coldkettle is hewn into the rock (Antonia, 2026-12-30, with pictures of a village among snowed
 * rocks: "this is how i want the city to look like - carved into the rock"): its square lies in a hollow between
 * three masses of rock, and every house of the village is a front cut into one of them (src/delve.ts). The houses
 * out on the land are the field stone houses of src/stead.ts under snowed roofs.
 */

export const FROST_REACH = 160;
/** The gate in the east, on the way up to Hammerdeep: shut by the snow (src/frostthings.ts builds it). */
export const STAIR_GATE = { x: 146, z: -2, r: 9 };
/**
 * The hot spring Coldkettle is named for: it rises in the rock the Kettleworks is hewn into and runs out before the
 * works' wall into this pool, which never freezes. It lies beside the way to the lake, not on it.
 */
export const KETTLE = { x: -22.4, z: 15.7, r: 3.3 };
/** Where the Brightseam Mine opens in the crag, and where the crag's frozen fall hangs. */
export const MINE_MOUTH = { x: -8, z: -114 };
export const HANGING_ICE = { x: -70, z: -116 };
export const GLASSMERE = { x: -78, z: 74, r: 27 };
export const BEAR_STEPS = { x: -112, z: -18 };
export const WINDSCOUR = { x: 94, z: 94 };
export const GREY_DRIFT = { x: 92, z: -84, r: 22 };

export const FROST_WAYS: [number, number, number, number][] = [
  // East from the square, up to the Stair Gate.
  [0, 0, 38, 6], [38, 6, 80, -8], [80, -8, 118, 2], [118, 2, 146, -2],
  // North to the mine.
  [0, 0, 6, -40], [6, -40, -4, -78], [-4, -78, MINE_MOUTH.x, MINE_MOUTH.z + 5],
  // North-east to the old stamp mill.
  [6, -40, 44, -58], [44, -58, 76, -74],
  // West along the foot of the crag to the Hanging Ice.
  [-4, -78, -38, -94], [-38, -94, -64, -106],
  // South-west to Glassmere, and from that way west to the Bear Steps.
  [0, 0, -28, 30], [-28, 30, -50, 50], [-28, 30, -66, 8], [-66, 8, -96, -10],
  // South-east through the Hushwood to Windscour.
  [0, 0, 26, 38], [26, 38, 48, 62], [48, 62, 74, 82],
];

export const FROST_SQUARES = [{ x: 0, z: 0, r: 8 }];
/**
 * Where a dwarf sets out (Antonia, 2026-12-30: dwarves begin in Coldkettle, not in the Sheaflands): on the south
 * side of Coldkettle's square, looking north at the hearthwarden, who has the first piece of work, with the hall
 * and the forge behind her.
 */
export const FROST_START = { x: 0.5, z: 5.8, ry: Math.PI };
/**
 * Where the creator's figure stands for a dwarf: on the square, a step beside that, the village behind it. Clear
 * of the square's fire bowls, or one burns right behind the figure's shoulder.
 */
export const FROST_STAGE = { x: -1.4, z: 7.2 };

/** A roof under a night's snow. */
const SNOWED = '#e6edf4';
/** The kinds of house that are a front hewn into a rock (src/delve.ts). */
export const HEWN_STYLES = ['hewn-hall', 'hewn-forge', 'hewn-works', 'hewn-home', 'hewn-barn'] as const;
export type Hewn = (typeof HEWN_STYLES)[number];
/**
 * The rock a house is hewn into, in the house's own measure (x to its right hand as it looks out, z out of its
 * door): from where to where the rock reaches across, how far behind the house's middle it goes, how high it
 * stands, and how far before the middle the hewn wall stands.
 */
export interface Delve { from: number; to: number; back: number; tall: number; front: number }
/** How wide a house of each kind stands in a walker's way, by its size (as in the Sheaflands). */
const stands = (style: Stead, r: number): number => (style === 'tower' ? r + 0.5 : style === 'ruin' ? r * 0.95 : style === 'mill' ? r * 1.3 + 1.2 : r * 1.3 + 0.5);
const house = (x: number, z: number, r: number, h: number, style: Stead, roof: string, label?: string, face?: number) => ({ x, z, r, h, label, roof, style, face, room: stands(style, r) + 0.8 });
/** A house hewn into rock: `r` is half the width of the building that comes out of the rock, `h` how high its name hangs. */
const hewn = (x: number, z: number, r: number, h: number, style: Hewn, rock: Delve, label?: string, face?: number) => ({ x, z, r, h, label, roof: SNOWED, style, face, rock, room: rock.front + 0.8 });
/**
 * The ground a hewn house's building takes up before its rock, in the house's own measure: from where to where
 * across, and how far out of the hewn wall (its steps, piers and what stands at its door included).
 */
export function hewnGround(style: Hewn, r: number): { from: number; to: number; out: number } {
  if (style === 'hewn-hall') return { from: -r - 0.5, to: r + 0.5, out: 4.7 };
  if (style === 'hewn-forge') return { from: -r - 0.4, to: r + 0.4, out: 3.3 };
  if (style === 'hewn-works') return { from: -4.2, to: 6.5, out: 4.8 };
  if (style === 'hewn-home') return { from: -r - 0.7, to: r + 0.7, out: 2.8 };
  return { from: -r - 0.9, to: r + 0.9, out: 3.3 };
}
/** Towards a spot, from a house: where its door looks. */
const toward = (x: number, z: number, tx: number, tz: number): number => Math.atan2(tx - x, tz - z);
export const FROST_PLACES: { x: number; z: number; r: number; h: number; label?: string; roof: string; style: Stead | Hewn; face?: number; room: number; lair?: boolean; rock?: Delve }[] = [
  // Coldkettle, hewn into the rock round its square. North-east the dwarves' hall with a home beside it, west the
  // forge and the gnomes' works at the spring, south a home, south-east the barn for the sledges.
  hewn(15.6, -14.4, 4.8, 4, 'hewn-hall', { from: -7.8, to: 8.4, back: 11, tall: 16, front: 3 }, 'The Long Hearth', toward(15, -15, 0, 0)),
  hewn(-14, -13, 3.8, 3.8, 'hewn-forge', { from: -7, to: 7.5, back: 9, tall: 10, front: 3 }, 'Coldiron Forge', toward(-14, -13, 0, 0)),
  hewn(-27, 7, 4, 4.2, 'hewn-works', { from: -7.5, to: 7.6, back: 9, tall: 11, front: 3.2 }, 'The Kettleworks', 0.82),
  hewn(2.6, 22, 3.2, 3.6, 'hewn-home', { from: -4.6, to: 7.5, back: 9, tall: 9, front: 2.6 }, undefined, toward(6, 21, 0, 0)),
  hewn(27, -6, 3.2, 3.6, 'hewn-home', { from: -6, to: 6, back: 9, tall: 9, front: 2.6 }, undefined, toward(27, -6, 0, 0)),
  hewn(31.9, 25.4, 4.5, 3.6, 'hewn-barn', { from: -6.6, to: 7.6, back: 10, tall: 10.5, front: 3.2 }, 'The Sledge Barn', toward(31, 25, 26, 38)),
  // Out on the land.
  house(10, -100, 4.2, 3, 'cottage', SNOWED, 'The Assay House', toward(10, -100, -2, -96)),
  house(-44, 62, 4.4, 3.1, 'cottage', '#dfe7ef', 'The Smokehouse', toward(-44, 62, -50, 50)),
  house(50, 76, 4, 2.9, 'cottage', SNOWED, "The Trapper's Hut", toward(50, 76, 48, 62)),
  house(130, -16, 3.4, 8, 'tower', '#cfd8e2', 'The Stair Watch', toward(130, -16, 124, 0)),
  // The old stamp mill, where the mine's ore was crushed until the snow round it went grey: nobody lives there.
  { ...house(GREY_DRIFT.x, GREY_DRIFT.z, 5, 3.8, 'ruin', '#8d8a96', 'The Old Stamp Mill', toward(GREY_DRIFT.x, GREY_DRIFT.z, 76, -74)), lair: true },
];

/**
 * Rock that stands in Coldkettle without a house in it: it joins the forge's rock to the works', so that the square
 * has a wall of rock along its west. Its middle, half its width and depth, its height and how it is turned.
 */
export const FROST_BLUFFS = [{ x: -21.5, z: -3.6, wide: 5.5, deep: 5.5, tall: 10.5, turn: 0.82 }];

/** Where the great firs of Coldkettle stand (east, south, how many times a fir's own height): behind its rock and in the gaps of it. */
export const FROST_FIRS: [number, number, number][] = [
  [27, -29, 1.7], [10, -33, 1.4], [38, -14, 1.5], [-9, -29, 1.5], [-24, -24, 1.3], [-33, -9, 1.6], [-39, 3, 1.4], [-37, 16, 1.2],
  [12, 34, 1.5], [-1, 35, 1.3], [43, 31, 1.6], [39, 40, 1.3], [44, 14, 1.4], [-12, 27, 1.2],
];

/**
 * Where the rock of Coldkettle stands in a walker's way, in the land's own measure: rings laid over the rock of
 * every hewn house and over every bluff. Before a house's wall they end a step short of it, so the door is reached.
 */
export function rockRings(): { x: number; z: number; r: number }[] {
  const rings: { x: number; z: number; r: number }[] = [];
  const cover = (x: number, z: number, turn: number, from: number, to: number, back: number, front: number, r = 3): void => {
    const apart = r * 1.24;
    const [across, deep] = [Math.max(Math.ceil((to - from - 2 * r) / apart) + 1, 1), Math.max(Math.ceil((front + back - 2 * r) / apart) + 1, 1)];
    for (let a = 0; a < across; a++) for (let d = 0; d < deep; d++) {
      const [lx, lz] = [across > 1 ? from + r + ((to - from - 2 * r) * a) / (across - 1) : (from + to) / 2, deep > 1 ? front - r - ((front + back - 2 * r) * d) / (deep - 1) : (front - back) / 2];
      rings.push({ x: x + lx * Math.cos(turn) + lz * Math.sin(turn), z: z - lx * Math.sin(turn) + lz * Math.cos(turn), r });
    }
  };
  for (const place of FROST_PLACES) {
    if (!place.rock) continue;
    const [turn, rock] = [place.face ?? 0, place.rock];
    cover(place.x, place.z, turn, rock.from - 0.6, rock.to + 0.6, rock.back + 0.6, rock.front + 0.5);
    // The building that comes out of the hewn wall, and before the hall its steps between two fire bowls.
    const ground = hewnGround(place.style as Hewn, place.r);
    const ring = (lx: number, lz: number, r: number): void => void rings.push({ x: place.x + lx * Math.cos(turn) + lz * Math.sin(turn), z: place.z - lx * Math.sin(turn) + lz * Math.cos(turn), r });
    // The gnomes' works is round: its tower, the case of its door, its turret, and the wheel in the spring's race.
    if (place.style === 'hewn-works') for (const [lx, lz, r] of [[1, 0.55, 3.85], [1, 4.3, 1.6], [5, 0.7, 1.5], [-2.95, 1.7, 1.4]]) ring(lx, rock.front + lz, r);
    else cover(place.x, place.z, turn, ground.from, ground.to, -rock.front + 0.6, rock.front + ground.out, 1.5);
    if (place.style === 'hewn-hall') for (const lx of [-2.75, 0, 2.75]) ring(lx, rock.front + 5, lx ? 0.9 : 1.5);
    // At either end of the hewn wall the rock stands forward of it.
    for (const [from, to] of [[rock.from, -place.r - 0.95], [place.r + 0.95, rock.to]]) ring((from + to) / 2, rock.front + 1.6, Math.max((to - from) / 2 + 0.5, 1.7));
  }
  for (const bluff of FROST_BLUFFS) cover(bluff.x, bluff.z, bluff.turn, -bluff.wide - 0.4, bluff.wide + 0.4, bluff.deep + 0.4, bluff.deep + 0.4);
  return rings;
}

/** The Kettle is the land's only open water: Glassmere is frozen from shore to shore and is walked on. */
export const FROST_WATERS = [KETTLE];

export type FrostProp = { kind: string; x: number; z: number; turn?: number; sells?: string; late?: boolean };
export const FROST_PROPS: FrostProp[] = [
  // Coldkettle: fire bowls on the square, two stalls, the smith's forge, the gnomes' bench, wood for the winter.
  { kind: 'firebowl', x: 3.5, z: 4 }, { kind: 'firebowl', x: -4.5, z: -3 },
  { kind: 'stall', x: 4.5, z: -7.5, turn: 0.5, sells: 'bread' }, { kind: 'stall', x: 9.5, z: 5.5, turn: -2.1, sells: 'pots' },
  { kind: 'forge', x: -9, z: -5.5, turn: 2.2 }, { kind: 'tinkerbench', x: -16.7, z: 9.1, turn: 0.14 },
  { kind: 'woodpile', x: 19.7, z: -3, turn: 0.4 }, { kind: 'woodpile', x: -3.9, z: -17.1, turn: 1.3 }, { kind: 'woodpile', x: -8, z: 22, turn: 2 },
  { kind: 'crates', x: 15.9, z: -2 }, { kind: 'cart', x: 31, z: 34.7, turn: 2.4 }, { kind: 'trough', x: 38.3, z: 34.8, turn: 0.6 },
  // The graveyard of Coldkettle, north-west of the village: where the beaten rise as spirits (src/graveyard.ts).
  { kind: 'graveyard', x: -34, z: -24, turn: 2.2, late: true },
  // A wayside shrine on the road to the gate.
  { kind: 'shrine', x: 60, z: 4.5, turn: -0.4 },
  // Before the mine: the day shift's fire, ore in crates, a cart, timber for the galleries.
  { kind: 'firebowl', x: 0.5, z: -105 }, { kind: 'crates', x: -17, z: -106 }, { kind: 'cart', x: -19, z: -99, turn: 0.9 }, { kind: 'woodpile', x: 3.5, z: -110, turn: 1.6 },
  // The smokehouse at Glassmere: the fish rack, the fire, the wood.
  { kind: 'rack', x: -38, z: 58, turn: 0.8 }, { kind: 'fire', x: -49.5, z: 57 }, { kind: 'woodpile', x: -39, z: 67.5, turn: 2.6 },
  // The trapper's hut in the Hushwood.
  { kind: 'fire', x: 50.5, z: 70 }, { kind: 'rack', x: 61.5, z: 69, turn: -0.6 }, { kind: 'woodpile', x: 60, z: 80, turn: 0.3 },
  // The cairn on Windscour.
  { kind: 'stones', x: WINDSCOUR.x + 4, z: WINDSCOUR.z + 6 },
  // The Stair Watch: fire bowls on either side of the way, and what the wardens could not carry up.
  { kind: 'firebowl', x: 133, z: -5.5 }, { kind: 'firebowl', x: 134, z: 4.5 }, { kind: 'crates', x: 124, z: -9 }, { kind: 'cart', x: 122, z: 8.5, turn: 1.9 },
  // The old stamp mill: a cart nobody fetched, the last crates of ore.
  { kind: 'cart', x: GREY_DRIFT.x - 10, z: GREY_DRIFT.z + 9, turn: 0.7 }, { kind: 'crates', x: GREY_DRIFT.x + 8, z: GREY_DRIFT.z + 6 },
];

/** Where no tree stands, beyond ways, houses and water: the village, the lake, the bare ridge, the crag's foot, the camps. */
export const FROST_CLEARINGS = [
  { x: 0, z: 0, r: 44 }, { x: GLASSMERE.x, z: GLASSMERE.z, r: GLASSMERE.r + 9 }, { x: -44, z: 60, r: 11 },
  { x: WINDSCOUR.x, z: WINDSCOUR.z, r: 36 }, { x: 52, z: 73, r: 10 },
  { x: MINE_MOUTH.x, z: MINE_MOUTH.z + 8, r: 22 }, { x: HANGING_ICE.x, z: HANGING_ICE.z + 6, r: 14 },
  { x: BEAR_STEPS.x, z: BEAR_STEPS.z, r: 24 }, { x: GREY_DRIFT.x, z: GREY_DRIFT.z, r: GREY_DRIFT.r + 8 },
  { x: STAIR_GATE.x - 10, z: STAIR_GATE.z, r: 22 }, { x: 60, z: 4.5, r: 6 },
];

/**
 * Where boulders lie (src/frostthings.ts strews them): a middle, a radius and how many. They are kept off the
 * ways by the builder; nothing a quest needs is placed in one without `bun _automatic_testing/frost/check.ts`.
 */
export const FROST_BOULDERS: { x: number; z: number; r: number; count: number; big?: number }[] = [
  // The crag's foot, east and west of the mine.
  { x: 34, z: -116, r: 26, count: 22, big: 1.5 }, { x: -40, z: -112, r: 18, count: 14, big: 1.4 }, { x: -100, z: -106, r: 22, count: 16, big: 1.5 },
  // The Bear Steps: shelves of broken rock the bears den among.
  { x: BEAR_STEPS.x, z: BEAR_STEPS.z, r: 30, count: 26, big: 1.7 },
  // Windscour, scoured bare.
  { x: WINDSCOUR.x, z: WINDSCOUR.z, r: 34, count: 24, big: 1.2 },
  // The lake's far shore, the stamp mill's tailings, the road to the gate, the high snows in the west.
  { x: -104, z: 96, r: 20, count: 12 }, { x: GREY_DRIFT.x + 4, z: GREY_DRIFT.z - 4, r: 24, count: 16 },
  { x: 100, z: -26, r: 20, count: 10 }, { x: -118, z: 36, r: 22, count: 12 }, { x: 4, z: 112, r: 26, count: 14 },
];

/**
 * Every boulder of the land: where it lies, how large it is, which way it is turned, how squat it is and which of
 * the fields above it belongs to. The same
 * each time. None lies on a way, in the village, on the lake, at a house or a small thing, before the mine or on
 * the crag's face. One of size .85 and more stands in a walker's way, .82 of its size wide.
 */
export function boulders(): { x: number; z: number; size: number; turn: number; flat: number; field: number }[] {
  let seed = 7331;
  const rand = (): number => ((seed = (seed * 16807) % 2147483647) % 100000) / 100000;
  const spots: { x: number; z: number; size: number; turn: number; flat: number; field: number }[] = [];
  for (const [nth, field] of FROST_BOULDERS.entries()) {
    for (let n = 0, tries = 0; n < field.count && tries < field.count * 12; tries++) {
      const [out, turn, size] = [Math.sqrt(rand()) * field.r, rand() * 6.28, 0.45 + rand() ** 1.7 * ((field.big ?? 1.1) + 0.5)];
      const [x, z] = [field.x + Math.sin(turn) * out, field.z + Math.cos(turn) * out];
      if (fromWays(x, z) < 3.4 + size || Math.hypot(x, z) < 30 || onGlassmere(x, z) > -2 - size || onCrag(x, z - 1.5)) continue;
      if (FROST_PLACES.some((place) => Math.hypot(x - place.x, z - place.z) < place.room + size + 1) || FROST_PROPS.some((item) => Math.hypot(x - item.x, z - item.z) < 3.5 + size)) continue;
      if (Math.hypot(x - MINE_MOUTH.x, z - MINE_MOUTH.z) < 11 || spots.some((one) => Math.hypot(one.x - x, one.z - z) < (one.size + size) * 0.9)) continue;
      spots.push({ x, z, size, turn: rand() * 6.28, flat: 0.62 + rand() * 0.3, field: nth });
      n++;
    }
  }
  return spots;
}
/** How wide a boulder stands in a walker's way, or nought for one small enough to step round without noticing. */
export const boulderBlocks = (size: number): number => (size > 0.85 ? size * 0.82 : 0);

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/** How far a spot is from the nearest way, in metres. */
function fromWays(x: number, z: number): number {
  let near = Infinity;
  for (const [ax, az, bx, bz] of FROST_WAYS) {
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0), 1);
    near = Math.min(near, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return near;
}

/** Where the Brightseam Crag's foot runs, south to north, at a place along it: it wanders in and out. */
export const cragFoot = (x: number): number => -119 + Math.sin(x * 0.07 + 0.6) * 2.4 + Math.sin(x * 0.19 + 1.3) * 1.2;
/** How high the crag stands there. */
export const cragHigh = (x: number): number => 15 + Math.sin(x * 0.05) * 3;
/** How far behind its foot the crag's ground has risen to its full height. */
export const CRAG_DEEP = 7;
/**
 * The Brightseam Crag: a wall of rock right across the north. Nought before its foot, its full height a few steps
 * behind it, with a face too steep for a walker. The rock itself is built over this ground in three great steps
 * (src/frostcrag.ts), which is what the Whitestair is named for.
 */
function crag(x: number, z: number): number {
  const foot = cragFoot(x);
  return cragHigh(x) * smooth(foot, foot - CRAG_DEEP, z);
}
/** Whether a spot lies on the crag or its face: nothing makes its home there. */
export const onCrag = (x: number, z: number): boolean => crag(x, z) > 0.3;

/** How far inside Glassmere's shore a spot lies (above nought on the ice): the shore wanders round the lake. */
export function onGlassmere(x: number, z: number): number {
  const [dx, dz] = [x - GLASSMERE.x, z - GLASSMERE.z];
  const turn = Math.atan2(dx, dz);
  return GLASSMERE.r + Math.sin(turn * 3 + 1) * 2.4 + Math.sin(turn * 5) * 1.3 - Math.hypot(dx, dz);
}
/** The level the lake's ice lies at: a hand under the snow round it. */
export const ICE_LEVEL = -0.32;

/**
 * The ground of the Whitestair, in its own coordinates: rolling snow, level wherever something stands (houses,
 * small things, the square, the mine's mouth), a bare back of land in the south-east (Windscour), a rise of
 * broken rock in the west (the Bear Steps), the lake's ice lying level in its hollow, the spring in a bowl of
 * its own, the crag across the north, and at the land's edge mountains too steep to climb. The gate stays level.
 */
export function frostHeight(x: number, z: number): number {
  const wave = Math.sin(x * 0.043 + 0.4) * Math.cos(z * 0.039 - 0.6) * 2.2 + Math.sin((x + z) * 0.026 + 2.3) * 1.5 + Math.sin(x * 0.11 - z * 0.09) * 0.35;
  let room = 999;
  // A house stands on level ground, and so does the whole of the rock a house is hewn into.
  for (const place of FROST_PLACES) room = Math.min(room, Math.hypot(x - place.x, z - place.z) - (place.rock ? Math.max(-place.rock.from, place.rock.to, place.rock.back) + 2 : place.r + 4));
  for (const bluff of FROST_BLUFFS) room = Math.min(room, Math.hypot(x - bluff.x, z - bluff.z) - bluff.wide - 3);
  for (const item of FROST_PROPS) room = Math.min(room, Math.hypot(x - item.x, z - item.z) - 6);
  room = Math.min(room, Math.hypot(x, z) - 24, Math.hypot(x - KETTLE.x, z - KETTLE.z) - KETTLE.r - 3, Math.hypot(x - MINE_MOUTH.x, z - MINE_MOUTH.z - 6) - 12);
  const ridge = 4.4 * smooth(62, 18, Math.hypot((x - WINDSCOUR.x) * 0.8, z - WINDSCOUR.z));
  const steps = 3.2 * smooth(44, 12, Math.hypot(x - BEAR_STEPS.x, (z - BEAR_STEPS.z) * 0.8));
  let land = wave * smooth(0, 15, room) * (0.55 + 0.45 * smooth(2, 9, fromWays(x, z))) + (ridge + steps) * smooth(0, 12, room);
  // The lake: level ice, and the shore coming down to it over a few steps.
  const ice = smooth(-6, 0.5, onGlassmere(x, z));
  land = land * (1 - ice) + ICE_LEVEL * ice;
  land -= 0.75 * (1 - smooth(KETTLE.r * 0.35, KETTLE.r, Math.hypot(x - KETTLE.x, z - KETTLE.z)));
  return land + crag(x, z) + rim(x, z, FROST_REACH, [STAIR_GATE]);
}

/** The surface of the water over a spot of the Whitestair: only the Kettle is open, far below everything elsewhere. */
export function frostWater(x: number, z: number): number {
  return Math.hypot(x - KETTLE.x, z - KETTLE.z) < KETTLE.r ? -0.12 : -Infinity;
}

/**
 * What the ground is like at a spot beyond plain snow, each from nought to one: the lake's ice, bare rock (the
 * crag, the scoured ridge, the Bear Steps), snow gone grey round the old stamp mill, and wet dark earth where the
 * spring's warmth melts it.
 */
export function frostGround(x: number, z: number): { ice: number; rock: number; grey: number; thaw: number } {
  const scoured = smooth(40, 10, Math.hypot((x - WINDSCOUR.x) * 0.8, z - WINDSCOUR.z)) * (0.45 + 0.4 * Math.sin(x * 0.37 + z * 0.29));
  const shelves = smooth(36, 10, Math.hypot(x - BEAR_STEPS.x, (z - BEAR_STEPS.z) * 0.8)) * (0.4 + 0.35 * Math.sin(x * 0.41 - z * 0.33));
  return {
    ice: smooth(-0.5, 1.5, onGlassmere(x, z)),
    rock: Math.max(smooth(0.4, 3, crag(x, z)) * (0.86 + 0.14 * Math.sin(crag(x, z) * 2.4 + x * 0.3)), Math.max(scoured, 0), Math.max(shelves, 0)),
    grey: smooth(GREY_DRIFT.r + 10, GREY_DRIFT.r - 8, Math.hypot(x - GREY_DRIFT.x, z - GREY_DRIFT.z)) * (0.8 + 0.2 * Math.sin(x * 0.5 + z * 0.4)),
    thaw: smooth(KETTLE.r + 5, KETTLE.r, Math.hypot(x - KETTLE.x, z - KETTLE.z)),
  };
}
