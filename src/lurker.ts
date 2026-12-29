import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beast } from './beasts.ts';
import { skinOver, type Joint, type Paint } from './loft.ts';

export interface LurkerLook {
  /** Its back. */
  back: string;
  /** The pale flecks and bars on its flanks, and its belly. */
  belly: string;
  eyes: string;
  size?: number;
}

/** How many lurkers there are so far: no two swim in time with each other. */
let lurkers = 0;

/**
 * A great pike as one skin over a skeleton: a long body, a flat snout with a jaw full of teeth, a back fin set far
 * back with a row of spines before it, a broad tail, and paired fins under it. Its spine lies at nought, and whoever
 * moves it keeps it just under the water, so that spines and back fin cut the surface. It swims with a wave that
 * runs down its body, slow when it lies in wait and hard when it hunts, and to strike it heaves its head out of
 * the water with its jaws wide.
 */
export function lurker(look: LurkerLook): Beast {
  const nth = lurkers++;
  const back = new THREE.Color(look.back);
  const belly = new THREE.Color(look.belly);
  const fin = back.clone().lerp(new THREE.Color('#a8502c'), 0.5);
  const shade = new THREE.Color();
  let points = 0;
  const fleck = (): number => Math.abs((Math.sin(++points * 12.9898) * 43758.5453) % 1);
  /** Scales: dark along the back, flecked with pale on the flanks, pale underneath. */
  const scales: Paint = (round) => {
    const f = fleck();
    if (round > 0.45) return shade.copy(back).multiplyScalar(0.85 + f * 0.3);
    if (round < -0.45) return shade.copy(belly).multiplyScalar(0.9 + f * 0.15);
    return shade.copy(back).lerp(belly, f > 0.62 ? 0.75 : 0.18).multiplyScalar(0.9 + f * 0.2);
  };
  const webbed: Paint = (_round, ring) => shade.copy(fin).multiplyScalar(ring ? 0.75 + fleck() * 0.3 : 1.1);

  // Bones: where each joint lies, and the joint it hangs on. The fish hangs on its middle; head and tail bend away from it.
  const BODY = 0, FRONT = 1, HEAD = 2, JAW = 3, B1 = 4, B2 = 5, B3 = 6;
  const joints: Joint[] = [[0, 0, 0.1, -1], [0, 0, 0.45, BODY], [0, 0, 0.7, FRONT], [0, -0.02, 0.66, HEAD], [0, 0, -0.25, BODY], [0, 0, -0.55, B1], [0, 0, -0.82, B2]];
  const { loft, build } = skinOver(joints);
  // Tail stalk to nose.
  loft([
    [0, 0.03, -0.88, 0.028, 0.05, B3], [0, 0.03, -0.74, 0.05, 0.078, B2, B3, 0.5], [0, 0.03, -0.58, 0.08, 0.118, B2], [0, 0.03, -0.4, 0.105, 0.152, B1, B2, 0.5],
    [0, 0.03, -0.2, 0.125, 0.172, B1], [0, 0.03, 0, 0.135, 0.182, BODY, B1, 0.5], [0, 0.03, 0.2, 0.135, 0.18, BODY], [0, 0.035, 0.4, 0.13, 0.165, FRONT, BODY, 0.5],
    [0, 0.035, 0.56, 0.12, 0.14, FRONT, HEAD, 0.5], [0, 0.03, 0.7, 0.105, 0.105, HEAD], [0, 0.018, 0.82, 0.088, 0.062, HEAD], [0, 0.008, 0.94, 0.064, 0.038, HEAD], [0, 0.004, 1.02, 0.022, 0.014, HEAD],
  ], 'z', scales, 12);
  // The lower jaw, long and flat; behind it the mouth is dark.
  loft([[0, -0.035, 0.68, 0.092, 0.036, JAW], [0, -0.04, 0.86, 0.072, 0.028, JAW], [0, -0.032, 1.0, 0.032, 0.015, JAW]], 'z', (round) => (round > 0.35 ? shade.set('#3a1418') : shade.copy(belly).multiplyScalar(0.92)), 8);
  // Teeth: a row to each side of the upper jaw, pointing down, and of the lower, pointing up.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const [x, z] = [s * (0.078 - k * 0.011), 0.76 + k * 0.05];
      loft([[x, 0, z, 0.008, 0.008, HEAD], [x, -0.05, z + 0.004, 0.001, 0.001, HEAD]], 'y', () => shade.set('#fff5d4'), 4);
      loft([[x * 0.9, -0.02, z + 0.025, 0.007, 0.007, JAW], [x * 0.9, 0.022, z + 0.02, 0.001, 0.001, JAW]], 'y', () => shade.set('#fff5d4'), 4);
    }
    // A broad fin behind each gill, and a smaller one under the belly.
    loft([[s * 0.11, -0.08, 0.42, 0.06, 0.008, FRONT], [s * 0.27, -0.13, 0.35, 0.075, 0.005, FRONT], [s * 0.39, -0.16, 0.27, 0.022, 0.003, FRONT]], 'x', webbed, 6);
    loft([[s * 0.07, -0.13, -0.16, 0.045, 0.007, B1], [s * 0.17, -0.2, -0.24, 0.05, 0.004, B1], [s * 0.23, -0.24, -0.31, 0.015, 0.002, B1]], 'x', webbed, 6);
  }
  // The back fin, far back, and its match underneath.
  loft([[0, 0.2, -0.3, 0.008, 0.03, B1], [0, 0.28, -0.44, 0.008, 0.1, B1, B2, 0.5], [0, 0.24, -0.62, 0.005, 0.07, B2]], 'z', webbed, 6);
  loft([[0, -0.14, -0.36, 0.008, 0.03, B1], [0, -0.19, -0.48, 0.007, 0.07, B1, B2, 0.5], [0, -0.15, -0.62, 0.005, 0.05, B2]], 'z', webbed, 6);
  // A row of spines along the back before it: they are what shows above the water.
  for (let k = 0; k < 6; k++) {
    const z = 0.42 - k * 0.12;
    loft([[0, 0.17, z, 0.014, 0.03, k < 2 ? FRONT : k < 4 ? BODY : B1], [0, 0.31 - Math.abs(k - 2.5) * 0.016, z - 0.05, 0.002, 0.004, k < 2 ? FRONT : k < 4 ? BODY : B1]], 'y', webbed, 4);
  }
  // The tail: broad, and notched in its middle.
  for (const up of [1, -1]) loft([[0, 0.03 + up * 0.02, -0.84, 0.012, 0.04, B3], [0, 0.03 + up * 0.11, -0.98, 0.008, 0.1, B3], [0, 0.03 + up * 0.2, -1.14, 0.003, 0.06, B3]], 'z', webbed, 6);

  const { body, bones } = build();
  // Eyes that glint through the water, each with a point of light. They hang on the head's bone and are not part of
  // the skin, because the skin cannot shine.
  const bead = new THREE.SphereGeometry(0.024, 8, 6);
  const spark = new THREE.SphereGeometry(0.007, 5, 4);
  bones[HEAD].add(
    new THREE.Mesh(mergeGeometries([bead.clone().translate(0.084, 0.078, 0.03), bead.translate(-0.084, 0.078, 0.03)]), new THREE.MeshStandardMaterial({ color: '#1a1206', roughness: 0.3, emissive: look.eyes, emissiveIntensity: 1.4 })),
    new THREE.Mesh(mergeGeometries([spark.clone().translate(0.096, 0.09, 0.042), spark.translate(-0.072, 0.09, 0.042)]), new THREE.MeshBasicMaterial({ color: '#fff8ec' })),
  );
  const group = new THREE.Group();
  group.add(body);
  group.scale.setScalar((look.size ?? 1.2) * [1, 1.08, 0.94][nth % 3]);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  // How far along its swimming wave it is, how hard it is swimming (0 to 1), and when it was last asked.
  let wave = nth * 2.1;
  let haste = 0;
  let last = 0;
  return {
    group: wrapper,
    // It swims by itself: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      const step = Math.min(Math.max(time - last, 0), 0.1);
      last = time;
      haste += ((moving ? Math.min((speed ?? 1.1) / 4.5, 1) : 0) - haste) * Math.min(step * 4, 1);
      const strike = Math.sin(attack * Math.PI);
      // The wave runs down the body, quicker and wider the harder it swims; struck, it thrashes.
      wave += step * (1.6 + haste * 9 + hurt * 14 + strike * 8);
      const wide = 0.07 + haste * 0.16 + hurt * 0.25 + strike * 0.12;
      bones[BODY].position.set(0, Math.sin(time * 0.8 + nth) * 0.03 + strike * 0.3 - hurt * 0.06, 0.1 + strike * 0.15);
      bones[BODY].rotation.set(-strike * 0.3, Math.sin(wave) * wide * 0.25, Math.sin(time * 0.6 + nth) * 0.05 + hurt * Math.sin(time * 22) * 0.5);
      bones[FRONT].rotation.set(-strike * 0.4, Math.sin(wave + 0.7) * wide * 0.4, 0);
      bones[HEAD].rotation.set(-strike * 0.3 + hurt * 0.2, -Math.sin(wave + 0.2) * wide * 0.35, 0);
      bones[B1].rotation.y = Math.sin(wave - 0.9) * wide;
      bones[B2].rotation.y = Math.sin(wave - 1.8) * wide * 1.4;
      bones[B3].rotation.y = Math.sin(wave - 2.7) * wide * 1.9;
      // The jaws work a little as it breathes, and gape to bite.
      bones[JAW].rotation.x = 0.03 + Math.max(Math.sin(time * 1.4 + nth), 0) * 0.05 + strike * 0.95 + hurt * 0.4;
    },
  };
}
