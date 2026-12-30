import * as THREE from 'three';
import { Parts } from './townparts.ts';

/**
 * What makes Pirate Cove a cove and not a meadow by the water (Antonia, 2026-12-29: "add more love to the beach
 * area", then the loading picture: "make piratecove look more like this"): sand with the wind's ripples in it, a
 * sea that is pale turquoise over the sand and dark further out, surf that runs up the beach, plank houses on
 * posts with lit windows under shingle roofs, lantern posts, and what a harbour leaves lying about. `src/isle.ts`
 * places all of it; nothing here knows where the island lies.
 */

const seeded = (seed: number): (() => number) => {
  let state = seed;
  return () => ((state = (state * 16807) % 2147483647) - 1) / 2147483646;
};
const smooth = (from: number, to: number, x: number): number => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

type Pen = CanvasRenderingContext2D;
/** A square picture that repeats, painted once. */
function painted(size: number, base: string | null, draw: (pen: Pen, rand: () => number) => void, seed = 11): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const pen = canvas.getContext('2d');
  if (pen) {
    if (base) {
      pen.fillStyle = base;
      pen.fillRect(0, 0, size, size);
    }
    draw(pen, seeded(seed));
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
/** Runs a stroke nine times, shifted by the tile's size, so it carries on across the edges. */
const wrapped = (size: number, stroke: (dx: number, dy: number) => void): void => {
  for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) stroke(dx, dy);
};

/** Sand: fine grains, pale and dark blots, and the long low ripples the wind leaves. One tile is laid over some six metres. */
export function sandTexture(): THREE.CanvasTexture {
  const size = 512;
  return painted(size, '#efe6d2', (pen, rand) => {
    for (let i = 0; i < 46; i++) {
      const [x, y, r] = [rand() * size, rand() * size, 50 + rand() * 90];
      const tone = rand() < 0.5 ? '176, 150, 112' : '255, 250, 232';
      wrapped(size, (dx, dy) => {
        const blot = pen.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        blot.addColorStop(0, `rgba(${tone}, 0.2)`);
        blot.addColorStop(1, `rgba(${tone}, 0)`);
        pen.fillStyle = blot;
        pen.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      });
    }
    // Ripples: long shallow waves, each with a dark foot and a pale crest, none quite parallel to the next.
    pen.lineCap = 'round';
    for (let i = 0; i < 15; i++) {
      const y = (i / 15) * size + (rand() - 0.5) * 16;
      // Each ripple swings once or twice across the tile (whole turns, so it meets itself at the edge), with a smaller one riding on it.
      const [swing, phase, turns] = [4 + rand() * 6, rand() * 6.28, 1 + Math.floor(rand() * 2)];
      const run = (x: number): number => Math.sin((x / size) * 6.28 * turns + phase) * swing + Math.sin((x / size) * 6.28 * (turns + 2) + phase * 1.7) * swing * 0.3;
      for (const [shift, ink, wide] of [[0, 'rgba(140, 112, 78, 0.11)', 5], [-4.5, 'rgba(255, 252, 238, 0.16)', 3.6]] as const) {
        pen.strokeStyle = ink;
        pen.lineWidth = wide;
        wrapped(size, (dx, dy) => {
          pen.beginPath();
          for (let x = -8; x <= size + 8; x += 8) pen[x < 0 ? 'moveTo' : 'lineTo'](x + dx, y + shift + dy + run(x));
          pen.stroke();
        });
      }
    }
    // Grains, and a few small stones and bits of shell.
    for (let i = 0; i < 5200; i++) {
      pen.fillStyle = rand() < 0.55 ? `rgba(120, 96, 66, ${0.1 + rand() * 0.22})` : `rgba(255, 255, 246, ${0.2 + rand() * 0.3})`;
      pen.fillRect(rand() * size, rand() * size, 1 + rand() * 1.4, 1 + rand() * 1.4);
    }
    for (let i = 0; i < 44; i++) {
      pen.fillStyle = rand() < 0.5 ? 'rgba(96, 84, 72, 0.5)' : 'rgba(250, 240, 226, 0.75)';
      pen.beginPath();
      pen.ellipse(rand() * size, rand() * size, 1.6 + rand() * 2.2, 1.2 + rand() * 1.4, rand() * 3, 0, 6.3);
      pen.fill();
    }
  }, 31);
}

/**
 * Surf, seen from above: lines of foam that lie across the picture, broken and lacy, each trailing bubbles on the
 * side it came from. The picture is see-through where there is no foam. Across it (v) lie `lines` waves.
 */
export function surfTexture(lines = 2): THREE.CanvasTexture {
  const size = 512;
  const texture = painted(size, null, (pen, rand) => {
    pen.lineCap = 'round';
    for (let line = 0; line < lines; line++) {
      const y0 = ((line + 0.5) / lines) * size;
      const [swing, phase] = [10 + rand() * 6, rand() * 6.28];
      const front = (x: number): number => y0 + Math.sin((x / size) * 6.28 * 2 + phase) * swing + Math.sin((x / size) * 6.28 * 5 + phase * 2.1) * swing * 0.35;
      // The thin bright front of the wave, with gaps.
      for (let x = 0; x < size; x += 3) {
        if (Math.sin(x * 0.045 + phase) + Math.sin(x * 0.11 + line) < -1.25) continue;
        pen.strokeStyle = `rgba(255, 255, 255, ${0.85 + rand() * 0.15})`;
        pen.lineWidth = 6 + rand() * 9;
        wrapped(size, (dx, dy) => {
          pen.beginPath();
          pen.moveTo(x + dx, front(x) + dy);
          pen.lineTo(x + 3 + dx, front(x + 3) + dy);
          pen.stroke();
        });
      }
      // Behind it (towards the sea, which is the picture's lower side) a lace of foam that thins out.
      for (let i = 0; i < 760; i++) {
        const x = rand() * size;
        const back = rand() ** 1.6 * (size / lines) * 0.5;
        const r = 2 + rand() * 8 * (1 - back / ((size / lines) * 0.5));
        pen.strokeStyle = `rgba(255, 255, 255, ${(0.8 - back / (size / lines)) * (0.55 + rand() * 0.45)})`;
        pen.lineWidth = 1.6 + rand() * 2.4;
        wrapped(size, (dx, dy) => {
          pen.beginPath();
          pen.arc(x + dx, front(x) + back + dy, r, 0, 6.3);
          pen.stroke();
        });
      }
    }
  }, 57);
  return texture;
}

/** Wooden shingles in rows, weathered: each a little longer or shorter and lighter or darker than the next. */
export function shingleTexture(): THREE.CanvasTexture {
  const size = 256;
  return painted(size, '#8f8a84', (pen, rand) => {
    const rows = 8;
    const high = size / rows;
    for (let row = 0; row < rows; row++) {
      let x = -rand() * 20;
      while (x < size) {
        const wide = 18 + rand() * 16;
        const tone = 108 + Math.floor(rand() * 96);
        pen.fillStyle = `rgb(${tone}, ${tone - 6}, ${tone - 14})`;
        const drop = rand() * 4;
        for (const dx of [0, size]) pen.fillRect(x - dx + 0.5, row * high + drop, wide - 1.5, high);
        x += wide;
      }
      // The shadow each row throws on the one below.
      const shade = pen.createLinearGradient(0, row * high, 0, row * high + high * 0.45);
      shade.addColorStop(0, 'rgba(20, 14, 10, 0.55)');
      shade.addColorStop(1, 'rgba(20, 14, 10, 0)');
      pen.fillStyle = shade;
      pen.fillRect(0, row * high, size, high * 0.45);
    }
    for (let i = 0; i < 260; i++) {
      pen.fillStyle = `rgba(30, 22, 16, ${0.1 + rand() * 0.16})`;
      pen.fillRect(rand() * size, rand() * size, 1, 3 + rand() * 9);
    }
  }, 73);
}

/** Boards laid side by side, as a wall or a deck is planked: seams, grain, a knot here and there, nail heads. The boards run along u. */
export function plankTexture(): THREE.CanvasTexture {
  const size = 256;
  return painted(size, '#a09a92', (pen, rand) => {
    const boards = 6;
    const high = size / boards;
    for (let board = 0; board < boards; board++) {
      const tone = 128 + Math.floor(rand() * 70);
      pen.fillStyle = `rgb(${tone}, ${tone - 4}, ${tone - 10})`;
      pen.fillRect(0, board * high, size, high);
      for (let i = 0; i < 26; i++) {
        const y = board * high + 2 + rand() * (high - 4);
        pen.strokeStyle = rand() < 0.6 ? `rgba(40, 28, 20, ${0.12 + rand() * 0.2})` : 'rgba(255, 248, 236, 0.16)';
        pen.lineWidth = 0.8 + rand() * 1.4;
        const [x, long] = [rand() * size, 30 + rand() * 120];
        for (const dx of [0, size]) {
          pen.beginPath();
          pen.moveTo(x - dx, y);
          pen.quadraticCurveTo(x - dx + long / 2, y + (rand() - 0.5) * 4, x - dx + long, y);
          pen.stroke();
        }
      }
      if (rand() < 0.7) {
        pen.fillStyle = 'rgba(46, 30, 20, 0.6)';
        pen.beginPath();
        pen.ellipse(rand() * size, board * high + high * (0.3 + rand() * 0.4), 5 + rand() * 4, 3 + rand() * 2, 0, 0, 6.3);
        pen.fill();
      }
      // The seam to the next board, and where a board ends against another.
      pen.fillStyle = 'rgba(18, 12, 8, 0.7)';
      pen.fillRect(0, board * high, size, 2.2);
      const joint = rand() * size;
      pen.fillRect(joint, board * high, 2, high);
      pen.fillStyle = 'rgba(20, 14, 10, 0.7)';
      for (const nail of [joint - 6, joint + 8]) pen.fillRect(nail, board * high + high * 0.5 - 1, 2, 2);
    }
  }, 91);
}

/** A point of a shore: where it lies, and the way that leads inland from it, one metre long. */
export interface ShorePoint {
  x: number;
  z: number;
  nx: number;
  nz: number;
  /** How far along the shore it lies from the first point, in metres. */
  along: number;
}

/**
 * Walks round a shore and returns it as points a step apart. `shore` says how far inside the land a spot lies
 * (above nought on land); `start` is a spot near the water's edge. The walk keeps the land on its left and ends
 * where it began.
 */
export function shoreline(shore: (x: number, z: number) => number, start: [number, number], step = 1.5): ShorePoint[] {
  const inland = (x: number, z: number): [number, number] => {
    const e = 0.3;
    const [gx, gz] = [shore(x + e, z) - shore(x - e, z), shore(x, z + e) - shore(x, z - e)];
    const long = Math.hypot(gx, gz) || 1;
    return [gx / long, gz / long];
  };
  const onto = (x: number, z: number): [number, number] => {
    for (let k = 0; k < 6; k++) {
      const [nx, nz] = inland(x, z);
      const off = shore(x, z);
      x -= nx * off;
      z -= nz * off;
    }
    return [x, z];
  };
  let [x, z] = onto(start[0], start[1]);
  const [x0, z0] = [x, z];
  const points: ShorePoint[] = [];
  for (let i = 0; i < 4000; i++) {
    const [nx, nz] = inland(x, z);
    points.push({ x, z, nx, nz, along: i * step });
    [x, z] = onto(x - nz * step, z + nx * step);
    if (i > 20 && Math.hypot(x - x0, z - z0) < step * 0.8) break;
  }
  return points;
}

/**
 * One sheet of sea, wide enough to reach the horizon: pale turquoise and clear where it lies over sand close
 * inshore, dark and closed further out. `shore` is how far inside the nearest land a spot lies (below nought in
 * the water); the sheet is finest between `near` and `far` metres from its middle, where the coasts are.
 * `drift` moves its ripples.
 */
export function seaSheet(level: number, shore: (x: number, z: number) => number, near = 40, far = 236): { mesh: THREE.Mesh; drift(by: number): void } {
  const rings: number[] = [0];
  for (let r = near * 0.34; r < near; r += near * 0.33) rings.push(r);
  for (let r = near; r <= far; r += 4.2) rings.push(r);
  for (const r of [far + 18, far + 50, far + 110, far + 220, far + 400, 900]) rings.push(r);
  const around = 156;
  const spots: number[] = [], uvs: number[] = [], colours: number[] = [], index: number[] = [];
  const [shallow, mid, deep] = [new THREE.Color('#74e2d0'), new THREE.Color('#27a9a5'), new THREE.Color('#136c82')];
  const tint = new THREE.Color();
  for (const r of rings) {
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * Math.PI * 2;
      const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
      spots.push(x, 0, z);
      uvs.push(x / 11, z / 11);
      const out = -shore(x, z);
      tint.copy(shallow).lerp(mid, smooth(0.5, 8, out)).lerp(deep, smooth(8, 40, out));
      // Over the sand the water is clear and the bed shows through it; a few steps out it closes.
      colours.push(tint.r, tint.g, tint.b, 0.5 + 0.44 * smooth(0, 9, out) + 0.06 * smooth(24, 60, out));
    }
  }
  for (let ring = 0; ring < rings.length - 1; ring++) {
    for (let i = 0; i < around; i++) {
      const a = ring * (around + 1) + i;
      const b = a + around + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 4));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(spots.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geometry.setIndex(index);
  const ripples = painted(256, '#808080', (pen, rand) => {
    // Short crests, pale on one side and dark on the other: the bump map of a ruffled sea.
    pen.lineCap = 'round';
    for (let i = 0; i < 420; i++) {
      const [x, y, long] = [rand() * 256, rand() * 256, 8 + rand() * 26];
      for (const [shift, ink] of [[0, 'rgba(255, 255, 255, 0.34)'], [3, 'rgba(0, 0, 0, 0.3)']] as const) {
        pen.strokeStyle = ink;
        pen.lineWidth = 1.6 + rand() * 1.6;
        wrapped(256, (dx, dy) => {
          pen.beginPath();
          pen.moveTo(x + dx, y + shift + dy);
          pen.quadraticCurveTo(x + dx + long / 2, y + shift + dy - 3, x + dx + long, y + shift + dy);
          pen.stroke();
        });
      }
    }
  }, 19);
  ripples.colorSpace = THREE.NoColorSpace;
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.06, transparent: true, depthWrite: false, bumpMap: ripples, bumpScale: 0.7 }));
  mesh.position.y = level;
  mesh.renderOrder = 1;
  return { mesh, drift: (by) => void (ripples.offset.y += by) };
}

/**
 * Surf along a shore: waves of foam that come in from a few steps out, run up the sand and are gone, and a lace of
 * foam that stays at the water's edge. `points` is the shore (`shoreline`), `calm(point)` says where the water lies
 * too sheltered for waves (there only the lace is laid), `ground` gives the height of the sand. `tick` moves it.
 */
export function surf(points: ShorePoint[], level: number, ground: (x: number, z: number) => number, calm: (point: ShorePoint) => boolean): { group: THREE.Group; tick(dt: number): void } {
  const group = new THREE.Group();
  const waves = surfTexture(2);
  const lace = surfTexture(1);
  /** A band along the shore: `rows` are how far inland each of its lines lies (below nought out in the water), with how solid it is there. */
  const band = (rows: [number, number][], texture: THREE.CanvasTexture, tile: number, where: (point: ShorePoint) => boolean): THREE.Mesh | null => {
    const spots: number[] = [], uvs: number[] = [], colours: number[] = [], index: number[] = [];
    const [first, last] = [rows[0][0], rows[rows.length - 1][0]];
    let made = 0;
    points.forEach((point, i) => {
      const next = points[(i + 1) % points.length];
      const here = where(point);
      for (const [inland, solid] of rows) {
        const [x, z] = [point.x + point.nx * inland, point.z + point.nz * inland];
        spots.push(x, inland > 0 ? Math.max(ground(x, z), level) + 0.035 : level + 0.03, z);
        uvs.push(point.along / tile, (inland - first) / (last - first));
        // Where the band begins and ends along the shore it thins out.
        colours.push(1, 1, 1, here ? solid : 0);
      }
      if ((here || where(next)) && i < points.length - 1 + 1) {
        const a = i * rows.length;
        const b = ((i + 1) % points.length) * rows.length;
        // The last point joins the first: its picture would run backwards there, so that one step is left open.
        if (i === points.length - 1) return;
        for (let k = 0; k < rows.length - 1; k++) index.push(a + k, a + k + 1, b + k, b + k, a + k + 1, b + k + 1);
        made++;
      }
    });
    if (!made) return null;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 4));
    geometry.setIndex(index);
    // Foam lies flat and is lit from above, whichever way its band was wound.
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(spots.map((_, at) => (at % 3 === 1 ? 1 : 0)), 3));
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: texture, vertexColors: true, transparent: true, depthWrite: false, roughness: 1, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.1 }));
    mesh.renderOrder = 2;
    return mesh;
  };
  const rolling = band([[-9, 0], [-6.4, 0.55], [-3.2, 0.95], [-0.4, 1], [0.7, 0.8], [1.5, 0]], waves, 26, (point) => !calm(point));
  const edge = band([[-1.3, 0], [-0.35, 0.8], [0.3, 0.7], [0.7, 0]], lace, 13, () => true);
  if (rolling) group.add(rolling);
  if (edge) group.add(edge);
  return {
    group,
    tick(dt) {
      // The waves come in; the lace at the edge only breathes along the shore.
      waves.offset.y -= dt * 0.085;
      lace.offset.x += dt * 0.012;
    },
  };
}

/** A box whose picture repeats by its metres and not once a side: `tile` metres of it to one tile of the picture. */
function slab(wide: number, high: number, deep: number, tile = 1.7): THREE.BoxGeometry {
  const box = new THREE.BoxGeometry(wide, high, deep);
  const uv = box.attributes.uv as THREE.BufferAttribute;
  // The six sides in the order three.js builds them, with what each spans along its picture's two ways.
  const spans: [number, number][] = [[deep, high], [deep, high], [wide, deep], [wide, deep], [wide, high], [wide, high]];
  spans.forEach(([across, up], side) => {
    for (let k = side * 4; k < side * 4 + 4; k++) uv.setXY(k, (uv.getX(k) * across) / tile, (uv.getY(k) * up) / tile);
  });
  return box;
}
/** A piece moved to its place: turned about its own upright first (`turn`), tipped before that (`tip`, about x). */
const put = <G extends THREE.BufferGeometry>(piece: G, x: number, y: number, z: number, turn = 0, tip = 0): G => piece.rotateX(tip).rotateY(turn).translate(x, y, z) as G;

let wood: { planks: THREE.CanvasTexture; shingles: THREE.CanvasTexture } | null = null;
export const woodMaps = (): NonNullable<typeof wood> => (wood ??= { planks: plankTexture(), shingles: shingleTexture() });

/** What a plank house is made of. Each house has its own, so one can fade when it stands in the camera's way and the others stay. */
function houseLooks(roof: string, shade: number): { wall: THREE.Material; frame: THREE.Material; deck: THREE.Material; roof: THREE.Material; glow: THREE.Material; glass: THREE.Material } {
  const maps = woodMaps();
  const tone = new THREE.Color('#c29a6c').offsetHSL(0.012 * shade, -0.04 * shade, 0.05 * shade);
  return {
    wall: new THREE.MeshStandardMaterial({ map: maps.planks, color: tone, roughness: 1 }),
    frame: new THREE.MeshStandardMaterial({ color: '#5a4230', roughness: 1, flatShading: true }),
    deck: new THREE.MeshStandardMaterial({ map: maps.planks, color: '#c4a47c', roughness: 1 }),
    roof: new THREE.MeshStandardMaterial({ map: maps.shingles, color: new THREE.Color('#b7a08e').lerp(new THREE.Color(roof), 0.34), roughness: 1, side: THREE.DoubleSide }),
    // Lamplight behind a window: bright enough to bloom, warm as the lanterns outside.
    glow: new THREE.MeshStandardMaterial({ color: '#3a2208', emissive: '#ffb45c', emissiveIntensity: 1.7 }),
    glass: new THREE.MeshStandardMaterial({ color: '#1b2226', roughness: 0.4 }),
  };
}

/** How far a house's veranda reaches out in front of its room. */
export const PORCH = 1.55;
/** A house of the cove: how wide, deep and high its room is, the colour its roof leans to, whether it stands on posts over the sand. */
export interface PlankHouse {
  wide: number;
  deep: number;
  high: number;
  roof: string;
  stilts?: boolean;
}

/**
 * A plank house as the cove builds them: a floor on posts or on a low footing, walls of weathered boards in a dark
 * frame, a steep roof of wooden shingles that hangs far over, lit windows with shutters, a veranda with a rail
 * and steps down to the sand, a lantern by the door, and on a tall house a balcony under the gable. Its front is
 * its own +z; it stands on y = 0. `seed` makes one house differ from the next. Returns the house, where its
 * lantern hangs, and how high its ridge is.
 */
export function plankHouse(spec: PlankHouse, seed: number): { group: THREE.Group; lantern: [number, number, number]; ridge: number } {
  const rand = seeded(seed * 7919 + 13);
  const looks = houseLooks(spec.roof, rand() * 2 - 1);
  const parts = new Parts();
  const { wide, deep, high } = spec;
  const lift = spec.stilts ? 1.05 + rand() * 0.25 : 0.42;
  const porch = PORCH;
  // How far everything that carries the house goes down into the sand: on a slope its lower side still stands in the ground.
  const sunk = 1.7;
  const [hw, hd] = [wide / 2, deep / 2];

  // What it stands on: posts with a brace or two, or a footing of boards close to the sand.
  if (spec.stilts) {
    const rows = [-hd + 0.25, hd - 0.25, hd + porch - 0.2];
    const across = Math.max(2, Math.round(wide / 2.8)) + 1;
    for (const z of rows) {
      for (let i = 0; i < across; i++) {
        const x = -hw + 0.25 + (i / (across - 1)) * (wide - 0.5);
        // Posts go well into the sand, so a house on a slope has none in the air.
        parts.add(looks.frame, put(new THREE.CylinderGeometry(0.13, 0.17, lift + sunk, 6), x + (rand() - 0.5) * 0.08, (lift - sunk) / 2, z));
      }
    }
    for (const side of [-1, 1]) parts.add(looks.frame, put(slab(0.1, 0.12, Math.hypot(deep - 0.5, lift * 0.8)), side * (hw - 0.25), lift * 0.5, 0, 0, side * Math.atan2(lift * 0.8, deep - 0.5)));
  } else {
    // A footing of dark boards under the room and under the veranda, deep enough that no side of it ends above the sand.
    parts.add(looks.frame, put(slab(wide + 0.3, lift + sunk, deep + 0.3), 0, (lift - sunk) / 2, 0));
    parts.add(looks.frame, put(slab(wide + 0.5, lift + sunk - 0.1, porch + 0.3), 0, (lift - sunk) / 2 - 0.05, hd + porch / 2 + 0.1));
  }

  // The floor, running on in front as the veranda.
  parts.add(looks.deck, put(slab(wide + 0.7, 0.14, deep + porch + 0.5), 0, lift - 0.07, porch / 2));
  // The room: boards in a frame of posts and plates.
  parts.add(looks.wall, put(slab(wide, high, deep), 0, lift + high / 2, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.add(looks.frame, put(slab(0.2, high + 0.1, 0.2), sx * hw, lift + high / 2, sz * hd));
  for (const [y, thick] of [[lift + 0.1, 0.2], [lift + high, 0.22]] as const) {
    for (const sz of [-1, 1]) parts.add(looks.frame, put(slab(wide + 0.3, thick, 0.16), 0, y, sz * (hd + 0.02)));
    for (const sx of [-1, 1]) parts.add(looks.frame, put(slab(0.16, thick, deep + 0.3), sx * (hw + 0.02), y, 0));
  }

  // The roof: two steep slopes that hang far over the walls, the ridge along the house's width.
  const over = 0.95;
  const run = hd + over;
  const rise = deep * 0.47 + 0.7;
  const pitch = Math.atan2(rise, run);
  const slope = Math.hypot(run, rise);
  const eaves = lift + high - (over * rise) / run + 0.05;
  for (const side of [-1, 1]) {
    // One slope a little longer than the other, so no two houses match and none is its own mirror image.
    const more = side > 0 ? 0.35 + rand() * 0.4 : 0;
    parts.add(looks.roof, put(slab(wide + 1.5, 0.13, slope + more, 1.25), 0, eaves + rise / 2 - Math.sin(pitch) * more * 0.5, side * (run / 2 + Math.cos(pitch) * more * 0.5), 0, side * pitch));
    // The board under the roof's edge at either gable.
    for (const sx of [-1, 1]) parts.add(looks.frame, put(slab(0.09, 0.22, slope + more), sx * (hw + 0.72), eaves + rise / 2 - 0.1 - Math.sin(pitch) * more * 0.5, side * (run / 2 + Math.cos(pitch) * more * 0.5), 0, side * pitch));
  }
  const ridge = eaves + rise;
  parts.add(looks.frame, put(slab(wide + 1.7, 0.2, 0.24), 0, ridge + 0.03, 0));
  // The gables: boards up to the ridge, with a small window under it; one of the two is lit.
  const wallTop = lift + high;
  const gableHigh = ((hd + 0.02) * rise) / run + (eaves - wallTop) + (over * rise) / run;
  const litGable = rand() < 0.5 ? -1 : 1;
  for (const side of [-1, 1]) {
    const gable = new THREE.BufferGeometry();
    gable.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -hd, 0, 0, hd, 0, gableHigh, 0], 3));
    gable.setAttribute('uv', new THREE.Float32BufferAttribute([-hd / 1.7, 0, hd / 1.7, 0, 0, gableHigh / 1.7], 2));
    gable.setIndex(side > 0 ? [0, 2, 1] : [0, 1, 2]);
    parts.add(looks.wall, put(gable, side * hw, wallTop, 0));
    parts.add(looks.frame, put(slab(0.08, 0.62, 0.62), side * (hw + 0.03), wallTop + gableHigh * 0.36, 0));
    parts.add(side === litGable ? looks.glow : looks.glass, put(slab(0.06, 0.46, 0.46), side * (hw + 0.06), wallTop + gableHigh * 0.36, 0));
  }

  /** A window on a wall: a frame, a pane behind a cross of bars, and shutters to either side. `face` is the wall (0 front, 1 right, 2 back, 3 left). */
  const windowAt = (face: number, along: number, up: number, lit: boolean, size = 1): void => {
    const turn = face * (Math.PI / 2);
    const out = face % 2 ? hw : hd;
    const set = (geometry: THREE.BufferGeometry, material: THREE.Material, dx: number, dy: number, dz: number): void => {
      // Built facing +z at the wall's middle, then swung round to its wall.
      parts.add(material, put(geometry, along + dx, up + dy, out + dz).rotateY(turn));
    };
    set(slab(size + 0.18, size + 0.18, 0.08), looks.frame, 0, 0, 0.03);
    set(slab(size, size, 0.05), lit ? looks.glow : looks.glass, 0, 0, 0.065);
    set(slab(0.06, size, 0.05), looks.frame, 0, 0, 0.1);
    set(slab(size, 0.06, 0.05), looks.frame, 0, 0, 0.1);
    for (const side of [-1, 1]) set(slab(size * 0.46, size + 0.1, 0.05), looks.frame, side * (size * 0.78 + 0.05), 0, 0.05);
    set(slab(size + 0.5, 0.07, 0.16), looks.frame, 0, -size / 2 - 0.1, 0.1);
  };
  const sill = lift + Math.min(1.75, high * 0.5);
  const doorAt = -wide * 0.2;
  // Door and lit windows look out of the front; the other walls have one window each, lit or dark.
  parts.add(looks.frame, put(slab(1.3, 2.2, 0.1), doorAt, lift + 1.1, hd + 0.04));
  parts.add(looks.wall, put(slab(1.06, 2.0, 0.06, 0.9), doorAt, lift + 1.02, hd + 0.09));
  parts.add(looks.frame, put(new THREE.SphereGeometry(0.06, 6, 5), doorAt + 0.36, lift + 1.05, hd + 0.15));
  windowAt(0, wide * 0.22, sill, true);
  if (wide >= 8.5) windowAt(0, -wide * 0.4, sill, rand() < 0.7, 0.85);
  windowAt(1, (rand() - 0.5) * deep * 0.3, sill, rand() < 0.6);
  windowAt(3, (rand() - 0.5) * deep * 0.3, sill, rand() < 0.6);
  windowAt(2, (rand() - 0.5) * wide * 0.4, sill, rand() < 0.4);

  // The veranda's rail, open where the steps come up.
  const front = hd + porch + 0.12;
  const railTop = lift + 0.95;
  const posts: [number, number][] = [];
  for (let x = -hw - 0.2; x <= hw + 0.21; x += (wide + 0.4) / Math.max(3, Math.round(wide / 1.5))) if (Math.abs(x - doorAt) > 0.95) posts.push([x, front]);
  for (const side of [-1, 1]) posts.push([side * (hw + 0.2), hd + porch * 0.45]);
  for (const [x, z] of posts) parts.add(looks.frame, put(slab(0.1, 0.95, 0.1), x, lift + 0.47, z));
  const leftRail = doorAt - 0.95 - (-hw - 0.2);
  const rightRail = hw + 0.2 - (doorAt + 0.95);
  if (leftRail > 0.3) parts.add(looks.frame, put(slab(leftRail + 0.1, 0.09, 0.12), (-hw - 0.2 + doorAt - 0.95) / 2, railTop, front));
  if (rightRail > 0.3) parts.add(looks.frame, put(slab(rightRail + 0.1, 0.09, 0.12), (hw + 0.2 + doorAt + 0.95) / 2, railTop, front));
  for (const side of [-1, 1]) parts.add(looks.frame, put(slab(0.12, 0.09, porch + 0.1), side * (hw + 0.2), railTop, hd + porch / 2 + 0.07));
  // Steps down to the sand: a tread for every hand's height, each on a block of boards that goes on down into the
  // ground, and two more than the floor's height asks for, so that they reach the sand where it falls away too.
  const treads = Math.max(1, Math.ceil(lift / 0.24)) + 2;
  for (let i = 0; i < treads; i++) {
    const top = lift - (i + 1) * 0.24;
    parts.add(looks.deck, put(slab(1.5, 0.07, 0.36), doorAt, top, front + 0.22 + i * 0.3));
    parts.add(looks.frame, put(slab(1.42, top + sunk, 0.3), doorAt, (top - sunk) / 2 - 0.04, front + 0.22 + i * 0.3));
  }

  // A tall house has a balcony under the front eaves, with a door of its own that stands lit.
  if (high >= 3.7) {
    const floor = lift + high * 0.58;
    parts.add(looks.deck, put(slab(wide * 0.56, 0.1, 1.05), wide * 0.16, floor, hd + 0.5));
    for (const x of [-wide * 0.12, wide * 0.16, wide * 0.44]) {
      parts.add(looks.frame, put(slab(0.09, 0.8, 0.09), x, floor + 0.42, hd + 0.98));
      parts.add(looks.frame, put(slab(0.1, floor - lift, 0.1), x, (floor + lift) / 2, hd + 0.98));
    }
    parts.add(looks.frame, put(slab(wide * 0.56 + 0.1, 0.08, 0.1), wide * 0.16, floor + 0.82, hd + 0.98));
    parts.add(looks.frame, put(slab(0.9, 1.5, 0.08), wide * 0.3, floor + 0.8, hd + 0.04));
    parts.add(looks.glow, put(slab(0.7, 1.3, 0.05), wide * 0.3, floor + 0.78, hd + 0.08));
  }

  // The lantern by the door, on a bracket.
  const lantern: [number, number, number] = [doorAt - 1.05, lift + 2.15, hd + 0.5];
  parts.add(looks.frame, put(slab(0.07, 0.07, 0.6), lantern[0], lantern[1] + 0.3, hd + 0.3));
  parts.add(looks.frame, put(slab(0.26, 0.05, 0.26), lantern[0], lantern[1] + 0.2, lantern[2]));
  parts.add(looks.glow, put(slab(0.2, 0.3, 0.2), lantern[0], lantern[1], lantern[2]));
  parts.add(looks.frame, put(slab(0.26, 0.05, 0.26), lantern[0], lantern[1] - 0.18, lantern[2]));

  return { group: parts.build(), lantern, ridge };
}

/** What the harbour's wooden things are made of: shared by all of them, since none has to fade. */
function harbourLooks(): { post: THREE.Material; planks: THREE.Material; rope: THREE.Material; glow: THREE.Material; iron: THREE.Material; hull: THREE.Material; net: THREE.Material } {
  const maps = woodMaps();
  return {
    post: new THREE.MeshStandardMaterial({ color: '#4a3526', roughness: 1, flatShading: true }),
    planks: new THREE.MeshStandardMaterial({ map: maps.planks, color: '#a88a66', roughness: 1 }),
    rope: new THREE.MeshStandardMaterial({ color: '#c9b48a', roughness: 1 }),
    glow: new THREE.MeshStandardMaterial({ color: '#3a2208', emissive: '#ffb45c', emissiveIntensity: 1.9 }),
    iron: new THREE.MeshStandardMaterial({ color: '#2c2a28', roughness: 0.7, metalness: 0.4, flatShading: true }),
    hull: new THREE.MeshStandardMaterial({ map: maps.planks, color: '#7a5a40', roughness: 1, side: THREE.DoubleSide }),
    net: new THREE.MeshStandardMaterial({ color: '#6f6a58', roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }),
  };
}
export type HarbourLooks = ReturnType<typeof harbourLooks>;

/**
 * Everything the harbour has standing and lying about, gathered into a few meshes: each call below adds one thing
 * at a spot of the land (`y` is the ground there). `build` joins them by what they are made of.
 */
export function harbourThings(): {
  looks: HarbourLooks;
  /** A lantern on a tall post with a crooked arm. Returns where its light is. */
  lampPost(x: number, y: number, z: number, turn: number): [number, number, number];
  /** A crate, so big, turned so. */
  crate(x: number, y: number, z: number, size: number, turn: number): void;
  /** A barrel, standing or lying. */
  barrel(x: number, y: number, z: number, lying?: number): void;
  /** A rowing boat drawn up on the sand, tipped a little to one side. */
  boat(x: number, y: number, z: number, turn: number, tip?: number): void;
  /** A rack of poles with a net hung over it to dry. */
  netRack(x: number, y: number, z: number, turn: number): void;
  /** A mooring post with a coil of rope round its foot. */
  bollard(x: number, y: number, z: number, high?: number): void;
  /** A rope slung from one spot to another, sagging between them. */
  rope(from: [number, number, number], to: [number, number, number], sag?: number): void;
  /** A walk of planks on posts from one spot to another, `top` high, with the ramps the plan gives it. `floor` is the ground or sea bed under a spot. */
  walk(from: [number, number], to: [number, number], half: number, top: number, ramps: [number, number], floor: (x: number, z: number) => number): void;
  build(): THREE.Group;
} {
  const looks = harbourLooks();
  const parts = new Parts();
  let count = 0;
  const rand = seeded(8123);
  const rope = (from: [number, number, number], to: [number, number, number], sag = 0.25): void => {
    const steps = 5;
    let last = new THREE.Vector3(...from);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const next = new THREE.Vector3(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t);
      const piece = new THREE.CylinderGeometry(0.03, 0.03, last.distanceTo(next) + 0.02, 4);
      piece.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), next.clone().sub(last).normalize()));
      piece.translate((last.x + next.x) / 2, (last.y + next.y) / 2, (last.z + next.z) / 2);
      parts.add(looks.rope, piece);
      last = next;
    }
  };
  return {
    looks,
    lampPost(x, y, z, turn) {
      const [ax, az] = [Math.sin(turn), Math.cos(turn)];
      parts.add(looks.post, put(new THREE.CylinderGeometry(0.09, 0.14, 4.4, 6), x, y + 1.6, z, 0, 0));
      // The arm leans out and the lantern hangs from its end on a short chain.
      parts.add(looks.post, put(slab(0.08, 0.08, 1.0), x + ax * 0.42, y + 3.62, z + az * 0.42, turn, -0.28));
      parts.add(looks.post, put(slab(0.06, 0.06, 0.7), x + ax * 0.28, y + 3.28, z + az * 0.28, turn, -0.95));
      const at: [number, number, number] = [x + ax * 0.88, y + 3.2, z + az * 0.88];
      parts.add(looks.iron, put(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 4), at[0], at[1] + 0.36, at[2]));
      parts.add(looks.iron, put(new THREE.ConeGeometry(0.2, 0.16, 6), at[0], at[1] + 0.2, at[2]));
      parts.add(looks.glow, put(new THREE.CylinderGeometry(0.13, 0.1, 0.3, 6), at[0], at[1], at[2]));
      parts.add(looks.iron, put(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 6), at[0], at[1] - 0.17, at[2]));
      count++;
      return at;
    },
    crate(x, y, z, size, turn) {
      parts.add(looks.planks, put(slab(size, size * 0.8, size, 0.9), x, y + size * 0.4, z, turn));
      // Battens round its top and bottom edges.
      for (const up of [0.07, size * 0.8 - 0.07]) parts.add(looks.post, put(slab(size + 0.06, 0.1, size + 0.06), x, y + up, z, turn));
      count++;
    },
    barrel(x, y, z, lying = 0) {
      const staves = new THREE.CylinderGeometry(0.34, 0.34, 0.9, 10, 3);
      const at = staves.attributes.position as THREE.BufferAttribute;
      // It bulges in the middle.
      for (let k = 0; k < at.count; k++) {
        const swell = 1 + 0.16 * (1 - (at.getY(k) / 0.45) ** 2);
        at.setXYZ(k, at.getX(k) * swell, at.getY(k), at.getZ(k) * swell);
      }
      const hoops = [-0.3, 0.3].map((up) => put(new THREE.CylinderGeometry(0.385, 0.385, 0.06, 10, 1, true), 0, up, 0));
      for (const piece of [staves, ...hoops]) {
        if (lying) piece.rotateZ(Math.PI / 2).rotateY(lying).translate(x, y + 0.36, z);
        else piece.translate(x, y + 0.45, z);
      }
      parts.add(looks.planks, staves);
      for (const hoop of hoops) parts.add(looks.iron, hoop);
      count++;
    },
    boat(x, y, z, turn, tip = 0.22) {
      // Ribs of the hull from stern to bow, each a shallow V, joined into a skin; two thwarts across it.
      const [long, beam, deepest, rings] = [3.6, 0.72, 0.52, 7];
      const spots: number[] = [], uvs: number[] = [], index: number[] = [];
      for (let ring = 0; ring <= rings; ring++) {
        const t = ring / rings;
        const wide = beam * Math.sin(Math.PI * (0.16 + 0.84 * t) * 0.92 + 0.12) * (t > 0.82 ? (1 - t) / 0.18 : 1);
        const keel = -deepest * (0.75 + 0.25 * Math.sin(Math.PI * t));
        for (const [across, up] of [[-1, 0.02 + 0.1 * t * t], [-0.62, keel * 0.55], [0, keel], [0.62, keel * 0.55], [1, 0.02 + 0.1 * t * t]] as const) {
          spots.push(across * wide, up + deepest, (t - 0.5) * long);
          uvs.push((t * long) / 0.9, (across + 1) * 0.5);
        }
      }
      for (let ring = 0; ring < rings; ring++) for (let k = 0; k < 4; k++) {
        const a = ring * 5 + k;
        index.push(a, a + 5, a + 1, a + 1, a + 5, a + 6);
      }
      const hull = new THREE.BufferGeometry();
      hull.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
      hull.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      hull.setIndex(index);
      hull.computeVertexNormals();
      const pieces: [THREE.Material, THREE.BufferGeometry][] = [[looks.hull, hull]];
      for (const along of [-0.6, 0.55]) pieces.push([looks.planks, put(slab(beam * 1.7, 0.05, 0.26), 0, deepest - 0.08, along)]);
      // An oar laid across the thwarts.
      pieces.push([looks.post, put(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 5), 0.2, deepest - 0.02, 0, 0, Math.PI / 2)]);
      for (const [material, piece] of pieces) parts.add(material, piece.rotateZ(tip).rotateY(turn).translate(x, y - 0.12, z));
      count++;
    },
    netRack(x, y, z, turn) {
      const [ax, az] = [Math.cos(turn), -Math.sin(turn)];
      for (const side of [-1, 1]) {
        for (const lean of [-1, 1]) parts.add(looks.post, put(new THREE.CylinderGeometry(0.045, 0.06, 2.3, 5), x + ax * side * 1.5 + az * lean * -0.32, y + 1.02, z + az * side * 1.5 + ax * lean * 0.32, turn, lean * 0.3));
      }
      // The pole lies across the two crossed pairs: built upright, so it is laid over first.
      const pole = new THREE.CylinderGeometry(0.04, 0.04, 3.4, 5).rotateZ(Math.PI / 2).rotateY(turn).translate(x, y + 2.06, z);
      parts.add(looks.post, pole);
      // The net: a sheet hung over the pole, sagging and uneven at its hem.
      const sheet = new THREE.PlaneGeometry(2.8, 1.7, 7, 3);
      const at = sheet.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < at.count; k++) {
        const down = 0.85 - at.getY(k);
        at.setXYZ(k, at.getX(k), at.getY(k) - 0.12 * Math.sin(at.getX(k) * 2.4 + down) * down, 0.1 * down + 0.06 * Math.sin(at.getX(k) * 3.1) * down);
      }
      parts.add(looks.net, sheet.rotateY(turn).translate(x, y + 1.18, z));
      count++;
    },
    bollard(x, y, z, high = 1.25) {
      parts.add(looks.post, put(new THREE.CylinderGeometry(0.13, 0.16, high + 1.4, 6), x, y + high / 2 - 0.7, z));
      parts.add(looks.post, put(new THREE.CylinderGeometry(0.17, 0.13, 0.1, 6), x, y + high + 0.02, z));
      parts.add(looks.rope, put(new THREE.TorusGeometry(0.2, 0.05, 5, 10), x, y + high * 0.72, z, 0, Math.PI / 2));
      count++;
    },
    rope,
    walk(from, to, half, top, ramps, floor) {
      const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const [wx, wz] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
      const turn = Math.atan2(wx, wz);
      const spot = (along: number, aside: number): [number, number] => [from[0] + wx * along + wz * aside, from[1] + wz * along - wx * aside];
      // The deck, its planks laid across the way one walks; a kerb beam along either edge.
      const [mx, mz] = spot(long / 2, 0);
      parts.add(looks.planks, put(slab(half * 2, 0.12, long + 0.1, 0.95), mx, top - 0.06, mz, turn));
      for (const side of [-1, 1]) {
        const [kx, kz] = spot(long / 2, side * (half - 0.08));
        parts.add(looks.post, put(slab(0.14, 0.14, long + 0.2), kx, top + 0.03, kz, turn));
      }
      // The ramps: planks sloping from the deck's end down into the sand.
      ramps.forEach((ramp, end) => {
        if (!ramp) return;
        const [ax, az] = spot(end ? long + ramp : -ramp, 0);
        const foot = floor(ax, az);
        const [cx, cz] = spot(end ? long + ramp / 2 : -ramp / 2, 0);
        const slope = Math.atan2(top - foot, ramp) * (end ? 1 : -1);
        parts.add(looks.planks, put(slab(half * 2 - 0.1, 0.1, Math.hypot(ramp, top - foot) + 0.3, 0.95), cx, (top + foot) / 2 - 0.05, cz, turn, slope));
      });
      // Posts in pairs under it, down into the bed; every other pair stands up above the deck as a mooring post.
      const pairs = Math.max(2, Math.round(long / 3.1));
      for (let i = 0; i <= pairs; i++) {
        const along = (i / pairs) * long;
        for (const side of [-1, 1]) {
          const [px, pz] = spot(along, side * (half - 0.02));
          const foot = Math.min(floor(px, pz), top - 0.4);
          const above = i % 2 === 0 ? 0.75 + rand() * 0.25 : 0.05;
          parts.add(looks.post, put(new THREE.CylinderGeometry(0.11, 0.14, top - foot + 0.9 + above, 6), px + (rand() - 0.5) * 0.05, (top + above + foot - 0.9) / 2, pz));
        }
      }
      count++;
    },
    build() {
      const group = parts.build();
      group.userData.things = count;
      return group;
    },
  };
}

/**
 * A palm frond lying flat, its foot at the picture's lower edge and its tip at the upper: a pale rib with leaflets
 * to either side, long in the middle of the frond and short at foot and tip, each its own green. Between the
 * leaflets the picture is see-through, so a plain strip shows as a feathered leaf (`alphaTest`).
 */
export function frondTexture(): THREE.CanvasTexture {
  const [wide, long] = [128, 512];
  const canvas = document.createElement('canvas');
  canvas.width = wide;
  canvas.height = long;
  const pen = canvas.getContext('2d');
  if (pen) {
    const rand = seeded(203);
    pen.lineCap = 'round';
    for (let i = 0; i < 74; i++) {
      // From the foot (the canvas's lower edge) to the tip; leaflets point outward and towards the tip.
      const t = i / 73;
      const y = long - 8 - t * (long - 26);
      const reach = (wide / 2 - 5) * Math.sin(Math.PI * Math.min(t * 0.9 + 0.1, 1)) ** 0.7;
      for (const side of [-1, 1]) {
        const green = 96 + Math.floor(rand() * 70);
        pen.strokeStyle = `rgb(${Math.floor(green * 0.5)}, ${green + 18}, ${Math.floor(green * 0.38)})`;
        pen.lineWidth = 3.4 + rand() * 2.2;
        pen.beginPath();
        pen.moveTo(wide / 2, y);
        pen.quadraticCurveTo(wide / 2 + side * reach * 0.6, y - 5, wide / 2 + side * reach * (0.82 + rand() * 0.18), y - 12 - rand() * 12);
        pen.stroke();
      }
    }
    pen.strokeStyle = '#a3ad5c';
    pen.lineWidth = 4;
    pen.beginPath();
    pen.moveTo(wide / 2, long);
    pen.lineTo(wide / 2, 12);
    pen.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** A leaf as a strip along its rib: how long, how wide, how it rises from its foot (`lift`, radians) and how far its tip hangs down. Its foot is at nought, it points along +z. */
function leafStrip(long: number, wide: number, lift: number, droop: number, steps = 5): THREE.BufferGeometry {
  const spots: number[] = [], uvs: number[] = [], index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // It leaves the crown rising, arches over, and its weight pulls the outer half down.
    const out = long * (Math.cos(lift) * t + 0.12 * Math.sin(t * 2.6));
    const up = long * (Math.sin(lift) * t - droop * t * t);
    // The two halves fold up a little along the rib, more near the foot.
    const fold = 0.16 * wide * (1 - 0.5 * t);
    for (const side of [-1, 0, 1]) {
      spots.push(side * wide * 0.5, up + Math.abs(side) * fold, out);
      uvs.push((side + 1) / 2, t);
    }
    if (i < steps) {
      const a = i * 3;
      index.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4);
    }
  }
  const leaf = new THREE.BufferGeometry();
  leaf.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  leaf.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  leaf.setIndex(index);
  return leaf;
}
/** Several pieces as one, each given its place first. They must carry the same attributes. */
function joined(pieces: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat = pieces.map((piece) => (piece.index ? piece.toNonIndexed() : piece));
  const names = Object.keys(flat[0].attributes);
  const whole = new THREE.BufferGeometry();
  for (const name of names) {
    const size = flat[0].attributes[name].itemSize;
    const all = new Float32Array(flat.reduce((sum, piece) => sum + piece.attributes[name].count * size, 0));
    let at = 0;
    for (const piece of flat) {
      all.set(piece.attributes[name].array as Float32Array, at);
      at += piece.attributes[name].count * size;
    }
    whole.setAttribute(name, new THREE.BufferAttribute(all, size));
  }
  whole.computeVertexNormals();
  return whole;
}

/**
 * A coconut palm, built once and drawn many times: a ringed trunk that leans and straightens again, with a few
 * nuts under the crown, and a crown of feathered fronds, the upper ones rising and the lower ones hanging. The
 * trunk stands on nought; `top` is where the crown sits.
 */
export function palmShapes(): { trunk: THREE.BufferGeometry; crown: THREE.BufferGeometry; top: THREE.Vector3 } {
  const line = new THREE.CatmullRomCurve3([[0, -0.5, 0], [0.26, 1.7, 0.06], [0.66, 3.9, 0.1], [0.92, 6.0, 0.02], [0.98, 6.9, -0.04]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const rings = 7;
  const around = 6;
  const spots: number[] = [], index: number[] = [];
  for (let ring = 0; ring <= rings; ring++) {
    const t = ring / rings;
    const [mid, way] = [line.getPoint(t), line.getTangent(t)];
    // Thick at the foot, slim above, and stepped a little at every ring, as the scars of old fronds make it.
    const r = (0.25 - 0.11 * t + (t < 0.12 ? (0.12 - t) * 0.9 : 0)) * (ring % 2 ? 1.07 : 0.95);
    const side = new THREE.Vector3(1, 0, 0).cross(way).normalize();
    const other = way.clone().cross(side).normalize();
    for (let k = 0; k < around; k++) {
      const a = (k / around) * Math.PI * 2 + ring * 0.3;
      spots.push(mid.x + (side.x * Math.cos(a) + other.x * Math.sin(a)) * r, mid.y + (side.y * Math.cos(a) + other.y * Math.sin(a)) * r, mid.z + (side.z * Math.cos(a) + other.z * Math.sin(a)) * r);
    }
    if (ring < rings) for (let k = 0; k < around; k++) {
      const [a, b] = [ring * around + k, ring * around + ((k + 1) % around)];
      index.push(a, b, a + around, b, b + around, a + around);
    }
  }
  const stem = new THREE.BufferGeometry();
  stem.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  stem.setIndex(index);
  const top = line.getPoint(1);
  const nuts = [[0.2, -0.3, 0.12], [-0.16, -0.36, 0.14], [0.02, -0.34, -0.22]].map(([x, y, z]) => new THREE.OctahedronGeometry(0.18, 0).translate(top.x + x, top.y + y, top.z + z));
  for (const nut of nuts) nut.deleteAttribute('uv');
  const trunk = joined([stem, ...nuts.map((nut) => { nut.deleteAttribute('normal'); return nut; })]);
  // The crown: fronds all round, turned a little unevenly, the young ones rising and the old ones hanging.
  const fronds: THREE.BufferGeometry[] = [];
  const rand = seeded(407);
  for (let i = 0; i < 12; i++) {
    const high = i % 2 === 0;
    const frond = leafStrip(3.1 + rand() * 0.9, 1.25 + rand() * 0.25, high ? 0.62 + rand() * 0.36 : 0.02 + rand() * 0.3, high ? 0.42 + rand() * 0.14 : 0.52 + rand() * 0.2, 4);
    fronds.push(frond.rotateY((i / 12) * Math.PI * 2 + (rand() - 0.5) * 0.36).translate(top.x, top.y - 0.05, top.z));
  }
  return { trunk, crown: joined(fronds), top };
}

/**
 * A tree of the jungle, one piece: a tall bare trunk with spreading roots and a crown of three or four faceted
 * masses of leaves high above the ground, so that whoever walks under it still sees themselves. Its colours lie in
 * its corners. `kind` picks one of a few builds; returns how wide its crown reaches.
 */
export function jungleTree(kind: number): { shape: THREE.BufferGeometry; reach: number } {
  const rand = seeded(601 + kind * 37);
  const high = 7.2 + rand() * 2.4;
  const pieces: THREE.BufferGeometry[] = [];
  const painted = (piece: THREE.BufferGeometry, colour: string, shade = 0): THREE.BufferGeometry => {
    const flat = piece.index ? piece.toNonIndexed() : piece;
    flat.deleteAttribute('uv');
    flat.deleteAttribute('normal');
    const tone = new THREE.Color(colour).offsetHSL(0, 0, shade);
    const count = flat.attributes.position.count;
    const colours = new Float32Array(count * 3);
    for (let k = 0; k < count; k++) colours.set([tone.r, tone.g, tone.b], k * 3);
    flat.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    return flat;
  };
  const lean = (rand() - 0.5) * 0.9;
  const bole = new THREE.CylinderGeometry(0.24, 0.5, high, 6, 3);
  const at = bole.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < at.count; k++) {
    const t = at.getY(k) / high + 0.5;
    at.setX(k, at.getX(k) + lean * t * t);
  }
  pieces.push(painted(bole.translate(0, high / 2 - 0.3, 0), '#5c4a3a'));
  // Roots that run out over the ground, low and narrow.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + rand();
    const long = 0.9 + rand() * 0.5;
    pieces.push(painted(new THREE.ConeGeometry(0.16, long, 4).scale(1, 1, 0.5).rotateZ(Math.PI / 2 + 0.34).rotateY(a).translate(Math.cos(a) * (0.36 + long * 0.3), 0.12, -Math.sin(a) * (0.36 + long * 0.3)), '#544334'));
  }
  // Two or three boughs fork off under the crown.
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + rand() * 1.5;
    pieces.push(painted(new THREE.CylinderGeometry(0.07, 0.15, 2.6, 4).rotateZ(-0.85).rotateY(a).translate(lean + Math.cos(a) * 0.95, high - 0.9, -Math.sin(a) * 0.95), '#5c4a3a'));
  }
  let reach = 0;
  const masses = 5 + Math.floor(rand() * 2);
  for (let i = 0; i < masses; i++) {
    const a = (i / (masses - 1)) * Math.PI * 2 + rand() * 0.9;
    const out = i === 0 ? 0 : 2.1 + rand() * 1.6;
    const big = i === 0 ? 3.3 + rand() * 0.7 : 2.3 + rand() * 0.9;
    const mass = new THREE.IcosahedronGeometry(big, 0).scale(1.1, 0.5 + rand() * 0.14, 1.1);
    // Leaves in the light on top are a yellower green than those in the shade below.
    pieces.push(painted(mass.rotateY(rand() * 3).translate(lean + Math.cos(a) * out, high + 0.9 + (i === 0 ? 0.9 : -0.6 + rand() * 1.0), Math.sin(a) * out), ['#2f6f3a', '#3a7d3c', '#44883e'][i % 3], (rand() - 0.5) * 0.05));
    reach = Math.max(reach, out + big);
  }
  return { shape: joined(pieces), reach };
}

/** A clump of broad leaves close to the ground: ferns, or the young of a palm. It takes the frond's picture. */
export function fernShape(): THREE.BufferGeometry {
  const rand = seeded(811);
  const leaves: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) leaves.push(leafStrip(1.2 + rand() * 0.7, 0.7 + rand() * 0.2, 0.75 + rand() * 0.5, 0.5 + rand() * 0.3, 2).rotateY((i / 5) * Math.PI * 2 + rand() * 0.6));
  return joined(leaves);
}

/** A tuft of grass or a stand of reeds: a handful of blades from one foot, each a narrow triangle bent by its own weight. `high` is the tallest blade. */
export function tuftShape(high: number, blades = 6, seed = 5): THREE.BufferGeometry {
  const rand = seeded(seed * 911 + 3);
  const spots: number[] = [];
  for (let i = 0; i < blades; i++) {
    const a = rand() * Math.PI * 2;
    const tall = high * (0.55 + rand() * 0.45);
    const [fx, fz] = [Math.cos(a) * 0.08 * high, Math.sin(a) * 0.08 * high];
    const [bx, bz] = [Math.cos(a + 1.57) * 0.035 * high, Math.sin(a + 1.57) * 0.035 * high];
    const [tx, tz] = [Math.cos(a) * tall * (0.2 + rand() * 0.3), Math.sin(a) * tall * (0.2 + rand() * 0.3)];
    spots.push(fx - bx, 0, fz - bz, fx + bx, 0, fz + bz, fx + tx, tall, fz + tz);
  }
  const tuft = new THREE.BufferGeometry();
  tuft.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  tuft.computeVertexNormals();
  return tuft;
}

/** A starfish lying on the sand: five arms, a little raised in the middle. */
export function starShape(): THREE.BufferGeometry {
  const spots: number[] = [];
  for (let i = 0; i < 5; i++) {
    const [a, left, right] = [(i / 5) * Math.PI * 2, ((i - 0.5) / 5) * Math.PI * 2, ((i + 0.5) / 5) * Math.PI * 2];
    const tip = [Math.sin(a) * 0.2, 0.012, Math.cos(a) * 0.2];
    const [l, r] = [[Math.sin(left) * 0.075, 0.02, Math.cos(left) * 0.075], [Math.sin(right) * 0.075, 0.02, Math.cos(right) * 0.075]];
    spots.push(0, 0.055, 0, ...l, ...tip, 0, 0.055, 0, ...tip, ...r);
  }
  const star = new THREE.BufferGeometry();
  star.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  star.computeVertexNormals();
  return star;
}
