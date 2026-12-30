import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HANGING_ICE, cragFoot } from './frostplan.ts';
import { CRAG_STEPS, ledgeHigh } from './frostcrag.ts';

/**
 * The Hanging Ice: the Brightseam Crag's waterfall, frozen as it fell (Antonia, 2026-12-30, of a first one that was
 * a cluster of upright six-sided columns: "this does not look like hanging ice"). Water that freezes while it falls
 * hangs: it comes over each of the crag's three steps as a curtain of fluted ice, thick where the stream ran and
 * drawn out into icicles at either side, bulges where it lands on a ledge, and ends in a mound at the crag's foot.
 * Nothing of it stands upright. `icicle` is a single hanging spike, for eaves and ledges elsewhere.
 */

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};
const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

let shared: THREE.MeshStandardMaterial | null = null;
/** Ice: smooth, wet-bright, with a little light of its own so that it is blue in the dusk too. Its colour comes from each corner. */
export const iceLook = (): THREE.MeshStandardMaterial => (shared ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.04, emissive: '#2b7aa3', emissiveIntensity: 0.34 }));

const [PALE, DEEP, FROST] = [new THREE.Color('#d9f0fa'), new THREE.Color('#5aa6cc'), new THREE.Color('#f7fbff')];

/**
 * One icicle, hanging from the origin: so long, so thick at its root, drawn to a point, never quite straight or
 * round. Pale at the root, clear blue at the tip.
 */
export function icicle(long: number, thick: number, seed: number): THREE.BufferGeometry {
  const [sides, rings] = [6, 5];
  const shape = new THREE.CylinderGeometry(thick, 0.012, long, sides, rings, true).translate(0, -long / 2, 0);
  const spot = shape.attributes.position as THREE.BufferAttribute;
  const tones = new Float32Array(spot.count * 3);
  const tone = new THREE.Color();
  for (let i = 0; i < spot.count; i++) {
    const down = Math.min(Math.max(-spot.getY(i) / long, 0), 1);
    // It tapers like a carrot, swells a little here and there, and leans the way it grew.
    const girth = (thick * (1 - down) ** 0.85 * (1 + 0.14 * Math.sin(down * 9 + seed)) * (0.92 + 0.16 * hash(seed + Math.round(down * rings))) + 0.01) / (thick * (1 - down) + 0.012 * down);
    const lean = down * down * long * 0.05;
    spot.setX(i, spot.getX(i) * girth + Math.sin(seed * 3.1) * lean);
    spot.setZ(i, spot.getZ(i) * girth + Math.cos(seed * 1.7) * lean);
    tone.copy(PALE).lerp(DEEP, smooth(0.15, 1, down) * 0.8);
    tones.set([tone.r, tone.g, tone.b], i * 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  shape.deleteAttribute('uv');
  shape.computeVertexNormals();
  return shape;
}

/** How far a step's edge hangs over the ledge below it (or the ground), at a place along the crag. */
const cragHighShare = (step: number, x: number): number => ledgeHigh(step, x) - (step ? ledgeHigh(step - 1, x) : 0);

/** How far either side of its middle the frozen stream reaches, from the crag's top (nought) to the end of its mound (one). */
const reach = (t: number): number => 3.4 + 2.5 * t ** 0.8 + 0.34 * Math.sin(t * 23) + 0.22 * Math.sin(t * 61 + 1) + 2.6 * smooth(0.86, 1, t);

/**
 * The frozen fall at its place on the crag. `high` is the land's ground, `stood` takes what stands in a walker's
 * way. What comes back is one mesh of ice and a cold light before it.
 */
export function hangingIce(cx: number, high: (x: number, z: number) => number, stood: (x: number, z: number, r: number) => void): THREE.Group {
  const group = new THREE.Group();
  const x0 = HANGING_ICE.x;
  const [b0, b1, b2] = CRAG_STEPS.map((step) => step.back);
  /** The fall's outline down the crag at a place along it: how far behind the foot (first) and how high (second), from the top of the crag to the end of the mound. */
  const outline = (x: number): THREE.Vector2[] => {
    const ground = high(x, cragFoot(x) + 1.5);
    const [l1, l2, l3] = [0, 1, 2].map((step) => ground + ledgeHigh(step, x));
    const swell = 1 + 0.28 * Math.sin(x * 1.3) * Math.sin(x * 0.47 + 1);
    return ([
      // Over each step the ice swells out in a brow, draws in under it and falls as a curtain onto the next ledge.
      [b2 + 4.2, l3 + 0.1], [b2 + 1.2, l3 + 0.34], [b2 - 0.85 * swell, l3 + 0.12], [b2 - 0.92 * swell, l3 - 0.55], [b2 - 0.5, l3 - 1.35], [b2 - 0.7, (l3 + l2) / 2], [b2 - 1, l2 + 1],
      [b2 - 1.45, l2 + 0.52], [b1 + 0.5, l2 + 0.42], [b1 - 0.9 * swell, l2 + 0.14], [b1 - 0.97 * swell, l2 - 0.55], [b1 - 0.55, l2 - 1.35], [b1 - 0.76, (l2 + l1) / 2], [b1 - 1.05, l1 + 1],
      [b1 - 1.7, l1 + 0.5], [b0 + 0.6, l1 + 0.42], [b0 - 0.95 * swell, l1 + 0.14], [b0 - 1.02 * swell, l1 - 0.55], [b0 - 0.6, l1 - 1.35], [b0 - 0.86, (l1 + ground) / 2 + 0.3], [b0 - 1.35, ground + 1.5],
      [b0 - 2.6, ground + 0.75], [b0 - 4.4, ground + 0.3], [b0 - 6, ground - 0.1],
    ] as [number, number][]).map(([back, up]) => new THREE.Vector2(back, up));
  };

  // The stream itself: one sheet laid down the crag, fluted like organ pipes where it falls.
  const [across, down] = [72, 96];
  const [spots, tones]: number[][] = [[], []];
  const middle = reach(0.5);
  for (let c = 0; c <= across; c++) {
    const side = (c / across) * 2 - 1;
    const line = new THREE.SplineCurve(outline(x0 + side * middle)).getSpacedPoints(down);
    const edge = smooth(0.68, 1, Math.abs(side));
    for (let r = 0; r <= down; r++) {
      const t = r / down;
      const x = x0 + side * reach(t);
      const [before, after] = [line[Math.max(r - 1, 0)], line[Math.min(r + 1, down)]];
      const run = new THREE.Vector2().subVectors(after, before).normalize();
      // Out of the ice, away from the rock: to the south where it falls, up where it lies.
      const [outBack, outUp] = [run.y, -run.x];
      const u = side * reach(t);
      // The pipes are no two alike in width, wander a little on their way down, carry smaller runnels, and swell and
      // thin like wax that ran down a candle.
      const pipe = Math.abs(Math.cos(Math.PI * (u / 1.05 + 0.85 * Math.sin(u * 0.37 + 1.3) + 0.3 * Math.sin(u * 0.9 + line[r].y * 0.25) + 0.22 * Math.sin(line[r].y * 0.6)))) ** 0.55;
      const runnel = Math.abs(Math.cos(Math.PI * (u / 0.29 + 0.4 * Math.sin(line[r].y * 0.8 + u)))) ** 0.7;
      const waxen = 1 + 0.3 * Math.sin(line[r].y * 2.1 + u * 1.3) * Math.sin(u * 0.7 + 2);
      const lift = ((0.1 + 0.46 * Math.abs(run.y)) * (pipe - 0.35) * waxen + 0.07 * Math.abs(run.y) * (runnel - 0.5)) * (1 - edge) - 1.25 * edge * edge;
      const [back, up] = [line[r].x + outBack * lift, line[r].y + outUp * lift];
      spots.push(cx + x, up, cragFoot(x) - back);
      // Deep blue in the grooves between the pipes, pale on them; the look of each corner is finished below.
      tones.push(pipe, 0, 0);
    }
  }
  const index: number[] = [];
  for (let c = 0; c < across; c++) for (let r = 0; r < down; r++) {
    const [a, b] = [c * (down + 1) + r, (c + 1) * (down + 1) + r];
    index.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const sheet = new THREE.BufferGeometry();
  sheet.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  sheet.setIndex(index);
  sheet.computeVertexNormals();
  const normal = sheet.attributes.normal as THREE.BufferAttribute;
  const tone = new THREE.Color();
  for (let i = 0; i < normal.count; i++) {
    tone.copy(DEEP).lerp(PALE, smooth(0.1, 0.9, tones[i * 3])).lerp(FROST, smooth(0.45, 0.85, normal.getY(i)) * 0.9);
    tones[i * 3] = tone.r;
    tones[i * 3 + 1] = tone.g;
    tones[i * 3 + 2] = tone.b;
  }
  sheet.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  const parts: THREE.BufferGeometry[] = [sheet.toNonIndexed()];

  // At either side of the stream, where only a little water ran, it froze as it dripped: rows of icicles hanging
  // from each step's edge, the longest next to the stream.
  let n = 0;
  for (const [step, lip] of [[0, 0.7], [1, 0.42], [2, 0.1]] as const) {
    const from = reach(lip) * 0.72;
    for (const side of [-1, 1]) {
      for (let u = from; u < 9.2; u += 0.16 + hash(n) * 0.3 + (hash(n * 2.9) < 0.14 ? 0.7 : 0), n++) {
        const x = x0 + side * u;
        const long = (step === 2 ? 3 : step === 1 ? 3.6 : 4.2) * (1 - (u - from) / (9.6 - from)) ** 1.25 * (0.22 + 0.78 * hash(n * 3.3)) + 0.25;
        const one = icicle(long, 0.09 + long * 0.05, n);
        one.translate(cx + x, high(x, cragFoot(x) + 1.5) + ledgeHigh(step, x) - 0.1, cragFoot(x) - CRAG_STEPS[step].back + 0.22 + hash(n * 7.7) * 0.3);
        parts.push(one.toNonIndexed());
      }
    }
  }

  // Across the stream itself the longest icicles hang, from the brow of ice over each step and before the curtain.
  for (const [step, lip] of [[0, 0.7], [1, 0.42], [2, 0.1]] as const) {
    for (let u = -reach(lip) * 0.8; u < reach(lip) * 0.8; u += 0.3 + hash(n) * 0.5, n++) {
      const x = x0 + u;
      const drop = cragHighShare(step, x);
      const long = Math.min((1.2 + 3.6 * hash(n * 3.3) ** 1.6) * (step === 2 ? 0.8 : 1), drop - 0.9);
      const one = icicle(long, 0.12 + long * 0.055, n);
      one.translate(cx + x, high(x, cragFoot(x) + 1.5) + ledgeHigh(step, x) - 0.42, cragFoot(x) - CRAG_STEPS[step].back + 0.84 + hash(n * 7.7) * 0.14);
      parts.push(one.toNonIndexed());
    }
  }

  // The mound at its foot: what dripped off the lowest curtain and froze in heaps.
  for (let k = 0; k < 13; k++) {
    const [x, wide, tall] = [x0 + (k - 6) * 1.3 + (hash(k * 5.1) - 0.5) * 1.2, 1.3 + hash(k * 2.3) * 1.7, 0.7 + hash(k * 9.1) * 1.1];
    const z = cragFoot(x) - b0 + 1.6 + hash(k * 4.7) * 3.4;
    const heap = new THREE.SphereGeometry(1, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(wide, tall, wide * (0.75 + hash(k) * 0.4)).rotateY(k * 1.7).translate(cx + x, high(x, z) - 0.08, z);
    const at = heap.attributes.position as THREE.BufferAttribute;
    const shades = new Float32Array(at.count * 3);
    heap.computeVertexNormals();
    for (let i = 0; i < at.count; i++) {
      tone.copy(DEEP).lerp(PALE, 0.55 + 0.3 * hash(k + i * 0.01)).lerp(FROST, smooth(0.5, 0.95, (heap.attributes.normal as THREE.BufferAttribute).getY(i)) * 0.85);
      shades.set([tone.r, tone.g, tone.b], i * 3);
    }
    heap.setAttribute('color', new THREE.BufferAttribute(shades, 3));
    heap.deleteAttribute('uv');
    parts.push(heap.toNonIndexed());
  }
  for (let k = -4; k <= 4; k++) stood(x0 + k * 1.7, cragFoot(x0 + k * 1.7) - b0 + 1.6, 1.6);

  const ice = new THREE.Mesh(mergeGeometries(parts), iceLook());
  group.add(ice);
  parts.forEach((part) => part.dispose());
  const glow = new THREE.PointLight('#a9e2ff', 9, 24, 2);
  glow.position.set(cx + x0, high(x0, cragFoot(x0) + 4) + 5, cragFoot(x0) + 4.5);
  group.add(glow);
  return group;
}
