import { innHeight, porchHeight } from './tavern.ts';
import { sightOf } from './graphics.ts';
import { ridge, uplands } from './ridge.ts';
import * as THREE from 'three';
import { WORLD_RADIUS, zoneDisc } from '../shared/protocol.ts';
import { budHall, type HallLooks, type HallPlan } from './buildings.ts';
import { plant, type Spot } from './flora.ts';
import { GROVES } from './treekinds.ts';
import { horizonsAt } from './horizon.ts';
import { cave, forest, rooted, type TreeSpot, trunks } from './trees.ts';
import { DEN_ENTRY, DEN_EXIT, buildDen, inRoom } from './den.ts';
import { DOORS, LANDS, roadHeight, roadWater, buildLands, raise, tickLand, whenEntered } from './lands.ts';
import { GLADE_GRAVES, graveyard } from './graveyard.ts';
import { runeRing, type RuneStone } from './standingstones.ts';
import { TURNING, airAt, hourNow, skyAt } from './daylight.ts';
import { seat } from './seats.ts';
import { drawnOn, stoneWays } from './paving.ts';
import { LAMP_POOL, fernLamp, lantern, wayLampLight, wayLampLooks, type LampLooks } from './lamps.ts';
import { WATER_LEVEL, townHeight, shore } from './townplan.ts';
import { SEA, deckHeight, isleHeight, isleWater } from './isleplan.ts';
import { fieldsHeight, fieldsWater } from './fieldplan.ts';
import { droveHeight, droveWater } from './droveplan.ts';
import { spireHeight } from './spireplan.ts';
import { frostHeight, frostWater } from './frostplan.ts';
import { tangleHeight, tangleWater } from './tangleplan.ts';
import { gloomHeight, gloomWater } from './gloomplan.ts';
import { belowHeight, belowWater } from './belowplan.ts';
import { stagwallHeight } from './stagwallplan.ts';
import { rim } from './rim.ts';
import type { ZoneId } from '../shared/protocol.ts';
import { grainTexture, grassTexture, scaleTexture, softDot, stoneRelief, stoneTexture } from './textures.ts';

/** Seeded, so every device builds the same glade. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smooth = (lo: number, hi: number, v: number): number => {
  const t = Math.min(Math.max((v - lo) / (hi - lo), 0), 1);
  return t * t * (3 - 2 * t);
};

/** The colour everything far away fades into. */
const HAZE = '#17525c';
/** The top of the sky at night over a land that names no sky of its own. */
const ZENITH = '#04121c';

// The pond lies a good walk west of the village, at the end of its own way.
export const POND = { x: -58, z: 30, r: 9 };
/**
 * The pond is no circle: its bank swings in and out. How far the bank lies from the pond's middle in the
 * direction `a` (0 is towards +z, as everywhere: x = sin, z = cos); `POND.r` is its mean.
 */
export const pondRim = (a: number): number => POND.r * (1 + 0.17 * Math.sin(2 * a + 0.6) + 0.11 * Math.sin(3 * a + 2.1) + 0.05 * Math.sin(5 * a + 0.9));
/** How far a place is from the pond's middle, counted as if the pond were round: at the bank it is `POND.r` everywhere. */
export const pondAway = (x: number, z: number): number => {
  const [dx, dz] = [x - POND.x, z - POND.z];
  return (Math.hypot(dx, dz) * POND.r) / pondRim(Math.atan2(dx, dz));
};
export const KEEPER_SPOT = { x: 2.8, z: 3.4 };

/** Where quests send the player, far out from the village. Nothing big may grow on these spots. */
export const SHARD_SPOTS: [number, number][] = [[-40, -48], [30, -78], [82, -8], [-78, -12], [68, 62], [-36, 84], [12, 100]];
export const DARK_LAMP_SPOTS: [number, number][] = [[-44, -20], [6, -52], [50, -24], [56, 26], [24, 54], [-22, 56]];
export const LADLE_SPOT: [number, number] = [-29.2, 21.8];
export const BEACON_SPOTS: [number, number][] = [[3, 63], [-112, 14], [-8, -116], [114, 22]];
export const CRATE_SPOTS: [number, number][] = [[7, 72], [-15, 88], [21, 97], [-5, 113], [35, 82]];
/**
 * The Gloom Cave: a cavern big enough for a spiders' nest, north of the gloomcaps' dell, which its mouth faces.
 * `inCave` turns "so far towards the mouth, so far to the side" into a spot on the map.
 */
export const CAVE = { x: 60, z: -95, r: 12, face: Math.atan2(84 - 60, -72 + 95) };
const inCave = (toMouth: number, aside: number): [number, number] => [
  Math.round((CAVE.x + Math.sin(CAVE.face) * toMouth + Math.cos(CAVE.face) * aside) * 10) / 10,
  Math.round((CAVE.z + Math.cos(CAVE.face) * toMouth - Math.sin(CAVE.face) * aside) * 10) / 10,
];
/** The cave's floor is level, at this height. */
const CAVE_LEVEL = smooth(70, 140, Math.hypot(CAVE.x, CAVE.z)) * 9;

/** Treasure chests in out-of-the-way places: what each holds. Every character can open each one once. */
export const CHESTS: { id: string; x: number; z: number; coins: number; item: string }[] = [
  { id: 'chest-cave', x: inRoom('hoard')[0], z: inRoom('hoard')[1], coins: 40, item: 'dew-tonic' },
  { id: 'chest-north', x: -3, z: -64, coins: 12, item: 'forest-bread' },
  { id: 'chest-west', x: -106, z: -42, coins: 20, item: 'dew-tonic' },
  { id: 'chest-south', x: 42, z: 112, coins: 18, item: 'forest-bread' },
  { id: 'chest-east', x: 113, z: -18, coins: 25, item: 'willowpan-soup' },
];
/** Glowcaps grow outside, around the cave's mouth. */
// Fourteen grow in front of the cave, twice what there was: the pot wants six, and several players pick at once.
export const GLOWCAP_SPOTS: [number, number][] = [
  inCave(19, 0), inCave(18, 4), inCave(18, -4), inCave(22, 1), inCave(23, 6), inCave(21, -7), inCave(25, 2),
  inCave(20, 9), inCave(20, -11), inCave(26, -5), inCave(27, 8), inCave(29, -1), inCave(24, -12), inCave(24, 12),
];
/** The spiders' eggs lie inside, spread over the chambers of the warren. */
export const EGG_SPOTS: [number, number][] = [inRoom('west-hall', 3, 2), inRoom('west-hall', -5, -3), inRoom('east-hall', 3, 2), inRoom('west-nook', -2, 1), inRoom('east-nook', 2, 2), inRoom('silk-hall', 2, -3), inRoom('far-nook', 1, -2), inRoom('antechamber', -3, 1)];
/** Where the cave's mouth lets a walker in, outside; they arrive inside at `DEN_ENTRY`. */
export const CAVE_MOUTH = inCave(14.5, 0);
export const CAVE_OUTSIDE = inCave(20, 0);
export { DEN_ENTRY };
// The cave's two doors: its mouth in the glade, and the pale arch inside.
DOORS.push({ zone: 'glade', x: CAVE_MOUTH[0], z: CAVE_MOUTH[1], r: 2.8, to: DEN_ENTRY, ry: Math.PI }, { zone: 'cave', x: DEN_EXIT[0], z: DEN_EXIT[1], r: 2.2, to: CAVE_OUTSIDE, ry: CAVE.face });
/** Where the creatures live, and the cave behind the gloomcaps' dell; it opens towards them. */
/** The halls of the cave where spiders live besides the two nests, and how many in each. */
export const SPIDER_HALLS: { x: number; z: number; count: number; spread: number }[] = (
  // The hall, how many live there, and how far from its middle they may make their home (the hall's width less a margin to the wall).
  [['west-hall', 3, 8], ['east-hall', 3, 7], ['west-nook', 2, 6], ['east-nook', 2, 6], ['heart', 4, 7], ['silk-hall', 5, 7], ['crossing', 3, 6], ['antechamber', 4, 7], ['far-nook', 3, 6]] as const
).map(([room, count, spread]) => ({ x: inRoom(room)[0], z: inRoom(room)[1], count, spread }));
export const CAMP_SPOTS = { hollow: { x: -86, z: 64 }, rise: { x: 66, z: 70 }, dell: { x: 84, z: -72 }, cavern: { x: inRoom('nest')[0], z: inRoom('nest')[1] }, deep: { x: inRoom('deep-nest')[0], z: inRoom('deep-nest')[1] }, web: { x: inRoom('throne')[0], z: inRoom('throne')[1] } };
const CLEAR: [number, number][] = [...CHESTS.map((c): [number, number] => [c.x, c.z]), ...SHARD_SPOTS, ...DARK_LAMP_SPOTS, ...BEACON_SPOTS, ...CRATE_SPOTS, LADLE_SPOT, ...Object.values(CAMP_SPOTS).map((c): [number, number] => [c.x, c.z]), [CAVE.x, CAVE.z]];

/** The bud halls of the village; each door looks at the stone ring. */
export const HALLS: HallPlan[] = [
  { x: -25, z: -23, r: 2.5, h: 4.2 },
  { x: 23, z: -28, r: 2.9, h: 6.6 },
  { x: 37, z: 6, r: 2.2, h: 3.8 },
];
/** The few very old trees that stand around the clearing. */
export const ELDERS = [
  { x: -44, z: -38 },
  { x: -8, z: -58 },
  { x: 49, z: -38 },
  { x: 58, z: 11 },
  { x: -54, z: -3 },
];
/** Cobbled ways, as straight pieces from one point to the next. */
export const WAYS: [number, number, number, number][] = [
  [0, 7, 0, 126],
  [-4.5, -5, -21.5, -19.8],
  [4.5, -5.5, 19.6, -23.9],
  [6.5, 1.5, 32.7, 5.3],
  [-5, 5, -11.5, 9],
  [-11.5, 9, -46, 26],
];
/** The floor of the stone ring is paved like the ways, out to under its stones, where the ways begin (Antonia, 2026-12-29). */
const RING_FLOOR = 7.3;

/** Big things that can get between the camera and the player. Whatever does, turns see-through for as long as it is in the way. */
const OCCLUDERS: { x: number; z: number; r: number; more?: { x: number; z: number; r: number }[]; materials: THREE.Material[] }[] = [];
/** Registers a thing as an occluder; its materials become its own, so it fades alone. */
function occluder(thing: THREE.Object3D, x: number, z: number, r: number, more?: { x: number; z: number; r: number }[]): void {
  const own = new Map<THREE.Material, THREE.Material>();
  thing.traverse((part) => {
    if (!(part instanceof THREE.Mesh) || Array.isArray(part.material)) return;
    const copy = own.get(part.material) ?? part.material.clone();
    own.set(part.material, copy);
    part.material = copy;
  });
  OCCLUDERS.push({ x, z, r, more, materials: [...own.values()] });
}

/** What a walker cannot pass through: circles on the ground. */
export const OBSTACLES: { x: number; z: number; r: number }[] = [
  ...HALLS.map((h) => ({ x: h.x, z: h.z, r: h.r * 1.3 + 0.4 })),
  ...ELDERS.map((e) => ({ x: e.x, z: e.z, r: 3.6 })),
  { x: KEEPER_SPOT.x, z: KEEPER_SPOT.z, r: 0.7 },
];

const townCentre = zoneDisc('town').x, innCentres = [zoneDisc('inn').x, zoneDisc('staginn').x];
const roadCentre = zoneDisc('road').x;
const spireCentre = zoneDisc('spire').x;
const frostCentre = zoneDisc('frost').x;
const isleCentre = zoneDisc('isle').x, seaCentre = zoneDisc('sea').x, fieldsCentre = zoneDisc('fields').x, stagwallCentre = zoneDisc('stagwall').x, droveCentre = zoneDisc('drove').x, heronCentre = zoneDisc('heron').x, tangleCentre = zoneDisc('tangle').x, gloomCentre = zoneDisc('gloom').x;
/** Where the glade's rim stays level: the gate in the south, where the way leaves for the Willow Road. */
const GLADE_GATES = [{ x: 0, z: 126, r: 7 }];

/**
 * The land: flat at the stone ring, gentle around the village, then real hills with smaller bumps on them.
 * It levels out around the pond, which lies in a dip.
 */
export function groundHeight(x: number, z: number, afloat = false): number {
  // Pirate Cove's island, and the deck of the ship that sails there.
  if (Math.abs(x - isleCentre) < 500) return isleHeight(x - isleCentre, z, afloat);
  if (Math.abs(x - seaCentre) < 500) return deckHeight(x - seaCentre, z);
  // Amberford: its bridges, its terrace, the bed of its water, and the steps up to the inn's porch. Someone who is
  // `afloat` in that water is not lifted onto what spans it.
  if (Math.abs(x - townCentre) < 500) {
    const porch = porchHeight(x - townCentre, z);
    return porch > 0 ? Math.max(townHeight(x - townCentre, z), porch) : townHeight(x - townCentre, z, afloat);
  }
  for (const innCentre of innCentres) if (Math.abs(x - innCentre) < 500) return innHeight(x - innCentre, z);
  if (Math.abs(x - roadCentre) < 500) return roadHeight(x - roadCentre, z);
  if (Math.abs(x - fieldsCentre) < 500) return fieldsHeight(x - fieldsCentre, z);
  if (Math.abs(x - stagwallCentre) < 500) return stagwallHeight(x - stagwallCentre, z);
  if (Math.abs(x - droveCentre) < 500) return droveHeight(x - droveCentre, z);
  // The Lantern Spire: its stair and platform, and the ground round it.
  if (Math.abs(x - spireCentre) < 500) return spireHeight(x - spireCentre, z);
  if (Math.abs(x - frostCentre) < 500) return frostHeight(x - frostCentre, z);
  if (Math.abs(x - tangleCentre) < 500) return tangleHeight(x - tangleCentre, z);
  if (Math.abs(x - gloomCentre) < 500) return gloomHeight(x - gloomCentre, z);
  // The Grey Heron's hold lies heeled over: its floor slants.
  if (Math.abs(x - heronCentre) < 500) return belowHeight(x - heronCentre, z);
  if (x > 500) return 0;
  const d = Math.hypot(x, z);
  const fromPond = pondAway(x, z);
  const gentle = Math.sin(x * 0.09) * Math.cos(z * 0.075) * 1.3 + Math.sin((x + z) * 0.034) * 1.6;
  const wild = Math.sin(x * 0.047 + 2) * Math.cos(z * 0.041 - 1) * 3.6 + Math.sin(x * 0.17 + z * 0.11) * Math.cos(z * 0.19 - x * 0.07) * 0.6;
  const rise = smooth(70, 140, d) * 9;
  const dip = (1 - smooth(POND.r * 0.6, POND.r * 1.6, fromPond)) * 1.1;
  const land = (gentle * smooth(9, 30, d) + wild * smooth(26, 70, d)) * smooth(POND.r, POND.r + 16, fromPond) + rise - dip;
  const dx = x - CAVE.x, dz = z - CAVE.z;
  const u = dx * Math.cos(CAVE.face) - dz * Math.sin(CAVE.face);
  const depth = CAVE.r + 3.5 - dx * Math.sin(CAVE.face) - dz * Math.cos(CAVE.face);
  const base = land + uplands(x, z, WORLD_RADIUS);
  const apron = 1 - smooth(19, 42, Math.hypot(dx, dz));
  const plateau = base + (CAVE_LEVEL - base) * apron;
  const rock = ridge(u, depth);
  // At the glade's edge the ground is pulled up into hills too steep to climb; only the south gate stands level.
  return plateau + rock * Math.max(0, 1 - Math.max(0, plateau - CAVE_LEVEL) / 14) + rim(x, z, WORLD_RADIUS, GLADE_GATES);
}

let pondSurface: number | undefined;
/** How high the pond's water stands: three quarters of a metre over the middle of its bed. */
const pondLevel = (): number => (pondSurface ??= groundHeight(POND.x, POND.z) + 0.75);

/**
 * The surface of the water over a spot, and far below everything where there is none: the glade's pond, the pools
 * by the Willow Road, Amberford's lake and river. The water is as deep as the ground lies under it.
 */
export function waterLevel(x: number, z: number): number {
  // In Amberford water stands only where the plan has water. On dry land there is none, however deep the ground
  // goes: someone on the stairs down to a cellar is below the lake's level and still has dry feet.
  if (Math.abs(x - townCentre) < 500) return shore(x - townCentre, z) > 0.3 ? -Infinity : WATER_LEVEL;
  if (Math.abs(x - roadCentre) < 500) return roadWater(x - roadCentre, z);
  if (Math.abs(x - fieldsCentre) < 500) return fieldsWater(x - fieldsCentre, z);
  if (Math.abs(x - droveCentre) < 500) return droveWater(x - droveCentre, z);
  if (Math.abs(x - tangleCentre) < 500) return tangleWater(x - tangleCentre, z);
  if (Math.abs(x - gloomCentre) < 500) return gloomWater(x - gloomCentre, z);
  if (Math.abs(x - frostCentre) < 500) return frostWater(x - frostCentre, z);
  if (Math.abs(x - heronCentre) < 500) return belowWater(x - heronCentre, z);
  if (Math.abs(x - isleCentre) < 500) return isleWater(x - isleCentre, z);
  if (Math.abs(x - seaCentre) < 500) return SEA;
  return Math.abs(x) < 500 && pondAway(x, z) < POND.r * 1.3 ? pondLevel() : -Infinity;
}

function sky(): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      zenith: { value: new THREE.Color(ZENITH) },
      horizon: { value: new THREE.Color(HAZE) },
      sun: { value: new THREE.Vector3(-0.6, 0.07, -0.8).normalize() },
      // The colour and strength of that light's glow: the sun's by day, the moon's by night (src/daylight.ts).
      glow: { value: new THREE.Color(1, 0.55, 0.3) },
    },
    vertexShader: 'varying vec3 dir; void main(){ dir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 zenith; uniform vec3 horizon; uniform vec3 sun; uniform vec3 glow; varying vec3 dir;
      void main(){
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 c = mix(horizon, zenith, pow(h, 0.6));
        float s = max(dot(normalize(dir), sun), 0.0);
        c += glow * (pow(s, 8.0) * 0.22 + pow(s, 60.0) * 0.3 + pow(s, 900.0) * 2.0);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), material);
}

function stars(rand: () => number): THREE.Points {
  const count = 500;
  const spots = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = rand() * 6.28;
    const up = 0.2 + rand() * 0.8;
    const flat = Math.sqrt(1 - up * up);
    spots.set([Math.sin(a) * flat * 380, up * 380, Math.cos(a) * flat * 380], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(spots, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ map: softDot(), color: '#e2fbff', size: 3.2, transparent: true, opacity: 0.85, depthWrite: false, fog: false }),
  );
}

/** The glade's ground as it is drawn: a square of so many metres, in so many squares a side. */
const GROUND = { size: (WORLD_RADIUS + 40) * 2, cells: 230 };
/** Half the width of a way of the glade. */
const WAY_HALF = 1.3;

/** The height of the glade's ground where it is drawn, for whatever is laid on it (`drawnOn` in src/paving.ts). */
const drawnHeight = drawnOn((x, z) => groundHeight(x, z), GROUND.size, GROUND.cells);

function ground(): THREE.Mesh {
  const size = GROUND.size;
  const geometry = new THREE.PlaneGeometry(size, size, GROUND.cells, GROUND.cells);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(position.count * 3);
  const slate = new THREE.Color('#687376');
  const meadow = new THREE.Color('#4f8a55');
  const moss = new THREE.Color('#2c6c5a');
  const earth = new THREE.Color('#b99a6c');
  const shore = new THREE.Color('#8fc0aa');
  const tint = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    position.setY(i, groundHeight(x, z));
    const patch = 0.5 + 0.5 * Math.sin(x * 0.21 + Math.sin(z * 0.17) * 2);
    tint.copy(meadow).lerp(moss, patch * 0.7);
    tint.lerp(earth, 1 - smooth(5.5, 9, Math.hypot(x, z)));
    // Trodden earth under the ways and a step to either side of them: it shows between the stones at their edge.
    tint.lerp(earth, 0.8 * (1 - smooth(WAY_HALF * 0.6, WAY_HALF + 1.7, wayAway(x, z))));
    tint.lerp(shore, 1 - smooth(POND.r, POND.r + 3, pondAway(x, z)));
    tint.lerp(slate, smooth(10, 18, position.getY(i)));
    colors.set([tint.r, tint.g, tint.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const map = grassTexture();
  map.repeat.set(size / 5, size / 5);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 1 }));
  mesh.receiveShadow = true;
  return mesh;
}

/** Whether a tree may stand here. */
function free(x: number, z: number): boolean {
  return (
    Math.hypot(x, z) > 46 &&
    pondAway(x, z) > POND.r + 2.5 &&
    Math.hypot(x - CAVE.x, z - CAVE.z) > CAVE.r + 9 &&
    ELDERS.every((e) => Math.hypot(x - e.x, z - e.z) > 7) &&
    CLEAR.every(([cx, cz]) => Math.hypot(x - cx, z - cz) > 9) &&
    offWays(x, z, 3)
  );
}

/** How far a spot is from the middle line of the nearest cobbled way. */
function wayAway(x: number, z: number): number {
  return Math.min(...WAYS.map(([ax, az, bx, bz]) => {
    const length = Math.hypot(bx - ax, bz - az);
    const t = Math.min(Math.max(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (length * length), 0), 1);
    return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
  }));
}

/** Whether a spot keeps this distance from every cobbled way. */
const offWays = (x: number, z: number, gap: number): boolean => wayAway(x, z) > gap;

/** Whether something small may grow here: off the ways, the ring, the halls and the water. */
function open(x: number, z: number): boolean {
  if (Math.hypot(x - CAVE.x, z - CAVE.z) < CAVE.r + 5) return false;
  if (Math.hypot(x, z) < 8 || pondAway(x, z) < POND.r + 0.5) return false;
  if (OBSTACLES.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + 0.8)) return false;
  return offWays(x, z, 1.8);
}

/** Scatters the forest and the undergrowth; the models arrive a moment after the first frame. */
function flora(scene: THREE.Scene, rand: () => number, bark: THREE.MeshStandardMaterial): void {
  const groups = new Map<string, Spot[]>();
  const put = (name: string, spot: Spot): void => {
    const spots = groups.get(name) ?? [];
    spots.push(spot);
    groups.set(name, spots);
  };
  const scatter = (names: string[], count: number, near: number, far: number, low: number, high: number, ok: (x: number, z: number) => boolean): void => {
    let placed = 0;
    let tries = 0;
    while (placed < count && tries++ < count * 30) {
      const a = rand() * 6.28;
      const d = near + rand() * (far - near);
      const x = Math.sin(a) * d;
      const z = Math.cos(a) * d;
      if (!ok(x, z)) continue;
      put(names[Math.floor(rand() * names.length)], { x, y: groundHeight(x, z) - 0.05, z, turn: rand() * 6.28, height: low + rand() * (high - low) });
      placed++;
    }
  };

  // The forest is not a wall of trees. Slender saplings stand in loose groves with open meadow between
  // them; the giants stand far apart, each one a landmark. A walker cannot pass through a giant.
  const grove = (x: number, z: number): number => Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.05 - 0.7) + 0.6 * Math.sin((x - z) * 0.031);
  const saplings: TreeSpot[] = [];
  const giants: TreeSpot[] = ELDERS.map((e) => ({ x: e.x, y: rooted(groundHeight, e.x, e.z, 2.3), z: e.z, turn: rand() * 6.28, size: 2.3 }));
  for (let tries = 0; giants.length < ELDERS.length + 44 && tries < 6000; tries++) {
    const a = rand() * 6.28;
    const d = 40 + rand() * (WORLD_RADIUS - 2);
    const x = Math.sin(a) * d;
    const z = Math.cos(a) * d;
    if (!free(x, z) || giants.some((g) => Math.hypot(g.x - x, g.z - z) < 24)) continue;
    const size = 1.5 + rand() * 1.6;
    giants.push({ x, y: rooted(groundHeight, x, z, size), z, turn: rand() * 6.28, size });
    OBSTACLES.push({ x, z, r: size * 1.7 });
  }
  for (let tries = 0; saplings.length < 340 && tries < 30000; tries++) {
    const a = rand() * 6.28;
    const d = 12 + rand() * (WORLD_RADIUS + 26);
    const x = Math.sin(a) * d;
    const z = Math.cos(a) * d;
    // A few stand between the halls; beyond the clearing they keep to the groves.
    const here = d < 46 ? open(x, z) && rand() < 0.012 : free(x, z) && grove(x, z) > 0.2;
    if (!here || giants.some((g) => Math.hypot(g.x - x, g.z - z) < g.size * 2.4)) continue;
    saplings.push({ x, y: groundHeight(x, z) - 0.1, z, turn: rand() * 6.28, size: 5 + rand() * 5 });
  }
  const wood = forest(saplings, giants, bark, undefined, GROVES.elven);
  // A small tree stands in a walker's way too, by its trunk.
  OBSTACLES.push(...trunks(saplings));
  scene.add(wood.group);
  giants.forEach((giant, i) => OCCLUDERS.push({ x: giant.x, z: giant.z, r: giant.size * 2.2, materials: [wood.trunks[i]] }));
  // The bushes were in the way and are no longer planted. Their places are still drawn, so that everything
  // scattered after them stays exactly where it was.
  const bushes = ['plant_bushDetailed', 'plant_bushLarge', 'plant_bush', 'plant_bushSmall'];
  scatter(bushes, 260, 14, WORLD_RADIUS, 0.7, 1.3, open);
  for (const bush of bushes) groups.delete(bush);
  // Thick grass around the village, thinner out in the forest.
  scatter(['grass', 'grass_large', 'grass_leafs', 'grass_leafs'], 1900, 7.5, 60, 0.28, 0.5, open);
  scatter(['grass', 'grass_large', 'grass_leafs', 'grass_leafs'], 2600, 60, WORLD_RADIUS, 0.28, 0.5, open);
  scatter(['flower_purpleA', 'flower_purpleB', 'flower_yellowA', 'flower_yellowB', 'flower_redA', 'flower_yellowC'], 600, 8, 100, 0.2, 0.34, open);
  // The single broad cap is left out: it lay in the grass like a pale lump.
  scatter(['mushroom_tanGroup', 'mushroom_tanTall', 'mushroom_redGroup', 'mushroom_tanTall'], 220, 20, 120, 0.5, 0.9, open);
  scatter(['stump_old', 'stump_oldTall', 'log'], 50, 12, 115, 0.7, 1.1, open);
  for (let i = 0; i < 12; i++) {
    const a = rand() * 6.28;
    const d = rand() * (pondRim(a) - 2);
    put('lily_large', { x: POND.x + Math.sin(a) * d, y: groundHeight(POND.x, POND.z) + 0.76, z: POND.z + Math.cos(a) * d, turn: rand() * 6.28, height: 0.3 });
  }

  for (const [name, spots] of groups) {
    const small = name.startsWith('grass') || name.startsWith('flower') || name.startsWith('lily');
    void plant(scene, name, spots, !small);
  }
}

/**
 * The ring of leaning stones in the middle of the glade, each with a rune band that glows: rough slabs that
 * the elves keep whole (src/standingstones.ts), round the stone a newcomer stands on.
 */
function stoneRing(rand: () => number, stone: THREE.MeshStandardMaterial): { group: THREE.Group; runes: THREE.MeshStandardMaterial; walls: { x: number; z: number; r: number }[] } {
  const runes = new THREE.MeshStandardMaterial({ color: '#0d2b2a', emissive: '#58f3dc', emissiveIntensity: 2.2 });
  // Seven round the ring, three of them moved a little along it: the stones stand in a walker's way now, and
  // one stood in the mouth of the north-west way, two more at the edge of a way's stones. Every way leaves the
  // ring between two stones.
  const moved = [0, -0.17, 0, 0, -0.3, 0, 0.12];
  const stones = Array.from({ length: 7 }, (_, i): RuneStone => {
    const angle = (i / 7) * Math.PI * 2 + 0.3 + moved[i];
    // The glade's dice are asked four times a stone, as they always were: every plant sown after the ring
    // stands where it stood. Whatever else a stone needs comes from dice of the ring's own.
    const [high, leans, turns, way] = [rand(), rand(), rand(), rand()];
    return { x: Math.sin(angle) * 6.4, z: Math.cos(angle) * 6.4, turn: angle + (turns - 0.5) * 0.6, tall: 3 + high * 1.6, wide: 1 + ((leans * 7) % 1) * 0.32, deep: 0.5 + ((way * 5) % 1) * 0.16, lean: 0.02 + leans * 0.07, toward: way * Math.PI * 2 };
  });
  const { group, walls } = runeRing(stones, 77, groundHeight, 'dusk', stone, runes);
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 0.25, 9), stone);
  dais.position.y = 0.1;
  dais.receiveShadow = true;
  const seal = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.05, 6, 9), runes);
  seal.rotation.x = Math.PI / 2;
  seal.position.y = 0.25;
  group.add(dais, seal);
  return { group, runes, walls };
}

function pond(): THREE.Mesh {
  const water = new THREE.Mesh(
    // A little wider than the bank all round: the land itself cuts the water's edge, so it follows the ground.
    new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 64 }, (_, k) => {
      const a = (k / 64) * Math.PI * 2;
      return new THREE.Vector2(Math.sin(a) * pondRim(a) * 1.1, -Math.cos(a) * pondRim(a) * 1.1);
    }))),
    new THREE.MeshStandardMaterial({ color: '#1f6f78', emissive: '#1fa6a0', emissiveIntensity: 0.3, roughness: 0.75, transparent: true, opacity: 0.88 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(POND.x, pondLevel(), POND.z);
  return water;
}

/**
 * The ways' stones: a picture laid on the ground (src/paving.ts). They used to be single shapes, three abreast,
 * each placed by the dice. The dice are still thrown as often as those stones took, so that every plant sown
 * after them stands where it stood.
 */
function cobbles(rand: () => number): THREE.Mesh {
  let stones = 0;
  for (const [ax, az, bx, bz] of WAYS) for (let d = 0; d <= Math.hypot(bx - ax, bz - az); d += 0.62) stones += 3;
  for (let thrown = stones * 6; thrown > 0; thrown--) rand();
  return stoneWays(WAYS, WAY_HALF, GROUND.size, (x, z) => drawnHeight(x, z) + 0.03, [[0, 0, RING_FLOOR]]);
}

/** A fern lamp that is out. kindle() lights it for good. */
export function darkLamp(): { group: THREE.Group; kindle(): void } {
  const flame = new THREE.MeshStandardMaterial({ color: '#2b3840', emissive: '#8ff5e4', emissiveIntensity: 0 });
  const group = fernLamp(
    {
      wood: new THREE.MeshStandardMaterial({ color: '#5a4030', roughness: 1 }),
      gold: new THREE.MeshStandardMaterial({ color: '#c9a25a', roughness: 0.5, metalness: 0.5 }),
      flames: [flame],
    },
    0,
  );
  const pool = new THREE.PointLight('#8ff5e4', 0, 16, 2);
  pool.position.set(-0.85, 2.4, 0);
  group.add(pool);
  return {
    group,
    kindle() {
      flame.emissiveIntensity = 1.5;
      pool.intensity = 11;
    },
  };
}

const UP = new THREE.Vector3(0, 1, 0);

/** Every fixed light of the village. Returns the flames so they can breathe. */
function lights(rand: () => number, stone: THREE.Material): { group: THREE.Group; flames: THREE.MeshStandardMaterial[] } {
  const group = new THREE.Group();
  const looks: LampLooks = wayLampLooks();

  // Fern lamps along the ways, left and right in turn and a good way apart: pools of light with dusk between them.
  let index = 0;
  for (const [ax, az, bx, bz] of WAYS) {
    const length = Math.hypot(bx - ax, bz - az);
    const nx = -(bz - az) / length;
    const nz = (bx - ax) / length;
    let side = 1;
    for (let d = 3; d < length; d += 16) {
      const x = ax + ((bx - ax) * d) / length + nx * 2 * side;
      const z = az + ((bz - az) * d) / length + nz * 2 * side;
      const lamp = fernLamp(looks, index);
      lamp.position.set(x, groundHeight(x, z), z);
      // The curl of the post points at the way (the post's own curl runs towards -x).
      lamp.rotation.y = Math.atan2(nz * side, -nx * side) + Math.PI;
      group.add(lamp);
      const pool = wayLampLight(index);
      pool.position.set(x - nx * side * LAMP_POOL.out, groundHeight(x, z) + LAMP_POOL.up, z - nz * side * LAMP_POOL.out);
      group.add(pool);
      index++;
      side = -side;
    }
  }

  // Lanterns hanging on cords from the boughs of the old trees.
  for (const elder of ELDERS) {
    const towards = Math.atan2(-elder.x, -elder.z);
    const base = groundHeight(elder.x, elder.z);
    for (let i = 0; i < 4; i++) {
      const turn = towards + (i - 1.5) * 0.75 + (rand() - 0.5) * 0.3;
      const reach = 5 + rand() * 2.5;
      const top = 8 + rand() * 3;
      const drop = 2.6 + rand() * 2.4;
      const out = new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn));
      const bough = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.3, reach, 5), looks.wood);
      bough.position.set(elder.x + (out.x * reach) / 2, base + top, elder.z + (out.z * reach) / 2);
      bough.quaternion.setFromUnitVectors(UP, out);
      const x = elder.x + out.x * (reach - 0.3);
      const z = elder.z + out.z * (reach - 0.3);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, drop, 3), looks.gold);
      cord.position.set(x, base + top - drop / 2, z);
      const hung = lantern(looks, i + 1);
      hung.scale.setScalar(1.5);
      hung.position.set(x, base + top - drop, z);
      group.add(bough, cord, hung);
    }
  }

  // Low stone lanterns around the pond and at the gap in the stone ring.
  const low: [number, number][] = [[-1.9, 7.6], [1.9, 7.6]];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.4;
    low.push([POND.x + Math.sin(a) * (pondRim(a) + 1.2), POND.z + Math.cos(a) * (pondRim(a) + 1.2)]);
  }
  low.forEach(([x, z], i) => {
    const lamp = new THREE.Group();
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.6, 6), stone);
    foot.position.y = 0.3;
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), looks.flames[i % 2 ? 1 : 0]);
    flame.position.y = 0.78;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.3, 6), stone);
    roof.position.y = 1.1;
    for (let k = 0; k < 3; k++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 4), stone);
      bar.position.set(Math.sin(k * 2.1) * 0.2, 0.78, Math.cos(k * 2.1) * 0.2);
      lamp.add(bar);
    }
    lamp.add(foot, flame, roof);
    lamp.position.set(x, groundHeight(x, z), z);
    group.add(lamp);
  });
  const pondGlow = new THREE.PointLight('#8ff5e4', 13, 20, 2);
  pondGlow.position.set(POND.x, groundHeight(POND.x, POND.z) + 2.4, POND.z);
  group.add(pondGlow);

  return { group, flames: looks.flames };
}

/** One of the old giants: a broad trunk on spread roots, the crown far overhead. */
function benches(wood: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  for (const [x, z, turn] of [[-7.5, -3.2, 1.1], [8.2, -2, -1.2], [-3.5, 12.5, 2.6], [-30, 20.4, 2.68]]) {
    const bench = new THREE.Group();
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.5), wood);
    plank.position.y = 0.48;
    bench.add(plank);
    for (const end of [-0.75, 0.75]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.44), wood);
      leg.position.set(end, 0.24, 0);
      bench.add(leg);
    }
    bench.traverse((part) => {
      if (part instanceof THREE.Mesh) part.castShadow = true;
    });
    bench.position.set(x, groundHeight(x, z), z);
    bench.rotation.y = turn;
    group.add(bench);
    seat({ x, z, ry: turn, top: 0.54, wide: 1.9, deep: 0.5, back: 0, sides: 2 });
  }
  return group;
}

export interface World {
  ground: THREE.Mesh;
  /** Once a frame, with where the camera is and what it looks at: things in between turn see-through. */
  update(eye: THREE.Vector3, focus: THREE.Vector3): void;
  /** The stone ring finds its voice again: its runes burn brighter and light the middle of the glade. */
  awaken(): void;
  /** Sets air and light for the area the player is in: dusk outside, near darkness in the cave. */
  enter(zone: ZoneId): void;
  /** The view was changed in the settings: the haze of the land the player is in is drawn in or let out. */
  sight(): void;
}

export function buildWorld(scene: THREE.Scene): World {
  const rand = seeded(20261226);
  scene.fog = new THREE.Fog(HAZE, 14, 105);
  const heaven = [sky(), stars(rand)];
  scene.add(...heaven);

  // Even light from all around carries the scene, so nothing has a black side. The moon only adds a
  // little direction, and nothing casts a hard shadow; figures get a soft blob under their feet instead.
  const air = new THREE.HemisphereLight('#86c6d6', '#4c6a5e', 1.0);
  scene.add(air);
  const sun = new THREE.DirectionalLight('#b9d2ff', 0.36);
  sun.position.set(-45, 60, -50);
  scene.add(sun);

  const stoneMap = stoneTexture();
  const barkMap = grainTexture(true);
  barkMap.repeat.set(3, 5);
  const woodMap = grainTexture(false);
  woodMap.repeat.set(4, 2);
  const roofMap = scaleTexture();
  roofMap.repeat.set(7, 6);

  const stone = new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: stoneRelief(), bumpScale: 1.6, color: '#b4b9bb', roughness: 0.95 });
  const benchWood = new THREE.MeshStandardMaterial({ map: woodMap, color: '#8a6240', roughness: 1 });
  const hall: HallLooks = {
    wall: new THREE.MeshStandardMaterial({ map: woodMap, color: '#ece6d6', roughness: 0.9 }),
    trim: new THREE.MeshStandardMaterial({ color: '#c9a25a', roughness: 0.55, metalness: 0.35 }),
    roof: new THREE.MeshStandardMaterial({ map: roofMap, color: '#2f9a94', roughness: 0.65, metalness: 0.15 }),
    stone,
    door: new THREE.MeshStandardMaterial({ map: woodMap, color: '#2d5a5c', roughness: 0.9 }),
    glow: new THREE.MeshStandardMaterial({ color: '#2a1a08', emissive: '#ffc667', emissiveIntensity: 1.3 }),
    crystal: new THREE.MeshStandardMaterial({ color: '#0d2b2a', emissive: '#8ff5e4', emissiveIntensity: 1.5 }),
  };

  const floor = ground();
  const ring = stoneRing(rand, stone);
  const lamps = lights(rand, stone);
  scene.add(floor, ring.group, pond(), cobbles(rand), lamps.group, benches(benchWood));
  for (const plan of HALLS) {
    const built = budHall(plan, groundHeight(plan.x, plan.z), hall);
    occluder(built, plan.x, plan.z, plan.r * 1.9);
    scene.add(built);
  }
  const bark = new THREE.MeshStandardMaterial({ map: barkMap, color: '#8a6a52', roughness: 1 });
  flora(scene, rand, bark);
  // The rock face stands on the cave's own level, where its doorway and apron are. The ground at the cave's
  // middle is the top of the cliff over it: standing the face there left it hanging in the air.
  const hollow = cave(CAVE.x, CAVE_LEVEL - 0.3, CAVE.z, CAVE.face, CAVE.r, new THREE.MeshStandardMaterial({ map: stoneMap, color: '#6f7a7c', roughness: 1, flatShading: true }));
  OBSTACLES.push(...hollow.walls);
  OBSTACLES.push({ x: CAVE.x, z: CAVE.z, r: CAVE.r - 0.5 });
  whenEntered('cave', () => scene.add(buildDen()));
  scene.add(buildLands({ stone, bark, wood: benchWood, hall, obstacles: OBSTACLES, occluder }));
  occluder(hollow.group, CAVE.x, CAVE.z, CAVE.r);
  scene.add(hollow.group);
  // The ring's stones stand in a walker's way, like every old stone. Said here, after everything is sown.
  OBSTACLES.push(...ring.walls);
  // The glade's graveyard (src/graveyard.ts): where the beaten rise as spirits. It throws none of the glade's dice.
  {
    const [cos, sin] = [Math.cos(GLADE_GRAVES.turn), Math.sin(GLADE_GRAVES.turn)];
    const base = groundHeight(GLADE_GRAVES.x, GLADE_GRAVES.z);
    const yard = graveyard('elven', 31, (x, z) => groundHeight(GLADE_GRAVES.x + x * cos + z * sin, GLADE_GRAVES.z - x * sin + z * cos) - base);
    yard.group.position.set(GLADE_GRAVES.x, base, GLADE_GRAVES.z);
    yard.group.rotation.y = GLADE_GRAVES.turn;
    scene.add(yard.group);
    for (const wall of yard.walls) OBSTACLES.push({ x: GLADE_GRAVES.x + wall.x * cos + wall.z * sin, z: GLADE_GRAVES.z - wall.x * sin + wall.z * cos, r: wall.r });
  }

  const ringLight = new THREE.PointLight('#58f3dc', 0, 22, 2);
  ringLight.position.set(0, 3, 0);
  scene.add(ringLight);
  let awake = false;
  /** The land the walker is in, and when its moving things were last moved. */
  let here: ZoneId = 'glade';
  let ticked = performance.now() / 1000;

  /** The air of the land the player is in at this hour of the world's day, and when it was last laid over the scene. */
  let look = airAt(LANDS[here].air, hourNow(), HAZE, ZENITH);
  let lit = 0;
  /** How far one sees in the land the player is in: its own haze, cut to the view chosen in the settings (src/graphics.ts). */
  const haze = (): void => {
    const fog = scene.fog as THREE.Fog;
    fog.near = sightOf(look.near, look.sky);
    fog.far = sightOf(look.far, look.sky);
  };
  /**
   * Lays the hour over the scene: sky, haze, the light from all around and the one directed light, the sun or the
   * moon in the sky and the stars. Called when a land is entered and a few times a second, so the day turns evenly.
   */
  const relight = (): void => {
    const hour = hourNow();
    look = airAt(LANDS[here].air, hour, HAZE, ZENITH);
    const dome = (heaven[0] as THREE.Mesh).material as THREE.ShaderMaterial;
    (dome.uniforms.zenith.value as THREE.Color).set(look.heaven[0]);
    (dome.uniforms.horizon.value as THREE.Color).set(look.heaven[1]);
    const fog = scene.fog as THREE.Fog;
    fog.color.set(look.fog);
    haze();
    air.intensity = look.light;
    air.color.set(look.tint);
    sun.intensity = look.sun;
    const turning = look.sky && TURNING;
    // What stands beyond a land's rim is drawn without the haze: it is told the hour itself, or it keeps the night's colours by day.
    horizonsAt(fog.color, turning ? 1 - skyAt(hour).stars : 0);
    if (!turning) return;
    const sky = skyAt(hour);
    (dome.uniforms.sun.value as THREE.Vector3).copy(sky.body);
    (dome.uniforms.glow.value as THREE.Color).copy(sky.glow);
    ((heaven[1] as THREE.Points).material as THREE.PointsMaterial).opacity = 0.85 * sky.stars;
    // The light travels with the walker like the sky does, so it shines from the same side in every land.
    sun.position.copy(sky.from).multiplyScalar(90).setX(sky.from.x * 90 + zoneDisc(here).x);
    sun.target.position.set(zoneDisc(here).x, 0, 0);
    sun.target.updateMatrixWorld();
    sun.color.copy(sky.shine);
  };
  return {
    ground: floor,
    awaken() {
      awake = true;
      ringLight.intensity = 20;
    },
    enter(zone) {
      raise(zone);
      here = zone;
      // A land may have a sky of its own; elsewhere it is the glade's teal dusk. What hour it is decides the rest.
      relight();
      scene.background = look.sky ? null : new THREE.Color(look.fog);
      for (const part of heaven) {
        part.visible = look.sky;
        // The sky travels with the walker from land to land.
        part.position.x = zoneDisc(zone).x;
      }
    },
    sight: () => haze(),
    // Lamps and runes burn steadily: nothing in the village flickers.
    update(eye, focus) {
      ring.runes.emissiveIntensity = awake ? 2.4 : 1.2;
      const now = performance.now() / 1000;
      tickLand(here, now, Math.min(now - ticked, 0.1), focus);
      ticked = now;
      // The day turns slowly: a few times a second is even enough.
      if (now - lit > 0.25) {
        lit = now;
        relight();
      }
      // Whatever stands on the line from the camera to the player, or around the camera itself, fades.
      const ax = focus.x - eye.x;
      const az = focus.z - eye.z;
      const length = ax * ax + az * az || 1;
      for (const thing of OCCLUDERS) {
        // A long thing has several rings: it is in the way where the line crosses any of them.
        const crossed = (ring: { x: number; z: number; r: number }): boolean => {
          const t = Math.min(Math.max(((ring.x - eye.x) * ax + (ring.z - eye.z) * az) / length, 0), 1);
          return Math.hypot(ring.x - (eye.x + ax * t), ring.z - (eye.z + az * t)) < ring.r;
        };
        const inWay = crossed(thing) || (thing.more?.some(crossed) ?? false);
        for (const material of thing.materials) {
          const next = material.opacity + ((inWay ? 0.22 : 1) - material.opacity) * 0.2;
          material.opacity = next > 0.99 ? 1 : next;
          // A material that was first drawn solid is drawn solid for good unless it is told that this has changed:
          // without it some parts of a house faded and others, its walls, stayed as they were.
          const fading = material.opacity < 1;
          if (material.transparent !== fading) {
            material.transparent = fading;
            material.needsUpdate = true;
          }
        }
      }
    },
  };
}
