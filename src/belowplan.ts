/**
 * The Grey Heron from the inside, as numbers: the hold of her fore part, which a walker enters through the breach
 * in her port side on the Wreck Strand (src/wreck.ts). Its measure is metres from the land's middle: x runs along
 * her keel with the bow at -x, z across her with the port side at +z. She lies heeled to port, so her floor falls
 * away towards +z and the sea stands ankle-deep along her low side.
 */
export const BELOW = {
  /** Where her bow ends, and where the deck that fell in shuts her off aft. */
  bow: -14.5,
  aft: 9.5,
  /** How far she is heeled to port (radians): the floor falls away to +z by this slope. */
  heel: 0.12,
  /** How high her deck lies over the floor. */
  deck: 3.35,
  /** Where the sea stands in her. */
  water: -0.26,
  /** The stretch of her length where her port side is stove in: the way out. */
  breach: [-2.5, 0.5] as [number, number],
  /** Where the small fire burns: on her high side, forward of the breach. */
  fire: [-4.2, -1.3] as [number, number],
};

/** Her chambers and the ways between them, for `makeWarren`: the hold with the way out first, then what lies forward and aft of it. */
export const BELOW_ROOMS: [number, number, number, string][] = [[-1, 0, 4.2, 'hold'], [-8, 0, 3.4, 'forehold'], [5.6, 0, 3.5, 'afthold']];
export const BELOW_WAYS: [string, string][] = [['hold', 'forehold'], ['hold', 'afthold']];

/** Half the width of her floor at a spot of her length: full amidships and aft, drawn in to the stem forward. */
export const belowWide = (x: number): number => (x <= -1 ? 4.75 * (1 - Math.min((-1 - x) / 13.5, 1) ** 2.5) : 4.75 - 0.25 * ((x + 1) / 10.8) ** 2);
/** How high her floor lies at a spot. */
export const belowHeight = (_x: number, z: number): number => -z * Math.tan(BELOW.heel);
/** How high the camera may rise at a spot: it stays under her deck beams. */
export const belowRoof = (x: number, z: number): number => belowHeight(x, z) + BELOW.deck - 0.6;
/** Where water stands over a spot: along her low side, inside her. */
export const belowWater = (x: number, z: number): number => (x > BELOW.bow && x < BELOW.aft && Math.abs(z) < belowWide(x) + 0.8 ? BELOW.water : -Infinity);
