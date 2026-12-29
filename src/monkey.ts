import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beast } from './beasts.ts';
import { Gait, beat, type Beat } from './gait.ts';
import { skinOver, type Joint, type Paint, type Ring } from './loft.ts';

export interface MonkeyLook {
  coat: string;
  /** The bare skin of the face; hands, feet and ears are a darker shade of it. */
  face: string;
  /** The pale fur of throat, chest and belly. */
  belly: string;
  eyes: string;
  size?: number;
}

/** How many monkeys there are so far: the monkeys of a troop differ a little in shade and size, in which hand they strike with and in which way their tails curl. */
let monkeys = 0;

const TAIL_BONES = 7;
/** How far a hand or a foot travels over the ground in one step at a walk, measured as a leg that swings: see `Gait`. */
const STEP = 0.46;
/** How each bone of the tail turns up from the one before it: carried in an arch over the back with its end rolled in, and laid on the ground with its end curled up when the monkey sits. */
const TAIL_HIGH = [1.0, 0.25, -0.1, -0.3, -0.6, -0.9, -1.1];
const TAIL_LOW = [-0.55, 0.3, 0.25, 0.05, 0.25, 0.7, 1.0];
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
  beat: Beat;
  /** Where its wrist or ankle is when it stands. */
  home: THREE.Vector3;
}

/**
 * A palm monkey as one skin over a skeleton: a lean body with a deep chest and a narrow waist, a round head with a
 * dark cap, a bare pale face with a short blunt muzzle, round ears that stand off, long arms that end in dark
 * fists, shorter hind legs that stay bent, and a tail as long as the rest of it, carried in an arch with its end
 * rolled in. It goes on all fours, on its knuckles, and its hands and feet are set down and stay where they are
 * while the body passes over them. Left alone it sits down on its haunches, knees out, propped on its arms, lays its
 * tail round itself and looks about. To strike it rears up on its hind legs and brings one arm over and down;
 * struck, it shrinks back and bares its teeth.
 */
export function monkey(look: MonkeyLook): Beast {
  const nth = monkeys++;
  const coat = new THREE.Color(look.coat).multiplyScalar([1, 0.88, 1.1][nth % 3]);
  const belly = new THREE.Color(look.belly);
  const face = new THREE.Color(look.face);
  const cap = coat.clone().multiplyScalar(0.5);
  const bare = face.clone().multiplyScalar(0.2);
  const ink = new THREE.Color('#1a1210');
  const shade = new THREE.Color();
  // A coat is never one colour: every point is a touch lighter or darker than its neighbours.
  let points = 0;
  const fleck = (): number => 0.88 + Math.abs((Math.sin(++points * 12.9898) * 43758.5453) % 1) * 0.24;
  /** Fur round the body: darker along the back, the coat on the flanks, pale underneath. */
  const fur: Paint = (round) => shade.copy(coat).lerp(cap, smoothstep(round, 0.5, 0.95) * 0.55).lerp(belly, smoothstep(-round, 0.25, 0.85)).multiplyScalar(fleck());
  const skin: Paint = () => shade.copy(bare);

  // Bones: where each joint lies, and the joint it hangs on.
  const HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4, JAW = 5, TAIL = 6;
  const joints: Joint[] = [[0, 0.4, -0.2, -1], [0, 0.43, -0.04, HIPS], [0, 0.45, 0.1, SPINE], [0, 0.5, 0.22, CHEST], [0, 0.56, 0.27, NECK], [0, 0.565, 0.36, HEAD]];
  for (let k = 0; k < TAIL_BONES; k++) joints.push([0, 0.42, -0.3 - k * 0.11, k ? TAIL + k - 1 : HIPS]);
  const { loft, build } = skinOver(joints);

  const limbs: Limb[] = [];
  const hang = (root: number, chain: number[], side: number, front: boolean): void => {
    const [a, b, c] = [joints[root], joints[root + 1], joints[root + 2]].map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const hung = joints[joints[root][3]];
    limbs.push({ root, chain, side, front, beat: beat(side < 0, front), at: a.clone().sub(new THREE.Vector3(hung[0], hung[1], hung[2])), upper: a.distanceTo(b), lower: b.distanceTo(c), rest: [b.clone().sub(a).normalize(), c.clone().sub(b).normalize()], home: c });
  };
  for (const side of [1, -1]) {
    // A long arm: the shoulder lies in the chest, the elbow points back, and the fist stands on its knuckles.
    const sh = joints.length;
    let x = side * 0.09;
    joints.push([x, 0.46, 0.13, CHEST], [x, 0.25, 0.07, sh], [x, 0.045, 0.165, sh + 1]);
    hang(sh, [HIPS, SPINE, CHEST], side, true);
    const sleeve: Paint = (round, ring) => (ring > 6 ? shade.copy(bare) : shade.copy(coat).lerp(belly, round < -0.5 ? 0.3 : 0).lerp(bare, ring === 6 ? 0.5 : 0).multiplyScalar(fleck()));
    loft([
      [x * 0.78, 0.492, 0.13, 0.018, 0.03, sh], [x * 0.95, 0.462, 0.128, 0.04, 0.052, sh], [x, 0.4, 0.115, 0.038, 0.046, sh], [x, 0.33, 0.094, 0.032, 0.038, sh], [x, 0.25, 0.07, 0.028, 0.032, sh, sh + 1, 0.5],
      [x, 0.16, 0.112, 0.029, 0.032, sh + 1], [x, 0.085, 0.147, 0.024, 0.027, sh + 1], [x, 0.045, 0.165, 0.022, 0.025, sh + 1, sh + 2, 0.5],
    ], 'y', sleeve, 7);
    loft([[x, 0.042, 0.148, 0.023, 0.026, sh + 2], [x, 0.038, 0.19, 0.035, 0.036, sh + 2], [x, 0.03, 0.232, 0.034, 0.03, sh + 2], [x, 0.018, 0.252, 0.028, 0.016, sh + 2]], 'z', skin, 6);
    // A thumb, laid along the fist.
    loft([[x - side * 0.03, 0.032, 0.175, 0.01, 0.012, sh + 2], [x - side * 0.042, 0.016, 0.225, 0.005, 0.006, sh + 2]], 'z', skin, 4);
    // A hind leg: a strong thigh down to a knee that points forward, a thin shank back to the heel, and a long foot flat on the ground.
    const hip = joints.length;
    x = side * 0.075;
    joints.push([x, 0.38, -0.2, HIPS], [x, 0.21, -0.08, hip], [x, 0.055, -0.2, hip + 1]);
    hang(hip, [HIPS], side, false);
    const trouser: Paint = (round, ring) => (ring > 5 ? shade.copy(bare) : shade.copy(coat).lerp(belly, round > 0.5 && ring < 4 ? 0.25 : 0).lerp(bare, ring === 5 ? 0.5 : 0).multiplyScalar(fleck()));
    loft([
      [x * 0.8, 0.41, -0.2, 0.028, 0.045, hip], [x, 0.378, -0.196, 0.052, 0.074, hip], [x, 0.3, -0.142, 0.046, 0.06, hip], [x, 0.21, -0.08, 0.036, 0.045, hip, hip + 1, 0.5],
      [x, 0.14, -0.135, 0.031, 0.038, hip + 1], [x, 0.085, -0.178, 0.026, 0.031, hip + 1], [x, 0.05, -0.2, 0.024, 0.029, hip + 1, hip + 2, 0.5],
    ], 'y', trouser, 8);
    loft([[x, 0.032, -0.242, 0.022, 0.03, hip + 2], [x, 0.033, -0.2, 0.03, 0.033, hip + 2], [x, 0.024, -0.135, 0.036, 0.024, hip + 2], [x, 0.014, -0.08, 0.04, 0.014, hip + 2], [x, 0.009, -0.045, 0.032, 0.009, hip + 2]], 'z', skin, 6);
    // The big toe stands off from the foot, as a thumb does.
    loft([[x - side * 0.034, 0.013, -0.13, 0.013, 0.012, hip + 2], [x - side * 0.064, 0.008, -0.075, 0.005, 0.006, hip + 2]], 'z', skin, 4);
  }
  // Rump to face: narrow hips, a waist, a deep chest between the shoulders, a short neck, and a round head whose
  // face is flat, with a short blunt muzzle under the brow.
  const trunk: Ring[] = [
    [0, 0.4, -0.315, 0.03, 0.035, HIPS], [0, 0.405, -0.275, 0.082, 0.092, HIPS], [0, 0.41, -0.2, 0.1, 0.108, HIPS], [0, 0.425, -0.11, 0.092, 0.1, HIPS, SPINE, 0.5],
    [0, 0.435, -0.02, 0.086, 0.094, SPINE], [0, 0.44, 0.06, 0.098, 0.11, SPINE, CHEST, 0.5], [0, 0.445, 0.13, 0.112, 0.124, CHEST], [0, 0.47, 0.19, 0.082, 0.09, CHEST, NECK, 0.5],
    [0, 0.505, 0.235, 0.058, 0.062, NECK], [0, 0.54, 0.255, 0.062, 0.066, NECK, HEAD, 0.5],
    [0, 0.6, 0.262, 0.07, 0.07, HEAD], [0, 0.628, 0.3, 0.092, 0.094, HEAD], [0, 0.628, 0.345, 0.09, 0.09, HEAD], [0, 0.615, 0.385, 0.074, 0.074, HEAD], [0, 0.596, 0.408, 0.052, 0.046, HEAD], [0, 0.59, 0.432, 0.04, 0.032, HEAD],
  ];
  loft(trunk, 'z', (round, ring) => {
    // The face is bare from the brow down, where the dark cap ends in a point; the muzzle is a little darker.
    if (ring > 13) return shade.copy(face).multiplyScalar(0.9);
    if (ring === 13) return round > 0.8 ? shade.copy(cap) : shade.copy(face);
    // A dark cap on the skull, the coat on its sides and a pale throat under it.
    if (ring > 9) return round > 0.3 ? shade.copy(cap).multiplyScalar(fleck()) : fur(round, ring);
    return fur(round, ring);
  }, 12);
  // The nose, and the lower jaw, which drops open to screech.
  loft([[0, 0.606, 0.418, 0.017, 0.01, HEAD], [0, 0.601, 0.437, 0.014, 0.008, HEAD]], 'z', () => shade.copy(ink), 5);
  loft([[0, 0.557, 0.372, 0.05, 0.018, JAW], [0, 0.555, 0.41, 0.045, 0.016, JAW], [0, 0.558, 0.433, 0.034, 0.012, JAW]], 'z', (round) => (round > 0.3 ? shade.set('#3a1418') : shade.copy(face).multiplyScalar(0.84)), 8);
  // The tail: thick at its root and thin at its end, which is dark.
  const tail: Ring[] = [];
  for (let k = 0; k < TAIL_BONES; k++) {
    const z = -0.3 - k * 0.11;
    const thick = (far: number): number => lerp(0.03, 0.011, far / TAIL_BONES);
    tail.push(k ? [0, 0.42, z, thick(k), thick(k), TAIL + k - 1, TAIL + k, 0.5] : [0, 0.42, z + 0.02, thick(0), thick(0), TAIL], [0, 0.42, z - 0.055, thick(k + 0.5), thick(k + 0.5), TAIL + k]);
  }
  tail.push([0, 0.42, -0.3 - TAIL_BONES * 0.11, 0.004, 0.004, TAIL + TAIL_BONES - 1]);
  loft(tail, 'z', (round, ring) => shade.copy(coat).lerp(cap, Math.max(smoothstep(ring, 7, 14), round > 0.5 ? 0.4 : 0)).multiplyScalar(fleck()), 6);
  for (const side of [-1, 1]) {
    // A round ear, bare inside, that stands off from the side of the head.
    loft([[side * 0.094, 0.592, 0.31, 0.014, 0.008, HEAD], [side * 0.094, 0.612, 0.31, 0.034, 0.01, HEAD], [side * 0.094, 0.642, 0.31, 0.036, 0.009, HEAD], [side * 0.094, 0.664, 0.31, 0.016, 0.006, HEAD]],
      'y', (round) => (round > 0.2 ? shade.copy(face).multiplyScalar(0.7) : shade.copy(cap)), 6, new THREE.Euler(0, side * 0.5, -side * 0.35));
  }

  const { body, bones } = build();
  // Eyes that look forward, each with a point of light. They hang on the head's bone and are not part of the skin,
  // because the skin cannot shine.
  const bead = new THREE.SphereGeometry(0.017, 8, 6);
  const spark = new THREE.SphereGeometry(0.005, 5, 4);
  bones[HEAD].add(
    new THREE.Mesh(mergeGeometries([bead.clone().translate(0.034, 0.075, 0.13), bead.translate(-0.034, 0.075, 0.13)]), new THREE.MeshStandardMaterial({ color: '#150d08', roughness: 0.25, emissive: look.eyes, emissiveIntensity: 0.7 })),
    new THREE.Mesh(mergeGeometries([spark.clone().translate(0.039, 0.082, 0.145), spark.translate(-0.029, 0.082, 0.145)]), new THREE.MeshBasicMaterial({ color: '#fff4e8' })),
  );
  const scale = (look.size ?? 1) * [1, 1.06, 0.94][nth % 3];
  const group = new THREE.Group();
  group.add(body);
  group.scale.setScalar(scale);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  const hipsAt = bones[HIPS].position.clone();

  // Its limbs go by how fast it is going: a walk on its knuckles when it wanders, a fast scamper when it hunts (src/gait.ts).
  const gait = new Gait(STEP * scale, 3.4, [0.3, 0.5]);
  const [root, along, rise, upper, lower, target, pole, spare, freeUpper, freeLower] = Array.from({ length: 10 }, () => new THREE.Vector3());
  const [carried, back, level] = Array.from({ length: 3 }, () => new THREE.Quaternion());
  const tilt = new THREE.Euler();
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
   * to the ground whatever the limb does; with `loose` it is let go by that much and follows the forearm, fingers out.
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
    if (loose > 0) bones[limb.root + 2].quaternion.slerp(level.setFromEuler(tilt.set(1.1, 0, 0)), loose);
  };
  // The hand it strikes with and the way its tail curls; how far it has sat down (0 to 1), and when it last fought.
  const hand = nth % 2 ? 1 : -1;
  const curl = nth % 3 ? 1 : -1;
  let sat = 0;
  let roused = -Infinity;
  return {
    group: wrapper,
    // It walks and runs by itself: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      const step = gait.at(time, moving ? speed ?? 1.1 : 0);
      const { going, run } = gait;
      const t = time + nth * 1.7;
      if (attack > 0 || hurt > 0) roused = time;
      // Left alone and standing, it sits down on its haunches; it is up again much faster than it sat down.
      const rests = !moving && time - roused > 1.2;
      sat += ((rests ? 1 : 0) - sat) * Math.min(step * (rests ? 3.5 : 9), 1);
      const sit = sat * sat * (3 - 2 * sat);
      // A blow: it rears up on its hind legs with one arm thrown back, and brings the arm over and down.
      const strike = Math.sin(attack * Math.PI);
      const rear = smoothstep(attack, 0, 0.3) * (1 - smoothstep(attack, 0.7, 1));
      const swipe = smoothstep(attack, 0.4, 0.7);
      const free = smoothstep(attack, 0, 0.18) * (1 - smoothstep(attack, 0.82, 1));
      const sway = Math.sin(gait.strides * Math.PI * 2);
      const breath = Math.sin(t * 2.4);
      // The body dips twice in a stride and sways with it; running, it rides lower and its back flexes with every bound.
      const bound = Math.sin(gait.strides * Math.PI * 4) * 0.07 * run * going;
      bones[HIPS].position.set(sway * 0.01 * going, hipsAt.y - sit * 0.24 - (0.01 + run * 0.035) * going * (0.5 + 0.5 * gait.pulse) - run * going * 0.025 - rear * 0.05 - hurt * 0.06, hipsAt.z - sit * 0.08 + rear * 0.06 - hurt * 0.1);
      bones[HIPS].rotation.set(-sit * 0.5 - rear * 0.75 + hurt * 0.12, 0, 0);
      bones[SPINE].rotation.set(-sit * 0.3 - rear * 0.2 + hurt * 0.25 + bound + breath * 0.008, sway * 0.07 * going, 0);
      bones[CHEST].rotation.set(-sit * 0.25 - rear * 0.15 + hurt * 0.12 - bound * 0.5 + breath * 0.012, sway * 0.04 * going, 0);
      // The head is kept level whatever the body does. It looks about when it sits, and ducks when it is struck.
      const glance = (Math.sin(t * 0.55 + nth * 2) * 0.5 + Math.sin(t * 1.3) * 0.15) * (1 - going) * (1 - strike) * (0.35 + 0.65 * sit);
      bones[NECK].rotation.set(sit * 0.55 + rear * 0.55 - hurt * 0.1 + going * 0.04 + Math.sin(t * 0.8) * 0.04 * (1 - going), glance, 0);
      bones[HEAD].rotation.set(sit * 0.45 + rear * 0.4 + hurt * 0.35 + Math.sin(gait.strides * Math.PI * 4) * 0.03 * going, glance * 0.4, Math.sin(t * 0.37 + nth) * 0.14 * sit);
      // It chatters now and then, screeches as it strikes and bares its teeth when struck.
      const chatter = Math.max(Math.sin(t * 0.7 + nth) - 0.8, 0) * 5 * (1 - going);
      bones[JAW].rotation.x = 0.02 + Math.max(Math.sin(t * 11), 0) * 0.14 * chatter + strike * 0.5 + hurt * 0.3;

      const travel = Math.sin(gait.swing) * STEP;
      for (const limb of limbs) {
        // The hand or foot: where it stands, carried back under the body while it is planted and swung forward while it is lifted.
        const stride = gait.limb(limb.beat, 0.3 * Math.cos(limb.beat.trot * Math.PI * 2));
        target.copy(limb.home);
        target.z += stride.reach * travel * (1 - sit);
        target.y += stride.lift * 0.075;
        if (limb.front) {
          // Sitting, it props itself on its arms, the fists together before its feet.
          target.x += (limb.side * 0.05 - target.x) * sit;
          target.z += (0.07 - limb.home.z) * sit;
          pole.set(limb.side * (0.3 - 0.2 * sit), 0.1, -1);
          bend(limb);
          // Rearing, the arms leave the ground: one is thrown up and back and comes over and down, the other is held out.
          if (free > 0) {
            if (limb.side === hand) {
              freeUpper.set(limb.side * 0.45, 0.8, 0.25).lerp(spare.set(-limb.side * 0.1, -0.15, 1), swipe);
              freeLower.set(limb.side * 0.15, 0.85, -0.35).lerp(spare.set(-limb.side * 0.55, -0.5, 0.65), swipe);
            } else {
              freeUpper.set(limb.side * 0.6, -0.6, 0.35);
              freeLower.set(limb.side * 0.3, -0.5, 0.75);
            }
            upper.lerp(freeUpper.normalize(), free).normalize();
            lower.lerp(freeLower.normalize(), free).normalize();
          }
          aim(limb, stride.lift * 0.4, free);
        } else {
          // Sitting, the feet stand apart before the rump and the knees point out.
          target.x += limb.side * 0.06 * sit;
          target.z += 0.11 * sit;
          pole.set(limb.side * (0.15 + 0.75 * sit), 0.2 + 0.1 * sit, 1 - 0.1 * sit);
          bend(limb);
          aim(limb, stride.lift * 0.3);
        }
      }
      // The tail is carried in an arch and sways; it streams out lower in a run, whips up in a blow, and lies round
      // the monkey on the ground when it sits.
      const pelvis = bones[HIPS].rotation.x;
      for (let k = 0; k < TAIL_BONES; k++) {
        const lash = Math.sin(t * (1.5 + run * 4 + strike * 6) - k * 0.75) * (0.05 + k * 0.03) * (1 + strike);
        const high = TAIL_HIGH[k] * (1 - run * going * 0.45) + (k < 3 ? strike * 0.25 : -strike * 0.2);
        bones[TAIL + k].rotation.set(lerp(high, TAIL_LOW[k], sit) - (k ? 0 : pelvis) + hurt * (k < 2 ? -0.35 : 0.1) + Math.sin(t * 0.9 - k) * 0.04, lash * (1 - sit * 0.6) + (k < 5 ? sit * 0.42 * curl : 0), 0);
      }
    },
  };
}
