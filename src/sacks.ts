import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './textures.ts';
import { seeded } from './townparts.ts';

/**
 * The sacks quests ask for, as they lie about: `plain` is a burlap sack tied at the neck; `grain` is the reapers'
 * sack with two woven stripes, standing open with the corn heaped in it, tied, or toppled with the corn run out;
 * `flour` is the miller's pale sack, sewn shut along the top, with his mark printed on it and flour at its foot.
 * A sack is cloth pulled over what is in it: one skin laid over a row of cross-sections (`skin`), heavy and
 * square-cornered at the foot, drawn into folds where it is gathered. `seed` leans, fills and turns each one a
 * little differently. The side with the mark is the sack's own +z.
 */
export type Sack = 'plain' | 'grain' | 'flour';

const TAU = Math.PI * 2;
/** Corners round a cross-section, and rows between two of them. */
const AROUND = 32;
const ROWS = 2;
/** How many folds run round a gathered neck. */
const FOLDS = 6;
/** The rings below are a sack of three quarters of a metre; a full one stands as high as the corn round it. */
const SIZE = 1.15;
/** Where a sack's own picture has its mark, as a share of the way round: front and back. */
const FACES = [0.25, 0.75];

/**
 * One cross-section: how high it lies, half its width and half its depth, how square its corners are (2 is an
 * ellipse), how deep the folds are there, how dark the cloth is, and how far its two ends are drawn up into ears.
 */
interface Ring { y: number; wide: number; deep: number; square: number; folds: number; shade: number; ear: number }
const ring = (y: number, wide: number, deep: number, square = 2.2, folds = 0, shade = 1, ear = 0): Ring => ({ y, wide, deep, square, folds, shade, ear });

/** Tied at the neck with the mouth gathered above the cord; the last rings turn down into the mouth. */
const TIED: Ring[] = [
  ring(0, 0.235, 0.185, 3.4, 0, 0.7), ring(0.035, 0.285, 0.225, 3.1), ring(0.13, 0.31, 0.245, 2.7), ring(0.25, 0.315, 0.25, 2.4),
  ring(0.37, 0.295, 0.235, 2.2, 0.01), ring(0.47, 0.25, 0.2, 2.1, 0.035), ring(0.545, 0.18, 0.15, 2, 0.075), ring(0.595, 0.1, 0.09, 2, 0.11),
  ring(0.625, 0.062, 0.058, 2, 0.09), ring(0.655, 0.085, 0.075, 2, 0.16), ring(0.705, 0.13, 0.105, 2, 0.22), ring(0.75, 0.155, 0.125, 2, 0.26),
  ring(0.745, 0.12, 0.095, 2, 0.2, 0.5), ring(0.7, 0.06, 0.05, 2, 0.1, 0.3),
];
/** The height of the cord on a tied sack, and half the neck's width and depth there. */
const NECK = { y: 0.625, wide: 0.062, deep: 0.058 };
/** Standing open: the cloth is turned down over itself in a broad cuff round the mouth. */
const OPEN: Ring[] = [
  ring(0, 0.24, 0.19, 3.4, 0, 0.7), ring(0.035, 0.29, 0.23, 3.1), ring(0.13, 0.318, 0.252, 2.7), ring(0.25, 0.32, 0.256, 2.4),
  ring(0.37, 0.3, 0.24, 2.2, 0.02), ring(0.46, 0.274, 0.22, 2.1, 0.035), ring(0.54, 0.256, 0.206, 2, 0.035), ring(0.59, 0.254, 0.204, 2, 0.035),
  ring(0.612, 0.264, 0.214, 2, 0.035), ring(0.6, 0.276, 0.226, 2, 0.035), ring(0.53, 0.277, 0.227, 2, 0.035), ring(0.46, 0.288, 0.236, 2, 0.035),
  ring(0.435, 0.268, 0.214, 2, 0.035, 0.6),
];
/** Where the corn lies in an open sack: the height of its rim, which the cuff hides, and half its width and depth. */
const MOUTH = { y: 0.578, wide: 0.254, deep: 0.204 };
/** Fallen over: half empty towards the mouth, which hangs slack and dark. Laid on its side by `lay`. */
const SLACK: Ring[] = [
  ring(0, 0.22, 0.16, 3.4, 0, 0.75), ring(0.04, 0.28, 0.2, 3.1), ring(0.15, 0.31, 0.225, 2.7), ring(0.28, 0.31, 0.225, 2.4),
  ring(0.42, 0.285, 0.2, 2.2, 0.02), ring(0.54, 0.25, 0.16, 2.1, 0.05), ring(0.64, 0.225, 0.12, 2, 0.08), ring(0.71, 0.215, 0.1, 2, 0.1),
  ring(0.705, 0.19, 0.08, 2, 0.08, 0.4), ring(0.62, 0.16, 0.06, 2, 0.04, 0.22),
];
/** How far along a fallen sack its middle lies, how high its middle rests over the ground, and how far it sags. */
const LAID = { along: 0.36, rest: 0.19, sag: 0.9 };
/** Sewn shut: the top is one flat seam, its two ends standing up as ears. */
const SEWN: Ring[] = [
  ring(0, 0.215, 0.15, 3.6, 0, 0.85), ring(0.035, 0.262, 0.185, 3.3), ring(0.14, 0.29, 0.212, 2.9), ring(0.27, 0.295, 0.22, 2.6),
  ring(0.4, 0.285, 0.205, 2.5, 0.01), ring(0.5, 0.262, 0.165, 2.5, 0.02), ring(0.575, 0.225, 0.105, 2.6, 0.03), ring(0.625, 0.195, 0.05, 3, 0.02, 1, 0.45),
  ring(0.655, 0.185, 0.014, 4, 0, 1, 1),
];

/** A smooth run through a row of numbers; `t` counts them from nought. */
function through(values: number[], t: number): number {
  const i = Math.min(Math.floor(t), values.length - 2);
  const f = t - i;
  const [a, b, c, d] = [values[Math.max(i - 1, 0)], values[i], values[i + 1], values[Math.min(i + 2, values.length - 1)]];
  return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - 3 * c + d - a) * f * f * f);
}

const ease = (t: number): number => {
  const k = Math.min(Math.max(t, 0), 1);
  return k * k * (3 - 2 * k);
};

/** How far a sack's middle has leant off its foot at a height. */
const leant = (lean: readonly [number, number], y: number, tall: number): [number, number] => {
  const k = Math.max(y / tall, 0) ** 1.7;
  return [lean[0] * k, lean[1] * k];
};

/**
 * The cloth: one skin over the rings, closed under the foot and, with `closed`, over the last ring. Its picture
 * runs once round it and once up it; the corners carry how dark it is (dirt at the foot, shade in the folds).
 */
function skin(rings: Ring[], lean: readonly [number, number], closed: boolean, seed: number): THREE.BufferGeometry {
  const roll = seeded(seed * 13 + 5);
  const turns = [roll() * TAU, roll() * TAU, roll() * TAU, roll() * TAU];
  const tall = Math.max(...rings.map((one) => one.y));
  const rows = (rings.length - 1) * ROWS;
  const pick = (key: keyof Ring, t: number): number => through(rings.map((one) => one[key]), t);
  const [position, colour, uv, index]: number[][] = [[], [], [], []];
  // How far up the cloth each row lies, measured along the cloth itself.
  const run = [0];
  for (let r = 1; r <= rows; r++) run.push(run[r - 1] + Math.hypot(pick('y', r / ROWS) - pick('y', (r - 1) / ROWS), pick('wide', r / ROWS) - pick('wide', (r - 1) / ROWS)));
  for (let r = 0; r <= rows; r++) {
    const t = r / ROWS;
    const [y, wide, deep, square, folds, shade, ear] = [pick('y', t), pick('wide', t), pick('deep', t), pick('square', t), Math.max(pick('folds', t), 0), pick('shade', t), Math.max(pick('ear', t), 0)];
    const [offX, offZ] = leant(lean, y, tall);
    // What is in the sack has settled unevenly: the belly stands out more to one side.
    const belly = Math.sin(Math.PI * Math.min(Math.max(y / tall, 0), 1)) ** 0.8;
    // The cross-section as it would be without folds, and how far round it each corner lies: the picture is laid
    // on by that length, or a mark on a broad face would be drawn out sideways.
    const flat = Array.from({ length: AROUND + 1 }, (_, j): [number, number] => {
      const a = (j / AROUND) * TAU;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      return [Math.sign(c) * Math.abs(c) ** (2 / square) * wide, Math.sign(s) * Math.abs(s) ** (2 / square) * deep];
    });
    const round = [0];
    for (let j = 1; j <= AROUND; j++) round.push(round[j - 1] + Math.hypot(flat[j][0] - flat[j - 1][0], flat[j][1] - flat[j - 1][1]));
    for (let j = 0; j <= AROUND; j++) {
      const a = (j / AROUND) * TAU;
      const c = Math.cos(a);
      const fold = Math.cos(FOLDS * a + turns[0]) * 0.65 + Math.cos((FOLDS + 3) * a + turns[1]) * 0.35;
      const swell = 1 + belly * (0.05 * Math.cos(a - turns[2]) + 0.03 * Math.cos(2 * a - turns[3])) + folds * fold;
      const lift = ear * Math.abs(c) ** 4;
      // Gathered or turned-over cloth does not end level: its rim rides up on one side and hangs on the other.
      const ride = Math.min(folds, 0.05) * 0.45 * Math.cos(2 * a + turns[3]);
      position.push(flat[j][0] * swell + offX + Math.sign(c) * lift * 0.07, y + lift * 0.085 + ride, flat[j][1] * swell + offZ);
      const tone = shade * (0.72 + 0.28 * ease(y / 0.2)) * (1 - Math.min(0.5, folds * 2.4 * Math.max(0, -fold)));
      colour.push(tone, tone, tone);
      uv.push(round[j] / round[AROUND], run[r] / run[rows]);
    }
  }
  const at = (r: number, j: number): number => r * (AROUND + 1) + j;
  for (let r = 0; r < rows; r++) for (let j = 0; j < AROUND; j++) index.push(at(r, j), at(r + 1, j), at(r, j + 1), at(r, j + 1), at(r + 1, j), at(r + 1, j + 1));
  // A middle point closes the foot, and the mouth where the cloth has turned in on itself.
  const close = (r: number, tone: number, up: boolean): void => {
    const middle = position.length / 3;
    const sum = [0, 0, 0];
    for (let j = 0; j < AROUND; j++) for (let k = 0; k < 3; k++) sum[k] += position[at(r, j) * 3 + k] / AROUND;
    position.push(...sum);
    colour.push(tone, tone, tone);
    uv.push(0.5, r === 0 ? 0 : 1);
    for (let j = 0; j < AROUND; j++) index.push(middle, ...(up ? [at(r, j + 1), at(r, j)] : [at(r, j), at(r, j + 1)]));
  };
  close(0, 0.55, false);
  if (closed) close(rows, rings[rings.length - 1].shade * 0.85, true);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

/**
 * Works out which way the cloth faces. The picture's two edges meet in one line of corners that exist twice:
 * both get the same answer, or a seam of light would run up the sack.
 */
function face(geometry: THREE.BufferGeometry, rows: number): THREE.BufferGeometry {
  geometry.computeVertexNormals();
  const normal = geometry.getAttribute('normal');
  const [one, other, both] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let r = 0; r <= rows; r++) {
    const [first, last] = [r * (AROUND + 1), r * (AROUND + 1) + AROUND];
    both.copy(one.fromBufferAttribute(normal, first)).add(other.fromBufferAttribute(normal, last)).normalize();
    normal.setXYZ(first, both.x, both.y, both.z);
    normal.setXYZ(last, both.x, both.y, both.z);
  }
  return geometry;
}

/** Lays a standing skin on its broad side, its foot towards -x: what would lie under the ground is pressed flat on it. */
function lay(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) position.setXYZ(i, position.getY(i) - LAID.along, Math.max((position.getZ(i) + LAID.rest) * LAID.sag, 0), position.getX(i));
  return geometry;
}

/**
 * A heap of something poured out: corn, flour. Its rim wanders, by `wander` of what it does on open ground; the
 * picture lies flat on it from above. `dusty` lets it thin out to nothing at the rim (the corners then carry how
 * solid it is as a fourth number).
 */
export function heap(wide: number, deep: number, high: number, seed: number, dusty = false, wander = 1): THREE.BufferGeometry {
  const roll = seeded(seed * 29 + 11);
  const turns = [roll() * TAU, roll() * TAU];
  const [rows, around] = [5, 20];
  const [position, colour, uv, index]: number[][] = [[], [], [], []];
  for (let r = 0; r < rows; r++) {
    const t = r / rows;
    for (let j = 0; j < around; j++) {
      const a = (j / around) * TAU;
      const out = (1 - t) * (1 + wander * (1 - t * 0.6) * (0.13 * Math.cos(2 * a + turns[0]) + 0.09 * Math.cos(3 * a + turns[1])));
      const [x, z] = [Math.cos(a) * wide * out, Math.sin(a) * deep * out];
      position.push(x, high * (1 - (1 - t) ** 1.7), z);
      colour.push(0.78 + 0.22 * t, 0.78 + 0.22 * t, 0.78 + 0.22 * t, ...(dusty ? [ease(t * 2.2)] : []));
      uv.push(x * 6, z * 6);
      const [here, next] = [r * around + j, r * around + ((j + 1) % around)];
      if (r < rows - 1) index.push(here, here + around, next, next, here + around, next + around);
      else index.push(here, rows * around, next);
    }
  }
  position.push(0, high, 0);
  colour.push(1, 1, 1, ...(dusty ? [1] : []));
  uv.push(0, 0);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, dusty ? 4 : 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** The cord round a tied neck: two turns, a knot at the front and its two ends hanging. */
function cord(x: number, y: number, z: number, wide: number, deep: number, seed: number): THREE.BufferGeometry {
  const turn = (up: number, tilt: number): THREE.BufferGeometry =>
    new THREE.TorusGeometry(wide + 0.006, 0.011, 5, 18).rotateX(Math.PI / 2).scale(1, 1, (deep + 0.006) / (wide + 0.006)).rotateZ(tilt).translate(x, y + up, z);
  const front = z + deep + 0.014;
  const end = (side: number, long: number): THREE.BufferGeometry =>
    new THREE.CylinderGeometry(0.008, 0.005, long, 4).translate(0, -long / 2, 0).rotateX(-0.45).rotateZ(side * (0.3 + (seed % 3) * 0.08)).translate(x + side * 0.008, y, front);
  return mergeGeometries([turn(-0.011, 0.05), turn(0.011, -0.07), new THREE.SphereGeometry(0.021, 6, 5).translate(x, y, front), end(-1, 0.13), end(1, 0.1)]);
}

/** Soft patches of a colour, wrapped round the picture's two side edges. */
function blotches(pen: CanvasRenderingContext2D, rand: () => number, [wide, high]: readonly [number, number], count: number, colours: string[], reach: [number, number]): void {
  for (let i = 0; i < count; i++) {
    const [x, y, r] = [rand() * wide, rand() * high, reach[0] + rand() * (reach[1] - reach[0])];
    for (const shift of [-wide, 0, wide]) {
      const wash = pen.createRadialGradient(x + shift, y, 0, x + shift, y, r);
      wash.addColorStop(0, colours[i % colours.length]);
      wash.addColorStop(1, 'rgba(0, 0, 0, 0)');
      pen.fillStyle = wash;
      pen.fillRect(x + shift - r, y - r, r * 2, r * 2);
    }
  }
}

/** Threads across and threads down, each a little uneven, with the dark gaps where they cross. */
function weave(pen: CanvasRenderingContext2D, rand: () => number, [wide, high]: readonly [number, number], pitch: number, strength: number): void {
  for (let y = 0; y < high; y += pitch) {
    pen.fillStyle = `rgba(255, 244, 214, ${(0.1 + rand() * 0.14) * strength})`;
    pen.fillRect(0, y, wide, pitch / 2);
  }
  for (let x = 0; x < wide; x += pitch) {
    pen.fillStyle = `rgba(66, 44, 20, ${(0.1 + rand() * 0.14) * strength})`;
    pen.fillRect(x + pitch / 2, 0, pitch / 2, high);
  }
  pen.fillStyle = `rgba(38, 24, 10, ${0.32 * strength})`;
  for (let y = 0; y < high; y += pitch) for (let x = ((y / pitch) % 2) * pitch; x < wide; x += pitch * 2) pen.fillRect(x + pitch * 0.55, y + pitch * 0.55, pitch * 0.4, pitch * 0.4);
}

/** The seams down both sides, where the picture's edge and its middle lie. */
function seams(pen: CanvasRenderingContext2D, [wide, high]: readonly [number, number], colour: string): void {
  pen.fillStyle = colour;
  for (const x of [0, wide / 2, wide - 2]) pen.fillRect(x, 0, 2, high);
}

const BURLAP: readonly [number, number] = [512, 256];

/** Jute: coarse, uneven, stained. The reapers' sacks have two indigo stripes and a red thread woven in down each face. */
function burlap(striped: boolean): THREE.CanvasTexture {
  return paint(BURLAP, '#c8ad7e', (pen, rand) => {
    blotches(pen, rand, BURLAP, 60, ['rgba(110, 84, 48, 0.2)', 'rgba(226, 204, 160, 0.2)', 'rgba(92, 72, 44, 0.16)'], [22, 70]);
    if (striped) {
      for (const face of FACES) {
        pen.fillStyle = 'rgba(44, 64, 108, 0.74)';
        for (const off of [-22, 12]) pen.fillRect(face * BURLAP[0] + off, 0, 10, BURLAP[1]);
        pen.fillStyle = 'rgba(132, 44, 36, 0.7)';
        pen.fillRect(face * BURLAP[0] - 2, 0, 4, BURLAP[1]);
      }
    }
    weave(pen, rand, BURLAP, 4, 1);
    seams(pen, BURLAP, 'rgba(70, 50, 26, 0.4)');
    // Loose fibres standing off the threads.
    pen.strokeStyle = 'rgba(236, 218, 176, 0.3)';
    pen.lineWidth = 1;
    for (let i = 0; i < 260; i++) {
      const [x, y] = [rand() * BURLAP[0], rand() * BURLAP[1]];
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x + (rand() - 0.5) * 9, y + (rand() - 0.5) * 9);
      pen.stroke();
    }
  });
}

/**
 * Bleached linen with the miller's mark printed on both faces: an ear of wheat in a ring between two red bands,
 * worn thin; a row of stitches under the top seam; flour in the cloth at the foot and at the shoulders.
 */
function linen(): THREE.CanvasTexture {
  const [wide, high] = BURLAP;
  return paint(BURLAP, '#e6dfcd', (pen, rand) => {
    blotches(pen, rand, BURLAP, 44, ['rgba(150, 132, 104, 0.14)', 'rgba(255, 252, 244, 0.22)'], [24, 76]);
    for (const face of FACES) {
      const [x, y] = [face * wide, high * 0.52];
      pen.fillStyle = 'rgba(150, 50, 42, 0.62)';
      for (const off of [-56, 50]) {
        pen.fillRect(x - 58, y + off, 116, 5);
        pen.fillRect(x - 58, y + off + (off < 0 ? 8 : -4), 116, 1.5);
      }
      pen.strokeStyle = pen.fillStyle = 'rgba(40, 66, 116, 0.72)';
      pen.lineWidth = 3.5;
      pen.beginPath();
      pen.arc(x, y, 36, 0, TAU);
      pen.stroke();
      pen.lineWidth = 1.2;
      pen.beginPath();
      pen.arc(x, y, 30.5, 0, TAU);
      pen.stroke();
      // The ear: a stalk, and its kernels in pairs up to the tip.
      pen.lineWidth = 2;
      pen.beginPath();
      pen.moveTo(x, y + 24);
      pen.lineTo(x, y - 10);
      pen.stroke();
      const kernel = (kx: number, ky: number, lean: number): void => {
        pen.beginPath();
        pen.ellipse(kx, ky, 3, 6.5, lean, 0, TAU);
        pen.fill();
      };
      for (let k = 0; k < 4; k++) for (const side of [-1, 1]) kernel(x + side * 5.5, y + 8 - k * 7.5, side * 0.5);
      kernel(x, y - 21, 0);
    }
    // Wear: the print has come off in specks.
    pen.fillStyle = 'rgba(230, 223, 205, 0.5)';
    for (let i = 0; i < 1500; i++) pen.fillRect(rand() * wide, high * (0.2 + rand() * 0.62), 1 + rand() * 2.5, 1 + rand() * 2.5);
    weave(pen, rand, BURLAP, 2, 0.34);
    seams(pen, BURLAP, 'rgba(120, 104, 82, 0.32)');
    pen.fillStyle = 'rgba(96, 78, 58, 0.62)';
    for (let x = 2; x < wide; x += 8) pen.fillRect(x, high * 0.085, 5, 1.6);
    // Flour in the cloth: a pale wash up from the foot, and specks of it all over.
    const wash = pen.createLinearGradient(0, high * 0.6, 0, high);
    wash.addColorStop(0, 'rgba(255, 255, 252, 0)');
    wash.addColorStop(1, 'rgba(255, 255, 252, 0.6)');
    pen.fillStyle = wash;
    pen.fillRect(0, high * 0.6, wide, high * 0.4);
    pen.fillStyle = 'rgba(255, 255, 252, 0.55)';
    for (let i = 0; i < 900; i++) pen.fillRect(rand() * wide, high * (1 - rand() ** 2.2), 1 + rand() * 2, 1 + rand() * 2);
  });
}

/** Kernels of corn, lying every way. */
function kernels(): THREE.CanvasTexture {
  const size = 128;
  return paint(size, '#b48530', (pen, rand) => {
    for (let i = 0; i < 620; i++) {
      const [x, y, turn] = [rand() * size, rand() * size, rand() * Math.PI];
      for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
        pen.fillStyle = ['#e6bd5c', '#d6a640', '#c2902f', '#f0cf7a'][i % 4];
        pen.beginPath();
        pen.ellipse(x + dx, y + dy, 5.2, 2.7, turn, 0, TAU);
        pen.fill();
        pen.strokeStyle = 'rgba(96, 62, 14, 0.5)';
        pen.lineWidth = 0.8;
        pen.beginPath();
        pen.moveTo(x + dx - Math.cos(turn) * 3.6, y + dy - Math.sin(turn) * 3.6);
        pen.lineTo(x + dx + Math.cos(turn) * 3.6, y + dy + Math.sin(turn) * 3.6);
        pen.stroke();
      }
    }
  });
}

/** What sacks are made of. Each is made once, when the first sack that needs it is built, and shared by all. */
const made = new Map<string, THREE.MeshStandardMaterial>();
const look = (name: 'plain' | 'grain' | 'flour' | 'cord' | 'corn' | 'dust'): THREE.MeshStandardMaterial => {
  let material = made.get(name);
  if (!material) {
    material = name === 'cord' ? new THREE.MeshStandardMaterial({ color: '#7e5f36', roughness: 1 })
      : name === 'corn' ? new THREE.MeshStandardMaterial({ map: kernels(), vertexColors: true, roughness: 0.82 })
      : name === 'dust' ? new THREE.MeshStandardMaterial({ color: '#ece7db', vertexColors: true, roughness: 1, transparent: true, opacity: 0.9, depthWrite: false })
      // Cloth is seen from both sides: into an open mouth, and under a cuff that is turned down.
      : new THREE.MeshStandardMaterial({ map: name === 'flour' ? linen() : burlap(name === 'grain'), vertexColors: true, roughness: 1, side: THREE.DoubleSide });
    made.set(name, material);
  }
  return material;
};

/** How the reapers' sacks lie in the field, by their number: most are tied, some stand open, some have fallen over. */
const GRAIN_FORMS = ['open', 'tied', 'tied', 'fallen', 'tied'] as const;

export function sack(kind: Sack, seed = 0): THREE.Group {
  const group = new THREE.Group();
  group.scale.setScalar(SIZE);
  const roll = seeded(seed * 37 + 17);
  const [girth, up] = [0.94 + roll() * 0.12, 0.93 + roll() * 0.14];
  const lean: [number, number] = [(roll() - 0.5) * 0.14, (roll() - 0.5) * 0.14];
  const sized = (rings: Ring[]): Ring[] => rings.map((one) => ({ ...one, y: one.y * up, wide: one.wide * girth, deep: one.deep * girth }));
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material): void => void group.add(new THREE.Mesh(geometry, material));
  const cloth = (rings: Ring[], closed: boolean, towards = lean): THREE.BufferGeometry => skin(sized(rings), towards, closed, seed);
  const rows = (rings: Ring[]): number => (rings.length - 1) * ROWS;
  const form = kind === 'grain' ? GRAIN_FORMS[seed % GRAIN_FORMS.length] : kind === 'flour' ? 'sewn' : 'tied';
  if (form === 'tied') {
    add(face(cloth(TIED, true), rows(TIED)), look(kind));
    const [x, z] = leant(lean, NECK.y * up, 0.75 * up);
    add(cord(x, NECK.y * up, z, NECK.wide * girth, NECK.deep * girth, seed), look('cord'));
  } else if (form === 'open') {
    add(face(cloth(OPEN, false), rows(OPEN)), look(kind));
    const [x, z] = leant(lean, MOUTH.y * up, 0.612 * up);
    add(heap(MOUTH.wide * girth, MOUTH.deep * girth, 0.09, seed, false, 0.25).translate(x, MOUTH.y * up, z), look('corn'));
  } else if (form === 'fallen') {
    // The mouth hangs down to the ground, and the corn has run out of it.
    add(face(lay(cloth(SLACK, true, [lean[0] * 0.5, -0.1])), rows(SLACK)), look(kind));
    const mouth = 0.71 * up - LAID.along;
    add(mergeGeometries([heap(0.21, 0.2, 0.075, seed).translate(mouth + 0.13, 0, 0.02), heap(0.1, 0.15, 0.085, seed + 1).translate(mouth - 0.03, 0.015, 0)]), look('corn'));
  } else {
    // The miller's sack stands a little slumped back, with flour shaken out round its foot.
    const back: [number, number] = [lean[0] * 0.6, -0.03 - roll() * 0.04];
    add(face(cloth(SEWN, true, back), rows(SEWN)), look('flour'));
    const side = roll() * TAU;
    add(mergeGeometries([heap(0.24, 0.19, 0.035, seed, true).translate(Math.cos(side) * 0.24, 0, 0.16 + Math.sin(side) * 0.1), heap(0.13, 0.11, 0.02, seed + 2, true).translate(-Math.cos(side) * 0.3, 0, 0.2)]), look('dust'));
  }
  return group;
}
