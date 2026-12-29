import * as THREE from 'three';
import { nameplate } from './character.ts';
import { tr } from './lang.ts';
import { grassTexture } from './textures.ts';
import { ship } from './ship.ts';
import { CRAG, DECK, ISLE_REACH, LAGOON, MAINLAND, MOORING, NECK, NECK_WAY, PIER, SEA, isleHeight, isleShore, mainlandHeight, mainlandShore, neckAt } from './isleplan.ts';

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
/** The Light on the bay's east horn, the Battery on its west horn, the wreck, the shrine, the cave's mouth. */
export const SIGHTS = {
  light: { x: 47, z: -92 }, battery: { x: -41, z: -90 }, wreck: { x: 95, z: 8 }, shrine: { x: 6, z: 74 }, grotto: { x: -103, z: 36 }, grove: { x: 22, z: 8 }, hollow: { x: -48, z: 76 },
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

/** One sheet of sea, wide enough to reach the horizon. `drift` moves its ripples. */
function sea(): { mesh: THREE.Mesh; drift(by: number): void } {
  const ripples = grassTexture();
  ripples.repeat.set(160, 160);
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(900, 48).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#2a7f8c', roughness: 0.22, metalness: 0.35, transparent: true, opacity: 0.9, bumpMap: ripples, bumpScale: 0.6 }),
  );
  mesh.position.y = SEA;
  return { mesh, drift: (by) => void (ripples.offset.y += by) };
}

/** The low sun and a few far islands, all drawn without haze so they stand on the horizon. */
function evening(): THREE.Group {
  const group = new THREE.Group();
  const sun = new THREE.Mesh(new THREE.CircleGeometry(34, 28), new THREE.MeshBasicMaterial({ color: '#ffe2b0', fog: false }));
  sun.position.set(-620, 58, -330);
  sun.lookAt(0, 20, 0);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(110, 28), new THREE.MeshBasicMaterial({ color: '#ffb074', fog: false, transparent: true, opacity: 0.22, depthWrite: false }));
  halo.position.copy(sun.position).multiplyScalar(1.01);
  halo.lookAt(0, 20, 0);
  group.add(halo, sun);
  const far = new THREE.MeshBasicMaterial({ color: '#5a5f8a', fog: false });
  for (const [x, z, wide, high] of [[-520, 420, 150, 46], [610, -260, 120, 38], [380, 560, 190, 62], [-300, -640, 110, 30], [700, 220, 90, 26]]) {
    const islet = new THREE.Mesh(new THREE.ConeGeometry(wide, high, 7), far);
    islet.position.set(x, high / 2 - 2, z);
    islet.scale.z = 0.6;
    group.add(islet);
  }
  return group;
}

/** One palm, built once and drawn many times: a trunk that leans, a crown of drooping fronds, a few nuts. */
function palmShapes(): { trunk: THREE.BufferGeometry; crown: THREE.BufferGeometry } {
  const line = new THREE.CatmullRomCurve3([[0, -0.3, 0], [0.22, 2.1, 0.08], [0.5, 4.3, 0.05], [0.62, 6.1, -0.08]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const trunk = new THREE.TubeGeometry(line, 7, 0.15, 6);
  const fronds: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const frond = new THREE.PlaneGeometry(0.85, 3.3, 2, 5).translate(0, 1.65, 0);
    const at = frond.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < at.count; k++) {
      const along = at.getY(k) / 3.3;
      // It rises from the crown, then droops, and narrows to a point; its two halves fold a little along the rib.
      at.setXYZ(k, at.getX(k) * (1 - 0.85 * along), at.getY(k) * 0.9, 1.6 * along * along - 0.55 * along + Math.abs(at.getX(k)) * 0.35);
    }
    frond.rotateX(Math.PI / 2 - 0.5 - (i % 2) * 0.28).rotateY((i / 8) * Math.PI * 2 + (i % 3) * 0.2).translate(0.62, 6.05, -0.08);
    fronds.push(frond.toNonIndexed());
  }
  const merged = new THREE.BufferGeometry();
  const all = new Float32Array(fronds.reduce((sum, one) => sum + one.attributes.position.count * 3, 0));
  let offset = 0;
  for (const one of fronds) {
    all.set(one.attributes.position.array as Float32Array, offset);
    offset += one.attributes.position.count * 3;
  }
  merged.setAttribute('position', new THREE.BufferAttribute(all, 3));
  merged.computeVertexNormals();
  return { trunk, crown: merged };
}

/** A plank house under a pitched roof, with a door, a lit window, a lantern and its sign; on posts if `stilts`. */
function shack(spec: Shack, towards: { x: number; z: number }): THREE.Group {
  const group = new THREE.Group();
  const boards = flat('#b8966a'), dark = flat('#4a3426'), roof = flat(spec.roof);
  const lit = new THREE.MeshBasicMaterial({ color: '#ffcf8a' });
  const lift = spec.stilts ? 0.9 : 0.15;
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  if (spec.stilts) for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(0.14, 0.18, lift + 1.2, 6), dark, sx * (spec.wide / 2 - 0.3), lift / 2 - 0.6, sz * (spec.deep / 2 - 0.3));
  add(new THREE.BoxGeometry(spec.wide + 1.6, 0.18, spec.deep + 2.4), dark, 0, lift, 0.5);
  add(new THREE.BoxGeometry(spec.wide, spec.high, spec.deep), boards, 0, lift + spec.high / 2, 0);
  // The roof: two slopes that overhang, the one a little longer than the other, so no two houses match.
  const run = spec.deep / 2 + 0.8, rise = spec.wide * 0.16 + 1;
  for (const side of [-1, 1]) {
    const slope = add(new THREE.BoxGeometry(spec.wide + 1.2, 0.16, Math.hypot(run, rise) + (side > 0 ? 0.5 : 0)), roof, 0, lift + spec.high + rise / 2, side * run * 0.5);
    slope.rotation.x = side * Math.atan2(rise, run);
  }
  for (const side of [-1, 1]) {
    const gable = new THREE.Shape();
    gable.moveTo(-spec.deep / 2, 0);
    gable.lineTo(spec.deep / 2, 0);
    gable.lineTo(0, rise);
    add(new THREE.ShapeGeometry(gable).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#a8865c', roughness: 1, flatShading: true, side: THREE.DoubleSide }), side * (spec.wide / 2 - 0.02), lift + spec.high, 0);
  }
  // Door and window look out of the +z wall; steps lead down from the porch.
  add(new THREE.BoxGeometry(1.2, 2.1, 0.1), dark, -spec.wide * 0.18, lift + 1.05, spec.deep / 2 + 0.03);
  add(new THREE.PlaneGeometry(1.1, 0.9), lit, spec.wide * 0.24, lift + 1.7, spec.deep / 2 + 0.06);
  add(new THREE.BoxGeometry(1.8, lift, 1.0), dark, -spec.wide * 0.18, lift / 2, spec.deep / 2 + 2.0);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 5), dark, spec.wide / 2 - 0.4, lift + spec.high - 0.5, spec.deep / 2 + 0.7);
  add(new THREE.OctahedronGeometry(0.17, 0), lit, spec.wide / 2 - 0.4, lift + spec.high - 0.95, spec.deep / 2 + 0.7);
  const sign = nameplate(tr(spec.label), '#ffe3a3');
  sign.scale.multiplyScalar(1.9);
  sign.position.set(0, lift + spec.high + rise + 1.1, spec.deep / 2 + 0.6);
  group.add(sign);
  group.position.set(spec.x, isleHeight(spec.x, spec.z), spec.z);
  group.rotation.y = Math.atan2(towards.x - spec.x, towards.z - spec.z);
  return group;
}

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
  for (let tries = 0; tries < 3000 && crowns.length < 520; tries++) {
    const [sx, sz, coast] = within();
    const into = 9 + rand() ** 1.7 * 330;
    const [x, z] = [sx * (coast + into), sz * (coast + into)];
    if (neckAt(x, z) > 0 || rand() > 1 - into / 520) continue;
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
  for (let tries = 0; tries < 900 && stood.length < 90; tries++) {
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
export function raiseIsle(cx: number, kit: { obstacles: { x: number; z: number; r: number }[]; occluder(thing: THREE.Object3D, x: number, z: number, r: number): void }): { group: THREE.Group; tick(time: number, dt: number): void } {
  const group = new THREE.Group();
  const rand = seeded(4471);

  // The ground, coloured by what it is: wet sand at the water, dry sand, jungle floor inland, grey rock on the crag.
  const size = (ISLE_REACH + 60) * 2;
  const geometry = new THREE.PlaneGeometry(size, size, 240, 240).rotateX(-Math.PI / 2);
  const position = geometry.attributes.position as THREE.BufferAttribute;
  const colours = new Float32Array(position.count * 3);
  const [wet, sand, floor, moss, rock, bed] = ['#b89a6a', '#ecd9a6', '#5f8f4a', '#3f7a4a', '#7c7a84', '#3a6a6a'].map((hex) => new THREE.Color(hex));
  const tint = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)];
    const [edge, high] = [isleShore(x, z), isleHeight(x, z, true)];
    position.setY(i, high);
    tint.copy(bed).lerp(wet, smooth(-6, 0.5, edge)).lerp(sand, smooth(0.5, 4, edge));
    tint.lerp(floor, smooth(11, 24, edge) * (1 - 0.9 * (1 - smooth(LAGOON.r + 2, LAGOON.r + 12, Math.hypot(x - LAGOON.x, z - LAGOON.z)))));
    tint.lerp(moss, smooth(24, 60, edge) * (0.35 + 0.35 * Math.sin(x * 0.17 + Math.sin(z * 0.13) * 2)));
    // The town stands on trodden sand, and so do the camp in the Hollow and the ground before the shrine.
    const trodden = Math.max(1 - smooth(30, 52, Math.hypot(x, z + 70)), 1 - smooth(9, 18, Math.hypot(x - SIGHTS.hollow.x, z - SIGHTS.hollow.z)), 1 - smooth(5, 11, Math.hypot(x - SIGHTS.shrine.x, z - SIGHTS.shrine.z)));
    if (edge > 0.5) tint.lerp(sand, 0.85 * trodden);
    tint.lerp(rock, 1 - smooth(CRAG.r * 0.55, CRAG.r + 3, Math.hypot(x - CRAG.x, z - CRAG.z)));
    // The Neck is a bar of sand, wet where it goes down into the channel.
    const neck = neckAt(x, z);
    if (neck > 0 && edge < 6) tint.lerp(wet, smooth(0, 0.4, neck)).lerp(sand, smooth(0.45, 0.8, neck));
    colours.set([tint.r, tint.g, tint.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  const grain = grassTexture();
  grain.repeat.set(90, 90);
  const ground = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: grain, vertexColors: true, roughness: 1 }));
  ground.position.x = cx;
  const water = sea();
  water.mesh.position.x = cx;
  const far = evening();
  far.position.x = cx;
  group.add(ground, water.mesh, far);

  // Where nothing grows: the town, the paths' ends, the camp, the shrine, the grove's middle, the pier head.
  const bare: { x: number; z: number; r: number }[] = [
    ...SHACKS.map((one) => ({ x: one.x, z: one.z, r: Math.max(one.wide, one.deep) * 0.8 + 3 })),
    { x: 0, z: -78, r: 12 }, { x: SIGHTS.light.x, z: SIGHTS.light.z, r: 7 }, { x: SIGHTS.battery.x, z: SIGHTS.battery.z, r: 9 }, { x: SIGHTS.shrine.x, z: SIGHTS.shrine.z, r: 8 },
    { x: SIGHTS.hollow.x, z: SIGHTS.hollow.z, r: 13 }, { x: SIGHTS.grotto.x, z: SIGHTS.grotto.z, r: 7 }, { x: LAGOON.x, z: LAGOON.z, r: LAGOON.r + 3 }, { x: CRAG.x, z: CRAG.z, r: CRAG.r * 0.8 },
  ];
  const open = (x: number, z: number, room = 0): boolean => bare.every((spot) => Math.hypot(x - spot.x, z - spot.z) > spot.r + room);

  // Palms: thick in the Chatter Grove and round the shrine, strung along the beaches, sparse elsewhere.
  const palm = palmShapes();
  const spots: { x: number; z: number; size: number; turn: number; lean: number }[] = [];
  for (let tries = 0; tries < 4200 && spots.length < 300; tries++) {
    const [x, z] = [(rand() * 2 - 1) * 132, (rand() * 2 - 1) * 132];
    const edge = isleShore(x, z);
    if (edge < 5 || !open(x, z, 1)) continue;
    const grove = Math.max(1 - Math.hypot(x - SIGHTS.grove.x, z - SIGHTS.grove.z) / 44, 1 - Math.hypot(x - SIGHTS.shrine.x, z - SIGHTS.shrine.z) / 34, 0);
    const beach = edge < 16 ? 0.5 : 0.16;
    if (rand() > Math.max(grove * 0.95, beach)) continue;
    if (spots.some((one) => Math.hypot(one.x - x, one.z - z) < 3.4)) continue;
    spots.push({ x, z, size: 0.8 + rand() * 0.55, turn: rand() * 6.28, lean: (rand() - 0.5) * 0.24 });
  }
  const trunks = new THREE.InstancedMesh(palm.trunk, flat('#8a6a48'), spots.length);
  const crowns = new THREE.InstancedMesh(palm.crown, new THREE.MeshStandardMaterial({ color: '#4f9a4a', roughness: 0.9, flatShading: true, side: THREE.DoubleSide }), spots.length);
  const dummy = new THREE.Object3D();
  spots.forEach((one, i) => {
    dummy.position.set(cx + one.x, isleHeight(one.x, one.z), one.z);
    dummy.rotation.set(one.lean, one.turn, one.lean * 0.6);
    dummy.scale.setScalar(one.size);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    crowns.setMatrixAt(i, dummy.matrix);
  });
  group.add(trunks, crowns);
  const beyond = mainland(seeded(9241), palm, trunks.material as THREE.Material, crowns.material as THREE.Material);
  beyond.position.x = cx;
  group.add(beyond);

  // Undergrowth inland and boulders along the coast and on the crag's flanks.
  const bushes: [number, number, number][] = [], stones: [number, number, number][] = [];
  for (let tries = 0; tries < 2600 && bushes.length < 330; tries++) {
    const [x, z] = [(rand() * 2 - 1) * 128, (rand() * 2 - 1) * 128];
    if (isleShore(x, z) > 14 && open(x, z, 2) && rand() < 0.5) bushes.push([x, z, 0.6 + rand() * 0.9]);
  }
  for (let tries = 0; tries < 2600 && stones.length < 150; tries++) {
    const [x, z] = [(rand() * 2 - 1) * 132, (rand() * 2 - 1) * 132];
    const [edge, crag] = [isleShore(x, z), Math.hypot(x - CRAG.x, z - CRAG.z)];
    if (((edge > -3 && edge < 3 && rand() < 0.22) || (crag < CRAG.r + 6 && crag > CRAG.r * 0.5)) && open(x, z)) stones.push([x, z, 0.5 + rand() * 1.5]);
  }
  const bush = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0).scale(1, 0.62, 1), flat('#3f8a44'), bushes.length);
  bushes.forEach(([x, z, big], i) => {
    dummy.position.set(cx + x, isleHeight(x, z) + big * 0.3, z);
    dummy.rotation.set(0, x * 3.1, 0);
    dummy.scale.set(big, big * (0.8 + ((i * 7) % 5) * 0.08), big);
    dummy.updateMatrix();
    bush.setMatrixAt(i, dummy.matrix);
  });
  const boulder = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), flat('#77767e'), stones.length);
  stones.forEach(([x, z, big], i) => {
    dummy.position.set(cx + x, isleHeight(x, z, true) + big * 0.25, z);
    dummy.rotation.set(x * 1.3, z * 2.1, x * 0.7);
    dummy.scale.set(big, big * 0.7, big * 0.85);
    dummy.updateMatrix();
    boulder.setMatrixAt(i, dummy.matrix);
  });
  group.add(bush, boulder);

  // The town: every house looks to the head of the pier.
  const lights: [number, number, number][] = [];
  for (const spec of SHACKS) {
    const house = shack(spec, { x: 0, z: -80 });
    house.position.x += cx;
    group.add(house);
    kit.obstacles.push({ x: cx + spec.x, z: spec.z, r: Math.max(spec.wide, spec.deep) * 0.5 + 0.4 });
    kit.occluder(house, cx + spec.x, spec.z, Math.max(spec.wide, spec.deep) * 0.75);
    lights.push([spec.x + Math.sin(house.rotation.y) * (spec.deep / 2 + 1.6), isleHeight(spec.x, spec.z) + 3, spec.z + Math.cos(house.rotation.y) * (spec.deep / 2 + 1.6)]);
  }

  // The pier on its posts, and the Brine Lark moored at its end with her sail furled.
  const timber = flat('#6a4a30'), deckWood = flat('#a8885a');
  const long = PIER.from - PIER.to;
  const pier = new THREE.Mesh(new THREE.BoxGeometry(PIER.half * 2, 0.16, long), deckWood);
  pier.position.set(cx + PIER.x, PIER.top - 0.08, (PIER.from + PIER.to) / 2);
  group.add(pier);
  for (let z = PIER.from - 1; z > PIER.to; z -= 3.2) for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 3.6, 6), timber);
    post.position.set(cx + PIER.x + side * (PIER.half - 0.1), PIER.top - 1.5, z);
    group.add(post);
  }
  const lark = ship({ furled: true });
  lark.position.set(cx + MOORING.x, 0, MOORING.z);
  group.add(lark);
  kit.occluder(lark, cx + MOORING.x, MOORING.z, 9);
  lights.push([PIER.x + 1.4, PIER.top + 2.4, PIER.from - 2]);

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

  // The wreck of the Grey Heron on the east strand, heeled over and half in the sand.
  const heron = ship({ wreck: true });
  heron.position.set(cx + SIGHTS.wreck.x, isleHeight(SIGHTS.wreck.x, SIGHTS.wreck.z) - 0.9, SIGHTS.wreck.z);
  heron.rotation.set(0.1, 1.1, 0.42);
  group.add(heron);
  kit.obstacles.push({ x: cx + SIGHTS.wreck.x, z: SIGHTS.wreck.z, r: 3.4 }, { x: cx + SIGHTS.wreck.x + 4.5, z: SIGHTS.wreck.z - 2.6, r: 2.8 }, { x: cx + SIGHTS.wreck.x - 4.5, z: SIGHTS.wreck.z + 2.6, r: 2.8 });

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

  // The mouth of the Drowned Stair: dark rock heaped into an arch against the western bank.
  const dark = flat('#3f4650');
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
  mouth.position.set(cx + SIGHTS.grotto.x - 3.2, isleHeight(SIGHTS.grotto.x, SIGHTS.grotto.z) - 0.2, SIGHTS.grotto.z);
  mouth.rotation.y = Math.PI / 2;
  group.add(mouth);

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

  return { group, tick: (_time, dt) => water.drift(dt * 0.012) };
}

/**
 * The Crossing: the Brine Lark under sail in open water. She does not move; the sea does: its ripples run aft,
 * and rocks and far islets slide past her from bow to stern and come round again.
 */
export function raiseCrossing(cx: number, kit: { obstacles: { x: number; z: number; r: number }[] }): { group: THREE.Group; tick(time: number, dt: number): void } {
  const group = new THREE.Group();
  const water = sea();
  water.mesh.position.x = cx;
  const far = evening();
  far.position.x = cx;
  const lark = ship();
  lark.position.x = cx;
  group.add(water.mesh, far, lark);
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
