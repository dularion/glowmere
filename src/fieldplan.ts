import { rim } from './rim.ts';

/**
 * The Sheaflands: where the humans set out (Antonia, 2026-12-29: "a whole starting location for humans ... a little
 * bit more about fields and corn, and maybe thieves ... the buildings should be more like stone buildings"). Farm
 * country west of the Willow Road: the stone village of Wheelbrook round its well, a mill on its pond, corn and
 * wheat in long fields, a farm, a watch post, the camp of the thieves who call themselves the Magpies, a field the
 * Dimming has got into, and the old granary whose cellars the Magpies have made their own.
 *
 * Everything here is plain numbers in the land's own coordinates (x east, z south, the well at nought), so that the
 * ground, the walking, the map and the creatures all read the same plan. src/lands.ts makes a land of it, and
 * src/fields.ts and src/stead.ts raise what stands on it.
 */

export const FIELDS_REACH = 160;
/** The east gate: beyond it lies the Willow Road, a short walk from Amberford. */
export const FIELD_GATE = { x: 146, z: 4, r: 9 };
/** The well on Wheelbrook's square: where a human wakes, and where the homestone leads until an inn is home. */
export const FIELD_WELL = { x: 0, z: 0 };
/** Where a new human stands when the game begins: on the way in from the gate, the village ahead. */
export const FIELD_START = { x: 44, z: 3.5, ry: -Math.PI / 2 };
/** The foot of the old granary, where the steps go down to its cellars. */
export const GRANARY_DOOR = { x: -88, z: -88 };

export const FIELD_WAYS: [number, number, number, number][] = [
  // In from the gate to the square.
  [146, 4, 104, -2], [104, -2, 62, 6], [62, 6, 22, 2], [22, 2, 0, 0],
  // West to the mill.
  [0, 0, -30, 10], [-30, 10, -56, 6],
  // North-west to the old granary.
  [0, 0, -6, -34], [-6, -34, -40, -66], [-40, -66, -84, -86],
  // South to Furrow Farm.
  [22, 2, 34, 44], [34, 44, 46, 84],
  // North-east to the watch post. Beyond it no way leads: the ridge is the Magpies'.
  [62, 6, 78, -34],
  // South-west to the field that went bad.
  [-30, 10, -44, 52], [-44, 52, -64, 82],
];

export const FIELD_SQUARES = [{ x: 0, z: 0, r: 9 }];

/** What a house of the Sheaflands is: all of them are built of field stone (src/stead.ts). */
export type Stead = 'cottage' | 'hall' | 'barn' | 'mill' | 'tower' | 'ruin';
/** How wide a house of each kind stands in a walker's way, by its size: nobody is placed nearer to its middle. */
const stands = (style: Stead, r: number): number => (style === 'tower' ? r + 0.5 : style === 'ruin' ? r * 0.95 : style === 'mill' ? r * 1.3 + 1.2 : r * 1.3 + 0.5);
const house = (x: number, z: number, r: number, h: number, style: Stead, roof: string, label?: string, face?: number) => ({ x, z, r, h, label, roof, style, face, room: stands(style, r) + 0.8 });
/** Towards the well, from a house at this spot: where the doors of the village look. */
const toWell = (x: number, z: number): number => Math.atan2(-x, -z);
export const FIELD_PLACES: { x: number; z: number; r: number; h: number; label?: string; roof: string; style: Stead; face?: number; room: number }[] = [
  house(10, -22, 6.2, 4.4, 'hall', '#5a5f6c', "Reeve's Hall", toWell(10, -22)),
  house(26, -12, 4.8, 3.2, 'cottage', '#b8964e', 'The Hearth House', toWell(26, -12)),
  house(-18, -8, 4.6, 3.1, 'cottage', '#8a6240', "Tally's Goods", toWell(-18, -8)),
  house(-15, 14, 4.2, 3, 'cottage', '#b8964e', undefined, toWell(-15, 14)),
  house(12, 16, 4.4, 3, 'cottage', '#a8854a', undefined, toWell(12, 16)),
  house(40, -10, 4.2, 3, 'cottage', '#5a5f6c', undefined, 0),
  house(-34, -8, 4.0, 2.9, 'cottage', '#b8964e', undefined, 0.5),
  house(-62, -3, 6, 4.2, 'mill', '#6a5a4c', 'Wheelbrook Mill', 0),
  house(56, 92, 6.6, 4.2, 'barn', '#8a4a3c', 'Furrow Farm', Math.atan2(46 - 56, 84 - 92)),
  house(38, 98, 4.2, 3, 'cottage', '#b8964e', undefined, Math.atan2(46 - 38, 84 - 98)),
  house(86, -38, 3.2, 7.5, 'tower', '#5a5f6c', 'The Watch Post', Math.atan2(78 - 86, -34 + 38)),
  house(-94, -94, 7, 4.6, 'ruin', '#5a5048', 'The Old Granary', Math.atan2(GRANARY_DOOR.x + 94, GRANARY_DOOR.z + 94)),
];

/** The mill pond, and the duck pond in the north fields. */
export const FIELD_WATERS = [{ x: -72, z: 8, r: 10 }, { x: 46, z: -52, r: 6.5 }];

/**
 * The fields: long rectangles, each turned a little. Corn stands taller than a man, wheat to the hip, stubble is
 * what is left after the reaping, and in the blighted field the Dimming has got into the ears.
 */
export type Crop = 'corn' | 'wheat' | 'stubble' | 'blight';
export interface Field { x: number; z: number; w: number; d: number; turn: number; crop: Crop; name: string }
export const FIELDS: Field[] = [
  { x: 64, z: 46, w: 40, d: 44, turn: 0.08, crop: 'corn', name: 'Longacre' },
  { x: 6, z: 54, w: 32, d: 40, turn: -0.06, crop: 'wheat', name: 'Wellfield' },
  { x: 24, z: -60, w: 34, d: 38, turn: 0.05, crop: 'corn', name: 'Northfield' },
  { x: -54, z: -36, w: 34, d: 32, turn: -0.1, crop: 'wheat', name: 'Millfield' },
  { x: -72, z: 100, w: 34, d: 30, turn: 0.12, crop: 'blight', name: 'Blackfield' },
  { x: 100, z: 44, w: 32, d: 28, turn: -0.04, crop: 'stubble', name: 'Gatefield' },
  { x: 116, z: -40, w: 28, d: 30, turn: 0.1, crop: 'corn', name: 'Ridgefield' },
];

/** How far a spot lies inside a field (above nought) or outside it (below), in metres. */
export function inField(field: Field, x: number, z: number): number {
  const [c, s] = [Math.cos(field.turn), Math.sin(field.turn)];
  const [dx, dz] = [x - field.x, z - field.z];
  const [u, v] = [dx * c + dz * s, -dx * s + dz * c];
  return Math.min(field.w / 2 - Math.abs(u), field.d / 2 - Math.abs(v));
}
/** The field a spot lies in, if any. */
export const fieldAt = (x: number, z: number): Field | undefined => FIELDS.find((field) => inField(field, x, z) > 0);

/** The Magpies' camp on the ridge, and the lookouts' fire below it. */
export const MAGPIE_CAMP = { x: 100, z: -90 };
export const LOOKOUT = { x: 84, z: -64 };
/** A second, smaller camp behind the hedge north of Northfield. */
export const HEDGE_CAMP = { x: 58, z: -100 };

export type FieldProp = { kind: string; x: number; z: number; turn?: number; sells?: string; late?: boolean };
export const FIELD_PROPS: FieldProp[] = [
  { kind: 'gate', x: 149, z: 4, turn: Math.PI / 2 },
  { kind: 'stonewell', x: 0, z: 0 }, { kind: 'cross', x: 5.5, z: 4.5 },
  // Wheelbrook's graveyard behind the village: where the beaten rise as spirits (src/graveyard.ts).
  { kind: 'graveyard', x: -13, z: -24, turn: 1.75, late: true },
  { kind: 'stall', x: -4.5, z: 7, turn: 2.6, sells: 'bread' }, { kind: 'stall', x: 6.5, z: -5.5, turn: -0.6, sells: 'greens' },
  { kind: 'fire', x: 19.5, z: -5.5 }, { kind: 'cart', x: 41.2, z: 9, turn: 1.75 }, { kind: 'crates', x: -11.5, z: -2.5 },
  { kind: 'trough', x: -8.5, z: 10.5, turn: 0.4 }, { kind: 'woodpile', x: 33, z: -15.5, turn: 0.3 }, { kind: 'woodpile', x: -40.5, z: -11, turn: 1.2 },
  // The mill yard.
  { kind: 'crates', x: -53, z: 2 }, { kind: 'cart', x: -50, z: -9, turn: 0.5 }, { kind: 'dock', x: -62.4, z: 11.2, turn: -1.89 },
  // Furrow Farm. Its fences stop a walker: the lane comes in past the west end of the first, and a gap is left between the two.
  { kind: 'haystack', x: 66, z: 100 }, { kind: 'haystack', x: 70, z: 94 }, { kind: 'haystack', x: 46, z: 106 }, { kind: 'stonewell', x: 44, z: 90, turn: 0.5 },
  { kind: 'fence', x: 52.2, z: 80, turn: 0 }, { kind: 'fence', x: 64, z: 80, turn: 0 }, { kind: 'trough', x: 60, z: 102, turn: 1.5 }, { kind: 'fire', x: 34, z: 91 },
  // Scarecrows over the fields: the honest kind, that stand still.
  { kind: 'scarecrow', x: 64, z: 30, turn: 2.8 }, { kind: 'scarecrow', x: 4, z: 40, turn: 0.2 }, { kind: 'scarecrow', x: 26, z: -46, turn: 2.2 }, { kind: 'scarecrow', x: -56, z: -26, turn: 1 },
  { kind: 'scarecrow', x: 116, z: -30, turn: -1 }, { kind: 'haystack', x: 98, z: 40 }, { kind: 'haystack', x: 106, z: 50 }, { kind: 'haystack', x: 92, z: 52 },
  // The watch post.
  { kind: 'fire', x: 79.5, z: -39.5 }, { kind: 'crates', x: 90.5, z: -34 },
  // The lookouts' fire, and the Magpies' camp on the ridge.
  { kind: 'fire', x: LOOKOUT.x, z: LOOKOUT.z }, { kind: 'tent', x: LOOKOUT.x + 5, z: LOOKOUT.z - 4, turn: 0.9 },
  { kind: 'tent', x: MAGPIE_CAMP.x - 7, z: MAGPIE_CAMP.z + 4, turn: 0.5 }, { kind: 'tent', x: MAGPIE_CAMP.x + 8, z: MAGPIE_CAMP.z - 3, turn: 2.2 }, { kind: 'tent', x: MAGPIE_CAMP.x + 1, z: MAGPIE_CAMP.z - 10, turn: 3.5 },
  { kind: 'fire', x: MAGPIE_CAMP.x, z: MAGPIE_CAMP.z }, { kind: 'crates', x: MAGPIE_CAMP.x + 6, z: MAGPIE_CAMP.z + 6 }, { kind: 'cart', x: MAGPIE_CAMP.x - 9, z: MAGPIE_CAMP.z - 7, turn: 1.4 },
  { kind: 'fire', x: HEDGE_CAMP.x, z: HEDGE_CAMP.z }, { kind: 'tent', x: HEDGE_CAMP.x - 5, z: HEDGE_CAMP.z - 3, turn: 0.7 }, { kind: 'tent', x: HEDGE_CAMP.x + 5, z: HEDGE_CAMP.z + 3, turn: 3.6 },
  // The old granary: the way down, and what was left lying about.
  { kind: 'hatch', x: GRANARY_DOOR.x, z: GRANARY_DOOR.z, turn: Math.PI / 4 }, { kind: 'crates', x: -83, z: -99 }, { kind: 'cart', x: -78, z: -80, turn: 2.6 },
  // The blighted field: its scarecrows are quest things and creatures, but the fence is real.
  { kind: 'fence', x: -60, z: 84, turn: 0.12 }, { kind: 'fence', x: -74, z: 82, turn: 0.12 },
];

/** Where no tree stands, beyond ways, houses, water and fields. */
export const FIELD_CLEARINGS = [
  { x: 0, z: 0, r: 46 }, { x: 56, z: 94, r: 26 }, { x: -64, z: 4, r: 24 }, { x: 86, z: -38, r: 14 }, { x: MAGPIE_CAMP.x, z: MAGPIE_CAMP.z, r: 20 },
  { x: LOOKOUT.x, z: LOOKOUT.z, r: 11 }, { x: HEDGE_CAMP.x, z: HEDGE_CAMP.z, r: 12 }, { x: -92, z: -92, r: 20 }, { x: FIELD_GATE.x, z: FIELD_GATE.z, r: 16 },
  ...FIELDS.map((field) => ({ x: field.x, z: field.z, r: Math.hypot(field.w, field.d) / 2 + 3 })),
];

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/** How deep a pond is in its middle. */
const pondDepth = (r: number): number => Math.min(r * 0.16, 1.7);
/** The ponds' water lies a little under the meadow round it, so the land itself cuts its edge. */
export const FIELD_POOL = -0.12;

/**
 * The ground of the Sheaflands, in its own coordinates: long low swells, level wherever something stands or grows
 * in rows (houses, small things, the fields, the banks of the ponds), a broad rise in the north-east where the
 * Magpies camp, the ponds in bowls of their own, and at the land's edge hills too steep to climb. The gate stays level.
 */
export function fieldsHeight(x: number, z: number): number {
  const wave = Math.sin(x * 0.039 + 1.3) * Math.cos(z * 0.035 - 0.4) * 1.7 + Math.sin((x + z) * 0.026 + 0.8) * 1.1 + Math.sin(x * 0.11 - z * 0.09) * 0.3;
  let room = 999;
  for (const place of FIELD_PLACES) room = Math.min(room, Math.hypot(x - place.x, z - place.z) - place.r - 4);
  for (const item of FIELD_PROPS) room = Math.min(room, Math.hypot(x - item.x, z - item.z) - 6);
  for (const field of FIELDS) room = Math.min(room, -inField(field, x, z) - 2);
  for (const pond of FIELD_WATERS) room = Math.min(room, Math.hypot(x - pond.x, z - pond.z) - pond.r - 3);
  room = Math.min(room, Math.hypot(x, z) - 20);
  // The ridge: a long back of land in the north-east, flat on top where the camp is.
  const ridge = 3.2 * smooth(70, 26, Math.hypot(x - 104, z + 84));
  let land = wave * smooth(0, 15, room) + ridge;
  for (const pond of FIELD_WATERS) land -= pondDepth(pond.r) * (1 - smooth(pond.r * 0.35, pond.r, Math.hypot(x - pond.x, z - pond.z)));
  return land + rim(x, z, FIELDS_REACH, [FIELD_GATE]);
}

/** The surface of the water over a spot of the Sheaflands: far below everything where there is no pond. */
export function fieldsWater(x: number, z: number): number {
  return FIELD_WATERS.some((pond) => Math.hypot(x - pond.x, z - pond.z) < pond.r) ? FIELD_POOL : -Infinity;
}
