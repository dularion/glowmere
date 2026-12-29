import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beast } from './beasts.ts';
import { skinOver, type Joint, type Paint } from './loft.ts';

export interface HareLook {
  coat: string;
  belly: string;
  /** The inside of the ears and the nose. */
  skin: string;
  eyes: string;
  size?: number;
}

/** How many hares there are so far: the hares of a field differ a little in shade and size, and none moves in time with another. */
let hares = 0;

/**
 * A hare as one skin over a skeleton: a rounded back that is highest over the haunches, a pale belly, long hind feet
 * flat on the ground under heavy thighs, slender forelegs, a short head with large dark eyes set on its sides, long
 * ears with black tips and a tuft of a tail. It crouches and tests the air, its ears turning one by one; now and
 * then it rises on its haunches to look about. It runs in bounds, ears laid back, and when it is cornered it rears
 * up and boxes with its forepaws.
 */
export function hare(look: HareLook): Beast {
  const nth = hares++;
  const coat = new THREE.Color(look.coat).multiplyScalar([1, 0.9, 1.08][nth % 3]);
  const belly = new THREE.Color(look.belly);
  const bare = new THREE.Color(look.skin);
  const black = new THREE.Color('#1c1814');
  const shade = new THREE.Color();
  // A hare's coat is grizzled: every point is a touch lighter or darker than its neighbours.
  let points = 0;
  const fleck = (): number => 0.86 + Math.abs((Math.sin(++points * 12.9898) * 43758.5453) % 1) * 0.28;
  /** Fur round the body: darker along the back, the coat on the flanks, pale underneath. */
  const fur: Paint = (round) => shade.copy(coat).multiplyScalar(round > 0.6 ? 0.8 : 1).lerp(belly, THREE.MathUtils.smoothstep(-round, -0.05, 0.8)).multiplyScalar(fleck());
  const pale: Paint = () => shade.copy(belly).lerp(coat, 0.25).multiplyScalar(fleck());

  // Bones: where each joint lies, and the joint it hangs on.
  const HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4, NOSE = 5, TAIL = 6;
  const joints: Joint[] = [[0, 0.2, -0.2, -1], [0, 0.21, -0.04, HIPS], [0, 0.2, 0.1, SPINE], [0, 0.225, 0.19, CHEST], [0, 0.275, 0.245, NECK], [0, 0.265, 0.36, HEAD], [0, 0.215, -0.34, HIPS]];
  const { loft, build } = skinOver(joints);
  /** A furred foot flat on the ground: a sole from the heel to the ball, and three toes spread out from it. */
  const foot = (x: number, heel: number, ball: number, tip: number, wide: number, bone: number): void => {
    loft([[x, 0.022, heel, wide * 0.6, 0.018, bone], [x, 0.02, (heel + ball) / 2, wide * 0.85, 0.018, bone], [x, 0.015, ball, wide, 0.013, bone]], 'z', pale, 6);
    for (const toe of [-1, 0, 1]) {
      loft([[x + toe * wide * 0.55, 0.014, ball - (tip - ball) * 0.15, 0.011, 0.01, bone], [x + toe * wide * 1.05, 0.009, tip - Math.abs(toe) * (tip - ball) * 0.25, 0.004, 0.004, bone]], 'z', pale, 3);
    }
  };
  const legs: { upper: number; lower: number; side: number; front: boolean }[] = [];
  for (const front of [true, false]) {
    for (const side of [1, -1]) {
      const [upper, lower] = [joints.length, joints.length + 1];
      legs.push({ upper, lower, side, front });
      if (front) {
        // A slender foreleg from the shoulder, which lies inside the chest, down to a small paw.
        const x = side * 0.05;
        joints.push([x, 0.17, 0.13, CHEST], [x, 0.085, 0.14, upper]);
        loft([[x * 0.9, 0.2, 0.13, 0.03, 0.045, upper], [x * 0.95, 0.14, 0.135, 0.027, 0.034, upper], [x, 0.09, 0.14, 0.021, 0.026, upper, lower, 0.5], [x, 0.045, 0.148, 0.017, 0.02, lower], [x, 0.016, 0.154, 0.016, 0.019, lower]],
          'y', (_round, ring) => shade.copy(coat).lerp(belly, ring > 2 ? 0.55 : 0.2).multiplyScalar(fleck()), 7);
        foot(x, 0.14, 0.185, 0.215, 0.021, lower);
      } else {
        // The thigh is a heavy round swell on the flank; under it the long foot lies flat on the ground.
        const x = side * 0.085;
        joints.push([x, 0.17, -0.2, HIPS], [x * 1.1, 0.03, -0.3, upper]);
        loft([[x * 0.5, 0.18, -0.2, 0.13, 0.12, upper], [x, 0.17, -0.2, 0.12, 0.11, upper], [x * 1.3, 0.16, -0.195, 0.09, 0.08, upper], [x * 1.45, 0.155, -0.19, 0.04, 0.035, upper]],
          'x', (round) => shade.copy(coat).lerp(belly, THREE.MathUtils.smoothstep(-round, -0.3, 0.9) * 0.7).multiplyScalar(fleck()), 12);
        loft([[x * 1.1, 0.11, -0.25, 0.03, 0.045, upper], [x * 1.1, 0.06, -0.28, 0.022, 0.032, upper, lower, 0.5], [x * 1.1, 0.014, -0.3, 0.02, 0.026, lower]], 'y', pale, 7);
        foot(x * 1.1, -0.31, -0.14, -0.075, 0.03, lower);
      }
    }
  }
  // Rump to nose. The back is highest over the haunches and slopes down to the shoulders; the head is carried a little above them.
  loft([
    [0, 0.2, -0.36, 0.03, 0.035, HIPS], [0, 0.215, -0.32, 0.085, 0.1, HIPS], [0, 0.235, -0.24, 0.115, 0.135, HIPS], [0, 0.24, -0.14, 0.12, 0.14, HIPS, SPINE, 0.4],
    [0, 0.225, -0.03, 0.11, 0.125, SPINE], [0, 0.21, 0.07, 0.095, 0.105, SPINE, CHEST, 0.5], [0, 0.2, 0.15, 0.08, 0.09, CHEST], [0, 0.215, 0.2, 0.062, 0.07, CHEST, NECK, 0.5],
    [0, 0.25, 0.235, 0.056, 0.06, NECK, HEAD, 0.6], [0, 0.285, 0.27, 0.058, 0.058, HEAD], [0, 0.285, 0.31, 0.052, 0.05, HEAD], [0, 0.272, 0.35, 0.038, 0.038, HEAD],
    [0, 0.262, 0.38, 0.024, 0.024, HEAD, NOSE, 0.6], [0, 0.26, 0.395, 0.012, 0.012, NOSE],
  ], 'z', (round, ring) => (ring === 13 ? shade.copy(bare) : ring === 12 ? fur(round, ring).lerp(belly, 0.5) : fur(round, ring)), 12);
  // The tail: a white tuft, black on top, held against the rump.
  loft([[0, 0.2, -0.345, 0.03, 0.03, TAIL], [0, 0.245, -0.36, 0.042, 0.042, TAIL], [0, 0.29, -0.365, 0.03, 0.03, TAIL], [0, 0.315, -0.37, 0.008, 0.008, TAIL]],
    'y', (round, ring) => (ring > 1 && round > -0.2 ? shade.copy(black) : shade.set('#f2ece0').multiplyScalar(fleck())), 7);
  const ears = [1, -1].map((side) => {
    const [root, tip] = [joints.length, joints.length + 1];
    const x = side * 0.03;
    joints.push([x, 0.335, 0.262, HEAD], [x, 0.44, 0.258, root]);
    // A long ear like a leaf: pink inside, the coat behind, and black at its tip. It leans out a little.
    loft([[x, 0.33, 0.262, 0.014, 0.011, HEAD, root, 0.5], [x, 0.37, 0.26, 0.022, 0.008, root], [x, 0.42, 0.258, 0.026, 0.007, root], [x, 0.47, 0.256, 0.023, 0.006, root, tip, 0.6], [x, 0.51, 0.254, 0.013, 0.004, tip], [x, 0.528, 0.253, 0.003, 0.002, tip]],
      'y', (round, ring) => (ring > 3 ? shade.copy(black) : round > 0.25 ? shade.copy(bare) : shade.copy(coat).multiplyScalar(0.92 * fleck())), 6, new THREE.Euler(-0.12, side * 0.5, -side * 0.2));
    // Three whiskers, which move with the nose.
    for (const [far, y, z] of [[0.15, 0.3, 0.33], [0.16, 0.265, 0.31], [0.14, 0.235, 0.33]]) {
      loft([[side * 0.022, 0.262, 0.37, 0.0025, 0.0025, NOSE], [side * far, y, z, 0.0007, 0.0007, NOSE]], 'x', () => shade.set('#d8d0c0'), 3);
    }
    return { root, tip, side };
  });

  const { body, bones } = build();
  // Large dark eyes on the sides of the head, each with a point of light. They hang on the head's bone and are not
  // part of the skin, because the skin cannot shine.
  const bead = new THREE.SphereGeometry(0.0155, 8, 6);
  const spark = new THREE.SphereGeometry(0.0045, 5, 4);
  bones[HEAD].add(
    new THREE.Mesh(mergeGeometries([bead.clone().translate(0.05, 0.022, 0.05), bead.translate(-0.05, 0.022, 0.05)]), new THREE.MeshStandardMaterial({ color: '#150d08', roughness: 0.25, emissive: look.eyes, emissiveIntensity: 0.4 })),
    new THREE.Mesh(mergeGeometries([spark.clone().translate(0.061, 0.03, 0.057), spark.translate(-0.061, 0.03, 0.057)]), new THREE.MeshBasicMaterial({ color: '#fff4e8' })),
  );
  const group = new THREE.Group();
  group.add(body);
  group.scale.setScalar((look.size ?? 1) * [1, 1.07, 0.94][nth % 3]);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  const hipsAt = bones[HIPS].position.clone();
  const feetAt = legs.map((leg) => bones[leg.lower].position.clone());
  // How far it has risen on its haunches and how far it is into a run (both 0 to 1), when it last fought, how far
  // through a bound it is, and when it was last asked.
  let up = 0;
  let run = 0;
  let roused = -Infinity;
  let bound = nth * 2.1;
  let last = 0;
  return {
    group: wrapper,
    // It bounds by itself: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      const step = Math.min(Math.max(time - last, 0), 0.1);
      last = time;
      if (attack > 0 || hurt > 0) roused = time;
      // Left alone, a hare now and then rises on its haunches to look over the grass.
      const looks = !moving && time - roused > 4 && Math.sin(time * 0.31 + nth * 1.9) > 0.72;
      up += ((looks ? 1 : 0) - up) * Math.min(step * (looks ? 3 : 8), 1);
      // At a stroll it hops low and slowly; the faster it goes, the longer and quicker its bounds.
      const haste = Math.min(Math.max((speed ?? 1.1) / 6, 0), 1);
      run += ((moving ? 0.45 + 0.55 * haste : 0) - run) * Math.min(step * 8, 1);
      bound += step * (6.5 + 7.5 * haste);
      // A bound: stretched out in the air while `reach` is above nought, gathered on the ground while it is below.
      const reach = Math.sin(bound) * run;
      const flight = Math.max(reach, 0);
      // Cornered, it rears and boxes: the front comes up, and the paws jab one after the other.
      const strike = Math.sin(attack * Math.PI);
      const rear = up * 0.8 + strike * 0.75;
      // Struck, it ducks: the body sinks and the legs fold under it by as much, so the feet stay on the ground.
      const crouch = hurt * 0.035;
      legs.forEach((leg, at) => {
        if (leg.front) {
          const jab = strike * (0.5 + 0.5 * Math.sin(attack * Math.PI * 5 + (leg.side > 0 ? 0 : Math.PI)));
          // Forelegs reach out ahead in a bound and fold back under the chest as it gathers; reared up, they hang before it.
          bones[leg.upper].rotation.x = -reach * 0.75 + up * 0.55 + strike * 0.2 - jab * 1.1;
          bones[leg.lower].rotation.x = reach * 0.35 + up * 0.7 + strike * 0.5 - jab * 0.6;
          bones[leg.lower].position.y = feetAt[at].y + flight * 0.03 + Math.abs(reach) * 0.04 + crouch;
        } else {
          // The thighs stay where they are when the front rises. In a bound the long feet push off behind and swing
          // forward again under the body.
          bones[leg.upper].rotation.x = rear + reach * 0.3;
          bones[leg.lower].rotation.x = flight * 0.6 - rear * 0.15;
          bones[leg.lower].position.set(feetAt[at].x, feetAt[at].y + flight * 0.05 + Math.abs(reach) * 0.03 + crouch, feetAt[at].z - reach * 0.09);
        }
      });
      bones[HIPS].position.set(0, hipsAt.y + Math.sin(time * 3.4) * 0.003 + flight * 0.07 - crouch, hipsAt.z + strike * 0.05 - hurt * 0.05);
      bones[HIPS].rotation.set(-rear - flight * 0.12, 0, 0);
      // Quick breath in the flanks; the back arches as it gathers and straightens as it stretches.
      const breath = 1 + Math.sin(time * 3.4) * 0.02 * (1 - run);
      bones[SPINE].scale.set(breath, breath, 1);
      bones[SPINE].rotation.x = -Math.min(reach, 0) * 0.2 + up * 0.1;
      bones[CHEST].rotation.x = up * 0.12 - strike * 0.1;
      // The head is kept level whatever the body does, and turns to look about.
      bones[NECK].rotation.set(rear * 0.45 + flight * 0.1 + hurt * 0.3 + Math.sin(time * 0.8 + nth) * 0.04 * (1 - run), Math.sin(time * 0.47 + nth * 2) * 0.35 * (1 - run) * (1 - strike), 0);
      bones[HEAD].rotation.x = rear * 0.3 + Math.sin(time * 7) * 0.03 * Math.max(Math.sin(time * 0.9 + nth), 0) * (1 - run);
      // The nose never keeps still.
      bones[NOSE].rotation.x = Math.sin(time * 13) * 0.14;
      // The ears stand up and turn one by one; they are laid back along the neck in a run, in a fight and in fright.
      const back = Math.min(run * 1.5 + strike * 0.9 + hurt * 1.3, 1.6) * (1 - up * 0.6);
      for (const ear of ears) {
        const own = time * 0.6 + nth + (ear.side > 0 ? 0 : 2.4);
        const flick = Math.max(Math.sin(own * 3.1) - 0.9, 0) * 4;
        bones[ear.root].rotation.set(-back + Math.sin(own) * 0.1 - flick * 0.25, Math.sin(own * 0.7) * 0.5 * (1 - run), -ear.side * (0.1 + flick * 0.2));
        bones[ear.tip].rotation.x = -back * 0.25 + Math.sin(own * 1.3) * 0.06 - flight * 0.2;
      }
      bones[TAIL].rotation.x = -flight * 0.5 - up * 0.3;
    },
  };
}
