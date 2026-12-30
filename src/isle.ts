import * as THREE from 'three';
import { GROVES, grove } from './treekinds.ts';
import { houseSign } from './character.ts';
import { tr } from './lang.ts';
import { grassTexture } from './textures.ts';
import { ship } from './ship.ts';
import { WRECK, wreck } from './wreck.ts';
import { CRAG, DECK, ISLE_REACH, MAINLAND, MOORING, NECK, NECK_WAY, PIER, SEA, WALKS, isleHeight, isleShore, keptClear, lagoonShore, mainlandHeight, mainlandShore, neckAt, seaShore, trailAway } from './isleplan.ts';
import { PORCH, fernShape, frondTexture, harbourThings, jungleTree, palmShapes, plankHouse, sandTexture, seaSheet, shoreline, starShape, surf, tuftShape } from './cove.ts';

/**
 * Pirate Cove's island, raised from its plan (isleplan.ts): sand, jungle floor and rock under one sheet of sea,
 * palms and undergrowth, the pirate town round the bay (plank houses on posts, each with its sign and lantern),
 * the pier with the Brine Lark at its end, the Light, the Battery's wall, the wreck of the Grey Heron, the Shell
 * Shrine, the mouth of the Drowned Stair, and a low sun over the water. Its small things (tents, fires, crates)
 * are props of its plan like any land's. Behind it, to the east and south, the continent it belongs to: a jungle
 * coast across the channel, the Neck that leads over, and the Landward Gate that shuts it.
 *
 * And the Crossing: the same ship under sail in open water, with what drifts past her.
 */

/** A building of the town: where it stands, how big, what its sign says, the colour of its roof. */
export interface Shack {
  x: number;
  z: number;
  wide: number;
  deep: number;
  high: number;
  label: string;
  roof: string;
  /** It stands on posts over the sand. */
  stilts?: boolean;
}

export const SHACKS: Shack[] = [
  { x: -15, z: -67, wide: 7, deep: 6, high: 3.4, label: "Harbourmaster's House", roof: '#7a3f32', stilts: true },
  { x: 19, z: -62, wide: 10, deep: 8, high: 4.2, label: 'The Barnacle and Bell', roof: '#3f6a6a', stilts: true },
  { x: -37, z: -62, wide: 7, deep: 6, high: 3.2, label: 'Chandlery', roof: '#8a6a3a' },
  { x: 40, z: -58, wide: 9, deep: 7, high: 3.8, label: "Shipwright's Shed", roof: '#5a4a3a' },
  { x: -2, z: -48, wide: 6, deep: 5, high: 3, label: 'Net Store', roof: '#6a5a8a' },
  { x: -52, z: -46, wide: 6, deep: 5, high: 3, label: 'Sail Loft', roof: '#8a4a4a' },
];
/**
 * Where people live: plank houses without a sign, crowded in between the named ones and stepping up the sand
 * behind them, so the bay has a town round it and not six huts (the loading picture, Antonia 2026-12-29).
 */
export const HOMES: Omit<Shack, 'label'>[] = [
  { x: -22, z: -78, wide: 5.6, deep: 4.6, high: 2.8, roof: '#6a4a3a', stilts: true },
  { x: 26, z: -77, wide: 6.2, deep: 4.8, high: 2.9, roof: '#4a5a52', stilts: true },
  { x: -22, z: -44, wide: 5.4, deep: 4.6, high: 2.7, roof: '#7a5a3a' },
  { x: 13, z: -39, wide: 5.8, deep: 4.6, high: 3.7, roof: '#5a4658' },
  { x: 36, z: -41, wide: 5.2, deep: 4.4, high: 2.7, roof: '#6a5236' },
  { x: -45, z: -73, wide: 5.6, deep: 4.8, high: 2.8, roof: '#4e5a48', stilts: true },
  { x: 55, z: -66, wide: 5.4, deep: 4.6, high: 2.8, roof: '#74483c' },
];
/** Lanterns on posts, each with the way its arm points: at the pier, along the ways through the town, and where a way leaves it. */
const LAMP_POSTS: [x: number, z: number, turn: number][] = [
  [-3.1, -74.8, 1.2], [6, -64, -2.2], [-31, -72, 0.6], [33.7, -69.1, -1.2], [41, -80.5, 2.6], [-33, -79, -0.4], [-5.5, -41.5, 1.9],
  [-45, 20, -1.9], [-89, 29.5, 1.3], [-96.5, 30.5, -1.6], [-19.5, -57, 2.2], [20, -47, -2.8],
];

/** The Light on the bay's east horn, the Battery on its west horn, the shrine, the cave's mouth, and the mouth of the Wreckers' Hold at the west foot of the crag. The wreck has its own place (`WRECK` in src/wreck.ts). */
export const SIGHTS = {
  light: { x: 47, z: -92 }, battery: { x: -41, z: -90 }, shrine: { x: 6, z: 74 }, grotto: { x: -103, z: 36 }, grove: { x: 22, z: 8 }, hollow: { x: -48, z: 76 }, hold: { x: 51, z: 60 }, wilds: { x: 4, z: 36 },
};

const seeded = (seed: number): (() => number) => {
  let state = seed;
  return () => ((state = (state * 16807) % 2147483647) - 1) / 2147483646;
};
const flat = (colour: string): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: colour, roughness: 1, flatShading: true });
const smooth = (from: number, to: number, x: number): number => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/**
 * The continent behind the town: its coast across the channel to the east and south, a beach, jungle slopes and
 * hills that lose themselves in the haze. Nobody walks there; it is what makes Pirate Cove a town on a coast and
 * no island (Antonia, 2026-12-29). `trunk` and `leaf` are the island's own palm materials.
 */
function mainland(rand: () => number, palm: { trunk: THREE.BufferGeometry; crown: THREE.BufferGeometry }, trunk: THREE.Material, leaf: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  // A fan of ground from the coast outwards: narrow steps at the beach, wide ones far inland.
  const [first, last, turns, steps] = [MAINLAND.from - MAINLAND.fade * 0.75, MAINLAND.to + MAINLAND.fade * 0.75, 112, 34];
  const coastAt = (bearing: number): number => {
    const [sx, sz] = [Math.sin(bearing), -Math.cos(bearing)];
    let far = 90;
    while (mainlandShore(sx * far, sz * far) < 0 && far < 1400) far += 1;
    return far;
  };
  const spots: number[] = [], uvs: number[] = [], colours: number[] = [], index: number[] = [];
  const [bed, wet, sand, floor, moss, deep] = ['#3a6a6a', '#b89a6a', '#ecd9a6', '#5f8f4a', '#3f7a4a', '#2c6440'].map((hex) => new THREE.Color(hex));
  const tint = new THREE.Color();
  for (let i = 0; i <= turns; i++) {
    const bearing = ((first + ((last - first) * i) / turns) * Math.PI) / 180;
    const coast = coastAt(bearing);
    for (let k = 0; k <= steps; k++) {
      const into = -16 + 476 * (k / steps) ** 1.8;
      const [x, z] = [Math.sin(bearing) * (coast + into), -Math.cos(bearing) * (coast + into)];
      spots.push(x, mainlandHeight(x, z), z);
      uvs.push(x / 4.9, z / 4.9);
      tint.copy(bed).lerp(wet, smooth(-6, 0.5, into)).lerp(sand, smooth(0.5, 4, into)).lerp(floor, smooth(8, 20, into));
      tint.lerp(moss, smooth(20, 70, into) * (0.5 + 0.4 * Math.sin(x * 0.11 + Math.sin(z * 0.09) * 2))).lerp(deep, smooth(90, 300, into) * 0.7);
      colours.push(tint.r, tint.g, tint.b);
    }
  }
  for (let i = 0; i < turns; i++) {
    for (let k = 0; k < steps; k++) {
      const a = i * (steps + 1) + k;
      const b = a + steps + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  group.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: grassTexture(), vertexColors: true, roughness: 1 })));

  // Its jungle: a canopy of round crowns up the slopes, thinning with the distance, and palms along the beach.
  const within = (): [number, number, number] => {
    const bearing = ((MAINLAND.from - 12 + rand() * (MAINLAND.to - MAINLAND.from + 24)) * Math.PI) / 180;
    return [Math.sin(bearing), -Math.cos(bearing), coastAt(bearing)];
  };
  const dummy = new THREE.Object3D();
  const crowns: [number, number, number][] = [];
  for (let tries = 0; tries < 3000 && crowns.length < 380; tries++) {
    const [sx, sz, coast] = within();
    // Only its nearer slopes carry single crowns: far up, against the sky, they stood like the teeth of a wall.
    const into = 9 + rand() ** 1.7 * 150;
    const [x, z] = [sx * (coast + into), sz * (coast + into)];
    if (neckAt(x, z) > 0 || rand() > 1 - into / 260) continue;
    crowns.push([x, z, 2.2 + rand() * 2.4 + into * 0.009]);
  }
  const canopy = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0).scale(1, 0.72, 1), flat('#ffffff'), crowns.length);
  const green = new THREE.Color();
  crowns.forEach(([x, z, big], i) => {
    dummy.position.set(x, mainlandHeight(x, z) + big * 0.42, z);
    dummy.rotation.set(0, x * 2.3, 0);
    dummy.scale.set(big, big * (0.8 + ((i * 7) % 5) * 0.09), big);
    dummy.updateMatrix();
    canopy.setMatrixAt(i, dummy.matrix);
    canopy.setColorAt(i, green.set(i % 3 ? '#3a8442' : '#2f7340').offsetHSL(0, 0, ((i * 13) % 7) * 0.008));
  });
  const stood: [number, number, number, number, number][] = [];
  for (let tries = 0; tries < 900 && stood.length < 64; tries++) {
    const [sx, sz, coast] = within();
    const into = 4 + rand() * 62;
    const [x, z] = [sx * (coast + into), sz * (coast + into)];
    if (neckAt(x, z) > 0 || stood.some((one) => Math.hypot(one[0] - x, one[1] - z) < 4)) continue;
    stood.push([x, z, 0.85 + rand() * 0.6, rand() * 6.28, (rand() - 0.5) * 0.24]);
  }
  const trunks = new THREE.InstancedMesh(palm.trunk, trunk, stood.length);
  const fronds = new THREE.InstancedMesh(palm.crown, leaf, stood.length);
  stood.forEach(([x, z, size, turn, lean], i) => {
    dummy.position.set(x, mainlandHeight(x, z), z);
    dummy.rotation.set(lean, turn, lean * 0.6);
    dummy.scale.setScalar(size);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    fronds.setMatrixAt(i, dummy.matrix);
  });
  group.add(canopy, trunks, fronds);
  return group;
}

/**
 * The Landward Gate: a palisade of sharpened logs right across the Neck, a doorway with its two leaves shut and
 * barred, and a torch to either side. It is built with the Neck running along its own +z, towards the mainland.
 */
function landwardGate(): THREE.Group {
  const group = new THREE.Group();
  const [bark, plank, iron] = [flat('#5a4230'), flat('#8a6a44'), flat('#3a3632')];
  const stakes: [number, number][] = [];
  for (let x = -9; x <= 9.01; x += 0.62) if (Math.abs(x) > 1.75) stakes.push([x + Math.sin(x * 3.1) * 0.08, 2.9 + Math.sin(x * 5.3) * 0.35]);
  const logs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.26, 0.3, 1, 6).translate(0, 0.5, 0), bark, stakes.length);
  const tips = new THREE.InstancedMesh(new THREE.ConeGeometry(0.26, 0.6, 6).translate(0, 0.3, 0), bark, stakes.length);
  const dummy = new THREE.Object3D();
  stakes.forEach(([x, high], i) => {
    // The outermost logs stand in the water at the Neck's shoulders, so they are sunk deeper.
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
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  // Two posts and a beam frame the doorway; its leaves are shut, with a bar across both.
  for (const side of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.34, 0.4, 4.2, 7), bark, side * 1.75, 2.1, 0);
    add(new THREE.BoxGeometry(1.42, 3.1, 0.14), plank, side * 0.72, 1.6, 0.05);
    for (const y of [0.7, 2.5]) add(new THREE.BoxGeometry(1.42, 0.16, 0.2), iron, side * 0.72, y, 0.05);
  }
  add(new THREE.BoxGeometry(4.4, 0.4, 0.5), bark, 0, 4.2, 0);
  add(new THREE.BoxGeometry(3.3, 0.22, 0.24), bark, 0, 1.55, -0.14);
  // The torches: a post, a cage, a flame.
  const flame = new THREE.MeshBasicMaterial({ color: '#ffb45a' });
  for (const side of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.09, 0.11, 2.6, 6), iron, side * 2.9, 1.3, -1.3);
    add(new THREE.ConeGeometry(0.28, 0.5, 6), flame, side * 2.9, 2.85, -1.3);
  }
  return group;
}

/** Raises the island. `cx` is where its middle lies in the world; obstacles and tall things are handed to `kit`. */
export function raiseIsle(cx: number, kit: { obstacles: { x: number; z: number; r: number }[]; occluder(thing: THREE.Object3D, x: number, z: number, r: number, more?: { x: number; z: number; r: number }[]): void }): { group: THREE.Group; tick(time: number, dt: number): void } {
  const group = new THREE.Group();
  const rand = seeded(4471);
  // The wreck of the Grey Heron is worked out first: where she lies the sand is in her shade and nothing grows.
  const heron = wreck((x, z) => isleHeight(x, z, true));
  /** How far a spot lies outside the wreck's rings on the ground; nought or less inside them. */
  const wreckAway = (x: number, z: number): number => Math.min(...heron.rings.map((ring) => Math.hypot(x - ring.x, z - ring.z) - ring.r));

  // The ground is sand all over, wet and dark at the water and pale higher up the strand, grey rock on the crag;
  // the sea bed carries on from it under the water.
  const size = (ISLE_REACH + 60) * 2;
  const cells = 240;
  const geometry = new THREE.PlaneGeometry(size, size, cells, cells).rotateX(-Math.PI / 2);
  const position = geometry.attributes.position as THREE.BufferAttribute;
  const colours = new Float32Array(position.count * 3);
  /** The jungle's floor lies over the sand as a second skin: its colour at each corner, and how much of it there is. */
  const turf = new Float32Array(position.count * 4);
  const [wet, sand, dry, trail, rock, bed, deep, floor, moss] = ['#a98a5c', '#e2c794', '#f3e3ba', '#cfae7a', '#7c7a84', '#b9a273', '#2f5f62', '#5f9248', '#3a7a44'].map((hex) => new THREE.Color(hex));
  const tint = new THREE.Color();
  /** Every house with the way it looks: all of them towards the head of the pier. */
  const houses = [...SHACKS, ...HOMES].map((spec) => ({ spec, turn: Math.atan2(-spec.x, -80 - spec.z) }));
  /**
   * How much a spot lies in a house's shade, from 0 to 1: all of it under the house and its veranda, fading out a
   * good step round them. Painted into the sand, it is what sets a house on the ground instead of over it.
   */
  const shadeAt = (x: number, z: number): number => {
    let most = 0;
    for (const { spec, turn } of houses) {
      const [dx, dz] = [x - spec.x, z - spec.z];
      if (Math.abs(dx) + Math.abs(dz) > 30) continue;
      // The spot in the house's own measure: so far to its side, so far to its front.
      const [aside, ahead] = [dx * Math.cos(turn) - dz * Math.sin(turn), dx * Math.sin(turn) + dz * Math.cos(turn)];
      const out = Math.hypot(Math.max(Math.abs(aside) - spec.wide / 2, 0), Math.max(Math.abs(ahead - PORCH / 2) - spec.deep / 2 - PORCH / 2, 0));
      most = Math.max(most, 1 - smooth(0.2, 2.6, out));
    }
    return Math.max(most, 1 - smooth(0.2, 2.6, wreckAway(x, z)));
  };
  /** How bare the crag's rock lies at a spot, from 0 to 1. */
  const cragAt = (x: number, z: number): number => 1 - smooth(CRAG.r * 0.55, CRAG.r + 3, Math.hypot(x - CRAG.x, z - CRAG.z));
  const wanderAt = (x: number, z: number): number => 0.5 + 0.3 * Math.sin(x * 0.083 + Math.sin(z * 0.061) * 2.2) + 0.2 * Math.sin(z * 0.19 - x * 0.07);
  /**
   * How much of the jungle's floor lies at a spot, from 0 (bare sand) to 1. The strand is wide in one place and
   * narrow in the next; beyond it the floor begins, thinly at first. The town stands on trodden sand, and so do
   * the camp in the Hollow and the ground before the shrine; the ways are trodden bare.
   */
  const grownAt = (x: number, z: number, edge = isleShore(x, z)): number => {
    const wander = wanderAt(x, z);
    const strand = 12 + 9 * wander;
    const trodden = Math.max(1 - smooth(30, 52, Math.hypot(x, z + 70)), 1 - smooth(9, 18, Math.hypot(x - SIGHTS.hollow.x, z - SIGHTS.hollow.z)), 1 - smooth(5, 11, Math.hypot(x - SIGHTS.shrine.x, z - SIGHTS.shrine.z)));
    const way = 1 - smooth(0.9 + 0.5 * wander, 2.9 + wander, trailAway(x, z));
    return smooth(strand, strand + 6, edge) * (1 - 0.96 * trodden) * (1 - 0.9 * way) * (1 - cragAt(x, z));
  };
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)];
    const [edge, high] = [isleShore(x, z), isleHeight(x, z, true)];
    position.setY(i, high);
    // Under the water the sand goes on, paler close inshore where the light reaches it, and is lost in the deep.
    tint.copy(deep).lerp(bed, smooth(-16, -2, edge)).lerp(wet, smooth(-2.5, 0.2, edge)).lerp(sand, smooth(0.6, 5.5, edge)).lerp(dry, 0.7 * smooth(6, 15, edge));
    tint.lerp(rock, cragAt(x, z));
    // The Neck is a bar of sand, wet where it goes down into the channel.
    const neck = neckAt(x, z);
    if (neck > 0 && edge < 6) tint.lerp(wet, smooth(0, 0.4, neck)).lerp(sand, smooth(0.45, 0.8, neck));
    const shade = shadeAt(x, z);
    tint.multiplyScalar(1 - 0.5 * shade);
    colours.set([tint.r, tint.g, tint.b], i * 3);

    // Round the wreck the sand lies bare. Only the ground's look knows of it: what grows where is diced without it,
    // so that no tree moved when she was laid here.
    const grown = grownAt(x, z, edge) * smooth(1.5, 7, wreckAway(x, z));
    tint.copy(floor).lerp(moss, smooth(26, 62, edge) * (0.45 + 0.4 * Math.sin(x * 0.17 + Math.sin(z * 0.13) * 2)));
    // Where it thins out towards the sand it is drier and paler.
    tint.lerp(trail, 0.35 * (1 - smooth(0.2, 0.9, grown))).multiplyScalar(1 - 0.5 * shade);
    turf.set([tint.r, tint.g, tint.b, grown], i * 4);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  // Far out the sea is closed over its bed: the ground is only made where it can be seen through the water.
  const seen = (corner: number): boolean => {
    const [x, z] = [position.getX(corner), position.getZ(corner)];
    return isleShore(x, z) > -64 || neckAt(x, z) > 0;
  };
  const made: number[] = [];
  const all = geometry.index as THREE.BufferAttribute;
  for (let k = 0; k < all.count; k += 3) if (seen(all.getX(k)) || seen(all.getX(k + 1)) || seen(all.getX(k + 2))) made.push(all.getX(k), all.getX(k + 1), all.getX(k + 2));
  geometry.setIndex(made);
  const grains = sandTexture();
  grains.repeat.set(size / 6.4, size / 6.4);
  const ground = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: grains, vertexColors: true, roughness: 1 }));
  ground.position.x = cx;
  // The second skin shares the ground's corners and is only made where something grows.
  const grownCells: number[] = [];
  const across = cells + 1;
  for (let row = 0; row < cells; row++) {
    for (let column = 0; column < cells; column++) {
      const [a, b] = [row * across + column, (row + 1) * across + column];
      if (turf[a * 4 + 3] + turf[(a + 1) * 4 + 3] + turf[b * 4 + 3] + turf[(b + 1) * 4 + 3] > 0.01) grownCells.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const grownOver = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) grownOver.setAttribute(name, geometry.getAttribute(name));
  grownOver.setAttribute('color', new THREE.BufferAttribute(turf, 4));
  grownOver.setIndex(grownCells);
  const blades = grassTexture();
  blades.repeat.set(90, 90);
  const jungleFloor = new THREE.Mesh(grownOver, new THREE.MeshStandardMaterial({ map: blades, vertexColors: true, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  jungleFloor.position.x = cx;

  // The sea: clear over the sand, dark further out; the nearer of the two coasts decides how deep it looks.
  const water = seaSheet(SEA, (x, z) => Math.max(isleShore(x, z), mainlandShore(x, z), neckAt(x, z) > 0.3 ? 0 : -Infinity));
  water.mesh.position.x = cx;
  // Surf runs up every strand that looks out on open water; in the lagoon the water only lies against its banks.
  const shore = shoreline(isleShore, [0, 118]);
  const breakers = surf(shore, SEA, (x, z) => isleHeight(x, z, true), (point) => lagoonShore(point.x, point.z) < 7 || neckAt(point.x, point.z) > 0);
  breakers.group.position.x = cx;
  group.add(ground, jungleFloor, water.mesh, breakers.group);

  // Where nothing grows: the town, the paths' ends, the camp, the shrine, the grove's middle, the pier head.
  const bare: { x: number; z: number; r: number }[] = [
    ...[...SHACKS, ...HOMES].map((one) => ({ x: one.x, z: one.z, r: Math.max(one.wide, one.deep) * 0.8 + 3 })),
    { x: 0, z: -78, r: 12 }, { x: SIGHTS.light.x, z: SIGHTS.light.z, r: 7 }, { x: SIGHTS.battery.x, z: SIGHTS.battery.z, r: 9 }, { x: SIGHTS.shrine.x, z: SIGHTS.shrine.z, r: 8 },
    { x: SIGHTS.hollow.x, z: SIGHTS.hollow.z, r: 13 }, { x: SIGHTS.grotto.x, z: SIGHTS.grotto.z, r: 7 }, { x: CRAG.x, z: CRAG.z, r: CRAG.r * 0.8 },
    ...LAMP_POSTS.map(([x, z]) => ({ x, z, r: 2 })),
  ];
  // Nothing grows in the lagoon or on a trodden way either.
  const open = (x: number, z: number, room = 0): boolean => bare.every((spot) => Math.hypot(x - spot.x, z - spot.z) > spot.r + room) && lagoonShore(x, z) > 2 + room && trailAway(x, z) > 1.6 + room * 0.5;

  // Palms: thick in the Chatter Grove and round the shrine, strung along the beaches, sparse elsewhere.
  const palm = palmShapes();
  // A palm or a tree that chance puts on a spot that has to stay clear keeps its place in the count and is left
  // out when they are drawn: so every other one stands where it stood, whatever a quest adds later.
  const spots: { x: number; z: number; size: number; turn: number; lean: number; left?: boolean }[] = [];
  for (let tries = 0; tries < 4200 && spots.length < 300; tries++) {
    const [x, z] = [(rand() * 2 - 1) * 132, (rand() * 2 - 1) * 132];
    const edge = isleShore(x, z);
    if (edge < 5 || !open(x, z, 1)) continue;
    const grove = Math.max(1 - Math.hypot(x - SIGHTS.grove.x, z - SIGHTS.grove.z) / 44, 1 - Math.hypot(x - SIGHTS.shrine.x, z - SIGHTS.shrine.z) / 34, 0);
    const beach = edge < 16 ? 0.5 : 0.16;
    if (rand() > Math.max(grove * 0.95, beach)) continue;
    if (spots.some((one) => Math.hypot(one.x - x, one.z - z) < 3.4)) continue;
    // A palm on the strand leans out over the water, as they do; the trunk's own bend points along its +x.
    const [ox, oz] = [isleShore(x - 1, z) - isleShore(x + 1, z), isleShore(x, z - 1) - isleShore(x, z + 1)];
    const seaward = Math.atan2(-oz, ox);
    spots.push({ x, z, size: 0.8 + rand() * 0.55, turn: edge < 16 ? seaward + (rand() - 0.5) * 1.3 : rand() * 6.28, lean: edge < 16 ? 0.05 + rand() * 0.16 : (rand() - 0.5) * 0.2, left: keptClear(x, z, 1.5) || wreckAway(x, z) < 3.6 });
  }
  const feathered = frondTexture();
  // Inland, every third spot grows something else than a palm: thorn acacias and mangroves (src/treekinds.ts).
  const other = (one: (typeof spots)[number], i: number): boolean => i % 3 === 0 && isleShore(one.x, one.z) >= 16;
  group.add(grove(spots.filter((one, i) => !one.left && other(one, i)).map((one) => ({ x: cx + one.x, y: isleHeight(one.x, one.z), z: one.z, turn: one.turn, size: one.size * 7 })), GROVES.shore));
  const palms = spots.filter((one, i) => !one.left && !other(one, i));
  const trunks = new THREE.InstancedMesh(palm.trunk, flat('#8c7458'), palms.length);
  const crowns = new THREE.InstancedMesh(palm.crown, new THREE.MeshStandardMaterial({ map: feathered, alphaTest: 0.42, roughness: 0.9, side: THREE.DoubleSide }), palms.length);
  const dummy = new THREE.Object3D();
  palms.forEach((one, i) => {
    dummy.position.set(cx + one.x, isleHeight(one.x, one.z), one.z);
    // Leaning is tipping about the palm's own z, towards its bend.
    dummy.rotation.set(0, one.turn, -one.lean, 'YXZ');
    dummy.scale.setScalar(one.size);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    crowns.setMatrixAt(i, dummy.matrix);
  });
  dummy.rotation.order = 'XYZ';
  group.add(trunks, crowns);
  const beyond = mainland(seeded(9241), palm, trunks.material as THREE.Material, crowns.material as THREE.Material);
  beyond.position.x = cx;
  group.add(beyond);

  // The jungle on the island's rise: tall trees whose crowns close over the ways. They stand in patches a stone's
  // throw across, each patch one mesh, so that only the trees one walks under fade from the camera's way.
  const patches = new Map<string, { x: number; z: number; size: number; turn: number }[]>();
  const wooded: { x: number; z: number }[] = [];
  for (let tries = 0; tries < 5200 && wooded.length < 150; tries++) {
    const [x, z] = [(rand() * 2 - 1) * 126, (rand() * 2 - 1) * 126];
    const edge = isleShore(x, z);
    if (edge < 22 || grownAt(x, z, edge) < 0.85 || !open(x, z, 3) || trailAway(x, z) < 4.2) continue;
    if (rand() > 0.3 + 0.7 * smooth(30, 80, edge)) continue;
    if (wooded.some((one) => Math.hypot(one.x - x, one.z - z) < 5.6) || spots.some((one) => Math.hypot(one.x - x, one.z - z) < 2.6)) continue;
    wooded.push({ x, z });
    const key = `${Math.floor((x + 132) / 44)},${Math.floor((z + 132) / 44)}`;
    const tree = { x, z, size: 0.85 + rand() * 0.4, turn: rand() * 6.28 };
    if (!keptClear(x, z, 1.8) && wreckAway(x, z) > 4.5) patches.set(key, [...(patches.get(key) ?? []), tree]);
  }
  const leafy = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
  [...patches.values()].forEach((trees, patch) => {
    const tree = jungleTree(patch % 4);
    const stand = new THREE.InstancedMesh(tree.shape, leafy, trees.length);
    trees.forEach((one, i) => {
      dummy.position.set(cx + one.x, isleHeight(one.x, one.z), one.z);
      dummy.rotation.set(0, one.turn, 0);
      dummy.scale.setScalar(one.size);
      dummy.updateMatrix();
      stand.setMatrixAt(i, dummy.matrix);
    });
    group.add(stand);
    const rings = trees.map((one) => ({ x: cx + one.x, z: one.z, r: tree.reach * one.size * 0.8 }));
    kit.occluder(stand, rings[0].x, rings[0].z, rings[0].r, rings.slice(1));
  });

  // Undergrowth inland: clumps of broad leaves. And boulders along the coast and on the crag's flanks.
  const ferns: [number, number, number][] = [], stones: [number, number, number][] = [];
  for (let tries = 0; tries < 3200 && ferns.length < 380; tries++) {
    const [x, z] = [(rand() * 2 - 1) * 128, (rand() * 2 - 1) * 128];
    if (grownAt(x, z) > 0.35 && open(x, z, 1.2) && rand() < 0.6 && !keptClear(x, z, 1) && wreckAway(x, z) > 1.5) ferns.push([x, z, 0.7 + rand() * 0.9]);
  }
  for (let tries = 0; tries < 2600 && stones.length < 150; tries++) {
    const [x, z] = [(rand() * 2 - 1) * 132, (rand() * 2 - 1) * 132];
    const [edge, crag] = [isleShore(x, z), Math.hypot(x - CRAG.x, z - CRAG.z)];
    if (((edge > -3 && edge < 3 && rand() < 0.22) || (crag < CRAG.r + 6 && crag > CRAG.r * 0.5)) && open(x, z) && !keptClear(x, z, 2.2) && wreckAway(x, z) > 1) stones.push([x, z, 0.5 + rand() * 1.5]);
  }
  const fern = new THREE.InstancedMesh(fernShape(), new THREE.MeshStandardMaterial({ map: feathered, color: '#c8e6b4', alphaTest: 0.42, roughness: 0.9, side: THREE.DoubleSide }), ferns.length);
  ferns.forEach(([x, z, big], i) => {
    dummy.position.set(cx + x, isleHeight(x, z) - 0.03, z);
    dummy.rotation.set(0, x * 3.1, 0);
    dummy.scale.set(big, big * (0.85 + ((i * 7) % 5) * 0.07), big);
    dummy.updateMatrix();
    fern.setMatrixAt(i, dummy.matrix);
  });
  const boulder = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), flat('#6f6c70'), stones.length);
  stones.forEach(([x, z, big], i) => {
    dummy.position.set(cx + x, isleHeight(x, z, true) + big * 0.25, z);
    dummy.rotation.set(x * 1.3, z * 2.1, x * 0.7);
    dummy.scale.set(big, big * 0.7, big * 0.85);
    dummy.updateMatrix();
    boulder.setMatrixAt(i, dummy.matrix);
  });
  group.add(fern, boulder);

  /** Many of one small thing, each set down where `place` says: its spot, its size, its turn, and how it is tipped. */
  const strewn = (shape: THREE.BufferGeometry, look: THREE.Material, places: { x: number; z: number; size: number; turn: number; tip?: number; sunk?: number }[]): void => {
    const many = new THREE.InstancedMesh(shape, look, places.length);
    places.forEach((one, i) => {
      dummy.position.set(cx + one.x, Math.max(isleHeight(one.x, one.z, true), SEA) - (one.sunk ?? 0), one.z);
      dummy.rotation.set(one.tip ?? 0, one.turn, 0);
      dummy.scale.setScalar(one.size);
      dummy.updateMatrix();
      many.setMatrixAt(i, dummy.matrix);
    });
    group.add(many);
  };
  /** Spots up the strand from the water's edge, so many paces inland of points of the shore that `where` lets through. */
  const alongShore = (count: number, from: number, to: number, where: (point: (typeof shore)[number]) => boolean): { x: number; z: number; size: number; turn: number }[] => {
    const made: { x: number; z: number; size: number; turn: number }[] = [];
    for (let tries = 0; tries < count * 8 && made.length < count; tries++) {
      const point = shore[Math.floor(rand() * shore.length)];
      const inland = from + rand() * (to - from);
      const [x, z] = [point.x + point.nx * inland + (rand() - 0.5), point.z + point.nz * inland + (rand() - 0.5)];
      if (!where(point) || isleShore(x, z) < Math.min(from, 0) - 0.5 || (inland > 0 && !open(x, z, -1)) || keptClear(x, z, 0.9)) continue;
      made.push({ x, z, size: 0.7 + rand() * 0.7, turn: rand() * 6.28 });
    }
    // What would lie in the wreck keeps its place in the row and is made nothing of, so that everything else lies where it lay.
    for (const one of made) if (wreckAway(one.x, one.z) < 0.4) one.size = 0;
    return made;
  };
  const openStrand = (point: (typeof shore)[number]): boolean => lagoonShore(point.x, point.z) > 7 && neckAt(point.x, point.z) === 0;
  const lagoonBank = (point: (typeof shore)[number]): boolean => lagoonShore(point.x, point.z) < 1 && seaShore(point.x, point.z) > 14 && WALKS.every((walk) => Math.hypot(point.x - (walk.from[0] + walk.to[0]) / 2, point.z - (walk.from[1] + walk.to[1]) / 2) > 5 && Math.hypot(point.x - walk.from[0], point.z - walk.from[1]) > 4.5 && Math.hypot(point.x - walk.to[0], point.z - walk.to[1]) > 4.5);
  // What the tide leaves: shells and starfish on the wet sand, weed at the high-water line, driftwood above it.
  strewn(new THREE.ConeGeometry(0.09, 0.13, 6).rotateX(-1.2), new THREE.MeshStandardMaterial({ color: '#f4e4d6', roughness: 0.6, flatShading: true }), alongShore(240, 0.6, 6, openStrand).map((one) => ({ ...one, sunk: 0.01 })));
  strewn(starShape(), new THREE.MeshStandardMaterial({ color: '#e0683c', roughness: 0.8, flatShading: true }), alongShore(70, 0.5, 4, openStrand).map((one) => ({ ...one, size: one.size * 1.2 })));
  const weed = new THREE.PlaneGeometry(0.15, 1.7, 1, 6).rotateX(-Math.PI / 2).translate(0, 0.022, 0);
  const strand = weed.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < strand.count; k++) strand.setX(k, strand.getX(k) * (1 - Math.abs(strand.getZ(k)) * 0.7) + 0.16 * Math.sin(strand.getZ(k) * 4.2));
  strewn(weed, new THREE.MeshStandardMaterial({ color: '#3a4630', roughness: 1, side: THREE.DoubleSide }), alongShore(100, 1.2, 3.4, openStrand));
  strewn(new THREE.CylinderGeometry(0.09, 0.13, 2.2, 6).rotateZ(Math.PI / 2), flat('#b9ab98'), alongShore(46, 3.5, 9, openStrand).map((one) => ({ ...one, size: one.size * 1.1, sunk: -0.05, tip: (rand() - 0.5) * 0.2 })));
  strewn(new THREE.DodecahedronGeometry(0.14, 0), flat('#5f5c5e'), alongShore(160, -1.5, 4, openStrand).map((one) => ({ ...one, sunk: 0.03 })));
  // Tufts of dry grass where the sand begins to hold, and reeds in the lagoon's shallows.
  const grass = new THREE.MeshStandardMaterial({ color: '#b7b166', roughness: 1, side: THREE.DoubleSide });
  const tufts: { x: number; z: number; size: number; turn: number }[] = [];
  for (let tries = 0; tries < 6000 && tufts.length < 460; tries++) {
    const [x, z] = [(rand() * 2 - 1) * 128, (rand() * 2 - 1) * 128];
    const [edge, grown] = [isleShore(x, z), grownAt(x, z)];
    if (edge > 5 && grown < 0.55 && (grown > 0.01 || rand() < 0.07) && open(x, z)) tufts.push({ x, z, size: 0.7 + rand() * 0.8, turn: rand() * 6.28 });
  }
  strewn(tuftShape(0.62, 7, 2), grass, tufts);
  strewn(tuftShape(1.7, 7, 9), new THREE.MeshStandardMaterial({ color: '#7f9c4c', roughness: 1, side: THREE.DoubleSide }), alongShore(190, -1.4, 1.6, lagoonBank).map((one) => ({ ...one, sunk: 0.12 })));

  // The town: every house looks to the head of the pier. The named ones carry their sign over the ridge.
  const lights: [number, number, number][] = [];
  houses.forEach(({ spec, turn }, at) => {
    const built = plankHouse(spec, at + 1);
    const house = built.group;
    if ('label' in spec && typeof spec.label === 'string') {
      const sign = houseSign(tr(spec.label), 1.9);
      sign.position.set(0, built.ridge + 1.1, spec.deep / 2 + 0.6);
      house.add(sign);
    }
    house.position.set(cx + spec.x, isleHeight(spec.x, spec.z), spec.z);
    house.rotation.y = turn;
    group.add(house);
    // From the house's own place (so far to its right, so far to its front) to the island's.
    const out = (aside: number, ahead: number): [number, number] => [spec.x + Math.cos(turn) * aside + Math.sin(turn) * ahead, spec.z - Math.sin(turn) * aside + Math.cos(turn) * ahead];
    kit.obstacles.push({ x: cx + spec.x, z: spec.z, r: Math.max(spec.wide, spec.deep) * 0.5 + 0.4 });
    // The veranda and its steps stand in the way as the house does.
    for (const aside of [-spec.wide * 0.27, spec.wide * 0.27]) {
      const [x, z] = out(aside, spec.deep / 2 + 0.9);
      kit.obstacles.push({ x: cx + x, z, r: spec.wide * 0.3 });
    }
    kit.occluder(house, cx + spec.x, spec.z, Math.max(spec.wide, spec.deep) * 0.75);
    const [lx, lz] = out(built.lantern[0], built.lantern[2]);
    lights.push([lx, isleHeight(spec.x, spec.z) + built.lantern[1], lz]);
  });

  // What the harbour has standing and lying about, gathered into a few meshes.
  const harbour = harbourThings();
  const bedAt = (x: number, z: number): number => isleHeight(x, z, true);
  // The walks of planks: the pier, and the walk over the lagoon. Ropes hang between the pier's mooring posts on
  // the side away from the ship.
  for (const walk of WALKS) harbour.walk(walk.from, walk.to, walk.half, walk.top, walk.ramps, bedAt);
  for (let z = PIER.from - 3; z > PIER.to + 4; z -= 6.2) harbour.rope([PIER.x - PIER.half + 0.02, PIER.top + 0.62, z], [PIER.x - PIER.half + 0.02, PIER.top + 0.62, z - 6.2], 0.34);
  // The Brine Lark moored at the pier's end with her sail furled, made fast fore and aft.
  const lark = ship({ furled: true });
  lark.position.set(cx + MOORING.x, 0, MOORING.z);
  group.add(lark);
  kit.occluder(lark, cx + MOORING.x, MOORING.z, 9);
  harbour.rope([PIER.x + PIER.half, PIER.top + 0.5, PIER.to + 1], [MOORING.x - 1.6, DECK.top + 0.5, MOORING.z - 5], 0.3);
  harbour.rope([PIER.x + PIER.half, PIER.top + 0.5, PIER.to + 9], [MOORING.x - 2.2, DECK.top + 0.5, MOORING.z + 4.5], 0.3);
  // Lanterns on posts along the ways, and two on the pier itself.
  for (const [x, z, turn] of LAMP_POSTS) {
    const [lx, ly, lz] = harbour.lampPost(x, isleHeight(x, z), z, turn);
    lights.push([lx, ly, lz]);
    kit.obstacles.push({ x: cx + x, z, r: 0.35 });
  }
  for (const z of [PIER.from - 11, PIER.to + 0.5]) lights.push(harbour.lampPost(PIER.x - PIER.half + 0.05, PIER.top - 0.7, z, Math.PI / 2));
  // Crates and barrels where goods are landed and where they are sold; boats drawn up on the sand; nets hung to dry.
  const stood = (x: number, z: number, r: number): number => {
    kit.obstacles.push({ x: cx + x, z, r });
    return isleHeight(x, z);
  };
  for (const [x, z, size, turn] of [[-9.4, -74.6, 1.0, 0.3], [-9.1, -72.9, 0.8, 1.1], [-8.4, -75.9, 0.7, 0.5], [11.1, -73.6, 0.95, 0.7], [-41.6, -66.4, 0.9, 0.2], [-42.9, -65.3, 0.75, 1.3], [25.6, -66.2, 0.9, 0.9], [44.6, -62.5, 1.0, 0.4], [45.8, -61.2, 0.7, 1.0], [-48.6, 21.8, 0.8, 0.6]] as const) harbour.crate(x, stood(x, z, size * 0.62), z, size, turn);
  harbour.crate(-9.3, isleHeight(-9.4, -74.6) + 0.8, -74.4, 0.7, 0.9);
  for (const [x, z, lying] of [[-10.8, -73.8, 0], [10.2, -75.1, 0], [12.2, -74.9, 0], [26.8, -65.2, 0], [26.3, -67.4, 2.2], [-40.4, -67.6, 0], [3.4, -51.5, 0], [4.3, -50.9, 0], [46.3, -63.6, 1.2], [-17.2, -62.3, 0], [-49.8, 22.6, 0]] as const) harbour.barrel(x, stood(x, z, 0.45), z, lying);
  for (const [x, z, lying] of heron.barrels) harbour.barrel(x, stood(x, z, 0.45), z, lying);
  for (const [x, z, turn, tip] of [[-18, -81.4, 0.5, 0.22], [15.6, -80.6, -0.4, -0.2], [-104.5, 16, 1.5, 0.25], [-57.5, 37.5, 2.5, -0.18], [97, -31, 1.9, 0.2], [-28, 104.5, 0.4, -0.22]] as const) harbour.boat(x, stood(x, z, 1.3), z, turn, tip);
  for (const [x, z, turn] of [[21, -83.6, 0.5], [-27, -86, -0.7], [-62, -80.5, 0.2]] as const) harbour.netRack(x, stood(x, z, 0.5), z, turn);
  const harbourMade = harbour.build();
  harbourMade.position.x = cx;
  group.add(harbourMade);

  // The Light: a tall tapering tower, banded, with its lamp room under a cap.
  const tower = new THREE.Group();
  const [pale, band, glass] = [flat('#e8e0d0'), flat('#a8483a'), new THREE.MeshStandardMaterial({ color: '#203038', emissive: '#ffd9a0', emissiveIntensity: 0.35 })];
  for (let i = 0; i < 5; i++) {
    const part = new THREE.Mesh(new THREE.CylinderGeometry(2.2 - i * 0.22 - 0.22, 2.2 - i * 0.22, 3, 10), i % 2 ? band : pale);
    part.position.y = 1.5 + i * 3;
    tower.add(part);
  }
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.2, 10), flat('#4a3426'));
  gallery.position.y = 15.1;
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.6, 8), glass);
  lamp.position.y = 16;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.4, 8), band);
  cap.position.y = 17.5;
  tower.add(gallery, lamp, cap);
  tower.position.set(cx + SIGHTS.light.x, isleHeight(SIGHTS.light.x, SIGHTS.light.z) - 0.3, SIGHTS.light.z);
  group.add(tower);
  kit.obstacles.push({ x: cx + SIGHTS.light.x, z: SIGHTS.light.z, r: 2.6 });
  kit.occluder(tower, cx + SIGHTS.light.x, SIGHTS.light.z, 3);

  // The Battery: a low stone wall round the seaward side of the west horn; the guns themselves are quest things.
  const stone = flat('#8a8478');
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.62 + (i / 8) * Math.PI * 0.95;
    const block = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.1 + (i % 3) * 0.14, 0.9), stone);
    const [x, z] = [SIGHTS.battery.x + Math.sin(a) * 6.5, SIGHTS.battery.z + Math.cos(a) * 6.5];
    block.position.set(cx + x, isleHeight(x, z) + 0.45, z);
    block.rotation.y = a + Math.PI / 2;
    group.add(block);
    kit.obstacles.push({ x: cx + x, z, r: 1.1 });
  }

  // The wreck of the Grey Heron on the east strand (src/wreck.ts): her fore part heeled over on the sand, her
  // stern in the surf. Her rings on the ground stop a walker, and the larger ones say where she fades for the camera.
  heron.group.position.set(cx + WRECK.x, 0, WRECK.z);
  heron.group.rotation.y = WRECK.turn;
  group.add(heron.group);
  kit.obstacles.push(...heron.rings.map((ring) => ({ x: cx + ring.x, z: ring.z, r: ring.r })));
  const [first, ...others] = heron.rings.filter((ring) => ring.r > 1.5).map((ring) => ({ x: cx + ring.x, z: ring.z, r: ring.r + 0.6 }));
  kit.occluder(heron.hull, first.x, first.z, first.r, others);

  // The Shell Shrine: a ring of old stones round a great spiral shell on a step.
  const shrine = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6 + (i % 3) * 0.3, 0.5), stone);
    post.position.set(Math.sin(a) * 4.4, 0.8, Math.cos(a) * 4.4);
    post.rotation.set(((i * 5) % 3) * 0.05, a, 0);
    shrine.add(post);
  }
  const step = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 0.4, 9), stone);
  step.position.y = 0.2;
  const shell = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.6, 9), new THREE.MeshStandardMaterial({ color: '#f0d8c8', roughness: 0.5, flatShading: true, emissive: '#ff9a7a', emissiveIntensity: 0.12 }));
  shell.position.y = 1.1;
  shell.rotation.z = 0.5;
  shrine.add(step, shell);
  shrine.position.set(cx + SIGHTS.shrine.x, isleHeight(SIGHTS.shrine.x, SIGHTS.shrine.z), SIGHTS.shrine.z);
  group.add(shrine);
  kit.obstacles.push({ x: cx + SIGHTS.shrine.x, z: SIGHTS.shrine.z, r: 1.7 });

  // The mouths of the two caves: dark rock heaped into an arch. The Drowned Stair's stands against the western bank
  // and looks east; the Wreckers' Hold's stands against the west foot of the crag and looks west, with a ship's
  // lantern hung beside it: the wreckers' own false light.
  const dark = flat('#3f4650');
  const caveMouth = (at: { x: number; z: number }, looks: 1 | -1): THREE.Group => {
    const mouth = new THREE.Group();
    for (const [x, y, z, big] of [[-2.6, 1.3, 0, 2], [2.6, 1.4, 0.2, 2.1], [-1.5, 3.4, 0, 1.7], [1.6, 3.5, 0.1, 1.8], [0, 4.3, 0, 1.6], [-3.8, 0.8, 1, 1.5], [3.9, 0.9, 0.8, 1.6]]) {
      const lump = new THREE.Mesh(new THREE.DodecahedronGeometry(big, 0), dark);
      lump.position.set(x, y, z);
      lump.rotation.set(x, y * 2, z + x);
      mouth.add(lump);
    }
    const hole = new THREE.Mesh(new THREE.CircleGeometry(1.9, 12), new THREE.MeshBasicMaterial({ color: '#020608' }));
    hole.position.set(0, 1.7, 0.9);
    mouth.add(hole);
    mouth.position.set(cx + at.x - 3.2 * looks, isleHeight(at.x, at.z) - 0.2, at.z);
    mouth.rotation.y = (Math.PI / 2) * looks;
    group.add(mouth);
    return mouth;
  };
  caveMouth(SIGHTS.grotto, 1);
  // The gate into the Howling Wilds, in the jungle a few steps west of the jungle path: two great trunks that lean
  // into an arch, a third across them, vines hanging from it, and green dark between. It looks east, at the path.
  {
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
    // Between the trunks the green dark of the way in, cut to the shape of the opening; and behind and beside it a
    // thicket, so that the gate stands in a wall of leaves and not alone in the open.
    const opening = new THREE.Shape([new THREE.Vector2(-3.1, 0), new THREE.Vector2(3.1, 0), new THREE.Vector2(1.5, 5.3), new THREE.Vector2(-1.5, 5.3)]);
    const dark = new THREE.Mesh(new THREE.ShapeGeometry(opening), new THREE.MeshBasicMaterial({ color: '#081a0d' }));
    dark.position.set(0, 0, -0.45);
    gate.add(dark);
    const thicket = flat('#1f4a22');
    const deep = flat('#17381b');
    for (const [x, y, z, big, far] of [[-4.6, 1.6, -1.6, 2.4, 0], [4.7, 1.7, -1.5, 2.5, 1], [-3.4, 4.6, -1.9, 2.2, 1], [3.5, 4.8, -1.8, 2.3, 0], [0, 6.6, -1.9, 2.6, 1], [-6.4, 3.2, -2.4, 2.8, 0], [6.6, 3.4, -2.3, 2.9, 1], [0, 3, -3.2, 3.4, 1]]) {
      part(new THREE.DodecahedronGeometry(big, 0), far ? deep : thicket, x, y, z, [x, y, z]);
    }
    gate.position.set(cx + SIGHTS.wilds.x - 3.2, isleHeight(SIGHTS.wilds.x, SIGHTS.wilds.z) - 0.2, SIGHTS.wilds.z);
    gate.rotation.y = Math.PI / 2;
    group.add(gate);
    for (const side of [-1, 1]) kit.obstacles.push({ x: cx + SIGHTS.wilds.x - 3.2, z: SIGHTS.wilds.z + side * 2.6, r: 0.9 });
  }
  const holdMouth = caveMouth(SIGHTS.hold, -1);
  const falseLight = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), new THREE.MeshBasicMaterial({ color: '#ffd27a' }));
  falseLight.position.set(-3.4, 3.1, 1.6);
  holdMouth.add(falseLight);
  lights.push([SIGHTS.hold.x + 1.6, isleHeight(SIGHTS.hold.x, SIGHTS.hold.z) + 2.9, SIGHTS.hold.z - 3.4]);

  // The Landward Gate across the Neck. Its line of logs is a wall to walkers, from the water on one side to the other.
  const gateAt: [number, number] = [NECK.from[0] + NECK_WAY[0] * NECK.gate, NECK.from[1] + NECK_WAY[1] * NECK.gate];
  const gate = landwardGate();
  gate.position.set(cx + gateAt[0], isleHeight(gateAt[0], gateAt[1]) - 0.05, gateAt[1]);
  gate.rotation.y = Math.atan2(NECK_WAY[0], NECK_WAY[1]);
  group.add(gate);
  for (let across = -9; across <= 9.01; across += 1.2) kit.obstacles.push({ x: cx + gateAt[0] + NECK_WAY[1] * across, z: gateAt[1] - NECK_WAY[0] * across, r: 0.9 });
  kit.occluder(gate, cx + gateAt[0], gateAt[1], 5);
  for (const side of [-1, 1]) lights.push([gateAt[0] + NECK_WAY[1] * side * 2.9 - NECK_WAY[0] * 1.3, isleHeight(gateAt[0], gateAt[1]) + 2.9, gateAt[1] - NECK_WAY[0] * side * 2.9 - NECK_WAY[1] * 1.3]);

  // Warm lamps at the doors and on the pier.
  for (const [x, y, z] of lights) {
    const light = new THREE.PointLight('#ffc37a', 12, 16, 2);
    light.position.set(cx + x, y, z);
    group.add(light);
  }

  // Where a trunk stands, for the check that nothing a quest needs has a tree growing through it (_automatic_testing/cove-page.ts).
  group.userData.stems = [...palms, ...[...patches.values()].flat()].map((one) => [one.x, one.z]);
  return {
    group,
    tick(time, dt) {
      water.drift(dt * 0.012);
      breakers.tick(dt);
      heron.tick(time);
    },
  };
}

/**
 * The Crossing: the Brine Lark under sail in open water. She does not move; the sea does: its ripples run aft,
 * and rocks and far islets slide past her from bow to stern and come round again.
 */
export function raiseCrossing(cx: number, kit: { obstacles: { x: number; z: number; r: number }[] }): { group: THREE.Group; tick(time: number, dt: number): void } {
  const group = new THREE.Group();
  const water = seaSheet(SEA, () => -200);
  water.mesh.position.x = cx;
  const lark = ship();
  lark.position.x = cx;
  group.add(water.mesh, lark);
  // The mast stands in the way; so do the casks and the hatch.
  kit.obstacles.push({ x: cx, z: -1, r: 0.5 }, { x: cx - 1.75, z: 3.9, r: 0.9 }, { x: cx, z: 2.6, r: 0.9 }, { x: cx, z: DECK.stern - 1.2, r: 0.6 });
  // What passes: a few rocks close by, low islands further off.
  const passing: THREE.Mesh[] = [];
  const rock = flat('#5f6570'), isle = flat('#4f7a52');
  for (const [x, z, big, land] of [[-34, -120, 4, 0], [46, -40, 6, 0], [-70, 60, 22, 1], [90, 150, 30, 1], [-52, 210, 5, 0], [130, -160, 26, 1], [-150, -60, 34, 1], [38, 250, 4, 0]] as const) {
    const lump = new THREE.Mesh(land ? new THREE.ConeGeometry(big, big * 0.5, 7) : new THREE.DodecahedronGeometry(big, 0), land ? isle : rock);
    lump.position.set(cx + x, land ? big * 0.2 : -big * 0.3, z);
    lump.scale.y = land ? 1 : 0.7;
    group.add(lump);
    passing.push(lump);
  }
  // Foam the bow throws off, drifting down both sides.
  const foam = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.6, 0.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#eaf6f4', transparent: true, opacity: 0.5, depthWrite: false }), 40);
  const dummy = new THREE.Object3D();
  group.add(foam);
  return {
    group,
    tick(time, dt) {
      water.drift(-dt * 0.11);
      for (const lump of passing) {
        lump.position.z += dt * 7;
        if (lump.position.z > 300) lump.position.z -= 600;
      }
      for (let i = 0; i < 40; i++) {
        const along = ((time * 5 + i * 1.7) % 42) - 12;
        const side = i % 2 ? 1 : -1;
        dummy.position.set(cx + side * (3.2 + along * 0.16 + (i % 5) * 0.35), SEA + 0.04, DECK.bow - 1 + along);
        dummy.rotation.y = side * 0.3;
        dummy.scale.setScalar(0.6 + (along + 12) / 40);
        dummy.updateMatrix();
        foam.setMatrixAt(i, dummy.matrix);
      }
      foam.instanceMatrix.needsUpdate = true;
    },
  };
}
