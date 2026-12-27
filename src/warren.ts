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

export interface WarrenLook {
  /** Colours of the floor, the rock and the small lights along the walls. */
  floor: string;
  rock: string;
  glow: string;
  /** What the way out looks like: a pale patch of light in this colour. */
  out: string;
  seed: number;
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
      const rise = ease(-0.35, 2.7, gap + 0.5 * (wander(x, z) - 1));
      positions.set([x, rise * (WARREN_ROOF + 1.4) + rise * (1 - rise) * 2.2 * bulge(x, z), z], at * 3);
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

  // The way out: a pale arch of light at the end of the first chamber.
  const out = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: look.out, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  out.position.set(warren.exit[0], 0, warren.exit[1] + 1.2);
  group.add(out);
  return group;
}
