import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Warren } from './warren.ts';

/**
 * What the Brightseam Mine holds besides rock (Antonia, 2026-12-30: "there should be a mine, like a mining
 * situation ... they should have gold"): timber sets along every gallery, rails and ore carts on the way in, the
 * windlass and the stores in the first hall, miners' lamps above and the Night Shift's candles below, veins of
 * gold in the walls of the working chambers, the Night Shift's camp, their powder, their boss's counting table,
 * and in the last chamber the seam whose gold has gone grey, with hoarfrost on its floor and lamps that give no light.
 *
 * Everything is joined into one mesh a material. Things stand towards the walls, so the middle of each chamber
 * stays free for those who live there.
 */
export function furnishMine(mine: Warren, galleries: [string, string][], obstacles: { x: number; z: number; r: number }[]): THREE.Group {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#5c4630', roughness: 0.95, flatShading: true });
  const dark = new THREE.MeshStandardMaterial({ color: '#2b2622', roughness: 0.9, flatShading: true });
  const iron = new THREE.MeshStandardMaterial({ color: '#4d5158', roughness: 0.55, metalness: 0.55, flatShading: true });
  const stone = new THREE.MeshStandardMaterial({ color: '#6a655c', roughness: 1, flatShading: true });
  const cloth = new THREE.MeshStandardMaterial({ color: '#7a5a48', roughness: 1, flatShading: true });
  const gold = new THREE.MeshStandardMaterial({ color: '#f0c23c', roughness: 0.3, metalness: 0.9, emissive: '#a8741a', emissiveIntensity: 0.6, flatShading: true });
  const dull = new THREE.MeshStandardMaterial({ color: '#74717c', roughness: 0.9, metalness: 0.1, emissive: '#3a2a55', emissiveIntensity: 0.3, flatShading: true });
  const rime = new THREE.MeshStandardMaterial({ color: '#d9dcec', roughness: 0.6, emissive: '#6a5a8c', emissiveIntensity: 0.25, transparent: true, opacity: 0.72, flatShading: true });
  const flame = new THREE.MeshBasicMaterial({ color: '#ffd27a' });
  const dead = new THREE.MeshBasicMaterial({ color: '#5a4a78' });

  const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const put = (material: THREE.Material, shape: THREE.BufferGeometry, x: number, y: number, z: number, turn: [number, number, number] = [0, 0, 0]): void => {
    const placed = (shape.index ? shape.toNonIndexed() : shape).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1)));
    placed.deleteAttribute('uv');
    parts.set(material, [...(parts.get(material) ?? []), placed]);
  };
  const box = (w: number, h: number, d: number): THREE.BoxGeometry => new THREE.BoxGeometry(w, h, d);
  const drum = (top: number, bottom: number, h: number, sides = 8): THREE.CylinderGeometry => new THREE.CylinderGeometry(top, bottom, h, sides);
  const room = (id: string): { x: number; z: number; r: number } => mine.rooms.find((one) => one.id === id) as { x: number; z: number; r: number };
  /** A spot at a chamber's wall: so far round from the south (a quarter turn is east), so far in from the rock. */
  const atWall = (id: string, turn: number, inset = 1.3): [number, number] => [room(id).x + Math.sin(turn) * (room(id).r - inset), room(id).z + Math.cos(turn) * (room(id).r - inset)];
  const blocks = (x: number, z: number, r: number): void => void obstacles.push({ x, z, r });
  let seed = 3307;
  const rand = (): number => ((seed = (seed * 16807) % 2147483647) % 1000) / 1000;
  const light = (x: number, y: number, z: number, colour: string, strength: number, reach: number): void => {
    const lamp = new THREE.PointLight(colour, strength, reach, 2);
    lamp.position.set(x, y, z);
    group.add(lamp);
  };

  // Timber sets: two posts and a cap across every gallery, one at each mouth and one every few steps between.
  /** A miner's lamp on a post: lit above, where the day shift works; a guttering candle below. */
  const lamp = (x: number, z: number, glow: THREE.Material): void => {
    put(iron, box(0.2, 0.28, 0.2), x, 2.3, z);
    put(glow, new THREE.OctahedronGeometry(0.08, 0), x, 2.3, z);
  };
  const upper = new Set(['adit', 'winding-hall', 'rat-drift', 'ore-bins']);
  for (const [from, to] of galleries) {
    const [a, b] = [room(from), room(to)];
    const long = Math.hypot(b.x - a.x, b.z - a.z);
    const [dx, dz] = [(b.x - a.x) / long, (b.z - a.z) / long];
    const turn = Math.atan2(dx, dz);
    const [first, last] = [a.r + 0.4, long - b.r - 0.4];
    const sets = Math.max(Math.round((last - first) / 4.6), 1);
    for (let n = 0; n <= sets; n++) {
      const along = first + ((last - first) * n) / sets;
      const [x, z] = [a.x + dx * along, a.z + dz * along];
      for (const side of [-1, 1]) put(wood, box(0.34, 3.5, 0.34), x + dz * side * 2.5, 1.75, z - dx * side * 2.5, [0, turn, side * -0.06]);
      put(wood, box(5.7, 0.36, 0.4), x, 3.55, z, [0, turn, 0]);
      if (n % 2 === 0) lamp(x + dz * 2.28, z - dx * 2.28, upper.has(from) && upper.has(to) ? flame : n === 0 ? flame : dead);
    }
  }

  // The way in: rails from the adit through the Winding Hall to the crosscut, an ore cart standing on them and one
  // the Night Shift tipped over.
  const cart = (x: number, z: number, turn: number, tipped = false): void => {
    put(wood, box(1.15, 0.7, 1.7), x, tipped ? 0.58 : 0.72, z, [0, turn, tipped ? 1.2 : 0]);
    for (const side of [-1, 1]) for (const along of [-0.55, 0.55]) put(iron, drum(0.2, 0.2, 0.1).rotateZ(Math.PI / 2), x + Math.cos(turn) * side * 0.5 + Math.sin(turn) * along, tipped ? 0.5 + side * 0.4 : 0.26, z - Math.sin(turn) * side * 0.5 + Math.cos(turn) * along, [0, turn, 0]);
    if (!tipped) {
      put(stone, new THREE.DodecahedronGeometry(0.5, 0).scale(1, 0.5, 1.4), x, 1.1, z, [0, turn, 0]);
      for (const [gx, gz] of [[0.2, 0.3], [-0.22, -0.3], [0.05, -0.05]]) put(gold, new THREE.OctahedronGeometry(0.07, 0), x + gx, 1.33, z + gz);
    }
    blocks(x, z, 1);
  };
  const [top, low] = [room('adit'), room('crosscut')];
  const railLong = top.z - low.z;
  for (const side of [-1, 1]) put(iron, box(0.07, 0.09, railLong), top.x + side * 0.5, 0.09, (top.z + low.z) / 2);
  for (let z = low.z; z <= top.z; z += 1.3) put(wood, box(1.5, 0.08, 0.2), top.x, 0.04, z);
  cart(top.x, room('winding-hall').z + 6.5, 0);
  cart(low.x + 2.6, low.z + 4.2, 0.9, true);

  // The Winding Hall: the windlass over the old shaft, and the day shift's stores along the wall.
  const hall = room('winding-hall');
  const [wx, wz] = [hall.x - 5, hall.z - 4.5];
  for (const side of [-1, 1]) {
    for (const lean of [-1, 1]) put(wood, box(0.2, 2.4, 0.2), wx + side * 1.1, 1.15, wz + lean * 0.45, [lean * -0.38, 0, 0]);
    put(wood, box(0.1, 0.1, 0.9), wx + side * 1.5, 2.1, wz, [0.8, 0, 0]);
  }
  put(wood, drum(0.24, 0.24, 2.4, 9).rotateZ(Math.PI / 2), wx, 2.1, wz);
  put(cloth, drum(0.3, 0.3, 1, 9).rotateZ(Math.PI / 2), wx, 2.1, wz);
  put(dark, new THREE.CircleGeometry(1.05, 10).rotateX(-Math.PI / 2), wx, 0.03, wz);
  put(stone, new THREE.TorusGeometry(1.1, 0.18, 5, 10).rotateX(Math.PI / 2), wx, 0.12, wz);
  blocks(wx, wz, 1.7);
  const crate = (x: number, z: number, size: number, y = 0): void => put(wood, box(size, size, size), x, y + size / 2, z, [0, rand() * 1.5, 0]);
  const barrel = (x: number, z: number, material: THREE.Material = dark): void => {
    put(material, drum(0.4, 0.36, 1, 9), x, 0.5, z);
    for (const high of [0.2, 0.8]) put(iron, new THREE.TorusGeometry(0.4, 0.03, 4, 9).rotateX(Math.PI / 2), x, high, z);
  };
  /** Stores against a wall: crates on crates and a barrel or two, with room to walk round them. */
  const stores = (id: string, turn: number, kegs = 1): void => {
    const [x, z] = atWall(id, turn, 1.5);
    crate(x, z, 0.9);
    crate(x + 0.1, z - 0.05, 0.6, 0.9);
    crate(x + Math.cos(turn) * 1.05, z - Math.sin(turn) * 1.05, 0.7);
    for (let n = 0; n < kegs; n++) barrel(x - Math.cos(turn) * (1 + n * 0.85), z + Math.sin(turn) * (1 + n * 0.85));
    blocks(x, z, 1.5);
  };
  stores('winding-hall', 2.45, 2);
  stores('winding-hall', 0.75);
  stores('ore-bins', 3.6);
  stores('adit', 2.2);

  // Gold in the rock: veins that run up the wall of a working chamber, each a spray of bright flecks in a darker band.
  const vein = (id: string, turn: number, metal: THREE.Material): void => {
    const [x, z] = atWall(id, turn, 0.35);
    for (let n = 0; n < 9; n++) {
      const [up, off] = [0.5 + n * 0.3 + rand() * 0.15, (rand() - 0.5) * 0.9 + Math.sin(n * 0.9) * 0.4];
      put(metal, new THREE.OctahedronGeometry(0.09 + rand() * 0.11, 0).scale(1.6, 1, 0.5), x + Math.cos(turn) * off, up, z - Math.sin(turn) * off, [rand(), turn, 0.5 + rand()]);
    }
    put(dark, box(1.5, 2.9, 0.16), x + Math.sin(turn) * 0.12, 1.75, z + Math.cos(turn) * 0.12, [0, turn, 0.18]);
  };
  for (const [id, turns] of [['winding-hall', [5.5]], ['rat-drift', [0.6, 3.5]], ['ore-bins', [1.2, 2.5, 5.2]], ['old-stope', [3.0, 4.4, 5.6]], ['crosscut', [0.75, 5.4]], ['deep-gallery', [0.4, 2.0, 5.2]]] as const) {
    for (const turn of turns) vein(id, turn, gold);
  }
  // Ore the day shift had ready in the bins.
  const bins = room('ore-bins');
  for (const [dx, dz] of [[4, -4.2], [5.2, -2.4]]) {
    put(wood, box(1.8, 0.9, 1.4), bins.x + dx, 0.45, bins.z + dz, [0, 0.7, 0]);
    put(stone, new THREE.DodecahedronGeometry(0.75, 0).scale(1.1, 0.5, 0.9), bins.x + dx, 0.95, bins.z + dz);
    for (let n = 0; n < 4; n++) put(gold, new THREE.OctahedronGeometry(0.06, 0), bins.x + dx + (rand() - 0.5) * 0.9, 1.2, bins.z + dz + (rand() - 0.5) * 0.7);
    blocks(bins.x + dx, bins.z + dz, 1.1);
  }

  // The Night Shift's camp: bedrolls round a fire, what they dug stacked in crates, a table to share it out on.
  const camp = room('night-camp');
  for (let n = 0; n < 5; n++) {
    const turn = 0.5 + n * 1.2;
    put(cloth, box(0.8, 0.14, 1.9), camp.x + Math.sin(turn) * 4.6, 0.07, camp.z + Math.cos(turn) * 4.6, [0, turn, 0]);
    put(cloth, drum(0.16, 0.16, 0.7, 6).rotateZ(Math.PI / 2), camp.x + Math.sin(turn) * 5.4, 0.2, camp.z + Math.cos(turn) * 5.4, [0, turn, 0]);
  }
  for (let n = 0; n < 6; n++) put(stone, new THREE.DodecahedronGeometry(0.2, 0), camp.x + Math.sin(n * 1.05) * 0.6, 0.1, camp.z + Math.cos(n * 1.05) * 0.6);
  put(flame, new THREE.ConeGeometry(0.24, 0.6, 6), camp.x, 0.4, camp.z);
  blocks(camp.x, camp.z, 0.8);
  stores('night-camp', 0.2, 0);
  const [lx, lz] = atWall('night-camp', 0.2, 1.5);
  for (const [gx, gz] of [[0.1, 0.1], [-0.15, -0.1], [0.2, -0.2]]) put(gold, new THREE.OctahedronGeometry(0.08, 0), lx + gx, 1.56, lz + gz);
  // Their powder, kept well away from their fire.
  const powder = room('powder-store');
  for (const [n, turn] of [3.4, 3.9, 4.4, 2.4].entries()) {
    const [x, z] = atWall('powder-store', turn, 1.4);
    barrel(x, z);
    if (n < 2) put(dark, drum(0.4, 0.36, 1, 9), x + 0.1, 1.5, z);
    blocks(x, z, 0.6);
  }
  put(cloth, box(0.5, 0.02, 0.36), powder.x - 3.6, 1.6, powder.z - 5.2, [0, 0.4, 1.3]);
  // Pennyweight's counting table in the Deep Gallery: scales, a chest, and a lamp to weigh by.
  const [tx, tz] = atWall('deep-gallery', 3.3, 2.2);
  put(wood, box(2, 0.12, 1.1), tx, 0.95, tz);
  for (const [dx, dz] of [[-0.85, -0.42], [0.85, -0.42], [-0.85, 0.42], [0.85, 0.42]]) put(wood, box(0.12, 0.92, 0.12), tx + dx, 0.46, tz + dz);
  put(iron, box(0.05, 0.5, 0.05), tx - 0.4, 1.26, tz);
  put(iron, box(0.7, 0.04, 0.04), tx - 0.4, 1.5, tz);
  for (const side of [-1, 1]) put(iron, drum(0.14, 0.1, 0.04, 8), tx - 0.4 + side * 0.33, 1.28 + side * 0.05, tz);
  put(gold, new THREE.OctahedronGeometry(0.07, 0), tx - 0.07, 1.4, tz);
  put(wood, box(0.8, 0.5, 0.5), tx + 0.5, 1.26, tz);
  for (let n = 0; n < 5; n++) put(gold, new THREE.OctahedronGeometry(0.06, 0), tx + 0.3 + n * 0.1, 1.54, tz + (n % 2) * 0.12 - 0.06);
  put(flame, new THREE.OctahedronGeometry(0.09, 0), tx - 0.85, 1.2, tz - 0.3);
  blocks(tx, tz, 1.4);

  // The Dull Seam: the same veins, grey; hoarfrost creeping over the floor from the far wall; and the day shift's
  // last lamps still on their hooks, their flames gone the colour of a bruise.
  for (const turn of [2.3, 3.14, 4.0, 4.9, 1.4]) vein('dull-seam', turn, dull);
  const seam = room('dull-seam');
  for (let n = 0; n < 12; n++) {
    const [out, turn, r] = [2 + rand() * (seam.r - 3.5), 1.6 + rand() * 3.1, 1 + rand() * 1.7];
    put(rime, new THREE.CircleGeometry(r, 7).rotateX(-Math.PI / 2), seam.x + Math.sin(turn) * out, 0.04 + n * 0.002, seam.z + Math.cos(turn) * out, [0, rand() * 3, 0]);
  }
  for (const turn of [2.7, 3.6, 4.45]) {
    const [x, z] = atWall('dull-seam', turn, 0.9);
    put(wood, box(0.16, 2.5, 0.16), x, 1.25, z);
    lamp(x + Math.sin(turn + Math.PI) * 0.2, z + Math.cos(turn + Math.PI) * 0.2, dead);
  }

  for (const [material, shapes] of parts) group.add(new THREE.Mesh(mergeGeometries(shapes), material));

  // Light: lamps above, the camp's fire and the counting lamp below, and in the seam a light that is hardly one.
  for (const id of ['adit', 'winding-hall', 'rat-drift', 'ore-bins']) light(room(id).x, 3.4, room(id).z, '#ffc27a', 12, 20);
  light(low.x, 3.2, low.z, '#ffb060', 6, 16);
  light(camp.x, 1.2, camp.z, '#ff9a4a', 12, 17);
  light(tx, 2.2, tz, '#ffc27a', 9, 15);
  light(seam.x, 2.6, seam.z - 3, '#8a78c8', 5, 18);
  return group;
}
