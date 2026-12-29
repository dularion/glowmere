import * as T from 'three';
import type { Beast } from './beasts.ts';
import { Gait, beat, type Beat } from './gait.ts';
import { skinOver, type Joint } from './loft.ts';

/** A single skin for the doe and the larger, darker stag. Local +Z is forward. */
export function deer(stag = false): Beast {
  const group = new T.Group();
  const coat = new T.Color(stag ? '#a46536' : '#d88a49');
  const back = new T.Color(stag ? '#663820' : '#97512b');
  const cream = new T.Color('#ffebc1');
  const hoof = new T.Color('#322324');
  const ink = new T.Color('#170f12');
  const pink = new T.Color('#ce8061');
  const bone = new T.Color('#e3bd83');
  const shade = new T.Color();
  const trunk = 0, neck = 1, head = 2, tail = 3;
  const joints: Joint[] = [[0, 0.9, 0, -1], [0, 1, 0.4, trunk], [0, 1.365, 0.662, neck], [0, 1.031, -0.582, trunk]];
  const { loft, build } = skinOver(joints);
  const fur = (v: number) => shade.copy(coat).lerp(back, Math.max(0, v) ** 3).lerp(cream, Math.max(0, -v) ** 4);
  loft([
    [0, 0.939, -0.658, 0.088, 0.11, trunk], [0, 0.916, -0.571, 0.202, 0.22, trunk],
    [0, 0.914, -0.413, 0.235, 0.249, trunk], [0, 0.91, -0.22, 0.198, 0.218, trunk],
    [0, 0.88, 0.01, 0.209, 0.247, trunk], [0, 0.88, 0.213, 0.221, 0.285, trunk],
    [0, 0.915, 0.365, 0.204, 0.28, trunk, neck, 0.13], [0, 0.953, 0.49, 0.149, 0.207, trunk, neck, 0.35],
    [0, 0.966, 0.554, 0.062, 0.097, neck],
  ], 'z', fur, 16);
  loft([
    [0, 0.886, 0.361, 0.157, 0.169, trunk], [0, 1.042, 0.404, 0.161, 0.193, trunk, neck, 0.55],
    [0, 1.17, 0.491, 0.129, 0.157, neck], [0, 1.31, 0.6, 0.099, 0.131, neck, head, 0.18],
    [0, 1.401, 0.66, 0.102, 0.098, head],
  ], 'y', v => fur(-v), 14);
  loft([
    [0, 1.397, 0.57, 0.08, 0.081, head], [0, 1.393, 0.664, 0.139, 0.143, head],
    [0, 1.376, 0.767, 0.126, 0.131, head], [0, 1.337, 0.845, 0.089, 0.098, head],
    [0, 1.297, 0.948, 0.074, 0.062, head], [0, 1.296, 0.987, 0.056, 0.047, head],
  ], 'z', (v, i) => i >= 4 ? (v < 0.3 ? cream : coat) : fur(v), 12);
  loft([[0, 1.315, 0.955, 0.071, 0.043, head], [0, 1.316, 0.996, 0.061, 0.036, head],
    [0, 1.311, 1.013, 0.039, 0.02, head]], 'z', () => hoof, 10);
  loft([[0, 1.04, -0.566, 0.066, 0.052, tail], [0, 0.996, -0.702, 0.081, 0.066, tail],
    [0, 0.895, -0.771, 0.013, 0.021, tail]], 'z', v => v < 0.4 ? cream : back);
  const ears: number[] = [];
  const legs: { upper: number; front: boolean; beat: Beat }[] = [];
  for (const s of [-1, 1]) {
    const ear = joints.length;
    ears.push(ear);
    joints.push([s * 0.087, 1.463, 0.65, head]);
    loft([[s * 0.087, 1.463, 0.65, 0.034, 0.029, ear], [s * 0.087, 1.567, 0.65, 0.075, 0.039, ear],
      [s * 0.087, 1.653, 0.645, 0.054, 0.027, ear], [s * 0.087, 1.727, 0.633, 0.004, 0.004, ear]],
      'y', (v, i) => i === 3 ? back : v > 0.56 ? pink : v > 0 ? cream : coat, 10, new T.Euler(-0.2, 0, -s * 0.91));
    // Pale orbital rim, dark eye and a tiny catchlight.
    for (const [x, y, z, r, color] of [
      [0.115, 1.411, 0.772, 0.049, cream], [0.127, 1.407, 0.778, 0.039, ink], [0.149, 1.422, 0.79, 0.01, cream],
    ] as const) {
      loft([[s * (x - r * 0.45), y, z, r * 1.13, r, head], [s * (x + r * 0.39), y, z, r, r * 0.82, head],
        [s * (x + r * 0.63), y, z, r * 0.52, r * 0.51, head]], 'x', () => color, 10);
    }
    if (stag) {
      loft([[s * 0.073, 1.47, 0.69, 0.034, 0.034, head], [s * 0.127, 1.61, 0.654, 0.03, 0.03, head],
        [s * 0.217, 1.719, 0.542, 0.025, 0.025, head], [s * 0.284, 1.822, 0.433, 0.017, 0.017, head],
        [s * 0.267, 1.961, 0.398, 0.002, 0.002, head]], 'y', () => bone, 7);
      for (let i = 0; i < 3; i++) {
        const x = s * [0.12, 0.211, 0.28][i], y = 1.59 + i * 0.109, z = 0.66 - i * 0.109;
        loft([[x, y, z, 0.022, 0.022, head], [x + s * 0.025, y + 0.088, z + 0.075, 0.014, 0.014, head],
          [x + s * 0.017, y + 0.167, z + 0.101, 0.002, 0.002, head]], 'y', () => bone, 6);
      }
    } else {
      for (const [z, y, x] of [[-0.51, 1, 0.201], [-0.39, 1.045, 0.192], [-0.29, 1, 0.195],
        [-0.178, 1.017, 0.174], [-0.073, 0.977, 0.188], [0.049, 1.017, 0.183], [0.151, 0.973, 0.203]]) {
        loft([[s * (x - 0.021), y, z, 0.043, 0.033, trunk], [s * (x + 0.019), y, z, 0.024, 0.018, trunk]], 'x', () => cream, 7);
      }
    }
    for (const front of [true, false]) {
      const upper = joints.length, lower = upper + 1, foot = upper + 2;
      const x = s * 0.141, z = front ? 0.362 : -0.418, bend = front ? 0.345 : -0.518;
      joints.push([x, 0.882, z, trunk], [x, 0.391, bend, upper], [x, 0.102, z, lower]);
      legs.push({ upper, front, beat: beat(s < 0, front) });
      loft([
        [x, 1.013, z, 0.058, 0.082, trunk], [x, 0.855, z, 0.104, front ? 0.139 : 0.189, upper, trunk, 0.45],
        [x, 0.675, z + (front ? -0.031 : 0.054), front ? 0.071 : 0.089, front ? 0.093 : 0.132, upper],
        [x, 0.482, bend, 0.037, 0.05, upper], [x, 0.391, bend, 0.044, 0.056, upper, lower, 0.5],
        [x, 0.318, bend, 0.03, 0.032, lower], [x, 0.147, z - 0.019, 0.027, 0.032, lower],
        [x, 0.102, z, 0.036, 0.04, lower, foot, 0.5], [x, 0.064, z + 0.023, 0.04, 0.048, foot],
        [x, 0.053, z + 0.029, 0.046, 0.055, foot], [x, 0.003, z + 0.044, 0.052, 0.073, foot],
      ], 'y', (v, i) => i > 8 ? hoof : i > 3 ? (v < -0.4 ? cream : back) : coat, 9);
    }
  }
  const { body, bones } = build();
  body.scale.setScalar(stag ? 1.065 : 1);
  group.add(body);
  const trunkAt = bones[trunk].position.clone();
  // Its legs go by how fast it is going: a walk when it strolls, a trot when it flees (src/gait.ts).
  const gait = new Gait(0.78 * (stag ? 1.065 : 1));
  // It walks and trots by itself: whoever moves it need not bob it up and down as well.
  return { group, strides: true, pose(time, { moving, attack, hurt, speed }) {
    gait.at(time, moving ? speed ?? 1.1 : 0);
    const { going, run } = gait;
    const strike = Math.sin(attack * Math.PI);
    const look = Math.sin(time * 0.86) * (1 - going);
    // The body dips twice in a stride, as each pair of legs takes its weight.
    const dip = -(0.012 + run * 0.02) * going * (0.5 + 0.5 * gait.pulse);
    bones[trunk].position.y = trunkAt.y + dip;
    // The head nods with each step, as a deer's does when it walks.
    const nod = Math.sin(gait.strides * Math.PI * 4);
    bones[neck].rotation.set(0.055 * Math.sin(time * 2.2) + nod * 0.045 * going + strike * 0.88 - hurt * 0.3, look * 0.31, 0);
    bones[head].rotation.set(0.09 + strike * 0.34 - nod * 0.03 * going, look * 0.45, look * 0.07);
    // The tail hangs and flicks; it is only raised in flight.
    bones[tail].rotation.x = 0.13 * Math.sin(time * 4) + run * 0.66;
    for (const index of ears) bones[index].rotation.y = 0.25 * Math.sin(time * 2.7 + index);
    for (const { upper, front, beat: legBeat } of legs) {
      const { reach, lift } = gait.limb(legBeat);
      const fold = lift * (front ? 0.92 : -0.72);
      const angle = -reach * gait.swing;
      bones[upper].rotation.x = angle - fold * 0.37;
      bones[upper + 1].rotation.x = fold;
      bones[upper + 2].rotation.x = -bones[upper].rotation.x - fold + lift * 0.43;
      // The leg's root sinks as the leg slants, and rides against the body's dip, so that a planted hoof stays on the ground.
      bones[upper].position.y = -0.018 - 0.78 * (1 - Math.cos(angle)) - dip;
    }
  } };
}
