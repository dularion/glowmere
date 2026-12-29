import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beast } from './beasts.ts';
import { skinOver, type Joint, type Paint } from './loft.ts';

export interface RatLook {
  coat: string;
  belly: string;
  /** The bare skin of ears, nose, feet and tail. */
  skin: string;
  eyes: string;
  /** How well fed it is: 1 is lean. */
  girth?: number;
  size?: number;
}

/** How many rats there are so far: the rats of a pack differ a little in shade and size, and their tails curl either way. */
let rats = 0;

/**
 * A rat as one skin over a skeleton: a low body with an arched back that is heaviest at the haunches, a wedge of a
 * head carried near the ground, round ears, whiskers, short forelegs, long hind feet and a bare tail as long as the
 * body. It scurries with its tail held off the ground, sniffs while it rests, and now and then sits up on its haunches.
 */
export function rat(look: RatLook): Beast {
  const nth = rats++;
  const g = look.girth ?? 1;
  const coat = new THREE.Color(look.coat).multiplyScalar([1, 0.86, 1.12][nth % 3]);
  const belly = new THREE.Color(look.belly);
  const bare = new THREE.Color(look.skin);
  const shade = new THREE.Color();
  // A coat is never one colour: every point is a touch lighter or darker than its neighbours.
  let points = 0;
  const fleck = (): number => 0.9 + Math.abs((Math.sin(++points * 12.9898) * 43758.5453) % 1) * 0.2;
  /** Fur round the body: dark along the back, the coat on the flanks, pale underneath. */
  const fur: Paint = (round) => shade.copy(coat).multiplyScalar(round > 0.6 ? 0.76 : 1).lerp(belly, THREE.MathUtils.smoothstep(-round, -0.1, 0.75)).multiplyScalar(fleck());
  const naked: Paint = () => shade.copy(bare);

  // Bones: where each joint lies, and the joint it hangs on.
  const HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4, NOSE = 5, TAIL = 6, TAIL_BONES = 5;
  const joints: Joint[] = [
    [0, 0.3, -0.34, -1], [0, 0.3, -0.1, HIPS], [0, 0.27, 0.14, SPINE], [0, 0.26, 0.34, CHEST], [0, 0.265, 0.45, NECK], [0, 0.21, 0.74, HEAD],
    [0, 0.19, -0.58, HIPS], [0, 0.1, -0.8, TAIL], [0, 0.05, -1.04, TAIL + 1], [0, 0.035, -1.28, TAIL + 2], [0, 0.032, -1.5, TAIL + 3],
  ];
  const { loft, build } = skinOver(joints);
  /** A foot flat on the ground: a sole from the heel to the ball, and three toes spread out from it. */
  const foot = (x: number, heel: number, ball: number, tip: number, wide: number, bone: number): void => {
    loft([[x, 0.026, heel, wide * 0.6, 0.02, bone], [x, 0.022, (heel + ball) / 2, wide * 0.85, 0.02, bone], [x, 0.016, ball, wide, 0.013, bone]], 'z', naked, 6);
    for (const toe of [-1, 0, 1]) {
      loft([[x + toe * wide * 0.6, 0.014, ball - (tip - ball) * 0.15, 0.011, 0.009, bone], [x + toe * wide * 1.25, 0.008, tip - Math.abs(toe) * (tip - ball) * 0.2, 0.004, 0.004, bone]], 'z', naked, 3);
    }
  };
  const legs: { upper: number; lower: number; phase: number; front: boolean }[] = [];
  for (const front of [true, false]) {
    for (const side of [1, -1]) {
      const [upper, lower] = [joints.length, joints.length + 1];
      const x = side * (front ? 0.105 : 0.155) * g;
      legs.push({ upper, lower, phase: (side === 1) === front ? 0 : Math.PI, front });
      // The leg is thinly furred towards the foot: the skin shows through.
      const shank: Paint = (_round, ring) => shade.copy(coat).lerp(belly, 0.3).lerp(bare, ring > 1 ? 0.75 : 0).multiplyScalar(fleck());
      if (front) {
        // Shoulder to wrist: the upper arm lies inside the chest, the leg comes out under it. The lower bone is the forearm.
        joints.push([x, 0.22, 0.22, CHEST], [x, 0.11, 0.235, upper]);
        loft([[x * 0.9, 0.26, 0.22, 0.035, 0.06, upper], [x * 0.95, 0.18, 0.22, 0.04, 0.06, upper], [x * 1.03, 0.12, 0.235, 0.034, 0.04, upper, lower, 0.5], [x * 1.05, 0.06, 0.25, 0.024, 0.027, lower], [x * 1.05, 0.02, 0.26, 0.022, 0.024, lower]], 'y', shank, 7);
        foot(x * 1.05, 0.235, 0.295, 0.35, 0.03, lower);
      } else {
        // The haunch is a round swell on the flank; under it the long foot lies flat on the ground. The lower bone is the foot.
        joints.push([x, 0.28, -0.3, HIPS], [x, 0.05, -0.38, upper]);
        loft([[x * 0.55, 0.22, -0.29, 0.19, 0.15, upper], [x * 1.02, 0.2, -0.29, 0.165, 0.13, upper], [x * 1.25, 0.185, -0.285, 0.125, 0.1, upper], [x * 1.36, 0.18, -0.28, 0.065, 0.055, upper]],
          'x', (round) => shade.copy(coat).lerp(belly, THREE.MathUtils.smoothstep(-round, -0.4, 0.9) * 0.6).multiplyScalar(fleck()), 12);
        loft([[x * 1.06, 0.14, -0.33, 0.045, 0.07, upper], [x * 1.06, 0.07, -0.36, 0.034, 0.05, upper, lower, 0.5], [x * 1.06, 0.012, -0.4, 0.028, 0.035, lower]], 'y', shank, 7);
        foot(x * 1.06, -0.42, -0.2, -0.11, 0.036, lower);
      }
    }
  }
  // Rump to nose. The back is highest over the haunches and falls away to a head that is carried low.
  loft([
    [0, 0.19, -0.6, 0.045, 0.05, HIPS], [0, 0.23, -0.54, 0.12 * g, 0.13, HIPS], [0, 0.275, -0.42, 0.175 * g, 0.195, HIPS], [0, 0.295, -0.26, 0.2 * g, 0.22, HIPS, SPINE, 0.3],
    [0, 0.295, -0.08, 0.195 * g, 0.215, SPINE], [0, 0.275, 0.08, 0.175 * g, 0.19, SPINE, CHEST, 0.5], [0, 0.255, 0.22, 0.15 * g, 0.16, CHEST], [0, 0.25, 0.34, 0.12, 0.125, CHEST, NECK, 0.5],
    [0, 0.26, 0.44, 0.105, 0.105, NECK, HEAD, 0.6], [0, 0.27, 0.53, 0.1, 0.1, HEAD], [0, 0.254, 0.62, 0.08, 0.08, HEAD], [0, 0.23, 0.71, 0.058, 0.058, HEAD],
    [0, 0.21, 0.78, 0.04, 0.04, HEAD, NOSE, 0.6], [0, 0.205, 0.82, 0.022, 0.022, NOSE],
  ], 'z', (round, ring) => (ring === 13 ? naked(round, ring) : ring === 12 ? fur(round, ring).lerp(bare, 0.5) : fur(round, ring)), 12);
  // The tail: bare, ringed, thick at the root and thin as a string at its end.
  loft([
    [0, 0.19, -0.56, 0.05, 0.05, TAIL], [0, 0.15, -0.68, 0.04, 0.04, TAIL], [0, 0.1, -0.8, 0.034, 0.034, TAIL, TAIL + 1, 0.5], [0, 0.065, -0.92, 0.03, 0.03, TAIL + 1],
    [0, 0.05, -1.04, 0.026, 0.026, TAIL + 1, TAIL + 2, 0.5], [0, 0.04, -1.16, 0.022, 0.022, TAIL + 2], [0, 0.035, -1.28, 0.018, 0.018, TAIL + 2, TAIL + 3, 0.5], [0, 0.032, -1.4, 0.014, 0.014, TAIL + 3],
    [0, 0.032, -1.5, 0.011, 0.011, TAIL + 3, TAIL + 4, 0.5], [0, 0.035, -1.62, 0.007, 0.007, TAIL + 4], [0, 0.04, -1.72, 0.003, 0.003, TAIL + 4],
  ], 'z', (round, ring) => shade.copy(bare).multiplyScalar((ring % 2 ? 0.8 : 0.92) * (round > 0.5 ? 0.85 : 1)), 6);
  for (const side of [-1, 1]) {
    // A round ear, pink inside, turned outwards and laid back a little.
    loft([[side * 0.07, 0.335, 0.455, 0.034, 0.012, HEAD], [side * 0.07, 0.38, 0.455, 0.064, 0.012, HEAD], [side * 0.07, 0.425, 0.455, 0.064, 0.01, HEAD], [side * 0.07, 0.46, 0.455, 0.038, 0.008, HEAD]],
      'y', (round) => (round > 0.3 ? naked(round, 0) : shade.copy(bare).lerp(coat, 0.45)), 8, new THREE.Euler(-0.25, side * 0.6, -side * 0.35));
    // Three whiskers, which move with the nose.
    for (const [far, y, z] of [[0.2, 0.26, 0.69], [0.21, 0.21, 0.67], [0.18, 0.165, 0.69]]) {
      loft([[side * 0.04, 0.215, 0.745, 0.003, 0.003, NOSE], [side * far, y, z, 0.0008, 0.0008, NOSE]], 'x', () => shade.set('#b8b0a4'), 3);
    }
    // A gnawing tooth, yellow as a rat's are: only its end shows under the lip.
    loft([[side * 0.008, 0.19, 0.775, 0.007, 0.005, HEAD], [side * 0.008, 0.142, 0.78, 0.005, 0.0035, HEAD]], 'y', () => shade.set('#d8a858'), 4);
  }
  const { body, bones } = build(false);
  // Two dark beads of eyes, set high on the sides of the head, with a shine of their own. They hang on the head's
  // bone and are not part of the skin, because the skin cannot shine.
  const bead = new THREE.SphereGeometry(0.017, 7, 5);
  const eyes = mergeGeometries([bead.clone().translate(0.089, 0.04, 0.105), bead.translate(-0.089, 0.04, 0.105)]);
  bones[HEAD].add(new THREE.Mesh(eyes, new THREE.MeshStandardMaterial({ color: '#120a0a', roughness: 0.3, emissive: look.eyes, emissiveIntensity: 0.55 })));
  const group = new THREE.Group();
  group.add(body);
  group.scale.setScalar((look.size ?? 1) * [1, 1.07, 0.94][nth % 3]);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  const hipsAt = bones[HIPS].position.clone();
  const feetAt = legs.map((leg) => bones[leg.lower].position.clone());
  const curl = nth % 2 ? 1 : -1;
  // How much each tail bone turns up when the front of the body rises, so that the tail stays on the ground.
  const TAIL_LIFT = [1.56, -0.25, -0.19, -0.07, 0];
  // How far it has sat up and how far it is into a run (both 0 to 1), and when it last fought.
  let up = 0;
  let run = 0;
  let roused = -Infinity;
  let last = 0;
  return {
    group: wrapper,
    pose(time, { moving, attack, hurt }) {
      const step = Math.min(Math.max(time - last, 0), 0.1);
      last = time;
      if (attack > 0 || hurt > 0) roused = time;
      // Now and then a rat that has been left alone sits up on its haunches and tests the air.
      const sits = !moving && time - roused > 5 && Math.sin(time * 0.37) > 0.8;
      up += ((sits ? 1 : 0) - up) * Math.min(step * (sits ? 3.5 : 10), 1);
      run += ((moving ? 1 : 0) - run) * Math.min(step * 9, 1);
      const gait = time * 15;
      const strike = Math.sin(attack * Math.PI);
      // The front of the body comes up to sit and to bite. Haunches and tail stay where they are.
      const pitch = up * 0.66 + strike * 0.22;
      legs.forEach((leg, at) => {
        // A leg is back while `swing` is above 0, and off the ground while it comes forward again.
        const swing = Math.sin(gait + leg.phase) * run;
        const lifted = Math.max(-Math.cos(gait + leg.phase), 0) * run;
        if (leg.front) {
          // The forearm stays upright under the swinging upper arm, so the paw keeps flat. Forelegs reach out for a
          // bite and are held before the chest when it sits.
          bones[leg.upper].rotation.x = swing * 0.55 - strike * 0.5 - up * 0.45;
          bones[leg.lower].rotation.x = lifted * 0.35 - swing * 0.55 + up * 0.9;
          bones[leg.lower].position.y = feetAt[at].y + lifted * 0.05;
        } else {
          // The haunch only rocks; the long foot slides back and forth under it, flat on the ground.
          bones[leg.upper].rotation.x = swing * 0.15 + pitch;
          bones[leg.lower].rotation.x = -swing * 0.15;
          bones[leg.lower].position.set(feetAt[at].x, feetAt[at].y + lifted * 0.035 + Math.max(-swing, 0) * 0.01, feetAt[at].z - swing * 0.08);
        }
      });
      bones[HIPS].position.set(0, hipsAt.y + Math.sin(time * 4.5) * 0.004 + Math.abs(Math.sin(gait)) * 0.01 * run - up * 0.01, hipsAt.z + strike * 0.22 - hurt * 0.1);
      bones[HIPS].rotation.set(-pitch, -Math.sin(gait) * 0.04 * run, 0);
      // Quick breath in the flanks; the back snakes from side to side in a run.
      const breath = 1 + Math.sin(time * 4.5) * 0.015 * (1 - run);
      bones[SPINE].scale.set(breath, breath, 1);
      bones[SPINE].rotation.set(up * 0.1 - hurt * 0.1, Math.sin(gait) * 0.07 * run, 0);
      bones[CHEST].rotation.x = up * 0.15 - strike * 0.1;
      bones[NECK].rotation.set(up * 0.25 - strike * 0.3 + hurt * 0.35 - run * 0.06 + Math.sin(time * 0.9) * 0.05 * (1 - run), Math.sin(time * 0.6) * 0.3 * (1 - run) * (1 - up * 0.4), 0);
      // The head bobs in bursts of sniffing; the nose and the whiskers never keep still.
      bones[HEAD].rotation.x = up * 0.2 + strike * 0.5 - hurt * 0.15 + Math.sin(time * 9) * 0.035 * Math.max(Math.sin(time * 0.8), 0) * (1 - run);
      bones[NOSE].rotation.x = Math.sin(time * 14) * 0.1;
      // The tail lies in a curve on the ground and stirs; in a run it streams out straight behind, just clear of the ground.
      for (let k = 0; k < TAIL_BONES; k++) {
        const stir = Math.sin(time * 1.3 - k * 0.9) * (0.07 + k * 0.05) + curl * 0.16;
        const stream = Math.sin(time * 7.5 - k * 0.9) * (0.05 + k * 0.03);
        bones[TAIL + k].rotation.set(pitch * TAIL_LIFT[k] + run * (k === 0 ? 0.2 : k === 1 ? -0.08 : 0), stir * (1 - run) + stream * run, 0);
      }
    },
  };
}
