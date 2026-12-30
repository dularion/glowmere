import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './textures.ts';
import { seeded } from './townparts.ts';

/**
 * A haystack as farm country builds it (Antonia, 2026-12-30, of the plain yellow half balls that stood in the
 * fields: "make these prettier"): hay laid in layers round a pole into the shape of a beehive, each layer hanging
 * over the one below with a ragged hem, loose hay round its foot, the pole's end standing out of the top, and two
 * ropes thrown over it with a stone at each end against the wind. Some have a hay fork leaning in them.
 *
 * One mesh of hay (a painted picture of straw whose lower part ends in single stalks, so every hem is ragged) and
 * one of wood, rope and stone with a colour at each corner. No two are alike: size, lean and the hems go by the seed.
 */

/** How much of the straw picture, from its top, is closed straw; below that it frays out into single stalks. */
const CLOSED = 0.6;

let straw: THREE.MeshStandardMaterial | undefined;
let rest: THREE.MeshStandardMaterial | undefined;

/** Straw combed downwards: closed above, ending in single stalks below. It repeats sideways only. */
function strawTexture(): THREE.CanvasTexture {
  const size = 256, edge = size * CLOSED;
  const picture = paint(size, 'transparent', (pen, rand) => {
    const tones = ['#f0dc96', '#e6cd7c', '#d9bb62', '#cba94f', '#b99440', '#a27f36', '#c9bf78'];
    pen.fillStyle = '#c4a24c';
    pen.fillRect(0, 0, size, edge);
    pen.lineCap = 'round';
    // A stalk is drawn three times, a picture's width apart, so the straw carries on round the stack.
    const stalk = (x: number, from: number, long: number, wide: number, tone: string): void => {
      const lean = (rand() - 0.5) * 12, bend = (rand() - 0.5) * 8;
      pen.strokeStyle = tone;
      pen.lineWidth = wide;
      for (const shift of [-size, 0, size]) {
        pen.beginPath();
        pen.moveTo(x + shift, from);
        pen.quadraticCurveTo(x + shift + bend, from + long / 2, x + shift + lean, from + long);
        pen.stroke();
      }
    };
    // Shadow between the stalks first, then the stalks themselves, the bright ones last.
    for (let i = 0; i < 160; i++) stalk(rand() * size, rand() * edge - 20, 30 + rand() * 60, 1 + rand() * 1.5, 'rgba(96, 70, 26, 0.55)');
    for (let i = 0; i < 1300; i++) stalk(rand() * size, rand() * (edge + 30) - 50, 46 + rand() * 80, 1 + rand() * 1.7, tones[Math.floor(rand() ** 1.4 * tones.length)]);
    // The hem: stalks that hang out of the closed straw, fewer the further down.
    for (let i = 0; i < 380; i++) {
      const down = rand() ** 1.8;
      stalk(rand() * size, edge - 34 - rand() * 20, 40 + down * (size - edge - 10), 2.2 + rand() * 2.2, tones[Math.floor(rand() * tones.length)]);
    }
  });
  picture.wrapT = THREE.ClampToEdgeWrapping;
  return picture;
}

/** A ring of points round the stack's axis, each row closed; `spot` gives a point and where it lies in the straw picture. */
function band(rows: number, round: number, spot: (row: number, turn: number) => { at: THREE.Vector3; u: number; v: number; tint: number[] }): THREE.BufferGeometry {
  const spots: number[] = [], uv: number[] = [], colours: number[] = [], index: number[] = [];
  for (let row = 0; row < rows; row++) for (let turn = 0; turn <= round; turn++) {
    const { at, u, v, tint } = spot(row, turn);
    spots.push(at.x, at.y, at.z);
    uv.push(u, v);
    colours.push(...tint);
    if (row === rows - 1 || turn === round) continue;
    const a = row * (round + 1) + turn, b = a + round + 1;
    index.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const sheet = new THREE.BufferGeometry();
  sheet.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  sheet.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  sheet.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  sheet.setIndex(index);
  sheet.computeVertexNormals();
  return sheet;
}

/** A solid shape in one colour, for the mesh of wood, rope and stone. */
function coloured(shape: THREE.BufferGeometry, colour: string): THREE.BufferGeometry {
  const flat = shape.index ? shape.toNonIndexed() : shape, tone = new THREE.Color(colour), colours = new Float32Array(flat.attributes.position.count * 3);
  for (let i = 0; i < colours.length; i += 3) colours.set([tone.r, tone.g, tone.b], i);
  flat.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  flat.deleteAttribute('uv');
  return flat;
}

/** The stack's outline at rest: height and half width, from under the ground to the peak. */
const OUTLINE: [high: number, wide: number][] = [[-0.35, 1.3], [0.05, 1.34], [0.4, 1.46], [0.85, 1.52], [1.25, 1.42], [1.6, 1.16], [1.9, 0.8], [2.12, 0.42], [2.26, 0.12]];
/** Where one layer of hay ends and the next begins. */
const LAYERS = [0.5, 1.02, 1.5, 1.9];

/** One haystack, standing on its middle; `blocks` is how wide it stands in a walker's way. */
export function hayrick(seed = 1): { group: THREE.Group; blocks: number } {
  const rand = seeded(seed * 7 + 3), group = new THREE.Group();
  const big = 0.9 + rand() * 0.22, tall = 0.94 + rand() * 0.2, round = 16;
  const [swellA, swellB, leanTo, lean] = [rand() * 6.28, rand() * 6.28, rand() * 6.28, 0.05 + rand() * 0.16];
  const top = OUTLINE[OUTLINE.length - 1][0] * tall * big;
  /** How wide the stack is at a height, by the way round: it bulges and sags as a heap does. */
  const wideAt = (high: number, angle: number): number => {
    let i = 1;
    while (i < OUTLINE.length - 1 && OUTLINE[i][0] * tall * big < high) i++;
    const [a, b] = [OUTLINE[i - 1], OUTLINE[i]], t = Math.min(Math.max((high - a[0] * tall * big) / ((b[0] - a[0]) * tall * big), 0), 1);
    const soft = t * t * (3 - 2 * t);
    return (a[1] + (b[1] - a[1]) * soft) * big * (1 + 0.055 * Math.sin(2 * angle + swellA) + 0.04 * Math.sin(3 * angle + swellB));
  };
  /** A point of the stack's skin, `out` further out than the hay itself; the top leans a little to one side. */
  const skin = (high: number, angle: number, out = 0): THREE.Vector3 => {
    const r = wideAt(high, angle) + out, off = lean * Math.max(high / top, 0) ** 2;
    return new THREE.Vector3(Math.sin(angle) * r + Math.sin(leanTo) * off, high, Math.cos(angle) * r + Math.cos(leanTo) * off);
  };
  const edges = [-0.35 * big, ...LAYERS.map((high) => high * tall * big), top];
  const hay: THREE.BufferGeometry[] = [];
  // The layers themselves: the straw runs down each, darker under the hem of the one above and paler towards the sun.
  for (let layer = 0; layer < edges.length - 1; layer++) {
    const [foot, head] = [edges[layer], edges[layer + 1]], rows = layer === edges.length - 2 ? 4 : 3, turnBy = rand();
    const sun = 0.86 + 0.07 * layer, warm = layer % 2 ? [1, 0.97, 0.9] : [1, 1, 1];
    hay.push(band(rows, round, (row, turn) => {
      const t = row / (rows - 1), angle = (turn / round) * Math.PI * 2, shade = sun * (0.7 + 0.3 * (1 - t) ** 0.7 + (layer === 0 ? -0.12 * (1 - t) : 0));
      return { at: skin(foot + (head - foot) * t, angle), u: turnBy + (turn / round) * 5, v: CLOSED + 0.06 + (1 - CLOSED - 0.08) * (1 - t), tint: warm.map((part) => part * shade) };
    }));
  }
  // The hems: each layer hangs out over the one below, and ends in single stalks of uneven length.
  for (let layer = 1; layer < edges.length - 1; layer++) {
    const from = edges[layer], turnBy = rand(), sun = 0.9 + 0.07 * layer, drops = Array.from({ length: round }, () => 0.26 + rand() * 0.2);
    hay.push(band(2, round, (row, turn) => {
      const angle = (turn / round) * Math.PI * 2, drop = drops[turn % round] * big;
      return row === 0
        ? { at: skin(from + 0.1 * big, angle, 0.012), u: turnBy + (turn / round) * 5, v: CLOSED + 0.14, tint: [sun, sun, sun] }
        : { at: skin(from - drop, angle, 0.05 + drop * 0.42), u: turnBy + (turn / round) * 5 + 0.03, v: 0.02, tint: [sun * 0.97, sun * 0.95, sun * 0.9] };
    }));
  }
  // Loose hay round the foot, trodden flat on the ground.
  const strewn = Array.from({ length: round }, () => 0.28 + rand() ** 1.5 * 0.62), turnBy = rand();
  hay.push(band(2, round, (row, turn) => {
    const angle = (turn / round) * Math.PI * 2;
    return row === 0
      ? { at: skin(0.3 * big, angle, 0.01), u: turnBy + (turn / round) * 4, v: CLOSED + 0.1, tint: [0.78, 0.76, 0.7] }
      : { at: skin(-0.04, angle, strewn[turn % round] * big), u: turnBy + (turn / round) * 4 + 0.05, v: 0.03, tint: [0.84, 0.8, 0.7] };
  }));
  // A tuft round the pole where the last layer is tied off: stalks that stand up out of the top.
  const peak = new THREE.Vector3(Math.sin(leanTo) * lean, top, Math.cos(leanTo) * lean);
  hay.push(band(2, 8, (row, turn) => {
    const angle = (turn / 8) * Math.PI * 2;
    return row === 0
      ? { at: skin(top - 0.2 * big, angle, 0.03), u: turn / 8, v: CLOSED + 0.12, tint: [1, 0.98, 0.92] }
      : { at: peak.clone().add(new THREE.Vector3(Math.sin(angle) * 0.12, 0.24 * big, Math.cos(angle) * 0.12)), u: turn / 8 + 0.04, v: 0.05, tint: [1.06, 1.03, 0.95] };
  }));
  straw ??= new THREE.MeshStandardMaterial({ map: strawTexture(), vertexColors: true, roughness: 1, alphaTest: 0.42, side: THREE.DoubleSide });
  const stack = new THREE.Mesh(mergeGeometries(hay), straw);
  stack.castShadow = true;
  group.add(stack);

  // The pole the hay is laid round, its end standing out of the top; it leans as the stack leans.
  const things: THREE.BufferGeometry[] = [], tilt = lean * 0.6;
  things.push(coloured(new THREE.CylinderGeometry(0.035, 0.05, 1.5 * big, 6).rotateZ(-Math.sin(leanTo) * tilt).rotateX(Math.cos(leanTo) * tilt).translate(peak.x, top - 0.2 * big, peak.z), '#5c4332'));
  // Two ropes thrown over the top, crosswise, each held down by a stone at either end.
  const first = rand() * Math.PI;
  for (const turn of [first, first + Math.PI / 2 + (rand() - 0.5) * 0.7]) {
    const way: THREE.Vector3[] = [], feet = [0.72 + rand() * 0.2, 0.72 + rand() * 0.2].map((high) => high * big * tall);
    // The rope passes beside the pole, not through it.
    const beside = new THREE.Vector3(Math.cos(turn), 0, -Math.sin(turn)).multiplyScalar(0.075);
    for (let i = 0; i <= 12; i++) {
      // From low on one side, over the top, to low on the other.
      const t = i / 12, half = t < 0.5 ? 0 : 1, up = half ? (1 - t) * 2 : t * 2;
      way.push(skin(feet[half] + (top - 0.06 - feet[half]) * (1 - (1 - up) ** 1.6), turn + half * Math.PI, 0.03 + 0.07 * (1 - up)).addScaledVector(beside, up ** 3));
    }
    for (const half of [0, 1]) {
      const hung = skin(feet[half] - 0.26, turn + half * Math.PI, 0.17), stone = new THREE.DodecahedronGeometry(0.1 + rand() * 0.04, 0);
      if (half) way.push(hung); else way.unshift(hung);
      things.push(coloured(stone.scale(1, 0.8 + rand() * 0.3, 1).rotateY(rand() * 3).translate(hung.x, hung.y - 0.08, hung.z), rand() < 0.5 ? '#8f8b83' : '#7d7a76'));
    }
    things.push(coloured(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(way, false, 'catmullrom', 0.3), 22, 0.018, 4), '#8e7648'));
  }
  // A hay fork left leaning in the stack, at every other one.
  if (rand() < 0.5) {
    const side = rand() * 6.28, foot = skin(0, side, 0.75), along = skin(1.15 * big, side, 0.06).sub(foot), long = along.length();
    const placed = new THREE.Matrix4().compose(foot, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize()), new THREE.Vector3(1, 1, 1));
    things.push(coloured(new THREE.CylinderGeometry(0.02, 0.024, long, 5).translate(0, long / 2, 0).applyMatrix4(placed), '#6b5038'));
    things.push(coloured(new THREE.BoxGeometry(0.2, 0.025, 0.025).translate(0, long, 0).applyMatrix4(placed), '#4a4640'));
    for (const x of [-0.08, 0, 0.08]) things.push(coloured(new THREE.CylinderGeometry(0.008, 0.012, 0.34, 4).translate(x, long + 0.16, 0).applyMatrix4(placed), '#4a4640'));
  }
  rest ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
  const gear = new THREE.Mesh(mergeGeometries(things), rest);
  gear.castShadow = true;
  group.add(gear);
  group.rotation.y = rand() * 6.28;
  return { group, blocks: 1.5 * big };
}
