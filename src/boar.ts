import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Gait, beat, type Beat } from './gait.ts';
import { plant, skinOver, type Joint, type Paint, type Ring } from './loft.ts';
import type { Beast } from './beasts.ts';

export interface BoarLook {
  coat: string;
  /** The lighter hair of the belly and the legs. */
  belly: string;
  eyes: string;
  size?: number;
}

/** How many boars there are so far: the boars of a sounder differ a little in shade and size. */
let boars = 0;

/**
 * A wild boar as one skin over a skeleton, built like the wolf: all its weight in front, a hump over the shoulders
 * with a crest of dark bristles, a back that falls away to narrow hindquarters, short legs on cloven hooves, a long
 * head that ends in a flat snout, tusks that curve up out of the lower jaw, small ears and a thin tail with a tuft.
 * It roots about with its snout to the ground, walks and trots by its speed, and charges with its head down to
 * throw it up under its prey.
 */
export function boar(look: BoarLook): Beast {
  const nth = boars++;
  const coat = new THREE.Color(look.coat).multiplyScalar([1, 0.88, 1.1][nth % 3]);
  const belly = new THREE.Color(look.belly);
  const bristle = coat.clone().multiplyScalar(0.45);
  const ink = new THREE.Color('#1a1412');
  const ivory = new THREE.Color('#efe6c8');
  const shade = new THREE.Color();
  // Coarse hair: every point is a touch lighter or darker than its neighbours.
  let points = 0;
  const fleck = (): number => 0.85 + Math.abs((Math.sin(++points * 12.9898) * 43758.5453) % 1) * 0.3;
  /** Hair round the body: dark bristles along the back, the coat on the flanks, lighter underneath. */
  const hair: Paint = (round) => shade.copy(coat).lerp(bristle, THREE.MathUtils.smoothstep(round, 0.5, 0.95)).lerp(belly, THREE.MathUtils.smoothstep(-round, 0.35, 0.9)).multiplyScalar(fleck());

  // Bones: where each joint lies, and the joint it hangs on.
  const HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4, TAIL = 5;
  const joints: Joint[] = [[0, 0.62, -0.42, -1], [0, 0.66, -0.02, HIPS], [0, 0.7, 0.36, SPINE], [0, 0.66, 0.62, CHEST], [0, 0.58, 0.82, NECK], [0, 0.72, -0.66, HIPS], [0, 0.56, -0.79, TAIL]];
  const jaw = joints.length;
  joints.push([0, 0.5, 0.9, HEAD]);
  const ears: number[] = [];
  const { loft, build } = skinOver(joints);
  const legs: { upper: number; lower: number; beat: Beat; front: boolean }[] = [];
  for (const front of [true, false]) {
    for (const side of [1, -1]) {
      const upper = joints.length;
      const x = side * 0.17;
      const z = front ? 0.42 : -0.42;
      joints.push([x, 0.5, z, front ? CHEST : HIPS], [x, 0.27, front ? 0.4 : -0.36, upper]);
      const hoof = joints.length;
      joints.push([x, 0.07, z, upper + 1]);
      legs.push({ upper, lower: upper + 1, beat: beat(side < 0, front), front });
      // A short strong leg, lighter towards the foot, on a dark hoof.
      const shank: Paint = (_round, ring) => (ring > 3 ? shade.copy(ink) : shade.copy(coat).lerp(belly, ring > 1 ? 0.5 : 0.1).multiplyScalar(fleck()));
      loft(front
        ? [[x, 0.66, 0.42, 0.08, 0.15, upper], [x, 0.46, 0.42, 0.075, 0.11, upper], [x, 0.27, 0.4, 0.05, 0.058, upper, upper + 1, 0.5], [x, 0.15, 0.41, 0.04, 0.045, hoof], [x, 0.06, 0.42, 0.046, 0.052, hoof], [x, 0, 0.43, 0.052, 0.06, hoof]]
        : [[x, 0.66, -0.42, 0.07, 0.17, upper], [x, 0.44, -0.4, 0.08, 0.13, upper], [x, 0.27, -0.36, 0.05, 0.066, upper, upper + 1, 0.5], [x, 0.16, -0.44, 0.036, 0.044, upper + 1], [x, 0.06, -0.42, 0.046, 0.052, hoof], [x, 0, -0.41, 0.052, 0.06, hoof]],
      'y', shank, 8);
    }
  }
  // Rump to snout: narrow behind, highest and deepest over the shoulders, then a long head that slopes down to the snout's flat end.
  const profile: Ring[] = [
    [0, 0.66, -0.7, 0.08, 0.1, HIPS], [0, 0.66, -0.6, 0.2, 0.22, HIPS], [0, 0.66, -0.4, 0.25, 0.27, HIPS], [0, 0.68, -0.18, 0.26, 0.28, HIPS, SPINE, 0.6],
    [0, 0.7, 0.06, 0.28, 0.31, SPINE], [0, 0.74, 0.28, 0.3, 0.36, SPINE, CHEST, 0.6], [0, 0.76, 0.46, 0.29, 0.37, CHEST], [0, 0.72, 0.62, 0.25, 0.31, CHEST, NECK, 0.5],
    [0, 0.66, 0.76, 0.21, 0.25, NECK, HEAD, 0.4], [0, 0.6, 0.9, 0.18, 0.2, HEAD], [0, 0.55, 1.04, 0.13, 0.14, HEAD], [0, 0.5, 1.18, 0.095, 0.1, HEAD],
    [0, 0.47, 1.3, 0.085, 0.085, HEAD], [0, 0.47, 1.335, 0.07, 0.07, HEAD],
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
    // The snout's disc is bare, and the snout behind it paler than the head.
    if (ring === rings.length - 1) return shade.set('#9a6f68');
    if (ring >= rings.length - 3) return shade.copy(coat).lerp(belly, 0.45).multiplyScalar(fleck());
    return hair(round, ring);
  }, 14);
  // The crest: tufts of long dark bristles from the neck over the hump and down the back.
  for (const [z, top, bone, tall] of [[0.72, 0.9, NECK, 0.1], [0.58, 1.01, CHEST, 0.13], [0.44, 1.1, CHEST, 0.15], [0.3, 1.08, CHEST, 0.14], [0.14, 1.0, SPINE, 0.12], [-0.02, 0.96, SPINE, 0.1], [-0.2, 0.93, HIPS, 0.08]]) {
    loft([[0, top - 0.04, z, 0.04, 0.09, bone], [0, top + tall * 0.5, z - 0.03, 0.022, 0.06, bone], [0, top + tall, z - 0.07, 0.003, 0.008, bone]], 'y', () => shade.copy(bristle).multiplyScalar(fleck()), 6);
  }
  // The lower jaw, and the tusks that curve up out of it.
  loft([[0, 0.47, 0.92, 0.11, 0.05, jaw], [0, 0.425, 1.1, 0.075, 0.04, jaw], [0, 0.415, 1.26, 0.055, 0.03, jaw]], 'z', (round) => (round > 0.4 ? ink : shade.copy(belly).multiplyScalar(fleck())));
  // A thin tail that ends in a tuft.
  loft([[0, 0.72, -0.68, 0.03, 0.03, TAIL], [0, 0.63, -0.76, 0.02, 0.02, TAIL, TAIL + 1, 0.5], [0, 0.53, -0.8, 0.016, 0.016, TAIL + 1], [0, 0.45, -0.8, 0.036, 0.036, TAIL + 1], [0, 0.4, -0.8, 0.004, 0.004, TAIL + 1]],
    'y', (_round, ring) => (ring > 2 ? shade.copy(bristle) : shade.copy(coat).multiplyScalar(fleck())), 6);
  for (const s of [-1, 1]) {
    loft([[s * 0.085, 0.44, 1.13, 0.024, 0.024, jaw], [s * 0.12, 0.52, 1.17, 0.019, 0.019, jaw], [s * 0.135, 0.6, 1.16, 0.011, 0.011, jaw], [s * 0.13, 0.66, 1.12, 0.002, 0.002, jaw]], 'y', () => ivory, 6);
    const ear = joints.length;
    ears.push(ear);
    joints.push([s * 0.13, 0.77, 0.84, HEAD]);
    // A small pointed ear, dark and hairy.
    loft([[s * 0.13, 0.76, 0.84, 0.05, 0.03, ear], [s * 0.17, 0.86, 0.82, 0.032, 0.018, ear], [s * 0.19, 0.93, 0.81, 0.004, 0.003, ear]], 'y', (round) => (round > 0.5 ? shade.set('#7a5a52') : shade.copy(bristle)), 7, new THREE.Euler(0, s * 0.3, -s * 0.25));
  }
  const { body, bones } = build();
  // Small eyes that glow like coals, each with a point of light. They hang on the head's bone and are not part of
  // the skin, because the skin cannot shine.
  const bead = new THREE.SphereGeometry(0.022, 8, 6);
  const spark = new THREE.SphereGeometry(0.006, 5, 4);
  bones[HEAD].add(
    new THREE.Mesh(mergeGeometries([bead.clone().translate(0.135, 0.085, 0.15), bead.translate(-0.135, 0.085, 0.15)]), new THREE.MeshStandardMaterial({ color: '#1a0c06', roughness: 0.3, emissive: look.eyes, emissiveIntensity: 1 })),
    new THREE.Mesh(mergeGeometries([spark.clone().translate(0.147, 0.095, 0.16), spark.translate(-0.147, 0.095, 0.16)]), new THREE.MeshBasicMaterial({ color: '#fff4e0' })),
  );
  const group = new THREE.Group();
  group.add(body);
  const scale = (look.size ?? 0.9) * [1, 1.07, 0.94][nth % 3];
  group.scale.setScalar(scale);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  const hipsAt = bones[HIPS].position.clone();
  // Its legs go by how fast it is going: a walk when it roots about, a trot when it charges (src/gait.ts).
  const gait = new Gait(0.5 * scale, 3, [0.34, 0.5]);
  return {
    group: wrapper,
    // It walks and trots by itself: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      gait.at(time, moving ? speed ?? 1.1 : 0);
      const { going, run } = gait;
      const strike = Math.sin(attack * Math.PI);
      // The body dips twice in a stride and rolls a little from side to side.
      bones[HIPS].position.set(0, hipsAt.y + Math.sin(time * 2) * 0.01 - (0.01 + run * 0.03) * going * (0.5 + 0.5 * gait.pulse) - hurt * 0.04, hipsAt.z + strike * 0.3 - hurt * 0.12);
      bones[HIPS].rotation.set(hurt * 0.1, 0, Math.sin(gait.strides * Math.PI * 2) * 0.03 * going);
      bones[SPINE].rotation.set(Math.sin(gait.strides * Math.PI * 4) * 0.02 * going, Math.sin(gait.strides * Math.PI * 2) * 0.04 * going, 0);
      bones[CHEST].rotation.x = Math.sin(time * 2) * 0.012;
      for (const leg of legs) {
        const stride = gait.limb(leg.beat, 0.25 * Math.cos(leg.beat.trot * Math.PI * 2));
        const lift = stride.lift;
        const fold = lift * (leg.front ? 0.85 : -0.7);
        const reach = -stride.reach * gait.swing;
        bones[leg.upper].rotation.x = reach - fold * 0.5 - (leg.front ? strike * 0.35 : -strike * 0.2);
        bones[leg.lower].rotation.x = fold;
        bones[leg.lower + 1].rotation.x = -reach - fold * 0.5 + lift * 0.4;
        // The shoulder or hip is shifted so that a hoof on the ground stays on it and a lifted one clears it.
        plant(bones, joints, leg.upper, leg.lower + 1, [0, -0.07, 0.03], 0.07 * lift, 1 - strike * 0.6);
      }
      // Left alone it roots about: the snout goes down to the ground and works from side to side.
      const root = Math.max(Math.sin(time * 0.4 + nth * 1.7), 0) * (1 - going) * (1 - strike) * (1 - hurt);
      // A charge: the head goes down, then is thrown up under its prey.
      const toss = attack > 0 ? Math.sin(attack * Math.PI * 2) * (attack < 0.5 ? 0.45 : 0.7) : 0;
      bones[NECK].rotation.set(root * 0.32 + toss + hurt * 0.3 + going * 0.08, Math.sin(time * 0.6 + nth * 2) * 0.3 * (1 - going) * (1 - root * 0.6) + Math.sin(time * 3.1) * 0.12 * root, 0);
      bones[HEAD].rotation.x = root * 0.18 + toss * 0.5 - hurt * 0.15;
      // It champs its jaws as it roots, and gapes as it strikes.
      bones[jaw].rotation.x = 0.03 + Math.max(Math.sin(time * 6), 0) * 0.06 * root + strike * 0.3 + hurt * 0.2;
      ears.forEach((ear, at) => bones[ear].rotation.set(-strike * 0.5 - hurt * 0.5 + Math.max(Math.sin(time * 2.3 + at * 2.1) - 0.8, 0) * 1.5, 0, 0));
      // The tail hangs and flicks; in a charge it stands straight up.
      bones[TAIL].rotation.set(-run * 1.2 - strike * 0.8, 0, Math.sin(time * 5 + nth) * 0.25 * (1 - run));
      bones[TAIL + 1].rotation.z = Math.sin(time * 5 + nth + 0.8) * 0.3 * (1 - run);
    },
  };
}
