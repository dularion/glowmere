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
/** How high the rock roof hangs over the floor. */
export const WARREN_ROOF = 6.2;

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

export interface WarrenLook {
  /** Colours of the floor, the rock and the small lights along the walls. */
  floor: string;
  rock: string;
  glow: string;
  /** What the way out looks like: a pale patch of light in this colour. */
  out: string;
  seed: number;
}

/** Builds a warren: a stone floor, rock lining every chamber and tunnel, small lights, the way out. */
export function buildWarren(warren: Warren, stone: THREE.MeshStandardMaterial, look: WarrenLook): THREE.Group {
  const group = new THREE.Group();
  let seed = look.seed;
  const rand = (): number => ((seed = (seed * 16807) % 2147483647) % 10000) / 10000;

  const rockMap = stone.map?.clone() ?? null;
  if (rockMap) rockMap.wrapS = rockMap.wrapT = THREE.RepeatWrapping;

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
  group.add(new THREE.Mesh(skin, new THREE.MeshStandardMaterial({ map: rockMap, vertexColors: true, roughness: 1 })));
  const rock = new THREE.MeshStandardMaterial({ map: rockMap, color: look.rock, roughness: 1 });
  const dummy = new THREE.Object3D();

  // The roof: rock overhead, with stone teeth hanging from it in the chambers.
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(warren.r * 2 + 20, warren.r * 2 + 20).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: new THREE.Color(look.rock).multiplyScalar(0.5), roughness: 1 }));
  roof.position.set(warren.x, WARREN_ROOF, warren.z);
  group.add(roof);
  const teethSpots: [number, number, number][] = [];
  for (const r of warren.rooms) {
    for (let i = 0; i < Math.round(r.r * 1.2); i++) {
      const a = rand() * 6.28;
      const d = r.r * rand();
      teethSpots.push([r.x + Math.sin(a) * d, r.z + Math.cos(a) * d, 0.5 + rand() * 1.1]);
    }
  }
  const teeth = new THREE.InstancedMesh(new THREE.ConeGeometry(0.34, 1, 5).rotateX(Math.PI).translate(0, -0.5, 0), rock, teethSpots.length);
  teethSpots.forEach(([x, z, long], i) => {
    dummy.position.set(x, WARREN_ROOF, z);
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
