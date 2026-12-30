import * as THREE from 'three';
import { softDot } from './textures.ts';

/**
 * Old stones: a ring of seven standing slabs, and columns that fell long ago.
 *
 * A standing stone is a rough slab, not a box: broad faces and narrow sides, drawn in towards a slanted top,
 * leaning a little, sunk deep into the ground, with small stones at its foot. No two are alike: one is the tallest
 * of its ring, one short and broad, one leans hard, and one broke off above the ground and lies beside its stump.
 * The weather is painted into the corners: damp earth at the foot, streaks where the rain runs down, and by the
 * land lichen, moss or snow on whatever faces up. Everything of a ring is one mesh.
 *
 * `ringPlan` is the ring as numbers (where each stone stands, how large it is, what stands in a walker's way), so
 * that a check can read it without a browser.
 */

/**
 * How old stone has weathered where it stands: dry heath and farm country, the hot wet coast, the snow, and
 * the elves' glade, where a ring is tended (pale stone, a little moss, no ochre).
 */
export type Weathering = 'lichen' | 'moss' | 'snow' | 'dusk';

/** A corner of a face: where it is and where in the stone's picture. Three make a face. */
type Corner = [x: number, y: number, z: number, u: number, v: number];
type Piece = Corner[];

/** Metres of stone one repeat of the picture covers. */
const TILE = 2.6;
/** How deep a standing stone goes into the ground, so that no slope shows its underside. */
const SUNK = 0.9;
const RING = 7.2, STONES = 7, FALLEN = 4;

const ROCK: Record<Weathering, string> = { lichen: '#b6b3bf', moss: '#b3b4a8', snow: '#a6abb9', dusk: '#c3c8d0' };
const EARTH = new THREE.Color('#5b5143'), LICHEN = new THREE.Color('#dcd8b0'), OCHRE = new THREE.Color('#c2924a');
const MOSS_DEEP = new THREE.Color('#33581d'), MOSS_PALE = new THREE.Color('#77993a'), SNOW = new THREE.Color('#f2f6f9');
/** The side the weather comes from: moss and rime sit thicker there. */
const WEATHER = [0.5, -0.866];

const clamp = (value: number): number => Math.min(Math.max(value, 0), 1);
const smooth = (from: number, to: number, value: number): number => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** Dice of a thing's own: nothing here asks a land's dice, so no tree moves when a stone changes. */
function diceOf(seed: number): () => number {
  let dice = (Math.abs(seed) * 9301 + 49297) % 2147483647;
  return () => ((dice = (dice * 16807) % 2147483647) % 10000) / 10000;
}

function hash(x: number, y: number, z: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Soft blotches in space, nought to one. */
function noise(x: number, y: number, z: number): number {
  const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [fx, fy, fz] = [x - ix, y - iy, z - iz].map((f) => f * f * (3 - 2 * f));
  const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
  const row = (dy: number, dz: number): number => mix(hash(ix, iy + dy, iz + dz), hash(ix + 1, iy + dy, iz + dz), fx);
  return mix(mix(row(0, 0), row(1, 0), fy), mix(row(0, 1), row(1, 1), fy), fz);
}

/** A slab's outline seen from above: a rectangle with its corners worn round. */
function outline(angle: number, wide: number, deep: number): number {
  const power = 2.6;
  return (Math.abs(Math.cos(angle) / (wide / 2)) ** power + Math.abs(Math.sin(angle) / (deep / 2)) ** power) ** (-1 / power);
}

interface Slab {
  tall: number;
  wide: number;
  deep: number;
  /** How much narrower it is at the top. */
  taper: number;
  /** How far its top has wandered to one side, in widths. */
  skew: number;
  /** How its top slopes from one side to the other. */
  slant: number;
}

/**
 * A rough slab, upright in its own measure: x along its broad face, y up, z through it. `standing` goes into
 * the ground and ends in a worn, slanted top; `stump` goes into the ground and ends where it broke; `shaft` is
 * the length that broke off, jagged at its foot and closed there.
 */
function monolith(rand: () => number, slab: Slab, kind: 'standing' | 'stump' | 'shaft'): { piece: Piece; rings: Corner[][] } {
  const SIDES = 10;
  const { tall, wide, deep } = slab;
  const steps = kind === 'stump' ? [-SUNK, 0.03, tall * 0.55, tall] : kind === 'shaft' ? [0, 0.22, 0.45, 0.66, 0.84, 0.95, 1].map((f) => f * tall) : [-SUNK, 0.03, ...[0.17, 0.37, 0.58, 0.78, 0.93, 1].map((f) => f * tall)];
  const last = steps.length - 1;
  const angles = Array.from({ length: SIDES }, (_, j) => ((j + (rand() - 0.5) * 0.5) / SIDES) * Math.PI * 2);
  const bulge = angles.map(() => 0.9 + rand() * 0.22);
  // Where each side lies along the picture: the way round the slab, in metres.
  const round = [0];
  for (let j = 0; j < SIDES; j++) {
    const [a, b] = [angles[j], angles[(j + 1) % SIDES]];
    round.push(round[j] + Math.hypot(outline(a, wide, deep) * Math.cos(a) - outline(b, wide, deep) * Math.cos(b), outline(a, wide, deep) * Math.sin(a) - outline(b, wide, deep) * Math.sin(b)));
  }
  const [uOff, vOff] = [rand() * 3, rand() * 3];
  const rings: Corner[][] = steps.map((y, k) => {
    const up = clamp(y / tall);
    const drawn = 1 + 0.07 * Math.sin(Math.PI * up * 0.85) - slab.taper * up ** 1.8;
    const middle = slab.skew * wide * 0.45 * up * up;
    return angles.map((angle, j): Corner => {
      // Now and then a piece has come away: a dent, never a spike.
      const dent = k > 1 && rand() < 0.11 ? 0.8 : 0.95 + rand() * 0.1;
      const bevel = kind === 'standing' && k === last ? 0.6 : kind === 'shaft' && k === last ? 0.66 : kind === 'shaft' && k === 0 ? 0.9 : 1;
      const r = outline(angle, wide, deep) * bulge[j] * drawn * dent * bevel * (y < 0 ? 1.08 : 1);
      const x = middle + r * Math.cos(angle);
      let high = y + slab.slant * (x / (wide / 2)) * 0.11 * tall * up ** 3;
      if (kind === 'stump' && k === last) high += (rand() - 0.5) * 0.55 * tall;
      else if (kind === 'shaft' && k === 0) high += (rand() - 0.35) * 0.3;
      else if (k > 1 && k < last - 1) high += (rand() - 0.5) * 0.09 * tall;
      else if (k >= last - 1 && kind !== 'stump') high += (rand() - 0.5) * 0.04 * tall;
      return [x, high, r * Math.sin(angle), uOff + round[j] / TILE, vOff + high / TILE];
    });
  });
  const piece: Piece = [];
  for (let k = 0; k < last; k++) {
    for (let j = 0; j < SIDES; j++) {
      const next = (j + 1) % SIDES;
      const [a, d] = [rings[k][j], rings[k + 1][j]];
      // The far edge of the last side meets the first again: its place along the picture runs on, it does not jump back.
      const along = (corner: Corner): Corner => (next === 0 ? [corner[0], corner[1], corner[2], uOff + round[SIDES] / TILE, corner[4]] : corner);
      const [b, c] = [along(rings[k][next]), along(rings[k + 1][next])];
      if ((j + k) % 2) piece.push(a, d, c, a, c, b);
      else piece.push(a, d, b, d, c, b);
    }
  }
  const closed = (ring: Corner[], lift: number, upward: boolean): void => {
    const mid: Corner = [0, 0, 0, 0, 0];
    for (const corner of ring) for (let n = 0; n < 3; n++) mid[n] += corner[n] / SIDES;
    mid[1] += lift;
    const flat = (corner: Corner): Corner => [corner[0], corner[1], corner[2], uOff + corner[0] / TILE, vOff + corner[2] / TILE];
    for (let j = 0; j < SIDES; j++) {
      const [here, next] = [flat(ring[j]), flat(ring[(j + 1) % SIDES])];
      if (upward) piece.push(flat(mid), next, here);
      else piece.push(flat(mid), here, next);
    }
  };
  closed(rings[last], kind === 'stump' ? -0.12 * tall : 0.05 + rand() * 0.06, true);
  if (kind === 'shaft') closed(rings[0], 0.1, false);
  return { piece, rings };
}

/** Marks cut into a stone, each a few strokes in a cell one wide and one high: (from) x, y, (to) x, y. Our own, no alphabet. */
const MARKS: number[][][] = [
  [[0, 0, 0, 1], [0, 0.55, 0.42, 0.95]],
  [[-0.4, 0, 0, 1], [0, 1, 0.4, 0]],
  [[0, 0, 0, 1], [0, 0.78, -0.4, 0.48], [0, 0.42, -0.4, 0.12]],
  [[0, 0, -0.38, 0.5], [-0.38, 0.5, 0, 1], [0, 1, 0.38, 0.5], [0.38, 0.5, 0, 0]],
  [[-0.35, 0, 0.35, 1], [0.35, 0, 0, 0.5]],
  [[0, 0, 0, 0.72], [-0.36, 1, 0, 0.72], [0.36, 1, 0, 0.72]],
];

/**
 * A band of runes round a standing stone, as corners of faces in the stone's own measure: a narrow strip that
 * runs level round the stone at about two thirds of its height, cut where it meets the stone's own faces, and
 * under it a mark on every side broad enough to take one. It lies a finger's breadth off the stone, on the very
 * faces `monolith` laid (`rings`).
 */
function runeBand(rings: Corner[][], rand: () => number): number[] {
  const level = 4, OFF = 0.022;
  const sides = rings[level].length;
  const tall = rings[rings.length - 1].reduce((sum, corner) => sum + corner[1], 0) / sides;
  // Every side of the stone reaches from below this height to above it, however its corners were pushed about.
  const [low, top] = [tall * 0.656, tall * 0.656 + 0.085];
  const out: number[] = [];
  /** A patch on the stone, its corners counted round as seen from outside, lifted off it. */
  const lift = (corners: number[][]): void => {
    const [p, q, r, u] = corners;
    const [e, f] = [[u[0] - p[0], u[1] - p[1], u[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]]];
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const long = Math.hypot(n[0], n[1], n[2]) || 1;
    for (const corner of [p, u, r, p, r, q]) out.push(corner[0] + (n[0] / long) * OFF, corner[1] + (n[1] / long) * OFF, corner[2] + (n[2] / long) * OFF);
  };
  /** Where the edge from `from` up to `to` passes a height. */
  const cut = (from: Corner, to: Corner, high: number): number[] => {
    const t = clamp((high - from[1]) / (to[1] - from[1] || 1));
    return [0, 1, 2].map((n) => from[n] + (to[n] - from[n]) * t);
  };
  for (let j = 0; j < sides; j++) {
    const next = (j + 1) % sides;
    const [a, b, c, d] = [rings[level][j], rings[level][next], rings[level + 1][next], rings[level + 1][j]];
    // A side is two flat faces, split one way or the other. The strip is laid in two parts, each flat on its face.
    const leftUp = (j + level) % 2 === 1;
    const fold = (high: number): number[] => (leftUp ? cut(a, c, high) : cut(b, d, high));
    lift([cut(a, d, low), fold(low), fold(top), cut(a, d, top)]);
    lift([fold(low), cut(b, c, low), cut(b, c, top), fold(top)]);
    // The mark hangs under the strip, on the stretch of the side below it, where there is room and where it is
    // at a walker's eye level: (e, f, a, b) are that stretch's corners, split the other way.
    const [e, f] = [rings[level - 1][j], rings[level - 1][next]];
    const [wide, high] = [Math.hypot(f[0] - e[0], f[2] - e[2]), (Math.hypot(a[0] - e[0], a[1] - e[1], a[2] - e[2]) + Math.hypot(b[0] - f[0], b[1] - f[1], b[2] - f[2])) / 2];
    if (wide < 0.38 || rand() < 0.25) continue;
    // A spot of that stretch, `s` across and `t` up, on whichever of its two faces it falls.
    const on = (s: number, t: number): number[] => [0, 1, 2].map((n) => {
      if (!leftUp) return s <= t ? e[n] + t * (a[n] - e[n]) + s * (b[n] - a[n]) : e[n] + s * (f[n] - e[n]) + t * (b[n] - f[n]);
      return s + t <= 1 ? e[n] + s * (f[n] - e[n]) + t * (a[n] - e[n]) : b[n] + (1 - s) * (a[n] - b[n]) + (1 - t) * (f[n] - b[n]);
    });
    const mark = MARKS[Math.floor(rand() * MARKS.length) % MARKS.length];
    const [cell, long, thick] = [Math.min(0.26, wide * 0.6), 0.4, 0.042];
    const foot = Math.max(0.9 - long / high, 0.04);
    for (const [x0, y0, x1, y1] of mark) {
      const [dx, dy] = [(x1 - x0) * cell, (y1 - y0) * long];
      const far = Math.hypot(dx, dy) || 1;
      const [nx, ny] = [((-dy / far) * thick) / 2, ((dx / far) * thick) / 2];
      const spot = (x: number, y: number): number[] => on(clamp(0.5 + x / wide), Math.min(foot + y / high, 0.97));
      lift([spot(x0 * cell - nx, y0 * long - ny), spot(x1 * cell - nx, y1 * long - ny), spot(x1 * cell + nx, y1 * long + ny), spot(x0 * cell + nx, y0 * long + ny)]);
    }
  }
  return out;
}

/** A small stone as it lies about: twenty faces, pushed out of true. */
function lump(seed: number, wide: number, high: number, deep: number): Piece {
  const round = new THREE.IcosahedronGeometry(1, 0).getAttribute('position');
  const piece: Piece = [];
  for (let i = 0; i < round.count; i++) {
    const [x, y, z] = [round.getX(i), round.getY(i), round.getZ(i)];
    // A corner is shared by five faces: the same push for each, by where it lies.
    const push = 0.74 + 0.5 * hash(Math.round(x * 9) + seed, Math.round(y * 9), Math.round(z * 9));
    const at: [number, number, number] = [x * push * wide, y * push * high, z * push * deep];
    piece.push([...at, (at[0] + at[1] * 0.6) / TILE + seed * 0.37, (at[2] + at[1] * 0.6) / TILE]);
  }
  return piece;
}

/**
 * One drum of a fallen column, lying along its own x: twenty sides, every other one drawn in, so the old
 * fluting still shows. An end that broke is jagged, one that was cut is flat.
 */
function drum(rand: () => number, r: number, long: number, brokeAt: [boolean, boolean]): Piece {
  const SIDES = 20;
  const piece: Piece = [];
  const vOff = rand() * 3;
  const rings = [0, 0.5, 1].map((f, k) => Array.from({ length: SIDES + 1 }, (_, j): Corner => {
    const angle = ((j % SIDES) / SIDES) * Math.PI * 2;
    const out = r * (j % 2 ? 0.93 : 1) * (1 + (hash(j % SIDES, k, Math.round(long * 31)) - 0.5) * 0.05);
    const jag = k !== 1 && brokeAt[k / 2] ? (hash(Math.floor((j % SIDES) / 2), k + 5, Math.round(long * 17)) - 0.5) * 0.4 * r : 0;
    return [f * long + jag, out * Math.cos(angle), out * Math.sin(angle), (f * long) / TILE, vOff + (j / SIDES) * ((Math.PI * 2 * r) / TILE)];
  }));
  for (let k = 0; k < 2; k++) {
    for (let j = 0; j < SIDES; j++) {
      const [a, b, c, d] = [rings[k][j], rings[k][j + 1], rings[k + 1][j + 1], rings[k + 1][j]];
      piece.push(a, b, c, a, c, d);
    }
  }
  for (const k of [0, 2]) {
    const broke = brokeAt[k / 2];
    const end = k ? long : 0;
    const flat = (corner: Corner): Corner => [corner[0], corner[1], corner[2], corner[1] / TILE + vOff, corner[2] / TILE];
    const mid: Corner = [end + (broke ? (k ? -0.14 : 0.14) * r * (0.5 + rand()) : 0), (rand() - 0.5) * 0.2 * r, (rand() - 0.5) * 0.2 * r, vOff, 0];
    for (let j = 0; j < SIDES; j++) {
      if (k) piece.push(flat(mid), flat(rings[k][j]), flat(rings[k][j + 1]));
      else piece.push(flat(mid), flat(rings[k][j + 1]), flat(rings[k][j]));
    }
  }
  return piece;
}

/** A block: the slab a column stood on, or the one it carried. */
function block(wide: number, high: number, deep: number): Piece {
  const box = new THREE.BoxGeometry(wide, high, deep).toNonIndexed();
  const [at, normal] = [box.getAttribute('position'), box.getAttribute('normal')];
  const piece: Piece = [];
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    // Each face takes the picture flat on, by the two measures that run along it.
    const [u, v] = Math.abs(normal.getX(i)) > 0.5 ? [z, y] : Math.abs(normal.getY(i)) > 0.5 ? [x, z] : [x, y];
    piece.push([x, y, z, u / TILE + 0.4, v / TILE + 0.7]);
  }
  return piece;
}

const tint = new THREE.Color(), moss = new THREE.Color();

/** What time and weather have made of a spot of stone: `h` is its height over the ground, `n` the way its face looks. */
function tone(out: THREE.Color, x: number, y: number, z: number, h: number, nx: number, ny: number, nz: number, weather: Weathering): void {
  const [big, fine] = [noise(x * 0.8 + 3, y * 0.8, z * 0.8), noise(x * 4.1, y * 4.1 + 9, z * 4.1)];
  out.set(ROCK[weather]).multiplyScalar(0.84 + 0.26 * big + 0.14 * (fine - 0.5));
  // Rain has run down it for a very long time.
  if (ny < 0.5) out.multiplyScalar(1 - 0.17 * smooth(0.55, 0.8, noise(x * 3.3 + 20, y * 0.35, z * 3.3)));
  out.lerp(EARTH, 0.62 * (1 - smooth(0.04, 0.6, h)));
  const patch = noise(x * 1.9 + 40, y * 1.9, z * 1.9);
  const up = Math.max(ny, 0);
  const side = Math.max(nx * WEATHER[0] + nz * WEATHER[1], 0);
  if (weather === 'snow') {
    out.lerp(LICHEN, 0.25 * smooth(0.62, 0.8, patch));
    out.lerp(SNOW, clamp(up * 2.4 - 0.4));
    out.lerp(SNOW, 0.45 * side * smooth(0.35, 0.65, patch));
    out.lerp(SNOW, 0.7 * (1 - smooth(0.02, 0.28, h)));
    return;
  }
  out.lerp(LICHEN, (weather === 'lichen' ? 0.75 : 0.35) * smooth(0.53, 0.66, patch));
  if (weather === 'lichen') out.lerp(OCHRE, 0.6 * smooth(0.62, 0.74, noise(x * 2.6 + 70, y * 2.6, z * 2.6)));
  // Moss sits on whatever faces up, climbs from the ground and keeps to the weather side.
  const creep = 1 - smooth(0.12, weather === 'moss' ? 1.2 : 0.5, h);
  const grown = weather === 'moss'
    ? clamp(up * 2.1 - 0.1) * (0.35 + 0.65 * smooth(0.36, 0.52, noise(x * 1.4 + 90, y * 1.4, z * 1.4))) + creep * smooth(0.4, 0.56, 1 - patch) + 0.8 * side * smooth(0.46, 0.62, big)
    : clamp(up * 1.7 - 0.4) * 0.9 + 0.7 * creep * smooth(0.46, 0.6, 1 - patch) + 0.4 * side * smooth(0.52, 0.68, big);
  out.lerp(moss.copy(MOSS_DEEP).lerp(MOSS_PALE, clamp(fine * 1.3 - 0.1)), clamp(grown));
}

/** Gathers faces into one mesh's worth of corners, each toned by where it ended up. */
class Heap {
  private readonly places: number[] = [];
  private readonly tones: number[] = [];
  private readonly spots: number[] = [];
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private readonly c = new THREE.Vector3();
  private readonly n = new THREE.Vector3();

  constructor(private readonly weather: Weathering) {}

  /** Lays a piece where `matrix` puts it. `ground` is the ground's height under it; `skin` paints it as moss or snow all over. */
  add(piece: Piece, matrix: THREE.Matrix4, ground: number, skin?: THREE.Color): void {
    const [a, b, c, n] = [this.a, this.b, this.c, this.n];
    for (let i = 0; i < piece.length; i += 3) {
      const corners = [a, b, c].map((point, k) => point.set(piece[i + k][0], piece[i + k][1], piece[i + k][2]).applyMatrix4(matrix));
      n.set((b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y), (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z), (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)).normalize();
      // The weather is painted into the corners, and a face is large: each is laid as four, flat as before, so
      // that a patch of lichen has an edge and is not smeared over half a stone.
      const six: Corner[] = corners.map((point, k): Corner => [point.x, point.y, point.z, piece[i + k][3], piece[i + k][4]]);
      for (let k = 0; k < 3; k++) six.push(six[k].map((value, m) => (value + six[(k + 1) % 3][m]) / 2) as Corner);
      for (const k of [0, 3, 5, 3, 1, 4, 5, 4, 2, 3, 4, 5]) {
        const [x, y, z, u, v] = six[k];
        this.places.push(x, y, z);
        this.spots.push(u, v);
        if (skin) tint.copy(skin).multiplyScalar(0.82 + 0.3 * noise(x * 2.3, y * 2.3, z * 2.3));
        else tone(tint, x, y, z, y - ground, n.x, n.y, n.z, this.weather);
        this.tones.push(tint.r, tint.g, tint.b);
      }
    }
  }

  mesh(material: THREE.Material): THREE.Mesh {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.places, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.tones, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.spots, 2));
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, material);
  }
}

/** Old stone as a material: the land's own stone picture and its relief, with the weather in the corners. */
function weathered(stone: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 2.2, vertexColors: true, roughness: 1 });
}

let dot: THREE.Texture | null = null;
/** Soft dark patches on the ground under what stands there: nothing in this game casts a shadow by itself. */
function shades(spots: { x: number; z: number; r: number }[], lie: (x: number, z: number) => number): THREE.Mesh {
  const [places, uvs] = [[] as number[], [] as number[]];
  for (const spot of spots) {
    const corner = (i: number, j: number): void => {
      const [x, z] = [spot.x + (i - 1) * spot.r, spot.z + (j - 1) * spot.r];
      places.push(x, lie(x, z) + 0.05, z);
      uvs.push(i / 2, j / 2);
    };
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (const [di, dj] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) corner(i + di, j + dj);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  dot ??= softDot();
  const shade = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: '#0c0f0a', map: dot, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  shade.renderOrder = 1;
  return shade;
}

interface Standing {
  x: number;
  z: number;
  /** Which way its broad face looks. */
  turn: number;
  slab: Slab;
  /** How far it leans, and which way. */
  lean: number;
  toward: number;
  broken: boolean;
}

/**
 * A ring as numbers, in its own measure (its middle at nought): the seven stones, the length that fell from the
 * broken one, and the rings on the ground a walker cannot pass.
 */
export function ringPlan(seed: number): { stones: Standing[]; fell: { x: number; z: number; turn: number; slab: Slab }; walls: { x: number; z: number; r: number }[] } {
  const rand = diceOf(seed);
  const whole = Array.from({ length: STONES }, (_, i) => i).filter((i) => i !== FALLEN);
  const first = Math.floor(rand() * whole.length);
  const [king, runt, leaner] = [whole[first], whole[(first + 2 + Math.floor(rand() * 3)) % whole.length], whole[(first + 5) % whole.length]];
  const stones = Array.from({ length: STONES }, (_, i): Standing => {
    const angle = (i / STONES) * Math.PI * 2 + 0.3 + (rand() - 0.5) * 0.1;
    // Never further out than the ring was drawn: things stand just outside it in some lands.
    const out = RING - 0.1 - rand() * 0.5;
    const broken = i === FALLEN;
    const tall = broken ? 0.62 + rand() * 0.3 : i === king ? 3.7 + rand() * 0.4 : i === runt ? 1.5 + rand() * 0.3 : 2.4 + rand() * 0.9;
    const wide = (i === runt ? 1.4 : i === king ? 1.35 : 1.05) + rand() * 0.45;
    return {
      x: Math.sin(angle) * out,
      z: Math.cos(angle) * out,
      turn: angle + (rand() - 0.5) * 0.7,
      slab: { tall, wide, deep: 0.5 + rand() * 0.26, taper: broken ? 0.05 : 0.2 + rand() * 0.2, skew: (rand() - 0.5) * 0.7, slant: (rand() - 0.5) * 2 },
      lean: i === leaner ? 0.17 : 0.02 + rand() * 0.05,
      toward: rand() * Math.PI * 2,
      broken,
    };
  });
  // What broke off lies where it fell, away from the ring's middle.
  const stump = stones[FALLEN];
  const away = Math.atan2(stump.x, stump.z) + (rand() - 0.5) * 0.6;
  const fell = { x: stump.x + Math.sin(away) * 0.95, z: stump.z + Math.cos(away) * 0.95, turn: away, slab: { ...stump.slab, tall: 2.3 + rand() * 0.7, taper: 0.24, slant: 0.8 } };
  const walls: { x: number; z: number; r: number }[] = [];
  for (const stone of stones) walls.push(...footOf(stone));
  for (let along = 0.4; along < fell.slab.tall; along += 0.7) walls.push({ x: fell.x + Math.sin(fell.turn) * along, z: fell.z + Math.cos(fell.turn) * along, r: 0.62 });
  return { stones, fell, walls };
}

const turned = new THREE.Matrix4(), moved = new THREE.Matrix4(), leant = new THREE.Matrix4();
/**
 * Puts a piece at a spot, turned about the upright. A `lean` is a push sideways that grows with the height
 * (the foot stays where it is), `toward` the way it goes.
 */
function at(x: number, y: number, z: number, turn: number, lean = 0, toward = 0): THREE.Matrix4 {
  leant.identity();
  leant.elements[4] = Math.sin(toward) * lean;
  leant.elements[6] = Math.cos(toward) * lean;
  return moved.makeTranslation(x, y, z).multiply(leant).multiply(turned.makeRotationY(turn));
}

/**
 * An old ring of standing stones. `lie` gives the ground's height at a spot of the ring over the ground at its
 * middle; `stone` is the land's stone, whose picture the old stones wear.
 */
export function stoneRing(seed: number, lie: (x: number, z: number) => number, weather: Weathering, stone: THREE.MeshStandardMaterial): { group: THREE.Group; walls: { x: number; z: number; r: number }[] } {
  const plan = ringPlan(seed);
  const rand = diceOf(seed * 7 + 3);
  const heap = new Heap(weather);
  const shaded: { x: number; z: number; r: number }[] = [];
  const litter = (x: number, z: number, reach: number, some: number): void => strewn(heap, rand, lie, weather, x, z, reach, some);
  for (const one of plan.stones) {
    stand(heap, rand, lie, weather, one, shaded);
    litter(one.x, one.z, one.slab.wide * 0.5 + 0.1, one.broken ? 4 : 2 + Math.floor(rand() * 2));
  }
  // The broken one's length lies on its broad face, a third of it in the ground, never quite level.
  const fell = plan.fell;
  const [mx, mz] = [fell.x + Math.sin(fell.turn) * fell.slab.tall * 0.5, fell.z + Math.cos(fell.turn) * fell.slab.tall * 0.5];
  const lying = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.PI / 2 - 0.06, 0, 0.09));
  heap.add(monolith(rand, fell.slab, 'shaft').piece, at(fell.x, lie(mx, mz) + fell.slab.deep * 0.16, fell.z, fell.turn).multiply(lying), lie(mx, mz));
  shaded.push({ x: mx, z: mz, r: fell.slab.tall * 0.62 });
  litter(mx, mz, 0.9, 3);
  const group = new THREE.Group();
  group.add(heap.mesh(weathered(stone)), shades(shaded, lie));
  return { group, walls: plan.walls };
}

const cushion = new THREE.Color();
/** Small stones round a foot, and where the land has them a cushion of moss or a drift of snow. */
function strewn(heap: Heap, rand: () => number, lie: (x: number, z: number) => number, weather: Weathering, x: number, z: number, reach: number, some: number): void {
  {
    for (let i = 0; i < some; i++) {
      const [way, far, size] = [rand() * Math.PI * 2, reach + rand() * 0.55, 0.14 + rand() * 0.2];
      const [sx, sz] = [x + Math.sin(way) * far, z + Math.cos(way) * far];
      heap.add(lump(Math.floor(rand() * 900), size * 1.3, size * 0.75, size), at(sx, lie(sx, sz) + size * 0.2, sz, rand() * 6), lie(sx, sz));
    }
  }
  if (weather === 'lichen' || weather === 'dusk') return;
  // Where the weather comes from, something gathers at the foot: a cushion of moss, or a drift.
  const [sx, sz] = [x + WEATHER[0] * (reach - 0.1) + (rand() - 0.5) * 0.4, z + WEATHER[1] * (reach - 0.1) + (rand() - 0.5) * 0.4];
  const size = weather === 'snow' ? 0.4 + rand() * 0.2 : 0.3 + rand() * 0.18;
  heap.add(lump(Math.floor(rand() * 900), size * 1.4, size * (weather === 'snow' ? 0.6 : 0.5), size), at(sx, lie(sx, sz) - (weather === 'snow' ? size * 0.2 : -size * 0.05), sz, rand() * 6), lie(sx, sz), weather === 'snow' ? SNOW : cushion.copy(MOSS_DEEP).lerp(MOSS_PALE, rand() * 0.6));
}

/**
 * Stands one stone of a ring on its own ground, with the dark patch under it and, in the wet, a cushion of moss
 * on its top. Hands back the stone's faces and where they were put, for whatever is to lie on them.
 */
function stand(heap: Heap, rand: () => number, lie: (x: number, z: number) => number, weather: Weathering, one: Standing, shaded: { x: number; z: number; r: number }[]): { rings: Corner[][]; put: THREE.Matrix4 } {
  const ground = lie(one.x, one.z);
  const made = monolith(rand, one.slab, one.broken ? 'stump' : 'standing');
  const put = at(one.x, ground, one.z, one.turn, one.lean, one.toward).clone();
  heap.add(made.piece, put, ground);
  shaded.push({ x: one.x, z: one.z, r: one.slab.wide * 0.75 + 0.75 });
  // Moss does not only colour the top of a stone in the wet: it sits on it.
  if (weather === 'moss' && !one.broken && rand() < 0.7) {
    const size = 0.2 + rand() * 0.1;
    const top = one.slab.tall;
    heap.add(lump(Math.floor(rand() * 900), size * 1.5, size * 0.5, size), at(one.x + Math.sin(one.toward) * one.lean * top, ground + top - 0.02, one.z + Math.cos(one.toward) * one.lean * top, one.turn), ground, cushion.copy(MOSS_DEEP).lerp(MOSS_PALE, 0.3 + rand() * 0.5));
  }
  return { rings: made.rings, put };
}

/** The rings on the ground a walker cannot pass at a standing stone: two along its broad face. */
function footOf(stone: Standing): { x: number; z: number; r: number }[] {
  const reach = stone.slab.deep * 0.5 + 0.3;
  if (stone.broken) return [{ x: stone.x, z: stone.z, r: reach + 0.12 }];
  return [-1, 1].map((side) => ({ x: stone.x + Math.cos(stone.turn) * stone.slab.wide * 0.24 * side, z: stone.z - Math.sin(stone.turn) * stone.slab.wide * 0.24 * side, r: reach }));
}

/** A stone of a ring that carries runes: where it stands, which way its broad face looks, its measures and its lean. */
export interface RuneStone {
  x: number;
  z: number;
  turn: number;
  tall: number;
  wide: number;
  deep: number;
  lean: number;
  toward: number;
}

/**
 * A ring that is whole and tended, as the elves keep theirs: the stones that are named, none broken, each with
 * a band of runes round it (`runeBand`) in the material `runes`, which the caller keeps to make them burn
 * brighter or dimmer. `lie` is the ground's height at a spot; the stones' dice are their own.
 */
export function runeRing(stones: RuneStone[], seed: number, lie: (x: number, z: number) => number, weather: Weathering, stone: THREE.MeshStandardMaterial, runes: THREE.Material): { group: THREE.Group; walls: { x: number; z: number; r: number }[] } {
  const rand = diceOf(seed);
  const heap = new Heap(weather);
  const shaded: { x: number; z: number; r: number }[] = [];
  const walls: { x: number; z: number; r: number }[] = [];
  const lit: number[] = [];
  const spot = new THREE.Vector3();
  for (const each of stones) {
    const one: Standing = { x: each.x, z: each.z, turn: each.turn, lean: each.lean, toward: each.toward, broken: false, slab: { tall: each.tall, wide: each.wide, deep: each.deep, taper: 0.24 + rand() * 0.16, skew: (rand() - 0.5) * 0.6, slant: (rand() - 0.5) * 2 } };
    const { rings, put } = stand(heap, rand, lie, weather, one, shaded);
    const band = runeBand(rings, rand);
    for (let i = 0; i < band.length; i += 3) lit.push(...spot.set(band[i], band[i + 1], band[i + 2]).applyMatrix4(put).toArray());
    strewn(heap, rand, lie, weather, one.x, one.z, one.slab.wide * 0.5 + 0.1, 1 + Math.floor(rand() * 2));
    walls.push(...footOf(one));
  }
  const marks = new THREE.BufferGeometry();
  marks.setAttribute('position', new THREE.Float32BufferAttribute(lit, 3));
  marks.computeVertexNormals();
  const group = new THREE.Group();
  group.add(heap.mesh(weathered(stone)), new THREE.Mesh(marks, runes), shades(shaded, lie));
  return { group, walls };
}

/**
 * A column that fell long ago and broke where it struck: drums lying end to end along its own x, each a little
 * out of line and half in the ground, the slab it carried beside its far end. `high` gives the ground under a
 * spot of it (its own x and z) over the ground at its middle.
 */
export function fallenColumn(seed: number, long: number, weather: Weathering, stone: THREE.MeshStandardMaterial, high: (x: number, z: number) => number = () => 0): { group: THREE.Group; walls: { x: number; z: number; r: number }[] } {
  const rand = diceOf(seed);
  const heap = new Heap(weather);
  const r = 0.5 + rand() * 0.08;
  const walls: { x: number; z: number; r: number }[] = [];
  const shaded: { x: number; z: number; r: number }[] = [];
  const drums = long > 4 ? 3 : 2;
  const shares = Array.from({ length: drums }, () => 0.7 + rand() * 0.6);
  const whole = shares.reduce((sum, share) => sum + share, 0);
  let from = -long / 2;
  shares.forEach((share, i) => {
    const length = (share / whole) * (long - 0.25 * (drums - 1));
    const [off, sink] = [(rand() - 0.5) * 0.34, 0.18 + rand() * 0.2];
    const mid = from + length / 2;
    const ground = high(mid, off);
    const laid = new THREE.Matrix4().makeTranslation(from, ground + r * (1 - sink * 2) + 0.02, off).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rand() * 6, (rand() - 0.5) * 0.2, (rand() - 0.5) * 0.1)));
    heap.add(drum(rand, r * (1 - i * 0.04), length, [i > 0, true]), laid, ground);
    for (let along = 0.45; along < length; along += 0.8) walls.push({ x: from + along, z: off, r: r + 0.25 });
    shaded.push({ x: mid, z: off, r: length * 0.6 + 0.4 });
    from += length + 0.25;
  });
  // The slab it stood on is still where it was, tipped by the fall; a few pieces lie about.
  const [bx, bz] = [-long / 2 - 0.75, (rand() - 0.5) * 0.3];
  const tipped = new THREE.Matrix4().makeTranslation(bx, high(bx, bz) + 0.16, bz).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.12, rand() * 0.5, -0.2)));
  heap.add(block(1.3, 0.42, 1.3), tipped, high(bx, bz));
  walls.push({ x: bx, z: bz, r: 0.85 });
  shaded.push({ x: bx, z: bz, r: 1.3 });
  for (let i = 0; i < 5; i++) {
    const [sx, sz, size] = [(rand() - 0.5) * (long + 1.5), (rand() < 0.5 ? -1 : 1) * (r + 0.25 + rand() * 0.7), 0.13 + rand() * 0.2];
    heap.add(lump(Math.floor(rand() * 900), size * 1.3, size * 0.75, size), at(sx, high(sx, sz) + size * 0.2, sz, rand() * 6), high(sx, sz));
  }
  const group = new THREE.Group();
  group.add(heap.mesh(weathered(stone)), shades(shaded, high));
  return { group, walls };
}
