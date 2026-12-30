import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { woodMaps } from './cove.ts';
import { hearthFire } from './hearth.ts';
import { sweep } from './sculpt.ts';
import { paint } from './textures.ts';
import { seeded } from './townparts.ts';

/**
 * The wreck of the Grey Heron on Pirate Cove's east strand: a three-masted merchantman of thirty-one metres that
 * the wreckers' false light put on the sand. She ran up the beach bow first and broke her back at the water's
 * edge. The fore part lies heeled far over on the strand, its bowsprit and its figurehead, a heron with swept
 * wings, high over the end of the way; the mainmast still stands in it, leaning out over the beach with what is
 * left of its sails. The after part sits in the surf with the tall stern, its lantern still burning. The foremast
 * went over the side and lies down to the sand.
 *
 * She is built upright in her own measure (`s` metres aft of the stem, x to starboard, y up from the keel), from
 * cross-sections like any hull, and each part is then laid where it lies (`lie`). The side she shows to whoever
 * comes down the way is her port side, the low one.
 */

/**
 * Where she lies on the island: the place where her back broke, and the way her stern points (radians about the
 * upright). The strand is a crowded place: the crabs of the Wreck Strand have their homes here and stroll six
 * metres round them, and a quest's crates lie washed up. She lies clear of all of them
 * (`bun _automatic_testing/cove/wreck-rings.ts` says by how much); move her, and look again.
 */
export const WRECK = { x: 112.3, z: 19.2, turn: 1.4 };
/** A spot of her own ground (x to starboard, z towards the stern, from where she broke) as a spot of the island. */
export const wreckSpot = (x: number, z: number): [number, number] => [WRECK.x + x * Math.cos(WRECK.turn) + z * Math.sin(WRECK.turn), WRECK.z - x * Math.sin(WRECK.turn) + z * Math.cos(WRECK.turn)];
/**
 * The breach in her port side, the way into her hold (src/belowdecks.ts): where it lies along her length, and as
 * spots of the island where a walker stands to climb in and where they come out again.
 */
const BREACH = { from: 9, to: 12 };
export const WRECK_BREACH = { door: wreckSpot(-5.95, (BREACH.from + BREACH.to) / 2 - 16), out: wreckSpot(-8.7, (BREACH.from + BREACH.to) / 2 - 16) };

/** Her length from stem to transom, and how far aft of the stem her own middle lies (where the two parts meet). */
const LONG = 31;
const MID = 16;
/** Where the planking of the fore part ends and that of the after part begins. */
const BROKEN = { fore: 16.4, aft: 18.6 };
/** How high over the keel she floated: tarred and grown over below, bleached above. */
const WATERLINE = 2.7;
/** Corners up one side of a cross-section, from the keel to the rail. */
const GIRTH = 8;
/** The decks from the bow aft (forecastle, waist, quarterdeck, poop): where each begins and ends, and its height over the keel. */
const DECKS = { fore: { from: 1.4, to: 7.5, y: 5.6 }, waist: { from: 7.5, to: 20, y: 3.85 }, quarter: { from: 20, to: 26, y: 5.8 }, poop: { from: 26, to: LONG - 0.08, y: 8.3 } };
/** Where the three masts stand, metres aft of the stem. */
const MASTS = { fore: 6.2, main: 14.5, mizzen: 23.2 };

const TAU = Math.PI * 2;
const lerp = THREE.MathUtils.lerp;
const ease = (t: number): number => THREE.MathUtils.smoothstep(t, 0, 1);

/** Half her width at the widest of a cross-section: a bluff bow, a long full middle, a little narrower at the stern. */
const beam = (s: number): number => (s < 11 ? 4.1 * (1 - (1 - s / 11) ** 2.4) : s < 21 ? 4.1 : 4.1 - 0.8 * ((s - 21) / 10) ** 1.5);
/** How high the keel lies: it sweeps up into the stem at the bow. */
const keel = (s: number): number => (s < 5 ? 2.6 * (1 - s / 5) ** 2 : 0);
/** The top of her side: high at the forecastle, low in the waist, stepped up twice to the stern. */
function sheer(s: number): number {
  const [fore, waist, quarter, poop] = [6.9 - 0.06 * s, 4.9 + 0.012 * (s - 8), 6.85 + 0.03 * (s - 20), 9.25 + 0.08 * (s - 26)];
  if (s < 7.1) return fore;
  if (s < 7.9) return lerp(fore, waist, ease((s - 7.1) / 0.8));
  if (s < 19.6) return waist;
  if (s < 20.4) return lerp(waist, quarter, ease((s - 19.6) / 0.8));
  if (s < 25.6) return quarter;
  if (s < 26.4) return lerp(quarter, poop, ease((s - 25.6) / 0.8));
  return poop;
}

/** One side of a cross-section, from the keel up to the rail, as evenly spaced corners. */
function section(s: number, corners = GIRTH): THREE.Vector2[] {
  const [b, k, h] = [Math.max(beam(s), 0.03), keel(s), sheer(s)];
  // Towards the sternpost her bottom is drawn in, while the upper works stay wide.
  const run = s > 24 ? 1 - 0.78 * ((s - 24) / 7) ** 1.5 : 1;
  return new THREE.SplineCurve([
    new THREE.Vector2(0, k), new THREE.Vector2(0.36 * b * run, k + 0.3), new THREE.Vector2(0.82 * b * run, k + 1.3),
    new THREE.Vector2(b * (0.6 + 0.4 * run), k + 2.7), new THREE.Vector2(0.97 * b, Math.max(k + 3.6, h - 1.4)), new THREE.Vector2(0.9 * b, h),
  ]).getSpacedPoints(corners);
}

/** Half her width inside at a height over the keel. */
function widthAt(s: number, y: number): number {
  const side = section(s, 24);
  for (let i = 1; i < side.length; i++) if (side[i].y >= y) return lerp(side[i - 1].x, side[i].x, (y - side[i - 1].y) / Math.max(side[i].y - side[i - 1].y, 1e-6));
  return side[side.length - 1].x;
}

/** The cross-sections her skin is laid over: close together where she curves or steps, a metre apart elsewhere. */
const STATIONS = [0, 0.35, 0.8, 1.4, 2.1, 3, 4, 5, 6, 7.1, 7.5, 7.9, 9, 10, 11, 12, 13, 14, 15, 16, BROKEN.fore, BROKEN.aft, 19.6, 20, 20.4, 21.5, 22.5, 23.5, 24.5, 25.6, 26, 26.4, 27.5, 28.5, 29.5, 30.3, LONG];
/** Where planks have gone and her ribs show: a stretch of her length, a side (-1 port, 1 starboard), and corners of the girth. */
const GAPS: { from: number; to: number; side: number; low: number; high: number }[] = [
  { from: BREACH.from, to: BREACH.to, side: -1, low: 2, high: GIRTH }, { from: 14, to: 16, side: -1, low: 5, high: 7 }, { from: 13, to: 15, side: -1, low: 2, high: 3 },
  { from: 3, to: 5, side: 1, low: 4, high: 6 }, { from: 12, to: 14, side: 1, low: 5, high: 6 }, { from: 15, to: BROKEN.fore, side: 1, low: 3, high: 6 },
  { from: 21.5, to: 23.5, side: -1, low: 4, high: 6 }, { from: BROKEN.aft, to: 20, side: -1, low: 3, high: 5 }, { from: BROKEN.aft, to: 19.6, side: 1, low: 5, high: 8 },
];
/** The ribs that can be seen, through a gap or where she broke; a rib past the planking's end stands bare, and some are snapped short. */
const RIBS: [s: number, upTo: number, port?: number][] = [[3, 1], [4, 1], [5, 1], [9, 1], [10, 1, 0.74], [11, 1], [12, 1], [13, 1], [14, 1], [15, 1], [16, 1], [17.1, 0.78], [17.9, 0.5], [19.2, 0.9], [20.4, 1], [21.5, 1], [22.5, 1], [23.5, 1]];

/** A geometry of corners with what each needs: where it is, how its picture lies, its tone. Faces are worked out smooth. */
export function mesh(position: number[], uv: number[], colour: number[], index: number[]): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Collects shapes by what they are made of; `build` makes one mesh of each. Only the materials named in `toned`
 * keep the tones their corners carry.
 */
export function gathering<L extends string>(looks: Record<L, THREE.Material>, toned: readonly L[]): { add(look: L, geometry: THREE.BufferGeometry, matrix?: THREE.Matrix4): void; build(): THREE.Group } {
  const lists = new Map<L, THREE.BufferGeometry[]>();
  return {
    add(look, geometry, matrix) {
      if (!geometry.attributes.normal) geometry.computeVertexNormals();
      const flat = geometry.index ? geometry.toNonIndexed() : geometry;
      flat.clearGroups();
      if (matrix) flat.applyMatrix4(matrix);
      const count = flat.attributes.position.count;
      if (!flat.attributes.uv) flat.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      if (!toned.includes(look)) flat.deleteAttribute('color');
      else if (!flat.attributes.color) flat.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(0.6), 3));
      lists.set(look, [...(lists.get(look) ?? []), flat]);
    },
    build() {
      const group = new THREE.Group();
      for (const [look, shapes] of lists) group.add(new THREE.Mesh(mergeGeometries(shapes), looks[look]));
      return group;
    },
  };
}

/** The tone of her planking at a height: bleached above the old waterline, a green band at it, tar and barnacles below. */
function weathered(y: number, roll: () => number): [number, number, number] {
  const grain = 0.92 + roll() * 0.16;
  const over = y - WATERLINE;
  if (over > 0.5) return [0.78 * grain, 0.74 * grain, 0.68 * grain];
  if (over > -0.5) return [lerp(0.4, 0.78, over + 0.5) * grain, lerp(0.5, 0.74, over + 0.5) * grain, lerp(0.36, 0.68, over + 0.5) * grain];
  const deep = ease((-over - 0.5) / 1.6);
  return [lerp(0.4, 0.36, deep) * grain, lerp(0.5, 0.35, deep) * grain, lerp(0.36, 0.32, deep) * grain];
}

/**
 * Her skin from one cross-section to another. The planks run along it (the picture's u), a strake about a foot
 * wide. `ragged` is the end where she broke: there every strake ends somewhere else.
 */
function skin(from: number, to: number, ragged: 'aft' | 'fore', roll: () => number): THREE.BufferGeometry {
  const stations = STATIONS.filter((s) => s >= from && s <= to);
  const rows = GIRTH * 2;
  const [position, uv, colour, index]: number[][] = [[], [], [], []];
  stations.forEach((s, i) => {
    const side = section(s);
    const step = side[1].distanceTo(side[0]);
    const torn = ragged === 'aft' ? i === stations.length - 1 : i === 0;
    for (let r = 0; r <= rows; r++) {
      // Down the port side from its rail, under the keel, up the starboard side.
      const point = side[Math.abs(r - GIRTH)];
      const z = s + (torn ? (roll() - 0.5) * 1.8 : 0);
      position.push(point.x * Math.sign(r - GIRTH), point.y, z - MID);
      uv.push(z / 3.6, ((r - GIRTH) * step) / 1.8);
      colour.push(...weathered(point.y, roll));
    }
  });
  /** Whether the plank from this corner of the girth to the next is gone: corners count up from the keel on either side. */
  const gone = (s: number, r: number): boolean => {
    const [hand, corner] = r < GIRTH ? [-1, GIRTH - r - 1] : [1, r - GIRTH];
    return GAPS.some((gap) => s >= gap.from && s < gap.to && gap.side === hand && corner >= gap.low && corner < gap.high);
  };
  for (let i = 0; i < stations.length - 1; i++) for (let r = 0; r < rows; r++) {
    if (gone(stations[i], r)) continue;
    const [a, b] = [i * (rows + 1) + r, (i + 1) * (rows + 1) + r];
    index.push(a, a + 1, b, b, a + 1, b + 1);
  }
  return mesh(position, uv, colour, index);
}

/** A deck from one cross-section to another, cambered, its planks running fore and aft. `missing` says where it has fallen in. */
function deck(from: number, to: number, y: number, roll: () => number, missing: (s: number, across: number) => boolean = () => false): THREE.BufferGeometry {
  const stations = [from, ...STATIONS.filter((s) => s > from && s < to), to];
  const strips = 6;
  const [position, uv, colour, index]: number[][] = [[], [], [], []];
  for (const s of stations) {
    const half = Math.max(widthAt(s, y) - 0.06, 0.05);
    for (let c = 0; c <= strips; c++) {
      const x = half * ((c / strips) * 2 - 1);
      position.push(x, y + 0.1 * (1 - (x / half) ** 2), s - MID);
      uv.push(s / 3.6, x / 1.2);
      const tone = 0.74 + roll() * 0.16;
      colour.push(tone, tone * 0.96, tone * 0.88);
    }
  }
  for (let i = 0; i < stations.length - 1; i++) for (let c = 0; c < strips; c++) {
    if (missing(stations[i], c)) continue;
    const [a, b] = [i * (strips + 1) + c, (i + 1) * (strips + 1) + c];
    index.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return mesh(position, uv, colour, index);
}

/** A wall across her at a cross-section, from one deck up to the next, with a doorway in its middle. */
function bulkhead(s: number, low: number, high: number): THREE.BufferGeometry {
  const [position, uv, colour, index]: number[][] = [[], [], [], []];
  const door = { half: 0.5, top: Math.min(low + 1.75, high - 0.12) };
  const panel = (x0: number, x1: number, y0: number, y1: number): void => {
    const first = position.length / 3;
    for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) {
      // The wall is as wide as she is at each height.
      const reach = widthAt(s, y) - 0.05;
      position.push(THREE.MathUtils.clamp(x, -reach, reach), y, s - MID);
      uv.push(y / 1.8, x / 1.8);
      colour.push(0.66, 0.62, 0.56);
    }
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  };
  panel(-9, -door.half, low, high);
  panel(door.half, 9, low, high);
  panel(-door.half, door.half, door.top, high);
  return mesh(position, uv, colour, index);
}

/** A timber swept along a row of spots. Its four faces are flat. */
export const timber = (spots: [number, number, number][], thick: number): THREE.BufferGeometry => sweep(spots.map(([x, y, z]) => [x, y, z, thick]), 4);
/** A round spar from one spot to another, thicker at its first end. */
export function spar(from: THREE.Vector3, to: THREE.Vector3, thick: number, thin = thick, sides = 7): THREE.BufferGeometry {
  const long = from.distanceTo(to);
  return new THREE.CylinderGeometry(thin, thick, long, sides).translate(0, long / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize())).translate(from.x, from.y, from.z);
}
/** A rope from one spot to another, hanging slack by `sag` metres towards `down`. */
export function rope(from: THREE.Vector3, to: THREE.Vector3, down: THREE.Vector3, sag = 0, thick = 0.028): THREE.BufferGeometry {
  if (!sag) return spar(from, to, thick, thick, 3);
  return sweep([0, 0.25, 0.5, 0.75, 1].map((t) => [...from.clone().lerp(to, t).addScaledVector(down, sag * 4 * t * (1 - t)).toArray(), thick]), 3);
}
export const vec = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/**
 * What is left of a sail: a strip of canvas hung from `at` along `across` (its top edge, `wide` metres), falling
 * `long` metres towards `down`, bellied by the wind. `window` is the stretch of the canvas picture it shows: the
 * picture's first half is cloth torn to ribbons, its second half a sail that is mostly whole.
 */
function rag(at: THREE.Vector3, across: THREE.Vector3, down: THREE.Vector3, wide: number, long: number, belly: number, window: [number, number], roll: () => number): THREE.BufferGeometry {
  const [cols, rows] = [8, 9];
  const out = new THREE.Vector3().crossVectors(across, down).normalize();
  const [position, uv, colour, index]: number[][] = [[], [], [], []];
  const fold = [roll() * TAU, roll() * TAU];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
    const [u, v] = [c / cols, r / rows];
    const push = belly * Math.sin(Math.PI * u) * v ** 0.7 + 0.12 * v * Math.sin(u * 9 + fold[0]) + 0.07 * Math.sin(v * 7 + fold[1]) * v;
    const spot = at.clone().addScaledVector(across, (u - 0.5) * wide * (1 - 0.12 * v)).addScaledVector(down, v * long).addScaledVector(out, push);
    position.push(spot.x, spot.y, spot.z);
    uv.push(lerp(window[0], window[1], u), 1 - v);
    colour.push(1, 1, 1);
    if (r < rows && c < cols) {
      const a = r * (cols + 1) + c;
      index.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2);
    }
  }
  return mesh(position, uv, colour, index);
}

/**
 * Sailcloth with what the weather left of it: panels sewn side by side, two rows of reef points, stains. The left
 * half is torn to ribbons from the foot up, the right half has a ragged hem and a few holes.
 */
function sailcloth(): THREE.CanvasTexture {
  const size = 512;
  const texture = paint(size, 'transparent', (pen, rand) => {
    pen.fillStyle = '#d6c9ad';
    pen.fillRect(0, 0, size, size);
    for (let i = 0; i < 70; i++) {
      const [x, y, r] = [rand() * size, rand() * size, 20 + rand() * 70];
      const stain = pen.createRadialGradient(x, y, 0, x, y, r);
      stain.addColorStop(0, rand() < 0.6 ? 'rgba(104, 92, 70, 0.22)' : 'rgba(250, 244, 226, 0.25)');
      stain.addColorStop(1, 'rgba(0, 0, 0, 0)');
      pen.fillStyle = stain;
      pen.fillRect(x - r, y - r, r * 2, r * 2);
    }
    pen.fillStyle = 'rgba(86, 72, 52, 0.5)';
    for (let x = 0; x < size; x += 51) pen.fillRect(x, 0, 2, size);
    for (const y of [size * 0.22, size * 0.42]) {
      pen.fillRect(0, y, size, 2);
      for (let x = 12; x < size; x += 26) pen.fillRect(x, y, 2, 16);
    }
    // What is gone is cut out of the picture.
    pen.globalCompositeOperation = 'destination-out';
    pen.fillStyle = '#000000';
    const cut = (x0: number, x1: number, deep: [number, number], step: [number, number]): void => {
      for (let x = x0; x < x1;) {
        const [w, h] = [step[0] + rand() * (step[1] - step[0]), deep[0] + rand() * (deep[1] - deep[0])];
        pen.beginPath();
        pen.moveTo(x - 2, size + 2);
        pen.lineTo(x + w * (0.3 + rand() * 0.4), size - h);
        pen.lineTo(x + w + 2, size + 2);
        pen.fill();
        x += w;
      }
    };
    cut(0, size / 2, [90, 380], [16, 44]);
    cut(0, size / 2, [30, 120], [8, 20]);
    cut(size / 2, size, [20, 110], [14, 40]);
    const holes: [number, number, number][] = [[0, size / 2, 9], [size / 2, size, 6]];
    for (const [x0, x1, count] of holes) for (let i = 0; i < count; i++) {
      pen.beginPath();
      pen.ellipse(x0 + rand() * (x1 - x0), size * (0.28 + rand() * 0.6), 2.5 + rand() * 7, 16 + rand() * 46, (rand() - 0.5) * 0.5, 0, TAU);
      pen.fill();
    }
    pen.globalCompositeOperation = 'source-over';
  });
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

/**
 * How a part of her lies: the spot of her keel `pivot` metres aft of the stem rests at `at` on her own ground,
 * `sunk` metres into it; she is heeled to port by `heel`, her bow lifted by `pitch`, and swung by `yaw`.
 */
interface Lie { pivot: number; at: [number, number]; sunk: number; pitch: number; yaw: number; heel: number }
const LIES: { fore: Lie; aft: Lie } = {
  fore: { pivot: 8, at: [0, -8], sunk: 1.15, pitch: 0.07, yaw: 0, heel: 0.42 },
  aft: { pivot: 24.5, at: [-0.7, 9.6], sunk: 0.45, pitch: 0.09, yaw: -0.14, heel: 0.22 },
};
/** Where the fallen foremast's head lies on the sand, on her own ground, and the spot of the port rail it rests on. */
const FALLEN = { head: [-9.4, -12.5] as [number, number], rail: [-3.2, 6.55, MASTS.fore + 2.8] as [number, number, number] };

export interface Wreck {
  /** Everything of her; stands at `WRECK` turned by `WRECK.turn`, heights are the island's own. */
  group: THREE.Group;
  /** What is solid of her, for the camera's fading: all but sails and lantern light. */
  hull: THREE.Group;
  /** Where nobody walks and nothing grows, as rings on the island's ground: her two parts, what lies between them, the fallen mast. */
  rings: { x: number; z: number; r: number }[];
  /** Barrels washed out of her, as spots of the island with the way each lies (0: it stands). */
  barrels: [x: number, z: number, lying: number][];
  /** Lets what is left of her sails move in the wind, and the firelight in her breach flicker. */
  tick(time: number): void;
}

/** `bed(x, z)` is the island's ground or sea bed at a spot of the island. */
export function wreck(bed: (x: number, z: number) => number): Wreck {
  const roll = seeded(7741);
  const floor = (x: number, z: number): number => bed(...wreckSpot(x, z));
  const placed = (lie: Lie): { matrix: THREE.Matrix4; down: THREE.Vector3 } => {
    const turn = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(lie.pitch, lie.yaw, lie.heel, 'YXZ'));
    return {
      matrix: new THREE.Matrix4().makeTranslation(lie.at[0], floor(...lie.at) - lie.sunk, lie.at[1]).multiply(turn).multiply(new THREE.Matrix4().makeTranslation(0, 0, MID - lie.pivot)),
      // Which way is down, in her own measure: what hangs, hangs that way.
      down: vec(0, -1, 0).applyMatrix4(turn.clone().invert()),
    };
  };
  const [fore, aft] = [placed(LIES.fore), placed(LIES.aft)];

  const boards = woodMaps().planks;
  const wind = { value: 0 };
  const canvas = new THREE.MeshStandardMaterial({ map: sailcloth(), alphaTest: 0.5, roughness: 1, side: THREE.DoubleSide });
  // The wind moves the cloth: the further from where it is made fast (the picture's upper edge), the more.
  canvas.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float wind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += objectNormal * (sin(wind * 1.5 + position.x * 0.8 + position.z * 0.6 + position.y * 0.4) + 0.5 * sin(wind * 3.1 + position.y * 1.7)) * 0.2 * (1.0 - uv.y);');
  };
  const looks = {
    planks: new THREE.MeshStandardMaterial({ map: boards, vertexColors: true, roughness: 0.96, side: THREE.DoubleSide }),
    timber: new THREE.MeshStandardMaterial({ color: '#4b3f36', roughness: 1, flatShading: true }),
    spar: new THREE.MeshStandardMaterial({ color: '#7d6953', roughness: 1 }),
    rope: new THREE.MeshStandardMaterial({ color: '#30281f', roughness: 1 }),
    iron: new THREE.MeshStandardMaterial({ color: '#2f2d2c', roughness: 0.75, metalness: 0.45, flatShading: true }),
    glass: new THREE.MeshStandardMaterial({ color: '#101c26', roughness: 0.25, metalness: 0.3 }),
    glow: new THREE.MeshStandardMaterial({ color: '#3a2208', emissive: '#ffb45c', emissiveIntensity: 1.7 }),
    plumage: new THREE.MeshStandardMaterial({ color: '#b3bab6', roughness: 0.9, flatShading: true }),
    slate: new THREE.MeshStandardMaterial({ color: '#7d8c95', roughness: 0.9, flatShading: true }),
    gilt: new THREE.MeshStandardMaterial({ color: '#c39a3e', roughness: 0.5, metalness: 0.5, flatShading: true }),
    // A sheet of shade: it takes a share of the light from whatever is seen through it.
    shade: new THREE.MeshBasicMaterial({ color: '#050302', transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }),
    canvas,
  };
  const parts = gathering<keyof typeof looks>(looks, ['planks']);
  /** Adds a shape, moved from her own measure to where that part of her lies. Shapes of one material become one mesh. */
  const add = (look: keyof typeof looks, geometry: THREE.BufferGeometry, part?: { matrix: THREE.Matrix4 }): void => parts.add(look, geometry, part?.matrix);

  // --- The hull: skin, ribs, keel, wales, rails. ---
  add('planks', skin(0, BROKEN.fore, 'aft', roll), fore);
  add('planks', skin(BROKEN.aft, LONG, 'fore', roll), aft);
  for (const [s, upTo, port = upTo] of RIBS) {
    const part = s < 18 ? fore : aft;
    for (const hand of [-1, 1]) {
      const side = section(s, 4).slice(0, Math.max(2, Math.round(4 * (hand < 0 ? port : upTo)) + 1));
      add('timber', timber(side.map((point): [number, number, number] => [point.x * 0.95 * hand, point.y + 0.1, s - MID]), 0.13), part);
    }
  }
  /** A timber along both her sides. `cut` breaks it off on the port side where she is stove in. */
  const along = (from: number, to: number, pick: (s: number) => [number, number], thick: number, part: { matrix: THREE.Matrix4 }, step = 2, cut = false): void => {
    const stations = STATIONS.filter((s) => s >= from && s <= to).filter((s, i, all) => i % step === 0 || i === all.length - 1 || Math.abs(s - 7.5) < 0.5 || Math.abs(s - 20) < 0.5 || Math.abs(s - 26) < 0.5 || s === BREACH.from || s === BREACH.to);
    for (const hand of [-1, 1]) {
      const runs = cut && hand < 0 ? [stations.filter((s) => s <= BREACH.from), stations.filter((s) => s >= BREACH.to)] : [stations];
      for (const run of runs) if (run.length > 1) add('timber', timber(run.map((s): [number, number, number] => { const [x, y] = pick(s); return [x * hand, y, s - MID]; }), thick), part);
    }
  };
  for (const [from, to, part] of [[0.35, BROKEN.fore - 0.6, fore], [BROKEN.aft + 0.5, LONG, aft]] as const) {
    // The rail on top of her side, and two wales along it.
    along(from, to, (s) => { const top = section(s)[GIRTH]; return [top.x * 1.01, top.y + 0.04]; }, 0.13, part, 1, true);
    along(from, to, (s) => { const at = section(s)[5]; return [at.x * 1.015 + 0.03, at.y]; }, 0.11, part, 2, true);
    along(from, to, (s) => { const at = section(s)[6]; return [at.x * 1.015 + 0.03, at.y + 0.2]; }, 0.09, part, 2, true);
  }
  // The breach (Antonia, 2026-12-30, of a black square with a glow in it: "dont make the opening look like a
  // portal"): a hole as the sea makes one. Her side is stove in from the sand up through the rail and the deck's edge
  // has gone with it, so one looks down into her there and in under what is left of the deck. Every strake ends
  // somewhere else, two ribs still stand in the gap, the deck's planks hang broken over it and two of its beams lie
  // bare across it.
  const breachDeck = DECKS.waist.y;
  for (const [edge, way, ends] of [[BREACH.from, 1, [0.9, 0.3, 1.25, 0.5, 0.8, 0.25]], [BREACH.to, -1, [0.4, 1.1, 0.3, 0.85, 0.55, 1.0]]] as const) {
    ends.forEach((long, n) => {
      // One strake's broken end: from this corner of the girth to the next, so far into the gap.
      const [low, high] = [n + 2, n + 3];
      const [here, there] = [section(edge), section(edge + way * long)];
      const corners = [here[low], here[high], there[high], there[low]];
      add('planks', mesh(corners.flatMap((point, k) => [-point.x, point.y, edge + (k > 1 ? way * long : 0) - MID]), corners.flatMap((point, k) => [(edge + (k > 1 ? way * long : 0)) / 3.6, point.y / 1.8]), corners.flatMap((point) => weathered(point.y, roll)), [0, 1, 2, 0, 2, 3]), fore);
    });
  }
  for (const [s, long, droop] of [[9.2, 0.6, 0.2], [9.75, 1.15, 0.38], [10.3, 0.4, 0.1], [10.9, 0.95, 0.3], [11.5, 0.5, 0.16]]) {
    const inner = -widthAt(s, breachDeck) / 3;
    add('planks', new THREE.BoxGeometry(long, 0.06, 0.3).translate(-long / 2, 0, 0).rotateZ(droop).translate(inner, breachDeck + 0.04, s - MID), fore);
  }
  for (const s of [9.6, 11.35]) add('timber', timber([[-widthAt(s, breachDeck) + 0.12, breachDeck - 0.16, s - MID], [-widthAt(s, breachDeck) / 3 - 0.2, breachDeck - 0.1, s - MID]], 0.13), fore);
  // In under the deck it is dark as it is in any hold: sheets of shade stand in her there, each taking a share of
  // the light, so that what is near the gap can be made out and what lies deeper is lost. No light is worked out
  // in this game, so the dark has to be laid in by hand.
  const [shadeFrom, shadeTo] = [BREACH.from - 1.3, BREACH.to + 1.4];
  for (const [x, low] of [[-1.2, 1.8], [0.2, 1.3], [0.9, 1.2], [1.7, 1.3], [2.5, 1.5]]) add('shade', new THREE.PlaneGeometry(shadeTo - shadeFrom, breachDeck - 0.04 - low).rotateY(Math.PI / 2).translate(x, (breachDeck - 0.04 + low) / 2, (shadeFrom + shadeTo) / 2 - MID), fore);
  for (const s of [BREACH.from - 0.2, BREACH.from + 0.6, BREACH.to - 0.6, BREACH.to + 0.2]) add('shade', new THREE.PlaneGeometry(3.95, breachDeck - 1.44).translate(0.725, (breachDeck + 1.36) / 2, s - MID), fore);
  // What is left of her cargo lies in there, and deep in, to one side, somebody's small fire burns.
  const sandAt = (x: number): number => (1.3 - 0.408 * x) / 0.913;
  for (const [x, s, size, turn] of [[1.5, 10.9, 0.8, 0.3], [2.1, 11.7, 0.65, 1.0], [0.9, 12.3, 0.7, 0.6]]) add('planks', new THREE.BoxGeometry(size, size, size).rotateY(turn).translate(x, sandAt(x) + size * 0.42, s - MID), fore);
  const hearth = vec(-0.5, sandAt(-0.5), BREACH.from + 0.8 - MID).applyMatrix4(fore.matrix);
  hearth.y = floor(hearth.x, hearth.z);
  for (let i = 0; i < 6; i++) add('iron', new THREE.DodecahedronGeometry(0.1, 0).scale(1, 0.7, 1).translate(hearth.x + Math.sin(i * 1.05) * 0.32, hearth.y + 0.05, hearth.z + Math.cos(i * 1.05) * 0.32));
  const fire = hearthFire();
  const small = 0.2;
  fire.group.scale.setScalar(small);
  fire.group.position.set(hearth.x, hearth.y + 0.12 - 0.58 * small, hearth.z - 1.7 * small);
  // The flames are drawn after the shade, or the sheets behind them would be laid over them too.
  fire.group.traverse((piece) => (piece.renderOrder = 2));
  const ember = new THREE.PointLight('#ff9648', 4.5, 6.5, 2);
  ember.position.set(hearth.x, hearth.y + 0.5, hearth.z);
  // The keel, snapped where she broke, and the stem that rises out of it.
  add('timber', timber([0, 0.6, 1.4, 2.4, 3.6, 5, 8, 12, 15.5, 17.3].map((s): [number, number, number] => [0, keel(s) - 0.12 + (s < 0.5 ? 0.2 : 0), s - MID - (s < 3 ? 0.14 : 0)]), 0.24), fore);
  add('timber', timber([0, 0.5].map((s): [number, number, number] => [0, s === 0 ? 2.5 : sheer(0) + 0.5, -MID - 0.16]), 0.22), fore);
  add('timber', timber([18.2, 21, 25, 29, LONG].map((s): [number, number, number] => [0, -0.12, s - MID]), 0.24), aft);
  add('timber', timber([[0, -0.1, LONG - MID + 0.1], [0, 2.4, LONG - MID + 0.16]], 0.2), aft);

  // Gun ports: a dark opening in her side with its lid swung up over it; one lid on the low side hangs by a hinge.
  for (const [s, y, part] of [[9.6, 3.2, fore], [11.8, 3.2, fore], [14, 3.2, fore], [21.6, 3.3, aft], [23.8, 3.3, aft]] as const) for (const hand of [-1, 1]) {
    if (hand < 0 && s > BREACH.from && s < BREACH.to) continue;
    const out = widthAt(s, y);
    const lean = Math.atan2(widthAt(s, y + 0.4) - widthAt(s, y - 0.4), 0.8);
    add('glass', new THREE.BoxGeometry(0.1, 0.62, 0.72).rotateZ(-hand * lean).translate(hand * (out + 0.005), y, s - MID), part);
    const hangs = hand < 0 && s === 14;
    add('timber', new THREE.BoxGeometry(0.07, 0.66, 0.78).translate(0, hangs ? -0.33 : 0.33, 0).rotateZ(hangs ? 0.2 : hand * 1.15).translate(hand * (out + 0.07), y + (hangs ? -0.33 : 0.33), s - MID), part);
  }

  // --- Decks and the walls between them. Round the break the waist's planks have fallen in and its beams lie open. ---
  add('planks', deck(DECKS.fore.from, DECKS.fore.to, DECKS.fore.y, roll), fore);
  add('planks', deck(DECKS.waist.from, BROKEN.fore - 0.5, DECKS.waist.y, roll, (s, across) => (s >= 13 && (across + Math.round(s)) % 3 !== 0) || (s >= 10 && s < 12 && across >= 2 && across <= 3) || (s >= BREACH.from && s < BREACH.to && across <= 1)), fore);
  add('planks', deck(BROKEN.aft + 0.7, DECKS.waist.to, DECKS.waist.y, roll, (_s, across) => across % 2 === 0), aft);
  add('planks', deck(DECKS.quarter.from, DECKS.quarter.to, DECKS.quarter.y, roll, (s, across) => s >= 21.5 && s < 22.5 && across === 4), aft);
  add('planks', deck(DECKS.poop.from, DECKS.poop.to, DECKS.poop.y, roll), aft);
  add('planks', bulkhead(DECKS.fore.to, DECKS.waist.y, DECKS.fore.y + 0.1), fore);
  add('planks', bulkhead(DECKS.quarter.from, DECKS.waist.y, DECKS.quarter.y + 0.1), aft);
  add('planks', bulkhead(DECKS.poop.from, DECKS.quarter.y, DECKS.poop.y + 0.1), aft);
  for (const [s, part] of [[13.2, fore], [14.6, fore], [15.8, fore], [19, aft]] as const) {
    const half = widthAt(s, DECKS.waist.y) - 0.1;
    add('timber', timber([[-half, DECKS.waist.y - 0.14, s - MID], [0, DECKS.waist.y - 0.04, s - MID], [half, DECKS.waist.y - 0.14, s - MID]], 0.14), part);
  }
  // A rail of posts along the edge of each raised deck, where one looks down into the waist.
  const balustrade = (s: number, y: number, part: { matrix: THREE.Matrix4 }): void => {
    const half = widthAt(s, y + 0.5) - 0.25;
    for (let x = -half; x <= half + 0.01; x += (half * 2) / Math.round(half * 2.2)) if (Math.abs(x) > 0.6) add('timber', new THREE.BoxGeometry(0.09, 0.9, 0.09).translate(x, y + 0.5, s - MID), part);
    for (const hand of [-1, 1]) add('timber', new THREE.BoxGeometry(half - 0.55, 0.08, 0.12).translate(hand * (half + 0.55) / 2, y + 0.95, s - MID), part);
  };
  balustrade(DECKS.fore.to - 0.1, DECKS.fore.y, fore);
  balustrade(DECKS.quarter.from + 0.1, DECKS.quarter.y, aft);
  balustrade(DECKS.poop.from + 0.1, DECKS.poop.y, aft);

  // --- The stern: the flat transom with the great cabin's windows, the rail over it, the lantern, the rudder. ---
  const stern = section(LONG, 12);
  const transom = new THREE.Shape([...stern, ...stern.slice(0, -1).reverse().map((point) => new THREE.Vector2(-point.x, point.y))]);
  const back = new THREE.ShapeGeometry(transom);
  const backAt = back.attributes.position as THREE.BufferAttribute;
  back.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: backAt.count }, (_, i) => weathered(backAt.getY(i), roll)).flat()), 3));
  const backUv = back.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < backUv.count; i++) backUv.setXY(i, backAt.getX(i) / 3.6, backAt.getY(i) / 1.8);
  add('planks', back.translate(0, 0, LONG - MID), aft);
  const astern = LONG - MID;
  const cabin = DECKS.quarter.y + 1.25;
  for (let k = -2; k <= 2; k++) {
    add('timber', new THREE.BoxGeometry(0.8, 1.2, 0.1).translate(k * 1.02, cabin, astern + 0.04), aft);
    add('glass', new THREE.BoxGeometry(0.62, 1.02, 0.12).translate(k * 1.02, cabin, astern + 0.045), aft);
    add('timber', new THREE.BoxGeometry(0.05, 1.02, 0.14).translate(k * 1.02, cabin, astern + 0.045), aft);
    add('timber', new THREE.BoxGeometry(0.62, 0.05, 0.14).translate(k * 1.02, cabin + 0.1, astern + 0.045), aft);
  }
  // Mouldings under and over the windows, once gilded, and a band at the old waterline.
  for (const y of [cabin - 0.78, cabin + 0.78]) add('gilt', new THREE.BoxGeometry(widthAt(LONG, y) * 2 + 0.12, 0.1, 0.16).translate(0, y, astern + 0.05), aft);
  for (const y of [4.2, DECKS.poop.y + 0.1]) add('timber', new THREE.BoxGeometry(widthAt(LONG, y) * 2 + 0.1, 0.14, 0.16).translate(0, y, astern + 0.05), aft);
  add('timber', new THREE.BoxGeometry(widthAt(LONG, sheer(LONG)) * 2 + 0.2, 0.16, 0.26).translate(0, sheer(LONG) + 0.06, astern), aft);
  // The stern lantern on its iron, knocked askew and still alight.
  const lantern = vec(0.35, sheer(LONG) + 1.55, astern + 0.25);
  add('iron', spar(vec(0, sheer(LONG), astern), lantern.clone().add(vec(0, -0.3, 0)), 0.045, 0.035, 5), aft);
  add('glow', new THREE.CylinderGeometry(0.2, 0.16, 0.46, 6).translate(lantern.x, lantern.y, lantern.z), aft);
  add('iron', new THREE.ConeGeometry(0.29, 0.26, 6).translate(lantern.x, lantern.y + 0.36, lantern.z), aft);
  add('iron', new THREE.CylinderGeometry(0.19, 0.19, 0.05, 6).translate(lantern.x, lantern.y - 0.26, lantern.z), aft);
  for (let i = 0; i < 6; i++) add('iron', new THREE.BoxGeometry(0.025, 0.46, 0.025).translate(lantern.x + Math.sin(i * 1.047) * 0.19, lantern.y, lantern.z + Math.cos(i * 1.047) * 0.19), aft);
  add('timber', new THREE.BoxGeometry(0.16, 3.9, 1.2).translate(0, 1.85, 0.62).rotateY(0.28).translate(0, 0, astern + 0.12), aft);

  // --- The bow: the bowsprit, and under it the figurehead, a heron with its wings swept back along her bows. ---
  const stemHead = vec(0, sheer(0) + 0.2, -MID - 0.1);
  const spritEnd = vec(0, stemHead.y + 3.3, -MID - 7.4);
  add('spar', spar(vec(0, stemHead.y - 0.9, -MID + 2.6), spritEnd, 0.25, 0.13), fore);
  add('timber', new THREE.BoxGeometry(0.5, 0.14, 0.5).translate(0, stemHead.y + 0.25, -MID - 0.5), fore);
  // The bird leans out from the head of the stem, its neck in a bend and its bill ahead of it, as a heron flies.
  const breast = vec(0, sheer(0) - 0.78, -MID - 0.66);
  add('plumage', new THREE.SphereGeometry(0.44, 7, 6).scale(0.78, 0.95, 1.5).rotateX(0.5).translate(breast.x, breast.y, breast.z), fore);
  const neck = [[0.4, -0.42, 0.24], [0.92, -0.78, 0.19], [1.24, -1.12, 0.15], [1.26, -1.56, 0.125], [1.14, -1.9, 0.12]].map(([y, z, thick]) => [0, breast.y + y, breast.z + z, thick]);
  add('plumage', sweep(neck, 6), fore);
  const head = vec(0, breast.y + 1.1, breast.z - 2.06);
  add('plumage', new THREE.SphereGeometry(0.2, 6, 5).scale(0.8, 0.82, 1.45).translate(head.x, head.y, head.z), fore);
  add('gilt', new THREE.ConeGeometry(0.085, 1.15, 5).rotateX(-Math.PI / 2 - 0.12).translate(head.x, head.y - 0.1, head.z - 0.8), fore);
  // The black plume a heron wears behind its eye, and its eyes.
  add('slate', new THREE.ConeGeometry(0.05, 0.9, 4).rotateX(Math.PI / 2 + 0.25).translate(head.x, head.y + 0.2, head.z + 0.5), fore);
  for (const hand of [-1, 1]) add('iron', new THREE.SphereGeometry(0.04, 5, 4).translate(head.x + hand * 0.145, head.y + 0.03, head.z - 0.14), fore);
  // Each wing: one board cut to a wing's shape, its long feathers at the tip, laid back along her bow.
  const wing = new THREE.Shape([[0, 0.28], [0.7, 0.56], [1.6, 0.64], [2.5, 0.52], [3.15, 0.44], [2.72, 0.26], [3.02, 0.1], [2.56, 0], [2.8, -0.2], [2.3, -0.2], [2.42, -0.44], [1.9, -0.38], [1.2, -0.42], [0.5, -0.36], [0, -0.26]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const hand of [-1, 1]) {
    const tip = section(2.3)[GIRTH];
    const lies = new THREE.Quaternion().setFromUnitVectors(vec(1, 0, 0), vec(hand * (tip.x + 0.28), tip.y + 0.15 - breast.y, 2.3 - MID - breast.z).sub(vec(hand * 0.3, 0.2, 0.1)).normalize());
    add('slate', new THREE.ExtrudeGeometry(wing, { depth: 0.08, bevelEnabled: false }).translate(0, 0, -0.04).applyQuaternion(lies).translate(hand * 0.3, breast.y + 0.2, breast.z + 0.1), fore);
  }

  // --- The mainmast: still standing in the fore part, with its top, its yards askew and what is left of two sails. ---
  const mainZ = MASTS.main - MID;
  const top = vec(0, 13.1, mainZ);
  const mastHead = vec(0, 19.3, mainZ + 0.25);
  add('spar', spar(vec(0, 0.4, mainZ), vec(0, 13.6, mainZ), 0.36, 0.27, 9), fore);
  add('spar', spar(vec(0, 12.3, mainZ + 0.25), mastHead, 0.21, 0.12), fore);
  /** A mast's top: a round platform with a rail on posts, its floor at `at`, standing along `up`. */
  const crowsNest = (at: THREE.Vector3, up: THREE.Vector3, part?: { matrix: THREE.Matrix4 }): void => {
    const stands = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(vec(0, 1, 0), up)).setPosition(at);
    add('planks', new THREE.CylinderGeometry(1.15, 0.95, 0.14, 9).applyMatrix4(stands), part);
    add('timber', new THREE.TorusGeometry(1.12, 0.045, 4, 9).rotateX(Math.PI / 2).translate(0, 0.7, 0).applyMatrix4(stands), part);
    for (let i = 0; i < 9; i++) add('timber', new THREE.BoxGeometry(0.06, 0.7, 0.06).translate(Math.sin(i * 0.698) * 1.12, 0.38, Math.cos(i * 0.698) * 1.12).applyMatrix4(stands), part);
  };
  crowsNest(top.clone().add(vec(0, 0, 0.1)), vec(0, 1, 0), fore);
  // The mast's head is splintered where the rest went.
  for (let i = 0; i < 3; i++) add('spar', new THREE.ConeGeometry(0.05, 0.5 + i * 0.16, 4).translate(mastHead.x + (i - 1) * 0.06, mastHead.y + 0.2, mastHead.z + (i % 2) * 0.05), fore);
  const yard = (middle: THREE.Vector3, long: number, tilt: number, swing: number, thick: number, part: { matrix: THREE.Matrix4 }): THREE.Vector3 => {
    const across = vec(Math.cos(tilt) * Math.cos(swing), Math.sin(tilt), Math.cos(tilt) * Math.sin(swing));
    for (const hand of [-1, 1]) add('spar', spar(middle, middle.clone().addScaledVector(across, hand * long / 2), thick, thick * 0.5, 6), part);
    return across;
  };
  const mainYardAt = vec(0, 10.7, mainZ - 0.42);
  const mainYard = yard(mainYardAt, 10.4, 0.2, 0.32, 0.17, fore);
  const topYardAt = vec(0, 16.5, mainZ - 0.05);
  const topYard = yard(topYardAt, 6.6, -0.14, 0.1, 0.12, fore);
  const sails: THREE.BufferGeometry[] = [];
  const hang = (part: { matrix: THREE.Matrix4; down: THREE.Vector3 }, at: THREE.Vector3, across: THREE.Vector3, wide: number, long: number, belly: number, window: [number, number]): void => {
    sails.push(rag(at.clone().addScaledVector(part.down, 0.14), across, part.down, wide, long, belly, window, roll).applyMatrix4(part.matrix));
  };
  hang(fore, mainYardAt.clone().addScaledVector(mainYard, -3.2), mainYard, 3.2, 6.2, 0.9, [0.02, 0.3]);
  hang(fore, mainYardAt.clone().addScaledVector(mainYard, 0.5), mainYard, 2.4, 3.4, 0.5, [0.3, 0.5]);
  hang(fore, mainYardAt.clone().addScaledVector(mainYard, 3.6), mainYard, 2.6, 5.4, 0.8, [0.1, 0.36]);
  hang(fore, topYardAt, topYard, 6.2, 5.2, 1.3, [0.52, 0.98]);
  // A long pennant at the masthead, streaming aft.
  const stream = vec(0.25, 0.1, 1).normalize();
  sails.push(rag(mastHead.clone().addScaledVector(stream, 0.05), fore.down.clone().multiplyScalar(-1), stream, 0.6, 4.2, 0.35, [0.56, 0.66], roll).applyMatrix4(fore.matrix));
  // Shrouds from the top down to her sides, with ratlines on the high side; on the low side two have parted and hang.
  const channel = (s: number, hand: number): THREE.Vector3 => { const rail = section(s)[GIRTH]; return vec(rail.x * hand, rail.y, s - MID); };
  const shrouds = (hand: number, stations: number[], steps: boolean): void => {
    const feet = stations.map((s) => channel(s, hand));
    const heads = feet.map((_foot, i) => vec(hand * 0.95, top.y - 0.05, top.z + 0.1 + (i - 1.5) * 0.18));
    feet.forEach((foot, i) => add('rope', rope(heads[i], foot, fore.down), fore));
    if (!steps) return;
    for (let t = 0.14; t < 0.94; t += 0.065) for (let i = 0; i < feet.length - 1; i++) add('rope', rope(heads[i].clone().lerp(feet[i], t), heads[i + 1].clone().lerp(feet[i + 1], t), fore.down, 0, 0.018), fore);
  };
  shrouds(1, [14.2, 14.9, 15.6, 16.2], true);
  shrouds(-1, [14.2, 14.9], true);
  for (const [off, long] of [[0.3, 6.5], [0.55, 4.2]]) add('rope', rope(vec(-0.95, top.y, top.z + off), vec(-0.95, top.y, top.z + off).addScaledVector(fore.down, long), fore.down), fore);
  // Stays: from the masthead to the bowsprit's end, from the top to the foremast's stump, and one back to the rail.
  add('rope', rope(mastHead.clone().add(vec(0, -0.5, 0)), spritEnd.clone().add(vec(0, -0.1, 0.3)), fore.down, 0.7), fore);
  add('rope', rope(top.clone().add(vec(0, -0.4, -0.3)), vec(0, 8.4, MASTS.fore - MID), fore.down, 0.5), fore);
  add('rope', rope(mastHead.clone().add(vec(0.1, -0.8, 0)), channel(16.2, 1), fore.down, 0.3), fore);
  // Braces from the main yard's low end, hanging to the sand.
  add('rope', rope(mainYardAt.clone().addScaledVector(mainYard, -5), mainYardAt.clone().addScaledVector(mainYard, -5).addScaledVector(fore.down, 7.5), fore.down), fore);
  add('rope', rope(topYardAt.clone().addScaledVector(topYard, -3.2), mainYardAt.clone().addScaledVector(mainYard, -4.6), fore.down, 0.6), fore);

  // --- The foremast: a splintered stump on the forecastle. The rest went over the port side and lies down to the sand. ---
  const foreZ = MASTS.fore - MID;
  add('spar', spar(vec(0, DECKS.fore.y - 1.5, foreZ), vec(0, 8.5, foreZ), 0.32, 0.29, 8), fore);
  for (let i = 0; i < 4; i++) add('spar', new THREE.ConeGeometry(0.08, 0.5 + (i % 3) * 0.3, 4).translate(Math.sin(i * 1.6) * 0.15, 8.6 + (i % 3) * 0.12, foreZ + Math.cos(i * 1.6) * 0.15), fore);
  const butt = vec(...FALLEN.rail).add(vec(0, 0, -MID)).applyMatrix4(fore.matrix);
  const fallenHead = vec(FALLEN.head[0], floor(...FALLEN.head) + 0.22, FALLEN.head[1]);
  const fallenAlong = fallenHead.clone().sub(butt).normalize();
  const fallenFoot = butt.clone().addScaledVector(fallenAlong, -1.9);
  add('spar', spar(fallenFoot, fallenHead, 0.29, 0.2, 8));
  for (let i = 0; i < 3; i++) {
    const tip = fallenFoot.clone().addScaledVector(fallenAlong, -0.25).add(vec((i - 1) * 0.08, (i % 2) * 0.07, 0));
    add('spar', new THREE.ConeGeometry(0.07, 0.6, 4).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(vec(0, 1, 0), fallenAlong.clone().negate())).translate(tip.x, tip.y, tip.z));
  }
  // Its top is still on it, and its yard lies across it with a rag of sail trailing in the sand.
  const fallenTop = butt.clone().lerp(fallenHead, 0.62);
  crowsNest(fallenTop, fallenAlong);
  const side = vec(0, 1, 0).cross(fallenAlong).normalize();
  const fallenYardAt = butt.clone().lerp(fallenHead, 0.4).add(vec(0, 0.3, 0));
  const fallenYard = side.clone().multiplyScalar(0.94).add(vec(0, -0.2, 0)).add(fallenAlong.clone().multiplyScalar(0.2)).normalize();
  for (const hand of [-1, 1]) add('spar', spar(fallenYardAt, fallenYardAt.clone().addScaledVector(fallenYard, hand * 3.4), 0.13, 0.07, 6));
  sails.push(rag(fallenYardAt.clone().addScaledVector(fallenYard, -1.4), fallenYard, vec(0, -1, 0), 3.4, Math.max(fallenYardAt.y - floor(fallenYardAt.x, fallenYardAt.z) - 0.6, 1.2), 0.3, [0.04, 0.4], roll));
  add('rope', rope(fallenTop, vec(fallenTop.x + side.x * 2.4, floor(fallenTop.x + side.x * 2.4, fallenTop.z + side.z * 2.4) + 0.04, fallenTop.z + side.z * 2.4), vec(0, -1, 0), 0.5));

  // --- The mizzen: broken off above the quarterdeck, a gaff still hanging from it with a strip of its sail. ---
  const mizzenZ = MASTS.mizzen - MID;
  const mizzenHead = vec(0, 12.6, mizzenZ);
  add('spar', spar(vec(0, DECKS.quarter.y - 2, mizzenZ), mizzenHead, 0.27, 0.2, 8), aft);
  for (let i = 0; i < 4; i++) add('spar', new THREE.ConeGeometry(0.06, 0.5 + (i % 2) * 0.35, 4).translate(Math.sin(i * 1.6) * 0.1, mizzenHead.y + 0.2, mizzenZ + Math.cos(i * 1.6) * 0.1), aft);
  const gaffAt = vec(0, 11.3, mizzenZ + 0.3);
  const gaff = vec(0.1, 0.34, 1).normalize();
  add('spar', spar(gaffAt, gaffAt.clone().addScaledVector(gaff, 4.6), 0.12, 0.07, 6), aft);
  hang(aft, gaffAt.clone().addScaledVector(gaff, 2.5), gaff, 3.6, 4.6, 0.6, [0.12, 0.46]);
  add('rope', rope(mizzenHead, gaffAt.clone().addScaledVector(gaff, 4.4), aft.down, 0.2), aft);
  add('rope', rope(mizzenHead.clone().add(vec(0, -0.3, 0)), vec(-widthAt(26.4, sheer(26.4)), sheer(26.4), 26.4 - MID), aft.down, 0.3), aft);
  add('rope', rope(mizzenHead.clone().add(vec(0, -0.3, 0)), vec(widthAt(26.4, sheer(26.4)), sheer(26.4), 26.4 - MID), aft.down, 0.3), aft);

  // --- What stands on her decks: the main hatch, a gun slid down against the low side, the windlass, the wheel. ---
  const hatch = 11 - MID;
  add('timber', new THREE.BoxGeometry(2.3, 0.3, 2.1).translate(0, DECKS.waist.y + 0.2, hatch), fore);
  add('glass', new THREE.BoxGeometry(2.0, 0.06, 1.8).translate(0, DECKS.waist.y + 0.36, hatch), fore);
  const gun = (at: THREE.Vector3, turn: THREE.Euler, part?: { matrix: THREE.Matrix4 }): void => {
    const barrel = new THREE.CylinderGeometry(0.13, 0.19, 1.9, 8).rotateZ(Math.PI / 2);
    const carriage = new THREE.BoxGeometry(1.1, 0.34, 0.66).translate(0.25, -0.26, 0);
    const wheels = [[-0.1, 0.38], [0.6, 0.38], [-0.1, -0.38], [0.6, -0.38]].map(([x, z]) => new THREE.CylinderGeometry(0.2, 0.2, 0.09, 8).rotateX(Math.PI / 2).translate(x, -0.36, z));
    const set = new THREE.Matrix4().makeRotationFromEuler(turn).setPosition(at);
    add('iron', barrel.applyMatrix4(set), part);
    for (const piece of [carriage, ...wheels]) add('timber', piece.applyMatrix4(set), part);
  };
  gun(vec(-widthAt(12.6, DECKS.waist.y + 0.6) + 0.9, DECKS.waist.y + 0.62, 12.6 - MID), new THREE.Euler(0, 0.35, 0.08), fore);
  add('timber', new THREE.CylinderGeometry(0.3, 0.3, 2.2, 8).rotateZ(Math.PI / 2).translate(0, DECKS.fore.y + 0.5, 3.6 - MID), fore);
  for (const hand of [-1, 1]) add('timber', new THREE.BoxGeometry(0.18, 0.9, 0.5).translate(hand * 1.2, DECKS.fore.y + 0.45, 3.6 - MID), fore);
  const wheelAt = vec(0, DECKS.quarter.y + 1.0, 24.9 - MID);
  add('timber', new THREE.TorusGeometry(0.55, 0.055, 5, 12).translate(wheelAt.x, wheelAt.y, wheelAt.z), aft);
  for (let i = 0; i < 4; i++) add('timber', new THREE.BoxGeometry(1.36, 0.05, 0.05).rotateZ((i * Math.PI) / 4).translate(wheelAt.x, wheelAt.y, wheelAt.z), aft);
  add('timber', new THREE.BoxGeometry(0.22, 1.0, 0.3).translate(wheelAt.x, wheelAt.y - 0.5, wheelAt.z + 0.2), aft);
  add('timber', new THREE.BoxGeometry(0.5, 0.9, 0.4).translate(0, DECKS.quarter.y + 0.45, 24 - MID), aft);

  // --- What lies about her on the sand: her anchor with its cable up to the bow, a gun, planks, bare ribs where she broke. ---
  const onSand = (x: number, z: number, up = 0): THREE.Vector3 => vec(x, floor(x, z) + up, z);
  const anchorAt = onSand(6, -7.5, 0.16);
  const anchor = mergeGeometries([
    new THREE.CylinderGeometry(0.09, 0.11, 3.0, 6).rotateZ(Math.PI / 2).toNonIndexed(),
    new THREE.BoxGeometry(0.16, 0.16, 2.3).translate(1.3, 0, 0).toNonIndexed(),
    new THREE.TorusGeometry(0.22, 0.05, 5, 10).rotateY(Math.PI / 2).translate(1.66, 0, 0).toNonIndexed(),
    new THREE.TorusGeometry(0.95, 0.1, 5, 10, Math.PI).rotateZ(Math.PI / 2).translate(-1.45, 0, 0).toNonIndexed(),
    ...[-1, 1].map((hand) => new THREE.ConeGeometry(0.26, 0.5, 4).rotateZ(-Math.PI / 2 + hand * 0.6).translate(-1.3, hand * 0.98, 0).toNonIndexed()),
  ]);
  add('iron', anchor.rotateX(0.5).rotateZ(0.12).rotateY(1.2).translate(anchorAt.x, anchorAt.y + 0.3, anchorAt.z));
  const hawse = vec(1.15, sheer(1.4) - 1.3, 1.4 - MID).applyMatrix4(fore.matrix);
  const cable = anchorAt.clone().add(vec(0.6, 0.35, 1.55));
  add('rope', sweep([0, 0.2, 0.45, 0.7, 1].map((t) => { const at = cable.clone().lerp(hawse, t); return [at.x, Math.max(at.y - 2.6 * 4 * t * (1 - t) * (1 - t), floor(at.x, at.z) + 0.07), at.z, 0.07]; }), 5));
  gun(onSand(-7.2, -1, 0.3), new THREE.Euler(0.1, 2.2, -0.42));
  for (const [x, z, long, turn, tip] of [[-6.6, 1.8, 2.6, 0.4, 0.05], [-4.2, 3.3, 1.9, 1.7, 0.22], [2.8, 2.2, 3.1, 2.4, -0.1], [-8.4, -9.5, 2.2, 0.9, 0.04], [4.2, -6.4, 2.8, 2.9, 0.07], [-2.6, 4.8, 3.4, 0.2, 0.3], [6.2, 4.4, 2.0, 1.1, 0.1]]) {
    const at = onSand(x, z, 0.07);
    add('planks', new THREE.BoxGeometry(long, 0.07, 0.3).rotateZ(tip).rotateY(turn).translate(at.x, at.y + Math.abs(Math.sin(tip)) * long * 0.5, at.z));
  }
  for (const [x, z, high, lean, turn] of [[-2.9, 1.7, 2.6, 0.3, 0.2], [-2.5, 2.8, 1.7, 0.45, 0.1], [2.2, 1.5, 3.1, -0.25, -0.1], [2.5, 2.7, 2.0, -0.4, 0.3]]) {
    const at = onSand(x, z, -0.4);
    add('timber', timber([[0, 0, 0], [Math.sin(lean) * high * 0.45, high * 0.5, 0], [Math.sin(lean) * high * 1.25, high, 0]], 0.13).rotateY(turn).translate(at.x, at.y, at.z));
  }

  // --- Rings on the ground: where each part stands in a walker's way, up to head height. ---
  const rings: Wreck['rings'] = [];
  const ringed = (x: number, z: number, r: number): void => { const [ix, iz] = wreckSpot(x, z); rings.push({ x: ix, z: iz, r }); };
  for (const [from, to, part] of [[1.5, BROKEN.fore, fore], [BROKEN.aft, LONG, aft]] as const) {
    for (let s = from; s <= to + 0.01; s += (to - from) / Math.ceil((to - from) / 2.2)) {
      let [least, most, z, n] = [Infinity, -Infinity, 0, 0];
      for (const point of section(Math.min(s, LONG), 12)) for (const hand of [-1, 1]) {
        const at = vec(point.x * hand, point.y, s - MID).applyMatrix4(part.matrix);
        if (at.y > floor(at.x, at.z) + 2.3) continue;
        [least, most, z, n] = [Math.min(least, at.x), Math.max(most, at.x), z + at.z, n + 1];
      }
      if (n > 1) ringed((least + most) / 2, z / n, (most - least) / 2 + 0.35);
    }
  }
  ringed(-0.4, 2.2, 3.2);
  for (let t = 0.45; t <= 1; t += 0.11) {
    const at = butt.clone().lerp(fallenHead, t);
    if (at.y < floor(at.x, at.z) + 1.9) ringed(at.x, at.z, 0.55);
  }
  ringed(anchorAt.x, anchorAt.z, 1.1);
  ringed(-7.2, -1, 0.8);

  // --- Together: the solid parts as one mesh a material, the sails beside them, the lantern's light. ---
  const hull = parts.build();
  const group = new THREE.Group();
  group.add(hull, new THREE.Mesh(mergeGeometries(sails.map((sail) => { const flat = sail.toNonIndexed(); flat.deleteAttribute('color'); return flat; })), canvas));
  const light = new THREE.PointLight('#ffc37a', 14, 20, 2);
  light.position.copy(lantern).applyMatrix4(aft.matrix);
  group.add(light, fire.group, ember);
  const barrels = ([[-7.8, 3.6, 0], [-8.6, 2.5, 0.8], [4.8, -10.5, 2.1], [-5.2, -11.6, 0]] as const).map(([x, z, lying]): Wreck['barrels'][number] => [...wreckSpot(x, z), lying]);
  return {
    group,
    hull,
    rings,
    barrels,
    tick(time) {
      wind.value = time;
      // The fire inside her is small and never still.
      fire.tick(time);
      ember.intensity = 4.5 * (0.8 + 0.12 * Math.sin(time * 9.7) + 0.08 * Math.sin(time * 17.3 + 1) + 0.06 * Math.sin(time * 4.1));
    },
  };
}
