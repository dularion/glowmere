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

  const floorMap = stone.map?.clone() ?? null;
  if (floorMap) {
    floorMap.wrapS = floorMap.wrapT = THREE.RepeatWrapping;
    floorMap.repeat.set(50, 50);
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(warren.r * 2 + 20, warren.r * 2 + 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: floorMap, color: look.floor, roughness: 1 }));
  floor.position.set(warren.x, 0, warren.z);
  group.add(floor);

  // Rock wherever the ground next to a walkable spot is not walkable itself: that lines every wall, two boulders deep.
  const spots: [number, number][] = [];
  const step = 2.2;
  for (let x = warren.x - warren.r - 6; x <= warren.x + warren.r + 6; x += step) {
    for (let z = warren.z - warren.r - 6; z <= warren.z + warren.r + 6; z += step) {
      if (!warren.walkable(x, z, 1.6) && warren.walkable(x, z, 6.2)) spots.push([x + (rand() - 0.5) * 0.6, z + (rand() - 0.5) * 0.6]);
    }
  }
  const rock = new THREE.MeshStandardMaterial({ map: stone.map, color: look.rock, roughness: 1, flatShading: true });
  const walls = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), rock, spots.length);
  const dummy = new THREE.Object3D();
  spots.forEach(([x, z], i) => {
    // Tall boulders, standing shoulder to shoulder from the floor into the roof: nobody looks over or between them.
    const wide = 2.3 + rand() * 0.7;
    dummy.position.set(x, WARREN_ROOF / 2, z);
    dummy.rotation.set((rand() - 0.5) * 0.5, rand() * 6, (rand() - 0.5) * 0.5);
    dummy.scale.set(wide, WARREN_ROOF * 0.72 + rand(), wide);
    dummy.updateMatrix();
    walls.setMatrixAt(i, dummy.matrix);
  });
  walls.instanceMatrix.needsUpdate = true;
  group.add(walls);

  // The roof: rock overhead, with stone teeth hanging from it in the chambers.
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(warren.r * 2 + 20, warren.r * 2 + 20).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ map: floorMap, color: new THREE.Color(look.rock).multiplyScalar(0.55), roughness: 1 }));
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

  // Small lights along the walls and in the chambers: the only light in here, apart from the dim air.
  const cap = new THREE.MeshStandardMaterial({ color: '#141414', emissive: look.glow, emissiveIntensity: 1.5 });
  const capSpots: [number, number, number][] = [];
  for (const r of warren.rooms) {
    for (let i = 0; i < Math.round(r.r * 0.9); i++) {
      const a = rand() * 6.28;
      const d = r.r * (0.55 + rand() * 0.4);
      capSpots.push([r.x + Math.sin(a) * d, r.z + Math.cos(a) * d, 0.14 + rand() * 0.16]);
    }
  }
  const caps = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 5, 0, 6.28, 0, Math.PI / 2), cap, capSpots.length);
  capSpots.forEach(([x, z, size], i) => {
    dummy.position.set(x, 0.05 + size * 0.6, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(size);
    dummy.updateMatrix();
    caps.setMatrixAt(i, dummy.matrix);
  });
  caps.instanceMatrix.needsUpdate = true;
  group.add(caps);

  // The way out: a pale arch of light at the end of the first chamber.
  const out = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: look.out, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  out.position.set(warren.exit[0], 0, warren.exit[1] + 1.2);
  group.add(out);
  return group;
}
