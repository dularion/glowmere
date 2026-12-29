import * as THREE from 'three';

/**
 * A warren: an inside made of round chambers joined by tunnels, like the Gloom Cave or a dungeon. A walker can
 * only stand inside a chamber or a tunnel; everything else is rock.
 */

export interface Room {
  id: string;
  x: number;
  z: number;
  r: number;
}

export interface Warren {
  /** Where the warren lies in the world's coordinates, and how far it reaches. */
  x: number;
  z: number;
  r: number;
  rooms: Room[];
  tunnels: [string, string][];
  /** A spot in a chamber: so far east and south of its middle. */
  inRoom(id: string, dx?: number, dz?: number): [number, number];
  /** Whether a walker can stand here. `slack` widens (or, negative, narrows) chambers and tunnels. */
  walkable(x: number, z: number, slack?: number): boolean;
  /** How far a spot is from the nearest wall: below zero inside a chamber or tunnel, above zero in the rock. */
  edge(x: number, z: number): number;
  /** The chamber a spot lies in, if any. */
  roomAt(x: number, z: number): Room | undefined;
  /** Where a walker arrives from outside, and the spot inside that leads back out. Both lie in the first chamber. */
  entry: [number, number];
  exit: [number, number];
}

const TUNNEL_HALF = 3.1;
/** How high the rock roof hangs over the middle of a wide chamber. */
export const WARREN_ROOF = 7.6;
const ROOF_LOW = 4.2;

/**
 * How high the roof hangs over a spot, given how far that spot is from the wall (below zero inside): a vault,
 * low where it comes down to meet the walls and high over the middle of a chamber.
 */
export function roofOver(gap: number): number {
  const t = Math.min(Math.max((1.2 - gap) / 7.2, 0), 1);
  return ROOF_LOW + (WARREN_ROOF - ROOF_LOW) * t * t * (3 - 2 * t);
}

/** Makes a warren around a middle. Each chamber is given as east, south, radius and name; the first is the way in. */
export function makeWarren(x: number, z: number, r: number, chambers: [number, number, number, string][], tunnels: [string, string][]): Warren {
  const rooms: Room[] = chambers.map(([dx, dz, size, id]) => ({ id, x: x + dx, z: z + dz, r: size }));
  const room = (id: string): Room => rooms.find((one) => one.id === id) as Room;
  const gap = (px: number, pz: number, [from, to]: [string, string]): number => {
    const a = room(from);
    const b = room(to);
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const t = Math.min(Math.max(((px - a.x) * (b.x - a.x) + (pz - a.z) * (b.z - a.z)) / (length * length), 0), 1);
    return Math.hypot(px - (a.x + (b.x - a.x) * t), pz - (a.z + (b.z - a.z) * t));
  };
  const inRoom = (id: string, dx = 0, dz = 0): [number, number] => [room(id).x + dx, room(id).z + dz];
  const first = rooms[0];
  return {
    x,
    z,
    r,
    rooms,
    tunnels,
    inRoom,
    walkable: (px, pz, slack = 0) => rooms.some((one) => Math.hypot(px - one.x, pz - one.z) < one.r + slack) || tunnels.some((t) => gap(px, pz, t) < TUNNEL_HALF + slack),
    edge: (px, pz) => Math.min(...rooms.map((one) => Math.hypot(px - one.x, pz - one.z) - one.r), ...tunnels.map((t) => gap(px, pz, t) - TUNNEL_HALF)),
    roomAt: (px, pz) => rooms.find((one) => Math.hypot(px - one.x, pz - one.z) < one.r + 1),
    entry: [first.x, first.z],
    exit: [first.x, first.z + first.r - 1.5],
  };
}

/**
 * Plain rock for the caves: soft mottling in a few sizes and nothing else. The village's stone has marks cut
 * into it, which read as runes scattered over a cave floor.
 */
let mottle: THREE.DataTexture | null = null;
function rockTexture(): THREE.DataTexture {
  if (mottle) return mottle;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  // The same pattern at every edge, so it repeats without a seam.
  const wave = (x: number, y: number, turns: number, shift: number): number => Math.sin((x / size) * turns * 6.283 + shift + 1.7 * Math.sin((y / size) * turns * 6.283 + shift)) * Math.cos((y / size) * turns * 6.283 - shift);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const shade = 0.78 + 0.1 * wave(i, j, 2, 0.4) + 0.07 * wave(i, j, 5, 2.1) + 0.045 * wave(i, j, 11, 4.4) + 0.03 * wave(j, i, 23, 1.3);
      data.fill(Math.round(255 * Math.min(Math.max(shade, 0), 1)), (j * size + i) * 4, (j * size + i) * 4 + 3);
      data[(j * size + i) * 4 + 3] = 255;
    }
  }
  mottle = new THREE.DataTexture(data, size, size);
  mottle.wrapS = mottle.wrapT = THREE.RepeatWrapping;
  mottle.colorSpace = THREE.SRGBColorSpace;
  mottle.magFilter = THREE.LinearFilter;
  mottle.minFilter = THREE.LinearMipmapLinearFilter;
  mottle.generateMipmaps = true;
  mottle.needsUpdate = true;
  return mottle;
}

/**
 * The forest at night as it is seen from inside through the mouth of a cave: mist over a clearing, trees in three
 * depths from pale and far to black and near, a way of pale stones leading in, a lamp or two. It is a picture on
 * the arch, not the land itself: the land outside is a thousand metres away on the map of coordinates.
 */
function forestView(seed: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const pen = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (!pen) return texture;
  let state = seed;
  const rand = (): number => ((state = (state * 16807) % 2147483647) % 10000) / 10000;
  // The arch is the upper half of a circle, so only the upper half of the picture shows: 0 is its top, 512 the ground line.
  const [w, h] = [1024, 512];
  const sky = pen.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0b2a33');
  sky.addColorStop(0.55, '#1f5f66');
  sky.addColorStop(0.8, '#6fb5ad');
  sky.addColorStop(1, '#a9d8c8');
  pen.fillStyle = sky;
  pen.fillRect(0, 0, w, h);
  // A few stars and the moon's glow high up.
  pen.fillStyle = 'rgba(230, 250, 245, 0.8)';
  for (let i = 0; i < 40; i++) pen.fillRect(rand() * w, rand() * h * 0.4, 2, 2);
  const moon = pen.createRadialGradient(w * 0.68, h * 0.22, 4, w * 0.68, h * 0.22, 150);
  moon.addColorStop(0, 'rgba(240, 255, 250, 0.9)');
  moon.addColorStop(0.12, 'rgba(210, 245, 235, 0.45)');
  moon.addColorStop(1, 'rgba(210, 245, 235, 0)');
  pen.fillStyle = moon;
  pen.fillRect(0, 0, w, h);
  // Trees in three depths. Each is a tapering trunk with a crown of overlapping tufts.
  const tree = (x: number, base: number, tall: number, colour: string): void => {
    pen.fillStyle = colour;
    const trunk = tall * 0.05;
    pen.beginPath();
    pen.moveTo(x - trunk, base);
    pen.lineTo(x - trunk * 0.45, base - tall);
    pen.lineTo(x + trunk * 0.45, base - tall);
    pen.lineTo(x + trunk, base);
    pen.fill();
    for (let k = 0; k < 9; k++) {
      const up = 0.42 + rand() * 0.6;
      pen.beginPath();
      pen.ellipse(x + (rand() - 0.5) * tall * 0.42 * (1.25 - up), base - tall * up, tall * (0.1 + rand() * 0.13), tall * (0.07 + rand() * 0.08), rand() * 3, 0, Math.PI * 2);
      pen.fill();
    }
  };
  for (const [count, base, tall, colour] of [[16, 0.86, 150, '#3f837f'], [11, 0.92, 250, '#1d4f52'], [7, 1.0, 400, '#0a2529']] as const) {
    for (let i = 0; i < count; i++) {
      const x = ((i + rand()) / count) * w;
      // The nearest trees stand aside: the middle stays open, where the way comes in.
      if (tall > 300 && Math.abs(x - w / 2) < 190) continue;
      tree(x, h * base, tall * (0.8 + rand() * 0.45), colour);
    }
    // Mist between the depths.
    const mist = pen.createLinearGradient(0, h * (base - 0.2), 0, h * base);
    mist.addColorStop(0, 'rgba(150, 215, 200, 0)');
    mist.addColorStop(1, 'rgba(150, 215, 200, 0.3)');
    pen.fillStyle = mist;
    pen.fillRect(0, h * (base - 0.2), w, h * 0.2);
  }
  // The meadow and the way of pale stones that leads up to the cave.
  const meadow = pen.createLinearGradient(0, h * 0.84, 0, h);
  meadow.addColorStop(0, 'rgba(26, 78, 60, 0)');
  meadow.addColorStop(0.4, '#1c5743');
  meadow.addColorStop(1, '#0d3327');
  pen.fillStyle = meadow;
  pen.fillRect(0, h * 0.84, w, h * 0.16);
  pen.fillStyle = '#9aa79a';
  pen.beginPath();
  pen.moveTo(w * 0.5 - 14, h * 0.88);
  pen.lineTo(w * 0.5 + 18, h * 0.88);
  pen.lineTo(w * 0.5 + 130, h);
  pen.lineTo(w * 0.5 - 120, h);
  pen.fill();
  // Two lamps by the way, with their warm light on the mist.
  for (const [x, y, r] of [[w * 0.39, h * 0.8, 70], [w * 0.63, h * 0.84, 50]] as const) {
    const lamp = pen.createRadialGradient(x, y, 2, x, y, r);
    lamp.addColorStop(0, 'rgba(255, 226, 150, 0.95)');
    lamp.addColorStop(0.2, 'rgba(255, 200, 110, 0.4)');
    lamp.addColorStop(1, 'rgba(255, 200, 110, 0)');
    pen.fillStyle = lamp;
    pen.fillRect(x - r, y - r, r * 2, r * 2);
  }
  texture.needsUpdate = true;
  return texture;
}

/**
 * A broken block of rock with flat faces: a box whose corners are knocked in and whose points are pushed about.
 * Points that lie in the same place move together, so the faces stay closed.
 */
function chunk(base: THREE.BufferGeometry, variant: number, rough: number): THREE.BufferGeometry {
  const spots = base.getAttribute('position');
  const at = new THREE.Vector3();
  const round = new THREE.Vector3();
  const noise = (v: THREE.Vector3, k: number): number => {
    const n = Math.sin(v.x * 12.9898 + v.y * 78.233 + v.z * 37.719 + variant * 4.1 + k * 19.19) * 43758.5453;
    return (n - Math.floor(n)) * 2 - 1;
  };
  for (let i = 0; i < spots.count; i++) {
    at.fromBufferAttribute(spots, i);
    round.copy(at).normalize().multiplyScalar(0.9);
    const [dx, dy, dz] = [noise(at, 1), noise(at, 2), noise(at, 3)];
    at.lerp(round, 0.3);
    spots.setXYZ(i, at.x + dx * rough, at.y + dy * rough, at.z + dz * rough);
  }
  base.computeVertexNormals();
  return base;
}

/**
 * Broken rock laid over the smooth skin of a cave: boulders stacked up the walls, small at the foot and heavy
 * higher up, a few wedged where the roof comes down, rubble along the foot of every wall and an arch of stones
 * round the way out.
 */
function boulders(warren: Warren, look: WarrenLook, map: THREE.Texture, rand: () => number, wallAt: (x: number, z: number, gap: number) => [number, number]): THREE.InstancedMesh[] {
  const shapes = [0, 1, 2].map((variant) => chunk(new THREE.BoxGeometry(1.7 + variant * 0.2, 1.3 - variant * 0.15, 1.4, 2, 2, 2), variant, 0.2));
  const stacks: THREE.Matrix4[][] = shapes.map(() => []);
  const tints: THREE.Color[][] = shapes.map(() => []);
  const rubble: THREE.Matrix4[] = [];
  const rubbleTints: THREE.Color[] = [];
  const dummy = new THREE.Object3D();
  const rockColour = new THREE.Color(look.rock);
  const tint = (lift: number): THREE.Color => rockColour.clone().multiplyScalar(0.72 + rand() * 0.5 - 0.12 * lift);
  const lay = (x: number, y: number, z: number, size: number, lift: number): void => {
    const which = Math.floor(rand() * shapes.length);
    dummy.position.set(x, y, z);
    dummy.rotation.set(rand() * 6.28, rand() * 6.28, rand() * 6.28);
    dummy.scale.set(size * (0.8 + rand() * 0.4), size * (0.8 + rand() * 0.4), size * (0.8 + rand() * 0.4));
    dummy.updateMatrix();
    stacks[which].push(dummy.matrix.clone());
    tints[which].push(tint(lift));
  };
  const step = 0.8;
  for (let z = warren.z - warren.r - 3; z < warren.z + warren.r + 3; z += step) {
    for (let x = warren.x - warren.r - 3; x < warren.x + warren.r + 3; x += step) {
      const px = x + rand() * step;
      const pz = z + rand() * step;
      const chance = rand();
      const gap = warren.edge(px, pz);
      if (gap < -1 || gap > 1.9) continue;
      if (gap > -0.25 && gap < 0.45 && chance < 0.55) {
        const size = 0.09 + rand() * rand() * 0.3;
        dummy.position.set(px, wallAt(px, pz, gap)[1] + size * 0.4, pz);
        dummy.rotation.set(rand() * 6.28, rand() * 6.28, rand() * 6.28);
        dummy.scale.set(size * 1.3, size, size * 1.1);
        dummy.updateMatrix();
        rubble.push(dummy.matrix.clone());
        rubbleTints.push(tint(-0.6));
      } else if (gap > 0.1 && chance > 0.62) {
        // A boulder never reaches far into the room: the nearer the floor, the smaller it has to be.
        const size = Math.min(0.55 + rand() * 0.75, (gap + 0.4) / 0.8);
        const [rise, height] = wallAt(px, pz, gap);
        lay(px, height + size * 0.1, pz, size, rise);
      } else if (gap < 0.9 && gap > -0.3 && chance < 0.05) {
        const size = 0.6 + rand() * 0.5;
        lay(px, roofOver(gap) + size * 0.65, pz, size, 1);
      }
    }
  }
  // The arch round the way out, stone on stone from the floor up and over.
  const [ex, ez] = [warren.exit[0], warren.exit[1] + 1.1];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI;
    const size = 0.75 + rand() * 0.35;
    lay(ex + Math.cos(a) * (3.1 + rand() * 0.3), Math.sin(a) * (3.0 + rand() * 0.3), ez - rand() * 0.5, size, 0.3);
  }
  const material = new THREE.MeshStandardMaterial({ map, roughness: 1, flatShading: true });
  const fill = (shape: THREE.BufferGeometry, places: THREE.Matrix4[], shades: THREE.Color[]): THREE.InstancedMesh => {
    const mesh = new THREE.InstancedMesh(shape, material, places.length);
    places.forEach((place, i) => {
      mesh.setMatrixAt(i, place);
      mesh.setColorAt(i, shades[i]);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
  };
  return [...shapes.map((shape, i) => fill(shape, stacks[i], tints[i])), fill(chunk(new THREE.DodecahedronGeometry(1, 0), 7, 0.12), rubble, rubbleTints)];
}

export interface WarrenLook {
  /** Colours of the floor, the rock and the small lights along the walls. */
  floor: string;
  rock: string;
  glow: string;
  /** What the way out looks like: a pale patch of light in this colour. */
  out: string;
  seed: number;
  /** The way out looks onto the forest at night instead of being a plain patch of light. */
  forest?: boolean;
  /** A kept room, such as an inn: no moss, no seams of other stone, no teeth hanging from the roof. */
  tidy?: boolean;
}

/** Builds a warren: a stone floor, rock lining every chamber and tunnel, small lights, the way out. */
export function buildWarren(warren: Warren, look: WarrenLook): THREE.Group {
  const group = new THREE.Group();
  let seed = look.seed;
  const rand = (): number => ((seed = (seed * 16807) % 2147483647) % 10000) / 10000;

  const rockMap = rockTexture();

  // Floor and walls are one skin of rock: flat where a walker can stand, then rising in one sweep into the roof.
  // The line where it rises wanders a little and the rock bulges, so no two stretches of wall look alike.
  const step = 1.1;
  const reach = 6;
  const side = Math.ceil((warren.r * 2 + reach * 2) / step) + 1;
  const west = warren.x - warren.r - reach;
  const north = warren.z - warren.r - reach;
  const wander = (x: number, z: number): number => (Math.sin(x * 0.31 + z * 0.17 + look.seed) + Math.sin(x * 0.13 - z * 0.29 + 1.7) + 0.5 * Math.sin((x + z) * 0.53 + 0.4)) / 2.5;
  const bulge = (x: number, z: number): number => Math.sin(x * 1.3 + z * 0.7 + look.seed) * Math.cos(z * 1.1 - x * 0.4);
  const ease = (from: number, to: number, value: number): number => {
    const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
    return t * t * (3 - 2 * t);
  };
  /** How far the skin has risen from floor (0) to roof (1) at a spot, and how high it stands there. */
  const wallAt = (x: number, z: number, gap: number): [number, number] => {
    const rise = ease(-0.35, 2.7, gap + 0.5 * (wander(x, z) - 1));
    return [rise, rise * (WARREN_ROOF + 1.4) + rise * (1 - rise) * 2.2 * bulge(x, z)];
  };
  const positions = new Float32Array(side * side * 3);
  const colours = new Float32Array(side * side * 3);
  const uvs = new Float32Array(side * side * 2);
  const gaps = new Float32Array(side * side);
  const floorColour = new THREE.Color(look.floor);
  const rockColour = new THREE.Color(look.rock);
  const shade = new THREE.Color();
  // The rock is not one grey. Broad patches of it are damp and dark or dry and pale; moss in the colour of the
  // cave's glow creeps over the floor and the foot of the walls; bands of ochre and of a cold blue run through
  // the walls where other stone shows.
  const moss = new THREE.Color('#5f9a3c');
  const ochre = new THREE.Color('#c98a3e');
  const slate = new THREE.Color('#6f7fd0');
  const pale = new THREE.Color('#d8d2c0');
  const stain = (x: number, z: number, rise: number): void => {
    if (look.tidy) {
      shade.multiplyScalar(1 + 0.12 * wander(x * 0.45 + 7, z * 0.45 - 3));
      return;
    }
    const damp = wander(x * 0.45 + 7, z * 0.45 - 3);
    shade.multiplyScalar(1 + 0.5 * damp + 0.15 * bulge(x * 0.5, z * 0.5));
    shade.lerp(pale, 0.35 * ease(0.35, 0.9, -damp));
    shade.lerp(moss, 0.8 * ease(0.1, 0.6, wander(x * 0.8 - 11, z * 0.8 + 5)) * (1 - ease(0.15, 0.55, rise)));
    const seam = Math.sin(x * 0.42 + z * 0.3 + 2.4 * wander(x * 0.6, z * 0.6));
    shade.lerp(ochre, 0.85 * ease(0.6, 0.9, seam) * ease(0.06, 0.3, rise));
    shade.lerp(slate, 0.7 * ease(0.65, 0.92, -seam) * ease(0.06, 0.3, rise));
  };
  for (let j = 0; j < side; j++) {
    for (let i = 0; i < side; i++) {
      const at = j * side + i;
      const x = west + i * step;
      const z = north + j * step;
      const gap = warren.edge(x, z);
      gaps[at] = gap;
      // The wall never starts inside the walkable ground; here and there it stands back from it by up to a metre.
      const [rise, height] = wallAt(x, z, gap);
      positions.set([x, height, z], at * 3);
      shade.copy(floorColour).lerp(rockColour, ease(0, 0.2, rise)).multiplyScalar(1 - 0.35 * rise);
      stain(x, z, rise);
      colours.set([shade.r, shade.g, shade.b], at * 3);
      uvs.set([x / 5, z / 5], at * 2);
    }
  }
  const faces: number[] = [];
  for (let j = 0; j < side - 1; j++) {
    for (let i = 0; i < side - 1; i++) {
      const a = j * side + i;
      const corners = [a, a + 1, a + side, a + side + 1];
      // Deep in the rock there is nothing to see.
      if (corners.every((corner) => gaps[corner] > reach - 1.5)) continue;
      faces.push(a, a + side, a + 1, a + 1, a + side, a + side + 1);
    }
  }
  const skin = new THREE.BufferGeometry();
  skin.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  skin.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  skin.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  skin.setIndex(faces);
  skin.computeVertexNormals();
  const skinMaterial = new THREE.MeshStandardMaterial({ map: rockMap, vertexColors: true, roughness: 1 });
  group.add(new THREE.Mesh(skin, skinMaterial));
  const rock = new THREE.MeshStandardMaterial({ map: rockMap, color: look.rock, roughness: 1 });
  const dummy = new THREE.Object3D();

  // The roof is the same rock, arching over from wall to wall: it comes down into the walls and the two close
  // around the room. Seen from below, so its faces are turned the other way.
  const above = new Float32Array(positions);
  const aboveColours = new Float32Array(side * side * 3);
  for (let at = 0; at < side * side; at++) {
    above[at * 3 + 1] = roofOver(gaps[at]) + 0.45 * bulge(above[at * 3] * 0.6 + 9, above[at * 3 + 2] * 0.6);
    // The roof carries the same patches and seams as the walls it grows out of, and no moss.
    shade.copy(rockColour);
    stain(above[at * 3] + 40, above[at * 3 + 2] - 25, 1);
    aboveColours.set([shade.r, shade.g, shade.b], at * 3);
  }
  const vault = new THREE.BufferGeometry();
  vault.setAttribute('position', new THREE.BufferAttribute(above, 3));
  vault.setAttribute('color', new THREE.BufferAttribute(aboveColours, 3));
  vault.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  vault.setIndex(faces.map((_, at) => faces[at - (at % 3) + [0, 2, 1][at % 3]]));
  vault.computeVertexNormals();
  // Light in here comes from above, where there is none for a roof: it carries a little of its own, so that it
  // reads as the same rock as the walls it grows out of.
  const vaultMaterial = new THREE.MeshStandardMaterial({ map: rockMap, vertexColors: true, roughness: 1, emissive: rockColour.clone().lerp(new THREE.Color('#1f6f66'), 0.6), emissiveMap: rockMap, emissiveIntensity: 0.3 });
  group.add(new THREE.Mesh(vault, vaultMaterial));
  const teethSpots: [number, number, number][] = [];
  for (const r of warren.rooms) {
    for (let i = 0; i < (look.tidy ? 0 : Math.round(r.r * 1.2)); i++) {
      const a = rand() * 6.28;
      const d = r.r * rand();
      teethSpots.push([r.x + Math.sin(a) * d, r.z + Math.cos(a) * d, 0.5 + rand() * 1.1]);
    }
  }
  const teeth = new THREE.InstancedMesh(new THREE.ConeGeometry(0.34, 1, 5).rotateX(Math.PI).translate(0, -0.5, 0), rock, teethSpots.length);
  teethSpots.forEach(([x, z, long], i) => {
    dummy.position.set(x, roofOver(warren.edge(x, z)) + 0.3, z);
    dummy.rotation.set(0, rand() * 6, 0);
    dummy.scale.set(0.7 + rand() * 0.8, long, 0.7 + rand() * 0.8);
    dummy.updateMatrix();
    teeth.setMatrixAt(i, dummy.matrix);
  });
  teeth.instanceMatrix.needsUpdate = true;
  group.add(teeth);

  if (!look.tidy) group.add(...boulders(warren, look, rockMap, rand, wallAt));

  // A few small crystals at the foot of the walls: the only light in here, apart from the dim air. They are thin
  // and upright, so nobody takes them for something to pick up.
  const crystal = new THREE.MeshStandardMaterial({ color: '#141414', emissive: look.glow, emissiveIntensity: 0.9, flatShading: true });
  const crystalSpots: [number, number, number][] = [];
  for (const r of warren.rooms) {
    for (let i = 0; i < Math.max(Math.round(r.r * 0.3), 2); i++) {
      const a = rand() * 6.28;
      const d = r.r * (0.84 + rand() * 0.1);
      crystalSpots.push([r.x + Math.sin(a) * d, r.z + Math.cos(a) * d, 0.1 + rand() * 0.1]);
    }
  }
  const crystals = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), crystal, crystalSpots.length);
  crystalSpots.forEach(([x, z, size], i) => {
    dummy.position.set(x, size * 2, z);
    dummy.rotation.set((rand() - 0.5) * 0.5, rand() * 6, (rand() - 0.5) * 0.5);
    dummy.scale.set(size, size * 3.2, size);
    dummy.updateMatrix();
    crystals.setMatrixAt(i, dummy.matrix);
  });
  crystals.instanceMatrix.needsUpdate = true;
  group.add(crystals);

  if (!look.tidy) {
    // Clusters of tall crystals against the walls, each with a light of its own, and dry roots beside them.
    const shards: [number, number, number, number, number][] = [];
    const twigs: [number, number, number][] = [];
    for (const r of warren.rooms) {
      for (let c = 0; c < Math.max(Math.round(r.r / 5), 1); c++) {
        const a = rand() * 6.28;
        const [cx, cz] = [r.x + Math.sin(a) * r.r * 0.86, r.z + Math.cos(a) * r.r * 0.86];
        if (Math.hypot(cx - warren.exit[0], cz - warren.exit[1]) < 5) continue;
        const count = 4 + Math.floor(rand() * 4);
        for (let i = 0; i < count; i++) {
          const turn = rand() * 6.28;
          const far = i === 0 ? 0 : 0.35 + rand() * 0.7;
          shards.push([cx + Math.sin(turn) * far, cz + Math.cos(turn) * far, (i === 0 ? 0.42 : 0.14 + rand() * 0.22), turn, i === 0 ? 0.1 : 0.25 + rand() * 0.45]);
        }
        const lamp = new THREE.PointLight(look.glow, 9, 15, 2);
        lamp.position.set(cx, 2.2, cz);
        group.add(lamp);
      }
      for (let i = 0; i < Math.round(r.r * 0.4); i++) {
        const a = rand() * 6.28;
        const d = r.r * (0.84 + rand() * 0.12);
        twigs.push([r.x + Math.sin(a) * d, r.z + Math.cos(a) * d, 0.5 + rand() * 0.8]);
      }
    }
    const cluster = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0).translate(0, 0.75, 0), new THREE.MeshStandardMaterial({ color: new THREE.Color(look.glow).multiplyScalar(0.4), emissive: look.glow, emissiveIntensity: 0.22, roughness: 0.4, flatShading: true }), shards.length);
    shards.forEach(([x, z, size, turn, lean], i) => {
      dummy.position.set(x, -size * 0.3, z);
      dummy.rotation.set(Math.cos(turn) * lean, turn, -Math.sin(turn) * lean, 'YXZ');
      dummy.scale.set(size, size * 3, size);
      dummy.updateMatrix();
      cluster.setMatrixAt(i, dummy.matrix);
    });
    cluster.instanceMatrix.needsUpdate = true;
    group.add(cluster);
    // Each root is a stem with two side shoots.
    const stem = new THREE.CylinderGeometry(0.012, 0.045, 1, 4).translate(0, 0.5, 0);
    const roots = new THREE.InstancedMesh(stem, new THREE.MeshStandardMaterial({ color: '#4a3526', roughness: 1, flatShading: true }), twigs.length * 3);
    twigs.forEach(([x, z, tall], i) => {
      const turn = rand() * 6.28;
      for (const [k, up, lean, long] of [[0, 0, 0.25, 1], [1, 0.4, 0.9, 0.5], [2, 0.6, -0.8, 0.4]]) {
        dummy.position.set(x + Math.sin(turn) * up * tall * 0.25, up * tall * 0.95, z + Math.cos(turn) * up * tall * 0.25);
        dummy.rotation.set(lean * Math.cos(turn), turn + k * 2.1, lean * Math.sin(turn), 'YXZ');
        dummy.scale.set(1, tall * long, 1);
        dummy.updateMatrix();
        roots.setMatrixAt(i * 3 + k, dummy.matrix);
      }
    });
    roots.instanceMatrix.needsUpdate = true;
    group.add(roots);
    // Daylight (or the night's glow) falls in through the way out.
    const day = new THREE.PointLight(look.out, 30, 26, 1.6);
    day.position.set(warren.exit[0], 2, warren.exit[1] - 0.5);
    group.add(day);
  }

  // The way out: a pale arch of light at the end of the first chamber.
  const out = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 20, 0, Math.PI),
    look.forest
      ? new THREE.MeshBasicMaterial({ map: forestView(look.seed), side: THREE.DoubleSide, fog: false })
      : new THREE.MeshBasicMaterial({ color: look.out, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
  );
  out.position.set(warren.exit[0], 0, warren.exit[1] + 1.2);
  group.add(out);
  return group;
}
