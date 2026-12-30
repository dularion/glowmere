import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beast } from './beasts.ts';
import { skinOver, type Joint, type Paint, type Ring } from './loft.ts';

export interface GorillaLook {
  coat: string;
  /** The saddle of pale fur across the back of a grown male. */
  saddle: string;
  /** The bare skin of face, chest, hands and feet. */
  skin: string;
  eyes: string;
  size?: number;
}

/** How many gorillas there are so far: each keeps its own time, so two never move as one. */
let gorillas = 0;

/** How far before and behind where it stands a hand or a foot is set down and taken up, at a walk and in a bound. */
const STEP: [walk: number, run: number] = [0.27, 0.42];
/** The share of a stride a hand or a foot is on the ground, at a walk and in a bound. */
const PLANTED: [walk: number, run: number] = [0.62, 0.45];
/** The most strides a gorilla of size 1 takes in a second; a larger one takes fewer. */
const MOST = 2.4;
/** The shape below is drawn a little larger than life: this brings it to 1.1 m at the shoulder and 1.7 m reared up. */
const BUILD = 0.94;
/** How far the trunk is tipped back when it stands up on its legs, in radians. */
const REARED = 1.02;
/** Every eight seconds it shows itself: when in those eight it is up, in seconds. */
const SHOW = { every: 8, from: 4.4, to: 7 };
const { smoothstep, lerp } = THREE.MathUtils;

/** An arm or a leg: three bones in a row (upper piece, lower piece, hand or foot), bent by where its end is to be. */
interface Limb {
  root: number;
  /** The bones between the body and this limb, from the hips on. */
  chain: number[];
  /** Where its root joint lies within the bone it hangs on. */
  at: THREE.Vector3;
  /** How long its two pieces are, and where they point while nothing is posed. */
  upper: number;
  lower: number;
  rest: [THREE.Vector3, THREE.Vector3];
  side: number;
  front: boolean;
  /** When in a stride it comes down, as a share of the stride: at a walk and in a bound. */
  beat: [walk: number, bound: number];
  /** Where its wrist or ankle is when it stands, and how far before or behind that it rests (a share of a step). */
  home: THREE.Vector3;
  stand: number;
}

/**
 * A gorilla as one skin over a skeleton: at size 1 a grown silverback, about 1.1 m at the shoulder on its knuckles
 * and 1.7 m when it rears up. A barrel of a chest between shoulders a metre across, a back that slopes down to low
 * haunches under a saddle of pale fur, arms like pillars that are longer and far thicker than the short bowed legs,
 * fists that stand on a row of knuckles, feet whose big toe stands off like a thumb. The head sits low before the
 * shoulders on a bull's neck: a crest that rises to a point behind, a shelf of a brow over deep eyes, a broad flat
 * nose, and a wide mouth with four long teeth.
 *
 * It goes on all fours, hands and feet set down and left where they are while the body passes over them, and at
 * speed it bounds: both hands, then both feet. Left alone it breathes, looks about, shifts its weight, and every
 * eight seconds stands up and drums its chest. To strike it rears to its full height, lifts both fists over its
 * head and brings them down on the ground before it; struck, it rocks back, the head goes aside and an arm comes up.
 */
export function gorilla(look: GorillaLook): Beast {
  const nth = gorillas++;
  const coat = new THREE.Color(look.coat);
  const saddle = new THREE.Color(look.saddle);
  const bare = new THREE.Color(look.skin);
  // Black fur shows no shape by itself: where the light would catch it, it is a shade greyer, and darker underneath.
  const tip = coat.clone().lerp(saddle, 0.1);
  const silver = saddle.clone().lerp(coat, 0.25);
  const under = coat.clone().multiplyScalar(0.7);
  const lit = bare.clone().lerp(saddle, 0.2);
  const deep = bare.clone().multiplyScalar(0.45);
  const maw = new THREE.Color('#541820');
  const tooth = new THREE.Color('#f4ead0');
  const shade = new THREE.Color();
  // Fur is never one colour: every point is a touch lighter or darker than its neighbours.
  let points = 0;
  const fleck = (by = 0.3): number => 1 - by / 2 + Math.abs((Math.sin(++points * 12.9898) * 43758.5453) % 1) * by;
  const skin: Paint = () => shade.copy(bare).multiplyScalar(fleck(0.14));

  // Bones: where each joint lies, and the joint it hangs on. The ribs hang on the chest and carry nothing: they only breathe.
  const HIPS = 0, SPINE = 1, CHEST = 2, RIBS = 3, NECK = 4, HEAD = 5, JAW = 6;
  const joints: Joint[] = [[0, 0.68, -0.3, -1], [0, 0.76, -0.08, HIPS], [0, 0.84, 0.12, SPINE], [0, 0.8, 0.18, CHEST], [0, 0.98, 0.3, CHEST], [0, 1.06, 0.4, NECK], [0, 1.03, 0.46, HEAD]];
  const { loft, build } = skinOver(joints);

  const limbs: Limb[] = [];
  const hang = (root: number, chain: number[], side: number, front: boolean, beat: [number, number], stand: number): void => {
    const [a, b, c] = [joints[root], joints[root + 1], joints[root + 2]].map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const hung = joints[joints[root][3]];
    limbs.push({ root, chain, side, front, beat, stand, at: a.clone().sub(new THREE.Vector3(hung[0], hung[1], hung[2])), upper: a.distanceTo(b), lower: b.distanceTo(c), rest: [b.clone().sub(a).normalize(), c.clone().sub(b).normalize()], home: c });
  };
  for (const side of [1, -1]) {
    // An arm like a pillar: a shoulder as broad as a head, the elbow a little back, a forearm thicker than the
    // upper arm under its long hair, and the wrist over the fist.
    const sh = joints.length;
    const x = side * 0.34;
    joints.push([x, 0.93, 0.2, CHEST], [x * 1.17, 0.5, 0.09, sh], [x * 1.12, 0.105, 0.27, sh + 1]);
    // At a walk the limbs come down one after the other, a foot and then the hand across from it; in a bound both
    // hands, then both feet.
    hang(sh, [HIPS, SPINE, CHEST], side, true, side < 0 ? [0.75, 1] : [0.25, -0.12], side < 0 ? 0.3 : -0.15);
    const sleeve: Paint = (round, ring) => shade.copy(coat).lerp(tip, ring < 3 ? 0.8 : 0.3 * smoothstep(round, -0.5, 0.8)).lerp(under, ring > 3 ? 0.5 * smoothstep(-round, 0, 1) : 0).lerp(bare, ring === 9 ? 0.6 : 0).multiplyScalar(fleck());
    loft([
      [x * 0.9, 1.045, 0.2, 0.05, 0.055, sh], [x * 0.97, 1.0, 0.2, 0.125, 0.125, sh], [x, 0.9, 0.195, 0.152, 0.138, sh], [x * 1.06, 0.76, 0.175, 0.128, 0.118, sh], [x * 1.12, 0.62, 0.15, 0.104, 0.1, sh],
      [x * 1.16, 0.5, 0.13, 0.086, 0.086, sh, sh + 1, 0.5], [x * 1.16, 0.39, 0.165, 0.116, 0.118, sh + 1], [x * 1.14, 0.26, 0.215, 0.106, 0.106, sh + 1], [x * 1.125, 0.16, 0.255, 0.08, 0.086, sh + 1], [x * 1.12, 0.105, 0.275, 0.066, 0.07, sh + 1, sh + 2, 0.5],
    ], 'y', sleeve, 10);
    // The long hair of the forearm hangs off its back edge.
    loft([[x * 1.17, 0.47, 0.06, 0.05, 0.035, sh + 1], [x * 1.16, 0.36, 0.055, 0.07, 0.05, sh + 1], [x * 1.14, 0.25, 0.105, 0.06, 0.045, sh + 1], [x * 1.13, 0.17, 0.165, 0.02, 0.02, sh + 1]], 'y', () => shade.copy(under).multiplyScalar(fleck()), 6);
    // The hand stands on its knuckles: the back of the hand slopes down from the wrist, and the fingers are folded under.
    const hx = x * 1.12;
    loft([[hx, 0.105, 0.235, 0.06, 0.058, sh + 2], [hx, 0.095, 0.3, 0.09, 0.058, sh + 2], [hx, 0.082, 0.37, 0.104, 0.052, sh + 2], [hx, 0.07, 0.405, 0.098, 0.042, sh + 2]], 'z', (round) => shade.copy(bare).lerp(coat, round > 0.5 ? 0.5 : 0).multiplyScalar(fleck(0.14)), 8);
    for (const finger of [-1.5, -0.5, 0.5, 1.5]) {
      const fx = hx + finger * 0.047;
      const short = Math.abs(finger) * 0.012;
      // From the back of the hand down to the knuckle it stands on, and the rest of the finger folded back under it.
      loft([[fx, 0.07, 0.385, 0.026, 0.034, sh + 2], [fx, 0.05, 0.445 - short, 0.0265, 0.04, sh + 2], [fx, 0.045, 0.466 - short, 0.024, 0.034, sh + 2]], 'z', (round, ring) => (ring && round > -0.3 ? shade.copy(bare).lerp(lit, 0.5) : shade.copy(bare)).multiplyScalar(fleck(0.14)), 6);
      loft([[fx, 0.03, 0.455 - short, 0.023, 0.026, sh + 2], [fx, 0.027, 0.38, 0.024, 0.025, sh + 2], [fx, 0.034, 0.33, 0.017, 0.018, sh + 2]], 'z', () => shade.copy(deep), 5);
    }
    // The thumb lies along the inside of the fist.
    loft([[hx - side * 0.085, 0.075, 0.3, 0.025, 0.028, sh + 2], [hx - side * 0.118, 0.05, 0.37, 0.023, 0.025, sh + 2], [hx - side * 0.128, 0.03, 0.425, 0.014, 0.015, sh + 2]], 'z', skin, 5);

    // A short bowed leg: a heavy thigh out to a knee that points forward and aside, a shank back to the heel, and a long foot flat on the ground.
    const hip = joints.length;
    const lx = side * 0.17;
    joints.push([lx, 0.64, -0.3, HIPS], [lx * 1.6, 0.38, -0.08, hip], [lx * 1.47, 0.085, -0.3, hip + 1]);
    hang(hip, [HIPS], side, false, side < 0 ? [0, 0.5] : [0.5, 0.38], side < 0 ? -0.2 : 0.2);
    // The saddle reaches down over the haunches.
    const trouser: Paint = (round, ring) => shade.copy(coat).lerp(silver, (1 - smoothstep(round, -0.4, 0.4)) * ([0.7, 0.5, 0.15][ring] ?? 0)).lerp(under, ring > 3 ? 0.4 : 0).lerp(bare, ring === 6 ? 0.6 : 0).multiplyScalar(fleck());
    loft([
      [lx * 0.9, 0.79, -0.3, 0.09, 0.12, hip], [lx * 1.1, 0.68, -0.29, 0.165, 0.2, hip], [lx * 1.36, 0.54, -0.21, 0.145, 0.165, hip], [lx * 1.58, 0.39, -0.11, 0.11, 0.12, hip, hip + 1, 0.5],
      [lx * 1.56, 0.27, -0.17, 0.1, 0.115, hip + 1], [lx * 1.5, 0.15, -0.265, 0.078, 0.088, hip + 1], [lx * 1.47, 0.085, -0.3, 0.066, 0.074, hip + 1, hip + 2, 0.5],
    ], 'y', trouser, 10);
    const fx = lx * 1.47;
    loft([[fx, 0.05, -0.39, 0.045, 0.045, hip + 2], [fx, 0.062, -0.33, 0.07, 0.06, hip + 2], [fx, 0.05, -0.24, 0.085, 0.048, hip + 2], [fx, 0.04, -0.15, 0.096, 0.038, hip + 2], [fx, 0.032, -0.1, 0.086, 0.03, hip + 2]], 'z', (round) => shade.copy(bare).lerp(coat, round > 0.6 ? 0.4 : 0).multiplyScalar(fleck(0.14)), 8);
    for (const toe of [-1, 0, 1, 2]) {
      const tx = fx + side * (toe - 0.2) * 0.042;
      loft([[tx, 0.03, -0.11, 0.024, 0.026, hip + 2], [tx, 0.026, -0.06 - Math.abs(toe - 0.5) * 0.008, 0.022, 0.023, hip + 2], [tx, 0.02, -0.03 - Math.abs(toe - 0.5) * 0.01, 0.015, 0.016, hip + 2]], 'z', (_round, ring) => shade.copy(bare).lerp(lit, ring ? 0.3 : 0).multiplyScalar(fleck(0.14)), 5);
    }
    // The big toe stands off from the foot, as a thumb does.
    loft([[fx - side * 0.07, 0.035, -0.21, 0.03, 0.03, hip + 2], [fx - side * 0.118, 0.028, -0.135, 0.027, 0.026, hip + 2], [fx - side * 0.155, 0.02, -0.075, 0.016, 0.016, hip + 2]], 'z', skin, 5);
  }

  // Rump to neck: low haunches, a belly that hangs, a chest as deep as it is wide, and the hump of the shoulders.
  // The saddle lies over the rump and the small of the back; the chest is bare between the arms.
  const SADDLE = [0.5, 0.82, 0.85, 0.72, 0.44, 0.18, 0.05];
  const trunk: Ring[] = [
    [0, 0.62, -0.5, 0.08, 0.09, HIPS], [0, 0.64, -0.45, 0.24, 0.2, HIPS], [0, 0.665, -0.34, 0.31, 0.25, HIPS], [0, 0.69, -0.21, 0.33, 0.275, HIPS, SPINE, 0.5],
    [0, 0.72, -0.08, 0.34, 0.29, SPINE], [0, 0.76, 0.04, 0.355, 0.29, SPINE, CHEST, 0.5], [0, 0.81, 0.14, 0.37, 0.28, CHEST, RIBS, 0.6], [0, 0.86, 0.23, 0.36, 0.255, CHEST, RIBS, 0.6],
    [0, 0.92, 0.31, 0.29, 0.2, CHEST, NECK, 0.4], [0, 0.98, 0.37, 0.2, 0.17, NECK], [0, 1.03, 0.42, 0.13, 0.13, NECK, HEAD, 0.5],
  ];
  loft(trunk, 'z', (round, ring) => {
    if (ring >= 6 && ring <= 8 && round < -0.4) return shade.copy(bare).lerp(lit, 0.3).multiplyScalar(fleck(0.14));
    return shade.copy(coat).lerp(tip, smoothstep(round, 0.3, 0.95)).lerp(under, smoothstep(-round, 0.3, 0.9)).lerp(silver, (SADDLE[ring] ?? 0) * smoothstep(round, -0.2, 0.75)).multiplyScalar(fleck());
  }, 14);
  // The bull's neck: one slope of muscle from the shoulders up to the back of the crest.
  loft([[0, 1.0, 0.15, 0.21, 0.1, CHEST], [0, 1.07, 0.25, 0.17, 0.12, CHEST, NECK, 0.5], [0, 1.15, 0.33, 0.125, 0.13, NECK, HEAD, 0.5], [0, 1.22, 0.39, 0.075, 0.1, HEAD]], 'z', (round) => shade.copy(coat).lerp(tip, smoothstep(round, 0, 0.9)).multiplyScalar(fleck()), 10);
  // The breast: two slabs of bare muscle on the ribs.
  for (const s of [-1, 1]) {
    loft([[s * 0.005, 0.69, 0.255, 0.06, 0.08, RIBS], [s * 0.1, 0.675, 0.265, 0.1, 0.115, RIBS], [s * 0.21, 0.705, 0.255, 0.1, 0.105, RIBS], [s * 0.31, 0.77, 0.235, 0.045, 0.045, RIBS]], 'x', () => shade.copy(bare).lerp(lit, 0.35).multiplyScalar(fleck(0.14)), 8);
  }

  // The head, from the back of the skull to the lips: widest at the cheeks, a flat face under the brow, and a short
  // deep muzzle below the eyes. Fur on the skull and the cheeks; the face is bare. The upper lip hangs over the
  // lower jaw, and what is red lies inside the other half until the mouth opens.
  loft([
    [0, 1.1, 0.33, 0.07, 0.09, HEAD], [0, 1.12, 0.39, 0.125, 0.14, HEAD], [0, 1.125, 0.47, 0.147, 0.155, HEAD], [0, 1.115, 0.55, 0.14, 0.15, HEAD],
    [0, 1.075, 0.6, 0.118, 0.085, HEAD], [0, 1.063, 0.66, 0.105, 0.075, HEAD], [0, 1.06, 0.695, 0.085, 0.06, HEAD], [0, 1.06, 0.706, 0.05, 0.035, HEAD],
  ], 'z', (round, ring) => {
    if (ring < 3) return shade.copy(coat).lerp(tip, smoothstep(round, 0.2, 0.9)).multiplyScalar(fleck());
    if (ring === 3) return round > 0.55 || round < -0.5 ? shade.copy(coat).multiplyScalar(fleck()) : shade.copy(bare).lerp(lit, 0.25).multiplyScalar(fleck(0.14));
    if (ring < 7 && round < -0.4) return round < -0.8 && ring < 6 ? shade.copy(maw) : shade.copy(deep);
    return shade.copy(bare).lerp(lit, ring === 7 ? 0.3 : round > 0.3 ? 0.45 : 0.15).multiplyScalar(fleck(0.14));
  }, 12);
  // The crest: a ridge of bone and muscle that rises from the brow to its height over the back of the skull.
  loft([[0, 1.2, 0.45, 0.105, 0.13, HEAD], [0, 1.28, 0.42, 0.08, 0.115, HEAD], [0, 1.34, 0.39, 0.05, 0.09, HEAD], [0, 1.375, 0.37, 0.024, 0.055, HEAD]], 'y', (_round, ring) => shade.copy(coat).lerp(tip, ring / 3).multiplyScalar(fleck()), 8);
  // The brow: a shelf of bone over the eyes.
  loft([[-0.145, 1.2, 0.55, 0.036, 0.032, HEAD], [-0.075, 1.225, 0.6, 0.05, 0.042, HEAD], [0, 1.218, 0.61, 0.042, 0.034, HEAD], [0.075, 1.225, 0.6, 0.05, 0.042, HEAD], [0.145, 1.2, 0.55, 0.036, 0.032, HEAD]], 'x', (round) => shade.copy(bare).lerp(lit, round > 0 ? 0.6 : 0.1).multiplyScalar(fleck(0.14)), 6);
  // The nose: broad and flat, with a nostril to each side.
  loft([[0, 1.14, 0.6, 0.05, 0.03, HEAD], [0, 1.125, 0.665, 0.072, 0.034, HEAD], [0, 1.105, 0.702, 0.058, 0.026, HEAD]], 'z', (round) => shade.copy(bare).lerp(lit, round > 0 ? 0.8 : 0.3), 8);
  // The lower jaw, which drops open to roar.
  loft([[0, 1.0, 0.45, 0.105, 0.06, JAW], [0, 0.995, 0.56, 0.11, 0.062, JAW], [0, 0.998, 0.645, 0.095, 0.058, JAW], [0, 1.003, 0.685, 0.076, 0.045, JAW], [0, 1.005, 0.696, 0.045, 0.028, JAW]],
    'z', (round, ring) => (ring < 4 && round > 0.45 ? (round > 0.8 && ring < 3 ? shade.copy(maw) : shade.copy(deep)) : ring < 2 ? shade.copy(coat).multiplyScalar(fleck()) : shade.copy(bare).lerp(lit, 0.2).multiplyScalar(fleck(0.14))), 10);
  // A row of teeth above and below, between the long ones.
  loft([[-0.04, 1.03, 0.688, 0.008, 0.013, HEAD], [0.04, 1.03, 0.688, 0.008, 0.013, HEAD]], 'x', () => shade.copy(tooth).multiplyScalar(0.85), 4);
  loft([[-0.032, 1.045, 0.68, 0.008, 0.011, JAW], [0.032, 1.045, 0.68, 0.008, 0.011, JAW]], 'x', () => shade.copy(tooth).multiplyScalar(0.85), 4);
  for (const s of [-1, 1]) {
    loft([[s * 0.03, 1.118, 0.69, 0.02, 0.015, HEAD], [s * 0.035, 1.106, 0.714, 0.014, 0.01, HEAD]], 'z', () => shade.copy(deep).multiplyScalar(0.5), 5);
    // Two long teeth above and two below, hidden by the lips until the mouth opens.
    loft([[s * 0.056, 1.04, 0.665, 0.017, 0.017, HEAD], [s * 0.055, 0.965, 0.672, 0.003, 0.003, HEAD]], 'y', () => tooth, 5);
    loft([[s * 0.045, 1.0, 0.652, 0.014, 0.014, JAW], [s * 0.047, 1.058, 0.658, 0.003, 0.003, JAW]], 'y', () => tooth, 5);
    // A small ear, close to the head.
    loft([[s * 0.145, 1.095, 0.45, 0.012, 0.02, HEAD], [s * 0.15, 1.13, 0.45, 0.014, 0.036, HEAD], [s * 0.148, 1.162, 0.45, 0.01, 0.02, HEAD]], 'y', (round) => (round > 0.2 ? shade.copy(deep) : shade.copy(bare)), 6, new THREE.Euler(0, s * 0.5, -s * 0.3));
  }

  const { body, bones } = build();
  // Deep-set eyes that glow under the brow, each with a point of light. They hang on the head's bone and are not
  // part of the skin, because the skin cannot shine.
  const bead = new THREE.SphereGeometry(0.017, 8, 6);
  const spark = new THREE.SphereGeometry(0.006, 5, 4);
  bones[HEAD].add(
    new THREE.Mesh(mergeGeometries([bead.clone().translate(0.064, 0.115, 0.184), bead.translate(-0.064, 0.115, 0.184)]), new THREE.MeshStandardMaterial({ color: '#170f08', roughness: 0.3, emissive: look.eyes, emissiveIntensity: 0.85 })),
    new THREE.Mesh(mergeGeometries([spark.clone().translate(0.07, 0.122, 0.198), spark.translate(-0.058, 0.122, 0.198)]), new THREE.MeshBasicMaterial({ color: '#fff8ec' })),
  );
  const scale = (look.size ?? 1) * BUILD;
  const group = new THREE.Group();
  group.add(body);
  group.scale.setScalar(scale);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  const hipsAt = bones[HIPS].position.clone();
  // The head is a size larger than it was drawn: a face has to be read from far off.
  bones[HEAD].scale.setScalar(1.08);

  // Its limbs go by how fast it is going, as `Gait` (src/gait.ts) has it for four legs: a stride lasts as long as a
  // planted hand needs to pass back under the body. It keeps its own count, because where `Gait` can take no more
  // strides in a second it lets the feet slide: here they are on the ground for a shorter share of the stride
  // instead, and the rest of the way is covered in the air. That is the bound.
  let pace = 0, strides = nth * 0.37, last = 0, going = 0, run = 0, travel = STEP[0], planted = PLANTED[0];
  const advance = (time: number, speed: number): number => {
    const step = Math.min(Math.max(time - last, 0), 0.1);
    last = time;
    pace += (speed - pace) * Math.min(step * 6, 1);
    going = smoothstep(pace, 0.05, 0.5);
    run = smoothstep(pace, 1.8, 3.6);
    travel = lerp(STEP[0], STEP[1], run);
    const share = lerp(PLANTED[0], PLANTED[1], run);
    const rate = Math.min((pace * share) / (2 * travel * scale), MOST / Math.sqrt(scale));
    planted = pace > 0.05 ? Math.min(Math.max((2 * travel * scale * rate) / pace, 0.25), share) : share;
    strides += step * rate;
    return step;
  };
  /** Where a limb is in its stride, left in `reach`, from 1 (set down in front) to -1 (taken up behind), and `lift`, from 0 (planted) to 1 (at the top of its step). */
  let reach = 0, lift = 0;
  const stepOf = (limb: Limb): void => {
    const at = (((strides + lerp(limb.beat[0], limb.beat[1], run)) % 1) + 1) % 1;
    const air = at < planted ? 0 : (at - planted) / (1 - planted);
    reach = lerp(limb.stand, at < planted ? 1 - (2 * at) / planted : -Math.cos(air * Math.PI), going);
    lift = Math.sin(air * Math.PI) * going;
  };
  /** Follows a value up at once and lets it down gently: nothing ends with a jerk. */
  const trail = (now: number, to: number, fall: number): number => Math.max(to, now * (1 - Math.min(fall, 1)));
  const [root, along, rise, upper, lower, target, pole, spare, free, bent, chestAt] = Array.from({ length: 11 }, () => new THREE.Vector3());
  const [carried, back, level, chestTurn, held] = Array.from({ length: 5 }, () => new THREE.Quaternion());
  const tilt = new THREE.Euler();
  const frame = new THREE.Matrix4();
  /** Finds how a limb's two pieces must point for its end to lie on `target`, its middle joint bent towards `pole`: left in `upper` and `lower`. */
  const bend = (limb: Limb): void => {
    root.copy(limb.at);
    for (let k = limb.chain.length - 1; k >= 0; k--) root.applyQuaternion(bones[limb.chain[k]].quaternion).add(bones[limb.chain[k]].position);
    along.copy(target).sub(root);
    const far = Math.min(Math.max(along.length(), Math.abs(limb.upper - limb.lower) + 0.01), (limb.upper + limb.lower) * 0.995);
    along.normalize();
    const part = (limb.upper * limb.upper - limb.lower * limb.lower + far * far) / (2 * far);
    rise.copy(pole).addScaledVector(along, -pole.dot(along)).normalize();
    upper.copy(along).multiplyScalar(part).addScaledVector(rise, Math.sqrt(Math.max(limb.upper * limb.upper - part * part, 0)));
    lower.copy(along).multiplyScalar(far).sub(upper).normalize();
    upper.normalize();
  };
  /**
   * Turns a limb's bones so that its two pieces point along `upper` and `lower`. Its hand or foot is held at `pitch`
   * to the ground whatever the limb does; with `loose` it is turned by that much to the way `grip` last said.
   */
  const aim = (limb: Limb, pitch: number, loose = 0): void => {
    carried.identity();
    for (const k of limb.chain) carried.multiply(bones[k].quaternion);
    spare.copy(upper).applyQuaternion(back.copy(carried).invert());
    bones[limb.root].quaternion.setFromUnitVectors(limb.rest[0], spare);
    carried.multiply(bones[limb.root].quaternion);
    spare.copy(lower).applyQuaternion(back.copy(carried).invert());
    bones[limb.root + 1].quaternion.setFromUnitVectors(limb.rest[1], spare);
    carried.multiply(bones[limb.root + 1].quaternion);
    bones[limb.root + 2].quaternion.copy(carried.invert()).multiply(level.setFromEuler(tilt.set(pitch, 0, 0)));
    if (loose > 0) bones[limb.root + 2].quaternion.slerp(level.copy(carried).multiply(held), loose);
  };
  /** A place given as the chest carries it (measured from the chest's joint as the gorilla is built), as it lies now. */
  const fromChest = (x: number, y: number, z: number): THREE.Vector3 => free.set(x, y, z).applyQuaternion(chestTurn).add(chestAt);
  /** A direction given as the chest carries it, as it points now: for where an elbow is to go. */
  const withChest = (x: number, y: number, z: number): THREE.Vector3 => bent.set(x, y, z).applyQuaternion(chestTurn);
  /** How a fist off the ground is to be held: its knuckles point along the first direction, the back of the hand looks along the second (both as the chest carries them). */
  const grip = (kx: number, ky: number, kz: number, bx: number, by: number, bz: number): void => {
    along.set(kx, ky, kz).normalize();
    rise.set(bx, by, bz).cross(along).normalize();
    frame.makeBasis(rise, spare.copy(along).cross(rise), along);
    held.setFromRotationMatrix(frame).premultiply(chestTurn);
  };

  // What is left of the last blow given and taken, how far it is into its show, and the arm it throws up when struck.
  let up = 0, raise = 0, slam = 0, crouch = 0, roar = 0, flinch = 0, show = 0;
  let roused = -Infinity;
  let struck = 0;
  let guard = nth % 2 ? 1 : -1;
  return {
    group: wrapper,
    // It walks and runs by itself: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      // A speed out of all reason (a creature set down elsewhere within one frame) is not run after.
      const step = advance(time, moving ? Math.min(speed ?? 1.1, 12) : 0);
      const t = time + nth * 2.9;
      if (time < roused) roused = -Infinity;
      if (attack > 0 || hurt > 0 || moving) roused = time;

      // A blow: up on its legs, both fists over the head, and down with them on the ground before it. The fists
      // stay where they struck and the body stays low over them for a moment after.
      up = trail(up, attack > 0 ? smoothstep(attack, 0, 0.28) * (1 - smoothstep(attack, 0.5, 0.7)) : 0, step * 16);
      raise = trail(raise, attack > 0 ? smoothstep(attack, 0.04, 0.36) * (1 - smoothstep(attack, 0.72, 0.9)) : 0, step * 14);
      slam = trail(slam, attack > 0 ? smoothstep(attack, 0.5, 0.68) : 0, step * 5);
      crouch = trail(crouch, attack > 0 ? smoothstep(attack, 0.58, 0.7) * (1 - smoothstep(attack, 0.7, 1) * 0.5) : 0, step * 6);
      roar = trail(roar, attack > 0 ? smoothstep(attack, 0.02, 0.25) : 0, step * 5);
      // Struck: the blow goes through it within a few frames, and wears off. Each new blow brings up the other arm.
      if (hurt > struck + 0.3 && flinch < 0.25) guard = -guard;
      struck = hurt;
      flinch = hurt > flinch ? flinch + (hurt - flinch) * Math.min(step * 28, 1) : trail(flinch, hurt, step * 9);
      // Left alone, it stands up every eight seconds and drums its chest.
      const calm = time - roused > 0.8;
      const beatAt = ((t % SHOW.every) + SHOW.every) % SHOW.every;
      const showing = calm && beatAt > SHOW.from && beatAt < SHOW.to;
      show += ((showing ? 1 : 0) - show) * Math.min(step * (showing ? 3.2 : calm ? 3.6 : 5), 1);
      const stood = show * show * (3 - 2 * show);
      const drums = smoothstep(show, 0.85, 0.97);
      const tall = Math.max(up, stood);

      const breath = Math.sin(t * 1.7);
      const sway = Math.sin(strides * Math.PI * 2);
      // Standing, it shifts its weight from one side to the other.
      const lean = Math.sin(t * 0.37 + nth) * (1 - going) * (1 - tall);
      // Bounding, it rocks: down in front as the hands take it, and its back curls as the feet come up under it.
      const rock = Math.cos((strides - 0.15) * Math.PI * 2) * run * going;
      const dip = 0.014 * going * (1 - run) * (0.5 + 0.5 * Math.cos(strides * Math.PI * 4));
      const beats = Math.sin(t * 22) * drums;
      bones[HIPS].position.set(
        sway * 0.025 * going * (1 - run) + lean * 0.055,
        hipsAt.y + tall * 0.03 - going * (0.03 + run * 0.08) - dip + rock * 0.05 - crouch * 0.05 - flinch * 0.03 + breath * 0.004,
        hipsAt.z + tall * 0.05 + slam * 0.1 - flinch * 0.1,
      );
      bones[HIPS].rotation.set(-tall * REARED - raise * 0.12 + rock * 0.16 + crouch * 0.16 - flinch * 0.2, sway * 0.05 * going * (1 - run), -sway * 0.035 * going + lean * 0.045);
      bones[SPINE].rotation.set(tall * 0.08 + crouch * 0.18 + rock * 0.12 - flinch * 0.1 + breath * 0.006, -sway * 0.06 * going * (1 - run), -lean * 0.03);
      bones[CHEST].rotation.set(tall * 0.06 - raise * 0.12 + crouch * 0.1 - flinch * 0.08 + breath * 0.01 + beats * 0.012, 0, sway * 0.04 * going * (1 - run));
      // A deep chest that fills and empties, and swells when it roars.
      const swell = 1 + breath * 0.045 + roar * 0.05 + stood * 0.04;
      bones[RIBS].scale.set(swell, swell, 1 + breath * 0.025);
      // The head is kept level whatever the body does. It looks about when it stands, lifts its chin for the show,
      // looks down at its prey from its full height, and turns away from a blow.
      const glance = (Math.sin(t * 0.43 + nth * 2) * 0.55 + Math.sin(t * 1.07) * 0.12) * (1 - going * 0.8) * (1 - Math.max(up, slam, flinch)) * (1 - stood * 0.6);
      bones[NECK].rotation.set(tall * 0.42 - rock * 0.1 + up * 0.08 + slam * 0.05 + going * (0.04 + Math.cos(strides * Math.PI * 4) * 0.025 * (1 - run)) + flinch * 0.1 + Math.sin(t * 0.8) * 0.03 * (1 - going), glance * 0.5 - guard * flinch * 0.4, guard * flinch * 0.15);
      bones[HEAD].rotation.set(tall * 0.38 - rock * 0.08 + up * 0.2 - stood * 0.12 + crouch * 0.1 + flinch * 0.12, glance * 0.5 - guard * flinch * 0.4, guard * flinch * 0.2 + Math.sin(t * 0.31 + nth) * 0.05 * (1 - going));
      bones[JAW].rotation.x = 0.03 + roar * 0.7 + flinch * 0.4 + drums * (0.22 + Math.sin(t * 9) * 0.06) + Math.max(Math.sin(t * 0.9), 0) * 0.03;

      // Where the chest is now: what the arms do off the ground, they do before it.
      chestTurn.copy(bones[HIPS].quaternion).multiply(bones[SPINE].quaternion).multiply(bones[CHEST].quaternion);
      chestAt.copy(bones[CHEST].position).applyQuaternion(bones[SPINE].quaternion).add(bones[SPINE].position).applyQuaternion(bones[HIPS].quaternion).add(bones[HIPS].position);
      const arms = smoothstep(show, 0.15, 0.85);
      for (const limb of limbs) {
        // The hand or foot: where it stands, carried back under the body while it is planted and swung forward while it is lifted.
        stepOf(limb);
        target.copy(limb.home);
        target.z += reach * travel;
        target.y += lift * (limb.front ? 0.13 : 0.1) * (1 + run * 0.8);
        if (!limb.front) {
          pole.set(limb.side * 0.5, 0.2, 1);
          bend(limb);
          aim(limb, lift * 0.25);
          continue;
        }
        let loose = 0;
        // On its hands, the elbows point back and a little out.
        pole.set(limb.side * 0.5, 0.1, -1);
        if (arms > 0) {
          // The show: elbows out to the sides, and the fists beat the breast in turn.
          const hit = 0.5 + 0.5 * Math.sin(t * 22 + (limb.side > 0 ? 0 : Math.PI));
          const off = (1 - hit * drums) * 0.16;
          target.lerp(fromChest(limb.side * (0.29 + off * 0.3), -0.275 - off * 0.94, 0.17 + off * 0.34), arms);
          pole.lerp(withChest(limb.side, -0.45, 0.15), arms);
          // The knuckles point across the breast and up it, the palm lies on it.
          grip(-limb.side, 0.25, 0.35, 0, -0.95, 0.32);
          loose = arms;
        }
        if (raise > 0) {
          target.lerp(fromChest(limb.side * 0.14, 0.36, 0.8), raise);
          pole.lerp(withChest(limb.side, -0.5, 0), raise);
        }
        if (slam > 0) {
          // Down on the ground before it; afterwards each fist is lifted and set back where it stands.
          free.set(limb.side * 0.17, 0.105 + (attack > 0 ? 0 : Math.sin(slam * Math.PI) * 0.1), 0.8 + Math.sin(slam * Math.PI) * 0.15);
          target.lerp(free, slam);
          pole.lerp(spare.set(limb.side * 0.7, 0.3, -1), slam);
          loose *= 1 - slam;
        }
        if (flinch > 0 && limb.side === guard) {
          // Struck: one arm comes up before the face.
          target.lerp(fromChest(limb.side * 0.22, 0.18, 0.52), flinch * 0.9);
          pole.lerp(withChest(limb.side, -0.6, 0.1), flinch * 0.9);
          grip(-limb.side * 0.3, 0.5, 0.8, 0, -0.6, 0.8);
          loose = Math.max(loose, flinch * 0.9);
        }
        bend(limb);
        // Over the head the fists stand up on the wrists, and they turn over as they come down.
        aim(limb, lift * 0.5 - 1.5 * raise * (1 - slam), loose);
      }
    },
  };
}
