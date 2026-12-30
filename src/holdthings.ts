import * as THREE from 'three';
import { fuse } from './stead.ts';
import type { Warren } from './warren.ts';

/**
 * What stands in the Wreckers' Hold beyond rock (zone `hold`): the wreckers live among what they took off drowned
 * ships. Crates and tarred barrels along the walls, coils of rope, a counting desk, a rack of stolen ships'
 * lanterns, a hull's ribs, an anchor, archery butts in the gallery, powder kegs, and in the last hall the
 * Wreck-King's chair of ships' timbers under a ring of some sixty hanging lanterns. Two chambers stand
 * ankle-deep in sea water. Everything solid is joined into one mesh a material; the lanterns' lights are point
 * lights, of which the game only ever lights the nearest few.
 *
 * Things stand towards the walls, so the middle of each chamber stays free for those who live there.
 */
export function furnishHold(hold: Warren, obstacles: { x: number; z: number; r: number }[]): THREE.Group {
  const group = new THREE.Group();
  const solid = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#6a5236', roughness: 0.95, flatShading: true });
  const tarred = new THREE.MeshStandardMaterial({ color: '#2b2520', roughness: 0.85, flatShading: true });
  const iron = new THREE.MeshStandardMaterial({ color: '#4d5158', roughness: 0.55, metalness: 0.55, flatShading: true });
  const hemp = new THREE.MeshStandardMaterial({ color: '#a08a5c', roughness: 1, flatShading: true });
  const straw = new THREE.MeshStandardMaterial({ color: '#c9b070', roughness: 1, flatShading: true });
  const paint = new THREE.MeshStandardMaterial({ color: '#8c2f26', roughness: 0.9, flatShading: true });
  const flame = new THREE.MeshBasicMaterial({ color: '#ffd27a' });

  let seed = 2741;
  const rand = (): number => ((seed = (seed * 16807) % 2147483647) % 1000) / 1000;
  const put = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, turn: [number, number, number] = [0, 0, 0]): void => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(...turn);
    solid.add(mesh);
  };
  const box = (w: number, h: number, d: number): THREE.BoxGeometry => new THREE.BoxGeometry(w, h, d);
  const drum = (top: number, bottom: number, h: number, sides = 8): THREE.CylinderGeometry => new THREE.CylinderGeometry(top, bottom, h, sides);
  /** A spot in a chamber, so far from its middle, as a place in the world. */
  const at = (room: string, dx: number, dz: number): [number, number] => hold.inRoom(room, dx, dz);
  const blocks = (x: number, z: number, r: number): void => void obstacles.push({ x, z, r });

  const crate = (x: number, z: number, size: number, y = 0): void => put(box(size, size, size), wood, x, y + size / 2, z, [0, rand() * 1.5, 0]);
  const barrel = (x: number, z: number, y = 0, lying = false): void => {
    put(drum(0.4, 0.36, 1, 9), tarred, x, y + (lying ? 0.4 : 0.5), z, lying ? [0, rand() * 3, Math.PI / 2] : [0, 0, 0]);
    if (!lying) for (const high of [0.2, 0.8]) put(new THREE.TorusGeometry(0.4, 0.03, 4, 9), iron, x, y + high, z, [Math.PI / 2, 0, 0]);
  };
  /** A heap of salvage against the wall: crates on crates, a barrel or two beside them. */
  const heap = ([x, z]: [number, number]): void => {
    crate(x, z, 1.1);
    crate(x + 1.15, z + 0.2, 0.9);
    crate(x + 0.3, z + 0.1, 0.75, 1.1);
    barrel(x - 1.0, z + 0.3);
    if (rand() > 0.4) barrel(x - 0.7, z - 0.9, 0, true);
    blocks(x + 0.2, z, 1.5);
  };
  /** A ship's lantern: a small iron cage round a light, hung from the roof by a chain or stood on something. */
  const lantern = ([x, z]: [number, number], y: number, hung = true, lit = true): void => {
    put(new THREE.OctahedronGeometry(0.17, 0), flame, x, y, z);
    put(new THREE.ConeGeometry(0.24, 0.2, 6), iron, x, y + 0.28, z);
    put(drum(0.2, 0.16, 0.08, 6), iron, x, y - 0.22, z);
    for (const [px, pz] of [[0.16, 0.16], [-0.16, 0.16], [0.16, -0.16], [-0.16, -0.16]]) put(box(0.03, 0.44, 0.03), iron, x + px, y, z + pz);
    if (hung) put(box(0.03, 7.4 - y, 0.03), iron, x, y + 0.36 + (7.4 - y) / 2, z);
    if (!lit) return;
    const light = new THREE.PointLight('#ffb85a', 16, 17, 2);
    light.position.set(x, y, z);
    group.add(light);
  };
  /** A coil of rope lying on the floor. */
  const coil = ([x, z]: [number, number]): void => {
    for (let turn = 0; turn < 3; turn++) put(new THREE.TorusGeometry(0.55 - turn * 0.06, 0.09, 5, 12), hemp, x, 0.09 + turn * 0.16, z, [Math.PI / 2, 0, 0]);
  };
  /** Sea water standing ankle-deep over a chamber's floor. */
  const flooded = (room: string, r: number): void => {
    const sheet = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshStandardMaterial({ color: '#1f5152', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.6, depthWrite: false }));
    sheet.rotation.x = -Math.PI / 2;
    const [x, z] = at(room, 0, 0);
    sheet.position.set(x, 0.09, z);
    group.add(sheet);
  };

  // The way in: two lanterns, and the first of what was carried down.
  lantern(at('sea-gate', -4.5, 2), 2.6);
  lantern(at('sea-gate', 4.5, -2), 2.6);
  heap(at('sea-gate', -5.5, -3.5));

  // The salvage yard: what came off the last wrecks, not yet sorted.
  for (const [dx, dz] of [[-7.5, 2.5], [7.2, 3.5], [-6, -6], [6.5, -5.5]]) heap(at('salvage-yard', dx, dz));
  lantern(at('salvage-yard', 0, 0), 4.2);

  // The rope walk: coils, and a long bench the rope is laid on.
  for (const [dx, dz] of [[-5, 3], [-3.6, 4.6], [5.4, -2], [4, -4.4], [-5.5, -3]]) coil(at('rope-walk', dx, dz));
  {
    const [x, z] = at('rope-walk', 6, 2);
    put(box(0.5, 0.7, 6), wood, x, 0.35, z, [0, 0.5, 0]);
    blocks(x, z, 1.4);
  }
  lantern(at('rope-walk', -1, -5.5), 3.4);

  // The tar store: barrels in rows.
  for (let i = 0; i < 9; i++) barrel(at('tar-store', -6.2 + (i % 3) * 0.95, 3)[0], at('tar-store', 0, 2.2 + Math.floor(i / 3) * 0.95)[1]);
  blocks(...at('tar-store', -5.2, 3.2), 2);
  for (let i = 0; i < 4; i++) barrel(at('tar-store', 5.5 + (i % 2) * 0.95, 0)[0], at('tar-store', 0, -3.5 - Math.floor(i / 2) * 0.95)[1], 0, i === 3);
  blocks(...at('tar-store', 6, -4), 1.5);
  lantern(at('tar-store', 0, 6), 3.2);

  // The counting house: the quartermaster's desk with her ledger, a strongbox, shelves of tally sticks.
  {
    const [x, z] = at('counting-house', -8, -3);
    put(box(2.4, 0.12, 1.2), wood, x, 0.92, z, [0, 0.5, 0]);
    for (const [px, pz] of [[-1, -0.45], [1, -0.45], [-1, 0.45], [1, 0.45]]) put(box(0.12, 0.9, 0.12), wood, x + px * Math.cos(0.5) + pz * Math.sin(0.5), 0.45, z - px * Math.sin(0.5) + pz * Math.cos(0.5));
    put(box(0.7, 0.1, 0.5), paint, x, 1.03, z, [0, 0.9, 0]);
    blocks(x, z, 1.5);
    lantern([x + 0.9, z - 0.2], 1.25, false);
    const [sx, sz] = at('counting-house', 8.2, -2.5);
    put(box(1.5, 0.9, 1), tarred, sx, 0.45, sz, [0, -0.6, 0]);
    for (const high of [0.2, 0.7]) put(box(1.56, 0.06, 1.06), iron, sx, high, sz, [0, -0.6, 0]);
    blocks(sx, sz, 1.2);
    heap(at('counting-house', 7, 6.5));
    lantern(at('counting-house', 0, 7), 4);
  }

  // The tide cellar stands in sea water; so does the flooded hold, with a broken mast lying across it.
  flooded('tide-cellar', 9.4);
  for (const [dx, dz] of [[-6, 2], [5.5, -4.5], [3, 6.5]]) crate(...at('tide-cellar', dx, dz), 1, -0.35);
  lantern(at('tide-cellar', -2, -6.5), 3);
  flooded('flooded-hold', 12.4);
  {
    const [x, z] = at('flooded-hold', -8, 6);
    put(drum(0.32, 0.4, 9, 8), wood, x + 2, 0.5, z, [0, 0.7, Math.PI / 2 - 0.08]);
    put(box(0.14, 0.14, 3.4), wood, x + 4.2, 0.95, z - 1.9, [0, 0.7, 0.2]);
    blocks(x + 2, z, 1.2);
    lantern(at('flooded-hold', 9.5, -5), 3.6);
    lantern(at('flooded-hold', -9, -6.5), 3.6);
  }

  // The lamp store: the lanterns of drowned ships on a long rack, most of them dark, a few still burning.
  {
    const [x, z] = at('lamp-store', 0, -7.6);
    for (const high of [0.9, 1.7]) put(box(7, 0.1, 0.7), wood, x, high, z);
    for (const side of [-3.4, 0, 3.4]) put(box(0.14, 1.8, 0.7), wood, x + side, 0.9, z);
    blocks(x - 2.2, z, 1.3);
    blocks(x + 2.2, z, 1.3);
    for (let i = 0; i < 12; i++) lantern([x - 3 + (i % 6) * 1.2, z], i < 6 ? 1.22 : 2.02, false, i === 2 || i === 9);
    heap(at('lamp-store', -6.8, 3.5));
    lantern(at('lamp-store', 5.5, 5), 3.2);
  }

  // The bone reef: the ribs of a hull they hauled in whole, picked clean.
  for (let i = 0; i < 5; i++) {
    const [x, z] = at('bone-reef', -4.4 + i * 2.2, -5.6 + (i % 2) * 0.5);
    put(new THREE.TorusGeometry(2.4, 0.13, 5, 10, Math.PI), wood, x, 0, z, [0, Math.PI / 2 + (i - 2) * 0.05, 0]);
  }
  put(box(10.4, 0.3, 0.3), wood, at('bone-reef', 0, -5.4)[0], 0.15, at('bone-reef', 0, -5.4)[1]);
  blocks(...at('bone-reef', -2.6, -5.6), 1.3);
  blocks(...at('bone-reef', 2.6, -5.6), 1.3);
  lantern(at('bone-reef', 0, 5.5), 3);

  // The chain room: an anchor against the wall and the chain it came on.
  {
    const [x, z] = at('chain-room', 6, -3);
    put(box(0.26, 3.4, 0.26), iron, x, 1.8, z, [0, 0.4, 0.22]);
    put(new THREE.TorusGeometry(1.15, 0.14, 5, 10, Math.PI), iron, x + 0.3, 0.75, z, [0, 0.4, Math.PI]);
    put(new THREE.TorusGeometry(0.28, 0.07, 5, 8), iron, x - 0.36, 3.5, z, [0, 0.4, 0]);
    put(box(1.5, 0.16, 0.16), wood, x - 0.3, 3.05, z, [0, 0.4, 0.22]);
    for (let link = 0; link < 9; link++) put(new THREE.TorusGeometry(0.2, 0.06, 4, 7), iron, x - 1.4 - link * 0.3, 0.1 + (link % 2) * 0.08, z + 1 + Math.sin(link) * 0.4, [Math.PI / 2, 0, link]);
    blocks(x, z, 1.4);
    heap(at('chain-room', -6, 3.5));
    lantern(at('chain-room', -1, -6), 3);
  }

  // The gallery: Deadeye's butts at the far wall, straw rounds on legs, painted in rings.
  for (const dx of [-5, 0, 5]) {
    const [x, z] = at('gallery', dx, -9.6);
    put(drum(0.95, 0.95, 0.34, 14), straw, x, 1.5, z, [Math.PI / 2, 0, 0]);
    put(drum(0.5, 0.5, 0.36, 12), paint, x, 1.5, z, [Math.PI / 2, 0, 0]);
    for (const side of [-0.6, 0.6]) put(box(0.1, 1.9, 0.1), wood, x + side, 0.85, z - 0.25, [0.2, 0, side * 0.2]);
    blocks(x, z, 1);
  }
  lantern(at('gallery', -8.5, 3), 3.4);
  lantern(at('gallery', 8.5, 3), 3.4);

  // The trophy hall: wheels and name boards of the ships they drowned.
  for (const [dx, dz, turn] of [[-7.2, -2, 1.1], [7, -3, -1.0]]) {
    const [x, z] = at('trophy-hall', dx, dz);
    put(new THREE.TorusGeometry(0.9, 0.09, 5, 12), wood, x, 1.5, z, [0, turn, 0]);
    for (let spoke = 0; spoke < 4; spoke++) put(box(2.2, 0.08, 0.08), wood, x, 1.5, z, [0, turn, (spoke * Math.PI) / 4]);
    put(box(0.16, 1.5, 0.16), wood, x, 0.75, z);
    blocks(x, z, 1);
  }
  for (const [dx, dz, turn] of [[-3, -8.2, 0.1], [0.5, -8.6, -0.05], [4, -8, -0.2]]) put(box(2.6, 0.5, 0.1), paint, at('trophy-hall', dx, dz)[0], 1.4 + (dx % 2) * 0.3, at('trophy-hall', dx, dz)[1], [0.12, turn, 0]);
  lantern(at('trophy-hall', 0, 4), 3.6);

  // The powder room: kegs stacked up the wall. Nobody carries a flame in here: its one lantern hangs by the way in.
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) put(drum(0.34, 0.3, 0.8, 8), tarred, at('powder-room', 5 + i * 0.75 + row * 0.38, 0)[0], 0.35 + row * 0.62, at('powder-room', 0, -5.5)[1], [Math.PI / 2, 0, 0]);
  blocks(...at('powder-room', 6.2, -5.5), 1.6);
  heap(at('powder-room', -6.5, -3));
  lantern(at('powder-room', -2, 7.4), 3);

  // The throat: two fire bowls where the way narrows before the last hall.
  for (const dx of [-5, 5]) {
    const [x, z] = at('the-throat', dx, -3);
    put(drum(0.7, 0.3, 0.5, 8), iron, x, 1.05, z);
    put(drum(0.12, 0.2, 0.8, 6), iron, x, 0.4, z);
    put(new THREE.OctahedronGeometry(0.42, 0), flame, x, 1.42, z);
    blocks(x, z, 0.9);
    const light = new THREE.PointLight('#ff9a4a', 20, 18, 2);
    light.position.set(x, 1.8, z);
    group.add(light);
  }

  // The last hall: the Wreck-King's chair of ships' timbers, and over it every lantern he ever took.
  {
    const [x, z] = at('wreck-throne', 0, -8);
    put(box(3.2, 0.6, 2.6), tarred, x, 0.3, z);
    put(box(2.6, 0.5, 2), wood, x, 0.85, z);
    put(box(2.8, 4.4, 0.4), wood, x, 2.8, z - 1.05, [-0.06, 0, 0]);
    for (const side of [-1.5, 1.5]) {
      put(box(0.4, 1.5, 2.2), wood, x + side, 1.5, z);
      put(drum(0.16, 0.22, 5.6, 6), wood, x + side * 1.25, 2.8, z - 1.2, [0, 0, side * 0.08]);
    }
    put(new THREE.TorusGeometry(1, 0.1, 5, 12), wood, x, 4.3, z - 0.82, [0, 0, 0]);
    for (let spoke = 0; spoke < 4; spoke++) put(box(2.4, 0.09, 0.09), wood, x, 4.3, z - 0.82, [0, 0, (spoke * Math.PI) / 4]);
    blocks(x, z, 2.1);
    // Sixty-three lanterns in three rings under the roof. They are one mesh of small lights; four lamps among
    // them carry the light.
    const hearts = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16, 0), flame, 63);
    const caps = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.18, 6), iron, 63);
    const chains = new THREE.InstancedMesh(box(0.03, 1, 0.03), iron, 63);
    const spot = new THREE.Object3D();
    for (let i = 0; i < 63; i++) {
      const ring = i % 3;
      const turn = (i / 63) * Math.PI * 2 + ring * 0.37;
      const far = 3.2 + ring * 2.7 + rand() * 1.2;
      const high = 3.4 + rand() * 2.6;
      spot.position.set(x + Math.cos(turn) * far, high, z + 3 + Math.sin(turn) * far);
      spot.scale.setScalar(1);
      spot.updateMatrix();
      hearts.setMatrixAt(i, spot.matrix);
      spot.position.y = high + 0.26;
      spot.updateMatrix();
      caps.setMatrixAt(i, spot.matrix);
      spot.position.y = high + 0.3 + (7.5 - high) / 2;
      spot.scale.set(1, 7.5 - high, 1);
      spot.updateMatrix();
      chains.setMatrixAt(i, spot.matrix);
    }
    group.add(hearts, caps, chains);
    for (const [dx, dz] of [[-6, 0], [6, 0], [0, 7], [0, -5]]) {
      const light = new THREE.PointLight('#ffb85a', 22, 22, 2);
      light.position.set(x + dx, 4.4, z + 3 + dz);
      group.add(light);
    }
    for (const [dx, dz] of [[-11, -4], [11.5, -3], [-9.5, 6.5], [10, 7]]) heap(at('wreck-throne', dx, dz));
  }

  fuse(solid);
  group.add(solid);
  return group;
}
