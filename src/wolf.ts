import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Gait, beat, type Beat } from './gait.ts';
import { plant, skinOver, type Joint, type Paint, type Ring } from './loft.ts';
import type { Beast } from './beasts.ts';

export interface WolfLook {
  coat: string;
  /** The pale fur of throat, chest, belly and the lower legs. */
  belly: string;
  eyes: string;
  size?: number;
}

/** How many wolves there are so far: the wolves of a pack differ a little in shade and size. */
let wolves = 0;

/**
 * A wolf as one skin over a skeleton, built like the sabercat: a deep narrow chest and a tucked waist, a strong neck
 * with a ruff, a long muzzle with fangs under it, pointed ears, long legs and a bushy tail carried low. A dark
 * saddle runs down its back, its underside is pale, and its eyes shine in the dusk. It trots with its paws planted,
 * turns its head and ears about when it stands, and snaps forward with its jaws wide to bite.
 */
export function wolf(look: WolfLook): Beast {
  const nth = wolves++;
  const coat = new THREE.Color(look.coat).multiplyScalar([1, 0.88, 1.1][nth % 3]);
  const belly = new THREE.Color(look.belly);
  const saddle = coat.clone().multiplyScalar(0.52);
  const ink = new THREE.Color('#15131a');
  const tooth = new THREE.Color('#fff5d4');
  const shade = new THREE.Color();
  // A wolf's coat is grizzled: every point is a touch lighter or darker than its neighbours.
  let points = 0;
  const fleck = (): number => 0.88 + Math.abs((Math.sin(++points * 12.9898) * 43758.5453) % 1) * 0.24;
  /** Fur round the body: the dark saddle on top, the coat on the flanks, pale underneath. */
  const fur: Paint = (round) => shade.copy(coat).lerp(saddle, THREE.MathUtils.smoothstep(round, 0.45, 0.95)).lerp(belly, THREE.MathUtils.smoothstep(-round, 0.25, 0.8)).multiplyScalar(fleck());

  // Bones: where each joint lies, and the joint it hangs on.
  const HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4, TAIL = 5;
  const joints: Joint[] = [
    [0, 0.82, -0.5, -1], [0, 0.82, -0.05, HIPS], [0, 0.86, 0.4, SPINE], [0, 0.98, 0.66, CHEST], [0, 1.12, 0.86, NECK],
    [0, 0.84, -0.72, HIPS], [0, 0.7, -0.98, TAIL], [0, 0.56, -1.2, TAIL + 1],
  ];
  const jaw = joints.length;
  joints.push([0, 1.035, 0.98, HEAD]);
  const ears: number[] = [];
  const { loft, build } = skinOver(joints);
  const legs: { upper: number; lower: number; beat: Beat; front: boolean }[] = [];
  for (const front of [true, false]) {
    for (const side of [1, -1]) {
      const upper = joints.length;
      const x = side * 0.14;
      const z = front ? 0.5 : -0.5;
      joints.push([x, 0.72, z, front ? CHEST : HIPS], [x, 0.4, front ? 0.47 : -0.44, upper]);
      const paw = joints.length;
      joints.push([x, 0.081, z, upper + 1]);
      legs.push({ upper, lower: upper + 1, beat: beat(side < 0, front), front });
      for (const toe of [-1, 0, 1]) {
        const u = x + toe * 0.05;
        const tip = z + 0.15 - Math.abs(toe) * 0.022;
        loft([[u, 0.05, z + 0.02, 0.034, 0.04, paw], [u, 0.048, tip - 0.03, 0.038, 0.042, paw], [u, 0.032, tip, 0.024, 0.026, paw]], 'z', (round) => (round < -0.48 ? ink : shade.copy(belly).multiplyScalar(fleck())), 6);
      }
      // The leg grows pale towards the paw.
      const stocking: Paint = (_round, ring) => shade.copy(coat).lerp(belly, ring > 2 ? 0.7 : 0.15).multiplyScalar(fleck());
      loft(front
        ? [[x, 0.9, 0.5, 0.085, 0.15, upper], [x, 0.64, 0.5, 0.075, 0.115, upper], [x, 0.4, 0.47, 0.05, 0.062, upper, upper + 1, 0.5], [x, 0.2, 0.49, 0.046, 0.05, paw], [x, 0.07, 0.5, 0.05, 0.056, paw], [x, 0.042, 0.525, 0.07, 0.082, paw], [x, 0, 0.525, 0.066, 0.076, paw]]
        : [[x, 0.9, -0.5, 0.09, 0.17, upper], [x, 0.6, -0.46, 0.09, 0.15, upper], [x, 0.4, -0.42, 0.055, 0.078, upper, upper + 1, 0.5], [x, 0.22, -0.54, 0.036, 0.046, upper + 1], [x, 0.07, -0.5, 0.05, 0.056, paw], [x, 0.042, -0.475, 0.07, 0.084, paw], [x, 0, -0.475, 0.066, 0.078, paw]],
      'y', stocking, 8);
    }
  }
  // Rump to nose: strong hindquarters, a waist drawn up behind the ribs, the chest deepest between the forelegs, and
  // a head carried a little above the shoulders on a thick neck.
  const profile: Ring[] = [
    [0, 0.83, -0.76, 0.07, 0.1, HIPS], [0, 0.83, -0.66, 0.19, 0.21, HIPS], [0, 0.82, -0.46, 0.225, 0.245, HIPS], [0, 0.85, -0.24, 0.19, 0.18, HIPS, SPINE, 0.6],
    [0, 0.82, 0, 0.205, 0.22, SPINE], [0, 0.79, 0.22, 0.235, 0.285, SPINE, CHEST, 0.6], [0, 0.8, 0.44, 0.245, 0.32, CHEST], [0, 0.9, 0.6, 0.205, 0.265, CHEST, NECK, 0.4],
    [0, 1.0, 0.74, 0.18, 0.22, NECK, HEAD, 0.3], [0, 1.1, 0.86, 0.158, 0.165, HEAD], [0, 1.12, 0.96, 0.152, 0.148, HEAD], [0, 1.1, 1.05, 0.112, 0.108, HEAD],
    [0, 1.068, 1.16, 0.075, 0.07, HEAD], [0, 1.055, 1.28, 0.06, 0.055, HEAD], [0, 1.055, 1.335, 0.04, 0.035, HEAD],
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
    // The muzzle is pale at its sides and dark along its bridge.
    if (ring >= rings.length - 3) return shade.copy(round > 0.5 ? saddle : belly).multiplyScalar(fleck());
    return fur(round, ring);
  }, 14);
  // The lower jaw, which drops open to bite.
  loft([[0, 1.012, 1.0, 0.085, 0.045, jaw], [0, 0.998, 1.15, 0.06, 0.034, jaw], [0, 1.002, 1.285, 0.038, 0.025, jaw]], 'z', (round) => (round > 0.3 ? ink : shade.copy(belly)));
  // A bushy tail, thickest in its middle, dark at its tip.
  loft([[0, 0.84, -0.7, 0.06, 0.06, TAIL], [0, 0.76, -0.86, 0.085, 0.085, TAIL], [0, 0.68, -1.0, 0.1, 0.1, TAIL, TAIL + 1, 0.5], [0, 0.6, -1.14, 0.095, 0.095, TAIL + 1], [0, 0.54, -1.26, 0.075, 0.075, TAIL + 1, TAIL + 2, 0.5], [0, 0.5, -1.36, 0.04, 0.04, TAIL + 2], [0, 0.49, -1.42, 0.008, 0.008, TAIL + 2]],
    'z', (round, ring) => (ring > 4 ? shade.copy(ink) : shade.copy(coat).lerp(saddle, round > 0.3 ? 0.6 : 0).lerp(belly, round < -0.5 ? 0.5 : 0).multiplyScalar(fleck())), 8);
  for (const s of [-1, 1]) {
    const ear = joints.length;
    ears.push(ear);
    joints.push([s * 0.1, 1.23, 0.9, HEAD]);
    // A pointed ear: pale inside, dark behind and at its tip.
    loft([[s * 0.095, 1.21, 0.9, 0.062, 0.036, ear], [s * 0.112, 1.32, 0.89, 0.046, 0.025, ear], [s * 0.122, 1.41, 0.885, 0.007, 0.005, ear]],
      'y', (round, ring) => (ring === 2 ? saddle : round > 0.5 ? shade.set('#9c9096') : saddle), 8, new THREE.Euler(0, s * 0.35, -s * 0.12));
    // The ruff: two tufts of long fur that hang from the cheek down the neck.
    for (let i = 0; i < 2; i++) {
      const z = 0.8 + i * 0.1;
      loft([[s * 0.12, 1.08, z, 0.06, 0.085, HEAD], [s * 0.18, 0.96, z - 0.04, 0.07, 0.085, HEAD, NECK, 0.5], [s * (0.25 - i * 0.02), 0.82 + i * 0.03, z - 0.14, 0.005, 0.006, NECK]],
        'y', () => shade.copy(i ? belly : coat).multiplyScalar(fleck()), 7);
    }
    // A fang under the lip, to each side.
    loft([[s * 0.048, 1.02, 1.255, 0.013, 0.013, HEAD], [s * 0.05, 0.955, 1.262, 0.002, 0.002, HEAD]], 'y', () => tooth, 5);
  }
  const { body, bones } = build();
  // Eyes that shine in the dusk, each with a point of light. They hang on the head's bone and are not part of the
  // skin, because the skin cannot shine.
  const bead = new THREE.SphereGeometry(0.026, 8, 6);
  const spark = new THREE.SphereGeometry(0.007, 5, 4);
  bones[HEAD].add(
    new THREE.Mesh(mergeGeometries([bead.clone().translate(0.098, -0.012, 0.185), bead.translate(-0.098, -0.012, 0.185)]), new THREE.MeshStandardMaterial({ color: '#1a1206', roughness: 0.3, emissive: look.eyes, emissiveIntensity: 1.1 })),
    new THREE.Mesh(mergeGeometries([spark.clone().translate(0.11, 0.0, 0.2), spark.translate(-0.11, 0.0, 0.2)]), new THREE.MeshBasicMaterial({ color: '#fff8ec' })),
  );
  const group = new THREE.Group();
  group.add(body);
  const scale = (look.size ?? 0.82) * [1, 1.06, 0.95][nth % 3];
  group.scale.setScalar(scale);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  const hipsAt = bones[HIPS].position.clone();
  // Its legs go by how fast it is going: a walk when it prowls, a trot when it hunts (src/gait.ts).
  const gait = new Gait(0.64 * scale, 2.8, [0.32, 0.5]);
  return {
    group: wrapper,
    // It walks and trots by itself: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      gait.at(time, moving ? speed ?? 1.1 : 0);
      const { going, run } = gait;
      const strike = Math.sin(attack * Math.PI);
      // The body dips twice in a stride and sways with it.
      bones[HIPS].position.set(0, hipsAt.y + Math.sin(time * 2.2) * 0.012 - (0.012 + run * 0.035) * going * (0.5 + 0.5 * gait.pulse) - hurt * 0.05, hipsAt.z + strike * 0.32 - hurt * 0.12);
      bones[HIPS].rotation.x = hurt * 0.12;
      bones[SPINE].rotation.set(Math.sin(gait.strides * Math.PI * 4) * 0.03 * going, Math.sin(gait.strides * Math.PI * 2) * 0.06 * going, 0);
      bones[CHEST].rotation.x = -strike * 0.18 + Math.sin(time * 2.2) * 0.012;
      for (const leg of legs) {
        const stride = gait.limb(leg.beat, 0.3 * Math.cos(leg.beat.trot * Math.PI * 2));
        const lift = stride.lift;
        const fold = lift * (leg.front ? 0.9 : -0.75);
        const reach = -stride.reach * gait.swing;
        bones[leg.upper].rotation.x = reach - fold * 0.5 - (leg.front ? strike * 0.7 : -strike * 0.25);
        bones[leg.lower].rotation.x = fold;
        bones[leg.lower + 1].rotation.x = -reach - fold * 0.5 + lift * 0.44;
        // The shoulder or hip is shifted so that a paw on the ground stays on it and a lifted one clears it.
        plant(bones, joints, leg.upper, leg.lower + 1, [0, -0.081, 0.14], 0.09 * lift, 1 - strike);
      }
      // The jaws hang a little open as it pants, and gape to bite.
      bones[jaw].rotation.x = 0.05 + Math.max(Math.sin(time * 5.5), 0) * 0.04 * (0.4 + 0.6 * run) + strike * 0.7 + hurt * 0.25;
      // The ears turn towards what it hears, each by itself, and lie back as it bites or is struck.
      ears.forEach((ear, at) => bones[ear].rotation.set(-0.1 - strike * 0.9 - hurt * 0.7 + Math.sin(time * 2.1 + at * 2.3) * 0.1, Math.sin(time * 0.7 + at * 1.9) * 0.25 * (1 - strike), 0));
      // It carries its head low when it trots, looks about when it stands, and thrusts it out to bite.
      bones[NECK].rotation.set(-strike * 0.3 + hurt * 0.4 + going * 0.2 + (1 - going) * (0.05 + Math.sin(time * 0.9 + nth) * 0.06), Math.sin(time * 0.6 + nth * 2) * 0.4 * (1 - going), 0);
      bones[HEAD].rotation.x = strike * 0.45 - hurt * 0.2 - going * 0.1;
      // The tail hangs low and sways; in a trot it streams out behind.
      const sway = time * (1.8 + run * 4.2);
      for (let k = 0; k < 3; k++) bones[TAIL + k].rotation.set(hurt * 0.3 - run * 0.18, Math.sin(sway - k * 0.9) * (0.12 + k * 0.1), 0);
    },
  };
}
