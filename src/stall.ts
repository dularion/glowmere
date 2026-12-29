import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seeded } from './townparts.ts';

/**
 * What lies on a market stall: crates of fruit, loaves, bolts of cloth, jars, herbs. All of one stall's wares are
 * one mesh with a colour at each corner, so a market costs one draw call a stall. A stall stands with its counter
 * across x, its top at `TOP`, and the buyer's side towards -z, where its awning is high.
 */
export type Wares = 'fruit' | 'greens' | 'bread' | 'cloth' | 'pots' | 'herbs';

type Rand = () => number;
type Size = number | [number, number, number];

const TOP = 0.9;
/** The pole between the two front posts, from which things hang. */
const RAIL = { y: 2.14, z: -0.45 };

const BALL = new THREE.IcosahedronGeometry(1, 0);
const ROUND = new THREE.IcosahedronGeometry(1, 1);
const BLOCK = new THREE.BoxGeometry(1, 1, 1);
const ROLL = new THREE.CylinderGeometry(1, 1, 1, 8);
const TUB = new THREE.CylinderGeometry(1, 0.78, 1, 9);
const CONE = new THREE.ConeGeometry(1, 1, 6);
const LOAF = new THREE.SphereGeometry(1, 6, 4);
const RING = new THREE.TorusGeometry(1, 0.3, 5, 9);
const turned = (profile: [number, number][]): THREE.BufferGeometry => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 8);
const JUG = turned([[0, 0], [0.07, 0], [0.115, 0.07], [0.12, 0.15], [0.08, 0.23], [0.05, 0.27], [0.066, 0.31], [0, 0.3]]);
const POT = turned([[0, 0], [0.09, 0], [0.14, 0.07], [0.13, 0.13], [0.1, 0.16], [0.115, 0.185], [0, 0.17]]);
const VASE = turned([[0, 0], [0.05, 0], [0.08, 0.1], [0.06, 0.24], [0.035, 0.33], [0.052, 0.38], [0, 0.37]]);
const BOWL = turned([[0, 0], [0.05, 0], [0.11, 0.05], [0.125, 0.068], [0, 0.04]]);
const SACK = turned([[0, 0], [0.2, 0], [0.27, 0.12], [0.25, 0.3], [0.19, 0.4], [0.22, 0.45], [0, 0.4]]);

const WOOD = ['#7a5a3a', '#8a6844', '#6c4e32'];
const WICKER = '#a38450';
const CLAY = ['#a9583a', '#b8683f', '#3f8186', '#d9cba6', '#3a3f7a', '#8a4a34'];
const CLOTHS = ['#c9c4e8', '#3c7a8a', '#b05a7a', '#c9a25a', '#4a3a7a', '#7a9a5a', '#a8483c'];
const BLOOMS = ['#e87a9a', '#f0a6b8', '#a878e0', '#f0e8d8', '#f0c050', '#7ac8d8'];
const GREENS = ['#5a8a4a', '#6f9a55', '#4f7a3e'];

/** Seen from both sides and lit by its faces, so it does not matter which way round a shape was made. */
const LOOK = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, side: THREE.DoubleSide });
const GLASS = new THREE.MeshStandardMaterial({ color: '#201408', emissive: '#ffc667', emissiveIntensity: 1.7 });

const at = (x: number, y: number, z: number, turn: [number, number, number] = [0, 0, 0], size: Size = 1): THREE.Matrix4 =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), typeof size === 'number' ? new THREE.Vector3(size, size, size) : new THREE.Vector3(...size));
const pick = <T>(rand: Rand, list: T[]): T => list[Math.floor(rand() * list.length) % list.length];
const off = (rand: Rand, by: number): number => (rand() - 0.5) * 2 * by;

/** Collects coloured shapes and makes one mesh of them. */
class Heap {
  private pieces: THREE.BufferGeometry[] = [];
  private frame = new THREE.Matrix4();

  put(shape: THREE.BufferGeometry, colour: string, place: THREE.Matrix4): this {
    const piece = shape.index ? shape.toNonIndexed() : shape.clone();
    for (const name of Object.keys(piece.attributes)) if (name !== 'position' && name !== 'normal') piece.deleteAttribute(name);
    piece.applyMatrix4(this.frame.clone().multiply(place));
    const tint = new THREE.Color(colour);
    const count = piece.attributes.position.count;
    const colours = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) tint.toArray(colours, i * 3);
    piece.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    this.pieces.push(piece);
    return this;
  }

  /** Whatever `fill` puts down lies in a measure of its own: a tipped crate, a basket, the end of a string. */
  within(place: THREE.Matrix4, fill: () => void): void {
    const outer = this.frame;
    this.frame = outer.clone().multiply(place);
    fill();
    this.frame = outer;
  }

  build(): THREE.Mesh {
    return new THREE.Mesh(mergeGeometries(this.pieces), LOOK);
  }
}

/** An open crate on the counter, its back raised on a block so it shows what is in it. `fill` starts on its floor, in its middle. */
function crate(heap: Heap, rand: Rand, x: number, z: number, wide: number, deep: number, fill: () => void, tip = 0.3, wall = 0.1): void {
  const rise = Math.sin(tip) * deep;
  if (tip > 0) heap.put(BLOCK, WOOD[2], at(x, TOP + rise * 0.42, z + deep * 0.36, [0, 0, 0], [wide * 0.8, rise * 0.84, 0.07]));
  heap.within(at(x, TOP + rise / 2 + 0.026, z, [-tip, off(rand, 0.07), 0]), () => {
    const thick = 0.018;
    heap.put(BLOCK, WOOD[0], at(0, thick / 2, 0, [0, 0, 0], [wide, thick, deep]));
    for (const side of [-1, 1]) {
      heap.put(BLOCK, WOOD[1], at(0, wall / 2, side * (deep / 2 - thick / 2), [0, 0, 0], [wide, wall, thick]));
      heap.put(BLOCK, WOOD[0], at(side * (wide / 2 - thick / 2), wall / 2, 0, [0, 0, 0], [thick, wall, deep]));
    }
    fill();
  });
}

/** A round basket filled to the brim. `fill` starts in the middle of the brim. */
function basket(heap: Heap, x: number, y: number, z: number, r: number, tall: number, inside: string, fill: () => void, wall = WICKER): void {
  heap.put(TUB, wall, at(x, y + tall / 2, z, [0, 0, 0], [r, tall, r]));
  heap.put(ROLL, wall, at(x, y + tall, z, [0, 0, 0], [r * 1.05, 0.024, r * 1.05]));
  heap.put(ROLL, inside, at(x, y + tall + 0.012, z, [0, 0, 0], [r * 0.93, 0.02, r * 0.93]));
  heap.within(at(x, y + tall, z), fill);
}

/** A sack on the ground with its mouth open. `fill` starts in its mouth. */
function sack(heap: Heap, rand: Rand, x: number, z: number, size: number, fill: () => void, cloth = '#a8946a'): void {
  heap.put(SACK, cloth, at(x, 0, z, [off(rand, 0.07), rand() * 6, off(rand, 0.07)], [size * (0.9 + rand() * 0.2), size, size * (0.82 + rand() * 0.14)]));
  heap.within(at(x, 0.38 * size, z, [0, 0, 0], size), fill);
}

/** Something on a string from the front rail. `hang` starts at the string's lower end. */
function hung(heap: Heap, x: number, drop: number, hang: () => void): void {
  heap.put(BLOCK, '#3a3026', at(x, RAIL.y - drop / 2, RAIL.z, [0, 0, 0], [0.008, drop, 0.008]));
  heap.within(at(x, RAIL.y - drop, RAIL.z), hang);
}

/** Lays things side by side over a field, none quite in line, and a few more on top of them. */
function strew(rand: Rand, wide: number, deep: number, each: number, lay: (x: number, z: number, up: number) => void, heaped = 0.3): void {
  const cols = Math.max(Math.floor(wide / each), 1), rows = Math.max(Math.floor(deep / each), 1);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) lay(((col + 0.5) / cols - 0.5) * wide + off(rand, each * 0.13), ((row + 0.5) / rows - 0.5) * deep + off(rand, each * 0.13), 0);
  }
  for (let i = 0; i < cols * rows * heaped; i++) lay(off(rand, wide / 2 - each * 0.8), off(rand, deep / 2 - each * 0.8), each * 0.72);
}

/** Piles things into a mound over a round brim, highest in the middle. */
function mound(rand: Rand, r: number, count: number, lay: (x: number, z: number, up: number) => void): void {
  for (let i = 0; i < count; i++) {
    const far = Math.sqrt(rand()) * r, turn = rand() * Math.PI * 2;
    lay(Math.cos(turn) * far, Math.sin(turn) * far, (1 - far / r) * r * 0.4);
  }
}

/** Round things that lie as they fell: apples, plums, turnips. `shape` squashes or stretches them. */
const rounds = (heap: Heap, rand: Rand, r: number, shades: string[], shape: [number, number, number] = [1, 0.92, 1], ball: THREE.BufferGeometry = BALL) => (x: number, z: number, up: number): void => {
  const size = r * (0.88 + rand() * 0.2);
  heap.put(ball, pick(rand, shades), at(x, 0.02 + size * 0.95 + up, z, [rand() * 3, rand() * 3, rand() * 3], [size * shape[0], size * shape[1], size * shape[2]]));
};

/** Things that keep their top up: buns, pumpkins, caps of mushrooms. */
const settled = (heap: Heap, rand: Rand, r: number, shades: string[], flat: number, ball: THREE.BufferGeometry = BALL) => (x: number, z: number, up: number): void => {
  const size = r * (0.88 + rand() * 0.22);
  heap.put(ball, pick(rand, shades), at(x, 0.02 + size * flat + up, z, [off(rand, 0.12), rand() * 6, off(rand, 0.12)], [size, size * flat, size]));
};

/** The cloth over the counter, hanging down a little on the buyer's side. */
function runner(heap: Heap, colour: string, hem: string): void {
  heap.put(BLOCK, colour, at(0, TOP + 0.012, 0, [0, 0, 0], [2.26, 0.024, 1.06]));
  heap.put(BLOCK, colour, at(0, TOP - 0.15, -0.531, [0, 0, 0], [2.26, 0.32, 0.02]));
  heap.put(BLOCK, hem, at(0, TOP - 0.325, -0.533, [0, 0, 0], [2.26, 0.045, 0.022]));
}

const LAYOUTS: Record<Wares, (heap: Heap, rand: Rand) => void> = {
  fruit(heap, rand) {
    runner(heap, '#5d6a4a', '#c9a25a');
    crate(heap, rand, -0.7, -0.14, 0.6, 0.44, () => strew(rand, 0.54, 0.38, 0.108, rounds(heap, rand, 0.062, ['#b3312a', '#c8452c', '#d9a23a', '#9c2a2a']), 0.45));
    crate(heap, rand, -0.02, -0.12, 0.6, 0.44, () => strew(rand, 0.54, 0.38, 0.1, rounds(heap, rand, 0.054, ['#a9b84a', '#c2c058', '#8fa83e'], [0.86, 1.22, 0.86]), 0.45));
    crate(heap, rand, 0.68, -0.15, 0.6, 0.44, () => strew(rand, 0.54, 0.38, 0.078, rounds(heap, rand, 0.043, ['#5a3572', '#6d3f86', '#48295e'], [0.9, 1.1, 0.9]), 0.45));
    basket(heap, -0.66, TOP + 0.024, 0.33, 0.15, 0.09, '#4a1a34', () => mound(rand, 0.13, 30, rounds(heap, rand, 0.03, ['#8a2a5a', '#a8325e', '#6a2048'])));
    basket(heap, -0.1, TOP + 0.024, 0.34, 0.16, 0.1, '#7a5a20', () => mound(rand, 0.13, 11, rounds(heap, rand, 0.058, ['#e0b040', '#d89a30', '#e8c460'])));
    for (const [x, z, r] of [[0.5, 0.31, 0.105], [0.74, 0.35, 0.09], [0.6, 0.12, 0.08]]) settled(heap, rand, r, ['#6f9a4a', '#86ad55', '#5c8a40'], 0.9, ROUND)(x, z, TOP + 0.005);
    basket(heap, -0.82, 0, -0.78, 0.25, 0.3, '#5a1a1a', () => mound(rand, 0.21, 16, rounds(heap, rand, 0.066, ['#b3312a', '#c8452c', '#d9a23a'])));
    sack(heap, rand, 0.84, -0.8, 0.95, () => mound(rand, 0.15, 12, rounds(heap, rand, 0.05, ['#a9b84a', '#c2c058'], [0.86, 1.2, 0.86])));
  },

  greens(heap, rand) {
    runner(heap, '#6a5a3e', '#7a9a5a');
    crate(heap, rand, -0.7, -0.13, 0.62, 0.46, () => strew(rand, 0.56, 0.4, 0.172, settled(heap, rand, 0.092, ['#8fb85a', '#a4c46a', '#7aa24e'], 0.86, ROUND), 0.34));
    // Carrots laid by hand, points to the buyer, their green at the back.
    crate(heap, rand, -0.02, -0.12, 0.6, 0.46, () => {
      for (let layer = 0; layer < 2; layer++) {
        for (let i = 0; i < 8 - layer * 3; i++) {
          const x = (i - (7 - layer * 3) / 2) * 0.066 + off(rand, 0.008), z = off(rand, 0.03) - 0.02, lean = off(rand, 0.18);
          heap.within(at(x, 0.045 + layer * 0.05, z, [0, lean, 0]), () => {
            heap.put(CONE, pick(rand, ['#d8742a', '#c9652a', '#e0843a']), at(0, 0, -0.06, [-Math.PI / 2, 0, 0], [0.03, 0.24, 0.03]));
            heap.put(CONE, pick(rand, GREENS), at(0, 0.01, 0.12, [Math.PI / 2 - 0.25, 0, 0], [0.04, 0.14, 0.04]));
          });
        }
      }
    });
    crate(heap, rand, 0.68, -0.14, 0.6, 0.46, () => strew(rand, 0.54, 0.4, 0.118, (x, z, up) => {
      rounds(heap, rand, 0.055, ['#b85a8a', '#e2d8c8', '#8a3a6a', '#d8c4c8'])(x, z, up);
      if (rand() < 0.45) heap.put(CONE, pick(rand, GREENS), at(x + off(rand, 0.02), 0.13 + up, z + off(rand, 0.02), [off(rand, 0.5), 0, off(rand, 0.5)], [0.03, 0.1, 0.03]));
    }));
    // Leeks in a bundle along the back.
    for (let i = 0; i < 7; i++) {
      heap.within(at(-0.6 + off(rand, 0.02), TOP + 0.05 + (i % 3) * 0.028, 0.3 + (i - 3) * 0.026, [0, off(rand, 0.06), 0]), () => {
        heap.put(ROLL, '#e4e2c8', at(-0.14, 0, 0, [0, 0, Math.PI / 2], [0.02, 0.3, 0.02]));
        heap.put(ROLL, pick(rand, GREENS), at(0.17, 0, 0, [0, 0, Math.PI / 2], [0.026, 0.34, 0.012]));
      });
    }
    // Pale mushrooms, caps up.
    basket(heap, 0.05, TOP + 0.024, 0.33, 0.16, 0.09, '#6a5a44', () => mound(rand, 0.13, 13, settled(heap, rand, 0.05, ['#d8c8a8', '#c8b490', '#e4d8bc'], 0.6)));
    basket(heap, 0.6, TOP + 0.024, 0.32, 0.17, 0.1, '#5a3a20', () => mound(rand, 0.14, 12, rounds(heap, rand, 0.052, ['#b8863a', '#c89848', '#a87430'], [1, 0.8, 1])));
    for (const [x, z, r] of [[-0.86, -0.78, 0.25], [-0.5, -0.98, 0.19], [-0.98, -0.42, 0.16]]) {
      const tone = pick(rand, ['#d0762a', '#c9622a', '#d8922f']);
      heap.put(ROUND, tone, at(x, r * 0.72, z, [off(rand, 0.1), rand() * 6, off(rand, 0.1)], [r, r * 0.72, r]));
      heap.put(ROLL, '#5a6a2e', at(x, r * 1.44 + 0.03, z, [off(rand, 0.3), 0, off(rand, 0.3)], [0.025, 0.09, 0.025]));
    }
    sack(heap, rand, 0.84, -0.8, 1, () => mound(rand, 0.16, 14, rounds(heap, rand, 0.05, ['#a88a5a', '#9a7a4c', '#b89a68'], [1, 0.8, 1.2])));
  },

  bread(heap, rand) {
    runner(heap, '#d8ceb4', '#a8483c');
    // Long loaves, side by side, and two more across them.
    crate(heap, rand, -0.68, -0.13, 0.62, 0.46, () => {
      for (let i = 0; i < 6; i++) heap.put(LOAF, pick(rand, ['#c68a44', '#b8783a', '#d49a52', '#a8662e']), at((i - 2.5) * 0.095 + off(rand, 0.008), 0.065, off(rand, 0.02), [0, off(rand, 0.1), 0], [0.05, 0.045, 0.2]));
      for (const z of [-0.07, 0.09]) heap.put(LOAF, pick(rand, ['#c68a44', '#d49a52']), at(off(rand, 0.05), 0.15, z, [0, Math.PI / 2 + off(rand, 0.25), 0], [0.05, 0.045, 0.21]));
    });
    heap.put(BLOCK, WOOD[1], at(0.02, TOP + 0.036, -0.14, [0, 0.06, 0], [0.62, 0.022, 0.44]));
    for (const [x, z, r] of [[-0.14, -0.2, 0.15], [0.18, -0.24, 0.13], [0.06, 0.0, 0.14]]) settled(heap, rand, r, ['#9a6230', '#b0763a', '#8a5628'], 0.56, LOAF)(x, z, TOP + 0.028);
    basket(heap, 0.72, TOP + 0.024, -0.13, 0.2, 0.11, '#7a5a30', () => mound(rand, 0.17, 14, settled(heap, rand, 0.055, ['#d49a4e', '#c88a40', '#e0aa5c'], 0.72)));
    // Flat breads in a stack, a pie, and honey in jars.
    for (let i = 0; i < 7; i++) heap.put(ROLL, pick(rand, ['#d8b070', '#cfa25e', '#e0bc80']), at(-0.64 + off(rand, 0.012), TOP + 0.036 + i * 0.023, 0.32 + off(rand, 0.012), [0, rand() * 3, 0], [0.13, 0.022, 0.13]));
    heap.put(ROLL, '#a8702e', at(-0.2, TOP + 0.05, 0.32, [0, 0, 0], [0.15, 0.05, 0.15]));
    heap.put(ROLL, '#d8a858', at(-0.2, TOP + 0.08, 0.32, [0, 0.3, 0], [0.128, 0.02, 0.128]));
    for (let i = 0; i < 4; i++) {
      const x = 0.2 + i * 0.13 + off(rand, 0.012), z = 0.33 + off(rand, 0.04);
      heap.put(ROLL, pick(rand, ['#d8961e', '#c8840e', '#e0a52e']), at(x, TOP + 0.07, z, [0, 0, 0], [0.045, 0.09, 0.045]));
      heap.put(ROLL, '#e8dcc0', at(x, TOP + 0.122, z, [0, 0, 0], [0.05, 0.016, 0.05]));
    }
    // Ring breads on strings.
    for (const [x, drop] of [[-0.52, 0.2], [-0.24, 0.3], [0.04, 0.17], [0.32, 0.27], [0.6, 0.21]]) {
      hung(heap, x + off(rand, 0.03), drop, () => heap.put(RING, pick(rand, ['#b8742f', '#c8843c', '#a8662a']), at(0, -0.064, 0, [0, off(rand, 0.5), 0], 0.064)));
    }
    sack(heap, rand, -0.84, -0.8, 1, () => heap.put(ROUND, '#f0ece0', at(0, 0.02, 0, [0, 0, 0], [0.17, 0.07, 0.17])), '#d8d0bc');
    sack(heap, rand, 0.82, -0.82, 0.85, () => heap.put(ROUND, '#f0ece0', at(0, 0.02, 0, [0, 0, 0], [0.17, 0.07, 0.17])), '#cfc6ae');
  },

  cloth(heap, rand) {
    runner(heap, '#3a3550', '#c9c4e8');
    // Bolts of cloth piled along the back.
    for (const [x, long] of [[-0.5, 0.92], [0.5, 0.8]]) {
      for (const [z, up] of [[0.2, 0], [0.36, 0], [0.28, 0.135]]) {
        heap.put(ROLL, pick(rand, CLOTHS), at(x + off(rand, 0.04), TOP + 0.1 + up, z, [0, off(rand, 0.05), Math.PI / 2], [0.078, long * (0.9 + rand() * 0.14), 0.078]));
      }
    }
    // Folded lengths in stacks at the front.
    for (const [x, z, count] of [[-0.72, -0.2, 5], [-0.22, -0.23, 4]]) {
      for (let i = 0; i < count; i++) heap.put(BLOCK, pick(rand, CLOTHS), at(x + off(rand, 0.015), TOP + 0.046 + i * 0.044, z + off(rand, 0.015), [0, off(rand, 0.12), 0], [0.4, 0.042, 0.3]));
    }
    // Spools of ribbon.
    for (let i = 0; i < 6; i++) heap.put(ROLL, pick(rand, BLOOMS), at(0.27 + off(rand, 0.1), TOP + 0.052, -0.26 + off(rand, 0.1), [0, 0, 0], [0.04, 0.055, 0.04]));
    // One length laid out over the counter's edge.
    heap.put(BLOCK, CLOTHS[2], at(0.78, TOP + 0.034, -0.2, [0, 0, 0], [0.46, 0.016, 0.66]));
    heap.put(BLOCK, CLOTHS[2], at(0.78, TOP - 0.22, -0.546, [0, 0, 0], [0.46, 0.52, 0.016]));
    // Lengths hung over the rail.
    for (const x of [-0.62, -0.2, 0.24, 0.62]) {
      const wide = 0.22 + rand() * 0.08, long = 0.3 + rand() * 0.22, colour = pick(rand, CLOTHS);
      heap.within(at(x + off(rand, 0.03), RAIL.y, RAIL.z, [0, off(rand, 0.12), 0]), () => {
        heap.put(BLOCK, colour, at(0, 0.02, 0, [0, 0, 0], [wide, 0.05, 0.08]));
        heap.put(BLOCK, colour, at(0, -long / 2, -0.036, [0.03, 0, 0], [wide, long, 0.014]));
        heap.put(BLOCK, colour, at(0, -long * 0.2, 0.036, [0, 0, 0], [wide, long * 0.4, 0.014]));
      });
    }
    // Rolls standing in a basket on the ground.
    basket(heap, -0.84, 0, -0.78, 0.23, 0.3, '#3a2a20', () => {
      for (let i = 0; i < 6; i++) {
        const turn = (i / 6) * Math.PI * 2 + off(rand, 0.3), far = 0.1 + rand() * 0.04, long = 0.5 + rand() * 0.25;
        heap.put(ROLL, pick(rand, CLOTHS), at(Math.cos(turn) * far, long / 2 - 0.2, Math.sin(turn) * far, [Math.sin(turn) * 0.14, 0, -Math.cos(turn) * 0.14], [0.05, long, 0.05]));
      }
    });
  },

  pots(heap, rand) {
    runner(heap, '#4a3a34', '#3f8186');
    const vessel = (shape: THREE.BufferGeometry, x: number, y: number, z: number, size: number): void => {
      heap.put(shape, pick(rand, CLAY), at(x, y, z, [0, rand() * 6, 0], size));
    };
    const stack = (x: number, y: number, z: number, count: number, size: number): void => {
      const colour = pick(rand, CLAY);
      for (let i = 0; i < count; i++) heap.put(BOWL, colour, at(x + off(rand, 0.006), y + i * 0.03 * size, z + off(rand, 0.006), [0, rand() * 6, 0], size));
    };
    const back: THREE.BufferGeometry[] = [VASE, JUG, JUG, VASE, JUG, POT];
    back.forEach((shape, i) => vessel(shape, -0.88 + i * 0.35 + off(rand, 0.03), TOP + 0.024, 0.3 + off(rand, 0.06), 0.9 + rand() * 0.35));
    for (const x of [-0.82, -0.2, 0.52]) vessel(POT, x + off(rand, 0.03), TOP + 0.024, -0.16 + off(rand, 0.05), 0.85 + rand() * 0.3);
    stack(-0.5, TOP + 0.024, -0.22, 5, 1);
    stack(0.86, TOP + 0.024, -0.2, 4, 1.1);
    // Cups in a huddle.
    for (let i = 0; i < 6; i++) vessel(POT, 0.16 + off(rand, 0.13), TOP + 0.024, -0.24 + off(rand, 0.1), 0.42);
    // Small jugs on strings.
    for (const [x, drop] of [[-0.42, 0.2], [0.08, 0.3], [0.52, 0.16]]) hung(heap, x + off(rand, 0.03), drop, () => vessel(JUG, 0, -0.14, 0, 0.45));
    // The great jars stand on the ground.
    vessel(JUG, -0.86, 0, -0.78, 2.3);
    vessel(POT, 0.84, 0, -0.8, 2);
    stack(0.5, 0, -0.98, 5, 1.6);
  },

  herbs(heap, rand) {
    runner(heap, '#4f4a6a', '#e87a9a');
    const blossom = (x: number, y: number, z: number, r: number, colour = pick(rand, BLOOMS)): void => {
      heap.put(BALL, colour, at(x, y, z, [rand() * 3, rand() * 3, 0], [r, r * 0.8, r]));
    };
    // Flowers in pots along the back, each pot in one colour.
    for (let i = 0; i < 5; i++) {
      const x = -0.84 + i * 0.42 + off(rand, 0.03), z = 0.3 + off(rand, 0.05), colour = pick(rand, BLOOMS);
      heap.put(POT, pick(rand, CLAY.slice(0, 2)), at(x, TOP + 0.024, z, [0, rand() * 6, 0], 0.72));
      heap.put(BALL, pick(rand, GREENS), at(x, TOP + 0.21, z, [rand() * 3, rand() * 3, 0], [0.1, 0.085, 0.1]));
      for (let j = 0; j < 5; j++) blossom(x + off(rand, 0.07), TOP + 0.27 + rand() * 0.04, z + off(rand, 0.07), 0.034, colour);
    }
    // Posies in a tray.
    crate(heap, rand, -0.56, -0.15, 0.72, 0.42, () => strew(rand, 0.64, 0.34, 0.16, (x, z) => {
      const colour = pick(rand, BLOOMS);
      heap.put(CONE, pick(rand, GREENS), at(x, 0.08, z, [Math.PI + off(rand, 0.2), 0, off(rand, 0.2)], [0.045, 0.13, 0.045]));
      for (let j = 0; j < 3; j++) blossom(x + off(rand, 0.035), 0.16 + rand() * 0.02, z + off(rand, 0.035), 0.028, colour);
    }, 0), 0.26, 0.06);
    // Petals by the handful, and little bottles of what is pressed from them.
    basket(heap, 0.26, TOP + 0.024, -0.16, 0.17, 0.09, '#7a2a4a', () => mound(rand, 0.15, 28, rounds(heap, rand, 0.03, ['#e87a9a', '#f0a6b8', '#d85a84'], [1, 0.35, 1])));
    for (let i = 0; i < 5; i++) heap.put(VASE, pick(rand, ['#3f8186', '#6a4a9a', '#58a8a0']), at(0.74 + off(rand, 0.14), TOP + 0.024, -0.2 + off(rand, 0.12), [0, rand() * 6, 0], 0.34));
    // Bunches of herbs drying on the rail.
    for (const [x, drop] of [[-0.6, 0.1], [-0.36, 0.16], [-0.1, 0.08], [0.14, 0.18], [0.4, 0.1], [0.62, 0.15]]) {
      hung(heap, x + off(rand, 0.03), drop, () => {
        const shades = pick(rand, [GREENS, GREENS, ['#8a72c8', '#7a62b8', '#9a86d8'], ['#a89a5a', '#b8a868', '#98884c']]);
        heap.put(ROLL, '#c9b88a', at(0, -0.012, 0, [0, 0, 0], [0.016, 0.03, 0.016]));
        for (let j = 0; j < 5; j++) {
          heap.within(at(0, 0, 0, [off(rand, 0.32), 0, off(rand, 0.32)]), () => heap.put(CONE, pick(rand, shades), at(0, -0.115, 0, [0, rand() * 3, 0], [0.028, 0.23, 0.028])));
        }
      });
    }
    // Tall flowers in pails on the ground.
    for (const [x, z, colours] of [[-0.84, -0.78, BLOOMS], [0.84, -0.8, ['#f0e8d8', '#a878e0']]] as [number, number, string[]][]) {
      basket(heap, x, 0, z, 0.17, 0.3, '#2a3a2a', () => {
        for (let i = 0; i < 8; i++) {
          const long = 0.3 + rand() * 0.3;
          heap.within(at(off(rand, 0.08), 0, off(rand, 0.08), [off(rand, 0.3), 0, off(rand, 0.3)]), () => {
            heap.put(BLOCK, pick(rand, GREENS), at(0, long / 2, 0, [0, 0, 0], [0.012, long, 0.012]));
            blossom(0, long, 0, 0.05, pick(rand, colours));
          });
        }
      }, '#5c5a66');
    }
  },
};

/** A stall's wares, its rail and the lantern that lights them, in the stall's own measure. */
export function wares(sells: Wares, seed: number): THREE.Group {
  const rand = seeded(seed);
  const heap = new Heap();
  heap.put(BLOCK, WOOD[2], at(0, RAIL.y, RAIL.z, [0, 0, 0], [2.2, 0.045, 0.045]));
  LAYOUTS[sells](heap, rand);
  const side = rand() < 0.5 ? -1 : 1;
  const lamp = { x: side * 0.88, y: RAIL.y - 0.24 };
  hung(heap, lamp.x, 0.13, () => {
    heap.put(CONE, '#3a2c20', at(0, -0.025, 0, [0, 0, 0], [0.075, 0.06, 0.075]));
    heap.put(BLOCK, '#3a2c20', at(0, -0.195, 0, [0, 0, 0], [0.11, 0.016, 0.11]));
  });
  const group = new THREE.Group();
  const glass = new THREE.Mesh(BLOCK, GLASS);
  glass.scale.set(0.085, 0.13, 0.085);
  glass.position.set(lamp.x, lamp.y, RAIL.z);
  // Its light stands a little out in front, so what hangs on the rail is lit from the buyer's side.
  const light = new THREE.PointLight('#ffc070', 2.4, 6.5, 2);
  light.position.set(lamp.x * 0.6, lamp.y - 0.12, RAIL.z - 0.3);
  group.add(heap.build(), glass, light);
  return group;
}
