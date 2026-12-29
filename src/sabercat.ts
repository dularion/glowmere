import * as THREE from 'three';
import { Gait, beat, type Beat } from './gait.ts';
import { plant, skinOver, type Joint, type Ring } from './loft.ts';
import type { Beast } from './beasts.ts';

/**
 * A big cat as one skin over a skeleton: trunk, neck and head are one loft along the spine, the legs and the tail
 * are lofts that grow out of it, and every ring of the skin hangs on one or two bones. Walking, striking and
 * flinching turn the bones; the skin follows.
 */
export function cat(look: { coat: string; belly: string; eyes: string; size?: number }): Beast {
  const coat = new THREE.Color(look.coat);
  const belly = new THREE.Color(look.belly);
  const sable = new THREE.Color('#502c25');
  const ink = new THREE.Color('#22141a');
  const tooth = new THREE.Color('#fff5d4');
  const shade = new THREE.Color();
  // Bones: where each joint lies, and the joint it hangs on.
  const HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4, TAIL = 5;
  const joints: Joint[] = [
    [0, 0.8, -0.5, -1], [0, 0.78, -0.05, HIPS], [0, 0.82, 0.42, SPINE], [0, 0.9, 0.7, CHEST], [0, 1.02, 0.92, NECK],
    [0, 0.8, -0.72, HIPS], [0, 0.62, -1.05, TAIL], [0, 0.55, -1.32, TAIL + 1],
  ];
  const jaw = joints.length;
  joints.push([0, 0.974, 1.058, HEAD]);
  const ears: number[] = [];
  const { loft, build } = skinOver(joints);
  const legs: { upper: number; lower: number; beat: Beat; front: boolean }[] = [];
  for (const front of [true, false]) {
    for (const side of [1, -1]) {
      const upper = joints.length;
      joints.push([side * 0.15, 0.72, front ? 0.5 : -0.5, front ? CHEST : HIPS], [side * 0.15, 0.4, front ? 0.47 : -0.44, upper]);
      const paw = joints.length;
      const z = front ? 0.5 : -0.5;
      joints.push([side * 0.15, 0.081, z, upper + 1]);
      legs.push({ upper, lower: upper + 1, beat: beat(side < 0, front), front });
      const x = side * 0.15;
      for (const toe of [-1, 0, 1]) {
        const u = x + toe * 0.063;
        const tip = z + 0.166 - Math.abs(toe) * 0.024;
        loft([[u, 0.053, z + 0.024, 0.042, 0.046, paw], [u, 0.051, tip - 0.034, 0.047, 0.049, paw],
          [u, 0.035, tip, 0.032, 0.031, paw]], 'z', v => v < -0.48 ? sable : belly, 8);
      }
      const dark = (_round: number, ring: number): THREE.Color => shade.copy(coat).lerp(belly, ring > 3 ? 0.55 : 0.15);
      loft(front
        ? [[x, 0.86, 0.5, 0.137, 0.187, upper], [x, 0.62, 0.5, 0.118, 0.15, upper], [x, 0.4, 0.47, 0.062, 0.075, upper, upper + 1, 0.5], [x, 0.2, 0.49, 0.07, 0.071, paw], [x, 0.07, 0.5, 0.068, 0.073, paw], [x, 0.045, 0.53, 0.092, 0.1, paw], [x, 0, 0.53, 0.087, 0.093, paw]]
        : [[x, 0.86, -0.5, 0.135, 0.206, upper], [x, 0.58, -0.46, 0.137, 0.187, upper], [x, 0.4, -0.42, 0.068, 0.09, upper, upper + 1, 0.5], [x, 0.22, -0.54, 0.045, 0.055, upper + 1], [x, 0.07, -0.5, 0.07, 0.071, paw], [x, 0.045, -0.47, 0.093, 0.102, paw], [x, 0, -0.47, 0.087, 0.094, paw]],
      'y', dark, 8);
    }
  }
  // Narrow bands between the shoulder blades taper down the flanks.
  const profile: Ring[] = [
    [0, 0.78, -0.769, 0.085, 0.116, HIPS], [0, 0.8, -0.663, 0.196, 0.209, HIPS],
    [0, 0.8, -0.455, 0.246, 0.272, HIPS], [0, 0.792, -0.224, 0.209, 0.224, HIPS, SPINE, 0.62],
    [0, 0.788, 0.024, 0.224, 0.245, SPINE], [0, 0.803, 0.246, 0.264, 0.292, SPINE, CHEST, 0.64],
    [0, 0.847, 0.477, 0.286, 0.321, CHEST], [0, 0.914, 0.648, 0.243, 0.282, CHEST, NECK, 0.4],
    [0, 0.995, 0.823, 0.205, 0.209, NECK, HEAD, 0.3], [0, 1.047, 0.96, 0.232, 0.215, HEAD],
    [0, 1.049, 1.071, 0.229, 0.203, HEAD], [0, 1.027, 1.167, 0.174, 0.139, HEAD],
    [0, 0.985, 1.271, 0.111, 0.084, HEAD], [0, 0.995, 1.339, 0.069, 0.042, HEAD],
  ];
  const rings: typeof profile = [];
  const bands = new Map<number, number>();
  profile.forEach((row, i) => {
    rings.push(row);
    if (i < 1 || i > 7) return;
    const next = profile[i + 1];
    for (const t of [0.28, 0.48, 0.68]) {
      const mid = row.slice() as typeof row;
      for (const j of [0, 1, 2, 3, 4] as const) mid[j] = THREE.MathUtils.lerp(row[j], next[j], t);
      if (t === 0.48) bands.set(rings.length, i % 2 ? 0.03 : 0.36);
      rings.push(mid);
    }
  });
  loft(rings, 'z', (v, i) => {
    if (i === rings.length - 1) return ink;
    if (v > (bands.get(i) ?? 2)) return sable;
    return shade.copy(coat).lerp(belly, THREE.MathUtils.smoothstep(-v, 0.22, 0.72)).lerp(sable, Math.max(0, v) ** 4 * 0.38);
  }, 16);
  // Tail, with a dark tip.
  loft([[0, 0.8, -0.7, 0.055, 0.055, TAIL], [0, 0.7, -0.9, 0.045, 0.045, TAIL], [0, 0.62, -1.05, 0.04, 0.04, TAIL, TAIL + 1, 0.5], [0, 0.56, -1.2, 0.036, 0.036, TAIL + 1], [0, 0.55, -1.32, 0.034, 0.034, TAIL + 1, TAIL + 2, 0.5], [0, 0.6, -1.46, 0.036, 0.036, TAIL + 2], [0, 0.68, -1.55, 0.012, 0.012, TAIL + 2]],
    'z', (_round, ring) => shade.copy(coat).multiplyScalar(ring > 4 ? 0.45 : 0.9), 6);
  loft([[0, 0.931, 1.029, 0.122, 0.066, jaw], [0, 0.882, 1.176, 0.129, 0.057, jaw],
    [0, 0.888, 1.288, 0.071, 0.044, jaw]], 'z', v => v > 0.13 ? ink : belly);
  for (const s of [-1, 1]) {
    const ear = joints.length;
    ears.push(ear);
    joints.push([s * 0.149, 1.17, 0.942, HEAD]);
    loft([[s * 0.141, 1.162, 0.949, 0.096, 0.052, ear], [s * 0.186, 1.277, 0.931, 0.08, 0.046, ear],
      [s * 0.214, 1.347, 0.93, 0.037, 0.021, ear]], 'y', (v, i) => i === 2 ? sable : v > 0.55 ? shade.set('#df9172') : sable);
    // Side whisker pads, jagged ruff and a brow over an amber iris.
    for (let i = 0; i < 3; i++) {
      const z = 0.782 + i * 0.129;
      loft([[s * 0.156, 1.133, z, 0.076, 0.102, HEAD], [s * 0.213, 0.989, z, 0.097, 0.113, HEAD],
        [s * (0.32 - i * 0.017), 0.798 + i * 0.028, z - 0.139, 0.006, 0.007, HEAD]], 'y', v => i === 2 && v > 0 ? belly : i === 1 ? sable : coat, 8);
    }
    loft([[s * 0.085, 0.982, 1.16, 0.089, 0.078, HEAD], [s * 0.094, 0.958, 1.248, 0.081, 0.067, HEAD],
      [s * 0.07, 0.96, 1.309, 0.062, 0.049, HEAD]], 'z', () => belly);
    for (const [z, w, h, color] of [[1.179, 0.067, 0.048, ink], [1.194, 0.048, 0.034, new THREE.Color(look.eyes)],
      [1.201, 0.012, 0.03, ink], [1.208, 0.009, 0.008, tooth]] as const) {
      const y = color === tooth ? 1.105 : 1.093;
      loft([[s * 0.134, y, z - 0.052, w, h, HEAD], [s * 0.134, y, z, w, h, HEAD]],
        'z', () => color, 10, new THREE.Euler(0, 0, s * 0.28));
    }
    loft([[s * 0.112, 0.951, 1.267, 0.044, 0.049, HEAD], [s * 0.119, 0.861, 1.277, 0.035, 0.043, HEAD],
      [s * 0.12, 0.738, 1.249, 0.022, 0.031, HEAD], [s * 0.106, 0.646, 1.202, 0.002, 0.003, HEAD]], 'y', () => tooth, 8);
  }
  const { body, bones } = build();
  const group = new THREE.Group();
  group.add(body);
  group.scale.setScalar(look.size ?? 1);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  const hipsAt = bones[HIPS].position.clone();
  // Its legs go by how fast it is going: a walk when it prowls, a trot when it hunts (src/gait.ts).
  const gait = new Gait(0.64 * (look.size ?? 1), 2.6, [0.32, 0.5]);
  return {
    group: wrapper,
    // It walks and trots by itself: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      gait.at(time, moving ? speed ?? 1.1 : 0);
      const { going, run } = gait;
      const strike = Math.sin(attack * Math.PI);
      // The body dips twice in a stride and sways with it.
      bones[HIPS].position.set(0, hipsAt.y + Math.sin(time * 2.2) * 0.012 - (0.015 + run * 0.045) * going * (0.5 + 0.5 * gait.pulse) - hurt * 0.05, hipsAt.z + strike * 0.3 - hurt * 0.12);
      bones[HIPS].rotation.x = hurt * 0.12;
      bones[SPINE].rotation.set(Math.sin(gait.strides * Math.PI * 4) * 0.03 * going, Math.sin(gait.strides * Math.PI * 2) * 0.07 * going, 0);
      bones[CHEST].rotation.x = -strike * 0.2 + Math.sin(time * 2.2) * 0.01;
      for (const leg of legs) {
        const stride = gait.limb(leg.beat, 0.3 * Math.cos(leg.beat.trot * Math.PI * 2));
        const lift = stride.lift;
        const fold = lift * (leg.front ? 0.93 : -0.78);
        const reach = -stride.reach * gait.swing;
        bones[leg.upper].rotation.x = reach - fold * 0.5 - (leg.front ? strike * 0.92 : -strike * 0.25);
        bones[leg.lower].rotation.x = fold;
        bones[leg.lower + 1].rotation.x = -reach - fold * 0.5 + lift * 0.44;
        // The shoulder or hip is shifted so that a paw on the ground stays on it and a lifted toe clears it.
        plant(bones, joints, leg.upper, leg.lower + 1, [0, -0.081, 0.152], 0.095 * lift, 1 - strike);
      }
      bones[jaw].rotation.x = 0.06 + strike * 0.69 + hurt * 0.24;
      for (const ear of ears) bones[ear].rotation.x = -0.16 - strike * 0.83 + Math.sin(time * 2.4 + ear) * 0.12;
      bones[NECK].rotation.set(-strike * 0.35 + hurt * 0.4 + going * 0.12 + (1 - going) * Math.sin(time * 0.9) * 0.06, Math.sin(time * 0.6) * 0.4 * (1 - going), 0);
      bones[HEAD].rotation.x = strike * 0.5 - hurt * 0.2;
      const flick = time * (2.2 + run * 3.8);
      for (let k = 0; k < 3; k++) bones[TAIL + k].rotation.set(-going * 0.12, Math.sin(flick - k * 0.9) * (0.2 + k * 0.15), 0);
    },
  };
}
