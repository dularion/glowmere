import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beast } from './beasts.ts';
import { skinOver, type Joint, type Paint, type Ring } from './loft.ts';

export interface CrowLook {
  coat: string;
  /** The gloss that lies on the feathers where they face the sky. */
  sheen: string;
  beak: string;
  eyes: string;
  size?: number;
}

/** How many crows there are so far: the crows of a flock differ a little in shade and size, and none beats its wings in time with another. */
let crows = 0;

/**
 * A crow as one skin over a skeleton: a deep chest that tapers to a fanned tail, a round head with a heavy beak that
 * opens, long wings whose outer feathers stand apart like fingers, and legs tucked under the tail until it strikes.
 * It beats its wings to hold its place in the air, lies flatter on them when it travels, and stoops on its prey with
 * its wings drawn in, its claws out and its beak open.
 */
export function crow(look: CrowLook): Beast {
  const nth = crows++;
  const coat = new THREE.Color(look.coat).multiplyScalar([1, 0.88, 1.1][nth % 3]);
  const sheen = new THREE.Color(look.sheen);
  const horn = new THREE.Color(look.beak);
  const shade = new THREE.Color();
  // No two feathers are quite the same black.
  let points = 0;
  const fleck = (): number => 0.86 + Math.abs((Math.sin(++points * 12.9898) * 43758.5453) % 1) * 0.28;
  /** Feathers: glossy where they face the sky, dull underneath. */
  const plume: Paint = (round) => shade.copy(coat).lerp(sheen, THREE.MathUtils.smoothstep(round, 0, 0.9) * 0.5).multiplyScalar((round < -0.3 ? 0.7 : 1) * fleck());
  const bare: Paint = (round) => shade.copy(horn).multiplyScalar(round > 0.5 ? 1.5 : 1);

  // Bones: where each joint lies, and the joint it hangs on. The whole bird hangs on its body.
  const BODY = 0, NECK = 1, HEAD = 2, JAW = 3, TAIL = 4;
  const joints: Joint[] = [[0, 1.5, 0, -1], [0, 1.53, 0.15, BODY], [0, 1.575, 0.23, NECK], [0, 1.562, 0.335, HEAD], [0, 1.49, -0.2, BODY]];
  const { loft, build } = skinOver(joints);
  /** One flat feather from its root: `long` out along x or back along z, then turned about its root. */
  const quill = (x: number, y: number, z: number, long: number, wide: number, axis: 'x' | 'z', sign: number, bone: number, turn: THREE.Euler): void => {
    const at = (far: number): [number, number, number] => (axis === 'x' ? [x + sign * long * far, y, z] : [x, y, z + sign * long * far]);
    loft([[...at(0), wide * 0.7, 0.005, bone], [...at(0.55), wide, 0.004, bone], [...at(0.88), wide * 0.62, 0.003, bone], [...at(1), wide * 0.15, 0.002, bone]] as Ring[], axis, plume, 4, turn);
  };

  const wings = [1, -1].map((side) => {
    const [arm, hand, tip] = [joints.length, joints.length + 1, joints.length + 2];
    joints.push([side * 0.07, 1.55, 0.05, BODY], [side * 0.36, 1.555, 0.02, arm], [side * 0.62, 1.552, -0.04, hand]);
    // The wing itself: broad at the arm, narrowing over the hand.
    loft([
      [side * 0.05, 1.548, 0.03, 0.1, 0.032, arm], [side * 0.19, 1.556, 0.025, 0.135, 0.022, arm], [side * 0.36, 1.556, 0.005, 0.128, 0.015, arm, hand, 0.5],
      [side * 0.5, 1.554, -0.02, 0.105, 0.011, hand], [side * 0.62, 1.552, -0.05, 0.075, 0.008, hand, tip, 0.5], [side * 0.7, 1.55, -0.075, 0.04, 0.005, tip],
    ], 'x', plume, 8);
    for (let k = 0; k < 5; k++) {
      // The outer feathers spread like fingers, from straight out to swept back.
      quill(side * (0.6 + k * 0.012), 1.551, -k * 0.027, 0.27 - k * 0.022, 0.034, 'x', side, tip, new THREE.Euler(0, side * (0.05 + k * 0.25), 0));
      // The inner ones make the wing's ragged hind edge.
      quill(side * (0.12 + k * 0.105), 1.553, -0.06 - k * 0.008, 0.17 - k * 0.008, 0.05, 'z', -1, k < 3 ? arm : hand, new THREE.Euler(0, -side * (0.05 + k * 0.12), 0));
    }
    return { arm, hand, tip, side };
  });

  const legs = [1, -1].map((side) => {
    const [thigh, foot] = [joints.length, joints.length + 1];
    const x = side * 0.045;
    joints.push([x, 1.43, -0.03, BODY], [x, 1.4, -0.13, thigh]);
    // A feathered thigh, a bare shank laid back under the tail, and four claws.
    loft([[x, 1.425, 0, 0.03, 0.03, BODY, thigh, 0.5], [x, 1.41, -0.07, 0.02, 0.02, thigh], [x, 1.4, -0.13, 0.009, 0.009, thigh, foot, 0.5], [x, 1.396, -0.19, 0.007, 0.007, foot]],
      'z', (round, ring) => (ring > 1 ? bare(round, ring) : plume(round, ring)), 6);
    for (const [out, down] of [[-0.03, 0], [0, -0.012], [0.03, 0], [0, 0.03]]) {
      loft([[x, 1.396, -0.185, 0.006, 0.005, foot], [x + out * 0.6, 1.39 - Math.abs(down) * 0.4, -0.225, 0.004, 0.004, foot], [x + out, 1.378 + down, -0.255, 0.001, 0.001, foot]], 'z', bare, 3);
    }
    return { thigh, foot };
  });

  // Tail root to the brow. The chest is deepest just behind the wings; the head sits high on a short neck.
  loft([
    [0, 1.488, -0.3, 0.025, 0.018, TAIL], [0, 1.49, -0.22, 0.07, 0.05, BODY, TAIL, 0.5], [0, 1.495, -0.12, 0.108, 0.092, BODY], [0, 1.498, -0.02, 0.128, 0.118, BODY],
    [0, 1.505, 0.07, 0.125, 0.12, BODY], [0, 1.52, 0.14, 0.1, 0.1, BODY, NECK, 0.5], [0, 1.55, 0.2, 0.074, 0.076, NECK, HEAD, 0.5], [0, 1.582, 0.25, 0.07, 0.072, HEAD],
    [0, 1.59, 0.295, 0.064, 0.064, HEAD], [0, 1.583, 0.33, 0.044, 0.044, HEAD], [0, 1.574, 0.35, 0.028, 0.026, HEAD],
  ], 'z', plume, 10);
  // The beak: a heavy upper half that hooks down a little at its point, and a lower half that drops open.
  loft([[0, 1.578, 0.33, 0.026, 0.02, HEAD], [0, 1.576, 0.39, 0.021, 0.017, HEAD], [0, 1.568, 0.445, 0.012, 0.011, HEAD], [0, 1.554, 0.485, 0.003, 0.003, HEAD]], 'z', bare, 6);
  loft([[0, 1.558, 0.33, 0.022, 0.011, HEAD, JAW, 0.5], [0, 1.555, 0.39, 0.016, 0.009, JAW], [0, 1.553, 0.45, 0.005, 0.004, JAW]], 'z', bare, 6);
  // The tail: five feathers in a fan, the middle ones longest.
  for (let k = -2; k <= 2; k++) quill(k * 0.012, 1.488, -0.2, 0.34 - Math.abs(k) * 0.035, 0.04, 'z', -1, TAIL, new THREE.Euler(0, k * 0.17, 0));

  const { body, bones } = build();
  // Bright beads of eyes with a point of light in each. They hang on the head's bone and are not part of the skin,
  // because the skin cannot shine.
  const bead = new THREE.SphereGeometry(0.014, 7, 5);
  const spark = new THREE.SphereGeometry(0.0045, 5, 4);
  bones[HEAD].add(
    new THREE.Mesh(mergeGeometries([bead.clone().translate(0.055, 0.02, 0.075), bead.translate(-0.055, 0.02, 0.075)]), new THREE.MeshStandardMaterial({ color: '#120a0a', roughness: 0.3, emissive: look.eyes, emissiveIntensity: 0.9 })),
    new THREE.Mesh(mergeGeometries([spark.clone().translate(0.064, 0.028, 0.082), spark.translate(-0.064, 0.028, 0.082)]), new THREE.MeshBasicMaterial({ color: '#fff4e8' })),
  );
  const group = new THREE.Group();
  group.add(body);
  group.scale.setScalar((look.size ?? 1) * [1, 1.06, 0.95][nth % 3]);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  const bodyAt = bones[BODY].position.clone();
  // How far through its wingbeat it is, how far it has settled into travelling (0 to 1), and when it was last asked.
  let beat = nth * 1.7;
  let travel = 0;
  let last = 0;
  // How often the wings have passed their highest point, and how many of those beats were real ones.
  let tops = 0;
  let flapped = 0;
  return {
    group: wrapper,
    get flaps() {
      return flapped;
    },
    // Its wings carry it, and their beat sets how it rides: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt }) {
      const step = Math.min(Math.max(time - last, 0), 0.1);
      last = time;
      travel += ((moving ? 1 : 0) - travel) * Math.min(step * 4, 1);
      const hover = 1 - travel;
      // A stoop: down on the prey and up again.
      const strike = Math.sin(attack * Math.PI);
      // Holding its place costs deeper, quicker beats than travelling does; struck, it flails.
      beat += step * (10.5 - travel * 2.5 + hurt * 6);
      // A beat begins where the wings are highest. In a stoop they are held still, and nothing is heard.
      const top = Math.floor((beat - Math.PI / 2) / (Math.PI * 2));
      if (top !== tops) {
        tops = top;
        if (strike < 0.5) flapped++;
      }
      const reach = 0.66 - travel * 0.14 + hurt * 0.2;
      const [down, lag, late] = [Math.sin(beat), Math.sin(beat - 0.85), Math.sin(beat - 1.5)];
      for (const wing of wings) {
        const s = wing.side;
        // The arm leads and the hand follows, so the wing bends through each beat. In a stoop it is held up and half shut.
        bones[wing.arm].rotation.set(0, s * (-Math.cos(beat) * 0.1 * (1 - strike) + strike * 0.45), s * ((0.04 + down * reach) * (1 - strike) + strike * 0.7));
        bones[wing.hand].rotation.set(0, s * strike * 0.85, s * ((lag * reach * 0.75 - 0.12) * (1 - strike) - strike * 0.85));
        bones[wing.tip].rotation.set(0, s * strike * 0.5, s * late * reach * 0.6 * (1 - strike));
      }
      // The body rides against the wings, hangs upright while it holds its place and tips onto its prey to strike.
      const pitch = -0.32 * hover - 0.05 * travel + strike * 0.75 - hurt * 0.6;
      bones[BODY].position.set(0, bodyAt.y + Math.sin(time * 2.6 + nth) * 0.08 - down * 0.035 * (1 - strike) - strike * 0.7 + hurt * 0.25, strike * 0.25 - hurt * 0.12);
      bones[BODY].rotation.set(pitch, 0, Math.sin(time * 1.3 + nth) * 0.07 * travel + hurt * 0.25);
      // The head stays level whatever the body does, and looks about; to strike it is thrust out, beak wide.
      bones[NECK].rotation.set(-pitch * 0.5 + strike * 0.25, Math.sin(time * 0.7 + nth) * 0.3 * hover * (1 - strike), 0);
      bones[HEAD].rotation.set(-pitch * 0.4 + strike * 0.2 + hurt * 0.3, Math.sin(time * 0.7 + nth + 0.6) * 0.25 * hover * (1 - strike), Math.sin(time * 0.43 + nth * 2) * 0.18 * hover);
      bones[JAW].rotation.x = strike * 0.6 + hurt * 0.4;
      // The tail is spread and pressed down to brake, and trails level in a stoop.
      bones[TAIL].rotation.x = -0.38 * hover * (1 - strike) + down * 0.07 + strike * 0.15;
      bones[TAIL].scale.x = 1 + 0.45 * hover * (1 - strike);
      // The legs lie back under the tail; in a stoop they swing down and forward, claws first.
      for (const leg of legs) {
        bones[leg.thigh].rotation.x = -strike * 1.9 - hurt * 0.6 - hover * 0.25;
        bones[leg.foot].rotation.x = strike * 0.5;
      }
    },
  };
}
