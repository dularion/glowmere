import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beast } from './beasts.ts';
import { Gait, type Beat } from './gait.ts';
import { plant, skinOver, type Joint, type Paint, type Ring } from './loft.ts';
import { steady } from './steady.ts';

export interface OrcLook {
  /** The hide: the orcs of Glowmere are ash grey. */
  skin: string;
  /** War paint: streaks down the brow, slashes over one cheek and a mark on one shoulder. */
  paint: string;
  eyes: string;
  /** 'axe': a hand axe in the right fist and a round hide shield on the left forearm. 'spear': a thrower of short spears (it shoots): one in the fist, two more in a quiver on its back. 'maul': a two-handed maul. */
  arms: 'axe' | 'spear' | 'maul';
  /** The warchief: a helm of bone with two horns, a pelt over the shoulders, trophies at the belt, built heavier. */
  chief?: boolean;
  size?: number;
}

/** The measure an orc is built in against the world's: at size 1 it stands a little taller than a player's figure. */
const STATURE = 0.94;

type Key = [at: number, x: number, y: number, z: number];

const frac = (v: number): number => v - Math.floor(v);
const ease = (t: number): number => {
  const c = Math.min(Math.max(t, 0), 1);
  return c * c * (3 - 2 * c);
};
/** From 0 at `from` to 1 at `to`, eased. */
const span = (v: number, from: number, to: number): number => ease((v - from) / (to - from));
/** Where a row of moments has got to at `t`: eased from each to the next. */
function along(keys: Key[], t: number, out: THREE.Vector3): THREE.Vector3 {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [a, b] = [keys[i], keys[i + 1]];
  const s = ease((t - a[0]) / (b[0] - a[0]));
  return out.set(a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s, a[3] + (b[3] - a[3]) * s);
}

/**
 * How a blow goes, as rows of moments from its beginning (0) to its end (1), all told as places and directions in
 * the orc's own measure while it stands at rest: where the weapon fist is, where its elbow points, where the haft
 * points (from the fist towards the weapon's head) and where the edge looks.
 */
interface Blow {
  hand: Key[];
  pole: Key[];
  haft: Key[];
  edge: Key[];
}

const CHOP: Blow = {
  hand: [[0, -0.46, 0.95, 0.14], [0.14, -0.4, 1.5, 0.3], [0.4, -0.36, 2.0, -0.04], [0.48, -0.32, 1.9, 0.38], [0.56, -0.14, 1.26, 0.62], [0.76, -0.24, 1.14, 0.46], [1, -0.46, 0.95, 0.14]],
  pole: [[0, -0.8, -0.3, -0.4], [0.4, -0.7, 0.35, 0.6], [0.56, -0.8, -0.5, -0.2], [1, -0.8, -0.3, -0.4]],
  haft: [[0, 0, 0.3, 1], [0.14, 0, 0.9, 0.45], [0.4, 0.1, 0.75, -0.65], [0.48, 0.05, 0.9, 0.4], [0.56, 0.1, -0.45, 0.9], [0.76, 0.05, -0.3, 1], [1, 0, 0.3, 1]],
  edge: [[0, 0, -1, 0.3], [0.14, 0, -0.45, 0.9], [0.4, 0, 0.65, 0.75], [0.48, 0, -0.4, 0.9], [0.56, 0, -0.9, -0.45], [0.76, 0, -1, -0.3], [1, 0, -1, 0.3]],
};
/** The throw: drawn back, flung, followed through, and then the hand goes over the shoulder for the next spear. */
const THROW: Blow = {
  hand: [[0, -0.44, 1.9, -0.1], [0.3, -0.47, 1.88, -0.24], [0.45, -0.2, 1.82, 0.62], [0.62, 0.0, 1.3, 0.5], [0.8, -0.2, 1.93, -0.1], [1, -0.46, 0.95, 0.14]],
  pole: [[0, -0.9, -0.25, -0.4], [0.45, -0.8, -0.4, 0], [0.62, -0.8, -0.5, -0.2], [0.8, -0.7, 0.2, 0.6], [1, -0.8, -0.3, -0.4]],
  haft: [[0, 0.04, 0.12, 1], [0.3, 0.04, 0.2, 1], [0.45, 0.02, 0.36, 1], [0.62, 0, -0.4, 0.9], [0.8, -0.1, 1, -0.3], [1, 0, 1, 0.1]],
  edge: [[0, 1, 0, 0], [1, 1, 0, 0]],
};
/** The maul: off the shoulder, up over the head in both hands, and down. */
const SMASH: Blow = {
  hand: [[0, -0.3, 1.3, 0.3], [0.16, -0.3, 1.52, 0.26], [0.4, -0.16, 2.08, 0.02], [0.49, -0.12, 1.95, 0.4], [0.58, -0.08, 1.32, 0.72], [0.8, -0.12, 1.25, 0.62], [1, -0.3, 1.3, 0.3]],
  pole: [[0, -0.8, -0.5, -0.2], [0.4, -0.75, 0.2, 0.6], [0.58, -0.8, -0.5, -0.1], [1, -0.8, -0.5, -0.2]],
  haft: [[0, -0.05, 0.75, -0.66], [0.16, -0.1, 0.9, -0.4], [0.4, 0.05, 0.5, -0.87], [0.49, 0, 0.95, 0.3], [0.58, 0, 0.05, 1], [0.8, 0, -0.18, 1], [1, -0.05, 0.75, -0.66]],
  edge: [[0, 0, 0.66, 0.75], [0.4, 0, 0.87, 0.5], [0.49, 0, -0.3, 0.95], [0.58, 0, -1, 0.05], [1, 0, 0.66, 0.75]],
};

/**
 * An orc of Glowmere as one skin over a skeleton: ash grey, broad and a touch stooped, with a heavy jaw and two
 * short tusks, pointed ears, a black mane with two bound braids, amber eyes under a shelf of brow and rust-red
 * war paint, as the people's painted face shows them (public/peoples/orc.webp). It is a raider who lives off a
 * ruined land: a laced girdle, patched breeches, wrapped forearms and shins, heavy boots, a strap across the
 * chest, a fur collar, and iron only where it found some.
 *
 * Skin, hair, hide, wood and bone are one skin (src/loft.ts) and all its iron a second one on the same bones, so
 * an orc is three draw calls with its eyes. What it carries hangs on a bone of its own in the right fist and is
 * turned to where each moment of a blow wants it; the arms follow their fists by a two-bone reach.
 */
export function orc(look: OrcLook): Beast {
  const chief = !!look.chief;
  /** How much broader the chief is built. */
  const B = chief ? 1.1 : 1;
  const skin = new THREE.Color(look.skin);
  const pale = skin.clone().lerp(new THREE.Color('#cfc8b6'), 0.26);
  const lip = skin.clone().lerp(new THREE.Color('#4a2f30'), 0.55);
  const war = new THREE.Color(look.paint);
  const hair = new THREE.Color('#17140f');
  const leather = new THREE.Color('#4f3b2b');
  const worn = new THREE.Color('#34271d');
  const patch = new THREE.Color('#6e553a');
  const rawhide = new THREE.Color('#8c785a');
  const fur = new THREE.Color('#3b3128');
  const furTip = new THREE.Color('#75644e');
  const ivory = new THREE.Color('#e8dfc4');
  const wood = new THREE.Color('#5e4731');
  const cloth = new THREE.Color('#7d7362');
  const stone = new THREE.Color('#6c6b66');
  const steel = new THREE.Color('#8f949c');
  const shade = new THREE.Color();
  // No two points of the hide have quite the same tone.
  let points = 0;
  const fleck = (): number => 0.91 + frac(Math.sin(++points * 12.9898) * 43758.5453) * 0.18;
  const tone = (colour: THREE.Color, by = 1): THREE.Color => shade.copy(colour).multiplyScalar(by * fleck());
  const of = (colour: THREE.Color, by = 1): Paint => () => tone(colour, by);
  /** Skin that is darker underneath or behind, as if less light got there: `round` is 1 on the lit side. */
  const flesh: Paint = (round) => tone(skin, 0.78 + 0.22 * THREE.MathUtils.smoothstep(round, -0.9, 0.3));
  /** A painter that knows which corner round the ring it is at: 0 at +x, a quarter of `seg` in front or on top. */
  const cornered = (seg: number, rings: number, fn: (k: number, ring: number, round: number) => THREE.Color): Paint => {
    let n = 0;
    return (round, ring) => {
      const k = n < seg * rings ? n % seg : -1;
      n++;
      return fn(k, ring, round);
    };
  };

  // Bones: where each joint lies, and the joint it hangs on. Front is +z; its left is +x.
  const HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4, JAW = 5, APRON = 6, TAIL = 7;
  const joints: Joint[] = [[0, 1.02, 0, -1], [0, 1.2, 0.01, HIPS], [0, 1.44, 0.03, SPINE], [0, 1.7, 0.06, CHEST], [0, 1.81, 0.09, NECK], [0, 1.845, 0.1, HEAD], [0, 1.06, 0.18, HIPS], [0, 1.05, -0.16, HIPS]];
  const matte = skinOver(joints);
  const iron = skinOver(joints);
  const { loft } = matte;
  /** Where the shoulder joints lie to either side. */
  const sx = 0.37 * B;
  /** How far before or behind the middle something lies on a chest of this build. */
  const dz = (z: number): number => 0.03 + (z - 0.03) * B;

  const arms = [1, -1].map((side) => {
    const [shoulder, elbow, hand] = [joints.length, joints.length + 1, joints.length + 2];
    const at = (out: number): number => side * (sx + out);
    joints.push([at(0), 1.63, 0.03, CHEST], [at(0.06), 1.28, 0.02, shoulder], [at(0.08), 0.99, 0.09, elbow]);
    // The arm, from where it leaves the chest to the wrist: a heavy upper arm, a forearm thickest below the elbow.
    // Its lower half is wound in strips of cloth.
    const wound = (ring: number): boolean => ring >= 6;
    loft([[at(-0.04), 1.665, 0.03, 0.105 * B, 0.11 * B, CHEST, shoulder, 0.5], [at(0.02), 1.57, 0.03, 0.1 * B, 0.105 * B, shoulder], [at(0.04), 1.46, 0.036, 0.098 * B, 0.108 * B, shoulder], [at(0.052), 1.36, 0.03, 0.078 * B, 0.085 * B, shoulder], [at(0.06), 1.28, 0.02, 0.068 * B, 0.07 * B, shoulder, elbow, 0.5], [at(0.066), 1.21, 0.034, 0.083 * B, 0.087 * B, elbow], [at(0.069), 1.16, 0.045, 0.08 * B, 0.083 * B, elbow], [at(0.072), 1.11, 0.057, 0.074 * B, 0.076 * B, elbow], [at(0.075), 1.06, 0.07, 0.065 * B, 0.066 * B, elbow], [at(0.08), 1.0, 0.088, 0.052 * B, 0.05 * B, elbow, hand, 0.5]],
      'y', (round, ring) => (wound(ring) ? tone(cloth, ring % 2 ? 0.68 : 1.04) : flesh(round, ring)), 10);
    // The ball of the shoulder. The right one carries the mark of the war paint.
    loft([[at(0), 1.715, 0.03, 0.07 * B, 0.085 * B, CHEST, shoulder, 0.5], [at(0.05), 1.66, 0.03, 0.105 * B, 0.118 * B, shoulder], [at(0.07), 1.57, 0.03, 0.086 * B, 0.1 * B, shoulder], [at(0.066), 1.48, 0.03, 0.04 * B, 0.05 * B, shoulder]],
      'y', cornered(10, 4, (k, ring, round) => (side < 0 && (ring === 1 || ring === 2) && (k === 4 || k === 5 || k === 6) ? tone(war) : flesh(round, ring))), 10);
    // The swell of the upper arm in front.
    loft([[at(0.035), 1.54, 0.08, 0.05 * B, 0.046 * B, shoulder], [at(0.04), 1.46, 0.094, 0.058 * B, 0.054 * B, shoulder], [at(0.05), 1.38, 0.082, 0.038 * B, 0.034 * B, shoulder]], 'y', flesh, 7);
    // The fist: a block of knuckles, the fingers rolled under it, the thumb laid across in front.
    const fx = at(0.082);
    loft([[fx, 0.98, 0.092, 0.05, 0.045, hand], [fx, 0.93, 0.1, 0.063, 0.058, hand], [fx, 0.87, 0.103, 0.065, 0.06, hand], [fx, 0.83, 0.1, 0.05, 0.047, hand]], 'y', (round) => tone(skin, 0.82 + 0.16 * round), 8);
    loft([[fx + side * 0.022, 0.85, 0.045, 0.036, 0.04, hand], [fx + side * 0.024, 0.846, 0.075, 0.03, 0.034, hand], [fx + side * 0.024, 0.846, 0.1, 0.036, 0.04, hand], [fx + side * 0.024, 0.846, 0.125, 0.03, 0.034, hand], [fx + side * 0.022, 0.85, 0.152, 0.034, 0.038, hand]], 'z', (round) => tone(skin, 0.74 + 0.2 * round), 6);
    loft([[fx - side * 0.02, 0.94, 0.15, 0.022, 0.024, hand], [fx - side * 0.012, 0.895, 0.166, 0.021, 0.022, hand], [fx, 0.86, 0.166, 0.013, 0.014, hand]], 'y', of(pale, 0.9), 6);
    return { side, shoulder, elbow, hand, upper: new THREE.Vector3(), fore: new THREE.Vector3(), fist: new THREE.Vector3(fx - at(0.08), 0.905 - 0.99, 0.1 - 0.09) };
  });
  const [left, right] = arms;
  // What it carries turns in the right fist on a bone of its own.
  const WEAPON = joints.length;
  const fist: [number, number, number] = [-(sx + 0.082), 0.905, 0.1];
  joints.push([...fist, right.hand]);

  const legs = [1, -1].map((side) => {
    const [hip, knee, foot] = [joints.length, joints.length + 1, joints.length + 2];
    const x = side * 0.185;
    joints.push([side * 0.165, 0.98, 0, HIPS], [x, 0.55, 0.04, hip], [x, 0.12, -0.01, knee]);
    // Thigh in patched breeches, a knee, and a shin wound in cloth down into the boot.
    loft([[side * 0.14, 1.0, 0, 0.14, 0.15, HIPS, hip, 0.5], [side * 0.165, 0.87, 0.012, 0.125, 0.14, hip], [side * 0.178, 0.71, 0.03, 0.105, 0.118, hip], [x, 0.56, 0.045, 0.082, 0.088, hip, knee, 0.5], [x, 0.46, 0.014, 0.087, 0.1, knee], [x, 0.4, 0.006, 0.084, 0.098, knee], [x, 0.34, 0, 0.076, 0.088, knee], [x, 0.28, -0.003, 0.068, 0.078, knee], [x, 0.22, -0.006, 0.064, 0.072, knee], [x, 0.15, -0.008, 0.062, 0.07, knee, foot, 0.5]],
      'y', cornered(10, 10, (k, ring, round) => {
        if (ring >= 4) return tone(cloth, ring % 2 ? 0.66 : 1.04);
        if (side > 0 && ring === 1 && k >= 1 && k <= 4) return tone(patch);
        if (side < 0 && ring === 2 && k >= 3 && k <= 6) return tone(patch, 0.9);
        return tone(worn, 0.86 + 0.14 * Math.max(round, 0));
      }), 10);
    // A leather cap over the knee.
    loft([[x, 0.555, 0.1, 0.064, 0.072, hip, knee, 0.5], [x, 0.555, 0.138, 0.05, 0.056, hip, knee, 0.5], [x, 0.555, 0.152, 0.02, 0.022, hip, knee, 0.5]], 'z', of(leather), 7);
    iron.loft([[x, 0.555, 0.15, 0.019, 0.019, hip, knee, 0.5], [x, 0.555, 0.166, 0.01, 0.01, hip, knee, 0.5]], 'z', of(steel, 0.9), 6);
    // The boot: heel, a broad forefoot, a blunt toe, and a roll of fur round its top.
    loft([[x, 0.07, -0.118, 0.056, 0.062, foot], [x, 0.088, -0.02, 0.072, 0.088, foot], [x * 1.03, 0.062, 0.1, 0.086, 0.06, foot], [x * 1.03, 0.047, 0.2, 0.08, 0.046, foot], [x * 1.03, 0.036, 0.262, 0.05, 0.03, foot]], 'z', (round, ring) => tone(ring > 2 ? leather : worn, round < -0.6 ? 0.6 : 1), 8);
    loft([[x, 0.225, -0.005, 0.08, 0.09, knee], [x, 0.195, -0.006, 0.092, 0.102, knee], [x, 0.16, -0.008, 0.078, 0.088, knee]], 'y', (_round, ring) => tone(ring === 1 ? furTip : fur), 9);
    loft([[x, 0.02, -0.128, 0.06, 0.021, foot], [x * 1.03, 0.02, 0.1, 0.093, 0.021, foot], [x * 1.03, 0.018, 0.2, 0.087, 0.019, foot], [x * 1.03, 0.017, 0.27, 0.054, 0.017, foot]], 'z', of(worn, 0.6), 6);
    loft([[x * 1.03 - 0.092, 0.062, 0.075, 0.022, 0.012, foot], [x * 1.03 - 0.056, 0.116, 0.075, 0.024, 0.012, foot], [x * 1.03, 0.138, 0.075, 0.024, 0.012, foot], [x * 1.03 + 0.056, 0.116, 0.075, 0.024, 0.012, foot], [x * 1.03 + 0.092, 0.062, 0.075, 0.022, 0.012, foot]], 'x', of(patch, 1.05), 5);
    iron.loft([[x * 1.03 + side * 0.03, 0.128, 0.064, 0.02, 0.02, foot], [x * 1.03 + side * 0.03, 0.142, 0.064, 0.012, 0.012, foot]], 'y', of(steel, 0.8), 5);
    // The legs step in turn: there are only the two.
    const beat: Beat = side > 0 ? { walk: 0, trot: 0 } : { walk: 0.5, trot: 0.5 };
    return { side, hip, knee, foot, beat };
  });

  // The trunk, from the fork to the root of the neck: breeches, a laced girdle to the ribs, and above it the bare
  // grey chest.
  loft([[0, 0.9, 0, 0.16, 0.125, HIPS], [0, 1.0, 0, 0.235, 0.17, HIPS], [0, 1.11, 0.008, 0.232 * B, 0.175 * B, HIPS, SPINE, 0.5], [0, 1.23, 0.025, 0.24 * B, 0.2 * B, SPINE], [0, 1.315, 0.03, 0.262 * B, 0.204 * B, SPINE, CHEST, 0.3], [0, 1.325, 0.03, 0.258 * B, 0.199 * B, SPINE, CHEST, 0.35], [0, 1.39, 0.03, 0.275 * B, 0.2 * B, SPINE, CHEST, 0.6], [0, 1.49, 0.03, 0.305 * B, 0.2 * B, CHEST], [0, 1.6, 0.03, 0.285 * B, 0.178 * B, CHEST], [0, 1.68, 0.035, 0.2 * B, 0.135 * B, CHEST], [0, 1.73, 0.045, 0.115, 0.1, CHEST]],
    'y', cornered(16, 11, (k, ring, round) => {
      if (ring < 2) return tone(worn);
      if (ring < 5) return k === 4 ? tone(rawhide, ring % 2 ? 1.1 : 0.85) : tone(leather, (ring === 4 ? 1.15 : 0.85) + 0.15 * Math.max(round, 0));
      return tone(skin, 0.8 + 0.2 * THREE.MathUtils.smoothstep(round, -0.9, 0.5)).lerp(pale, ring === 6 && round > 0.6 ? 0.2 : 0);
    }), 16);
  // The two slabs of the chest.
  for (const s of [1, -1]) {
    loft([[s * 0.15 * B, 1.545, dz(0.1), 0.15 * B, 0.1, CHEST], [s * 0.15 * B, 1.54, dz(0.196), 0.142 * B, 0.092, CHEST], [s * 0.148 * B, 1.538, dz(0.222), 0.11 * B, 0.066, CHEST], [s * 0.146 * B, 1.537, dz(0.229), 0.05 * B, 0.03, CHEST]], 'z', (round, ring) => tone(skin, (ring > 1 ? 0.97 : 0.8) + (ring > 1 ? 0 : 0.17) * THREE.MathUtils.smoothstep(round, -0.9, 0.2)), 10);
  }
  // A strap from the left shoulder down to the right side, in front and behind, with three toggles of bone down
  // the front of the girdle.
  loft([[-0.262 * B, 1.345, 0.03, 0.014, 0.05, CHEST, SPINE, 0.5], [-0.215 * B, 1.385, dz(0.155), 0.04, 0.03, CHEST, SPINE, 0.3], [-0.13 * B, 1.43, dz(0.222), 0.05, 0.012, CHEST], [0.03 * B, 1.52, dz(0.236), 0.05, 0.012, CHEST], [0.15 * B, 1.61, dz(0.208), 0.05, 0.012, CHEST], [0.2 * B, 1.7, dz(0.13), 0.048, 0.014, CHEST], [0.2 * B, 1.74, 0.03, 0.046, 0.016, CHEST]], 'y', (_round, ring) => tone(leather, ring % 2 ? 0.95 : 0.8), 6);
  loft([[-0.262 * B, 1.345, 0.01, 0.014, 0.05, CHEST, SPINE, 0.5], [-0.215 * B, 1.39, dz(-0.125), 0.04, 0.03, CHEST, SPINE, 0.3], [-0.12 * B, 1.455, dz(-0.215), 0.05, 0.012, CHEST], [0, 1.53, dz(-0.248), 0.05, 0.012, CHEST], [0.1 * B, 1.6, dz(-0.25), 0.05, 0.012, CHEST], [0.17 * B, 1.665, dz(-0.2), 0.05, 0.014, CHEST], [0.2 * B, 1.72, dz(-0.11), 0.048, 0.02, CHEST], [0.2 * B, 1.745, 0, 0.046, 0.016, CHEST]], 'y', (_round, ring) => tone(leather, ring % 2 ? 0.95 : 0.8), 6);
  for (const y of [1.15, 1.21, 1.27]) loft([[-0.024, y, 0.2 * B, 0.011, 0.011, SPINE], [0.024, y + 0.006, 0.2 * B + 0.012, 0.011, 0.011, SPINE]], 'x', of(ivory, 0.95), 5);
  // The shoulder blades, the broad of the back, and the muscle that runs from the neck out to both shoulders.
  for (const s of [1, -1]) loft([[s * 0.17 * B, 1.58, dz(-0.09), 0.11 * B, 0.1, CHEST], [s * 0.17 * B, 1.57, dz(-0.16), 0.09 * B, 0.085, CHEST], [s * 0.165 * B, 1.565, dz(-0.178), 0.04 * B, 0.04, CHEST]], 'z', (round, ring) => tone(skin, ring ? 0.86 : 0.78 + 0.12 * round), 8);
  loft([[-0.27 * B, 1.53, dz(-0.1), 0.085, 0.13, CHEST], [0, 1.55, dz(-0.135), 0.095, 0.16, CHEST], [0.27 * B, 1.53, dz(-0.1), 0.085, 0.13, CHEST]], 'x', flesh, 8);
  loft([[-sx, 1.675, 0.02, 0.085, 0.04, CHEST], [-0.19, 1.725, 0.02, 0.1, 0.055, CHEST], [0, 1.75, 0.03, 0.105, 0.055, CHEST], [0.19, 1.725, 0.02, 0.1, 0.055, CHEST], [sx, 1.675, 0.02, 0.085, 0.04, CHEST]], 'x', flesh, 8);
  // The belt, with a pouch on the left hip and a knife in its sheath on the right.
  loft([[0, 1.062, 0.004, 0.248 * B, 0.186 * B, HIPS], [0, 1.1, 0.006, 0.258 * B, 0.198 * B, HIPS], [0, 1.142, 0.009, 0.25 * B, 0.19 * B, HIPS]], 'y', of(worn, 1.25), 16);
  iron.loft([[0, 1.1, 0.19 * B, 0.05, 0.042, HIPS], [0, 1.1, 0.204 * B + 0.006, 0.04, 0.032, HIPS], [0, 1.1, 0.204 * B + 0.014, 0.016, 0.014, HIPS]], 'z', of(steel, 0.8), 6);
  loft([[0.17 * B, 1.07, 0.16 * B, 0.056, 0.04, HIPS], [0.176 * B, 1.0, 0.168 * B, 0.066, 0.05, HIPS], [0.176 * B, 0.948, 0.166 * B, 0.05, 0.038, HIPS]], 'y', (round, ring) => tone(ring ? rawhide : patch, 0.85 + 0.15 * round), 8);
  loft([[0.176 * B, 1.03, 0.218 * B, 0.012, 0.012, HIPS], [0.176 * B, 1.03, 0.234 * B, 0.008, 0.008, HIPS]], 'z', of(ivory), 5);
  loft([[-0.225 * B, 1.09, 0.105 * B, 0.027, 0.02, HIPS], [-0.24 * B, 0.98, 0.085 * B, 0.022, 0.016, HIPS], [-0.255 * B, 0.88, 0.062 * B, 0.009, 0.008, HIPS]], 'y', of(leather, 1.1), 6);
  loft([[-0.222 * B, 1.1, 0.107 * B, 0.017, 0.017, HIPS], [-0.212 * B, 1.17, 0.12 * B, 0.015, 0.015, HIPS], [-0.207 * B, 1.2, 0.126 * B, 0.02, 0.02, HIPS], [-0.205 * B, 1.215, 0.128 * B, 0.01, 0.01, HIPS]], 'y', (_round, ring) => (ring > 1 ? tone(ivory) : tone(wood)), 6);
  // A strip of iron scales hangs from the belt in front and a flap of hide behind; each swings on its own bone.
  iron.loft([[0, 1.07, 0.196 * B, 0.066, 0.013, APRON], [0, 1.01, 0.2 * B, 0.068, 0.013, APRON], [0, 0.95, 0.202 * B, 0.066, 0.012, APRON], [0, 0.89, 0.202 * B, 0.06, 0.012, APRON], [0, 0.83, 0.2 * B, 0.05, 0.011, APRON], [0, 0.79, 0.198 * B, 0.03, 0.008, APRON]], 'y', (_round, ring) => tone(steel, ring % 2 ? 0.38 : 0.58), 8);
  loft([[0, 1.06, -0.178 * B, 0.13, 0.014, TAIL], [0, 0.9, -0.195 * B, 0.125, 0.013, TAIL], [0, 0.76, -0.195 * B, 0.1, 0.011, TAIL], [0, 0.68, -0.19 * B, 0.05, 0.008, TAIL]], 'y', (_round, ring) => tone(ring > 1 ? fur : leather, 1.05), 8);

  // The neck, thick as a thigh, carried forward.
  loft([[0, 1.64, 0.035, 0.125 * B, 0.115 * B, CHEST], [0, 1.715, 0.06, 0.1, 0.1, CHEST, NECK, 0.5], [0, 1.79, 0.085, 0.092, 0.096, NECK, HEAD, 0.5], [0, 1.86, 0.09, 0.085, 0.09, HEAD]], 'y', flesh, 10);
  // The skull, from its back to the upper lip: wide at the temples, a short blunt muzzle.
  const SKULL: Ring[] = [[0, 1.925, -0.045, 0.07, 0.075, HEAD], [0, 1.935, 0.02, 0.118, 0.115, HEAD], [0, 1.93, 0.09, 0.13, 0.125, HEAD], [0, 1.915, 0.16, 0.125, 0.118, HEAD], [0, 1.895, 0.215, 0.108, 0.1, HEAD], [0, 1.875, 0.255, 0.085, 0.07, HEAD], [0, 1.865, 0.282, 0.06, 0.045, HEAD]];
  loft(SKULL, 'z', (round, ring) => (ring > 4 && round < -0.2 ? tone(lip) : tone(skin, 0.8 + 0.2 * THREE.MathUtils.smoothstep(round, -0.9, 0.2))), 14);
  /** A spot on the skull's skin: `z` from back to front, `t` round it (a quarter turn is the top, 0 its left side), lifted `off` clear of it. */
  const onSkull = (z: number, t: number, off: number): [number, number, number] => {
    let i = 0;
    while (i < SKULL.length - 2 && z > SKULL[i + 1][2]) i++;
    const [a, b] = [SKULL[i], SKULL[i + 1]];
    const s = (z - a[2]) / (b[2] - a[2]);
    const mix = (n: 0 | 1 | 3 | 4): number => a[n] + (b[n] - a[n]) * s;
    return [Math.cos(t) * (mix(3) + off), mix(1) + Math.sin(t) * (mix(4) + off), z];
  };
  // War paint, laid on as thin strips that follow the skull: three streaks down the right of the brow, two
  // slashes over the left cheek and a short one under the right eye.
  const streak = (run: [z: number, t: number][], wide: number): void => {
    const steep = Math.abs(Math.cos(run[0][1]));
    loft(run.map(([z, t], at): Ring => [...onSkull(z, t, 0.004), (at === 0 || at === run.length - 1 ? 0.5 : 1) * THREE.MathUtils.lerp(wide, 0.004, steep), (at === 0 || at === run.length - 1 ? 0.5 : 1) * THREE.MathUtils.lerp(0.004, wide, steep), HEAD]), 'z', of(war), 4);
  };
  if (!chief) {
    streak([[0.15, 1.7], [0.19, 1.72], [0.225, 1.75], [0.25, 1.8]], 0.014);
    streak([[0.13, 2.0], [0.18, 2.02], [0.215, 2.05], [0.238, 2.1]], 0.016);
    streak([[0.15, 2.32], [0.19, 2.34], [0.222, 2.38]], 0.013);
  }
  streak([[0.13, 0.16], [0.18, -0.08], [0.225, -0.3], [0.25, -0.46]], 0.014);
  streak([[0.15, -0.14], [0.2, -0.36], [0.236, -0.56]], 0.012);
  streak([[0.19, 3.3], [0.225, 3.44], [0.248, 3.58]], 0.011);
  // The brow: a shelf of bone over the eyes, drawn down in the middle.
  loft([[-0.105, 1.944, 0.206, 0.018, 0.016, HEAD], [-0.062, 1.954, 0.246, 0.032, 0.028, HEAD], [0, 1.94, 0.262, 0.03, 0.03, HEAD], [0.062, 1.954, 0.246, 0.032, 0.028, HEAD], [0.105, 1.944, 0.206, 0.018, 0.016, HEAD]], 'x', (round) => tone(skin, round < -0.3 ? 0.5 : 0.92), 7);
  // A broad short nose.
  loft([[0, 1.905, 0.238, 0.03, 0.04, HEAD], [0, 1.886, 0.288, 0.043, 0.036, HEAD], [0, 1.877, 0.318, 0.037, 0.027, HEAD], [0, 1.873, 0.334, 0.016, 0.013, HEAD]], 'z', (round) => tone(skin, round < -0.5 ? 0.6 : 0.95), 8);
  // The lower jaw, heavier and wider than the muzzle above it, with a tusk at each corner of the mouth.
  loft([[0, 1.83, 0.08, 0.1, 0.045, JAW], [0, 1.805, 0.15, 0.12, 0.055, JAW], [0, 1.796, 0.22, 0.113, 0.055, JAW], [0, 1.8, 0.275, 0.082, 0.046, JAW], [0, 1.806, 0.302, 0.046, 0.028, JAW]], 'z', (round, ring) => (ring > 1 && round > 0.55 ? tone(lip, 0.85) : tone(skin, 0.76 + 0.2 * THREE.MathUtils.smoothstep(round, -0.9, 0.3))), 12);
  for (const s of [1, -1]) {
    loft([[s * 0.064, 1.83, 0.268, 0.018, 0.018, JAW], [s * 0.069, 1.872, 0.284, 0.012, 0.012, JAW], [s * 0.071, 1.906, 0.283, 0.002, 0.002, JAW]], 'y', (_round, ring) => tone(ivory, ring ? 1 : 0.8), 6);
    // The cheekbone.
    loft([[s * 0.086, 1.893, 0.18, 0.034, 0.03, HEAD], [s * 0.089, 1.889, 0.234, 0.03, 0.027, HEAD], [s * 0.082, 1.886, 0.258, 0.012, 0.012, HEAD]], 'z', flesh, 6);
    // An ear that stands out and back, long and pointed.
    loft([[s * 0.108, 1.925, 0.09, 0.044, 0.05, HEAD], [s * 0.158, 1.972, 0.05, 0.034, 0.04, HEAD], [s * 0.196, 2.04, -0.005, 0.004, 0.006, HEAD]], 'x', (round) => (round > 0.2 ? tone(pale, 0.95) : tone(skin, 0.85)), 6);
    // A braid before each ear, down to the collarbone, bound twice in iron.
    loft([[s * 0.118, 1.9, 0.13, 0.02, 0.021, HEAD], [s * 0.136, 1.8, 0.14, 0.023, 0.023, HEAD], [s * 0.152, 1.7, 0.158, 0.021, 0.021, HEAD, CHEST, 0.5], [s * 0.158, 1.6, 0.19 * B, 0.017, 0.017, CHEST], [s * 0.158, 1.545, 0.2 * B, 0.006, 0.006, CHEST]], 'y', (_round, ring) => tone(hair, ring % 2 ? 1.5 : 1), 6);
    iron.loft([[s * 0.134, 1.815, 0.139, 0.028, 0.028, HEAD], [s * 0.138, 1.785, 0.141, 0.028, 0.028, HEAD]], 'y', of(steel, 0.8), 6);
    iron.loft([[s * 0.156, 1.63, 0.18 * B, 0.024, 0.024, CHEST], [s * 0.158, 1.602, 0.19 * B, 0.024, 0.024, CHEST]], 'y', of(steel, 0.8), 6);
  }
  // A ring through the left ear.
  iron.loft([[0.158, 1.93, 0.062, 0.012, 0.017, HEAD], [0.167, 1.93, 0.062, 0.012, 0.017, HEAD]], 'x', of(steel), 6);
  // The mane: black, swept back from the brow and down between the shoulders, where it ends in rags.
  const locks = (round: number, ring: number): THREE.Color => tone(hair, round > 0.4 ? 1.7 : ring % 2 ? 1.25 : 1);
  if (chief) {
    // A helm of old bone over the skull in place of the hair on top, a ridge of teeth along it and a horn from each temple.
    // Its brow carries the streaks of war paint that the helm hides.
    loft([[0, 1.992, 0.228, 0.088, 0.046, HEAD], [0, 1.99, 0.15, 0.134, 0.092, HEAD], [0, 1.98, 0.06, 0.142, 0.102, HEAD], [0, 1.96, -0.02, 0.13, 0.102, HEAD], [0, 1.93, -0.075, 0.09, 0.086, HEAD]],
      'z', cornered(12, 5, (k, ring, round) => (ring < 2 && (k === 2 || k === 4) ? tone(war) : tone(ivory, (round < -0.2 ? 0.62 : 0.86) - (ring % 2) * 0.08))), 12);
    for (const [z, tall] of [[0.2, 0.05], [0.13, 0.075], [0.05, 0.085], [-0.03, 0.065]]) loft([[0, 2.07 + (z > 0.15 ? -0.04 : 0), z, 0.016, 0.022, HEAD], [0, 2.07 + (z > 0.15 ? -0.04 : 0) + tall, z - 0.015, 0.002, 0.003, HEAD]], 'y', of(ivory, 0.8), 5);
    for (const s of [1, -1]) {
      loft([[s * 0.12, 2.0, 0.08, 0.046, 0.046, HEAD], [s * 0.2, 2.05, 0.085, 0.04, 0.04, HEAD], [s * 0.262, 2.13, 0.11, 0.03, 0.03, HEAD], [s * 0.288, 2.22, 0.155, 0.019, 0.019, HEAD], [s * 0.284, 2.3, 0.21, 0.003, 0.003, HEAD]], 'y', (round, ring) => tone(ring % 2 ? ivory : rawhide, 0.75 + 0.2 * Math.max(round, 0)), 7);
      iron.loft([[s * 0.128, 2.004, 0.08, 0.052, 0.052, HEAD], [s * 0.16, 2.024, 0.082, 0.05, 0.05, HEAD]], 'y', of(steel, 0.7), 7);
    }
  } else {
    loft([[0, 2.0, 0.168, 0.066, 0.04, HEAD], [0, 1.99, 0.12, 0.118, 0.082, HEAD], [0, 1.976, 0.06, 0.13, 0.096, HEAD], [0, 1.956, -0.02, 0.122, 0.1, HEAD], [0, 1.92, -0.076, 0.086, 0.09, HEAD]], 'z', locks, 12);
    // Loose strands stand up off the crown.
    for (const [x, y, z, lean] of [[0.05, 2.05, 0.1, 0.7], [-0.06, 2.055, 0.04, 0.9], [0.02, 2.05, -0.03, 1.2], [-0.03, 2.06, 0.13, 0.5], [0.08, 2.03, 0.02, 1.0]]) {
      loft([[x, y, z, 0.022, 0.02, HEAD], [x * 1.3, y + 0.05 * Math.cos(lean), z - 0.05 * Math.sin(lean), 0.014, 0.012, HEAD], [x * 1.6, y + 0.085 * Math.cos(lean), z - 0.1 * Math.sin(lean), 0.002, 0.002, HEAD]], 'y', of(hair, 1.3), 5);
    }
  }
  loft([[0, 1.95, -0.06, 0.118, 0.075, HEAD], [0, 1.84, -0.095, 0.138, 0.075, HEAD, NECK, 0.5], [0, 1.73, -0.14, 0.15, 0.07, NECK, CHEST, 0.6], [0, 1.62, -0.215 * B, 0.14, 0.055, CHEST], [0, 1.52, -0.24 * B, 0.1, 0.035, CHEST]], 'y', locks, 10);
  for (const [x, low, wide] of [[-0.085, 1.4, 0.04], [0.005, 1.33, 0.05], [0.09, 1.42, 0.038]]) loft([[x, 1.56, -0.235 * B, wide, 0.028, CHEST], [x * 1.08, (1.56 + low) / 2, -0.262 * B, wide * 0.75, 0.022, CHEST], [x * 1.12, low, -0.255 * B, 0.004, 0.004, CHEST]], 'y', (round) => tone(hair, round < -0.3 ? 1.6 : 1.1), 6);

  // Round the neck: a studded collar under a ruff of fur. The chief wears a whole pelt over the shoulders instead.
  /** A lock of fur that hangs from (x, y, z), a little away from the middle (`mx`, `mz`) of what it grows on. */
  const tuft = (x: number, y: number, z: number, long: number, bone: number, other?: number, share?: number, mx = 0, mz = 0): void => {
    const far = Math.hypot(x - mx, z - mz) || 1;
    const [ox, oz] = [((x - mx) / far) * long, ((z - mz) / far) * long];
    loft([[x, y, z, 0.046, 0.046, bone, other, share], [x + ox * 0.35, y - long * 0.6, z + oz * 0.35, 0.03, 0.03, bone, other, share], [x + ox * 0.45, y - long * 1.25, z + oz * 0.45, 0.003, 0.003, bone, other, share]], 'y', (_round, ring) => tone(ring ? furTip : fur), 3);
  };
  if (chief) {
    // A whole pelt: a thick ruff round the neck, a shaggy cap over each shoulder that goes half the way with its arm,
    // and the rest hanging down the back to the belt, where it ends in rags.
    const shag = (round: number, ring: number): THREE.Color => tone(ring % 2 ? furTip : fur, 0.75 + 0.4 * frac(ring * 0.37 + round * 3.1));
    loft([[0, 1.6, 0.03, 0.37, 0.215, CHEST], [0, 1.68, 0.04, 0.35, 0.215, CHEST], [0, 1.74, 0.045, 0.25, 0.18, CHEST], [0, 1.785, 0.05, 0.16, 0.135, CHEST]], 'y', shag, 12);
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * Math.PI * 2 + 0.3;
      tuft(Math.cos(t) * 0.35, 1.62, 0.032 + Math.sin(t) * 0.205, 0.06 + frac(i * 0.61) * 0.03, CHEST);
    }
    for (const arm of arms) {
      const [p, q, mx] = [arm.shoulder, 0.3, arm.side * (sx + 0.07)];
      loft([[mx, 1.5, 0.03, 0.15, 0.165, CHEST, p, q], [mx, 1.6, 0.03, 0.166, 0.178, CHEST, p, q], [arm.side * (sx + 0.05), 1.69, 0.03, 0.15, 0.162, CHEST, p, q], [arm.side * sx, 1.75, 0.03, 0.09, 0.1, CHEST, p, q], [arm.side * (sx - 0.03), 1.778, 0.03, 0.03, 0.035, CHEST, p, q]], 'y', shag, 10);
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2 + 0.5;
        tuft(mx + Math.cos(t) * 0.15, 1.51 + frac(i * 0.37) * 0.03, 0.03 + Math.sin(t) * 0.165, 0.07 + frac(i * 0.61) * 0.04, CHEST, p, q, mx, 0.03);
      }
    }
    loft([[0, 1.69, -0.17, 0.3, 0.05, CHEST], [0, 1.6, -0.262, 0.34, 0.05, CHEST], [0, 1.4, -0.272, 0.34, 0.04, CHEST, SPINE, 0.5], [0, 1.2, -0.262, 0.28, 0.03, SPINE], [0, 1.08, -0.25, 0.2, 0.022, SPINE, HIPS, 0.5]], 'y', shag, 10);
    for (const [x, low, wide] of [[-0.15, 0.94, 0.06], [-0.03, 0.86, 0.075], [0.12, 0.92, 0.065]]) loft([[x, 1.1, -0.252, wide, 0.02, SPINE, HIPS, 0.5], [x * 1.05, (1.1 + low) / 2, -0.262, wide * 0.7, 0.016, HIPS], [x * 1.1, low, -0.255, 0.004, 0.004, HIPS]], 'y', shag, 5);
    // Trophies on a cord at the left hip: tusks that were someone else's.
    for (let i = 0; i < 4; i++) loft([[0.23 * B - i * 0.012, 1.06, 0.1 * B - i * 0.045, 0.014, 0.014, HIPS], [0.24 * B - i * 0.012, 0.99 - (i % 2) * 0.02, 0.1 * B - i * 0.045, 0.011, 0.011, HIPS], [0.25 * B - i * 0.012, 0.93 - (i % 2) * 0.02, 0.105 * B - i * 0.045, 0.002, 0.002, HIPS]], 'y', of(ivory, 0.92), 4);
  } else {
    loft([[0, 1.655, 0.04, 0.205, 0.15, CHEST], [0, 1.705, 0.045, 0.2, 0.152, CHEST], [0, 1.748, 0.05, 0.135, 0.118, CHEST]], 'y', (_round, ring) => tone(ring === 1 ? furTip : fur), 12);
    for (let i = 0; i < 10; i++) {
      const t = (i / 10) * Math.PI * 2 + 0.3;
      tuft(Math.cos(t) * 0.185, 1.67, 0.042 + Math.sin(t) * 0.135, 0.04 + frac(i * 0.61) * 0.025, CHEST);
    }
    // A plate of leather on the left shoulder, rimmed in iron, with a spike; it goes half the way with the arm.
    const [p, q] = [left.shoulder, 0.55];
    loft([[sx + 0.068, 1.6, 0.03, 0.13, 0.142, CHEST, p, q], [sx + 0.06, 1.68, 0.03, 0.136, 0.144, CHEST, p, q], [sx + 0.03, 1.742, 0.03, 0.1, 0.112, CHEST, p, q], [sx, 1.778, 0.03, 0.03, 0.036, CHEST, p, q]], 'y', (_round, ring) => tone(ring % 2 ? leather : patch, 0.95), 10);
    iron.loft([[sx + 0.07, 1.592, 0.03, 0.137, 0.149, CHEST, p, q], [sx + 0.068, 1.624, 0.03, 0.14, 0.151, CHEST, p, q]], 'y', of(steel, 0.75), 10);
    iron.loft([[sx + 0.1, 1.725, 0.03, 0.03, 0.03, CHEST, p, q], [sx + 0.135, 1.775, 0.03, 0.016, 0.016, CHEST, p, q], [sx + 0.17, 1.83, 0.03, 0.002, 0.002, CHEST, p, q]], 'y', of(steel), 6);
  }
  // Two plates of scavenged iron riveted over the heart.
  iron.loft([[0.115 * B, 1.575, dz(0.226), 0.074, 0.06, CHEST], [0.115 * B, 1.575, dz(0.252), 0.06, 0.047, CHEST]], 'z', (round) => tone(steel, round > 0 ? 0.85 : 0.6), 7);
  iron.loft([[0.03 * B, 1.5, dz(0.236), 0.062, 0.05, CHEST], [0.03 * B, 1.5, dz(0.26), 0.05, 0.038, CHEST]], 'z', (round) => tone(steel, round > 0 ? 0.7 : 0.52), 7);
  // A cuff of leather on the weapon arm.
  loft([[-(sx + 0.069), 1.15, 0.047, 0.092 * B, 0.094 * B, right.elbow], [-(sx + 0.075), 1.05, 0.073, 0.074 * B, 0.074 * B, right.elbow]], 'y', of(leather, 1.1), 9);

  // What it fights with, built standing upright in the right fist: the haft runs up, the edge looks forward.
  const [wx, wy, wz] = fist;
  const haft = (from: number, to: number, thick: number): void => loft([[wx, wy + from, wz, thick, thick, WEAPON], [wx, wy + (from + to) / 2, wz, thick * 0.9, thick * 0.9, WEAPON], [wx, wy + to, wz, thick, thick, WEAPON]], 'y', (round) => tone(wood, 0.85 + 0.15 * round), 6);
  const grip = (from: number, to: number, thick: number): void => loft([[wx, wy + from, wz, thick, thick, WEAPON], [wx, wy + to, wz, thick, thick, WEAPON]], 'y', of(worn, 1.3), 6);
  /** A leaf of iron on the end of a shaft that ends at (x, y, z); `lx` and `lz` say how far the shaft leans for every metre it rises. */
  const leaf = (x: number, y: number, z: number, bone: number, lx = 0, lz = 0): void => iron.loft([[x, y, z, 0.013, 0.015, bone], [x + lx * 0.08, y + 0.08, z + lz * 0.08, 0.007, 0.042, bone], [x + lx * 0.26, y + 0.26, z + lz * 0.26, 0.001, 0.002, bone]], 'y', (round) => tone(steel, 0.75 + 0.25 * Math.abs(round)), 6);
  if (look.arms === 'axe') {
    haft(-0.16, 0.52, 0.021);
    grip(-0.075, 0.075, 0.025);
    loft([[wx, wy - 0.185, wz, 0.027, 0.027, WEAPON], [wx, wy - 0.155, wz, 0.021, 0.021, WEAPON]], 'y', of(ivory, 0.9), 6);
    // A bearded blade: narrow where it grips the haft, flaring down and out to the edge.
    const hy = wy + 0.44;
    iron.loft([[wx, hy, wz - 0.07, 0.012, 0.028, WEAPON], [wx, hy, wz, 0.028, 0.052, WEAPON], [wx, hy - 0.014, wz + 0.085, 0.013, 0.07, WEAPON], [wx, hy - 0.042, wz + 0.175, 0.006, 0.128, WEAPON], [wx, hy - 0.05, wz + 0.21, 0.0012, 0.148, WEAPON]], 'z', (_round, ring) => tone(steel, ring > 3 ? 1.25 : ring > 2 ? 0.9 : 0.66), 8);
    // The shield on the left forearm: hide stretched over a wooden round, a boss of iron, three claws of paint.
    const [cx, cy, cz] = [sx + 0.176, 1.12, 0.05];
    loft([[cx, cy, cz, 0.275, 0.275, left.elbow], [cx + 0.014, cy, cz, 0.305, 0.305, left.elbow], [cx + 0.032, cy, cz, 0.288, 0.288, left.elbow], [cx + 0.054, cy, cz, 0.17, 0.17, left.elbow], [cx + 0.062, cy, cz, 0.07, 0.07, left.elbow]],
      'x', cornered(16, 5, (k, ring) => {
        if (ring < 2) return tone(wood, ring ? 1 : 0.7);
        if ((k === 2 || k === 5 || k === 8) && ring < 4) return tone(war, 0.95);
        return tone(rawhide, ring === 2 ? 0.86 : 1.02);
      }), 16);
    iron.loft([[cx + 0.056, cy, cz, 0.09, 0.09, left.elbow], [cx + 0.084, cy, cz, 0.064, 0.064, left.elbow], [cx + 0.1, cy, cz, 0.014, 0.014, left.elbow]], 'x', (_round, ring) => tone(steel, ring ? 0.95 : 0.65), 8);
  } else if (look.arms === 'spear') {
    haft(-0.52, 0.62, 0.015);
    grip(0.52, 0.61, 0.021);
    leaf(wx, wy + 0.6, wz, WEAPON);
    // The quiver on its back, mouth over the right shoulder, with two more spears in it.
    const slant = (y: number): [number, number, number] => [0.12 - (y - 1.22) * 0.62, y, -0.29 * B - (y - 1.22) * 0.02];
    loft([[...slant(1.22), 0.05, 0.045, CHEST], [...slant(1.3), 0.066, 0.056, CHEST], [...slant(1.48), 0.07, 0.06, CHEST], [...slant(1.49), 0.076, 0.066, CHEST], [...slant(1.52), 0.076, 0.066, CHEST], [...slant(1.53), 0.072, 0.062, CHEST], [...slant(1.67), 0.076, 0.064, CHEST], [...slant(1.71), 0.086, 0.074, CHEST]], 'y', (_round, ring) => tone(ring === 7 ? furTip : ring === 3 || ring === 4 ? worn : leather, ring < 2 ? 0.8 : 1.15), 8);
    for (const [off, top] of [[-0.022, 2.12], [0.024, 2.04]]) {
      const [bx, by, bz] = slant(1.3), [tx, ty, tz] = slant(top);
      loft([[bx + off, by, bz, 0.014, 0.014, CHEST], [tx + off, ty, tz, 0.014, 0.014, CHEST]], 'y', of(wood, 0.95), 5);
      leaf(tx + off, ty - 0.01, tz, CHEST, -0.62, -0.06);
    }
  } else {
    haft(-0.34, 1.0, 0.027);
    grip(-0.09, 0.09, 0.031);
    grip(0.34, 0.5, 0.031);
    // A drum of stone on the haft's end, held in two bands of iron, a spike on top and a cap on the butt.
    const hy = wy + 0.96;
    loft([[wx, hy, wz - 0.2, 0.075, 0.075, WEAPON], [wx, hy, wz - 0.18, 0.108, 0.108, WEAPON], [wx, hy, wz + 0.18, 0.108, 0.108, WEAPON], [wx, hy, wz + 0.2, 0.075, 0.075, WEAPON]], 'z', (round, ring) => tone(stone, (ring === 0 || ring === 3 ? 1.2 : 0.85) + 0.12 * round), 8);
    for (const z of [-0.1, 0.1]) iron.loft([[wx, hy, wz + z - 0.028, 0.116, 0.116, WEAPON], [wx, hy, wz + z + 0.028, 0.116, 0.116, WEAPON]], 'z', of(steel, 0.7), 8);
    iron.loft([[wx, hy + 0.1, wz, 0.034, 0.034, WEAPON], [wx, hy + 0.15, wz, 0.02, 0.02, WEAPON], [wx, hy + 0.21, wz, 0.002, 0.002, WEAPON]], 'y', of(steel), 6);
    iron.loft([[wx, wy - 0.37, wz, 0.02, 0.02, WEAPON], [wx, wy - 0.33, wz, 0.034, 0.034, WEAPON]], 'y', of(steel, 0.7), 6);
  }

  // The skin is rounded; the iron keeps its facets.
  const { body, bones } = matte.build(false);
  // A head a little large for its body, as its people's are.
  bones[HEAD].scale.setScalar(1.08);
  // All its iron is a second skin on the same bones.
  const forged = iron.build().body;
  const metal = new THREE.SkinnedMesh(forged.geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.4, flatShading: true, side: THREE.DoubleSide }));
  (forged.material as THREE.Material).dispose();
  metal.bind(body.skeleton, body.bindMatrix);
  steady(metal);
  metal.frustumCulled = false;
  // The eyes glow a little under the brow: amber, with a dark middle. They are no part of the skin, which cannot shine.
  const bead = new THREE.SphereGeometry(0.025, 8, 6).rotateX(Math.PI / 2);
  const iris = new THREE.Color(look.eyes);
  const gaze: number[] = [];
  for (let i = 0; i < bead.attributes.position.count; i++) {
    const z = bead.attributes.position.getZ(i) / 0.025;
    shade.copy(iris).multiplyScalar(z > 0.95 ? 0.08 : z > 0.3 ? 1 : 0.35);
    gaze.push(shade.r, shade.g, shade.b);
  }
  bead.setAttribute('color', new THREE.Float32BufferAttribute(gaze, 3));
  const eyes = new THREE.Mesh(mergeGeometries([1, -1].map((s) => bead.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(s * 0.22).setPosition(s * 0.057, 0.112, 0.15)))), new THREE.MeshBasicMaterial({ vertexColors: true }));
  bead.dispose();
  bones[HEAD].add(eyes);

  const group = new THREE.Group();
  group.add(body, metal);
  const scale = (look.size ?? 1) * STATURE;
  group.scale.setScalar(scale);
  const wrapper = new THREE.Group();
  wrapper.add(group);

  const hipsAt = bones[HIPS].position.clone();
  const chestAt = new THREE.Vector3(joints[CHEST][0], joints[CHEST][1], joints[CHEST][2]);
  for (const arm of arms) {
    arm.upper.copy(bones[arm.elbow].position);
    arm.fore.copy(bones[arm.hand].position).add(arm.fist);
  }
  // Its legs go by how fast it is going: a heavy walk, a loping run (src/gait.ts).
  const gait = new Gait(0.98 * scale, 2.1, [0.3, 0.5]);
  const blow = look.arms === 'axe' ? CHOP : look.arms === 'spear' ? THROW : SMASH;
  /** How far the throwing arm is drawn back while its prey is in its sights. */
  let cock = 0;
  const [want, carried, first, second] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
  const [to, dir, perp, bend, onward] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const [nx, ny, nz, at, pole, hafted, edged, other] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const basis = new THREE.Matrix4();
  /**
   * Brings an arm's fist to `target` by turning shoulder and elbow, the elbow kept towards `towards`. Both are told
   * as the chest sees them. `much` below 1 only goes that share of the way from how the arm is held already.
   */
  const reachFor = (arm: (typeof arms)[number], target: THREE.Vector3, towards: THREE.Vector3, much: number): void => {
    if (much <= 0) return;
    const [l1, l2] = [arm.upper.length(), arm.fore.length()];
    to.copy(target).sub(bones[arm.shoulder].position);
    const far = THREE.MathUtils.clamp(to.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.004);
    dir.copy(to).normalize();
    const near = (l1 * l1 - l2 * l2 + far * far) / (2 * far);
    perp.copy(towards).addScaledVector(dir, -towards.dot(dir)).normalize();
    bend.copy(dir).multiplyScalar(near).addScaledVector(perp, Math.sqrt(Math.max(l1 * l1 - near * near, 0)));
    first.setFromUnitVectors(onward.copy(arm.upper).normalize(), perp.copy(bend).normalize());
    // What is left for the forearm, as the turned upper arm sees it.
    to.copy(dir).multiplyScalar(far).sub(bend).normalize().applyQuaternion(carried.copy(first).invert());
    second.setFromUnitVectors(onward.copy(arm.fore).normalize(), to);
    bones[arm.shoulder].quaternion.slerp(first, much);
    bones[arm.elbow].quaternion.slerp(second, much);
    bones[arm.hand].quaternion.slerp(carried.identity(), much);
  };
  /**
   * Holds an arm so that its upper arm points along `upper`, its forearm along `fore`, and the forearm's outer side
   * (where a shield is strapped on) looks along `out`: all as the chest sees them.
   */
  const brace = (arm: (typeof arms)[number], upper: THREE.Vector3, fore: THREE.Vector3, out: THREE.Vector3, much: number): void => {
    if (much <= 0) return;
    first.setFromUnitVectors(onward.copy(arm.upper).normalize(), dir.copy(upper).normalize());
    ny.copy(fore).normalize().negate();
    nx.copy(out).addScaledVector(ny, -out.dot(ny)).normalize().multiplyScalar(arm.side);
    nz.crossVectors(nx, ny);
    // The forearm does not hang quite straight down at rest: that much is taken out first.
    want.setFromRotationMatrix(basis.makeBasis(nx, ny, nz)).multiply(second.setFromUnitVectors(onward.copy(arm.fore).normalize(), dir.set(0, -1, 0)));
    second.copy(first).invert().multiply(want);
    bones[arm.shoulder].quaternion.slerp(first, much);
    bones[arm.elbow].quaternion.slerp(second, much);
  };
  /** Where an arm's fist is now, as the chest sees it. */
  const fistOf = (arm: (typeof arms)[number], out: THREE.Vector3): THREE.Vector3 =>
    out.copy(arm.fist).applyQuaternion(bones[arm.hand].quaternion).add(bones[arm.hand].position).applyQuaternion(bones[arm.elbow].quaternion).add(bones[arm.elbow].position).applyQuaternion(bones[arm.shoulder].quaternion).add(bones[arm.shoulder].position);
  /** Turns what the right fist holds so that its haft points along `up` and its edge looks along `front`, both as the chest sees them. */
  const hold = (up: THREE.Vector3, front: THREE.Vector3): void => {
    ny.copy(up).normalize();
    nz.copy(front).addScaledVector(ny, -front.dot(ny)).normalize();
    nx.crossVectors(ny, nz);
    want.setFromRotationMatrix(basis.makeBasis(nx, ny, nz));
    carried.copy(bones[right.shoulder].quaternion).multiply(bones[right.elbow].quaternion).multiply(bones[right.hand].quaternion).invert();
    bones[WEAPON].quaternion.copy(carried).multiply(want);
  };

  return {
    group: wrapper,
    // It walks by itself: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed, aim }) {
      const step = gait.at(time, moving ? speed ?? 1.1 : 0);
      const { going, run } = gait;
      const a = attack;
      cock += ((aim && a === 0 ? 1 : 0) - cock) * Math.min(step * 7, 1);
      const idle = 1 - going;
      const roll = Math.sin(gait.strides * Math.PI * 2);
      const breath = Math.sin(time * 1.6);
      // Standing, it shifts its weight from one foot to the other and looks about.
      const sway = Math.sin(time * 0.55) * 0.028 * idle;
      const gazing = (Math.sin(time * 0.45) * 0.45 + Math.sin(time * 1.3 + 1) * 0.08) * idle;
      // A blow: how far the arm has left its rest, how far it is raised, and how far the blow has fallen.
      const busy = a > 0 ? span(a, 0, 0.12) * (1 - span(a, 0.84, 1)) : 0;
      const up = a > 0 ? span(a, 0.02, 0.4) * (1 - span(a, 0.4, 0.56)) : 0;
      const hit = a > 0.4 ? span(a, 0.4, 0.56) * (1 - span(a, 0.62, 1)) : 0;
      // A spear: wound up before the throw, and flung.
      const coil = look.arms === 'spear' ? (a > 0 ? Math.max(cock, span(a, 0, 0.15)) * (1 - span(a, 0.3, 0.45)) : cock) : 0;
      const fling = look.arms === 'spear' && a > 0 ? span(a, 0.3, 0.45) * (1 - span(a, 0.5, 0.8)) : 0;
      let lean = 0.07 + going * 0.05 + run * 0.14;
      let twist = -roll * 0.1 * going;
      let dip = 0;
      if (look.arms === 'axe') {
        lean += hit * 0.38 - up * 0.12;
        twist += hit * 0.34 - up * 0.36;
        dip = hit * 0.05;
      } else if (look.arms === 'spear') {
        lean += fling * 0.32 - coil * 0.08;
        twist += fling * 0.5 - coil * 0.52;
      } else {
        lean += hit * 0.6 - up * 0.2;
        twist += -up * 0.12;
        dip = hit * 0.13;
      }
      bones[HIPS].position.set(sway + roll * 0.03 * going, hipsAt.y + breath * 0.005 - (0.012 + run * 0.03) * going * (0.5 + 0.5 * gait.pulse) - dip - hurt * 0.05, hit * 0.06 - hurt * 0.08);
      bones[HIPS].rotation.set(lean * 0.15, roll * 0.1 * going + twist * 0.2, -roll * 0.04 * going - sway * 0.9);
      bones[SPINE].rotation.set(lean * 0.5 - hurt * 0.2, twist * 0.4, sway * 0.7 + roll * 0.03 * going);
      bones[CHEST].rotation.set(lean * 0.35 - hurt * 0.12, twist * 0.4, 0);
      bones[CHEST].scale.set(1 + breath * 0.012, 1, 1 + breath * 0.024);
      // The head keeps looking where it is going, whatever the back does.
      bones[NECK].rotation.set(-lean * 0.45 - hurt * 0.1, gazing * 0.4 - twist * 0.4, 0);
      bones[HEAD].rotation.set(-lean * 0.3 - hurt * 0.28 + hit * 0.12 + Math.sin(time * 0.8 + 2) * 0.03 * idle, gazing * 0.6 - twist * 0.4 + roll * 0.04 * going, -sway * 1.2);
      bones[JAW].rotation.x = 0.03 + Math.max(Math.sin(time * 1.6), 0) * 0.035 + up * 0.14 + hit * 0.3 + fling * 0.25 + hurt * 0.26;

      let forward = 0, backward = 0;
      for (const leg of legs) {
        const stride = gait.limb(leg.beat, 0);
        const lift = stride.lift;
        const reach = -stride.reach * gait.swing;
        // It stands with its knees a little bent and its feet turned out; a planted foot stays where it is while the hips sway over it.
        const thigh = reach - lift * 0.5 - 0.11 - dip * 1.6;
        const knee = 0.22 + lift * 1.15 + dip * 3.2;
        bones[leg.hip].rotation.set(thigh, leg.side * 0.13, leg.side * 0.03 - sway / 0.86);
        bones[leg.knee].rotation.x = knee;
        bones[leg.foot].rotation.x = -thigh - knee + lift * 0.4 - lean * 0.15;
        // The hip is shifted so that a foot on the ground stays on it and a lifted one clears it.
        plant(bones, joints, leg.hip, leg.foot, [0, -0.12, 0.05], 0.1 * lift);
        forward = Math.max(forward, -thigh);
        backward = Math.max(backward, thigh);
      }
      // What hangs from the belt gives way to the thighs.
      bones[APRON].rotation.x = -Math.max(forward - 0.2, 0) * 0.9 - lean * 0.3;
      bones[TAIL].rotation.x = Math.max(backward - 0.1, 0) * 0.8 + run * 0.2 + hit * 0.2;

      // The arms hang and swing against the legs.
      const swing = roll * going;
      for (const arm of arms) {
        const s = arm.side;
        bones[arm.shoulder].rotation.set(-s * swing * (0.32 + run * 0.2) - 0.04 - run * 0.1 - hurt * 0.15, 0, s * (0.04 + hurt * 0.14 + Math.max(breath, 0) * 0.01));
        bones[arm.elbow].rotation.set(-0.3 - Math.max(-s * swing, 0) * 0.35 - run * 0.5 - hurt * 0.3, 0, 0);
        bones[arm.hand].rotation.set(0, 0, 0);
      }
      bones[WEAPON].scale.setScalar(1);
      if (look.arms === 'axe') {
        // The shield arm: at rest the shield hangs at its side; in a blow it comes up before the body.
        bones[left.shoulder].rotation.x -= 0.1;
        bones[left.shoulder].rotation.z += 0.08;
        bones[left.elbow].rotation.x = -0.6;
        brace(left, other.set(0.3, -0.6, 0.75), at.set(-0.6, 0.45, 0.55), pole.set(0.3, 0.1, 1), Math.max(busy, hurt * 0.45));
        if (a > 0) reachFor(right, along(blow.hand, a, at).sub(chestAt), along(blow.pole, a, pole), busy);
        hold(along(blow.haft, a, hafted), along(blow.edge, a, edged));
      } else if (look.arms === 'spear') {
        // The free arm points at the prey while the other is drawn back, and sweeps back as the spear goes.
        const points = coil * (1 - fling);
        bones[left.shoulder].rotation.x += -points * 1.2 + fling * 0.7;
        bones[left.shoulder].rotation.z += points * 0.1;
        bones[left.elbow].rotation.x = THREE.MathUtils.lerp(bones[left.elbow].rotation.x, -0.25, points);
        // The spear is carried upright; aimed, it lies level beside the head.
        bones[right.elbow].rotation.x -= 0.35 * (1 - going);
        const much = a > 0 ? Math.max(cock, span(a, 0, 0.12)) * (1 - span(a, 0.86, 1) * (1 - cock)) : cock;
        reachFor(right, along(blow.hand, a, at).sub(chestAt), along(blow.pole, a, pole), much);
        along(blow.haft, a, hafted).normalize();
        hold(other.set(0, 1, 0.12).lerp(hafted, much), along(blow.edge, a, edged));
        // The thrown spear is gone from the fist until the hand has been to the quiver.
        if (a > 0.45 && a < 0.8) bones[WEAPON].scale.setScalar(0.001);
      } else {
        // The maul rides on the right shoulder; for a blow the left hand takes the haft as well.
        at.set(blow.hand[0][1], blow.hand[0][2] + breath * 0.006, blow.hand[0][3]);
        if (a > 0) along(blow.hand, a, at);
        reachFor(right, at.sub(chestAt), along(blow.pole, a, pole), 1);
        along(blow.haft, a, hafted).normalize();
        hold(hafted, along(blow.edge, a, edged));
        const both = a > 0 ? span(a, 0.04, 0.2) * (1 - span(a, 0.84, 1)) : 0;
        reachFor(left, fistOf(right, other).addScaledVector(hafted, 0.42), pole.set(0.7, -0.4, 0.3 + up), both);
      }
    },
  };
}
