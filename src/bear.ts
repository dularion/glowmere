import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Gait, beat, type Beat } from './gait.ts';
import { plant, skinOver, type Joint, type Paint, type Ring } from './loft.ts';
import type { Beast } from './beasts.ts';

export interface BearLook {
  coat: string;
  /** The pale fur of the muzzle and the throat. */
  muzzle: string;
  eyes: string;
  size?: number;
}

/** How many bears there are so far: the bears of a wood differ a little in shade and size. */
let bears = 0;

/**
 * A bear as one skin over a skeleton, built like the wolf: a barrel of a body with a hump over the shoulders that
 * is its highest point, a broad head carried low on a thick neck, a short pale muzzle, small round ears, a stub of
 * a tail, and four heavy legs that stand flat on broad clawed paws. It ambles with a roll of its shoulders, sways
 * its head and sniffs when it stands, and to strike it heaves its forequarters up, opens its jaws and brings one
 * forepaw round and down.
 */
export function bear(look: BearLook): Beast {
  const nth = bears++;
  const coat = new THREE.Color(look.coat).multiplyScalar([1, 0.9, 1.1][nth % 3]);
  const muzzle = new THREE.Color(look.muzzle);
  const back = coat.clone().multiplyScalar(0.74);
  const ink = new THREE.Color('#17131a');
  const tooth = new THREE.Color('#fff5d4');
  const claw = new THREE.Color('#d8ccb0');
  const shade = new THREE.Color();
  // Shaggy fur: every point is a touch lighter or darker than its neighbours.
  let points = 0;
  const fleck = (): number => 0.84 + Math.abs((Math.sin(++points * 12.9898) * 43758.5453) % 1) * 0.32;
  /** Fur round the body: darkest along the back, a little paler underneath. */
  const fur: Paint = (round) => shade.copy(coat).lerp(back, THREE.MathUtils.smoothstep(round, 0.4, 0.95)).lerp(muzzle, THREE.MathUtils.smoothstep(-round, 0.5, 1) * 0.25).multiplyScalar(fleck());

  // Bones: where each joint lies, and the joint it hangs on.
  const HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4, TAIL = 5;
  const joints: Joint[] = [[0, 0.95, -0.55, -1], [0, 0.98, -0.05, HIPS], [0, 1.02, 0.42, SPINE], [0, 1.0, 0.72, CHEST], [0, 0.98, 0.95, NECK], [0, 0.97, -0.84, HIPS]];
  const jaw = joints.length;
  joints.push([0, 0.9, 1.0, HEAD]);
  const ears: number[] = [];
  const { loft, build } = skinOver(joints);
  const legs: { upper: number; lower: number; beat: Beat; front: boolean; side: number }[] = [];
  for (const front of [true, false]) {
    for (const side of [1, -1]) {
      const upper = joints.length;
      const x = side * 0.25;
      const z = front ? 0.45 : -0.5;
      joints.push([x, 0.8, z, front ? CHEST : HIPS], [x, 0.44, front ? 0.43 : -0.44, upper]);
      const paw = joints.length;
      joints.push([x, 0.1, z, upper + 1]);
      legs.push({ upper, lower: upper + 1, beat: beat(side < 0, front), front, side });
      // Four toes on a broad paw, each with a long pale claw.
      for (const toe of [-1.5, -0.5, 0.5, 1.5]) {
        const u = x + toe * 0.055;
        const tip = z + 0.2 - Math.abs(toe) * 0.016;
        loft([[u, 0.055, z + 0.04, 0.04, 0.046, paw], [u, 0.05, tip - 0.03, 0.042, 0.046, paw], [u, 0.036, tip, 0.026, 0.028, paw]], 'z', (round) => (round < -0.5 ? ink : shade.copy(back).multiplyScalar(fleck())), 6);
        loft([[u, 0.04, tip - 0.01, 0.012, 0.014, paw], [u, 0.03, tip + 0.05, 0.008, 0.01, paw], [u, 0.008, tip + 0.085, 0.001, 0.001, paw]], 'z', () => claw, 4);
      }
      // The leg grows darker towards the paw.
      const sock: Paint = (_round, ring) => shade.copy(coat).lerp(back, ring > 2 ? 0.75 : 0.2).multiplyScalar(fleck());
      loft(front
        ? [[x * 0.86, 0.98, 0.45, 0.09, 0.17, upper], [x, 0.74, 0.45, 0.135, 0.165, upper], [x, 0.44, 0.43, 0.105, 0.12, upper, upper + 1, 0.5], [x, 0.24, 0.45, 0.095, 0.105, paw], [x, 0.09, 0.46, 0.1, 0.11, paw], [x, 0.05, 0.5, 0.125, 0.15, paw], [x, 0, 0.5, 0.12, 0.14, paw]]
        : [[x * 0.86, 0.98, -0.5, 0.1, 0.2, upper], [x, 0.72, -0.47, 0.15, 0.2, upper], [x, 0.44, -0.44, 0.11, 0.13, upper, upper + 1, 0.5], [x, 0.25, -0.53, 0.09, 0.1, upper + 1], [x, 0.09, -0.5, 0.1, 0.11, paw], [x, 0.05, -0.45, 0.125, 0.16, paw], [x, 0, -0.45, 0.12, 0.15, paw]],
      'y', sock, 8);
    }
  }
  // Rump to nose: round hindquarters, a barrel of a belly, the hump over the shoulders, and a broad head carried low.
  const profile: Ring[] = [
    [0, 0.95, -0.9, 0.1, 0.12, HIPS], [0, 0.95, -0.78, 0.3, 0.32, HIPS], [0, 0.94, -0.52, 0.38, 0.41, HIPS], [0, 0.95, -0.26, 0.37, 0.39, HIPS, SPINE, 0.6],
    [0, 0.96, 0, 0.385, 0.41, SPINE], [0, 1.0, 0.24, 0.395, 0.45, SPINE, CHEST, 0.6], [0, 1.06, 0.44, 0.385, 0.49, CHEST], [0, 1.03, 0.62, 0.32, 0.39, CHEST, NECK, 0.4],
    [0, 1.0, 0.78, 0.27, 0.31, NECK, HEAD, 0.3], [0, 1.0, 0.92, 0.25, 0.26, HEAD], [0, 1.0, 1.04, 0.225, 0.225, HEAD], [0, 0.965, 1.15, 0.15, 0.15, HEAD],
    [0, 0.935, 1.25, 0.108, 0.098, HEAD], [0, 0.925, 1.35, 0.092, 0.082, HEAD], [0, 0.925, 1.4, 0.055, 0.05, HEAD],
  ];
  // Between the rings of the trunk lie more, so the skin bends evenly.
  const rings: Ring[] = [];
  profile.forEach((row, i) => {
    rings.push(row);
    if (i < 1 || i > 7) return;
    const next = profile[i + 1];
    const mid = row.slice() as Ring;
    for (const j of [0, 1, 2, 3, 4] as const) mid[j] = THREE.MathUtils.lerp(row[j], next[j], 0.5);
    rings.push(mid);
  });
  loft(rings, 'z', (round, ring) => {
    if (ring === rings.length - 1) return ink;
    // The muzzle is pale.
    if (ring >= rings.length - 3) return shade.copy(muzzle).multiplyScalar(fleck());
    return fur(round, ring);
  }, 14);
  // The lower jaw, which drops open to roar.
  loft([[0, 0.885, 1.03, 0.11, 0.05, jaw], [0, 0.872, 1.2, 0.085, 0.04, jaw], [0, 0.878, 1.34, 0.055, 0.03, jaw]], 'z', (round) => (round > 0.3 ? shade.set('#3a1418') : shade.copy(muzzle).multiplyScalar(0.9)));
  // A stub of a tail.
  loft([[0, 0.98, -0.86, 0.06, 0.06, TAIL], [0, 0.95, -0.96, 0.05, 0.05, TAIL], [0, 0.92, -1.02, 0.01, 0.01, TAIL]], 'z', fur, 6);
  for (const s of [-1, 1]) {
    const ear = joints.length;
    ears.push(ear);
    joints.push([s * 0.17, 1.19, 0.95, HEAD]);
    // A small round ear, paler inside.
    loft([[s * 0.165, 1.17, 0.95, 0.075, 0.04, ear], [s * 0.185, 1.25, 0.945, 0.07, 0.034, ear], [s * 0.19, 1.305, 0.94, 0.03, 0.014, ear]],
      'y', (round) => (round > 0.5 ? shade.copy(muzzle).multiplyScalar(0.8) : shade.copy(back)), 8, new THREE.Euler(0, s * 0.3, -s * 0.2));
    // A fang to each side, under the lip.
    loft([[s * 0.062, 0.9, 1.33, 0.016, 0.016, HEAD], [s * 0.064, 0.83, 1.335, 0.002, 0.002, HEAD]], 'y', () => tooth, 5);
  }
  const { body, bones } = build();
  // Small eyes that shine in the dusk, each with a point of light. They hang on the head's bone and are not part of
  // the skin, because the skin cannot shine.
  const bead = new THREE.SphereGeometry(0.026, 8, 6);
  const spark = new THREE.SphereGeometry(0.007, 5, 4);
  bones[HEAD].add(
    new THREE.Mesh(mergeGeometries([bead.clone().translate(0.118, 0.075, 0.185), bead.translate(-0.118, 0.075, 0.185)]), new THREE.MeshStandardMaterial({ color: '#1a1206', roughness: 0.3, emissive: look.eyes, emissiveIntensity: 1.1 })),
    new THREE.Mesh(mergeGeometries([spark.clone().translate(0.128, 0.086, 0.2), spark.translate(-0.108, 0.086, 0.2)]), new THREE.MeshBasicMaterial({ color: '#fff8ec' })),
  );
  const group = new THREE.Group();
  group.add(body);
  const scale = (look.size ?? 1.12) * [1, 1.07, 0.94][nth % 3];
  group.scale.setScalar(scale);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  const hipsAt = bones[HIPS].position.clone();
  // Its legs go by how fast it is going: an amble when it wanders, a lumbering run when it charges (src/gait.ts).
  const gait = new Gait(0.8 * scale, 2.2, [0.28, 0.44]);
  return {
    group: wrapper,
    // It walks and runs by itself: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      gait.at(time, moving ? speed ?? 1.1 : 0);
      const { going, run } = gait;
      // A blow: up in the first half, down with the paw in the second.
      const strike = Math.sin(attack * Math.PI);
      const swipe = attack > 0.4 ? Math.sin(Math.min((attack - 0.4) / 0.6, 1) * Math.PI) : 0;
      const roll = Math.sin(gait.strides * Math.PI * 2);
      // The body dips with each pair of steps and rolls from side to side.
      bones[HIPS].position.set(roll * 0.03 * going, hipsAt.y + Math.sin(time * 1.6) * 0.012 - (0.015 + run * 0.04) * going * (0.5 + 0.5 * gait.pulse) - hurt * 0.05, hipsAt.z + strike * 0.2 - hurt * 0.12);
      bones[HIPS].rotation.set(hurt * 0.1, 0, roll * 0.035 * going);
      bones[SPINE].rotation.set(-strike * 0.2 + Math.sin(gait.strides * Math.PI * 4) * 0.025 * going, roll * 0.06 * going, -roll * 0.05 * going);
      // To strike it heaves its forequarters up.
      bones[CHEST].rotation.set(-strike * 0.3 + Math.sin(time * 1.6) * 0.012, 0, -roll * 0.04 * going);
      const breath = 1 + Math.sin(time * 1.6) * 0.018;
      bones[SPINE].scale.set(breath, breath, 1);
      for (const leg of legs) {
        const stride = gait.limb(leg.beat, 0.3 * Math.cos(leg.beat.trot * Math.PI * 2));
        const lift = stride.lift;
        const fold = lift * (leg.front ? 0.8 : -0.65);
        const reach = -stride.reach * gait.swing;
        // The right forepaw is the one that strikes: back and up, then round and down.
        const blow = leg.front && leg.side > 0 ? strike * 1.25 - swipe * 0.9 : leg.front ? strike * 0.45 : -strike * 0.2;
        bones[leg.upper].rotation.set(reach - fold * 0.5 - blow, 0, leg.front && leg.side > 0 ? -swipe * 0.35 : 0);
        bones[leg.lower].rotation.x = fold + (leg.front && leg.side > 0 ? -strike * 0.7 + swipe * 0.5 : 0);
        bones[leg.lower + 1].rotation.x = -reach - fold * 0.5 + lift * 0.4;
        // The shoulder or hip is shifted so that a paw on the ground stays on it and a lifted one clears it.
        plant(bones, joints, leg.upper, leg.lower + 1, [0, -0.1, 0.16], 0.1 * lift, leg.front ? 1 - strike : 1);
      }
      // The jaws hang a little open as it huffs, and gape to roar.
      bones[jaw].rotation.x = 0.04 + Math.max(Math.sin(time * 3.2), 0) * 0.04 + strike * 0.75 + hurt * 0.3;
      // The ears turn about, each by itself, and lie back as it strikes or is struck.
      ears.forEach((ear, at) => bones[ear].rotation.set(-strike * 0.6 - hurt * 0.5 + Math.sin(time * 1.7 + at * 2.3) * 0.08, Math.sin(time * 0.6 + at * 1.9) * 0.2 * (1 - strike), 0));
      // It carries its head low and sways it when it walks, lifts it to sniff when it stands, and throws it up to roar.
      bones[NECK].rotation.set(-strike * 0.12 + hurt * 0.35 + going * 0.14 + (1 - going) * (0.12 * Math.sin(time * 0.5 + nth) - 0.04), (Math.sin(time * 0.45 + nth * 2) * 0.45 * (1 - going) + roll * 0.12 * going) * (1 - strike), 0);
      bones[HEAD].rotation.set(strike * 0.2 - hurt * 0.2 + going * 0.08, roll * 0.06 * going, 0);
      bones[TAIL].rotation.x = hurt * 0.4 + Math.sin(time * 2.4) * 0.08;
    },
  };
}
