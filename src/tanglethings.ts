import * as THREE from 'three';
import { fallenColumn } from './standingstones.ts';
import { HEDGE, oldRoadGate, oldRoadThicket } from './oldroad.ts';
import { BANNERS, FLATS, LANDING, STONES, TANGLE_GATE, TANGLE_IN, TANGLE_REACH, TANGLE_SOUTH, WILDS_GATE } from './tangleplan.ts';

/**
 * What stands in the Tangle beyond the small things of its plan (src/tangleplan.ts): the Landward Gate as it
 * looks from the mainland, the gate of leaning trunks into the Howling Wilds, the four banners over the camp,
 * the smugglers' boats in the cove, boulders and old bones on the Scorpion Flats and fallen pillars at the old
 * stones. Everything is built in the land's own coordinates and moved to where the land lies as one group.
 */

const flat = (colour: string): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: colour, roughness: 1, flatShading: true });
const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/**
 * The Landward Gate: a wall of pointed logs with a doorway between two posts, its leaves swung open since the
 * four peoples' compact went through it, a torch at either side. Built looking along its own +z; the same gate
 * stands on the island's sand bar and here.
 */
export function landwardGate(): THREE.Group {
  const group = new THREE.Group();
  const [bark, plank, iron] = [flat('#5a4230'), flat('#8a6a44'), flat('#3a3632')];
  const stakes: [number, number][] = [];
  for (let x = -9; x <= 9.01; x += 0.62) if (Math.abs(x) > 1.75) stakes.push([x + Math.sin(x * 3.1) * 0.08, 2.9 + Math.sin(x * 5.3) * 0.35]);
  const logs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.26, 0.3, 1, 6).translate(0, 0.5, 0), bark, stakes.length);
  const tips = new THREE.InstancedMesh(new THREE.ConeGeometry(0.26, 0.6, 6).translate(0, 0.3, 0), bark, stakes.length);
  const dummy = new THREE.Object3D();
  stakes.forEach(([x, high], i) => {
    // The outermost logs may stand in water or on falling ground, so they are sunk deeper.
    const foot = -1.4 * smooth(4.5, 9, Math.abs(x));
    dummy.position.set(x, foot, Math.sin(x * 1.7) * 0.12);
    dummy.rotation.set(Math.sin(x * 2.9) * 0.05, x, Math.cos(x * 4.1) * 0.05);
    dummy.scale.set(1, high - foot, 1);
    dummy.updateMatrix();
    logs.setMatrixAt(i, dummy.matrix);
    dummy.position.y = high;
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    tips.setMatrixAt(i, dummy.matrix);
  });
  group.add(logs, tips);
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, turn = 0): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = turn;
    group.add(mesh);
    return mesh;
  };
  // Two posts and a beam frame the doorway. Each leaf hangs on its post and stands open, swung back along the wall.
  for (const side of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.34, 0.4, 4.2, 7), bark, side * 1.75, 2.1, 0);
    const leaf = new THREE.Group();
    leaf.position.set(side * 1.42, 0, 0.1);
    leaf.rotation.y = side * -1.32;
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.42, 3.1, 0.14), plank);
    board.position.set(side * -0.71, 1.6, 0);
    leaf.add(board);
    for (const y of [0.7, 2.5]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.16, 0.2), iron);
      strap.position.set(side * -0.71, y, 0);
      leaf.add(strap);
    }
    group.add(leaf);
  }
  add(new THREE.BoxGeometry(4.4, 0.4, 0.5), bark, 0, 4.2, 0);
  // The torches: a post, a cage, a flame.
  const flame = new THREE.MeshBasicMaterial({ color: '#ffb45a' });
  for (const side of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.09, 0.11, 2.6, 6), iron, side * 2.9, 1.3, -1.3);
    add(new THREE.ConeGeometry(0.28, 0.5, 6), flame, side * 2.9, 2.85, -1.3);
  }
  return group;
}

/**
 * The gate of the Howling Wilds: two great trunks leaning together with a third across them, vines hanging in
 * the opening, the green dark of the way in between them and a thicket behind and beside, so that the gate
 * stands in a wall of leaves. Built looking along its own +z, the dark behind it at -z.
 */
export function jungleGate(): THREE.Group {
  const gate = new THREE.Group();
  const trunk = flat('#4a3a2a');
  const vines = flat('#3a6a2f');
  const mossy = flat('#4f6a3a');
  const part = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, turn: [number, number, number] = [0, 0, 0]): void => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(...turn);
    gate.add(mesh);
  };
  for (const side of [-1, 1]) {
    part(new THREE.CylinderGeometry(0.42, 0.7, 6.4, 8), trunk, side * 2.5, 2.9, 0, [0, 0, side * 0.32]);
    part(new THREE.DodecahedronGeometry(1.1, 0), mossy, side * 3.6, 0.5, 0.5, [side, 1, 0.4]);
  }
  part(new THREE.CylinderGeometry(0.34, 0.4, 5.6, 7), trunk, 0, 5.5, 0, [0, 0, Math.PI / 2 + 0.06]);
  for (let i = 0; i < 9; i++) part(new THREE.BoxGeometry(0.07, 1.4 + (i % 3) * 0.9, 0.07), vines, -2 + i * 0.5, 5.2 - (1.4 + (i % 3) * 0.9) / 2, 0.15 * (i % 2 ? 1 : -1));
  const opening = new THREE.Shape([new THREE.Vector2(-3.1, 0), new THREE.Vector2(3.1, 0), new THREE.Vector2(1.5, 5.3), new THREE.Vector2(-1.5, 5.3)]);
  const dark = new THREE.Mesh(new THREE.ShapeGeometry(opening), new THREE.MeshBasicMaterial({ color: '#081a0d' }));
  dark.position.set(0, 0, -0.45);
  gate.add(dark);
  const thicket = flat('#1f4a22');
  const deep = flat('#17381b');
  for (const [x, y, z, big, far] of [[-4.6, 1.6, -1.6, 2.4, 0], [4.7, 1.7, -1.5, 2.5, 1], [-3.4, 4.6, -1.9, 2.2, 1], [3.5, 4.8, -1.8, 2.3, 0], [0, 6.6, -1.9, 2.6, 1], [-6.4, 3.2, -2.4, 2.8, 0], [6.6, 3.4, -2.3, 2.9, 1], [-8.4, 1.8, -2.2, 2.6, 1], [8.6, 1.9, -2.4, 2.7, 0], [-2, 7.6, -2.6, 2.4, 0], [2.4, 7.8, -2.5, 2.5, 1]]) {
    part(new THREE.DodecahedronGeometry(big, 0), far ? deep : thicket, x, y, z, [x, y, z]);
  }
  return gate;
}

/** The colours of the four peoples' banners, as they hang on the Landward Gate: elves, humans, dwarves, gnomes. */
const PEOPLES = ['#6a4f9a', '#c9a23a', '#9a3a2a', '#3f7a8a'];

/** One banner on its pole: a long cloth hung from a cross-spar, cut to two tails at its foot. */
function banner(colour: string): THREE.Group {
  const group = new THREE.Group();
  const wood = flat('#5a4230');
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 6.2, 6), wood);
  pole.position.y = 3.1;
  const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 5).rotateZ(Math.PI / 2), wood);
  spar.position.y = 5.9;
  const shape = new THREE.Shape([new THREE.Vector2(-0.55, 0), new THREE.Vector2(0.55, 0), new THREE.Vector2(0.55, -2.5), new THREE.Vector2(0, -2.05), new THREE.Vector2(-0.55, -2.5)]);
  const cloth = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.9, side: THREE.DoubleSide }));
  cloth.position.set(0, 5.85, 0.06);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.1, 0.03), new THREE.MeshStandardMaterial({ color: '#e8d08a', roughness: 0.6, metalness: 0.3 }));
  trim.position.set(0, 5.62, 0.08);
  group.add(pole, spar, cloth, trim);
  return group;
}

/** A clinker boat of some five metres: stations along its length, each a rounded V, and two thwarts across. */
export function boat(tar: string): THREE.Group {
  const group = new THREE.Group();
  const stations = 9, ribs = 6;
  const points: number[] = [];
  for (let s = 0; s <= stations; s++) {
    const along = s / stations;
    // Fine at the bow, full amidships, a little drawn in at the stern.
    const beam = 0.86 * Math.sin(Math.PI * Math.pow(along, 0.72)) * (1 - 0.18 * along) + 0.02;
    const sheer = 0.62 + 0.3 * Math.pow(Math.abs(along - 0.45) * 1.9, 2);
    for (let r = 0; r <= ribs; r++) {
      const round = (r / ribs) * 2 - 1;
      points.push(round * beam * (0.55 + 0.45 * Math.abs(round)), sheer * Math.pow(Math.abs(round), 1.7), (along - 0.5) * 5.2);
    }
  }
  const index: number[] = [];
  for (let s = 0; s < stations; s++) for (let r = 0; r < ribs; r++) {
    const a = s * (ribs + 1) + r, b = a + ribs + 1;
    index.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const hull = new THREE.BufferGeometry();
  hull.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  hull.setIndex(index);
  hull.computeVertexNormals();
  group.add(new THREE.Mesh(hull, new THREE.MeshStandardMaterial({ color: tar, roughness: 1, flatShading: true, side: THREE.DoubleSide })));
  const wood = flat('#8a6a44');
  for (const z of [-0.9, 0.7]) {
    const thwart = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.06, 0.28), wood);
    thwart.position.set(0, 0.42, z);
    group.add(thwart);
  }
  return group;
}

/**
 * Builds the Tangle's own things. `cx` is where the land's middle lies in the world, `high` the ground's height
 * in the land's own coordinates; whatever a walker cannot pass is handed to `obstacles`, and what may stand
 * between the camera and the walker to `occluder`.
 */
export function tangleThings(cx: number, high: (x: number, z: number) => number, kit: { stone: THREE.MeshStandardMaterial; obstacles: { x: number; z: number; r: number }[]; occluder(thing: THREE.Object3D, x: number, z: number, r: number, more?: { x: number; z: number; r: number }[]): void }): THREE.Group {
  const group = new THREE.Group();
  const put = (thing: THREE.Object3D, x: number, z: number, turn = 0, lift = 0): THREE.Object3D => {
    thing.position.set(cx + x, high(x, z) + lift, z);
    thing.rotation.y = turn;
    group.add(thing);
    return thing;
  };
  const stood = (x: number, z: number, r: number): void => void kit.obstacles.push({ x: cx + x, z, r });

  // The Landward Gate: its doorway lies on the way, its torches on the land's side. Its line of logs is a wall.
  const across: [number, number] = [TANGLE_IN[1], -TANGLE_IN[0]];
  const gate = put(landwardGate(), TANGLE_GATE.x, TANGLE_GATE.z, Math.atan2(-TANGLE_IN[0], -TANGLE_IN[1]), -0.05);
  for (let side = -9; side <= 9.01; side += 1.2) if (Math.abs(side) > 1.7) stood(TANGLE_GATE.x + across[0] * side, TANGLE_GATE.z + across[1] * side, 0.9);
  kit.occluder(gate, cx + TANGLE_GATE.x, TANGLE_GATE.z, 5);
  for (const side of [-1, 1]) {
    const torch = new THREE.PointLight('#ffb45a', 14, 16, 2);
    torch.position.set(cx + TANGLE_GATE.x + across[0] * side * 2.9 + TANGLE_IN[0] * 1.3, high(TANGLE_GATE.x, TANGLE_GATE.z) + 2.9, TANGLE_GATE.z + across[1] * side * 2.9 + TANGLE_IN[1] * 1.3);
    group.add(torch);
  }

  // The gate of the Howling Wilds: it looks west down the way, the deep wood behind it.
  put(jungleGate(), WILDS_GATE.x + 3.2, WILDS_GATE.z, -Math.PI / 2, -0.2);
  for (const side of [-1, 1]) stood(WILDS_GATE.x + 3.2, WILDS_GATE.z + side * 2.6, 0.9);
  for (const side of [-1, 1]) for (const out of [5, 8]) stood(WILDS_GATE.x + 4.6, WILDS_GATE.z + side * out, 1.6);

  // The gap in the south, where the old road leaves for Vinegloom: a broken arch of the old watch's stone, the
  // doorway under it, and a thicket from either flank back to the land's edge, so nobody gets behind the arch
  // (src/oldroad.ts).
  const south = put(oldRoadGate(kit.stone), TANGLE_SOUTH.x, TANGLE_SOUTH.z, Math.PI, -0.05);
  kit.occluder(south, cx + TANGLE_SOUTH.x, TANGLE_SOUTH.z, 5);
  for (const { piece, spots } of oldRoadThicket(TANGLE_SOUTH, [0, 1], TANGLE_REACH, high, ['#1f4a22', '#17381b'])) {
    piece.position.x = cx;
    group.add(piece);
    for (const spot of spots) stood(spot.x, spot.z, HEDGE.r);
    const rings = spots.map((spot) => ({ x: cx + spot.x, z: spot.z, r: 2.2 }));
    kit.occluder(piece, rings[0].x, rings[0].z, rings[0].r, rings.slice(1));
  }

  // Four banners in a bow north of the camp's fire, one for each people of the compact.
  PEOPLES.forEach((colour, i) => {
    const turn = -0.6 + i * 0.4;
    const [x, z] = [BANNERS.x + Math.sin(turn) * 17, BANNERS.z - 2 - Math.cos(turn) * 15];
    put(banner(colour), x, z, Math.atan2(BANNERS.x - x, BANNERS.z - z));
    stood(x, z, 0.35);
  });

  // The smugglers' boats: two drawn up on the sand, one riding at the landing stage.
  for (const [x, z, turn, heel] of [[LANDING.x - 3.5, LANDING.z - 9, 1.9, 0.22], [LANDING.x - 4.5, LANDING.z + 16, 1.2, -0.18]]) {
    const one = put(boat('#2f2a26'), x, z, turn, 0.12);
    one.rotation.z = heel;
    stood(x, z, 1.5);
  }
  const afloat = boat('#2f2a26');
  afloat.position.set(cx + LANDING.x - 13.5, -0.34, LANDING.z + 7.6);
  afloat.rotation.y = 0.3;
  group.add(afloat);

  // The Scorpion Flats: boulders the sand has half buried, and the ribs of something large that died here.
  const rock = new THREE.DodecahedronGeometry(1, 0);
  const stones: [number, number, number][] = [];
  for (let i = 0; i < 26; i++) {
    const turn = i * 2.399, out = FLATS.r * (0.22 + 0.74 * ((i * 0.618) % 1));
    stones.push([FLATS.x + Math.sin(turn) * out, FLATS.z + Math.cos(turn) * out, 0.5 + ((i * 7) % 5) * 0.24]);
  }
  const boulders = new THREE.InstancedMesh(rock, flat('#b8a684'), stones.length);
  const dummy = new THREE.Object3D();
  stones.forEach(([x, z, big], i) => {
    dummy.position.set(cx + x, high(x, z) + big * 0.18, z);
    dummy.rotation.set(i, i * 1.7, i * 0.6);
    dummy.scale.set(big * 1.25, big * 0.72, big);
    dummy.updateMatrix();
    boulders.setMatrixAt(i, dummy.matrix);
    if (big > 0.9) stood(x, z, big * 0.9);
  });
  group.add(boulders);
  const bone = flat('#e6dcc4');
  for (let i = 0; i < 7; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1.5 - Math.abs(i - 3) * 0.14, 0.09, 5, 10, Math.PI), bone);
    const [x, z] = [FLATS.x - 9 + i * 0.95, FLATS.z + 11 + i * 0.3];
    rib.position.set(cx + x, high(x, z) - 0.12, z);
    rib.rotation.y = Math.PI / 2 + 0.3;
    group.add(rib);
  }

  // The old stones: columns that fell long ago and broke where they struck, under moss (src/standingstones.ts).
  [[STONES.x - 2, STONES.z - 8, 0.5, 4.2], [STONES.x + 13, STONES.z - 2, 2.1, 3.4], [STONES.x - 3, STONES.z + 13, 1.2, 4.8]].forEach(([x, z, turn, long], i) => {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const column = fallenColumn(41 + i * 17, long, 'moss', kit.stone, (ax, az) => high(x + ax * cos + az * sin, z - ax * sin + az * cos) - high(x, z));
    put(column.group, x, z, turn);
    for (const wall of column.walls) stood(x + wall.x * cos + wall.z * sin, z - wall.x * sin + wall.z * cos, wall.r);
  });

  // A lantern on a post where the cove's beach begins: the smugglers' mark for boats coming in at night.
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3, 6), flat('#3a3632'));
  put(post, LANDING.x - 5, LANDING.z + 3, 0, 1.5);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff9a4a' }));
  put(glow, LANDING.x - 5, LANDING.z + 3, 0, 3.1);
  const mark = new THREE.PointLight('#ff9a4a', 10, 14, 2);
  mark.position.set(cx + LANDING.x - 5, high(LANDING.x - 5, LANDING.z + 3) + 3.1, LANDING.z + 3);
  group.add(mark);
  return group;
}
