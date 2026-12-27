import * as THREE from 'three';
import { ZONE_IDS, zoneAt, zoneDisc, type ZoneId } from '../shared/protocol.ts';
import { budHall, type HallLooks } from './buildings.ts';
import { nameplate } from './character.ts';
import { DEN } from './den.ts';
import { tr } from './lang.ts';
import { grassTexture } from './textures.ts';
import { cave, forest, type TreeSpot } from './trees.ts';
import { buildWarren, makeWarren, type Warren, type WarrenLook } from './warren.ts';

/**
 * The lands of the world beyond the Dawnglade: the Willow Road, the town of Amberford and two dungeons. Each is
 * an area of its own (see `ZONE_IDS`); doors lead from one to the next. Open lands are level meadow with ways,
 * buildings and water; dungeons are warrens.
 */

/** Air and light of an area. */
export interface Air {
  fog: string;
  near: number;
  far: number;
  /** Whether the sky and the stars show. */
  sky: boolean;
  light: number;
  tint: string;
  sun: number;
}

const DUSK: Air = { fog: '', near: 14, far: 105, sky: true, light: 1.0, tint: '#86c6d6', sun: 0.36 };

/** A spot in an area: so far east and south of its middle. */
export const inLand = (zone: ZoneId, dx: number, dz: number): [number, number] => [zoneDisc(zone).x + dx, dz];

/** The dungeon under Amberford: wet cellars that run far beyond the inn they belong to. */
export const CELLARS = makeWarren(zoneDisc('cellars').x, 0, 130, [
  [0, 110, 9, 'stairs'], [0, 80, 10, 'tap-room'], [-35, 70, 9, 'west-store'], [35, 70, 9, 'east-store'], [0, 45, 13, 'cistern'],
  [-52, 35, 8, 'west-run'], [52, 35, 8, 'east-run'], [-30, 5, 11, 'wine-vault'], [30, 5, 11, 'cold-store'], [0, -25, 13, 'flooded-hall'],
  [-48, -40, 10, 'brewery'], [48, -45, 10, 'bone-store'], [0, -65, 9, 'gate-hall'], [0, -105, 16, 'matrons-den'],
], [
  ['stairs', 'tap-room'], ['tap-room', 'west-store'], ['tap-room', 'east-store'], ['tap-room', 'cistern'], ['west-store', 'west-run'],
  ['east-store', 'east-run'], ['cistern', 'wine-vault'], ['cistern', 'cold-store'], ['west-run', 'wine-vault'], ['east-run', 'cold-store'],
  ['wine-vault', 'flooded-hall'], ['cold-store', 'flooded-hall'], ['wine-vault', 'brewery'], ['cold-store', 'bone-store'],
  ['flooded-hall', 'gate-hall'], ['brewery', 'gate-hall'], ['bone-store', 'gate-hall'], ['gate-hall', 'matrons-den'],
]);

/** The old barrow east of the road, grown through with roots: the second dungeon, and the end of the long quest. */
export const BARROW = makeWarren(zoneDisc('barrow').x, 0, 135, [
  [0, 115, 9, 'threshold'], [0, 85, 11, 'root-hall'], [-40, 75, 9, 'west-crypt'], [40, 75, 9, 'east-crypt'], [0, 52, 8, 'bone-walk'],
  [-36, 36, 11, 'sunken-shrine'], [36, 36, 11, 'ember-pit'], [0, 10, 14, 'great-roots'], [-56, 0, 9, 'west-ward'], [56, 0, 9, 'east-ward'],
  [0, -26, 8, 'lower-stair'], [-30, -46, 9, 'west-maze'], [30, -46, 9, 'east-maze'], [0, -72, 11, 'seal-hall'], [0, -114, 17, 'kings-rest'],
], [
  ['threshold', 'root-hall'], ['root-hall', 'west-crypt'], ['root-hall', 'east-crypt'], ['root-hall', 'bone-walk'], ['west-crypt', 'sunken-shrine'],
  ['east-crypt', 'ember-pit'], ['bone-walk', 'great-roots'], ['sunken-shrine', 'great-roots'], ['ember-pit', 'great-roots'],
  ['sunken-shrine', 'west-ward'], ['ember-pit', 'east-ward'], ['great-roots', 'lower-stair'], ['lower-stair', 'west-maze'],
  ['lower-stair', 'east-maze'], ['west-maze', 'seal-hall'], ['east-maze', 'seal-hall'], ['west-ward', 'west-maze'], ['east-ward', 'east-maze'],
  ['seal-hall', 'kings-rest'],
]);

/** Where the creatures of these lands live: a name for the map, the kind, the spot and how many. */
export const CAMPS_BEYOND: { name: string; kind: string; x: number; z: number; count: number; inside?: boolean }[] = [
  ...([
    ['Wolf Run', 'wolf', 70, -62, 5], ['Howling Rise', 'wolf', 104, -84, 4], ["Robbers' Camp", 'robber', -95, -40, 6], ['Boar Wallow', 'boar', -72, 50, 5],
    ['Creek Bank', 'mudling', 86, 42, 4], ['Crow Roost', 'crow', -44, -88, 4], ['Stag Meadow', 'stag', 34, -104, 3], ['Hare Field', 'hare', -40, -2, 4],
  ] as const).map(([name, kind, dx, dz, count]) => ({ name, kind, x: inLand('road', dx, dz)[0], z: dz, count })),
  ...([
    ['tap-room', 'rat', 4], ['west-store', 'rat', 4], ['east-store', 'rat', 3], ['cistern', 'sludge', 4], ['flooded-hall', 'sludge', 5], ['west-run', 'bat', 3],
    ['east-run', 'bat', 3], ['wine-vault', 'bat', 4], ['cold-store', 'bat', 4], ['brewery', 'brute', 2], ['bone-store', 'brute', 2], ['gate-hall', 'brute', 2], ['matrons-den', 'matron', 1],
  ] as const).map(([room, kind, count]) => ({ name: 'The Sunken Cellars', kind, x: CELLARS.inRoom(room)[0], z: CELLARS.inRoom(room)[1], count, inside: true })),
  ...([
    ['root-hall', 'husk', 4], ['west-crypt', 'husk', 3], ['east-crypt', 'husk', 3], ['bone-walk', 'husk', 3], ['sunken-shrine', 'wisp', 4], ['ember-pit', 'wisp', 4],
    ['great-roots', 'crawler', 5], ['west-maze', 'crawler', 3], ['east-maze', 'crawler', 3], ['west-ward', 'warden', 1], ['east-ward', 'warden', 1], ['seal-hall', 'warden', 2], ['kings-rest', 'king', 1],
  ] as const).map(([room, kind, count]) => ({ name: 'Hollowroot Barrow', kind, x: BARROW.inRoom(room)[0], z: BARROW.inRoom(room)[1], count, inside: true })),
];

export interface Land {
  id: ZoneId;
  name: string;
  air: Air;
  warren?: Warren;
  /** Colours of a warren's map: tunnels, chambers, the paper behind them. */
  ink?: [string, string, string];
}

/**
 * The inn of Amberford from the inside: a warm hall under the roots of the house, with a hearth to one side, the
 * kitchen to the other and a snug at the back. The first chamber is the doorway.
 */
export const INN = makeWarren(zoneDisc('inn').x, 0, 40, [
  [0, 19, 4.5, 'doorway'], [0, 3, 10, 'taproom'], [-15, -3, 5.5, 'hearth'], [15, -3, 5.5, 'kitchen'], [0, -16, 5.5, 'snug'],
], [['doorway', 'taproom'], ['taproom', 'hearth'], ['taproom', 'kitchen'], ['taproom', 'snug']]);

export const LANDS: Record<ZoneId, Land> = {
  glade: { id: 'glade', name: 'The Dawnglade', air: DUSK },
  cave: { id: 'cave', name: 'The Gloom Cave', air: { fog: '#071417', near: 9, far: 60, sky: false, light: 1.5, tint: '#a8e6de', sun: 0 }, warren: DEN, ink: ['#3d4a4d', '#4a595d', '#060c0e'] },
  road: { id: 'road', name: 'The Willow Road', air: { ...DUSK, far: 120, tint: '#9cc9c4' } },
  town: { id: 'town', name: 'Amberford', air: { ...DUSK, far: 125, light: 1.1, tint: '#b8c8c0' } },
  cellars: { id: 'cellars', name: 'The Sunken Cellars', air: { fog: '#0e0c08', near: 9, far: 58, sky: false, light: 1.45, tint: '#e6cfa0', sun: 0 }, warren: CELLARS, ink: ['#4d4436', '#5d5240', '#0c0a06'] },
  inn: { id: 'inn', name: 'The Golden Kettle', air: { fog: '#1c130a', near: 14, far: 70, sky: false, light: 1.75, tint: '#ffdfb4', sun: 0 }, warren: INN, ink: ['#6a4f30', '#7c5f3c', '#140c06'] },
  barrow: { id: 'barrow', name: 'Hollowroot Barrow', air: { fog: '#0c0812', near: 9, far: 58, sky: false, light: 1.4, tint: '#c8b0e8', sun: 0 }, warren: BARROW, ink: ['#42364d', '#52445d', '#08060c'] },
};

const WARREN_LOOKS: Partial<Record<ZoneId, WarrenLook>> = {
  cellars: { floor: '#8a7c64', rock: '#8f8068', glow: '#ffc46a', out: '#e8c890', seed: 911 },
  barrow: { floor: '#6c627c', rock: '#7a6c8e', glow: '#b98cff', out: '#a9b8d8', seed: 1297 },
  inn: { floor: '#9a7448', rock: '#b48e60', glow: '#ffb45a', out: '#ffe2b0', seed: 55, tidy: true },
};

/** Whether a walker can stand at a spot, as far as the area's own shape goes. */
export function landWalkable(zone: ZoneId, x: number, z: number, slack = 0): boolean {
  const warren = LANDS[zone].warren;
  return warren ? warren.walkable(x, z, slack) : true;
}

/** A way from one area into another: walking into it brings up the loading screen and moves the walker. */
export interface Door {
  zone: ZoneId;
  x: number;
  z: number;
  r: number;
  to: [number, number];
  /** The way the walker faces on arrival. */
  ry: number;
}

const NORTH = Math.PI;
const SOUTH = 0;
export const DOORS: Door[] = [
  { zone: 'glade', x: 0, z: 124, r: 3, to: inLand('road', 0, -131), ry: SOUTH },
  { zone: 'road', x: inLand('road', 0, -140)[0], z: -140, r: 3.5, to: [0, 116], ry: NORTH },
  { zone: 'road', x: inLand('road', 0, 140)[0], z: 140, r: 3.5, to: inLand('town', 0, -131), ry: SOUTH },
  { zone: 'town', x: inLand('town', 0, -140)[0], z: -140, r: 3.5, to: inLand('road', 0, 131), ry: NORTH },
  { zone: 'town', x: inLand('town', 36, -9)[0], z: -9, r: 2.2, to: CELLARS.entry, ry: NORTH },
  { zone: 'cellars', x: CELLARS.exit[0], z: CELLARS.exit[1], r: 2.2, to: inLand('town', 36, -2), ry: SOUTH },
  // The door of the Golden Kettle, and the doorway inside that leads back out to the street.
  { zone: 'town', x: inLand('town', 21, -14)[0], z: -14, r: 1.8, to: INN.inRoom('doorway', 0, -2), ry: NORTH },
  { zone: 'inn', x: INN.exit[0], z: INN.exit[1], r: 1.8, to: inLand('town', 21, -9), ry: SOUTH },
  { zone: 'road', x: inLand('road', 121, 30)[0], z: 30, r: 2.6, to: BARROW.entry, ry: NORTH },
  { zone: 'barrow', x: BARROW.exit[0], z: BARROW.exit[1], r: 2.2, to: inLand('road', 112, 30), ry: Math.PI * 1.5 },
];

/** Where someone who was beaten in an area wakes: at the stone ring in the glade, elsewhere where they came in. */
export function wakeSpot(zone: ZoneId): [number, number] {
  if (zone === 'glade') return [0, 9];
  return LANDS[zone].warren?.entry ?? DOORS.find((door) => zoneAt(door.to[0]) === zone)?.to ?? [0, 9];
}

/** The door to walk through first to get from one area to another, however many areas lie between. */
export function doorToward(from: ZoneId, to: ZoneId): Door | undefined {
  const first = new Map<ZoneId, Door>();
  const queue: ZoneId[] = [from];
  const seen = new Set<ZoneId>([from]);
  while (queue.length) {
    const here = queue.shift() as ZoneId;
    for (const door of DOORS.filter((one) => one.zone === here)) {
      const next = zoneAt(door.to[0]);
      if (seen.has(next)) continue;
      seen.add(next);
      first.set(next, first.get(here) ?? door);
      if (next === to) return first.get(next);
      queue.push(next);
    }
  }
  return undefined;
}

/** A building of an open land. */
export interface Place {
  x: number;
  z: number;
  r: number;
  h: number;
  /** What the sign over it says. */
  label?: string;
  roof: string;
}

type PropKind = 'cart' | 'stall' | 'forge' | 'well' | 'tent' | 'fire' | 'dock' | 'shrine' | 'crates' | 'fence' | 'trapdoor' | 'gate' | 'haystack';

interface OpenPlan {
  zone: ZoneId;
  ways: [number, number, number, number][];
  /** A paved square around a spot. */
  squares: { x: number; z: number; r: number }[];
  places: Place[];
  waters: { x: number; z: number; r: number }[];
  props: { kind: PropKind; x: number; z: number; turn?: number }[];
  /** Where no tree stands, beyond ways, buildings and water. */
  clearings: { x: number; z: number; r: number }[];
  saplings: number;
  giants: number;
  seed: number;
}

/** The Willow Road: a winding way south through meadows, with a creek, a farm, a robbers' camp and the barrow. */
const ROAD: OpenPlan = {
  zone: 'road',
  ways: [
    [0, -146, -18, -92], [-18, -92, 14, -40], [14, -40, -10, 22], [-10, 22, 10, 84], [10, 84, 0, 146],
    [14, -40, 84, -14], [-10, 22, 52, 40], [10, 84, 42, 96], [-10, 22, -52, 98], [52, 40, 118, 30],
  ],
  squares: [],
  places: [
    { x: 46, z: 104, r: 5.5, h: 3.2, label: 'Hollowheel Farm', roof: '#a8643c' },
    { x: 92, z: -12, r: 3.6, h: 2.6, label: 'Wayside Shrine', roof: '#5a8a9a' },
  ],
  waters: [{ x: 62, z: 48, r: 11 }, { x: 78, z: 60, r: 8 }, { x: 48, z: 62, r: 6 }],
  props: [
    { kind: 'gate', x: 0, z: -143 }, { kind: 'gate', x: 0, z: 143 },
    { kind: 'cart', x: -27, z: -72, turn: 0.7 }, { kind: 'crates', x: -31, z: -68 },
    { kind: 'tent', x: -92, z: -44, turn: 0.4 }, { kind: 'tent', x: -100, z: -36, turn: 1.9 }, { kind: 'fire', x: -95, z: -39 }, { kind: 'crates', x: -88, z: -34 },
    { kind: 'tent', x: -54, z: 102, turn: 2.6 }, { kind: 'fire', x: -50, z: 98 },
    { kind: 'haystack', x: 54, z: 96 }, { kind: 'haystack', x: 58, z: 100 }, { kind: 'fence', x: 38, z: 112, turn: 0 }, { kind: 'fence', x: 54, z: 112, turn: 0 }, { kind: 'well', x: 38, z: 98 },
    { kind: 'dock', x: 55, z: 39, turn: 0.5 }, { kind: 'shrine', x: 86, z: -6 },
  ],
  clearings: [{ x: -95, z: -40, r: 16 }, { x: 46, z: 104, r: 18 }, { x: -52, z: 100, r: 10 }, { x: 70, z: -62, r: 20 }, { x: -72, z: 50, r: 20 }, { x: 121, z: 30, r: 14 }],
  saplings: 260,
  giants: 14,
  seed: 4201,
};

/** Amberford: a town on a river, with a square in the middle, a market street and a house for every trade. */
const TOWN: OpenPlan = {
  zone: 'town',
  ways: [
    [0, -146, 0, 0], [-104, 0, 104, 0], [0, 0, 0, 112], [-46, 0, -46, 58], [46, 0, 46, 58], [-84, 58, 84, 58], [-84, 0, -84, 58], [84, 0, 84, 58],
    [0, -70, -40, -70], [0, -70, 40, -70],
  ],
  squares: [{ x: 0, z: 0, r: 15 }, { x: 0, z: 58, r: 9 }],
  places: [
    { x: -24, z: -24, r: 7.5, h: 5.2, label: 'Town Hall', roof: '#8a3c3c' },
    { x: 26, z: -24, r: 6.8, h: 4.2, label: 'The Gilded Kettle', roof: '#c08a3c' },
    { x: -46, z: 16, r: 5.6, h: 3.4, label: 'Smithy', roof: '#5a5a62' },
    { x: -72, z: -15, r: 5.2, h: 3.4, label: 'Armourer', roof: '#6a6f7a' },
    { x: -98, z: 14, r: 5.0, h: 3.4, label: 'Weaponsmith', roof: '#7a5a4a' },
    { x: 46, z: 16, r: 5.4, h: 3.4, label: 'Bakery', roof: '#c9a25a' },
    { x: 72, z: -15, r: 5.2, h: 3.6, label: 'Alchemist', roof: '#6a4a9a' },
    { x: 98, z: 14, r: 5.0, h: 3.2, label: 'Herb Garden', roof: '#4a8a5a' },
    { x: -46, z: 74, r: 5.2, h: 3.2, label: 'Tannery', roof: '#8a6240' },
    { x: -92, z: 74, r: 5.2, h: 3.2, label: "Miners' Lodge", roof: '#6a6258' },
    { x: 46, z: 74, r: 5.4, h: 3.4, label: 'General Store', roof: '#3c7a8a' },
    { x: 92, z: 74, r: 5.6, h: 4.0, label: 'Hall of Callings', roof: '#2f9a94' },
    { x: -42, z: -84, r: 4.6, h: 3.0, roof: '#a8643c' }, { x: 42, z: -84, r: 4.6, h: 3.0, roof: '#8a6a4a' },
    { x: -62, z: -58, r: 4.4, h: 3.0, roof: '#9a5a44' }, { x: 62, z: -58, r: 4.4, h: 3.0, roof: '#7a6a52' },
    { x: 18, z: 96, r: 4.4, h: 2.8, label: 'Fishers’ Hut', roof: '#4a7a8a' },
  ],
  waters: [{ x: -90, z: 138, r: 26 }, { x: -52, z: 136, r: 24 }, { x: -14, z: 134, r: 24 }, { x: 24, z: 136, r: 24 }, { x: 62, z: 138, r: 26 }, { x: 100, z: 140, r: 26 }],
  props: [
    { kind: 'gate', x: 0, z: -143 }, { kind: 'well', x: 0, z: 0 },
    { kind: 'forge', x: -38, z: 9, turn: 0.6 }, { kind: 'trapdoor', x: 36, z: -11.5 },
    { kind: 'stall', x: -12, z: 12, turn: 0.4 }, { kind: 'stall', x: 12, z: 12, turn: -0.4 }, { kind: 'stall', x: -14, z: -6, turn: 1.6 }, { kind: 'stall', x: 14, z: -6, turn: -1.6 },
    { kind: 'stall', x: -8, z: 62, turn: 0.2 }, { kind: 'stall', x: 8, z: 62, turn: -0.2 },
    { kind: 'crates', x: 40, z: 68 }, { kind: 'crates', x: -40, z: 68 }, { kind: 'crates', x: -52, z: 9 }, { kind: 'haystack', x: 56, z: -52 },
    { kind: 'dock', x: 0, z: 114, turn: 0 }, { kind: 'dock', x: 30, z: 114, turn: 0 }, { kind: 'fire', x: 52, z: 22 },
    { kind: 'fence', x: 92, z: 22, turn: 0 }, { kind: 'fence', x: 104, z: 22, turn: 0 }, { kind: 'shrine', x: -10, z: -52 },
  ],
  clearings: [{ x: 0, z: 0, r: 118 }, { x: 0, z: 90, r: 110 }],
  saplings: 150,
  giants: 8,
  seed: 5303,
};

const OPEN: OpenPlan[] = [ROAD, TOWN];
export const openPlan = (zone: ZoneId): OpenPlan | undefined => OPEN.find((plan) => plan.zone === zone);
/** The ways, buildings and water of an open land in world coordinates, for its map. */
export function landChart(zone: ZoneId): { ways: [number, number, number, number][]; places: Place[]; waters: { x: number; z: number; r: number }[]; squares: { x: number; z: number; r: number }[] } | null {
  const plan = openPlan(zone);
  if (!plan) return null;
  const cx = zoneDisc(zone).x;
  return {
    ways: plan.ways.map(([ax, az, bx, bz]) => [ax + cx, az, bx + cx, bz]),
    places: plan.places.map((place) => ({ ...place, x: place.x + cx })),
    waters: plan.waters.map((water) => ({ ...water, x: water.x + cx })),
    squares: plan.squares.map((square) => ({ ...square, x: square.x + cx })),
  };
}

function seeded(seed: number): () => number {
  let state = seed;
  return () => ((state = (state * 16807) % 2147483647) % 100000) / 100000;
}

function fromWay(x: number, z: number, [ax, az, bx, bz]: [number, number, number, number]): number {
  const length = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
  const t = Math.min(Math.max(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / length, 0), 1);
  return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
}
const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/** What building a land needs from the world it stands in. */
export interface LandKit {
  stone: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  hall: HallLooks;
  obstacles: { x: number; z: number; r: number }[];
  occluder(thing: THREE.Object3D, x: number, z: number, r: number): void;
}

/** Small things that dress a land: carts, stalls, a forge. Each is a handful of plain shapes. */
function prop(kind: PropKind, kit: LandKit): { group: THREE.Group; blocks: number } {
  const group = new THREE.Group();
  const wood = kit.wood;
  const cloth = (colour: string): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: colour, roughness: 1, side: THREE.DoubleSide });
  const glow = (colour: string, strength = 2): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: '#201008', emissive: colour, emissiveIntensity: strength });
  const box = (w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  const tube = (top: number, bottom: number, h: number, material: THREE.Material, x: number, y: number, z: number, sides = 8): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, sides), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  let blocks = 0;
  switch (kind) {
    case 'cart': {
      box(2.6, 0.5, 1.4, wood, 0, 0.75, 0).rotation.z = 0.16;
      for (const [x, z] of [[-0.8, 0.8], [0.9, -0.8], [-0.8, -0.8]]) tube(0.48, 0.48, 0.1, wood, x, 0.5, z, 12).rotation.x = Math.PI / 2;
      // The fourth wheel has come off and lies beside the cart.
      tube(0.48, 0.48, 0.1, wood, 1.7, 0.06, 1.3, 12);
      box(1.6, 0.08, 0.08, wood, 2.0, 0.55, 0).rotation.z = -0.3;
      blocks = 1.6;
      break;
    }
    case 'stall': {
      box(2.2, 0.9, 1.0, wood, 0, 0.45, 0);
      for (const x of [-1.05, 1.05]) for (const z of [-0.45, 0.45]) tube(0.05, 0.05, 2.3, wood, x, 1.15, z, 5);
      const roof = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), cloth(['#a8483c', '#3c7a8a', '#c9a25a', '#6a4a9a'][Math.abs(Math.round(group.id)) % 4]));
      roof.rotation.x = -Math.PI / 2 + 0.25;
      roof.position.y = 2.35;
      group.add(roof);
      blocks = 1.3;
      break;
    }
    case 'forge': {
      box(1.8, 1.0, 1.4, kit.stone, 0, 0.5, 0);
      box(1.2, 0.2, 0.9, glow('#ff7a2a', 2.6), 0, 1.02, 0);
      tube(0.3, 0.42, 2.6, kit.stone, -0.5, 2.3, -0.3, 6);
      // The anvil stands beside the hearth.
      const iron = new THREE.MeshStandardMaterial({ color: '#3a3d44', roughness: 0.5, metalness: 0.7 });
      box(0.4, 0.5, 0.4, wood, 1.7, 0.25, 0.4);
      box(0.9, 0.22, 0.34, iron, 1.7, 0.62, 0.4);
      blocks = 1.5;
      break;
    }
    case 'well': {
      tube(1.3, 1.4, 0.8, kit.stone, 0, 0.4, 0, 10);
      tube(1.05, 1.05, 0.05, new THREE.MeshStandardMaterial({ color: '#2a5a6a', roughness: 0.2, metalness: 0.3 }), 0, 0.72, 0, 10);
      for (const x of [-1.15, 1.15]) tube(0.07, 0.07, 2.4, wood, x, 1.6, 0, 5);
      box(2.7, 0.14, 0.9, wood, 0, 2.85, 0);
      blocks = 1.6;
      break;
    }
    case 'tent': {
      const canvas = new THREE.Mesh(new THREE.ConeGeometry(2.1, 2.6, 5, 1, true), cloth('#8a7a5c'));
      canvas.position.y = 1.3;
      group.add(canvas);
      blocks = 2;
      break;
    }
    case 'fire': {
      for (let i = 0; i < 6; i++) tube(0.16, 0.2, 0.18, kit.stone, Math.sin(i * 1.05) * 0.55, 0.09, Math.cos(i * 1.05) * 0.55, 5);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.7, 6), glow('#ff9a3a', 3));
      flame.position.y = 0.45;
      flame.name = 'flame';
      group.add(flame);
      for (const turn of [0.4, 1.9]) box(0.9, 0.12, 0.12, wood, 0, 0.1, 0).rotation.y = turn;
      blocks = 0.7;
      break;
    }
    case 'dock': {
      box(2.6, 0.14, 9, wood, 0, 0.22, 4.5);
      for (const z of [1.5, 4.5, 8]) for (const x of [-1.2, 1.2]) tube(0.1, 0.1, 1.2, wood, x, 0, z, 5);
      break;
    }
    case 'shrine': {
      tube(0.5, 0.7, 1.9, kit.stone, 0, 0.95, 0, 5);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), glow('#8ff5e4', 1.8));
      gem.position.y = 2.3;
      group.add(gem);
      blocks = 0.9;
      break;
    }
    case 'crates': {
      box(0.9, 0.8, 0.9, wood, 0, 0.4, 0);
      box(0.7, 0.6, 0.7, wood, 0.95, 0.3, 0.2).rotation.y = 0.5;
      box(0.6, 0.55, 0.6, wood, 0.2, 1.08, 0.05).rotation.y = 0.3;
      blocks = 1.1;
      break;
    }
    case 'fence': {
      for (let i = -3; i <= 3; i++) tube(0.07, 0.07, 1.1, wood, i * 1.6, 0.55, 0, 5);
      for (const y of [0.45, 0.85]) box(9.8, 0.08, 0.06, wood, 0, y, 0);
      break;
    }
    case 'trapdoor': {
      // A low stone arch with a dark doorway: the stairs down into a cellar.
      for (const x of [-1.5, 1.5]) box(0.7, 2.4, 1.2, kit.stone, x, 1.2, 0);
      box(3.7, 0.7, 1.2, kit.stone, 0, 2.7, 0);
      box(2.3, 2.3, 0.2, new THREE.MeshBasicMaterial({ color: '#05080a' }), 0, 1.15, -0.3);
      break;
    }
    case 'gate': {
      for (const x of [-3.2, 3.2]) tube(0.32, 0.4, 4.6, wood, x, 2.3, 0, 7);
      box(7.4, 0.36, 0.5, wood, 0, 4.5, 0);
      for (const x of [-3.2, 3.2]) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), glow('#ffc667', 2));
        lamp.position.set(x * 0.8, 4.0, 0);
        group.add(lamp);
      }
      break;
    }
    case 'haystack': {
      const hay = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 5, 0, 6.28, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c8a85a', roughness: 1, flatShading: true }));
      hay.scale.y = 1.2;
      group.add(hay);
      blocks = 1.5;
      break;
    }
  }
  return { group, blocks };
}

/** Builds one open land: ground, ways, water, buildings with their signs, trees, lamps and the small things. */
function buildOpen(plan: OpenPlan, kit: LandKit): THREE.Group {
  const group = new THREE.Group();
  const disc = zoneDisc(plan.zone);
  const rand = seeded(plan.seed);
  const nearWay = (x: number, z: number): number => Math.min(...plan.ways.map((way) => fromWay(x, z, way)));
  const nearWater = (x: number, z: number): number => Math.min(...plan.waters.map((water) => Math.hypot(x - water.x, z - water.z) - water.r), 999);
  const nearSquare = (x: number, z: number): number => Math.min(...plan.squares.map((square) => Math.hypot(x - square.x, z - square.z) - square.r), 999);

  // The ground: meadow, trodden earth along the ways, pale stone on the squares, a lighter shore at the water.
  const size = (disc.r + 30) * 2;
  const geometry = new THREE.PlaneGeometry(size, size, 220, 220).rotateX(-Math.PI / 2);
  const position = geometry.attributes.position as THREE.BufferAttribute;
  const colours = new Float32Array(position.count * 3);
  const meadow = new THREE.Color('#4f8a55');
  const moss = new THREE.Color('#2c6c5a');
  const earth = new THREE.Color('#b99a6c');
  const paving = new THREE.Color('#b9b4a6');
  const shore = new THREE.Color('#8fc0aa');
  const tint = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    tint.copy(meadow).lerp(moss, (0.5 + 0.5 * Math.sin(x * 0.19 + Math.sin(z * 0.15) * 2)) * 0.7);
    tint.lerp(earth, 1 - smooth(1.6, 3.6, nearWay(x, z)));
    tint.lerp(paving, 1 - smooth(-1, 1.5, nearSquare(x, z)));
    tint.lerp(shore, 1 - smooth(0, 3, nearWater(x, z)));
    colours.set([tint.r, tint.g, tint.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  const grass = grassTexture();
  grass.repeat.set(70, 70);
  const ground = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: grass, vertexColors: true, roughness: 1 }));
  ground.position.set(disc.x, 0, 0);
  group.add(ground);

  // Water lies a hand's breadth above the ground; nobody walks into it.
  const waterLook = new THREE.MeshStandardMaterial({ color: '#2f6f7c', roughness: 0.15, metalness: 0.35, transparent: true, opacity: 0.86 });
  for (const water of plan.waters) {
    const pool = new THREE.Mesh(new THREE.CircleGeometry(water.r, 28).rotateX(-Math.PI / 2), waterLook);
    pool.position.set(disc.x + water.x, 0.06, water.z);
    group.add(pool);
    kit.obstacles.push({ x: disc.x + water.x, z: water.z, r: water.r - 1.2 });
  }

  // Buildings, each with the colours of its trade and a sign over the door.
  for (const place of plan.places) {
    const roof = (kit.hall.roof as THREE.MeshStandardMaterial).clone();
    roof.color.set(place.roof);
    const wall = (kit.hall.wall as THREE.MeshStandardMaterial).clone();
    wall.color.set('#e2d6bc');
    const built = budHall({ x: 0, z: 0, r: place.r, h: place.h }, 0, { ...kit.hall, roof, wall });
    const x = disc.x + place.x;
    built.position.set(x, 0, place.z);
    // The door looks towards the nearest way.
    let best = 0;
    let nearest = Infinity;
    for (let turn = 0; turn < 6.28; turn += 0.39) {
      const d = nearWay(place.x + Math.sin(turn) * (place.r + 6), place.z + Math.cos(turn) * (place.r + 6));
      if (d < nearest) [nearest, best] = [d, turn];
    }
    built.rotation.y = best;
    if (place.label) {
      const sign = nameplate(tr(place.label), '#ffe3a3');
      sign.scale.multiplyScalar(2.1);
      sign.position.set(Math.sin(best) * (place.r * 1.2) + x, place.h + 1.7, Math.cos(best) * (place.r * 1.2) + place.z);
      group.add(sign);
    }
    kit.occluder(built, x, place.z, place.r * 1.9);
    kit.obstacles.push({ x, z: place.z, r: place.r * 1.3 + 0.4 });
    group.add(built);
  }

  for (const item of plan.props) {
    const made = prop(item.kind, kit);
    made.group.position.set(disc.x + item.x, 0, item.z);
    made.group.rotation.y = item.turn ?? 0;
    group.add(made.group);
    if (made.blocks) kit.obstacles.push({ x: disc.x + item.x, z: item.z, r: made.blocks });
  }

  // Trees keep off the ways, the buildings, the water and the clearings.
  const free = (x: number, z: number, room: number): boolean =>
    Math.hypot(x, z) < disc.r + 22 &&
    nearWay(x, z) > 4.5 + room &&
    nearWater(x, z) > 2 + room &&
    plan.places.every((place) => Math.hypot(x - place.x, z - place.z) > place.r * 2 + 3 + room) &&
    plan.props.every((item) => Math.hypot(x - item.x, z - item.z) > 4 + room) &&
    plan.clearings.every((clear) => Math.hypot(x - clear.x, z - clear.z) > clear.r);
  const giants: TreeSpot[] = [];
  for (let tries = 0; giants.length < plan.giants && tries < 4000; tries++) {
    const x = (rand() * 2 - 1) * (disc.r + 14);
    const z = (rand() * 2 - 1) * (disc.r + 14);
    const trunk = 1.2 + rand() * 0.9;
    if (!free(x, z, 5) || giants.some((g) => Math.hypot(g.x - disc.x - x, g.z - z) < 22)) continue;
    giants.push({ x: disc.x + x, y: -0.6, z, turn: rand() * 6.28, size: trunk });
    kit.obstacles.push({ x: disc.x + x, z, r: trunk * 1.7 });
  }
  const saplings: TreeSpot[] = [];
  for (let tries = 0; saplings.length < plan.saplings && tries < 30000; tries++) {
    const x = (rand() * 2 - 1) * (disc.r + 20);
    const z = (rand() * 2 - 1) * (disc.r + 20);
    // Loose groves: more trees where a slow wave says so, open meadow between.
    if (Math.sin(x * 0.045 + 1) * Math.cos(z * 0.05) + rand() * 0.8 < 0.35 && Math.hypot(x, z) < disc.r - 6) continue;
    if (!free(x, z, 0) || giants.some((g) => Math.hypot(g.x - disc.x - x, g.z - z) < g.size * 2.4)) continue;
    saplings.push({ x: disc.x + x, y: -0.1, z, turn: rand() * 6.28, size: 5 + rand() * 5 });
  }
  group.add(forest(saplings, giants, kit.bark).group);

  // Lamps along the ways, on alternating sides.
  const posts: [number, number][] = [];
  for (const [ax, az, bx, bz] of plan.ways) {
    const length = Math.hypot(bx - ax, bz - az);
    for (let d = 9, side = 1; d < length - 4; d += 19, side = -side) {
      const x = ax + ((bx - ax) * d) / length + (-(bz - az) / length) * 3.4 * side;
      const z = az + ((bz - az) * d) / length + ((bx - ax) / length) * 3.4 * side;
      if (plan.places.every((place) => Math.hypot(x - place.x, z - place.z) > place.r * 1.6) && nearSquare(x, z) > 0 && posts.every(([px, pz]) => Math.hypot(px - x, pz - z) > 9)) posts.push([x, z]);
    }
  }
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.1, 3.2, 6).translate(0, 1.6, 0), new THREE.MeshStandardMaterial({ color: '#5a4030', roughness: 1 }), posts.length);
  const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6).translate(0, 3.3, 0), new THREE.MeshStandardMaterial({ color: '#201408', emissive: plan.zone === 'town' ? '#ffc667' : '#8ff5e4', emissiveIntensity: 1.6 }), posts.length);
  const dummy = new THREE.Object3D();
  posts.forEach(([x, z], i) => {
    dummy.position.set(disc.x + x, 0, z);
    dummy.updateMatrix();
    pole.setMatrixAt(i, dummy.matrix);
    bulb.setMatrixAt(i, dummy.matrix);
  });
  group.add(pole, bulb);
  return group;
}

/**
 * A land beyond the glade is raised when a walker first steps into it, not while the game loads: building all
 * of them at once kept a slow computer busy for so long that the browser called the page unresponsive.
 */
const unbuilt = new Map<ZoneId, (() => void)[]>();
export function whenEntered(zone: ZoneId, build: () => void): void {
  unbuilt.set(zone, [...(unbuilt.get(zone) ?? []), build]);
}
/** Raises whatever of a land is still waiting to be built. */
export function raise(zone: ZoneId): void {
  const waiting = unbuilt.get(zone);
  unbuilt.delete(zone);
  for (const build of waiting ?? []) build();
}

/** Sets up every land beyond the glade and its cave, each to be built on first entry, and the gate that leads out of the glade. */
export function buildLands(kit: LandKit): THREE.Group {
  const group = new THREE.Group();
  for (const plan of OPEN) whenEntered(plan.zone, () => group.add(buildOpen(plan, kit)));
  for (const zone of ZONE_IDS) {
    const look = WARREN_LOOKS[zone];
    const warren = LANDS[zone].warren;
    if (look && warren) whenEntered(zone, () => group.add(buildWarren(warren, look)));
  }
  // Where the south way leaves the glade stands the same gate as at the ends of the road.
  const gate = prop('gate', kit).group;
  gate.position.set(0, 0, 127);
  group.add(gate);
  // The barrow shows on the road as a heap of rock with a dark mouth.
  // The inn's furniture: a fire in the hearth, round tables in the taproom, crates in the kitchen.
  whenEntered('inn', () => {
    const fire = prop('fire', kit).group;
    const [fx, fz] = INN.inRoom('hearth', -1.5, 0);
    fire.position.set(fx, 0, fz);
    const glow = new THREE.PointLight('#ffb060', 22, 26, 2);
    glow.position.set(INN.inRoom('hearth')[0], 2.2, INN.inRoom('hearth')[1]);
    const stores = prop('crates', kit).group;
    stores.position.set(INN.inRoom('kitchen', 2, -1)[0], 0, INN.inRoom('kitchen', 2, -1)[1]);
    group.add(fire, glow, stores);
    const top = new THREE.CylinderGeometry(0.9, 0.9, 0.09, 12);
    const leg = new THREE.CylinderGeometry(0.11, 0.16, 0.8, 6);
    const stool = new THREE.CylinderGeometry(0.26, 0.22, 0.45, 8);
    for (const [dx, dz] of [[-4.5, 3], [4.5, 3], [-3.5, -3.5], [3.5, -3.5], [0, 6.5]]) {
      const [x, z] = INN.inRoom('taproom', dx, dz);
      const table = new THREE.Group();
      const board = new THREE.Mesh(top, kit.wood);
      board.position.y = 0.84;
      const foot = new THREE.Mesh(leg, kit.wood);
      foot.position.y = 0.4;
      table.add(board, foot);
      for (let seat = 0; seat < 3; seat++) {
        const one = new THREE.Mesh(stool, kit.wood);
        one.position.set(Math.sin(seat * 2.1 + dx) * 1.35, 0.22, Math.cos(seat * 2.1 + dx) * 1.35);
        table.add(one);
      }
      table.position.set(x, 0, z);
      group.add(table);
      kit.obstacles.push({ x, z, r: 1.05 });
    }
  });
  whenEntered('road', () => {
    const [bx, bz] = inLand('road', 128, 30);
    const mound = cave(bx, -0.3, bz, -Math.PI / 2, 8, new THREE.MeshStandardMaterial({ map: kit.stone.map, color: '#6a6478', roughness: 1, flatShading: true }));
    kit.obstacles.push(...mound.walls, { x: bx, z: bz, r: 7.5 });
    group.add(mound.group);
  });
  return group;
}
