import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beast } from './beasts.ts';
import { skinOver, type Joint, type Paint } from './loft.ts';

export interface BatLook {
  fur: string;
  /** The bare skin of the wings, the ears and the nose. */
  skin: string;
  eyes: string;
  size?: number;
}

/** How many bats there are so far: the bats of a roost differ a little in shade and size, and none beats its wings in time with another. */
let bats = 0;

/**
 * A bat as one skin over a skeleton: a small furred body, a short head with a snub nose, fangs and great pointed
 * ears, and wings of bare skin stretched from the body over an arm and long fingers, with a hooked thumb at the
 * wrist. It flutters where a bird glides: quick shallow beats, never still, swerving from side to side. It stoops
 * on its prey with its wings thrown back and its jaws open.
 */
export function bat(look: BatLook): Beast {
  const nth = bats++;
  const fur = new THREE.Color(look.fur).multiplyScalar([1, 0.88, 1.12][nth % 3]);
  const skin = new THREE.Color(look.skin);
  const bone = skin.clone().multiplyScalar(0.6);
  const shade = new THREE.Color();
  let points = 0;
  const fleck = (): number => 0.86 + Math.abs((Math.sin(++points * 12.9898) * 43758.5453) % 1) * 0.28;
  /** Fur: darker along the back, paler on the belly. */
  const coat: Paint = (round) => shade.copy(fur).multiplyScalar((round > 0.5 ? 0.8 : round < -0.4 ? 1.25 : 1) * fleck());
  const bare: Paint = (round) => shade.copy(skin).multiplyScalar((round < -0.3 ? 0.75 : 1) * fleck());

  // Bones: where each joint lies, and the joint it hangs on. The whole bat hangs on its body.
  const BODY = 0, HEAD = 1, JAW = 2;
  const joints: Joint[] = [[0, 1.5, 0, -1], [0, 1.53, 0.12, BODY], [0, 1.512, 0.2, HEAD]];
  const { loft, build } = skinOver(joints);
  const wings = [1, -1].map((side) => {
    const [arm, hand, tip] = [joints.length, joints.length + 1, joints.length + 2];
    joints.push([side * 0.06, 1.53, 0.02, BODY], [side * 0.3, 1.6, 0.04, arm], [side * 0.56, 1.53, -0.02, hand]);
    // The wing's skin between flank and arm, out to the wrist.
    loft([[side * 0.05, 1.51, -0.02, 0.13, 0.014, arm], [side * 0.18, 1.56, 0, 0.165, 0.008, arm], [side * 0.31, 1.6, -0.01, 0.16, 0.006, arm, hand, 0.6]], 'x', bare, 8);
    // The arm along the wing's front.
    loft([[side * 0.06, 1.535, 0.1, 0.02, 0.02, arm], [side * 0.3, 1.607, 0.15, 0.014, 0.014, arm, hand, 0.5]], 'x', () => shade.copy(bone), 4);
    // Four fingers spread from the wrist, from nearly straight out to swept right back. Each carries a panel of
    // skin with a rounded end, so the wing's hind edge is scalloped between their tips, and a thin dark bone.
    for (const [sweep, long, droop] of [[0.44, 0.47, 0.24], [0.74, 0.45, 0.15], [1.05, 0.4, 0.08], [1.38, 0.34, 0.04]]) {
      const turn = new THREE.Euler(0, side * sweep, -side * droop);
      const along = (far: number): [number, number, number] => [side * (0.3 + long * far), 1.602, 0.14];
      loft([[...along(0), 0.02, 0.005, hand], [...along(0.5), 0.085, 0.004, hand], [...along(0.85), 0.092, 0.003, hand, tip, 0.6], [...along(1), 0.045, 0.002, tip]], 'x', bare, 6, turn);
      loft([[...along(0), 0.009, 0.009, hand], [...along(0.6), 0.006, 0.007, hand, tip, 0.4], [...along(1.02), 0.003, 0.004, tip]], 'x', () => shade.copy(bone), 4, turn);
    }
    // The thumb: a hook at the wrist.
    loft([[side * 0.3, 1.61, 0.15, 0.01, 0.01, hand], [side * 0.31, 1.64, 0.2, 0.002, 0.002, hand]], 'z', () => shade.set('#d8d0c0'), 4);
    return { arm, hand, tip, side };
  });
  const ears = [1, -1].map((side) => {
    const ear = joints.length;
    joints.push([side * 0.04, 1.585, 0.15, HEAD]);
    // A great pointed ear, bare inside.
    loft([[side * 0.04, 1.58, 0.15, 0.032, 0.014, ear], [side * 0.055, 1.66, 0.14, 0.046, 0.01, ear], [side * 0.065, 1.75, 0.13, 0.004, 0.003, ear]],
      'y', (round) => (round > 0.3 ? shade.copy(skin).multiplyScalar(1.25) : shade.copy(fur).multiplyScalar(0.8)), 7, new THREE.Euler(-0.1, side * 0.5, -side * 0.35));
    return ear;
  });
  for (const side of [1, -1]) {
    // Small feet, tucked up behind.
    loft([[side * 0.035, 1.43, -0.1, 0.014, 0.014, BODY], [side * 0.04, 1.39, -0.15, 0.008, 0.008, BODY], [side * 0.045, 1.36, -0.16, 0.002, 0.002, BODY]], 'y', () => shade.copy(bone), 4);
    // A fang to each side of the upper jaw.
    loft([[side * 0.016, 1.518, 0.245, 0.006, 0.006, HEAD], [side * 0.017, 1.492, 0.25, 0.001, 0.001, HEAD]], 'y', () => shade.set('#f4ecd8'), 4);
  }
  // Rump to nose: a round furred body and a short head with a snub nose.
  loft([
    [0, 1.47, -0.18, 0.02, 0.02, BODY], [0, 1.48, -0.12, 0.07, 0.075, BODY], [0, 1.5, -0.02, 0.1, 0.105, BODY], [0, 1.51, 0.07, 0.085, 0.09, BODY],
    [0, 1.53, 0.13, 0.065, 0.065, BODY, HEAD, 0.5], [0, 1.545, 0.18, 0.07, 0.068, HEAD], [0, 1.535, 0.23, 0.05, 0.045, HEAD], [0, 1.528, 0.262, 0.03, 0.026, HEAD],
    [0, 1.528, 0.275, 0.018, 0.016, HEAD],
  ], 'z', (round, ring) => (ring > 6 ? shade.copy(skin).multiplyScalar(1.2) : coat(round, ring)), 10);
  loft([[0, 1.512, 0.2, 0.036, 0.014, JAW], [0, 1.508, 0.255, 0.02, 0.01, JAW]], 'z', (round) => (round > 0.3 ? shade.set('#3a1418') : coat(round, 0)), 6);

  const { body, bones } = build();
  // Eyes that shine in the dark, each with a point of light. They hang on the head's bone and are not part of the
  // skin, because the skin cannot shine.
  const bead = new THREE.SphereGeometry(0.013, 7, 5);
  const spark = new THREE.SphereGeometry(0.004, 5, 4);
  bones[HEAD].add(
    new THREE.Mesh(mergeGeometries([bead.clone().translate(0.04, 0.025, 0.1), bead.translate(-0.04, 0.025, 0.1)]), new THREE.MeshStandardMaterial({ color: '#140c04', roughness: 0.3, emissive: look.eyes, emissiveIntensity: 1.2 })),
    new THREE.Mesh(mergeGeometries([spark.clone().translate(0.047, 0.032, 0.108), spark.translate(-0.047, 0.032, 0.108)]), new THREE.MeshBasicMaterial({ color: '#fff8ec' })),
  );
  const group = new THREE.Group();
  group.add(body);
  group.scale.setScalar((look.size ?? 1.25) * [1, 1.07, 0.94][nth % 3]);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  const bodyAt = bones[BODY].position.clone();
  // How far through its wingbeat it is, how far it has settled into travelling (0 to 1), and when it was last asked.
  let beat = nth * 1.3;
  let travel = 0;
  let last = 0;
  // How often the wings have passed their highest point, and how many of those beats were real ones.
  let tops = 0;
  let flapped = 0;
  return {
    group: wrapper,
    // Each beat of its wings is heard by whoever stands near, as a bird's is.
    get flaps() {
      return flapped;
    },
    // Its wings carry it, and their beat sets how it rides: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      const step = Math.min(Math.max(time - last, 0), 0.1);
      last = time;
      travel += ((moving ? Math.min(0.5 + (speed ?? 1.1) / 8, 1) : 0) - travel) * Math.min(step * 4, 1);
      const strike = Math.sin(attack * Math.PI);
      // A bat's beats are quick and shallow, quicker still when it travels or is struck.
      beat += step * (15 + travel * 5 + hurt * 8);
      // A beat begins where the wings are highest. In a stoop they are held back, and nothing is heard.
      const top = Math.floor((beat - Math.PI / 2) / (Math.PI * 2));
      if (top !== tops) {
        tops = top;
        if (strike < 0.5) flapped++;
      }
      const reach = 0.55 + hurt * 0.2;
      const [down, lag, late] = [Math.sin(beat), Math.sin(beat - 0.9), Math.sin(beat - 1.7)];
      for (const wing of wings) {
        const s = wing.side;
        // The arm leads and the fingers follow, so the skin bellies through each beat. In a stoop the wings are thrown back.
        bones[wing.arm].rotation.set(0, s * (-Math.cos(beat) * 0.12 * (1 - strike) + strike * 0.5), s * ((0.2 + down * reach) * (1 - strike) + strike * 0.8));
        bones[wing.hand].rotation.set(0, s * strike * 0.7, s * ((lag * reach * 0.45 - 0.1) * (1 - strike) - strike * 0.7));
        bones[wing.tip].rotation.set(0, s * strike * 0.4, s * late * reach * 0.4 * (1 - strike));
      }
      // It never hangs still: it swerves from side to side and rides against its wings.
      const hover = 1 - travel;
      const pitch = -0.2 * hover + 0.1 * travel + strike * 0.8 - hurt * 0.7;
      bones[BODY].position.set(Math.sin(time * 3.1 + nth) * 0.08 * (1 - strike), bodyAt.y + Math.sin(time * 4.3 + nth * 2) * 0.07 - down * 0.03 * (1 - strike) - strike * 0.7 + hurt * 0.25, strike * 0.25 - hurt * 0.12);
      bones[BODY].rotation.set(pitch, 0, Math.sin(time * 3.1 + nth + 1.2) * 0.2 * (1 - strike) + hurt * 0.4);
      bones[HEAD].rotation.set(-pitch * 0.6 + strike * 0.2, Math.sin(time * 1.9 + nth) * 0.4 * hover * (1 - strike), 0);
      bones[JAW].rotation.x = 0.05 + strike * 0.7 + hurt * 0.4 + Math.max(Math.sin(time * 9 + nth), 0) * 0.08;
      // The ears turn towards what it hears, each by itself.
      ears.forEach((ear, at) => bones[ear].rotation.set(-strike * 0.6 - hurt * 0.5, Math.sin(time * 5.3 + at * 2.6 + nth) * 0.25, 0));
    },
  };
}
