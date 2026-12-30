import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './textures.ts';

/**
 * Rock as it breaks (Antonia, 2026-12-30, of two grey balls under discs of snow beside the mine: "this does not look
 * like rock formations"). A rock is a lump that planes have been struck off, so it has a few broad flat faces that
 * meet in edges, none of them alike, a flattish top and no round side. It is coloured face by face: every flat face
 * in one tone of its own, darker where it looks down, beds of lighter and darker stone running level through all of
 * it, and snow on every face that looks up. A formation is many such rocks of several sizes standing in each other:
 * a `rockery` gathers them and joins them into one mesh of stone and one of snow.
 */

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/** How many metres one repeat of the rock's picture covers. */
const TILE = 5.5;

/** The rock's picture and how its surface rises and falls: mottled, bedded in wavering level lines, jointed upright. */
function rockPicture(relief: boolean): THREE.CanvasTexture {
  const size = 512;
  const made = paint(size, relief ? '#808080' : '#e2e0dc', (pen, rand) => {
    const thrice = (draw: (dx: number, dy: number) => void): void => {
      for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) draw(dx, dy);
    };
    const ink = (dark: boolean, strength: number): string => (dark ? (relief ? `rgba(20, 20, 20, ${strength})` : `rgba(56, 58, 70, ${strength})`) : relief ? `rgba(235, 235, 235, ${strength})` : `rgba(255, 252, 244, ${strength})`);
    for (let i = 0; i < 70; i++) {
      const [x, y, r, tone] = [rand() * size, rand() * size, 16 + rand() * 70, ink(rand() < 0.55, 0.16)];
      thrice((dx, dy) => {
        const blot = pen.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        blot.addColorStop(0, tone);
        blot.addColorStop(1, tone.replace(/[\d.]+\)$/, '0)'));
        pen.fillStyle = blot;
        pen.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      });
    }
    // The beds: level lines that waver, some a hand thick, some a hair.
    pen.lineCap = pen.lineJoin = 'round';
    for (let i = 0; i < 30; i++) {
      const [y, waves, lift, phase] = [rand() * size, 1 + Math.floor(rand() * 3), 2 + rand() * 7, rand() * 6.28];
      pen.strokeStyle = ink(rand() < 0.62, 0.1 + rand() * 0.22);
      pen.lineWidth = rand() < 0.3 ? 4 + rand() * 9 : 0.8 + rand() * 1.6;
      for (const dy of [-size, 0, size]) {
        pen.beginPath();
        for (let x = -8; x <= size + 8; x += 6) pen.lineTo(x, y + dy + Math.sin((x / size) * Math.PI * 2 * waves + phase) * lift);
        pen.stroke();
      }
    }
    // The joints: cracks that run up and down in short straight pieces and now and then fork.
    const crack = (x: number, y: number, long: number, wide: number): void => {
      const path: [number, number][] = [[x, y]];
      for (let gone = 0; gone < long; gone += 7) {
        [x, y] = [x + (rand() - 0.5) * 9, y + 7];
        path.push([x, y]);
        if (wide > 1 && rand() < 0.08) crack(x, y, long * 0.3, 0.8);
      }
      pen.lineWidth = wide;
      thrice((dx, dy) => {
        pen.beginPath();
        path.forEach(([px, py], k) => (k ? pen.lineTo(px + dx, py + dy) : pen.moveTo(px + dx, py + dy)));
        pen.stroke();
      });
    };
    pen.strokeStyle = relief ? 'rgba(0, 0, 0, 0.6)' : 'rgba(44, 46, 58, 0.42)';
    for (let i = 0; i < 16; i++) crack(rand() * size, rand() * size, 40 + rand() * 150, 1 + rand() * 1.4);
    for (let i = 0; i < 5200; i++) {
      pen.fillStyle = ink(rand() < 0.5, 0.2);
      pen.fillRect(rand() * size, rand() * size, 0.8 + rand() * 1.6, 0.8 + rand() * 1.6);
    }
  });
  if (relief) made.colorSpace = THREE.NoColorSpace;
  return made;
}

export interface RockLooks { stone: THREE.MeshStandardMaterial; snow: THREE.MeshStandardMaterial }
let shared: RockLooks | null = null;
/** The two materials every rock shares: stone that takes its colour from each face, and the snow that lies on it. */
export const rockLooks = (): RockLooks =>
  (shared ??= {
    stone: new THREE.MeshStandardMaterial({ map: rockPicture(false), bumpMap: rockPicture(true), bumpScale: 2.4, vertexColors: true, roughness: 0.96, flatShading: true }),
    snow: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }),
  });

/** A plane a rock is cut by, in metres from the rock's own middle: nothing of the rock is left beyond it. */
export type Cut = [nx: number, ny: number, nz: number, d: number];

/**
 * A lump of broken rock about the origin, within one unit of it: a ball that planes were struck off, most of them
 * steep, one across its top. `cuts` is how many, `detail` how finely its edges are drawn (1 for a rock at one's
 * feet, 2 for a great one). For a slab of a cliff see `slabShape`. The same seed gives the same rock.
 */
export function rockShape(seed: number, detail = 2, cuts = 9): THREE.BufferGeometry {
  let state = Math.floor(seed * 7919 + 13) % 2147483647 || 7;
  const rand = (): number => ((state = (state * 16807) % 2147483647) % 100000) / 100000;
  const planes: [THREE.Vector3, number][] = [[new THREE.Vector3((rand() - 0.5) * 0.6, 1, (rand() - 0.5) * 0.6).normalize(), 0.44 + rand() * 0.26]];
  for (let i = 1; i < cuts; i++) {
    // Steep faces all round, each struck off deep enough that nothing of the ball is left between them; every third
    // one leans well back and takes a shoulder off the rock, where snow will lie.
    const [turn, shoulder] = [((i - 1) / (cuts - 1)) * Math.PI * 2 + (rand() - 0.5) * 1.2, i % 3 === 0];
    const lean = shoulder ? 0.5 + rand() * 0.5 : -0.16 + rand() * 0.42;
    planes.push([new THREE.Vector3(Math.cos(lean) * Math.sin(turn), Math.sin(lean), Math.cos(lean) * Math.cos(turn)), shoulder ? 0.56 + rand() * 0.22 : 0.44 + rand() * 0.3]);
  }
  const shape = new THREE.IcosahedronGeometry(1, detail);
  const spot = shape.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < spot.count; i++) {
    v.fromBufferAttribute(spot, i).normalize();
    let r = 1;
    for (const [n, d] of planes) {
      const c = n.dot(v);
      if (c > 1e-4) r = Math.min(r, d / c);
    }
    // No face is quite flat, but nearly: a face has to catch the light as one.
    r *= 1 + 0.012 * Math.sin(v.x * 5.3 + seed) * Math.sin(v.y * 4.1 + seed * 1.7);
    spot.setXYZ(i, v.x * r, v.y * r, v.z * r);
  }
  shape.deleteAttribute('normal');
  shape.deleteAttribute('uv');
  return shape;
}

/** Cuts a placed rock by planes: whatever lies beyond one is drawn back onto it, towards the rock's middle. */
function cutBy(shape: THREE.BufferGeometry, middle: THREE.Vector3, cuts: Cut[]): void {
  const spot = shape.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < spot.count; i++) {
    v.fromBufferAttribute(spot, i).sub(middle);
    for (const [nx, ny, nz, d] of cuts) {
      const c = v.x * nx + v.y * ny + v.z * nz;
      if (c > d) v.multiplyScalar(d / c);
    }
    spot.setXYZ(i, v.x + middle.x, v.y + middle.y, v.z + middle.z);
  }
}

export interface Slab {
  /** Which way it is turned. */
  turn?: number;
  /** How its top lies askew: so much higher for every metre east, and for every metre south. */
  tilt?: [number, number];
  /** Upright planes it is kept within, measured from its middle along the formation's own axes. */
  keep?: Cut[];
  /** It hangs over something: it has an underside. */
  floor?: boolean;
}

/**
 * A slab of a cliff, standing on the origin: an upright block of rock with six to nine sides, none of them alike,
 * that draws in a little as it rises, usually in two lifts with a ledge between them, and ends in a top that lies
 * a little askew. `wide` and `deep` are half its width and depth at the foot, `tall` its height. Unlike a rock
 * that was a ball, it stays a slab however tall it is.
 */
export function slabShape(seed: number, wide: number, deep: number, tall: number, how: Slab = {}): THREE.BufferGeometry {
  let state = Math.floor(seed * 7919 + 13) % 2147483647 || 7;
  const rand = (): number => ((state = (state * 16807) % 2147483647) % 100000) / 100000;
  const [turn, tilt] = [how.turn ?? 0, how.tilt ?? [0, 0]];
  type Spot = [number, number];
  /** What is left of an outline on the near side of an upright plane. */
  const clip = (ring: Spot[], nx: number, nz: number, d: number): Spot[] => {
    const kept: Spot[] = [];
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      const [da, db] = [a[0] * nx + a[1] * nz - d, b[0] * nx + b[1] * nz - d];
      if (da <= 0) kept.push(a);
      if (da < 0 !== db < 0 && da !== db) kept.push([a[0] + ((b[0] - a[0]) * da) / (da - db), a[1] + ((b[1] - a[1]) * da) / (da - db)]);
    });
    return kept;
  };
  let foot: Spot[] = [[-60, -60], [-60, 60], [60, 60], [60, -60]];
  const sides = 6 + Math.floor(rand() * 4);
  const struck: [number, number, number][] = [];
  for (let i = 0; i < sides; i++) {
    const at = (i / sides) * Math.PI * 2 + (rand() - 0.5) * 0.7;
    const far = Math.hypot(wide * Math.sin(at - turn), deep * Math.cos(at - turn)) * (0.72 + rand() * 0.28);
    struck.push([Math.sin(at), Math.cos(at), far]);
    foot = clip(foot, Math.sin(at), Math.cos(at), far);
  }
  for (const [nx, , nz, d] of how.keep ?? []) foot = clip(foot, nx, nz, d);
  const at: number[] = [];
  const face = (a: number[], b: number[], c: number[]): void => void at.push(...a, ...b, ...c);
  /** How much ground an outline covers. */
  const area = (ring: Spot[]): number => Math.abs(ring.reduce((sum, a, i) => sum + a[0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * a[1], 0)) / 2;
  // What is left of a slab that was kept within too little ground is a blade, not a rock: it is left out.
  const whole = area(foot);
  const round = foot.reduce((sum, a, i) => sum + Math.hypot(foot[(i + 1) % foot.length][0] - a[0], foot[(i + 1) % foot.length][1] - a[1]), 0);
  const lifts = whole < Math.min(wide * deep * 0.9, 3) || (2 * whole) / round < 0.9 ? 0 : tall > 4.5 && rand() < 0.8 ? 2 : 1;
  let [ring, low] = [foot, 0];
  for (let lift = 0; lift < lifts; lift++) {
    const last = lift === lifts - 1;
    const high = last ? tall : tall * (0.4 + rand() * 0.28);
    // The upper lift stands back from the lower one on a side or two: a ledge.
    if (lift) for (let n = 0, most = 1 + Math.floor(rand() * 2); n < most; n++) {
      const [nx, nz, far] = struck[Math.floor(rand() * struck.length)];
      const cut = clip(ring, nx, nz, far * (0.45 + rand() * 0.3));
      if (area(cut) > whole * 0.45) ring = cut;
    }
    const draws = 1 - Math.min((high - low) * (0.012 + rand() * 0.014), 0.3);
    const [mx, mz] = [ring.reduce((sum, one) => sum + one[0], 0) / ring.length, ring.reduce((sum, one) => sum + one[1], 0) / ring.length];
    // No side is a plane: half way up every corner stands out or in a little, and at the top each draws in by its own measure.
    const waist = ring.map((one): number[] => {
      const out = (1 + draws) / 2 + (rand() - 0.5) * 0.15;
      return [mx + (one[0] - mx) * out, low + (high - low) * (0.42 + rand() * 0.2), mz + (one[1] - mz) * out];
    });
    const head = ring.map((one): number[] => {
      const out = draws + (rand() - 0.5) * 0.17;
      const [x, z] = [mx + (one[0] - mx) * out, mz + (one[1] - mz) * out];
      return [x, high + (last ? x * tilt[0] + z * tilt[1] : 0) - rand() * 0.5, z];
    });
    // Its top is no table either: it rises a little towards a spot off its middle.
    const [px, pz] = [mx + (rand() - 0.5) * wide * 0.5, mz + (rand() - 0.5) * deep * 0.5];
    const crown = [px, high + (last ? px * tilt[0] + pz * tilt[1] : 0) + rand() * 0.45, pz];
    ring.forEach((a, i) => {
      const k = (i + 1) % ring.length;
      const b = ring[k];
      // Whichever way the outline runs, a side looks away from the slab's middle.
      const out = (b[1] - a[1]) * ((a[0] + b[0]) / 2 - mx) - (b[0] - a[0]) * ((a[1] + b[1]) / 2 - mz) > 0;
      const quad = (a0: number[], b0: number[], a1: number[], b1: number[]): void => {
        if (out) [face(a0, a1, b0), face(b0, a1, b1)];
        else [face(a0, b0, a1), face(b0, b1, a1)];
      };
      quad([a[0], low, a[1]], [b[0], low, b[1]], waist[i], waist[k]);
      quad(waist[i], waist[k], head[i], head[k]);
      if (out) face(crown, head[k], head[i]);
      else face(crown, head[i], head[k]);
      if (how.floor && !lift) out ? face([mx, low, mz], [a[0], low, a[1]], [b[0], low, b[1]]) : face([mx, low, mz], [b[0], low, b[1]], [a[0], low, a[1]]);
    });
    [ring, low] = [head.map((one): Spot => [one[0], one[2]]), high - 0.3];
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  return shape;
}

export interface Dress {
  /** The stone's own colour; every face is a tone of it. */
  tint?: THREE.ColorRepresentation;
  /** How much snow lies: nought for none (under a roof), one for a land under snow. */
  snow?: number;
  /** A face carries snow when it looks up at least this much (the height of its unit normal). */
  from?: number;
  /** Snow lies only above this height. */
  above?: number;
}

/**
 * Colours a rock that has been set in its place, face by face, and takes the faces that carry snow out of it: what
 * comes back is the stone (with its colours and where the rock's picture lies on each face) and the snow.
 */
export function dress(shape: THREE.BufferGeometry, how: Dress = {}): { stone: THREE.BufferGeometry | null; snow: THREE.BufferGeometry | null } {
  const spot = shape.attributes.position as THREE.BufferAttribute;
  const [tint, warm, dusted, white, shadowed] = [new THREE.Color(how.tint ?? '#8b8d97'), new THREE.Color('#8d8273'), new THREE.Color('#cfd8e4'), new THREE.Color('#ffffff'), new THREE.Color('#dce7f5')];
  const [from, lies, above] = [how.from ?? 0.56, how.snow ?? 1, how.above ?? -Infinity];
  const stone: { at: number[]; tone: number[]; uv: number[] } = { at: [], tone: [], uv: [] };
  const snow: { at: number[]; tone: number[] } = { at: [], tone: [] };
  const [a, b, c, n, colour] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Color()];
  for (let i = 0; i < spot.count; i += 3) {
    a.fromBufferAttribute(spot, i);
    b.fromBufferAttribute(spot, i + 1);
    c.fromBufferAttribute(spot, i + 2);
    n.subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (n.lengthSq() < 1e-10) continue;
    n.normalize();
    const high = (a.y + b.y + c.y) / 3;
    // Faces that lie in one plane are one face of the rock: their tone goes by the way they look, so they share it.
    const face = 0.5 + 0.5 * Math.sin(n.x * 4.7 + n.y * 3.1 + n.z * 5.9 + Math.sin(n.x * 2.3 - n.z * 3.7) * 2);
    const points = [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z];
    if (lies > 0 && high >= above && n.y >= from + (face - 0.5) * 0.14 + (1 - lies) * 0.4) {
      colour.copy(shadowed).lerp(white, smooth(from, 0.96, n.y)).multiplyScalar(0.95 + face * 0.05);
      snow.at.push(...points);
      for (let k = 0; k < 3; k++) snow.tone.push(colour.r, colour.g, colour.b);
      continue;
    }
    // Beds of lighter and darker stone run level through the rock; what looks down lies in shadow.
    const bed = 1 + 0.11 * Math.sin(high * 1.9 + Math.sin(a.x * 0.23 + a.z * 0.19) * 1.6) + 0.06 * Math.sin(high * 5.3 + 1.7);
    colour.copy(tint).lerp(warm, 0.16 + 0.16 * Math.sin(face * 9.1)).multiplyScalar((0.72 + 0.36 * face) * bed * (0.66 + 0.34 * smooth(-0.75, 0.25, n.y)));
    // A face too steep to hold snow still has it blown onto it.
    if (lies > 0 && high >= above) colour.lerp(dusted, 0.42 * lies * smooth(from - 0.42, from, n.y));
    stone.at.push(...points);
    for (let k = 0; k < 3; k++) stone.tone.push(colour.r, colour.g, colour.b);
    // The picture is laid on each face from the side the face looks to, its beds level.
    const [ax, ay, az] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    for (const p of [a, b, c]) {
      if (ay > ax && ay > az) stone.uv.push(p.x / TILE, p.z / TILE);
      else if (ax > az) stone.uv.push(p.z / TILE, p.y / TILE);
      else stone.uv.push(p.x / TILE, p.y / TILE);
    }
  }
  const made = (set: { at: number[]; tone: number[]; uv?: number[] }): THREE.BufferGeometry | null => {
    if (!set.at.length) return null;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(set.at, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(set.tone, 3));
    if (set.uv) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(set.uv, 2));
    return geometry;
  };
  return { stone: made(stone), snow: made(snow) };
}

export interface Rock extends Dress {
  detail?: number;
  /** How many planes the rock is broken by. */
  faces?: number;
  /** Planes it is cut by once it lies in its place, measured from its middle along the formation's own axes. */
  cuts?: Cut[];
}

/**
 * Gathers the rocks of one formation. `put` sets one down: its seed, half its size each way, where its middle lies
 * and how it is turned. `slab` stands a slab of a cliff up. `drift` heaps snow. `add` takes any shape made elsewhere (already in its place, each face
 * with corners of its own). `build` joins everything into one mesh of stone and one of snow.
 */
export function rockery(looks: RockLooks = rockLooks()) {
  const [stones, snows]: THREE.BufferGeometry[][] = [[], []];
  const add = (shape: THREE.BufferGeometry, how: Dress = {}): void => {
    const done = dress(shape, how);
    if (done.stone) stones.push(done.stone);
    if (done.snow) snows.push(done.snow);
    shape.dispose();
  };
  return {
    add,
    put(seed: number, size: [number, number, number], at: [number, number, number], turn: [number, number, number] = [0, 0, 0], how: Rock = {}): void {
      const middle = new THREE.Vector3(...at);
      const shape = rockShape(seed, how.detail ?? 2, how.faces ?? 9).applyMatrix4(new THREE.Matrix4().compose(middle, new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size)));
      if (how.cuts) cutBy(shape, middle, how.cuts);
      add(shape, how);
    },
    /** Stands a slab of a cliff up: half its width and depth, its height, where the middle of its foot lies. */
    slab(seed: number, wide: number, deep: number, tall: number, at: [number, number, number], how: Slab & Dress = {}): void {
      add(slabShape(seed, wide, deep, tall, how).translate(...at), how);
    },
    /** A drift of snow: a low rounded heap, all of it white. */
    drift(seed: number, size: [number, number, number], at: [number, number, number], turn = 0): void {
      const shape = rockShape(seed, 1, 7);
      // It lies flat on what it lies on: a heap has no underside, which the sky's light would never reach.
      const spot = shape.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < spot.count; i++) if (spot.getY(i) < 0) spot.setY(i, 0);
      shape.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)), new THREE.Vector3(...size)));
      const done = dress(shape, { from: -0.2 });
      done.stone?.dispose();
      if (done.snow) snows.push(done.snow);
      shape.dispose();
    },
    build(): THREE.Group {
      const group = new THREE.Group();
      for (const [parts, material] of [[stones, looks.stone], [snows, looks.snow]] as const) {
        if (!parts.length) continue;
        const mesh = new THREE.Mesh(mergeGeometries(parts), material);
        mesh.castShadow = material === looks.stone;
        group.add(mesh);
        parts.forEach((part) => part.dispose());
      }
      return group;
    },
  };
}
