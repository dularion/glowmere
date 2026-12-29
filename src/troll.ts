import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beast } from './beasts.ts';
import { Gait, type Beat } from './gait.ts';
import { plant, skinOver, type Joint, type Paint } from './loft.ts';
import { saber } from './arms.ts';
import { tricorn } from './attire.ts';

export interface TrollLook {
  /** The skin: brown, going to green. */
  hide: string;
  /** The moss on its back and shoulders. */
  moss: string;
  eyes: string;
  size?: number;
  /**
   * A troll of a pirate crew (Antonia, 2026-12-29: "pirates should be humans and trolls mostly"): a three-cornered
   * hat of this colour on its head, a sash of that colour round its hips in place of the hide, a cutlass as long
   * as a man in its fist in place of the club, and, if it has one, a patch over one eye.
   */
  pirate?: { hat: string; sash: string; patch?: boolean };
}

/**
 * A troll as one skin over a skeleton: half as tall again as an elf and hunched, with a pot belly, a hump of a back
 * grown over with moss, arms that hang to its knees, short bowed legs on broad feet, and a heavy head carried low
 * and forward: a jutting jaw with two tusks, a bulb of a nose, ears that stand out sideways and small eyes under a
 * shelf of a brow. It wears a hide round its hips and carries a club that is half a young tree. It lumbers with a
 * roll from side to side, slower or faster with its speed, lets the club hang when it stands, and swings it up over
 * its head to bring it down on its prey.
 */
export function troll(look: TrollLook): Beast {
  const skin = new THREE.Color(look.hide);
  const moss = new THREE.Color(look.moss);
  const pale = skin.clone().lerp(new THREE.Color('#b8a070'), 0.3);
  const leather = new THREE.Color(look.pirate?.sash ?? '#5a4030');
  const ivory = new THREE.Color('#efe6c8');
  const shade = new THREE.Color();
  // A warty hide: every point is a touch lighter or darker than its neighbours.
  let points = 0;
  const fleck = (): number => 0.84 + Math.abs((Math.sin(++points * 12.9898) * 43758.5453) % 1) * 0.32;
  /** The hide round the body: pale on belly and chest, mossy green over the back. `round` is 1 in front. */
  const hide: Paint = (round) => shade.copy(skin).lerp(pale, THREE.MathUtils.smoothstep(round, 0.3, 0.95) * 0.6).lerp(moss, THREE.MathUtils.smoothstep(-round, 0.1, 0.8)).multiplyScalar(fleck());
  const plain: Paint = () => shade.copy(skin).multiplyScalar(fleck());

  // Bones: where each joint lies, and the joint it hangs on.
  const HIPS = 0, SPINE = 1, CHEST = 2, HEAD = 3, JAW = 4;
  const joints: Joint[] = [[0, 1.05, 0, -1], [0, 1.4, 0.05, HIPS], [0, 1.8, 0.16, SPINE], [0, 2.05, 0.36, CHEST], [0, 1.93, 0.42, HEAD]];
  const { loft, build } = skinOver(joints);
  const arms = [1, -1].map((side) => {
    const [shoulder, elbow, hand] = [joints.length, joints.length + 1, joints.length + 2];
    const x = side * 0.5;
    joints.push([x, 1.9, 0.14, CHEST], [x * 1.22, 1.3, 0.2, shoulder], [x * 1.24, 0.78, 0.33, elbow]);
    // A long arm, thickest in the forearm, that ends in a fist the size of a head.
    loft([[x, 1.95, 0.14, 0.17, 0.17, CHEST, shoulder, 0.5], [x * 1.1, 1.7, 0.16, 0.15, 0.15, shoulder], [x * 1.22, 1.3, 0.2, 0.11, 0.115, shoulder, elbow, 0.5], [x * 1.24, 1.05, 0.26, 0.135, 0.135, elbow], [x * 1.24, 0.8, 0.33, 0.1, 0.1, elbow, hand, 0.5], [x * 1.24, 0.66, 0.36, 0.135, 0.125, hand], [x * 1.24, 0.53, 0.38, 0.09, 0.09, hand]],
      'y', (round, ring) => (ring > 4 ? shade.copy(pale).multiplyScalar(fleck()) : hide(round, ring)), 8);
    return { shoulder, elbow, hand, side };
  });
  const legs = [1, -1].map((side) => {
    const [hip, knee, foot] = [joints.length, joints.length + 1, joints.length + 2];
    const x = side * 0.24;
    joints.push([x, 1.0, 0, HIPS], [x * 1.12, 0.52, 0.08, hip], [x * 1.12, 0.09, 0, knee]);
    // A short bowed leg, and a broad flat foot with three toes.
    loft([[x, 1.05, 0, 0.2, 0.2, HIPS, hip, 0.5], [x * 1.05, 0.78, 0.04, 0.17, 0.18, hip], [x * 1.12, 0.52, 0.08, 0.13, 0.14, hip, knee, 0.5], [x * 1.12, 0.28, 0.04, 0.11, 0.12, knee], [x * 1.12, 0.1, 0.02, 0.12, 0.14, knee, foot, 0.5]], 'y', plain, 8);
    loft([[x * 1.12, 0.065, -0.13, 0.12, 0.062, foot], [x * 1.12, 0.07, 0.1, 0.155, 0.07, foot], [x * 1.12, 0.05, 0.27, 0.14, 0.048, foot]], 'z', plain, 8);
    for (const toe of [-1, 0, 1]) loft([[x * 1.12 + toe * 0.09, 0.045, 0.25, 0.05, 0.04, foot], [x * 1.12 + toe * 0.11, 0.035, 0.36 - Math.abs(toe) * 0.03, 0.03, 0.026, foot]], 'z', () => shade.copy(pale).multiplyScalar(fleck()), 5);
    // The legs step in turn: there are only the two.
    const beat: Beat = side > 0 ? { walk: 0, trot: 0 } : { walk: 0.5, trot: 0.5 };
    return { hip, knee, foot, side, beat };
  });
  // Hips to hump: a hide round the hips, a belly that hangs forward, broad shoulders and the hump behind the head.
  loft([[0, 0.92, 0, 0.37, 0.29, HIPS], [0, 1.15, 0.06, 0.45, 0.4, HIPS], [0, 1.4, 0.14, 0.5, 0.5, HIPS, SPINE, 0.5], [0, 1.65, 0.14, 0.52, 0.42, SPINE, CHEST, 0.5], [0, 1.88, 0.13, 0.55, 0.33, CHEST], [0, 2.06, 0.12, 0.38, 0.27, CHEST], [0, 2.2, 0.12, 0.14, 0.12, CHEST]],
    'y', (round, ring) => (ring < 2 ? shade.copy(leather).multiplyScalar(fleck()) : hide(round, ring)), 12);
  // The flap of hide that hangs down in front.
  loft([[0, 1.0, 0.36, 0.21, 0.02, HIPS], [0, 0.72, 0.37, 0.18, 0.016, HIPS], [0, 0.55, 0.36, 0.09, 0.01, HIPS]], 'y', () => shade.copy(leather).multiplyScalar(0.85 * fleck()), 6);
  // Tufts of moss on the hump and the shoulders.
  for (const [x, y, z, tall] of [[0, 2.2, 0.02, 0.2], [0.3, 2.08, 0, 0.16], [-0.33, 2.06, 0.02, 0.18], [0.14, 2.16, -0.1, 0.14], [-0.12, 2.12, -0.14, 0.17], [0.46, 1.96, 0.02, 0.12], [-0.48, 1.95, 0, 0.13]]) {
    loft([[x, y - 0.05, z, 0.09, 0.09, CHEST], [x * 1.04, y + tall * 0.5, z - 0.02, 0.06, 0.06, CHEST], [x * 1.08, y + tall, z - 0.05, 0.006, 0.006, CHEST]], 'y', () => shade.copy(moss).multiplyScalar(0.8 + fleck() * 0.35), 6);
  }
  // The head, from the back of the skull to the upper lip: low brow, wide cheeks.
  loft([[0, 2.08, 0.2, 0.2, 0.2, HEAD], [0, 2.1, 0.34, 0.25, 0.24, HEAD], [0, 2.07, 0.48, 0.245, 0.22, HEAD], [0, 1.99, 0.6, 0.2, 0.15, HEAD], [0, 1.97, 0.68, 0.1, 0.07, HEAD]], 'z', (round) => shade.copy(skin).lerp(moss, round > 0.6 ? 0.5 : 0).multiplyScalar(fleck()), 10);
  // The brow: a shelf of bone over the eyes.
  loft([[-0.2, 2.13, 0.56, 0.05, 0.045, HEAD], [0, 2.15, 0.6, 0.065, 0.05, HEAD], [0.2, 2.13, 0.56, 0.05, 0.045, HEAD]], 'x', () => shade.copy(skin).multiplyScalar(0.75 * fleck()), 6);
  // The nose: a warty bulb.
  loft([[0, 2.03, 0.6, 0.07, 0.07, HEAD], [0, 1.99, 0.72, 0.095, 0.09, HEAD], [0, 1.96, 0.81, 0.05, 0.05, HEAD]], 'z', () => shade.copy(pale).multiplyScalar(fleck()), 7);
  // The lower jaw juts out past the upper lip, with a tusk to each side.
  loft([[0, 1.9, 0.36, 0.2, 0.085, JAW], [0, 1.86, 0.55, 0.215, 0.09, JAW], [0, 1.87, 0.71, 0.14, 0.065, JAW]], 'z', (round) => (round > 0.55 ? shade.set('#3a1a1a') : shade.copy(skin).multiplyScalar(fleck())), 8);
  for (const s of [-1, 1]) {
    loft([[s * 0.13, 1.9, 0.64, 0.034, 0.034, JAW], [s * 0.15, 2.0, 0.67, 0.022, 0.022, JAW], [s * 0.155, 2.09, 0.66, 0.003, 0.003, JAW]], 'y', () => ivory, 6);
    // An ear that stands out sideways, pointed and ragged.
    loft([[s * 0.22, 2.1, 0.34, 0.075, 0.09, HEAD], [s * 0.38, 2.17, 0.3, 0.055, 0.06, HEAD], [s * 0.54, 2.26, 0.26, 0.006, 0.008, HEAD]], 'x', (round) => (round > 0.3 ? shade.copy(pale) : shade.copy(skin).multiplyScalar(fleck())), 6);
  }
  const { body, bones } = build();
  // Small eyes that glint under the brow. They hang on the head's bone and are not part of the skin, because the skin cannot shine.
  const bead = new THREE.SphereGeometry(0.03, 8, 6);
  const spark = new THREE.SphereGeometry(0.008, 5, 4);
  bones[HEAD].add(
    new THREE.Mesh(mergeGeometries([bead.clone().translate(0.105, 0.02, 0.245), bead.translate(-0.105, 0.02, 0.245)]), new THREE.MeshStandardMaterial({ color: '#1a1206', roughness: 0.3, emissive: look.eyes, emissiveIntensity: 1 })),
    new THREE.Mesh(mergeGeometries([spark.clone().translate(0.118, 0.032, 0.262), spark.translate(-0.092, 0.032, 0.262)]), new THREE.MeshBasicMaterial({ color: '#fff8ec' })),
  );
  // The club: half a young tree, thick at its head, with the stumps of its branches still on it. It lies in the right fist.
  const bark = new THREE.MeshStandardMaterial({ color: '#6a4a2c', roughness: 1, flatShading: true });
  const club = new THREE.Group();
  club.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.055, 1.45, 7).translate(0, 0.6, 0), bark),
    new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.1, 7).translate(0, 1.37, 0), new THREE.MeshStandardMaterial({ color: '#b89464', roughness: 1, flatShading: true })),
    ...[[0.1, 1.0, 0.06, 0.9], [-0.09, 0.82, -0.08, 2.4], [0.04, 1.2, -0.1, 4.1]].map(([x, y, z, turn]) => {
      const knot = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 5), bark);
      knot.position.set(x, y, z);
      knot.rotation.set(Math.cos(turn) * 1.2, 0, Math.sin(turn) * 1.2);
      return knot;
    }),
  );
  if (look.pirate) {
    // The cutlass takes the club's place and is swung as the club is: its blade runs up out of the fist.
    club.clear();
    const cutlass = new THREE.Group();
    cutlass.add(...saber());
    cutlass.rotation.set(Math.PI, Math.PI / 2, 0);
    cutlass.scale.setScalar(1.75);
    cutlass.position.y = 0.16;
    club.add(cutlass);
    // The hat sits on the low skull, tipped a little forward with the head; the patch lies over the left eye, on a strap.
    const hat = tricorn(look.pirate.hat);
    hat.scale.setScalar(1.85);
    hat.position.set(0, 0.07, 0.02);
    hat.rotation.x = 0.12;
    bones[HEAD].add(hat);
    if (look.pirate.patch) {
      const black = new THREE.MeshStandardMaterial({ color: '#17130f', roughness: 0.85 });
      bones[HEAD].add(
        new THREE.Mesh(new THREE.SphereGeometry(1, 8, 5).scale(0.062, 0.05, 0.016).translate(0.105, 0.02, 0.262), black),
        new THREE.Mesh(new THREE.TorusGeometry(0.262, 0.011, 4, 24).rotateX(Math.PI / 2).rotateZ(-0.3).translate(0, 0.07, 0.02), black),
      );
    }
  }
  club.position.set(0, -0.2, 0.04);
  bones[arms[0].hand].add(club);
  const group = new THREE.Group();
  group.add(body);
  const scale = look.size ?? 1;
  group.scale.setScalar(scale);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  const hipsAt = bones[HIPS].position.clone();
  // Its legs go by how fast it is going: short heavy steps, more of them when it charges (src/gait.ts).
  const gait = new Gait(1.0 * scale, 1.7, [0.26, 0.4]);
  return {
    group: wrapper,
    // It walks by itself: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      gait.at(time, moving ? speed ?? 1.1 : 0);
      const { going, run } = gait;
      // A blow: the club goes up over the head in the first half and comes down in the second.
      const up = attack > 0 ? (attack < 0.45 ? attack / 0.45 : 1 - (attack - 0.45) / 0.3) : 0;
      const raised = Math.max(Math.min(up, 1), 0);
      const smash = attack > 0.45 ? Math.sin(Math.min((attack - 0.45) / 0.55, 1) * Math.PI) : 0;
      const roll = Math.sin(gait.strides * Math.PI * 2);
      // It rolls from foot to foot as it walks, and dips with each step.
      bones[HIPS].position.set(roll * 0.05 * going, hipsAt.y + Math.sin(time * 1.5) * 0.012 - (0.02 + run * 0.03) * going * (0.5 + 0.5 * gait.pulse) - hurt * 0.06 - smash * 0.08, smash * 0.12 - hurt * 0.1);
      bones[HIPS].rotation.set(0, roll * 0.08 * going, -roll * 0.05 * going);
      bones[SPINE].rotation.set(0.06 + smash * 0.42 - raised * 0.18 - hurt * 0.3 + going * 0.06, -roll * 0.1 * going + raised * 0.25, roll * 0.04 * going);
      const breath = 1 + Math.sin(time * 1.5) * 0.02;
      bones[CHEST].scale.set(breath, 1, breath);
      for (const leg of legs) {
        const stride = gait.limb(leg.beat, 0);
        const lift = stride.lift;
        const reach = -stride.reach * gait.swing;
        bones[leg.hip].rotation.x = reach - lift * 0.45;
        bones[leg.knee].rotation.x = lift * 0.95;
        bones[leg.foot].rotation.x = -reach - lift * 0.5 + lift * 0.3;
        // The hip is shifted so that a foot on the ground stays on it and a lifted one clears it.
        plant(bones, joints, leg.hip, leg.foot, [0, -0.085, 0.06], 0.12 * lift);
      }
      // The arms hang and swing against the legs. The club arm rests with its club low, lifts it over the head and brings it down.
      const swing = Math.sin(gait.strides * Math.PI * 2) * going;
      const [club1, free] = arms;
      bones[free.shoulder].rotation.set(swing * 0.35 + smash * 0.3 - hurt * 0.4, 0, -0.1 - raised * 0.3);
      bones[free.elbow].rotation.x = -0.25 - Math.max(swing, 0) * 0.3 - raised * 0.5;
      bones[club1.shoulder].rotation.set(THREE.MathUtils.lerp(-swing * 0.25 - 0.08, -2.75, raised) + smash * 1.5 - hurt * 0.3, 0, 0.1 + raised * 0.15);
      bones[club1.elbow].rotation.x = THREE.MathUtils.lerp(-0.35, -0.75, raised) + smash * 0.6;
      // In the fist the club points forward and a little down; raised, it lies back over the shoulder.
      club.rotation.set(1.25 + raised * 0.5 - smash * 0.3 + Math.sin(time * 1.1) * 0.03 * (1 - going), 0, -0.1);
      // The head swings from side to side as it looks about; it roars as the club comes down.
      bones[HEAD].rotation.set(-0.05 + raised * -0.2 + smash * 0.25 + hurt * 0.35, Math.sin(time * 0.5) * 0.4 * (1 - going) * (1 - raised) + roll * 0.06 * going, 0);
      bones[JAW].rotation.x = 0.04 + Math.max(Math.sin(time * 1.9), 0) * 0.07 + raised * 0.45 + smash * 0.2 + hurt * 0.3;
    },
  };
}
