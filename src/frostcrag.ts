import * as THREE from 'three';
import { FROST_BLUFFS, HANGING_ICE, MINE_MOUTH, boulderBlocks, boulders, cragFoot, cragHigh } from './frostplan.ts';
import { rockery, type Cut } from './rock.ts';

/**
 * The rock of the Whitestair (its plan is src/frostplan.ts): the Brightseam Crag, the spur its mine is driven into,
 * and the boulders strewn over the land. All of it is broken rock from src/rock.ts.
 *
 * The crag's ground is a steep ramp nobody climbs. Over it the rock stands in three great steps, each a row of tall
 * slabs standing in each other, each step set back behind the one below and carrying a ledge of snow: the stair the
 * land is named for. A step's place is measured from the crag's foot (`cragFoot`), so it wanders as the foot does.
 */

/** The three steps: how far behind the crag's foot a step's front stands (metres) and how far up the crag its ledge lies (a share of its height). */
export const CRAG_STEPS = [
  { back: -0.6, from: 0, to: 0.4 },
  { back: 2.2, from: 0.4, to: 0.76 },
  { back: 4.6, from: 0.76, to: 1 },
] as const;
/** How far east and west the crag is built: beyond, the mountains at the land's edge have taken over. */
const CRAG_REACH = 94;
/** The crag's stone: mostly a cool grey, here and there darker or a little brown. */
const TINTS = ['#8b8d97', '#8b8d97', '#7b7f8c', '#969088', '#84868f'];
/** Half the width of the gap the lowest step leaves for the mine's spur. */
const SPUR_GAP = 5.4;
/** How far either side of the Hanging Ice the steps are cut straight, for the ice to lie on them. */
export const FALL_WIDE = 9.5;

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

/** How high a step's ledge lies at a place along the crag, over the ground at its foot. */
export const ledgeHigh = (step: number, x: number): number => cragHigh(x) * CRAG_STEPS[step].to + (step === 2 ? 0.9 : 0);

/**
 * The crag, in stretches that are each drawn or left out as a whole. `high` is the land's ground, `stood` takes what
 * stands in a walker's way.
 */
export function cragRocks(cx: number, high: (x: number, z: number) => number, stood: (x: number, z: number, r: number) => void): THREE.Group {
  const group = new THREE.Group();
  const stretch = 36;
  let [x, n] = [-CRAG_REACH, 0];
  for (let west = -CRAG_REACH; west < CRAG_REACH; west += stretch) {
    const pile = rockery();
    for (; x < Math.min(west + stretch, CRAG_REACH); x += 2.3 + hash(n * 5.1) * 2, n++) {
      const [foot, tall, ground] = [cragFoot(x), cragHigh(x), high(x, cragFoot(x) + 1.5)];
      // Where the frozen fall hangs the steps are cut straight, as water cuts them.
      const worn = Math.abs(x - HANGING_ICE.x) < FALL_WIDE;
      // Every so often the crag stands forward in a buttress, or falls back into a recess.
      const stands = worn ? 0 : hash(Math.floor(n / 3) * 9.7) < 0.3 ? -1.1 : hash(Math.floor(n / 3) * 9.7) > 0.8 ? 0.8 : 0;
      for (const [k, step] of CRAG_STEPS.entries()) {
        if (k === 0 && Math.abs(x - MINE_MOUTH.x) < SPUR_GAP) continue;
        const pick = (m: number): number => hash(n * 3.7 + k * 19.1 + m * 7.3);
        const [wide, deep] = [2 + pick(1) * 1.7, 1.7 + pick(2) * 0.6];
        // It stands well into the step below it and ends, a little askew, where its ledge lies.
        const [low, top] = [ground + tall * step.from - 1.6, ground + ledgeHigh(k, x) + (worn ? 0 : (pick(3) - 0.5) * 2.2)];
        const behind = step.back + (k === 0 ? stands : stands * 0.5) + deep;
        // Where the mountains at the land's edge have risen over the crag, they have buried it.
        if (high(x, foot - step.back + 1) > top - 2) continue;
        pile.slab(n * 11 + k * 5 + 3, wide, deep, top - low, [cx + x, low, foot - behind], {
          turn: worn ? 0 : (pick(5) - 0.5) * 1.1,
          tilt: worn ? [0, 0] : [(pick(4) - 0.5) * 0.24, (pick(6) - 0.5) * 0.16],
          tint: TINTS[Math.floor(pick(10) * TINTS.length)],
          keep: worn ? [[0, 0, 1, deep]] : undefined,
        });
        // Snow lies banked on every ledge, deepest against the step above.
        pile.drift(n * 7 + k, [wide * 1.1, 0.55 + pick(11) * 0.5, 1.5], [cx + x, top + 0.05, foot - behind - 0.3], pick(12) * 6);
        // Now and then a block has come away and lies on the ledge below.
        if (!worn && pick(7) < 0.3) pile.put(n * 13 + k, [1.1 + pick(8) * 1.3, 0.9 + pick(9) * 0.9, 1.2 + pick(8)], [cx + x + (pick(9) - 0.5) * 2, ground + tall * step.from + 0.2, foot - step.back + 1.3 + pick(7) * 2], [0, pick(1) * 6, 0], { detail: 1 });
      }
      if (Math.abs(x - MINE_MOUTH.x) > 2.8) stood(x, foot - 1, 1.9);
    }
    group.add(pile.build());
  }
  return group;
}

/**
 * The spur the Brightseam Mine is driven into: rock standing out of the crag on either side of the timbered adit
 * and over its roof, cut where the timbering stands so that none of it reaches into the adit.
 */
export function mineSpur(cx: number, ground: number): THREE.Group {
  const [mx, mz] = [cx + MINE_MOUTH.x, MINE_MOUTH.z];
  const pile = rockery();
  for (const side of [-1, 1]) {
    // The rock the adit was driven through: one great mass at either hand, a lower one beside it, rubble at its foot.
    pile.slab(71 + side, 2.3, 2.9, side < 0 ? 6.5 : 5.7, [mx + side * 3.9, ground - 0.6, mz - 3.3], { turn: side * 0.25, tilt: [side * 0.1, 0.08], keep: [[-side, 0, 0, 1.85], [0, 0, 1, 2.9]] });
    pile.slab(77 + side, 1.9, 2.1, side < 0 ? 4 : 4.8, [mx + side * 6.5, ground - 0.6, mz - 1.4], { turn: 0.6 - side * 0.9, tilt: [-side * 0.15, 0.1] });
    pile.put(83 + side, [1.5, 1.7, 1.4], [mx + side * 4.6, ground + 0.1, mz + 1.3], [0, side * 1.3, 0], { detail: 1, cuts: [[-side, 0, 0, 2.3]] });
    pile.put(89 + side, [0.9, 0.8, 1], [mx + side * 6.4, ground + 0.1, mz + 3.4], [0, side * 2.1, 0], { detail: 1 });
  }
  // The brow over the adit's roof, and what lies on it up to the crag's second step.
  pile.put(95, [6.5, 3.6, 4.6], [mx, ground + 5.6, mz - 3.6], [0, 0.2, 0], { cuts: [[0, -1, 0, 1.65], [0, 0, 1, 3.2]] });
  pile.put(97, [3.2, 2.6, 2.8], [mx - 3.2, ground + 6.6, mz - 4.6], [0, 1.4, 0]);
  pile.put(99, [2.6, 2.2, 2.4], [mx + 3.8, ground + 6.2, mz - 4.9], [0, 2.6, 0]);
  return pile.build();
}

/** The boulders strewn over the land, field by field, each lying a little in the ground; the larger ones stand in a walker's way. */
export function strewnBoulders(cx: number, high: (x: number, z: number) => number, stood: (x: number, z: number, r: number) => void): THREE.Group {
  const group = new THREE.Group();
  const fields = new Map<number, ReturnType<typeof rockery>>();
  for (const [n, one] of boulders().entries()) {
    const pile = fields.get(one.field) ?? rockery();
    fields.set(one.field, pile);
    const tall = one.size * one.flat * 2.2;
    pile.put(n + 500, [one.size * 1.7, tall, one.size * (1.45 + (n % 5) * 0.08)], [cx + one.x, high(one.x, one.z) + tall * 0.1, one.z], [0, one.turn, 0], { detail: one.size > 1.2 ? 2 : 1 });
    // A large one has shed a piece, which lies against it.
    if (one.size > 1.25) pile.put(n + 900, [one.size * 0.75, one.size * 0.7, one.size * 0.8], [cx + one.x + Math.sin(one.turn) * one.size * 0.95, high(one.x, one.z) + one.size * 0.08, one.z + Math.cos(one.turn) * one.size * 0.95], [0.2, one.turn * 2, 0.1], { detail: 1 });
    if (boulderBlocks(one.size)) stood(one.x, one.z, boulderBlocks(one.size));
  }
  for (const pile of fields.values()) group.add(pile.build());
  return group;
}

/**
 * The rock of Coldkettle that has no house in it (`FROST_BLUFFS`): each a mass of tall slabs standing in each other,
 * kept within its ground. One group a bluff, so that each can fade for the camera by itself.
 */
export function bluffRocks(cx: number, high: (x: number, z: number) => number): { group: THREE.Group; x: number; z: number; r: number }[] {
  return FROST_BLUFFS.map((bluff, nth) => {
    const pile = rockery();
    const [cos, sin, ground] = [Math.cos(bluff.turn), Math.sin(bluff.turn), high(bluff.x, bluff.z)];
    /** A spot of the bluff's own measure in the land's, and a plane of it. */
    const at = (x: number, y: number, z: number): [number, number, number] => [cx + bluff.x + x * cos + z * sin, ground + y, bluff.z - x * sin + z * cos];
    const plane = (x: number, z: number, d: number): Cut => [x * cos + z * sin, 0, -x * sin + z * cos, d];
    const pick = (m: number): number => hash(nth * 31.7 + m * 7.3);
    // Two ranks, as the crag has its steps: a lower one before, the higher behind it, snow on both.
    const count = Math.ceil(bluff.wide / 1.7);
    for (let i = 0; i < count * 2; i++) {
      const [rank, n] = [i < count ? 0 : 1, i % count];
      const [x, z] = [-bluff.wide + ((n + 0.5) * bluff.wide * 2) / count + (pick(i) - 0.5), rank ? -bluff.deep * 0.3 + (pick(i + 10) - 0.5) : bluff.deep * 0.45 + (pick(i + 10) - 0.5)];
      const top = bluff.tall * (rank ? 0.82 + pick(i + 20) * 0.3 : 0.42 + pick(i + 20) * 0.24);
      pile.slab(nth * 100 + i, 2.8 + pick(i + 30) * 1.2, bluff.deep * (rank ? 0.8 : 0.62), top + 1.2, at(x, -1.2, z), {
        turn: bluff.turn + (pick(i + 40) - 0.5) * 1.2,
        tilt: [(pick(i + 50) - 0.5) * 0.24, (pick(i + 60) - 0.5) * 0.24],
        keep: [plane(0, 1, bluff.deep - z), plane(0, -1, bluff.deep + z), plane(-1, 0, bluff.wide + x), plane(1, 0, bluff.wide - x)],
      });
      pile.drift(nth * 100 + 30 + i, [2.4 + pick(i + 30), 0.55 + pick(i + 65) * 0.4, 1.7], at(x, top + 0.05, z - 0.3), pick(i + 68) * 6);
      // Rubble and banked snow at its foot.
      if (!rank) {
        pile.put(nth * 100 + 50 + i, [0.8 + pick(i + 70), 0.7 + pick(i + 80) * 0.7, 0.9 + pick(i + 70) * 0.8], at(x + pick(i + 90) - 0.5, 0.1, bluff.deep + 0.6), [0, pick(i) * 6, 0], { detail: 1 });
        pile.drift(nth * 100 + 70 + i, [2.3 + pick(i + 75), 0.7 + pick(i + 85) * 0.5, 1.4], at(x + pick(i + 95) - 0.5, 0.05, bluff.deep + 0.2), pick(i + 98) * 6);
      }
    }
    return { group: pile.build(), x: cx + bluff.x, z: bluff.z, r: Math.min(bluff.wide, bluff.deep) * 0.9 };
  });
}
