import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beast } from './beasts.ts';
import { skinOver, type Joint, type Paint, type Ring } from './loft.ts';

export interface HarpyLook {
  /** Her feathers. */
  plume: string;
  /** The paler feathers of her breast and the bands on her wings. */
  breast: string;
  /** Her face, and the scales of her legs. */
  skin: string;
  eyes: string;
  size?: number;
}

/** How many harpies there are so far: the harpies of an eyrie differ a little in shade and size, and none beats her wings in time with another. */
let harpies = 0;

/**
 * A harpy as one skin over a skeleton: a lean feathered body that hangs upright in the air, a woman's sharp pale
 * face under a crest of long feathers, wings in place of arms (broad, with long fingered feathers at the hand),
 * a skirt of feathers round the hips, a fan of a tail, and a bird's scaled legs that end in great talons. She
 * holds her place with slow deep beats, the wings sweeping forward as they come down, leans into the wind when
 * she travels with her legs trailing, and stoops on her prey leaning back, talons thrown forward, shrieking.
 */
export function harpy(look: HarpyLook): Beast {
  const nth = harpies++;
  const plume = new THREE.Color(look.plume).multiplyScalar([1, 0.9, 1.1][nth % 3]);
  const breast = new THREE.Color(look.breast);
  const skin = new THREE.Color(look.skin);
  const scale = skin.clone().lerp(new THREE.Color('#6a6048'), 0.7);
  const dark = plume.clone().multiplyScalar(0.5);
  const shade = new THREE.Color();
  // No two feathers are quite the same.
  let points = 0;
  const fleck = (): number => 0.86 + Math.abs((Math.sin(++points * 12.9898) * 43758.5453) % 1) * 0.28;
  /** Body feathers: pale on the breast, dark down the back. */
  const coat: Paint = (round) => shade.copy(plume).lerp(breast, THREE.MathUtils.smoothstep(round, 0.2, 0.9) * 0.85).multiplyScalar((round < -0.4 ? 0.8 : 1) * fleck());
  /** A long feather: a pale band across it, and a dark end. */
  const barred: Paint = (_round, ring) => (ring === 1 ? shade.copy(plume).lerp(breast, 0.45) : ring > 1 ? shade.copy(dark) : shade.copy(plume)).multiplyScalar(fleck());
  const plain: Paint = () => shade.copy(plume).multiplyScalar(fleck());
  const scaly: Paint = () => shade.copy(scale).multiplyScalar(fleck());

  // Bones: where each joint lies, and the joint it hangs on. The whole harpy hangs on her hips.
  const BODY = 0, CHEST = 1, HEAD = 2, JAW = 3, TAIL = 4;
  const joints: Joint[] = [[0, 1.85, 0, -1], [0, 2.12, 0.02, BODY], [0, 2.46, 0.05, CHEST], [0, 2.535, 0.09, HEAD], [0, 1.8, -0.1, BODY]];
  const { loft, build } = skinOver(joints);
  /** One flat feather from its root, `long` up or down, then turned about its root. Its flat side faces front and back. */
  const quill = (x: number, y: number, z: number, long: number, wide: number, up: number, bone: number, turn: THREE.Euler, paint: Paint = barred): void => {
    const at = (far: number): [number, number, number] => [x, y + up * long * far, z];
    loft([[...at(0), wide * 0.6, 0.006, bone], [...at(0.5), wide, 0.005, bone], [...at(0.86), wide * 0.7, 0.004, bone], [...at(1), wide * 0.12, 0.002, bone]] as Ring[], 'y', paint, 4, turn);
  };

  const wings = [1, -1].map((side) => {
    const [arm, hand, tip] = [joints.length, joints.length + 1, joints.length + 2];
    joints.push([side * 0.15, 2.36, 0, CHEST], [side * 0.62, 2.43, -0.02, arm], [side * 1.06, 2.39, -0.05, hand]);
    // The arm along the wing's upper edge, feathered.
    loft([[side * 0.13, 2.36, 0, 0.055, 0.06, CHEST, arm, 0.5], [side * 0.36, 2.4, -0.01, 0.045, 0.05, arm], [side * 0.62, 2.43, -0.02, 0.035, 0.038, arm, hand, 0.5], [side * 0.86, 2.415, -0.04, 0.026, 0.03, hand], [side * 1.06, 2.39, -0.05, 0.016, 0.02, hand, tip, 0.5]], 'x', plain, 6);
    // The wing's upper feathers: a sheet that hangs from the arm, deepest at the elbow.
    loft([[side * 0.14, 2.2, -0.03, 0.014, 0.17, arm], [side * 0.36, 2.2, -0.035, 0.012, 0.21, arm], [side * 0.62, 2.23, -0.04, 0.01, 0.2, arm, hand, 0.5], [side * 0.86, 2.27, -0.05, 0.008, 0.15, hand], [side * 1.06, 2.31, -0.055, 0.006, 0.085, hand, tip, 0.5]],
      'x', (round) => shade.copy(plume).lerp(breast, round < -0.5 ? 0.35 : 0).multiplyScalar(fleck()), 6);
    for (let k = 0; k < 6; k++) {
      // The long feathers under the arm hang down, a little further out with each one.
      quill(side * (0.2 + k * 0.105), 2.08, -0.045 - k * 0.003, 0.5 + Math.sin(k * 0.6) * 0.1, 0.062, -1, k < 4 ? arm : hand, new THREE.Euler(0, 0, side * (0.04 + k * 0.07)));
      // The hand's feathers spread like fingers, from hanging down to straight out.
      quill(side * (0.88 + k * 0.034), 2.3 + k * 0.012, -0.055, 0.74 - Math.abs(k - 2.5) * 0.05, 0.058, -1, tip, new THREE.Euler(0, 0, side * (0.5 + k * 0.21)));
    }
    return { arm, hand, tip, side };
  });

  const legs = [1, -1].map((side) => {
    const [hip, knee, foot] = [joints.length, joints.length + 1, joints.length + 2];
    const x = side * 0.1;
    joints.push([x, 1.8, 0.02, BODY], [x * 1.3, 1.5, 0.1, hip], [x * 1.3, 1.2, 0.03, knee]);
    // A feathered thigh, then a bare scaled shank.
    loft([[x, 1.83, 0.02, 0.08, 0.085, BODY, hip, 0.5], [x * 1.2, 1.66, 0.07, 0.075, 0.08, hip], [x * 1.3, 1.52, 0.1, 0.045, 0.05, hip, knee, 0.4], [x * 1.3, 1.46, 0.095, 0.024, 0.026, knee], [x * 1.3, 1.33, 0.06, 0.02, 0.022, knee], [x * 1.3, 1.2, 0.03, 0.027, 0.027, knee, foot, 0.5], [x * 1.3, 1.16, 0.035, 0.032, 0.032, foot]],
      'y', (round, ring) => (ring > 2 ? scaly(round, ring) : coat(round, ring)), 7);
    // Three toes forward and one back, each ending in a hooked talon.
    for (const [out, fore] of [[-0.07, 1], [0, 1.15], [0.07, 1], [0, -0.8]]) {
      loft([[x * 1.3, 1.16, 0.035, 0.016, 0.016, foot], [x * 1.3 + out * 0.6, 1.12, 0.035 + fore * 0.1, 0.013, 0.013, foot], [x * 1.3 + out, 1.07, 0.035 + fore * 0.17, 0.011, 0.011, foot]], 'z', scaly, 5);
      loft([[x * 1.3 + out, 1.075, 0.035 + fore * 0.165, 0.011, 0.012, foot], [x * 1.3 + out * 1.05, 1.03, 0.035 + fore * 0.2, 0.007, 0.008, foot], [x * 1.3 + out * 1.05, 0.975, 0.035 + fore * 0.185, 0.001, 0.001, foot]], 'y', () => shade.set('#241c20'), 4);
    }
    return { hip, knee, foot, side };
  });

  // Tail to shoulders: narrow hips, a slim waist, and a deep breast for the wings.
  loft([[0, 1.72, -0.03, 0.05, 0.05, BODY], [0, 1.82, 0, 0.15, 0.125, BODY], [0, 1.98, 0.01, 0.115, 0.095, BODY, CHEST, 0.5], [0, 2.14, 0.03, 0.15, 0.12, CHEST], [0, 2.29, 0.05, 0.185, 0.14, CHEST], [0, 2.39, 0.03, 0.15, 0.105, CHEST], [0, 2.45, 0.04, 0.055, 0.055, CHEST, HEAD, 0.5]], 'y', coat, 10);
  // A skirt of feathers round the hips: each hangs down and stands a little off the body.
  for (let k = 0; k < 9; k++) {
    const round = (k / 9) * Math.PI * 2 + 0.35;
    quill(Math.sin(round) * 0.13, 1.86, Math.cos(round) * 0.11, 0.3 + (k % 3) * 0.04, 0.062, -1, BODY, new THREE.Euler(-0.32, round, 0, 'YXZ'), k % 2 ? barred : coat);
  }
  // A ruff of short feathers over the shoulders and round the neck.
  for (let k = 0; k < 8; k++) {
    const round = (k / 8) * Math.PI * 2 + 0.2;
    quill(Math.sin(round) * 0.1, 2.44, 0.035 + Math.cos(round) * 0.075, 0.17, 0.06, -1, CHEST, new THREE.Euler(-0.75, round, 0, 'YXZ'), () => shade.copy(breast).multiplyScalar(0.85 * fleck()));
  }
  // The tail: a fan of long barred feathers, down and back.
  for (let k = -3; k <= 3; k++) quill(k * 0.012, 1.8, -0.1, 0.78 - Math.abs(k) * 0.05, 0.07, -1, TAIL, new THREE.Euler(-0.5, Math.PI + k * 0.2, 0, 'YXZ'));
  // Neck and head: the face in front is bare and pale, the rest is feathered.
  const face: Paint = (round, ring) => (round > 0.15 && ring > 0 && ring < 5 ? shade.copy(skin).multiplyScalar(ring === 3 && round < 0.75 ? 0.82 : 1) : shade.copy(plume).multiplyScalar(0.8 * fleck()));
  loft([[0, 2.44, 0.04, 0.05, 0.05, CHEST, HEAD, 0.5], [0, 2.5, 0.05, 0.047, 0.05, HEAD], [0, 2.55, 0.065, 0.072, 0.082, HEAD], [0, 2.63, 0.07, 0.092, 0.1, HEAD], [0, 2.71, 0.06, 0.086, 0.096, HEAD], [0, 2.77, 0.05, 0.05, 0.06, HEAD], [0, 2.795, 0.045, 0.01, 0.012, HEAD]], 'y', face, 10);
  // A thin hooked nose.
  loft([[0, 2.625, 0.15, 0.02, 0.03, HEAD], [0, 2.6, 0.205, 0.013, 0.02, HEAD], [0, 2.572, 0.212, 0.002, 0.004, HEAD]], 'z', () => shade.copy(skin).multiplyScalar(0.9), 5);
  // Brows drawn down to the nose: she scowls.
  loft([[-0.078, 2.685, 0.118, 0.014, 0.012, HEAD], [0, 2.652, 0.158, 0.016, 0.012, HEAD], [0.078, 2.685, 0.118, 0.014, 0.012, HEAD]], 'x', () => shade.copy(dark), 5);
  // The chin drops when she shrieks; behind it the mouth is dark.
  loft([[0, 2.535, 0.085, 0.05, 0.02, JAW], [0, 2.53, 0.135, 0.04, 0.02, JAW], [0, 2.535, 0.165, 0.018, 0.012, JAW]], 'z', (round) => (round > 0.4 ? shade.set('#3a1420') : shade.copy(skin).multiplyScalar(0.92)), 6);
  for (const s of [-1, 1]) loft([[s * 0.022, 2.562, 0.158, 0.006, 0.006, HEAD], [s * 0.023, 2.538, 0.162, 0.001, 0.001, HEAD]], 'y', () => shade.set('#f4ecd8'), 4);
  // The crest: long feathers that sweep up and back from the brow, like hair in the wind.
  for (let k = 0; k < 7; k++) {
    const side = (k % 2 ? 1 : -1) * Math.ceil(k / 2);
    quill(side * 0.022, 2.76 - Math.abs(side) * 0.012, 0.06 - Math.abs(side) * 0.012, 0.44 - Math.abs(side) * 0.05, 0.05, 1, HEAD, new THREE.Euler(-1.05 - Math.abs(side) * 0.16, side * 0.2, 0, 'YXZ'), (_round, ring) => (ring > 1 ? shade.copy(breast) : shade.copy(plume)).multiplyScalar(fleck()));
  }

  const { body, bones } = build(true);
  // Eyes that burn, each with a point of light. They hang on the head's bone and are not part of the skin, because the skin cannot shine.
  const bead = new THREE.SphereGeometry(0.017, 7, 5);
  const spark = new THREE.SphereGeometry(0.005, 5, 4);
  bones[HEAD].add(
    new THREE.Mesh(mergeGeometries([bead.clone().translate(0.042, 0.172, 0.1), bead.translate(-0.042, 0.172, 0.1)]), new THREE.MeshStandardMaterial({ color: '#1a0c04', roughness: 0.3, emissive: look.eyes, emissiveIntensity: 1.3 })),
    new THREE.Mesh(mergeGeometries([spark.clone().translate(0.049, 0.18, 0.113), spark.translate(-0.035, 0.18, 0.113)]), new THREE.MeshBasicMaterial({ color: '#fff8ec' })),
  );
  const group = new THREE.Group();
  group.add(body);
  group.scale.setScalar((look.size ?? 1) * [1, 1.06, 0.95][nth % 3]);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  const bodyAt = bones[BODY].position.clone();
  // How far through her wingbeat she is, how far she has settled into travelling (0 to 1), and when she was last asked.
  let beat = nth * 1.9;
  let travel = 0;
  let last = 0;
  // How often the wings have passed their highest point, and how many of those beats were real ones.
  let tops = 0;
  let flapped = 0;
  return {
    group: wrapper,
    // Each beat of her wings is heard by whoever stands near, as a bird's is.
    get flaps() {
      return flapped;
    },
    // Her wings carry her, and their beat sets how she rides: whoever moves her need not bob her up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      const step = Math.min(Math.max(time - last, 0), 0.1);
      last = time;
      travel += ((moving ? Math.min(0.45 + (speed ?? 1.1) / 7, 1) : 0) - travel) * Math.min(step * 3, 1);
      const hover = 1 - travel;
      // A stoop: down on the prey and up again.
      const strike = Math.sin(attack * Math.PI);
      // Wings this large beat slowly: deep strokes to hold her place, shallower ones when she travels; struck, she flails.
      beat += step * (6.4 - travel * 1.4 + hurt * 5);
      // A beat begins where the wings are highest. In a stoop they are held up, and nothing is heard.
      const top = Math.floor((beat + Math.PI / 2) / (Math.PI * 2));
      if (top !== tops) {
        tops = top;
        if (strike < 0.5) flapped++;
      }
      const reach = 0.5 - travel * 0.12 + hurt * 0.15;
      const [down, lag, late] = [Math.sin(beat), Math.sin(beat - 0.8), Math.sin(beat - 1.5)];
      for (const wing of wings) {
        const s = wing.side;
        // The wings come forward as they come down and go back as they rise; the arm leads, hand and feathers follow.
        // In a stoop they are thrown up and back, to brake.
        bones[wing.arm].rotation.set(0, -s * (down * 0.5 * hover * (1 - strike) - strike * 0.45 - travel * 0.15), s * ((0.16 - down * reach) * (1 - strike) + strike * 0.75));
        bones[wing.hand].rotation.set(0, -s * lag * 0.3 * hover * (1 - strike), s * ((-lag * reach * 0.6 - 0.12) * (1 - strike) + strike * 0.2));
        bones[wing.tip].rotation.set(0, -s * late * 0.2 * hover, -s * late * reach * 0.45 * (1 - strike));
      }
      // She hangs nearly upright while she holds her place, leans far forward to travel, and leans back as she stoops.
      const pitch = 0.14 * hover + 0.95 * travel - strike * (0.55 + 0.95 * travel) - hurt * 0.45;
      bones[BODY].position.set(0, bodyAt.y + Math.sin(time * 1.9 + nth) * 0.07 + down * 0.07 * (1 - strike) - strike * 0.62 + hurt * 0.15, strike * 0.3 - hurt * 0.15);
      bones[BODY].rotation.set(pitch, 0, Math.sin(time * 1.1 + nth) * 0.06 * travel + hurt * 0.2);
      bones[CHEST].rotation.set(-pitch * 0.2 - down * 0.05, 0, 0);
      // The head stays level whatever the body does, and looks about; to strike it is thrust forward, mouth wide.
      bones[HEAD].rotation.set(-pitch * 0.62 + strike * 0.3 + hurt * 0.3, Math.sin(time * 0.6 + nth) * 0.4 * hover * (1 - strike), Math.sin(time * 0.37 + nth * 2) * 0.1 * hover);
      bones[JAW].rotation.x = 0.03 + strike * 0.55 + hurt * 0.4;
      // The tail is spread and pressed forward under her to brake, and trails in line when she travels.
      bones[TAIL].rotation.x = 0.1 * hover - 0.35 * travel + down * 0.06 + strike * 0.5;
      bones[TAIL].scale.x = 1 + 0.5 * (hover + strike * travel);
      for (const leg of legs) {
        // The legs hang, knees drawn up a little; they trail when she travels; in a stoop they are thrown forward, talons spread.
        bones[leg.hip].rotation.set(-0.5 * hover * (1 - strike) + 0.55 * travel * (1 - strike) - strike * 1.25 + Math.sin(time * 1.9 + nth + leg.side) * 0.05, 0, leg.side * strike * 0.22);
        bones[leg.knee].rotation.x = 0.85 * hover * (1 - strike) + 0.25 * travel * (1 - strike) + strike * 0.35;
        bones[leg.foot].rotation.x = -0.25 * hover * (1 - strike) + 0.5 * travel * (1 - strike) - strike * 0.7;
      }
    },
  };
}
