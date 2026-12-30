import * as THREE from 'three';
import { fuse } from './stead.ts';
import { grassTexture } from './textures.ts';
import { grove, type TreeKind } from './treekinds.ts';
import type { Warren } from './warren.ts';

/**
 * A land that is laid out like a warren but is no cave: a deep jungle (the Howling Wilds, zone `wilds`). Its
 * chambers are clearings, its tunnels are trodden paths, and where a cave has rock it has trees: a close ring of
 * jungle giants, palms and mangroves round everything that can be walked, thinning out behind, and at their feet
 * a hedge of great leaves that closes the wall at eye height. There is no roof; the land's air is a green murk in
 * which no sky shows.
 *
 * The ground is one sheet with a colour at each corner: trodden earth where one walks, leaf litter towards the
 * edge, dark undergrowth beyond; a clearing named in `SANDS` is dry sand (the scorpions' ground). The trees are
 * drawn as a few groves, one for each stretch of the land from north to south, so that the stretches out of
 * view are not drawn at all.
 *
 * What stands in the clearings is built here too: fallen trunks, mossy stones, the drum tree, the snake's pit,
 * the scorpion's nest, and at the far end the Thunderback's hollow with its ledge of rock. Things stand towards
 * the edges; whoever lives there has the middle.
 */

/** The clearings that are dry sand instead of earth. */
const SANDS = ['thorn-ring', 'sting-sands', 'needle-nest'];
/** How near the walkable ground the first trees stand, how far the close ring reaches, and where the wood ends. */
const TREES_FROM = 1.6;
const RING = 8.5;
const WOOD = 24;
/** The trees of the close ring and of the wood behind it. */
const NEAR_KINDS: TreeKind[] = ['kapok', 'palm', 'kapok', 'mangrove', 'palm', 'kapok'];
const FAR_KINDS: TreeKind[] = ['palm', 'acacia', 'mangrove', 'palm'];
/** How many stretches the wood is drawn in. */
const STRETCHES = 5;

export function raiseJungle(wilds: Warren, obstacles: { x: number; z: number; r: number }[]): THREE.Group {
  const group = new THREE.Group();
  let seed = 3391;
  const rand = (): number => ((seed = (seed * 16807) % 2147483647) % 100000) / 100000;
  /** Soft noise over the ground, the same wherever it is asked: for colour that wanders. */
  const wander = (x: number, z: number): number => 0.5 + 0.25 * Math.sin(x * 0.21 + Math.cos(z * 0.17) * 1.7) + 0.25 * Math.sin(z * 0.29 - x * 0.13 + 2.1);
  const sandy = wilds.rooms.filter((room) => SANDS.includes(room.id));
  const span = wilds.r + WOOD + 4;

  // The ground.
  {
    const cells = Math.round((span * 2) / 2.4);
    const sheet = new THREE.PlaneGeometry(span * 2, span * 2, cells, cells).rotateX(-Math.PI / 2).translate(wilds.x, 0, wilds.z);
    const place = sheet.attributes.position;
    const tint = new Float32Array(place.count * 3);
    const [earth, litter, deep, sand, shade] = ['#8a7350', '#5d6a35', '#22401f', '#c9b07a', new THREE.Color()].map((colour) => (typeof colour === 'string' ? new THREE.Color(colour) : colour));
    for (let i = 0; i < place.count; i++) {
      const [x, z] = [place.getX(i), place.getZ(i)];
      const edge = wilds.edge(x, z);
      const mix = wander(x, z);
      // Inside: earth, with litter drifting over it; towards and past the edge the undergrowth takes over.
      shade.copy(earth).lerp(litter, 0.25 + 0.5 * mix);
      const dry = Math.max(0, ...sandy.map((room) => 1 - Math.min(Math.max((Math.hypot(x - room.x, z - room.z) - room.r + 3.5) / 3.5, 0), 1)));
      if (dry > 0) shade.lerp(sand, dry * (0.7 + 0.3 * mix));
      shade.lerp(deep, Math.min(Math.max((edge + 2.2) / 3.4, 0), 1));
      shade.multiplyScalar(0.86 + 0.28 * wander(x * 2.3 + 9, z * 2.3 - 4));
      tint.set([shade.r, shade.g, shade.b], i * 3);
    }
    sheet.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    const picture = grassTexture();
    picture.wrapS = picture.wrapT = THREE.RepeatWrapping;
    picture.repeat.set(span / 4, span / 4);
    group.add(new THREE.Mesh(sheet, new THREE.MeshStandardMaterial({ map: picture, vertexColors: true, roughness: 1 })));
  }

  // The trees: a close ring round all that can be walked, a thinner wood behind it. Each stands where a grid of
  // places says, pushed about a little, so nothing stands in a row.
  {
    const stretches: { near: { x: number; y: number; z: number; turn: number; size: number }[]; far: { x: number; y: number; z: number; turn: number; size: number }[] }[] = Array.from({ length: STRETCHES }, () => ({ near: [], far: [] }));
    const step = 3.9;
    for (let gx = -span; gx <= span; gx += step) {
      for (let gz = -span; gz <= span; gz += step) {
        const [x, z] = [wilds.x + gx + (rand() - 0.5) * step * 0.8, wilds.z + gz + (rand() - 0.5) * step * 0.8];
        const [chance, tall, turn] = [rand(), rand(), rand() * Math.PI * 2];
        const edge = wilds.edge(x, z);
        if (edge < TREES_FROM || edge > WOOD) continue;
        const close = edge < RING;
        if (chance > (close ? 0.86 : 0.2)) continue;
        const stretch = stretches[Math.min(Math.floor(((z - wilds.z + span) / (span * 2)) * STRETCHES), STRETCHES - 1)];
        (close ? stretch.near : stretch.far).push({ x, y: 0, z, turn, size: 6.6 + tall * 1.9 });
      }
    }
    for (const stretch of stretches) group.add(grove(stretch.near, NEAR_KINDS), grove(stretch.far, FAR_KINDS));
  }

  // The hedge of great leaves at the trees' feet: one small plant of a few broad blades, set many times along the
  // edge of all that can be walked.
  {
    const blades: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 7; i++) {
      const turn = (i / 7) * Math.PI * 2 + (i % 2) * 0.3;
      const [lean, long] = [0.5 + (i % 3) * 0.22, 1.15 + (i % 2) * 0.35];
      // A blade is a broad leaf: narrow at the foot, widest past its middle, and bending over, so that its tip hangs
      // out and down instead of standing up like a spike.
      const blade = new THREE.BufferGeometry();
      const out = long * lean;
      blade.setAttribute('position', new THREE.Float32BufferAttribute([
        0, 0, 0,
        -0.2, long * 0.42, out * 0.22, 0.2, long * 0.42, out * 0.22,
        -0.33, long * 0.78, out * 0.6, 0.33, long * 0.78, out * 0.6,
        0, long * 0.74, out * 1.12,
      ], 3));
      blade.setIndex([0, 2, 1, 1, 2, 4, 1, 4, 3, 3, 4, 5]);
      const dark = new THREE.Color(['#2f6a2c', '#3f7f33', '#27592a'][i % 3]);
      const pale = dark.clone().lerp(new THREE.Color('#a8d060'), 0.5);
      const foot = dark.clone().multiplyScalar(0.55);
      blade.setAttribute('color', new THREE.Float32BufferAttribute([foot.r, foot.g, foot.b, dark.r, dark.g, dark.b, dark.r, dark.g, dark.b, dark.r, dark.g, dark.b, dark.r, dark.g, dark.b, pale.r, pale.g, pale.b], 3));
      blades.push(blade.rotateY(turn));
    }
    const holder = new THREE.Group();
    const leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, flatShading: true });
    for (const blade of blades) holder.add(new THREE.Mesh(blade, leaf));
    fuse(holder);
    const plant = (holder.children[0] as THREE.Mesh).geometry;
    const spots: [number, number, number, number][] = [];
    const step = 1.25;
    for (let gx = -span; gx <= span; gx += step) {
      for (let gz = -span; gz <= span; gz += step) {
        const [x, z] = [wilds.x + gx + (rand() - 0.5) * step, wilds.z + gz + (rand() - 0.5) * step];
        const [chance, size, turn] = [rand(), rand(), rand() * Math.PI * 2];
        const edge = wilds.edge(x, z);
        if (edge < 0.35 || edge > 4.2 || chance > (edge < 2.2 ? 0.8 : 0.45)) continue;
        spots.push([x, z, 0.8 + size * 0.85, turn]);
      }
    }
    const stretches: [number, number, number, number][][] = Array.from({ length: STRETCHES }, () => []);
    for (const spot of spots) stretches[Math.min(Math.floor(((spot[1] - wilds.z + span) / (span * 2)) * STRETCHES), STRETCHES - 1)].push(spot);
    const at = new THREE.Object3D();
    for (const those of stretches) {
      const hedge = new THREE.InstancedMesh(plant, leaf, those.length);
      those.forEach(([x, z, size, turn], i) => {
        at.position.set(x, 0, z);
        at.rotation.set(0, turn, 0);
        at.scale.set(size, size * 1.15, size);
        at.updateMatrix();
        hedge.setMatrixAt(i, at.matrix);
      });
      group.add(hedge);
    }
  }

  // What stands in the clearings.
  const solid = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: '#4a3a2a', roughness: 1, flatShading: true });
  const moss = new THREE.MeshStandardMaterial({ color: '#4f6a3a', roughness: 1, flatShading: true });
  const stone = new THREE.MeshStandardMaterial({ color: '#6d7468', roughness: 0.95, flatShading: true });
  const bone = new THREE.MeshStandardMaterial({ color: '#d8d0b8', roughness: 0.9, flatShading: true });
  const vine = new THREE.MeshStandardMaterial({ color: '#3a6a2f', roughness: 1, flatShading: true });
  const bloom = new THREE.MeshBasicMaterial({ color: '#ffd9f0' });
  const put = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, turn: [number, number, number] = [0, 0, 0]): void => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(...turn);
    solid.add(mesh);
  };
  const at = (room: string, dx: number, dz: number): [number, number] => wilds.inRoom(room, dx, dz);
  const blocks = (x: number, z: number, r: number): void => void obstacles.push({ x, z, r });
  /** A fallen trunk lying on the ground, moss along its upper side. */
  const fallen = ([x, z]: [number, number], long: number, thick: number, turn: number): void => {
    put(new THREE.CylinderGeometry(thick, thick * 1.15, long, 8), bark, x, thick * 0.9, z, [0, turn, Math.PI / 2]);
    put(new THREE.CylinderGeometry(thick * 0.7, thick * 0.8, long * 0.7, 6), moss, x, thick * 1.35, z, [0, turn, Math.PI / 2]);
    for (let along = -long / 2 + 1; along < long / 2; along += 1.6) blocks(x + Math.cos(turn) * along, z - Math.sin(turn) * along, thick + 0.35);
  };
  /** A mossy stone, or a heap of them. */
  const rock = ([x, z]: [number, number], size: number, heap = 1): void => {
    for (let i = 0; i < heap; i++) {
      const [dx, dz, big] = [i ? (rand() - 0.5) * size * 1.8 : 0, i ? (rand() - 0.5) * size * 1.8 : 0, size * (i ? 0.45 + rand() * 0.35 : 1)];
      put(new THREE.DodecahedronGeometry(big, 0), i % 2 ? moss : stone, x + dx, big * 0.55, z + dz, [rand(), rand() * 3, rand()]);
    }
    blocks(x, z, size * 0.9);
  };
  /** A stump as high as a hip. */
  const stump = ([x, z]: [number, number], thick: number): void => {
    put(new THREE.CylinderGeometry(thick * 0.85, thick * 1.2, 0.9, 9), bark, x, 0.45, z);
    put(new THREE.CylinderGeometry(thick * 0.8, thick * 0.8, 0.06, 9), moss, x, 0.92, z);
    blocks(x, z, thick + 0.2);
  };
  /** A pale flower that glows a little: something to steer by in the murk. */
  const orchid = ([x, z]: [number, number], high: number): void => {
    put(new THREE.CylinderGeometry(0.03, 0.05, high, 5), vine, x, high / 2, z, [0.12, 0, 0.1]);
    put(new THREE.OctahedronGeometry(0.2, 0), bloom, x + 0.05, high + 0.1, z + 0.06);
  };
  /** A rib or a long bone standing in the ground. */
  const rib = ([x, z]: [number, number], high: number, turn: number): void => put(new THREE.TorusGeometry(high, 0.09, 5, 9, Math.PI * 0.6), bone, x, 0, z, [0, turn, 0.2]);

  // The trailhead: the gate one came through, seen from inside, and the first stones.
  rock(at('trailhead', -5.5, -1), 1.3, 3);
  orchid(at('trailhead', 4.5, -4), 1.1);
  // The chatter glade: a trunk the monkeys sit on.
  fallen(at('chatter-glade', -5, 5.5), 7, 0.55, 0.5);
  stump(at('chatter-glade', 7.2, -3), 0.7);
  // The fallen giant: one enormous trunk across the clearing's far side.
  fallen(at('fallen-giant', 0, -5.6), 12, 0.95, 0.12);
  rock(at('fallen-giant', -5.8, 3.4), 1, 2);
  // The fern hollow and the orchid bank: flowers that glow.
  for (const [dx, dz] of [[-6, -4], [5.5, -5.5], [7, 3], [-7.2, 3.6]]) orchid(at('fern-hollow', dx, dz), 0.9 + rand() * 0.7);
  for (const [dx, dz] of [[-5, -4.5], [-6.4, 1], [4, -6], [6, 2.5], [0.5, 6.6]]) orchid(at('orchid-bank', dx, dz), 0.8 + rand() * 0.9);
  rock(at('orchid-bank', 5.5, -3.5), 1.1, 2);
  // The drum tree: a hollow trunk as wide as a hut, standing, with bones hung on it. Okk stands before it.
  {
    const [x, z] = at('drum-tree', 0, -8.2);
    put(new THREE.CylinderGeometry(1.7, 2.3, 5.2, 10, 1, true), bark, x, 2.6, z);
    put(new THREE.CylinderGeometry(1.75, 1.75, 0.2, 10), bone, x, 5.25, z);
    for (const turn of [0.4, 1.5, 2.6, 4.2, 5.4]) put(new THREE.BoxGeometry(0.08, 1.4, 0.08), bone, x + Math.sin(turn) * 2.1, 2.9, z + Math.cos(turn) * 2.1, [0, 0, 0.1]);
    blocks(x, z, 2.5);
    rock(at('drum-tree', 8.5, 2), 1.2, 3);
    fallen(at('drum-tree', -8, 4), 5, 0.5, 1.1);
  }
  // The thorn ring and the sting sands: dry ground, pale stones, old shells of scorpions.
  for (const [room, list] of [['thorn-ring', [[-6.5, -3], [6, 4.5], [1, -7.2]]], ['sting-sands', [[6.4, -3.2], [-6, 4], [-2, -7]]]] as const) for (const [dx, dz] of list) rock(at(room, dx, dz), 0.9 + rand() * 0.5, 2);
  // The coil pit: a ring of standing stones round the Great Coil's bed, and ribs of what she ate.
  for (let i = 0; i < 9; i++) {
    const turn = (i / 9) * Math.PI * 2 + 0.2;
    const [x, z] = at('coil-pit', Math.sin(turn) * 10.4, Math.cos(turn) * 10.4);
    put(new THREE.BoxGeometry(0.9, 2.2 + (i % 3) * 0.5, 0.6), i % 2 ? moss : stone, x, 1.1 + (i % 3) * 0.25, z, [0.06 * (i % 2 ? 1 : -1), turn, 0.08]);
    blocks(x, z, 0.8);
  }
  rib(at('coil-pit', 6, 3), 1.2, 0.6);
  rib(at('coil-pit', -6.5, -2.5), 1.5, 2.4);
  // The hanging garden: vines down to the ground, flowers on them.
  for (let i = 0; i < 9; i++) {
    const turn = (i / 9) * Math.PI * 2;
    const [x, z] = at('hanging-garden', Math.sin(turn) * 8.2, Math.cos(turn) * 8.2);
    put(new THREE.BoxGeometry(0.07, 6.5, 0.07), vine, x, 3.6, z, [0.05, 0, 0.04 * (i % 2 ? 1 : -1)]);
    if (i % 3 === 0) put(new THREE.OctahedronGeometry(0.18, 0), bloom, x + 0.1, 2.2 + (i % 2), z);
  }
  // Old Needletail's nest: a low mound of pale stones and the husks of what it has outgrown.
  for (let i = 0; i < 7; i++) {
    const turn = (i / 7) * Math.PI * 2 + 0.5;
    rock(at('needle-nest', Math.sin(turn) * 9.6, Math.cos(turn) * 9.6), 1 + (i % 3) * 0.3, 2);
  }
  // The bone glade: what the prowlers leave.
  for (const [dx, dz, turn] of [[-5, -4, 0.3], [4.5, -5.5, 1.9], [6.5, 2, 3.4], [-6, 4.2, 5]]) rib(at('bone-glade', dx, dz), 1 + rand() * 0.6, turn);
  rock(at('bone-glade', 0.5, -7.4), 1.2, 2);
  // The howling steps: slabs of stone like a stair, where the troop sits and calls.
  for (let i = 0; i < 4; i++) {
    const [x, z] = at('howling-steps', -6.5 + i * 1.5, -5.5 - i * 0.6);
    put(new THREE.BoxGeometry(2.6, 0.5 + i * 0.5, 1.6), i % 2 ? moss : stone, x, (0.5 + i * 0.5) / 2, z, [0, 0.3, 0]);
    blocks(x, z, 1.2);
  }
  // The vine maze and the hush: trunks across the way, and the last flowers.
  fallen(at('vine-maze', -2, -5), 8, 0.6, -0.4);
  fallen(at('vine-maze', 4.5, 3.5), 5, 0.45, 1.2);
  orchid(at('the-hush', -5.5, -3), 1.3);
  orchid(at('the-hush', 5.5, -3), 1.3);
  // Thunder Hollow: the Thunderback's ledge of rock at the back, great stones to both sides, torn trunks and bones.
  {
    const [x, z] = at('thunder-hollow', 0, -11.5);
    put(new THREE.BoxGeometry(9, 1.3, 4.2), stone, x, 0.65, z, [0, 0.05, 0]);
    put(new THREE.BoxGeometry(6, 1.1, 2.6), moss, x - 0.4, 1.8, z - 0.9, [0, -0.08, 0.03]);
    for (let across = -4; across <= 4; across += 1.6) blocks(x + across, z, 2.1);
    for (const [dx, dz, size] of [[-10.5, -5, 2.2], [10.8, -4.5, 2.4], [-12.5, 3, 1.7], [12.2, 4, 1.8]]) rock(at('thunder-hollow', dx, dz), size, 3);
    fallen(at('thunder-hollow', -8, 8.5), 7, 0.7, 0.7);
    fallen(at('thunder-hollow', 8.5, 9), 6, 0.6, -0.6);
    for (const [dx, dz, turn] of [[-5.5, -7.5, 0.4], [5.8, -7.8, 2.6], [-3, -9.6, 1.4], [3.4, -9.4, 4.4]]) rib(at('thunder-hollow', dx, dz), 1.5 + rand() * 0.8, turn);
    for (let i = 0; i < 12; i++) {
      const turn = (i / 12) * Math.PI * 2;
      // None hangs in the way in, on the hollow's south side.
      if (Math.cos(turn) > 0.6) continue;
      const [vx, vz] = at('thunder-hollow', Math.sin(turn) * 15, Math.cos(turn) * 15);
      put(new THREE.BoxGeometry(0.09, 7, 0.09), vine, vx, 3.8, vz, [0.04, 0, 0.05 * (i % 2 ? 1 : -1)]);
    }
  }

  fuse(solid);
  group.add(solid);
  return group;
}
