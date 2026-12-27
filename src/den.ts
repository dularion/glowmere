import * as THREE from 'three';

/**
 * The inside of the Gloom Cave: an area of its own, far from the glade on the map of coordinates, so the two never
 * meet. It is a warren of chambers joined by tunnels. A walker can only stand inside a chamber or a tunnel;
 * everything else is rock.
 */

export interface Room {
  id: string;
  x: number;
  z: number;
  r: number;
}

/** Where the inside lies in the world's coordinates, and how far it reaches. */
export const DEN = { x: 1000, z: 0, r: 125 };

const at = (dx: number, dz: number, r: number, id: string): Room => ({ id, x: DEN.x + dx, z: DEN.z + dz, r });
export const ROOMS: Room[] = [
  at(0, 100, 9, 'mouth'),
  at(0, 70, 7, 'fork'),
  at(-30, 60, 10, 'west-hall'),
  at(35, 55, 9, 'east-hall'),
  at(0, 35, 12, 'nest'),
  at(-45, 25, 8, 'west-nook'),
  at(45, 20, 8, 'east-nook'),
  at(0, 0, 9, 'heart'),
  at(-40, -20, 10, 'deep-nest'),
  at(40, -25, 9, 'silk-hall'),
  at(-75, -5, 7, 'hoard'),
  at(0, -40, 8, 'crossing'),
  at(70, -55, 8, 'far-nook'),
  at(-25, -70, 9, 'antechamber'),
  at(10, -98, 14, 'throne'),
];
const room = (id: string): Room => ROOMS.find((r) => r.id === id) as Room;

/** The tunnels, each from one chamber to another. */
export const TUNNELS: [string, string][] = [
  ['mouth', 'fork'], ['fork', 'west-hall'], ['fork', 'east-hall'], ['west-hall', 'nest'], ['east-hall', 'nest'],
  ['west-hall', 'west-nook'], ['east-hall', 'east-nook'], ['nest', 'heart'], ['east-nook', 'silk-hall'],
  ['heart', 'deep-nest'], ['heart', 'silk-hall'], ['deep-nest', 'hoard'], ['deep-nest', 'crossing'],
  ['silk-hall', 'crossing'], ['silk-hall', 'far-nook'], ['crossing', 'antechamber'], ['antechamber', 'throne'],
];
const TUNNEL_HALF = 3.1;

/** A spot in a chamber: so far east and south of its middle. */
export const inRoom = (id: string, dx = 0, dz = 0): [number, number] => [room(id).x + dx, room(id).z + dz];

/** Where a walker arrives from outside, and the spot inside that leads back out. */
export const DEN_ENTRY = inRoom('mouth', 0, 0);
export const DEN_EXIT = inRoom('mouth', 0, 7.5);

function tunnelGap(x: number, z: number, [from, to]: [string, string]): number {
  const a = room(from);
  const b = room(to);
  const length = Math.hypot(b.x - a.x, b.z - a.z);
  const t = Math.min(Math.max(((x - a.x) * (b.x - a.x) + (z - a.z) * (b.z - a.z)) / (length * length), 0), 1);
  return Math.hypot(x - (a.x + (b.x - a.x) * t), z - (a.z + (b.z - a.z) * t));
}

/** Whether a walker can stand here: inside a chamber or a tunnel. `slack` widens (or, negative, narrows) them. */
export function denWalkable(x: number, z: number, slack = 0): boolean {
  return ROOMS.some((r) => Math.hypot(x - r.x, z - r.z) < r.r + slack) || TUNNELS.some((t) => tunnelGap(x, z, t) < TUNNEL_HALF + slack);
}

/** The chamber a spot lies in, if any. */
export const roomAt = (x: number, z: number): Room | undefined => ROOMS.find((r) => Math.hypot(x - r.x, z - r.z) < r.r + 1);

/** Builds the inside: a stone floor, rock lining every chamber and tunnel, pale caps for light, the way out. */
export function buildDen(stone: THREE.MeshStandardMaterial): THREE.Group {
  const group = new THREE.Group();
  let seed = 733;
  const rand = (): number => ((seed = (seed * 16807) % 2147483647) % 10000) / 10000;

  const floorMap = stone.map?.clone() ?? null;
  if (floorMap) {
    floorMap.wrapS = floorMap.wrapT = THREE.RepeatWrapping;
    floorMap.repeat.set(50, 50);
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(DEN.r * 2 + 20, DEN.r * 2 + 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: floorMap, color: '#6f7d7f', roughness: 1 }));
  floor.position.set(DEN.x, 0, DEN.z);
  group.add(floor);

  // Rock wherever the ground next to a walkable spot is not walkable itself: that lines every wall.
  const spots: [number, number][] = [];
  const step = 2.6;
  for (let x = DEN.x - DEN.r; x <= DEN.x + DEN.r; x += step) {
    for (let z = DEN.z - DEN.r; z <= DEN.z + DEN.r; z += step) {
      if (!denWalkable(x, z, 0.6) && denWalkable(x, z, 4.4)) spots.push([x + (rand() - 0.5), z + (rand() - 0.5)]);
    }
  }
  const rock = new THREE.MeshStandardMaterial({ map: stone.map, color: '#7a8a8e', roughness: 1, flatShading: true });
  const walls = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), rock, spots.length);
  const dummy = new THREE.Object3D();
  spots.forEach(([x, z], i) => {
    // Low enough that the camera, which looks down from behind the walker, sees over them into the tunnel.
    const wide = 1.9 + rand() * 0.9;
    dummy.position.set(x, 0.5 + rand() * 0.4, z);
    dummy.rotation.set(rand() * 6, rand() * 6, rand() * 6);
    dummy.scale.set(wide, 1.0 + rand() * 0.7, wide);
    dummy.updateMatrix();
    walls.setMatrixAt(i, dummy.matrix);
  });
  walls.instanceMatrix.needsUpdate = true;
  group.add(walls);

  // Pale caps along the walls and in the chambers: the only light in here, apart from the dim air.
  const cap = new THREE.MeshStandardMaterial({ color: '#12302e', emissive: '#7fe8d8', emissiveIntensity: 1.5 });
  const capSpots: [number, number, number][] = [];
  for (const r of ROOMS) {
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

  // The way out: a pale arch of evening light at the end of the first chamber.
  const out = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#7fb8c0', transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  out.position.set(DEN_EXIT[0], 0, DEN_EXIT[1] + 1.2);
  group.add(out);
  return group;
}
