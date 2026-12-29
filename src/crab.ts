import * as THREE from 'three';
import type { Beast } from './beasts.ts';
import { Gait, type Beat } from './gait.ts';
import { skinOver, type Joint, type Paint, type Ring } from './loft.ts';

export interface CrabLook {
  shell: string;
  /** The pale underside, and the inner edge of the pincers. */
  belly: string;
  claw: string;
  eyes: string;
  size?: number;
}

/** How many crabs there are so far: the crabs of a beach differ a little in shade and size, in which pincer is the heavy one and in which side they walk towards. */
let crabs = 0;

/** How high the middle of the shell rides over the ground when it stands. */
const RIDE = 0.24;
/** A walking leg from the body up to its knee, and from the knee down to its point. */
const THIGH = 0.3;
const SHANK = 0.46;
/** How far a foot travels over the ground in one step at a walk, measured as a leg that swings: see `Gait`. */
const STEP = 0.45;
/** The shell seen from above, from its middle out to one side: how far it reaches forward and back there, and half its thickness. */
const OUTLINE: [x: number, front: number, back: number, thick: number][] = [
  [0, 0.245, -0.29, 0.124], [0.1, 0.25, -0.28, 0.12], [0.22, 0.24, -0.235, 0.108], [0.33, 0.215, -0.14, 0.085], [0.41, 0.17, -0.02, 0.05], [0.465, 0.1, 0.082, 0.008],
];
/** The four walking legs of a side, front to back: where each leaves the body, where its foot rests, and how long it is against the others. */
const LEGS: [hipX: number, hipZ: number, footX: number, footZ: number, long: number][] = [
  [0.38, 0.106, 0.74, 0.36, 1], [0.369, -0.049, 0.85, 0, 1.06], [0.275, -0.163, 0.72, -0.36, 1], [0.162, -0.236, 0.4, -0.68, 0.95],
];
const SEG = 14;
const UP = new THREE.Vector3(0, 1, 0);
const BEAD = new THREE.SphereGeometry(0.027, 8, 6);
const SPARK = new THREE.SphereGeometry(0.008, 5, 4);
const GLINT = new THREE.MeshBasicMaterial({ color: '#fff4e8' });
const { smoothstep, lerp } = THREE.MathUtils;

/**
 * A reef crab as one skin over a skeleton of stiff pieces, as a crab's armour is: a broad flat shell that is widest
 * towards the front and runs out into a point at each side, with teeth along its front edge and bosses on its back,
 * two eyes on short stalks, two pincers held before its face, one of them much heavier than the other, and eight
 * walking legs that rise to a knee beside the shell and come down on a point. Each foot is set on the ground and
 * stays there while the body passes over it, as the spider's do (src/spider.ts). When it strolls it turns side-on
 * to its way and walks sideways; when it hunts it comes head-on. To strike it rears, throws the heavy pincer
 * forward wide open and snaps it shut; struck, it ducks flat with its legs spread and its pincers before its face.
 */
export function crab(look: CrabLook): Beast {
  const nth = crabs++;
  const shell = new THREE.Color(look.shell).multiplyScalar([1, 0.88, 1.1][nth % 3]);
  const belly = new THREE.Color(look.belly);
  const pincer = new THREE.Color(look.claw);
  const edge = pincer.clone().lerp(belly, 0.45);
  const ink = new THREE.Color('#2a1612');
  const shade = new THREE.Color();
  // A shell is mottled: every point is a touch lighter or darker than its neighbours.
  let points = 0;
  const fleck = (): number => 0.86 + Math.abs((Math.sin(++points * 12.9898) * 43758.5453) % 1) * 0.28;
  /** The shell: dark and mottled on top with a pale fleck here and there, a pale edge all round, the belly underneath. */
  const carapace: Paint = (round) => {
    const speck = fleck();
    if (round < -0.2) return shade.copy(belly).lerp(shell, round > -0.6 ? 0.3 : 0).multiplyScalar(0.9 + (speck - 0.86) * 0.35);
    if (round < 0.2) return shade.copy(edge);
    return shade.copy(shell).multiplyScalar((round > 0.9 ? 0.74 : 0.94) * speck).lerp(belly, speck > 1.1 ? 0.32 : 0);
  };
  /** Armour of a leg or an arm: its colour on the upper side, pale underneath. */
  const armour = (colour: THREE.Color): Paint => (round) => shade.copy(colour).multiplyScalar(fleck()).lerp(belly, smoothstep(-round, 0.1, 0.9) * 0.8);
  const plate = armour(shell);
  const grip = armour(pincer);

  // Bones: where each joint lies, and the joint it hangs on. The shell carries the eyes and the pincers; the legs
  // hang on nothing, because each piece of a leg is laid between two points for every pose.
  const SHELL = 0;
  const joints: Joint[] = [[0, RIDE, 0, -1]];
  const { loft, build } = skinOver(joints);
  /** The shell's front and back edge and half its thickness, at a place across it. */
  const span = (x: number): [front: number, back: number, thick: number] => {
    const far = Math.abs(x);
    let at = 0;
    while (at < OUTLINE.length - 2 && OUTLINE[at + 1][0] < far) at++;
    const [inner, outer] = [OUTLINE[at], OUTLINE[at + 1]];
    const share = Math.min(Math.max((far - inner[0]) / (outer[0] - inner[0]), 0), 1);
    return [lerp(inner[1], outer[1], share), lerp(inner[2], outer[2], share), lerp(inner[3], outer[3], share)];
  };
  /** How high the back of the shell lies at a spot. */
  const top = (x: number, z: number): number => {
    const [front, back, thick] = span(x);
    return RIDE + thick * Math.sqrt(Math.max(1 - ((z - (front + back) / 2) / ((front - back) / 2)) ** 2, 0));
  };
  // The shell, laid from one side point to the other.
  const across = [...OUTLINE.slice(1).reverse().map(([x, ...rest]): typeof OUTLINE[number] => [-x, ...rest]), ...OUTLINE];
  loft(across.map(([x, front, back, thick]): Ring => [x, RIDE + (thick < 0.01 ? 0.012 : 0), (front + back) / 2, (front - back) / 2, thick, SHELL]), 'x', carapace, SEG);
  // Bosses on its back: two over the stomach, one over the heart, one over each gill.
  for (const [x, z, wide, deep, high] of [[0.125, 0.065, 0.12, 0.1, 0.034], [-0.125, 0.065, 0.12, 0.1, 0.034], [0, -0.11, 0.1, 0.12, 0.04], [0.27, -0.03, 0.1, 0.12, 0.03], [-0.27, -0.03, 0.1, 0.12, 0.03]]) {
    const y = top(x, z);
    loft([[x, y - 0.04, z, wide, deep, SHELL], [x, y + high * 0.5, z, wide * 0.5, deep * 0.5, SHELL], [x, y + high, z, wide * 0.04, deep * 0.04, SHELL]],
      'y', (_round, ring) => shade.copy(shell).multiplyScalar([0.9, 0.98, 1.16][ring] * fleck()).lerp(belly, ring === 2 ? 0.2 : 0), 6);
  }
  // Teeth along the front edge, between the eyes and out to the side points.
  for (const x of [-0.385, -0.31, -0.225, -0.14, -0.03, 0.03, 0.14, 0.225, 0.31, 0.385]) {
    const [front] = span(x);
    loft([[x, RIDE, front - 0.025, 0.028, 0.017, SHELL], [x * 1.05, RIDE + 0.004, front + (Math.abs(x) < 0.1 ? 0.03 : 0.05), 0.003, 0.003, SHELL]], 'z', (_round, ring) => shade.copy(ring ? belly : edge), 4);
  }
  // The face under the front edge, with the plates of the mouth, and the flap of the tail tucked under at the back.
  loft([[0, RIDE - 0.05, 0.1, 0.11, 0.055, SHELL], [0, RIDE - 0.06, 0.2, 0.095, 0.055, SHELL], [0, RIDE - 0.068, 0.245, 0.06, 0.04, SHELL]], 'z', (round, ring) => shade.copy(belly).multiplyScalar(ring === 2 && round > -0.3 ? 0.62 : 0.94), 8);
  loft([[0, RIDE - 0.05, -0.18, 0.13, 0.05, SHELL], [0, RIDE - 0.056, -0.27, 0.105, 0.048, SHELL], [0, RIDE - 0.05, -0.3, 0.05, 0.03, SHELL]], 'z', (_round, ring) => shade.copy(belly).lerp(shell, ring ? 0.25 : 0).multiplyScalar(fleck()), 8);

  // Eyes on short stalks, which turn each by itself.
  const eyes = [1, -1].map((side) => {
    const bone = joints.length;
    const x = side * 0.078;
    const y = top(x, 0.2);
    joints.push([x, y, 0.2, SHELL]);
    loft([[x, y - 0.015, 0.2, 0.017, 0.017, bone], [x, y + 0.04, 0.2, 0.012, 0.012, bone], [x, y + 0.075, 0.2, 0.019, 0.019, bone]], 'y', (_round, ring) => shade.copy(ring === 2 ? ink : edge), 5);
    return { bone, side };
  });

  // The pincers: an arm out from the corner of the shell, the hand with its fixed finger, and the finger that shuts on it.
  const heavy = nth % 2 ? 1 : -1;
  const claws = [1, -1].map((side) => {
    const big = side === heavy;
    const k = big ? 1.24 : 0.84;
    const [x, y, z] = [side * 0.25, RIDE - 0.065, 0.185];
    const arm = joints.length;
    joints.push([x, y, z, SHELL], [x, y, z + 0.22 * k, arm], [x, y + 0.04 * k, z + 0.46 * k, arm + 1]);
    /** A ring of the pincer, measured from the shoulder in the pincer's own size. */
    const ring = (up: number, out: number, wide: number, tall: number, bone: number): Ring => [x, y + up * k, z + out * k, wide * k, tall * k, bone];
    loft([ring(0, -0.03, 0.03, 0.03, arm), ring(0, 0.05, 0.04, 0.046, arm), ring(0, 0.16, 0.042, 0.05, arm), ring(0, 0.225, 0.034, 0.04, arm)], 'z', grip, 6);
    loft([
      ring(0, 0.21, 0.036, 0.042, arm + 1), ring(0, 0.26, 0.047, 0.054, arm + 1), ring(0, 0.295, 0.04, 0.05, arm + 1), ring(0.004, 0.35, 0.056, 0.082, arm + 1), ring(0.002, 0.42, 0.06, 0.09, arm + 1),
      ring(-0.012, 0.475, 0.05, 0.07, arm + 1), ring(-0.04, 0.53, 0.034, 0.04, arm + 1), ring(-0.046, 0.6, 0.023, 0.026, arm + 1), ring(-0.03, 0.66, 0.004, 0.004, arm + 1),
    ], 'z', (round, at) => (at === 8 ? shade.copy(ink) : at > 5 ? shade.copy(belly).lerp(pincer, round < -0.3 ? 0.5 : 0.12).lerp(ink, at === 7 ? 0.45 : 0) : grip(round, at)), 8);
    loft([ring(0.04, 0.45, 0.034, 0.036, arm + 2), ring(0.054, 0.52, 0.03, 0.032, arm + 2), ring(0.044, 0.595, 0.02, 0.022, arm + 2), ring(0.01, 0.66, 0.004, 0.004, arm + 2)],
      'z', (round, at) => (at === 3 ? shade.copy(ink) : at ? shade.copy(belly).lerp(pincer, round > 0.3 ? 0.5 : 0.12).lerp(ink, at === 2 ? 0.45 : 0) : grip(round, at)), 6);
    // Blunt teeth on the edges that meet.
    for (const out of [0.545, 0.575, 0.605]) {
      const lip = (0.53 - out) * 0.29;
      loft([ring(lip - 0.016, out, 0.009, 0.011, arm + 1), ring(lip + 0.013, out, 0.001, 0.001, arm + 1)], 'y', () => shade.copy(belly), 3);
    }
    return { arm, side, big };
  });

  // The walking legs: a thigh that rises to the knee and a shank that comes down on a point, each with its own bone.
  // A piece stands along its bone's y; its z is the upper side.
  const legs = [-1, 1].flatMap((side) => LEGS.map(([hipX, hipZ, footX, footZ, long], at) => {
    const upper = joints.length;
    joints.push([0, 0, 0, -1], [0, 0, 0, -1]);
    const piece = (rings: [along: number, bow: number, wide: number, deep: number][], bone: number, paint: Paint): void =>
      loft(rings.map(([along, bow, wide, deep]): Ring => [0, along * long, bow * long, wide * long, deep * long, bone]), 'y', paint, 6);
    piece([[-0.02, 0, 0.03, 0.034], [0.05, 0.004, 0.044, 0.058], [0.18, 0.006, 0.042, 0.055], [0.265, 0, 0.032, 0.04], [THIGH, 0, 0.04, 0.046]], upper,
      (round, ring) => plate(round, ring).lerp(edge, ring === 4 ? 0.5 : 0));
    piece([[0, 0, 0.04, 0.046], [0.04, 0, 0.034, 0.042], [0.15, 0.006, 0.033, 0.042], [0.255, 0.004, 0.024, 0.029], [0.275, 0.004, 0.029, 0.034], [0.37, 0.007, 0.016, 0.02], [SHANK, 0, 0.002, 0.002]], upper + 1,
      (round, ring) => (ring > 4 ? shade.copy(ink) : plate(round, ring).lerp(edge, ring === 0 || ring === 4 ? 0.5 : 0)));
    // Two sets of four: a leg steps with the second leg along on the other side. Within a set the hind ones come down a little later.
    const set = (at % 2 === 0) === (side > 0) ? 0 : 0.5;
    const beat: Beat = { walk: set + at * 0.06, trot: set + at * 0.03 };
    return { side, at, set, beat, upper, thigh: THIGH * long, shank: SHANK * long, hip: new THREE.Vector3(side * hipX, -0.065, hipZ), rest: new THREE.Vector3(side * footX, 0.012, footZ) };
  }));

  const { body, bones } = build();
  // Black beads of eyes on the stalks, each with a point of light. They are not part of the skin, because the skin cannot shine.
  const gloss = new THREE.MeshStandardMaterial({ color: '#0c0a0a', roughness: 0.2, emissive: look.eyes, emissiveIntensity: 0.5 });
  for (const { bone, side } of eyes) {
    const bead = new THREE.Mesh(BEAD, gloss);
    bead.position.set(0, 0.086, 0.004);
    const spark = new THREE.Mesh(SPARK, GLINT);
    spark.position.set(side * 0.008, 0.099, 0.024);
    bones[bone].add(bead, spark);
  }
  for (const { arm } of claws) for (let k = 0; k < 2; k++) bones[arm + k].rotation.order = 'YXZ';
  const scale = (look.size ?? 1) * [1, 1.07, 0.94][nth % 3];
  const group = new THREE.Group();
  group.add(body);
  group.scale.setScalar(scale);
  // The crab turns within itself: side-on to its way when it strolls, head-on when it hunts or fights.
  const turned = new THREE.Group();
  turned.add(group);
  const wrapper = new THREE.Group();
  wrapper.add(turned);

  // Its feet go by how fast it is going: more steps the faster it runs, and longer ones (src/gait.ts).
  const gait = new Gait(STEP * scale, 5, [0.3, 0.42]);
  const [hip, foot, knee, along, rise, flat, yAxis, zAxis] = Array.from({ length: 8 }, () => new THREE.Vector3());
  const basis = new THREE.Matrix4();
  /** Lays a piece of leg from one point to another, its upper side up. */
  const lay = (bone: THREE.Bone, from: THREE.Vector3, to: THREE.Vector3): void => {
    yAxis.copy(to).sub(from).normalize();
    zAxis.crossVectors(flat, yAxis);
    bone.position.copy(from);
    bone.quaternion.setFromRotationMatrix(basis.makeBasis(flat, yAxis, zAxis));
  };
  // The side it walks towards, which way it stands to its path now (1 or -1: side-on, 0: head-on), and how far it has turned there.
  const lead = nth % 4 < 2 ? 1 : -1;
  let aside = 0;
  let yaw = 0;
  return {
    group: wrapper,
    // It walks by itself: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      const step = gait.at(time, moving ? speed ?? 1.1 : 0);
      const { going, run } = gait;
      const t = time + nth * 1.9;
      // A crab at its ease goes sideways. Hunting, striking and struck, it faces what it is after.
      if (attack > 0 || hurt > 0.05 || (moving && (speed ?? 1.1) > 2.2)) aside = 0;
      else if (moving) aside = lead;
      const turn = ((aside * Math.PI) / 2 - yaw) * Math.min(step * (aside ? 6 : 12), 1);
      yaw += turn;
      turned.rotation.y = yaw;
      // While it turns on the spot, its feet patter.
      const patter = Math.min(Math.abs(turn) / Math.max(step, 0.001) / 2, 1);
      // The way it is going, seen from the turned body.
      const [wayX, wayZ] = [-Math.sin(yaw), Math.cos(yaw)];
      const strike = Math.sin(attack * Math.PI);
      // A blow with the heavy pincer: it is raised and opened, thrown forward, and snaps shut.
      const wind = smoothstep(attack, 0, 0.28) * (1 - smoothstep(attack, 0.8, 1));
      const thrust = smoothstep(attack, 0.25, 0.5) * (1 - smoothstep(attack, 0.72, 1));
      const snap = smoothstep(attack, 0.52, 0.6);
      // The body rides between its knees: it dips and rocks with the steps, breathes, rears to strike and ducks when struck.
      const rock = Math.sin(gait.strides * Math.PI * 2);
      const trunk = bones[SHELL];
      trunk.position.set(rock * 0.012 * going, RIDE + Math.sin(t * 1.4) * 0.006 * (1 - going) - (0.01 + run * 0.012) * going * (0.5 + 0.5 * gait.pulse) + strike * 0.06 - hurt * 0.085, strike * 0.1 - hurt * 0.05);
      trunk.rotation.set(-strike * 0.3 + hurt * 0.06 + Math.sin(t * 0.6) * 0.015 * (1 - going), rock * 0.03 * going, Math.sin(gait.strides * Math.PI * 2 + 1.2) * 0.035 * going + Math.sin(t * 0.43) * 0.02 * (1 - going));
      trunk.updateMatrix();
      const reach = Math.sin(gait.swing) * STEP;
      for (const leg of legs) {
        // The foot: where it rests, carried back under the body while it stands and swung forward while it is lifted.
        const stride = gait.limb(leg.beat, 0);
        foot.copy(leg.rest);
        foot.x += wayX * stride.reach * reach;
        foot.z += wayZ * stride.reach * reach;
        foot.y += stride.lift * 0.11 + patter * Math.max(Math.sin(t * 24 + leg.set * Math.PI * 2 + leg.at), 0) * 0.05;
        // Rearing, the front pair comes off the ground; struck, all legs slide out from under it.
        if (leg.at === 0) {
          foot.y += strike * 0.1;
          foot.z += strike * 0.08;
        }
        foot.x *= 1 + hurt * 0.1;
        foot.z *= 1 + hurt * 0.1;
        // The knee: where a thigh from the body and a shank from the foot meet, bent upwards.
        hip.copy(leg.hip).applyMatrix4(trunk.matrix);
        along.copy(foot).sub(hip);
        const far = Math.min(Math.max(along.length(), leg.shank - leg.thigh + 0.02), leg.thigh + leg.shank - 0.01);
        along.normalize();
        foot.copy(hip).addScaledVector(along, far);
        const part = (leg.thigh * leg.thigh - leg.shank * leg.shank + far * far) / (2 * far);
        rise.copy(UP).addScaledVector(along, -UP.dot(along)).normalize();
        knee.copy(hip).addScaledVector(along, part).addScaledVector(rise, Math.sqrt(Math.max(leg.thigh * leg.thigh - part * part, 0)));
        flat.crossVectors(along, rise);
        lay(bones[leg.upper], hip, knee);
        lay(bones[leg.upper + 1], knee, foot);
      }
      for (const { arm, side, big } of claws) {
        const own = t * 0.9 + side * 1.3;
        // The heavy pincer strikes; the light one is drawn in before the face meanwhile, as both are when it is struck.
        const [blow, lift, bite] = big ? [thrust, wind, snap] : [0, 0, 0];
        const guard = Math.min(hurt + (big ? 0 : strike * 0.7), 1);
        // Hunting, it carries both high and open.
        const threat = run * going * (1 - strike);
        bones[arm].rotation.set(-0.1 - going * 0.06 - threat * 0.3 - lift * 0.5 + blow * 0.6 - guard * 0.15, side * (1.05 + Math.sin(own * 0.5) * 0.05 - blow * 0.82 - guard * 0.18 + threat * 0.12), 0);
        bones[arm + 1].rotation.set(-lift * 0.15 + blow * 0.2 - guard * 0.3, -side * (2.1 + Math.sin(own * 0.5 + 1) * 0.07 - blow * 1.75 + guard * 0.32 - threat * 0.3), side * (0.55 + guard * 0.6) * (1 - blow * 0.6));
        // The fingers open and shut idly; they gape before a blow and snap shut in it.
        const gape = Math.max(Math.sin(own * 1.3), 0) * 0.22 * (1 - guard) * (1 - strike) + threat * 0.4 + lift * 0.85 * (1 - bite);
        bones[arm + 2].rotation.x = 0.14 - gape - (big ? 0 : strike * 0.1);
      }
      // The eyes look about, each by itself; they lean forward to strike and fold down flat when it is struck.
      for (const { bone, side } of eyes) {
        const own = t * 0.8 + side * 2;
        bones[bone].rotation.set(0.3 + Math.sin(own) * 0.16 + strike * 0.35 + hurt * 0.25, 0, -side * (0.28 + Math.sin(own * 0.7) * 0.2 + hurt * 1.05));
      }
    },
  };
}
