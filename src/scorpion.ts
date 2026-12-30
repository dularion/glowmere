import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beast } from './beasts.ts';
import { Gait, type Beat } from './gait.ts';
import { skinOver, type Joint, type Paint, type Ring } from './loft.ts';

export interface ScorpionLook {
  shell: string;
  belly: string;
  /** The bulb of the sting and the sheen on the joints. */
  sting: string;
  eyes: string;
  size?: number;
}

/** How many scorpions there are so far: no two of a nest move in time, and they differ a little in shade. */
let scorpions = 0;

/** How high the middle line of the body rides over the ground when it stands. */
const RIDE = 0.46;
/** A walking leg from the body up to its knee, and from the knee down to its point. */
const THIGH = 0.5;
const SHANK = 0.74;
/** How far a foot travels over the ground in one step at a walk, measured as a leg that swings: see `Gait`. */
const STEP = 1;
/** The four walking legs of a side, front to back: where each leaves the body, where its foot rests, and how long it is against the others. */
const LEGS: [hipX: number, hipZ: number, footX: number, footZ: number, long: number][] = [
  [0.3, 0.5, 0.92, 0.92, 0.92], [0.36, 0.3, 1.17, 0.42, 1], [0.38, 0.1, 1.2, -0.2, 1.05], [0.35, -0.1, 1, -0.84, 1.16],
];
/** The head plate from its front lip to its hind edge: where a ring lies, half its width, half its height, and how far its middle lies over the body's line. */
const HEAD: [z: number, wide: number, high: number, up: number][] = [[0.82, 0.16, 0.04, -0.04], [0.76, 0.25, 0.105, -0.01], [0.62, 0.345, 0.155, 0.01], [0.45, 0.415, 0.18, 0.016], [0.3, 0.44, 0.19, 0.02]];
/** The seven plates of the trunk, front to back: half the width and half the height at each plate's hind edge. */
const PLATES: [wide: number, high: number][] = [[0.455, 0.185], [0.465, 0.195], [0.46, 0.195], [0.44, 0.185], [0.4, 0.17], [0.345, 0.15], [0.28, 0.13]];
const PLATE_FROM = 0.29;
const PLATE_LONG = 0.152;
/** The trunk bends a little between its fourth and fifth plate. */
const WAIST = PLATE_FROM - 4 * PLATE_LONG;
/** The tail's five pieces from the trunk out: how long each is, and how thick. */
const TAIL: [long: number, thick: number][] = [[0.38, 0.125], [0.4, 0.12], [0.42, 0.115], [0.44, 0.108], [0.46, 0.1]];
const TAIL_FROM = -0.78;
const TAIL_HIGH = RIDE + 0.03;
/**
 * How far the tail bends at each of its joints, from the trunk out to the bulb, in degrees: at rest it arches over
 * the back, in a fight it is held a little further over, before a blow it leans back and coils, in the stab it lies
 * stretched out over the head, and struck it curls tight.
 */
const bends = (...angles: number[]): number[] => angles.map((angle) => (angle * Math.PI) / 180);
const BENT = { rest: bends(50, 30, 35, 35, 22, 23), wary: bends(46, 30, 37, 39, 28, 31), drawn: bends(40, 28, 37, 45, 40, 45), stab: bends(116, 23, 18, 14, 10, 0), coiled: bends(55, 38, 42, 37, 23, 55) };
const UP = new THREE.Vector3(0, 1, 0);
const GLINT = new THREE.MeshBasicMaterial({ color: '#fff4e8' });
const { smoothstep, lerp } = THREE.MathUtils;

/**
 * A horn laid along a bent line in the plane of y and z, for what the skin cannot be: the bulb and its sting, which
 * glow. Each ring names its middle, how far the line has turned there from -z towards +y, and its two half widths.
 */
function horn(rings: [y: number, z: number, turn: number, wide: number, tall: number][], seg: number, paint: (ring: number, round: number) => THREE.Color): THREE.BufferGeometry {
  const spots: number[] = [];
  const tints: number[] = [];
  const faces: number[] = [];
  const dot = (x: number, y: number, z: number, colour: THREE.Color): void => {
    spots.push(x, y, z);
    tints.push(colour.r, colour.g, colour.b);
  };
  rings.forEach(([y, z, turn, wide, tall], at) => {
    for (let k = 0; k < seg; k++) {
      const t = (k / seg) * Math.PI * 2;
      const v = Math.sin(t) * tall;
      dot(Math.cos(t) * wide, y + v * Math.cos(turn), z + v * Math.sin(turn), paint(at, Math.sin(t)));
    }
  });
  for (let at = 0; at < rings.length - 1; at++) {
    for (let k = 0; k < seg; k++) {
      const [a, b] = [at * seg + k, at * seg + ((k + 1) % seg)];
      faces.push(a, a + seg, b, b, a + seg, b + seg);
    }
  }
  for (const at of [0, rings.length - 1]) {
    const middle = spots.length / 3;
    dot(0, rings[at][0], rings[at][1], paint(at, 0));
    for (let k = 0; k < seg; k++) faces.push(middle, at * seg + k, at * seg + ((k + 1) % seg));
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

/**
 * A giant scorpion: at size 1 its body is about 1.6 m long and its tail arches as high as a grown person's head.
 *
 * One skin over a skeleton of stiff pieces, as its armour is: a head plate that narrows to the front, with a knot of
 * eyes on top and a row of small ones at each corner, a trunk of seven plates that lie over each other like roof
 * tiles, two pincers on jointed arms held before its face, short mouth claws between them, and eight legs that rise
 * to a knee beside the body and come down on a point. Each foot is set on the ground and stays there while the body
 * passes over it, as the spider's do (src/spider.ts). The tail is five pieces and the bulb with its hooked sting,
 * which glow faintly; it arches up and forward over the back. To strike, the tail leans back and coils, then whips
 * forward over the creature's own head and stabs down before the pincers, which are flung wide open; the body
 * lunges under it. Struck, it ducks, its legs give and the tail curls tight.
 */
export function scorpion(look: ScorpionLook): Beast {
  const nth = scorpions++;
  const shell = new THREE.Color(look.shell).multiplyScalar([1, 0.9, 1.08][nth % 3]);
  const belly = new THREE.Color(look.belly);
  const venom = new THREE.Color(look.sting);
  // The joints between the plates are dark, with a breath of the sting's colour in them; the ridges are worn pale.
  const seam = shell.clone().multiplyScalar(0.42).lerp(venom, 0.035);
  const ridge = shell.clone().lerp(belly, 0.42).multiplyScalar(1.12);
  const grip = shell.clone().lerp(ridge, 0.28);
  const ink = new THREE.Color('#140f0d');
  const shade = new THREE.Color();
  // Armour is mottled: every point is a touch lighter or darker than its neighbours.
  let points = 0;
  const fleck = (): number => 0.88 + Math.abs((Math.sin(++points * 12.9898) * 43758.5453) % 1) * 0.24;
  /** A plate of the body, by what each of its rings is: 0 a joint, 1 plain, 2 a ridge. Shell on top, a paler rim, the belly underneath. */
  const plated = (kinds: number[]): Paint => (round, at) => {
    const speck = fleck();
    const kind = kinds[at];
    if (round < -0.3) return shade.copy(belly).multiplyScalar((kind ? 0.94 : 0.66) * (0.9 + speck * 0.1));
    if (round < 0.3) return shade.copy(shell).lerp(belly, 0.3).multiplyScalar(kind ? speck : 0.6);
    return kind === 0 ? shade.copy(seam) : kind === 2 ? shade.copy(ridge).multiplyScalar(speck) : shade.copy(shell).multiplyScalar(speck * (round > 0.9 ? 1 : 0.86));
  };
  /** Armour of a limb, by what each of its rings is (as above, 3 a dark point): its colour on the upper side, pale underneath. */
  const armour = (colour: THREE.Color, kinds: number[]): Paint => (round, at) => {
    const kind = kinds[at];
    if (kind === 3) return shade.copy(ink);
    if (kind === 0) return shade.copy(seam);
    return shade.copy(kind === 2 ? ridge : colour).multiplyScalar(fleck()).lerp(belly, smoothstep(-round, 0.1, 0.9) * 0.7);
  };

  // Bones: where each joint lies, and the joint it hangs on. The trunk carries the head plate, the arms and the mouth;
  // its hind part carries the tail. The legs hang on nothing: each piece of a leg is laid between two points for every pose.
  const [BODY, REAR] = [0, 1];
  const joints: Joint[] = [[0, RIDE, 0, -1], [0, RIDE, WAIST, BODY]];
  const { loft, build } = skinOver(joints);

  // The head plate.
  loft(HEAD.map(([z, wide, high, up]): Ring => [0, RIDE + up, z, wide, high, BODY]), 'z', plated([0, 1, 1, 1, 2]), 10);
  // The trunk: each plate begins tucked under the hind edge of the one before and rises to an edge of its own.
  const trunkRings: Ring[] = [];
  const trunkKinds: number[] = [];
  let [wasWide, wasHigh] = [HEAD[4][1], HEAD[4][2]];
  const middle = RIDE + 0.02;
  PLATES.forEach(([wide, high], at) => {
    const [front, back] = [PLATE_FROM - at * PLATE_LONG, PLATE_FROM - (at + 1) * PLATE_LONG];
    const carried: [number, number?, number?] = at < 3 ? [BODY] : at === 3 ? [BODY, REAR, 0.5] : [REAR];
    const ring = (z: number, across: number, top: number, bottom: number, bones: [number, number?, number?]): Ring => [0, (top + bottom) / 2, z, across, (top - bottom) / 2, ...bones];
    trunkRings.push(ring(front - 0.004, wasWide - 0.016, middle + wasHigh - 0.026, middle - wasHigh * 0.92, at === 4 ? [REAR, BODY, 0.5] : at < 4 ? [BODY] : [REAR]));
    trunkRings.push(ring(lerp(front, back, 0.42), lerp(wasWide, wide, 0.42), middle + lerp(wasHigh, high, 0.42) - 0.004, middle - lerp(wasHigh, high, 0.42) * 0.92, at === 3 ? [BODY, REAR, 0.2] : carried));
    trunkRings.push(ring(back + 0.006, wide, middle + high + 0.008, middle - high * 0.92, carried));
    trunkKinds.push(0, 1, 2);
    [wasWide, wasHigh] = [wide, high];
  });
  trunkRings.push([0, TAIL_HIGH, TAIL_FROM - 0.03, 0.15, 0.1, REAR]);
  trunkKinds.push(0);
  loft(trunkRings, 'z', plated(trunkKinds), 10);
  /** How high the back of the head plate lies at a spot. */
  const top = (x: number, z: number): number => {
    let at = 0;
    while (at < HEAD.length - 2 && HEAD[at + 1][0] > z) at++;
    const share = Math.min(Math.max((HEAD[at][0] - z) / (HEAD[at][0] - HEAD[at + 1][0]), 0), 1);
    const [wide, high, up] = [1, 2, 3].map((k) => lerp(HEAD[at][k], HEAD[at + 1][k], share));
    return RIDE + up + high * Math.sqrt(Math.max(1 - (x / wide) ** 2, 0)) * 0.95;
  };
  // The knot the two great eyes sit on, in the middle of the head plate.
  loft([[0, top(0, 0.56) - 0.02, 0.56, 0.085, 0.07, BODY], [0, top(0, 0.56) + 0.022, 0.56, 0.062, 0.05, BODY], [0, top(0, 0.56) + 0.04, 0.555, 0.02, 0.016, BODY]], 'y', (_round, ring) => shade.copy(ring === 2 ? ridge : seam), 6);
  // A low keel on each plate of the trunk, on the middle of the back.
  PLATES.forEach(([, high], at) => {
    const z = PLATE_FROM - (at + 0.62) * PLATE_LONG;
    const bone = at < 4 ? BODY : REAR;
    loft([[0, middle + high - 0.022, z, 0.05, 0.058, bone], [0, middle + high + 0.03, z - 0.022, 0.004, 0.004, bone]], 'y', (_round, ring) => shade.copy(ring ? ridge : shell).multiplyScalar(fleck()), 4);
  });

  // The tail: one hose of armour over six joints, narrow and dark at each joint, with two teeth on the back of each piece.
  const tail = joints.length;
  const hose: Ring[] = [];
  const hoseKinds: number[] = [];
  let reached = TAIL_FROM;
  TAIL.forEach(([long, thick], k) => {
    const before = k ? tail + k - 1 : REAR;
    joints.push([0, TAIL_HIGH, reached, before]);
    hose.push([0, TAIL_HIGH, reached, thick * 0.72, thick * 0.68, tail + k, before, 0.5], [0, TAIL_HIGH, reached - long * 0.26, thick, thick * 0.94, tail + k], [0, TAIL_HIGH + 0.006, reached - long * 0.78, thick * 1.06, thick, tail + k]);
    hoseKinds.push(0, 1, 1);
    reached -= long;
  });
  const BULB = joints.length;
  joints.push([0, TAIL_HIGH, reached, BULB - 1]);
  hose.push([0, TAIL_HIGH, reached, 0.07, 0.066, BULB, BULB - 1, 0.5]);
  hoseKinds.push(0);
  loft(hose, 'z', (round, at) => {
    if (!hoseKinds[at]) return shade.copy(seam);
    const speck = fleck();
    return round > 0.5 ? shade.copy(ridge).lerp(shell, 0.35).multiplyScalar(speck) : round < -0.5 ? shade.copy(shell).lerp(belly, 0.45).multiplyScalar(speck) : shade.copy(shell).multiplyScalar(speck * 0.9);
  }, 6);
  reached = TAIL_FROM;
  TAIL.forEach(([long, thick], k) => {
    for (const side of [-1, 1]) {
      const [x, y, z] = [side * thick * 0.56, TAIL_HIGH + thick * 0.8, reached - long * 0.74];
      loft([[x, y, z, 0.034, 0.05, tail + k], [x * 1.1, y + 0.075, z - 0.035, 0.003, 0.003, tail + k]], 'y', (_round, ring) => shade.copy(ring ? ridge : shell), 3);
    }
    reached -= long;
  });

  // The pincers: an arm out from the corner of the head plate, a forearm, the hand with its fixed finger, and the finger that shuts on it.
  const claws = [1, -1].map((side) => {
    const [x, y, z] = [side * 0.21, RIDE - 0.05, 0.7];
    const arm = joints.length;
    joints.push([x, y, z, BODY], [x, y, z + 0.32, arm], [x, y, z + 0.66, arm + 1], [x + side * 0.1, y, z + 1.04, arm + 2]);
    /** A ring of the arm: how far out from the shoulder, how far to the outer side, its half width and half height. */
    const ring = (out: number, aside: number, wide: number, tall: number, bone: number): Ring => [x + side * aside, y, z + out, wide, tall, bone];
    loft([ring(-0.04, 0, 0.06, 0.06, arm), ring(0.06, 0, 0.09, 0.095, arm), ring(0.24, 0, 0.096, 0.1, arm), ring(0.335, 0, 0.07, 0.074, arm)], 'z', armour(shell, [0, 1, 1, 0]), 6);
    loft([ring(0.305, 0, 0.07, 0.074, arm + 1), ring(0.4, 0, 0.1, 0.105, arm + 1), ring(0.57, 0, 0.11, 0.112, arm + 1), ring(0.675, 0, 0.076, 0.08, arm + 1)], 'z', armour(shell, [0, 1, 2, 0]), 6);
    // The hand is the heaviest piece of the whole arm: about 0.9 m from the wrist to the points of its fingers.
    loft([
      ring(0.64, 0, 0.07, 0.072, arm + 2), ring(0.74, 0.01, 0.15, 0.125, arm + 2), ring(0.88, 0.02, 0.2, 0.15, arm + 2), ring(1.02, 0.012, 0.18, 0.135, arm + 2),
      ring(1.12, -0.06, 0.1, 0.09, arm + 2), ring(1.26, -0.085, 0.066, 0.064, arm + 2), ring(1.42, -0.075, 0.04, 0.042, arm + 2), ring(1.56, -0.02, 0.005, 0.005, arm + 2),
    ], 'z', armour(grip, [0, 1, 2, 1, 1, 1, 3, 3]), 8);
    loft([ring(1.03, 0.1, 0.075, 0.075, arm + 3), ring(1.18, 0.125, 0.056, 0.058, arm + 3), ring(1.38, 0.105, 0.036, 0.038, arm + 3), ring(1.56, 0.035, 0.005, 0.005, arm + 3)], 'z', armour(grip, [1, 1, 3, 3]), 6);
    // Blunt pale teeth on the edges that meet.
    for (const out of [1.2, 1.35]) {
      loft([ring(out, -0.036, 0.024, 0.02, arm + 2), ring(out, 0.018, 0.002, 0.002, arm + 2)], 'x', () => shade.copy(belly), 3);
      loft([ring(out - 0.03, 0.08, 0.022, 0.018, arm + 3), ring(out - 0.03, 0.03, 0.002, 0.002, arm + 3)], 'x', () => shade.copy(belly), 3);
    }
    return { arm, side };
  });

  // The mouth claws between the arms, which never rest.
  const jaws = [1, -1].map((side) => {
    const [x, y, z] = [side * 0.065, RIDE - 0.075, 0.76];
    const bone = joints.length;
    joints.push([x, y, z, BODY]);
    loft([[x, y, z - 0.03, 0.045, 0.045, bone], [x, y, z + 0.07, 0.056, 0.058, bone], [x, y - 0.006, z + 0.15, 0.038, 0.04, bone], [x * 0.7, y - 0.03, z + 0.22, 0.005, 0.005, bone]],
      'z', (round, ring) => (ring === 3 ? shade.copy(ink) : shade.copy(belly).lerp(shell, round > 0.3 ? 0.35 : 0.1).multiplyScalar(ring === 2 ? 0.7 : 1)), 5);
    return { bone, side };
  });

  // The walking legs: a thigh that rises to the knee and a shank that comes down on a point, each with its own bone.
  // A piece stands along its bone's y; its z is the upper side.
  const legs = [-1, 1].flatMap((side) => LEGS.map(([hipX, hipZ, footX, footZ, long], at) => {
    const upper = joints.length;
    joints.push([0, 0, 0, -1], [0, 0, 0, -1]);
    const piece = (rings: [along: number, bow: number, wide: number, deep: number][], bone: number, paint: Paint): void =>
      loft(rings.map(([along, bow, wide, deep]): Ring => [0, along * long, bow * long, wide * long, deep * long, bone]), 'y', paint, 5);
    piece([[-0.03, 0, 0.06, 0.066], [0.07, 0.008, 0.088, 0.108], [0.3, 0.016, 0.076, 0.096], [0.44, 0, 0.054, 0.064], [THIGH, 0, 0.068, 0.076]], upper, armour(shell, [0, 1, 1, 1, 0]));
    piece([[0, 0, 0.068, 0.076], [0.07, 0, 0.058, 0.07], [0.3, 0.012, 0.055, 0.068], [0.43, 0.004, 0.036, 0.042], [0.47, 0.004, 0.046, 0.054], [0.63, 0.008, 0.028, 0.032], [SHANK, 0, 0.004, 0.004]], upper + 1, armour(shell, [0, 1, 1, 0, 2, 1, 3]));
    // Two sets of four: a leg steps with the second leg along on the other side. Within a set the hind ones come down a little later.
    const set = (at % 2 === 0) === (side > 0) ? 0 : 0.5;
    const beat: Beat = { walk: set + at * 0.05, trot: set + at * 0.03 };
    // When in its own slow round a standing leg is lifted and set down anew.
    const own = (((side > 0 ? at : at + 4) * 0.618) % 1) + nth * 0.29;
    return { side, at, beat, own, upper, thigh: THIGH * long, shank: SHANK * long, hip: new THREE.Vector3(side * hipX, -0.09, hipZ), rest: new THREE.Vector3(side * footX, 0.01, footZ) };
  }));

  const { body, bones } = build();
  // The eyes are not part of the skin, because the skin cannot shine: two great ones on their knot, three small ones at each corner of the head plate.
  const gloss = new THREE.MeshStandardMaterial({ color: new THREE.Color(look.eyes).multiplyScalar(0.6), roughness: 0.2, emissive: look.eyes, emissiveIntensity: 0.8 });
  const beads: THREE.BufferGeometry[] = [];
  const sparks: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const high = top(0, 0.56) + 0.012 - RIDE;
    beads.push(new THREE.SphereGeometry(0.036, 7, 5).toNonIndexed().translate(side * 0.062, high, 0.572));
    sparks.push(new THREE.OctahedronGeometry(0.009, 0).translate(side * 0.074, high + 0.016, 0.6));
    for (const [x, z] of [[0.19, 0.735], [0.22, 0.695], [0.245, 0.65]]) beads.push(new THREE.IcosahedronGeometry(0.021, 0).translate(side * x, top(x, z) - RIDE, z));
  }
  bones[BODY].add(new THREE.Mesh(mergeGeometries(beads), gloss), new THREE.Mesh(mergeGeometries(sparks), GLINT));
  // The bulb and its hooked sting hang on the tail's last joint and glow faintly in the sting's colour.
  const glowing = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, flatShading: true, side: THREE.DoubleSide, emissive: look.sting, emissiveIntensity: 0.07 });
  const vial = shell.clone().lerp(venom, 0.3);
  const sting = new THREE.Mesh(horn([
    [0, 0.03, 0, 0.066, 0.064], [0, -0.05, 0, 0.13, 0.125], [0, -0.15, 0, 0.175, 0.165], [0.005, -0.26, 0.05, 0.16, 0.15], [0.02, -0.35, 0.2, 0.1, 0.095],
    [0.05, -0.42, 0.45, 0.058, 0.056], [0.115, -0.5, 0.85, 0.04, 0.04], [0.215, -0.55, 1.25, 0.024, 0.024], [0.33, -0.565, 1.6, 0.003, 0.003],
  ], 6, (ring, round) => (ring === 0 ? shade.copy(seam) : ring > 7 ? shade.copy(ink) : ring > 4 ? shade.copy(venom).multiplyScalar([0.6, 0.26, 0.06][ring - 5]) : shade.copy(vial).multiplyScalar(round > 0.5 ? 1.2 : round < -0.5 ? 0.75 : 1))), glowing);
  bones[BULB].add(sting);
  for (const { arm } of claws) for (let k = 0; k < 3; k++) bones[arm + k].rotation.order = 'YXZ';

  const scale = (look.size ?? 1) * [1, 1.04, 0.96][nth % 3];
  const group = new THREE.Group();
  group.add(body);
  group.scale.setScalar(scale);
  const wrapper = new THREE.Group();
  wrapper.add(group);

  // Its feet go by how fast it is going: more steps the faster it runs, and longer ones (src/gait.ts).
  const gait = new Gait(STEP * scale, 4, [0.3, 0.4]);
  // Two that set off together do not step in time.
  gait.strides = nth * 0.37;
  const [hip, foot, knee, along, rise, flat, yAxis, zAxis] = Array.from({ length: 8 }, () => new THREE.Vector3());
  const basis = new THREE.Matrix4();
  /** Lays a piece of leg from one point to another, its upper side up. */
  const lay = (bone: THREE.Bone, from: THREE.Vector3, to: THREE.Vector3): void => {
    yAxis.copy(to).sub(from).normalize();
    zAxis.crossVectors(flat, yAxis);
    bone.position.copy(from);
    bone.quaternion.setFromRotationMatrix(basis.makeBasis(flat, yAxis, zAxis));
  };
  /** A number between -1 and 1 that belongs to a leg's nth shifting of its foot. */
  const chance = (n: number, salt: number): number => (Math.sin(n * 127.1 + salt * 311.7) * 43758.5453) % 1;
  // A blow is taken in at once but not in no time: the flinch rises quickly and then wears off as the blow does.
  let flinch = 0;
  // In a fight it stays wary for a while after each blow given or taken: pincers apart and open, the tail further over.
  let wary = 0;
  return {
    group: wrapper,
    // It walks by itself: whoever moves it need not bob it up and down as well.
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      const step = gait.at(time, moving ? speed ?? 1.1 : 0);
      const { going, run } = gait;
      const t = time + nth * 1.9;
      flinch = hurt < flinch ? hurt : flinch + (hurt - flinch) * Math.min(step * 22, 1);
      wary += attack > 0 || hurt > 0.05 ? (1 - wary) * Math.min(step * 8, 1) : -wary * Math.min(step * 0.5, 1);
      // The blow: the tail leans back and coils, whips over the head and stabs down, and swings back up; the pincers are flung wide meanwhile.
      const wind = smoothstep(attack, 0, 0.24) * (1 - smoothstep(attack, 0.26, 0.44));
      const thrust = smoothstep(attack, 0.3, 0.48) * (1 - smoothstep(attack, 0.64, 0.98));
      const spread = smoothstep(attack, 0.2, 0.46) * (1 - smoothstep(attack, 0.68, 1));
      const calm = (1 - wind) * (1 - thrust);
      // Hunting or in a fight, it carries its pincers high, apart and open and its tail ready.
      const threat = Math.max(run * going, wary) * calm;
      const still = 1 - going;
      // The body rides between its knees: it dips and rocks with the steps, breathes, crouches back before the blow, lunges under it and ducks when struck.
      const beat = gait.strides * Math.PI * 2;
      const rock = Math.sin(beat);
      const breath = Math.sin(t * 1.5);
      const trunk = bones[BODY];
      trunk.position.set(rock * 0.018 * going, RIDE + breath * 0.008 * still - (0.012 + run * 0.018) * going * (0.5 + 0.5 * gait.pulse) - wind * 0.05 + thrust * 0.05 - flinch * 0.15, -wind * 0.1 + thrust * 0.38 - flinch * 0.09);
      trunk.rotation.set(-wind * 0.07 + thrust * 0.2 + flinch * 0.06 + Math.sin(t * 0.55) * 0.012 * still, rock * 0.035 * going, Math.sin(beat + 1.2) * 0.03 * going);
      trunk.updateMatrix();
      bones[REAR].rotation.set(breath * 0.012 - wind * 0.05 + thrust * 0.13 - flinch * 0.07, -rock * 0.05 * going + Math.sin(t * 0.62) * 0.015 * calm * still, 0);
      // The tail: every joint bends by what the moment asks, sways and curls a little by itself, and nods with the steps.
      for (let k = 0; k < 6; k++) {
        const idle = (Math.sin(t * 0.5 + k * 0.9) * 0.03 + Math.sin(t * 1.5 - k * 0.6) * 0.01) * calm * (1 - flinch);
        const nod = Math.sin(beat * 2 - k * 0.7) * 0.02 * going * calm;
        const curl = BENT.rest[k] + (BENT.wary[k] - BENT.rest[k]) * threat * (1 - flinch) + (BENT.drawn[k] - BENT.rest[k]) * wind + (BENT.stab[k] - BENT.rest[k]) * thrust + (BENT.coiled[k] - BENT.rest[k]) * flinch * calm;
        const sway = (Math.sin(t * 0.62 - k * 0.55) * 0.05 * (1 - going * 0.6) + Math.sin(beat - 0.5 - k * 0.5) * 0.035 * going) * calm * (1 - flinch * 0.7);
        bones[tail + k].rotation.set(curl + idle + nod, sway, 0);
      }
      glowing.emissiveIntensity = 0.07 + Math.sin(t * 2.1) * 0.02 + threat * 0.08 + wind * 0.3 + thrust * 0.7;
      for (const { arm, side } of claws) {
        const own = t * 0.8 + side * 1.3;
        // Before the blow and when struck the pincers are drawn in before the face, one over the other; in the blow they are flung wide.
        const guard = Math.min(flinch + wind * 0.5, 1) * (1 - spread);
        const apart = threat * (1 - guard) * (1 - spread);
        bones[arm].rotation.set(-0.1 - apart * 0.2 - spread * 0.3 - guard * side * 0.1 + Math.sin(own * 0.5) * 0.02, side * (1 + Math.sin(own * 0.45) * 0.05 + apart * 0.25 + spread * 0.45 - guard * 0.12), 0);
        bones[arm + 1].rotation.set(-spread * 0.1 - apart * 0.06, -side * (1.1 + Math.sin(own * 0.45 + 1) * 0.06 - apart * 0.15 - spread * 0.5 + guard * 0.16), 0);
        bones[arm + 2].rotation.set(0, -side * (0.12 - apart * 0.22 - spread * 0.42 + guard * 0.08), side * 0.35);
        // The fingers open and shut idly; they gape in a fight, and widest in the blow.
        const gape = 0.08 + Math.max(Math.sin(own * 1.1), 0) * 0.38 * (1 - guard) * (1 - spread) * (1 - apart) + apart * (0.4 + Math.sin(own * 2.3) * 0.08) + spread * 0.85;
        bones[arm + 3].rotation.y = side * gape;
      }
      for (const { bone, side } of jaws) bones[bone].rotation.set(Math.max(Math.sin(t * 2.6 + side), 0) * 0.14 + spread * 0.3, side * (0.04 + spread * 0.25), 0);
      const reach = Math.sin(gait.swing) * STEP;
      for (const leg of legs) {
        // The foot: where it rests, carried back under the body while it stands and swung forward while it is lifted.
        const stride = gait.limb(leg.beat, 0);
        foot.copy(leg.rest);
        foot.z += stride.reach * reach;
        foot.y += stride.lift * 0.17;
        // Standing, a leg is lifted now and then and set down a hand's breadth from where it stood.
        const round = t * 0.1 + leg.own;
        const nthShift = Math.floor(round);
        const into = (round - nthShift) / 0.05;
        const moved = smoothstep(into, 0, 1);
        foot.x += lerp(chance(nthShift - 1, leg.own), chance(nthShift, leg.own), moved) * 0.06 * still;
        foot.z += lerp(chance(nthShift - 1, leg.own + 7), chance(nthShift, leg.own + 7), moved) * 0.08 * still;
        if (into < 1) foot.y += Math.sin(into * Math.PI) * 0.1 * still * calm * (1 - flinch);
        // With the lunge the feet skip a hand's breadth forward, and back as it draws in again.
        foot.z += thrust * 0.12;
        foot.y += thrust * (1 - thrust) * 0.2;
        // Struck, the legs slide out from under it.
        foot.x *= 1 + flinch * 0.09;
        foot.z *= 1 + flinch * 0.06;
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
    },
  };
}
