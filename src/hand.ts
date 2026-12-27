import * as T from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

/**
 * One hand as a single surface: a flat palm with the heel of the hand, four fingers and a thumb that
 * grow out of it. It is modelled as a distance field and meshed once per pose, like the body.
 *
 * Hand space, in metres: the wrist is at the origin, the fingers point down (-y), the palm faces -x
 * and the thumb sits on the +z side.
 */
export type HandPose = 'rest' | 'cast';

type Point = [number, number, number];

/** Smooth union of two distances; `r` is how far the surfaces melt into each other. */
const blend = (a: number, b: number, r: number): number => Math.min(a, b) - Math.max(0, r - Math.abs(a - b)) ** 2 / (4 * r);

/** Distance to a rounded bone from `a` to `b` whose radius runs from `ra` to `rb`. */
function bone(p: Point, a: Point, b: Point, ra: number, rb: number): number {
  const ab: Point = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ap: Point = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const t = Math.min(Math.max((ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2), 0), 1);
  return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t) - (ra + (rb - ra) * t);
}

interface Chain {
  points: Point[];
  radii: number[];
}

const KNUCKLES = -0.058;
const FINGERS = [
  { z: 0.0228, length: 0.061, radius: 0.0086 },
  { z: 0.0076, length: 0.068, radius: 0.0089 },
  { z: -0.0076, length: 0.063, radius: 0.0085 },
  { z: -0.0222, length: 0.049, radius: 0.0075 },
];

/** The bones of the hand in a pose: relaxed fingers curl towards the palm, a casting hand opens and spreads. */
function chains(pose: HandPose): Chain[] {
  const curl = pose === 'rest' ? [0.16, 0.42, 0.72] : [-0.1, -0.04, 0.05];
  const spread = pose === 'rest' ? 0.035 : 0.2;
  const list: Chain[] = FINGERS.map((finger, i) => {
    const points: Point[] = [[0.001, KNUCKLES, finger.z]];
    const lean = (1.5 - i) * spread;
    [0.45, 0.31, 0.24].forEach((share, k) => {
      const [x, y, z] = points[k];
      const step = finger.length * share;
      points.push([x - Math.sin(curl[k]) * step, y - Math.cos(curl[k]) * Math.cos(lean) * step, z + Math.sin(lean) * step]);
    });
    return { points, radii: [finger.radius, finger.radius * 0.94, finger.radius * 0.86, finger.radius * 0.74] };
  });
  const thumb: Point[] =
    pose === 'rest'
      ? [[-0.002, -0.012, 0.022], [-0.011, -0.034, 0.041], [-0.018, -0.053, 0.049], [-0.023, -0.066, 0.05]]
      : [[-0.002, -0.012, 0.022], [-0.006, -0.03, 0.048], [-0.007, -0.043, 0.064], [-0.006, -0.052, 0.076]];
  list.push({ points: thumb, radii: [0.0112, 0.0096, 0.008, 0.0066] });
  return list;
}

function distance(p: Point, bones: Chain[]): number {
  const [x, y, z] = p;
  // The palm: a flat, rounded slab that is a little thicker at the heel of the hand than at the knuckles.
  const thick = 0.0085 + 0.0045 * Math.min(Math.max((y + 0.05) / 0.05, 0), 1);
  const slab = Math.hypot(Math.max(Math.abs(x) - thick + 0.006, 0), Math.max(Math.abs(y + 0.03) - 0.024, 0), Math.max(Math.abs(z) - 0.0235, 0)) - 0.006;
  // The wrist end is rounder, so it sits well under a cuff or at the end of the forearm.
  const wrist = Math.hypot(x / 0.9, Math.max(0, y - 0.004, -0.004 - y), z / 1.25) - 0.0165;
  let hand = blend(slab, wrist, 0.012);
  bones.forEach((chain, c) => {
    let finger = Infinity;
    for (let k = 0; k < chain.points.length - 1; k++) {
      finger = Math.min(finger, bone(p, chain.points[k], chain.points[k + 1], chain.radii[k], chain.radii[k + 1]));
    }
    // Fingers melt into the palm at the knuckles; the thumb has a broader ball where it joins.
    hand = blend(hand, finger, c === 4 ? 0.012 : 0.0055);
  });
  return hand;
}

const cache = new Map<HandPose, T.BufferGeometry>();

/** The hand's surface in hand space. Built once per pose and shared by every figure. */
export function handGeometry(pose: HandPose): T.BufferGeometry {
  const cached = cache.get(pose);
  if (cached) return cached;
  const n = 76;
  const half = 0.085;
  const centre: Point = [-0.006, -0.062, 0.016];
  const mc = new MarchingCubes(n, new T.MeshBasicMaterial(), false, false, 40000);
  mc.isolation = 0;
  const bones = chains(pose);
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const p: Point = [centre[0] + half * ((2 * i) / n - 1), centre[1] + half * ((2 * j) / n - 1), centre[2] + half * ((2 * k) / n - 1)];
        mc.field[i + n * (j + n * k)] = -distance(p, bones);
      }
    }
  }
  mc.update();
  const source = mc.geometry;
  const from = source.attributes.position;
  const order = source.index!.array;
  const points: number[] = [];
  const indices: number[] = [];
  const used = new Map<number, number>();
  for (let i = 0; i < source.drawRange.count; i++) {
    const v = order[i];
    if (!used.has(v)) {
      used.set(v, used.size);
      points.push(centre[0] + half * from.getX(v), centre[1] + half * from.getY(v), centre[2] + half * from.getZ(v));
    }
    indices.push(used.get(v)!);
  }
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  mc.geometry.dispose();
  cache.set(pose, geometry);
  return geometry;
}

export interface Hand {
  group: T.Group;
  /** Opens the hand for casting, or lets it hang relaxed again. */
  setPose(pose: HandPose): void;
}

/** A hand ready to hang on a wrist joint: both poses are there, one of them visible. */
export function createHand(skin: T.Material): Hand {
  const group = new T.Group();
  const meshes = (['rest', 'cast'] as HandPose[]).map((pose) => {
    const mesh = new T.Mesh(handGeometry(pose), skin);
    mesh.castShadow = true;
    mesh.visible = pose === 'rest';
    group.add(mesh);
    return { pose, mesh };
  });
  return {
    group,
    setPose(pose) {
      for (const entry of meshes) entry.mesh.visible = entry.pose === pose;
    },
  };
}
