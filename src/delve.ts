import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Built } from './castle.ts';
import type { Delve, Hewn } from './frostplan.ts';
import { iceLook, icicle } from './icefall.ts';
import { rockery } from './rock.ts';
import { drum, fuse, slab, steadLooks, tools } from './stead.ts';
import { softDot } from './textures.ts';

/**
 * Houses hewn into rock: how dwarves and gnomes build in the Whitestair (Antonia, 2026-12-30, with pictures of a
 * village among snowed rocks: "this is how i want the city to look like - carved into the rock", and of a first try
 * that set flat fronts into the rock: "spend energy to make houses, new 3d models well designed and modelled").
 * A house is a mass of rock with one wall of it cut sheer, and out of that wall comes the front half of a building,
 * the rest of it being inside the rock: walls that lean in as they rise, round arches of dressed stone with a
 * keystone, steep roofs under a load of snow with icicles along the eaves, the fire showing in every window, a
 * chimney out of the rock's top. Five buildings, each its own: the dwarves' gabled hall, the smithy with its
 * furnace under a pent roof, the gnomes' round works under a brass dome with the wheel the hot spring turns, a
 * home, and the barn for the sledges. A house's front is its own +z; the hewn wall stands `rock.front` before
 * the house's middle, and `r` is half the building's width.
 */

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};
/** How many metres one repeat of the wall stone covers (as on the houses of src/stead.ts). */
const TILE = 2.1;

/** Gives a shape faces of their own and lays a picture on each at its real size, from the side the face looks to. */
function faced(shape: THREE.BufferGeometry): THREE.BufferGeometry {
  const flat = shape.index ? shape.toNonIndexed() : shape;
  flat.computeVertexNormals();
  const [spot, normal] = [flat.attributes.position as THREE.BufferAttribute, flat.attributes.normal as THREE.BufferAttribute];
  const uv = new Float32Array(spot.count * 2);
  for (let i = 0; i < spot.count; i++) {
    const [ax, ay, az] = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))];
    const [u, v] = ay > ax && ay > az ? [spot.getX(i), spot.getZ(i)] : ax > az ? [spot.getZ(i), spot.getY(i)] : [spot.getX(i), spot.getY(i)];
    uv.set([u / TILE, v / TILE], i * 2);
  }
  flat.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return flat;
}
/** A block standing on the ground whose walls lean in as they rise: `lean` metres a side for every metre of height (below nought, it widens). */
function batter(w: number, d: number, h: number, lean = 0.03): THREE.BufferGeometry {
  const block = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
  const spot = block.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < spot.count; i++) if (spot.getY(i) > h / 2) spot.setXYZ(i, spot.getX(i) * (1 - (2 * lean * h) / w), h, spot.getZ(i) * (1 - (2 * lean * h) / d));
  return faced(block);
}
/** The outline of a round-arched opening standing on the origin: so wide, so high at its crown. */
function arched(w: number, h: number): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(-w / 2, h - w / 2);
  shape.absarc(0, h - w / 2, w / 2, Math.PI, 0, true);
  shape.lineTo(w / 2, 0);
  shape.lineTo(-w / 2, 0);
  return shape;
}
/** An outline drawn out into a solid, from nought to `depth` along z. */
const prism = (shape: THREE.Shape, depth: number): THREE.BufferGeometry => faced(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 9 }));
/** An arch of stone round an opening of that width and height: so thick, so deep. */
function archway(w: number, h: number, thick: number, depth: number): THREE.BufferGeometry {
  const outer = arched(w + thick * 2, h + thick);
  outer.holes.push(arched(w, h));
  return prism(outer, depth);
}
/** A gable: a triangle of wall so wide and so high, so thick. */
function gable(w: number, rise: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(0, rise);
  shape.lineTo(-w / 2, 0);
  return prism(shape, depth);
}

let own: ReturnType<typeof makeLooks> | null = null;
const makeLooks = () => {
  const base = steadLooks();
  // The dressed stone of the valley is its own cool grey, not the gold of the farm country's field stone.
  const [wall, trim] = [base.wall.clone(), base.quoin.clone()];
  wall.color.set('#c3c8d1');
  trim.color.set('#989eaa');
  const paint = (colour: string): THREE.MeshStandardMaterial => {
    const door = base.door.clone();
    door.color.set(colour);
    return door;
  };
  return {
    ...base,
    wall,
    trim,
    snow: new THREE.MeshStandardMaterial({ color: '#f2f6fb', roughness: 1, flatShading: true }),
    slate: new THREE.MeshStandardMaterial({ color: '#4b5360', roughness: 0.9, flatShading: true }),
    brass: new THREE.MeshStandardMaterial({ color: '#cf9c41', roughness: 0.36, metalness: 0.74 }),
    copper: new THREE.MeshStandardMaterial({ color: '#b86a3c', roughness: 0.45, metalness: 0.65 }),
    cloth: new THREE.MeshStandardMaterial({ color: '#9a2f2a', roughness: 1, side: THREE.DoubleSide }),
    ember: new THREE.MeshStandardMaterial({ color: '#2a0f04', emissive: '#ff7a2a', emissiveIntensity: 2.6 }),
    coal: new THREE.MeshStandardMaterial({ color: '#23222a', roughness: 1, flatShading: true }),
    dial: new THREE.MeshStandardMaterial({ color: '#f1ead6', roughness: 0.6 }),
    // A door is painted: oxblood, steel blue or fir green.
    doors: ['#5c261f', '#2c4a5e', '#34503a'].map(paint),
    smoke: softDot(),
  };
};
const looks = (): ReturnType<typeof makeLooks> => (own ??= makeLooks());

/** A house hewn into rock, by its plan: half the width of its building, and the rock it comes out of. */
export interface HewnPlace { r: number; h: number; rock?: Delve }
/** What `hewn` hands back: the house, where its building stands in the way before the rock, and where it fades for the camera. */
export interface HewnBuilt extends Built { tick?: (time: number) => void; veil: { x: number; z: number; r: number }[] }

export function hewn(style: Hewn, place: HewnPlace, seed: number): HewnBuilt {
  const look = looks();
  const rock = place.rock ?? { from: -place.r - 3, to: place.r + 3, back: place.r * 2, tall: 12, front: 3 };
  const { from, to, back, tall, front: F } = rock;
  const r = place.r;
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const { add, box, tube } = tools(body);
  const pick = (n: number): number => hash(seed * 0.37 + n * 7.31);
  const ticks: ((time: number) => void)[] = [];
  const ice: THREE.BufferGeometry[] = [];
  const heart = tall * 0.8;
  const [mid, middle, deep, span] = [(from + to) / 2, (F - back) / 2, (F + back) / 2, to - from];

  // What every building is made of.
  /** Sets things down about a spot, turned to look one way: what is handed in is measured from the spot, z out of it. */
  const facing = (x: number, y: number, z: number, turn = 0) => {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    return (shape: THREE.BufferGeometry, material: THREE.Material, lx = 0, ly = 0, lz = 0, tilt = 0): THREE.Mesh => add(shape, material, x + lx * cos + lz * sin, y + ly, z - lx * sin + lz * cos, [0, turn, tilt]);
  };
  type Setter = ReturnType<typeof facing>;
  const lit = (x: number, y: number, z: number, colour = '#ffc27a', strength = 11, far = 15): void => {
    const light = new THREE.PointLight(colour, strength, far, 2);
    light.position.set(x, y, z);
    group.add(light);
  };
  /** Icicles along an edge, from one end to the other. */
  const hang = (x0: number, z0: number, x1: number, z1: number, y: number, most: number): void => {
    const long = Math.hypot(x1 - x0, z1 - z0);
    for (let gone = 0.1, n = 0; gone < long; gone += 0.2 + pick(n + x0 + z0) * 0.5, n++) {
      const [t, drop] = [gone / long, 0.16 + most * pick(n * 3 + x0) ** 2];
      ice.push(icicle(drop, 0.035 + drop * 0.07, seed + n).translate(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t).toNonIndexed());
    }
  };
  /** A round-arched window with the fire behind it: its sill at the spot. Dressed stone round it, a wooden cross in it, snow on the sill. */
  const window = (set: Setter, w: number, h: number): void => {
    set(new THREE.ShapeGeometry(arched(w, h), 9), look.glow, 0, 0, 0.03);
    set(archway(w, h, 0.17, 0.3), look.trim, 0, 0, -0.06);
    set(slab(0.07, h - 0.08, 0.1), look.timber, 0, (h - 0.08) / 2, 0.08);
    set(slab(w, 0.07, 0.1), look.timber, 0, h - w / 2 - 0.05, 0.08);
    set(slab(w + 0.56, 0.15, 0.42), look.trim, 0, -0.075, 0.12);
    set(slab(w + 0.46, 0.1, 0.36), look.snow, 0, 0.05, 0.15);
  };
  /** A small square window between shutters that stand a little open. */
  const shuttered = (set: Setter, w: number, h: number): void => {
    set(slab(w, h, 0.08), look.glow, 0, h / 2, 0.03);
    for (const side of [-1, 1]) {
      set(slab(0.14, h + 0.2, 0.22), look.trim, side * (w / 2 + 0.07), h / 2, 0.06);
      set(slab(w * 0.52, h, 0.05), look.doors[Math.floor(pick(7) * 3)], side * (w / 2 + 0.14 + w * 0.24), h / 2, 0.17);
    }
    set(slab(w + 0.3, 0.16, 0.24), look.trim, 0, h + 0.08, 0.06);
    set(slab(0.06, h, 0.1), look.timber, 0, h / 2, 0.07);
    set(slab(w, 0.06, 0.1), look.timber, 0, h / 2, 0.07);
    set(slab(w + 0.5, 0.14, 0.4), look.trim, 0, -0.07, 0.12);
    set(slab(w + 0.4, 0.1, 0.34), look.snow, 0, 0.05, 0.15);
  };
  /** A round-arched doorway: an arch of dressed stone with its keystone, the door of planks under iron straps, a ring to pull it by. */
  const doorway = (set: Setter, w: number, h: number, planks: THREE.Material = look.door, leaves = 1): void => {
    set(archway(w, h, 0.34, 0.56), look.trim, 0, 0, -0.08);
    set(prism(arched(w, h), 0.12), planks, 0, 0, 0.02);
    set(batter(0.46, 0.62, 0.62, -0.13), look.trim, 0, h + 0.02, 0.2);
    for (const y of [0.22, 0.56]) set(slab(w * 0.84, 0.1, 0.05), look.iron, 0, h * y, 0.15);
    if (leaves > 1) set(slab(0.05, h - 0.1, 0.05), look.dark, 0, (h - 0.1) / 2, 0.15);
    for (const side of leaves > 1 ? [-1, 1] : [1]) set(new THREE.TorusGeometry(0.11, 0.025, 5, 10), look.iron, side * w * (leaves > 1 ? 0.12 : 0.3), h * 0.42, 0.2);
  };
  /** An iron lantern hanging from an arm, with a cap of snow. */
  const lantern = (set: Setter, out = 0.6): void => {
    set(slab(0.06, 0.06, out), look.iron, 0, 0.42, out / 2);
    set(slab(0.04, 0.2, 0.04), look.iron, 0, 0.3, out);
    set(batter(0.34, 0.34, 0.12, 0.5), look.iron, 0, 0.17, out);
    set(slab(0.2, 0.3, 0.2), look.flame, 0, 0, out);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) set(slab(0.03, 0.34, 0.03), look.iron, x * 0.115, 0, out + z * 0.115);
    set(slab(0.3, 0.05, 0.3), look.iron, 0, -0.18, out);
    set(slab(0.3, 0.07, 0.3), look.snow, 0, 0.3, out);
  };
  /**
   * A pitched roof whose ridge runs out of the rock: so far to either side of `x`, from its eaves up to its ridge,
   * from `z0` out to `z1`. Slate under a load of snow that hangs over the eaves, icicles along both of them.
   */
  const pitched = (x: number, half: number, eave: number, ridge: number, z0: number, z1: number): void => {
    const [run, rise] = [half + 0.5, ridge - eave];
    const [long, pitch] = [Math.hypot(run, rise) + 0.2, Math.atan2(rise, run)];
    for (const side of [-1, 1]) {
      const [mx, my, mz] = [x + side * (run / 2 + 0.06), eave + rise / 2 - 0.08, (z0 + z1) / 2];
      box(long, 0.2, z1 - z0, look.slate, mx, my, mz, [0, 0, -side * pitch]);
      // The snow lies a hand deep on the slate, thicker towards the eaves, where it has slid.
      box(long * 0.98, 0.26, z1 - z0 + 0.14, look.snow, mx + side * Math.sin(pitch) * 0.2, my + Math.cos(pitch) * 0.2, mz, [0, 0, -side * pitch]);
      box(long * 0.34, 0.2, z1 - z0 + 0.2, look.snow, x + side * (run * 0.86), eave + rise * 0.14 + 0.2, mz, [0, 0, -side * pitch * 0.82]);
      hang(x + side * (run + 0.12), z0 + 0.4, x + side * (run + 0.12), z1, eave - 0.14, 0.75);
      // The barge board along the roof's edge, where it ends in the air, and the snow rolled over it.
      box(long, 0.34, 0.14, look.timber, mx, my - 0.16, z1 - 0.07, [0, 0, -side * pitch]);
      box(long * 0.97, 0.36, 0.5, look.snow, mx + side * Math.sin(pitch) * 0.27, my + Math.cos(pitch) * 0.27, z1 - 0.16, [0, 0, -side * pitch]);
    }
    box(0.5, 0.26, z1 - z0 + 0.16, look.snow, x, ridge + 0.2, (z0 + z1) / 2);
    box(0.2, 1.5, 0.2, look.timber, x, ridge + 0.1, z1 - 0.07);
    add(new THREE.ConeGeometry(0.22, 0.36, 6), look.snow, x, ridge + 1.02, z1 - 0.07);
  };
  /** A roof of one leaf that falls from the rock to its eave: over `x0` to `x1`, from the wall out to `z1`. */
  const pent = (x0: number, x1: number, high: number, eave: number, z0: number, z1: number): void => {
    const [long, pitch] = [Math.hypot(z1 - z0, high - eave) + 0.2, Math.atan2(high - eave, z1 - z0)];
    const [mx, my, mz] = [(x0 + x1) / 2, (high + eave) / 2, (z0 + z1) / 2];
    box(x1 - x0, 0.2, long, look.slate, mx, my, mz, [pitch, 0, 0]);
    box(x1 - x0 + 0.14, 0.28, long * 0.98, look.snow, mx, my + Math.cos(pitch) * 0.22, mz + Math.sin(pitch) * 0.22, [pitch, 0, 0]);
    box(x1 - x0 + 0.2, 0.22, long * 0.3, look.snow, mx, eave + 0.3, z1 - long * 0.13, [pitch * 0.8, 0, 0]);
    hang(x0, z1 + 0.14, x1, z1 + 0.14, eave - 0.14, 0.9);
  };
  /** A stone chimney out of the rock's top, the fire's light in its mouth, smoke rising from it. */
  const chimney = (x: number, z: number, wide = 1, steam = false, foot = heart - 1, to = 0): void => {
    const top = to || Math.max(tall + 1.6, foot + 3) + pick(x) * 0.8;
    add(batter(wide + 0.2, wide + 0.1, top - foot, 0.012), look.trim, x, foot, z);
    box(wide + 0.3, 0.22, wide + 0.2, look.trim, x, top + 0.06, z);
    box(wide * 0.5, 0.06, wide * 0.42, look.flame, x, top + 0.18, z);
    box(wide + 0.36, 0.12, wide * 0.5, look.snow, x, top + 0.22, z - wide * 0.36);
    const puffs = Array.from({ length: 5 }, (_, n) => {
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: look.smoke, color: steam ? '#f4f7fb' : '#b9b3bd', transparent: true, opacity: 0, depthWrite: false }));
      group.add(puff);
      return { puff, at: n / 5 + pick(n + x) * 0.1 };
    });
    ticks.push((time) => {
      for (const one of puffs) {
        const t = (time * 0.09 + one.at) % 1;
        one.puff.position.set(x + t * t * 2.6 + Math.sin(time * 0.5 + one.at * 9) * 0.25, top + 0.4 + t * 5.5, z + Math.cos(time * 0.4 + one.at * 7) * 0.2);
        one.puff.scale.setScalar(0.9 + t * 3.2);
        one.puff.material.opacity = 0.34 * Math.min(t * 6, 1) * (1 - t) ** 1.4;
      }
    });
  };
  /** A barrel with its hoops, standing. */
  const barrel = (x: number, z: number, lidded = true): void => {
    tube(0.34, 0.3, 0.84, look.timber, x, 0.42, z, 10);
    for (const y of [0.2, 0.64]) tube(0.345, 0.335, 0.05, look.iron, x, y, z, 10);
    if (lidded) tube(0.36, 0.36, 0.08, look.snow, x, 0.88, z, 10);
  };

  /** How high the building reaches up the hewn wall at a place across it: the rock above stays clear of that. */
  let under: (x: number) => number = () => 4;
  /** How far the building stands out of the hewn wall. */
  let stands = 3;

  switch (style) {
    case 'hewn-hall': {
      // The dwarves' hall. The front half of a great gabled house comes out of the rock: leaning walls of dressed
      // stone on a foot course, stepped buttresses at its corners, and in its gable end a deep round arch with the
      // double door, a tall window at either hand, a round one under the ridge. A flight of steps between two
      // fire bowls leads up to the door.
      const [out, eave, ridge, floor] = [4.2, 5.3, 9.7, 0.54];
      const face = F + out;
      stands = out + 0.9;
      under = (x) => eave + (ridge - eave) * Math.max(1 - Math.abs(x) / (r + 0.5), 0);
      add(batter(2 * r + 0.7, out + 0.6, 0.75, 0.05), look.trim, 0, 0, F + out / 2 - 0.05);
      add(batter(2 * r, out + 0.4, eave, 0.03), look.wall, 0, 0, F + out / 2 - 0.2);
      // A band of darker stone under the eaves, and the gable over it.
      box(2 * r - 0.2, 0.36, out + 0.3, look.trim, 0, eave - 0.1, F + out / 2 - 0.1);
      add(gable(2 * r - 0.3, ridge - eave - 0.1, 0.5), look.wall, 0, eave, face - 0.56);
      pitched(0, r, eave, ridge, F - 0.6, face + 0.75);
      for (const side of [-1, 1]) {
        // The corner buttress, stepped twice, a lantern on its face.
        const set = facing(side * (r - 0.25), 0, face - 0.1);
        set(batter(1.5, 1.5, 3.3, 0.04), look.trim, 0, 0, 0);
        set(batter(1.15, 1.15, 1.5, 0.1), look.trim, 0, 3.3, 0);
        set(slab(1.3, 0.14, 1.3), look.snow, 0, 3.36, 0.1);
        set(new THREE.ConeGeometry(0.62, 0.5, 4).rotateY(Math.PI / 4), look.snow, 0, 5.05, 0);
        lantern(facing(side * (r - 0.25), 2.5, face + 0.6), 0.5);
        // A tall window at either hand of the door, and one in each side wall.
        window(facing(side * r * 0.56, 1.75, face - 0.02), 0.95, 2.5);
        window(facing(side * (r - 0.06), 2, F + out * 0.45, (side * Math.PI) / 2), 0.8, 1.9);
        // A fire bowl on a block of stone at either side of the steps.
        const bowl = facing(side * 2.75, 0, face + 1.15);
        bowl(batter(0.9, 0.9, 1.05, 0.06), look.trim);
        bowl(drum(0.52, 0.26, 0.36, 10), look.iron, 0, 1.23, 0);
        bowl(new THREE.ConeGeometry(0.3, 0.75, 6), look.flame, 0, 1.68, 0);
        lit(side * 2.75, 2.3, face + 1.2, '#ffb060', 9, 12);
      }
      // The doorway: three orders of arch going in, the keystone over them.
      const door = facing(0, floor, face - 0.02);
      door(archway(3.3, 4.05, 0.5, 0.7), look.trim, 0, 0, -0.1);
      doorway(door, 2.5, 3.65, look.doors[0], 2);
      for (const [n, wide] of [4.4, 3.7, 3.1].entries()) box(wide, 0.18, 0.4, look.trim, 0, 0.09 + n * 0.18, face + 0.98 - n * 0.36);
      // The round window under the ridge, in a ring of stone.
      add(new THREE.CylinderGeometry(0.66, 0.66, 0.08, 18).rotateX(Math.PI / 2), look.glow, 0, eave + 2.75, face - 0.03);
      add(new THREE.TorusGeometry(0.7, 0.14, 6, 18), look.trim, 0, eave + 2.75, face);
      box(0.07, 1.36, 0.08, look.timber, 0, eave + 2.75, face + 0.02);
      box(1.36, 0.07, 0.08, look.timber, 0, eave + 2.75, face + 0.02);
      // The hall's banner hangs under it, over the door.
      box(1.5, 0.1, 0.12, look.timber, 0, eave + 1.72, face + 0.1);
      box(1.15, 1.35, 0.04, look.cloth, 0, eave + 1.02, face + 0.08);
      add(new THREE.ConeGeometry(0.575, 0.5, 3).rotateX(Math.PI).scale(1, 1, 0.07), look.cloth, 0, eave + 0.1, face + 0.08);
      lit(0, 3.2, face + 1.6, '#ffc27a', 14, 18);
      chimney(-r * 0.6, middle + 1.5, 1.2);
      chimney(r * 0.72, middle - 0.5, 1);
      break;
    }
    case 'hewn-forge': {
      // The smithy. On the left its workshop stands open to the square under a pent roof on two stone piers: the
      // furnace built against the rock, its stack going up through the roof, coal, iron and the grindstone round
      // it. On the right the smith's own house, a gabled bay with its door.
      const [out, high, eave, split] = [3.5, 4.5, 3.25, 0.7];
      const [face, shop] = [F + out, (-r + split) / 2];
      stands = out + 0.6;
      under = (x) => (x < split + 0.4 ? high + 0.3 : 3.5 + 2 * Math.max(1 - Math.abs(x - (split + r) / 2) / 2, 0));
      pent(-r - 0.3, split + 0.25, high, eave, F - 0.3, face + 0.5);
      for (const x of [-r + 0.2, split - 0.15]) {
        add(batter(0.85, 0.85, eave - 0.15, 0.03), look.trim, x, 0, face - 0.35);
        box(0.16, 0.16, 1.1, look.timber, x, eave - 0.55, face - 0.95, [0.8, 0, 0]);
      }
      box(split + r + 0.6, 0.3, 0.3, look.timber, shop, eave - 0.1, face - 0.3);
      for (const x of [-r + 0.2, shop, split - 0.15]) box(0.2, 0.2, out + 0.3, look.timber, x, (high + eave) / 2 - 0.3, F + out / 2, [Math.atan2(high - eave, out + 0.3), 0, 0]);
      // The furnace: a mouth with the fire in it, a hood drawing in to the stack.
      const furnace = facing(shop - 0.2, 0, F + 0.75);
      furnace(batter(2.5, 1.5, 1.9, 0.04), look.trim);
      furnace(new THREE.ShapeGeometry(arched(1.15, 1.05), 8), look.ember, 0, 0.55, 0.76);
      furnace(archway(1.15, 1.05, 0.2, 0.2), look.wall, 0, 0.55, 0.62);
      furnace(batter(2.3, 1.4, 1.5, 0.36), look.trim, 0, 1.9, 0);
      chimney(shop - 0.2, F + 0.72, 1, false, 3.3, 8.6);
      lit(shop - 0.2, 1.3, F + 2.1, '#ff8a3a', 14, 14);
      // What a smith keeps at hand: coal in a heap, bar iron leaning on the rock, the grindstone, the quench barrel.
      for (let n = 0; n < 7; n++) add(new THREE.IcosahedronGeometry(0.3 + pick(n) * 0.2, 0), look.coal, -r + 0.9 + pick(n + 9) * 0.9, 0.16 + (n % 2) * 0.2, F + 0.5 + pick(n + 19) * 0.9, [n, n * 2, 0]);
      for (let n = 0; n < 5; n++) box(0.06, 2.3 + pick(n + 30) * 0.5, 0.06, look.iron, split - 1 + n * 0.13, 1.15, F + 0.3, [-0.22, 0, (pick(n + 40) - 0.5) * 0.1]);
      const stone = facing(split - 0.9, 0, face - 1.2, 0.5);
      for (const side of [-1, 1]) for (const lean of [-1, 1]) stone(slab(0.09, 1, 0.09), look.timber, side * 0.24, 0.48, lean * 0.2, 0);
      stone(drum(0.46, 0.46, 0.14, 14).rotateZ(Math.PI / 2), look.wall, 0, 0.92, 0);
      stone(drum(0.04, 0.04, 0.72, 6).rotateZ(Math.PI / 2), look.iron, 0, 0.92, 0);
      barrel(-r + 0.75, face - 1.1, false);
      tube(0.3, 0.3, 0.03, look.water, -r + 0.75, 0.82, face - 1.1, 10);
      // Tongs and hammers on a rail along the rock.
      box(1.5, 0.08, 0.08, look.timber, split - 1.9, 2.1, F + 0.1);
      for (let n = 0; n < 4; n++) {
        box(0.05, 0.6, 0.05, look.iron, split - 2.45 + n * 0.36, 1.76, F + 0.14);
        if (n % 2) box(0.2, 0.13, 0.11, look.iron, split - 2.45 + n * 0.36, 1.5, F + 0.14);
      }
      // The smith's house.
      const [bay, wide, deepness] = [(split + r) / 2 + 0.2, r - split - 0.3, 2.2];
      add(batter(wide + 0.3, deepness + 0.5, 0.5, 0.04), look.trim, bay, 0, F + deepness / 2 - 0.2);
      add(batter(wide, deepness + 0.4, 3.5, 0.03), look.wall, bay, 0, F + deepness / 2 - 0.2);
      add(gable(wide - 0.16, 1.9, 0.4), look.wall, bay, 3.5, F + deepness - 0.42);
      pitched(bay, wide / 2 - 0.05, 3.5, 5.5, F - 0.4, F + deepness + 0.55);
      doorway(facing(bay - 0.25, 0.18, F + deepness + 0.02), 1.02, 2.15, look.doors[Math.floor(pick(3) * 3)]);
      box(1.7, 0.18, 0.7, look.trim, bay - 0.25, 0.09, F + deepness + 0.4);
      add(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 14).rotateX(Math.PI / 2), look.glow, bay - 0.25, 4.25, F + deepness);
      add(new THREE.TorusGeometry(0.32, 0.07, 5, 14), look.trim, bay - 0.25, 4.25, F + deepness + 0.03);
      // The sign: an anvil of iron on an arm out of the corner.
      const sign = facing(split + 0.35, 2.75, F + deepness + 0.1);
      sign(slab(0.07, 0.07, 1.25), look.iron, 0, 0.5, 0.6);
      sign(slab(0.03, 0.34, 0.03), look.iron, 0, 0.32, 1.05);
      sign(slab(0.74, 0.16, 0.1), look.iron, 0, 0.08, 1.05);
      sign(slab(0.3, 0.2, 0.1), look.iron, 0, -0.1, 1.05);
      sign(slab(0.52, 0.12, 0.1), look.iron, 0, -0.26, 1.05);
      lantern(facing(bay + 0.85, 2.35, F + deepness + 0.02));
      lit(bay, 2.2, F + deepness + 1.4, '#ffc27a', 8, 12);
      break;
    }
    case 'hewn-works': {
      // The gnomes' Kettleworks. A round tower stands half out of the rock under a dome of brass, a lantern of
      // glass on the dome and a wind gauge turning on that; a slim stair turret with a pointed roof beside it;
      // round windows in rings of brass, copper pipes round the wall, and at its left hand the arch where the
      // hot spring runs out of the rock and turns the works' wheel on its way to the pool.
      const [cx, cz, round, eave] = [1, F + 0.55, 3.45, 5.1];
      stands = round + 1.9;
      // No rock hangs over the tower and its turret: they stand free before the rock behind them.
      under = (x) => (x > cx - round - 0.6 ? Infinity : 2.2);
      tube(round + 0.3, round + 0.42, 0.7, look.trim, cx, 0.35, cz, 18);
      tube(round - 0.1, round + 0.06, eave, look.wall, cx, eave / 2, cz, 18);
      tube(round + 0.22, round - 0.06, 0.4, look.trim, cx, eave + 0.2, cz, 18);
      tube(round + 0.02, round + 0.02, 0.22, look.brass, cx, eave + 0.5, cz, 18);
      // The dome, ribbed, with the snow lying on its crown and sliding down between the ribs.
      add(new THREE.SphereGeometry(round, 22, 9, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.88, 1), look.brass, cx, eave + 0.58, cz);
      for (let n = 0; n < 10; n++) add(new THREE.TorusGeometry(round + 0.02, 0.075, 5, 9, Math.PI / 2).scale(1, 0.88, 1), look.copper, cx, eave + 0.58, cz, [0, (n / 10) * Math.PI * 2, 0]);
      add(new THREE.SphereGeometry(round + 0.07, 22, 5, 0, Math.PI * 2, 0, 0.72).scale(1, 0.88, 1), look.snow, cx, eave + 0.6, cz);
      for (let n = 0; n < 5; n++) add(new THREE.SphereGeometry(0.95, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1.5), look.snow, cx + Math.sin(n * 1.26 + 0.4) * round * 0.72, eave + 0.58 + round * 0.88 * 0.62, cz + Math.cos(n * 1.26 + 0.4) * round * 0.72, [0.5, n * 1.26 + 0.4, 0]);
      // The lantern on the dome: glass all round under a small dome of its own, and the wind gauge on a mast.
      const crown = eave + 0.58 + round * 0.88;
      tube(0.62, 0.7, 0.3, look.brass, cx, crown + 0.05, cz, 12);
      tube(0.52, 0.52, 0.8, look.glow, cx, crown + 0.6, cz, 12);
      for (let n = 0; n < 6; n++) box(0.07, 0.84, 0.07, look.brass, cx + Math.sin(n * 1.047) * 0.54, crown + 0.6, cz + Math.cos(n * 1.047) * 0.54);
      add(new THREE.SphereGeometry(0.68, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.8, 1), look.brass, cx, crown + 1, cz);
      add(new THREE.SphereGeometry(0.7, 12, 3, 0, Math.PI * 2, 0, 0.8).scale(1, 0.8, 1), look.snow, cx, crown + 1.02, cz);
      tube(0.05, 0.06, 1.9, look.brass, cx, crown + 2.4, cz, 6);
      const gauge = new THREE.Group();
      const cups = tools(gauge);
      for (let n = 0; n < 3; n++) {
        const a = (n / 3) * Math.PI * 2;
        cups.box(0.9, 0.04, 0.04, look.brass, Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45, [0, -a, 0]);
        cups.add(new THREE.SphereGeometry(0.17, 8, 5, 0, Math.PI), look.copper, Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9, [0, -a + Math.PI / 2, 0]);
      }
      cups.add(new THREE.SphereGeometry(0.1, 8, 6), look.brass, 0, 0.06, 0);
      fuse(gauge);
      gauge.position.set(cx, crown + 3.36, cz);
      group.add(gauge);
      ticks.push((time) => (gauge.rotation.y = time * 2.3 + Math.sin(time * 0.4) * 0.8));
      lit(cx, crown + 0.7, cz, '#ffd58a', 7, 14);
      // The door: round, in a case of stone that stands out of the tower, under a hood of brass.
      const door = facing(cx, 0, cz + round - 0.12);
      door(batter(3, 0.95, 3.15, 0.05), look.trim, 0, 0, 0.2);
      door(new THREE.CylinderGeometry(1.06, 1.06, 0.14, 24).rotateX(Math.PI / 2), look.doors[1], 0, 1.4, 0.68);
      door(new THREE.TorusGeometry(1.08, 0.12, 6, 24), look.brass, 0, 1.4, 0.72);
      for (const y of [-0.5, 0.5]) door(slab(1.5, 0.1, 0.05), look.brass, -0.2, 1.4 + y, 0.78);
      door(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 12).rotateX(Math.PI / 2), look.glow, 0, 1.75, 0.78);
      door(new THREE.TorusGeometry(0.27, 0.05, 5, 12), look.brass, 0, 1.75, 0.8);
      door(new THREE.SphereGeometry(0.09, 8, 6), look.brass, 0.62, 1.3, 0.82);
      door(new THREE.CylinderGeometry(1.7, 1.7, 1.05, 14, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), look.brass, 0, 2.5, 0.7);
      door(new THREE.CylinderGeometry(1.76, 1.76, 0.95, 14, 1, true, Math.PI * 0.72, Math.PI * 0.56).rotateX(Math.PI / 2), look.snow, 0, 2.52, 0.7);
      door(new THREE.CylinderGeometry(1.7, 1.7, 0.16, 16, 1, false, -Math.PI / 2, Math.PI), look.trim, 0, 0.08, 0.6);
      hang(cx - 1.6, cz + round + 1.1, cx + 1.6, cz + round + 1.1, 2.5, 0.6);
      lantern(facing(cx + 1.75, 2.1, cz + round + 0.5), 0.45);
      lit(cx, 2.3, cz + round + 1.7, '#ffc27a', 11, 14);
      // Round windows about the tower, and a dial that shows what the spring is doing.
      for (const [turn, y, size] of [[-0.95, 3.5, 0.46], [0.95, 3.5, 0.46], [-1.6, 2.2, 0.36], [1.75, 3.9, 0.36], [0, 4.25, 0.34]] as const) {
        const set = facing(cx + Math.sin(turn) * (round - 0.06), y, cz + Math.cos(turn) * (round - 0.06), turn);
        set(new THREE.CylinderGeometry(size, size, 0.1, 18).rotateX(Math.PI / 2), look.glow, 0, 0, 0.04);
        set(new THREE.TorusGeometry(size, 0.09, 6, 18), look.brass, 0, 0, 0.08);
        set(slab(0.05, size * 2, 0.06), look.brass, 0, 0, 0.1);
        set(slab(size * 2, 0.05, 0.06), look.brass, 0, 0, 0.1);
        set(new THREE.SphereGeometry(size * 0.9, 8, 3, 0, Math.PI * 2, 0, 0.9).scale(1, 0.5, 0.5), look.snow, 0, size * 0.62, 0.16);
      }
      const dial = facing(cx + Math.sin(-0.5) * round, 2.2, cz + Math.cos(-0.5) * round, -0.5);
      dial(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 18).rotateX(Math.PI / 2), look.dial, 0, 0, 0.04);
      dial(new THREE.TorusGeometry(0.41, 0.06, 5, 18), look.brass, 0, 0, 0.07);
      dial(slab(0.05, 0.34, 0.03), look.iron, 0.07, 0.1, 0.1, -0.6);
      // Pipes: the spring's heat is led round the tower and up into the dome.
      for (const [turn, low, top] of [[-0.72, 0.5, eave + 0.3], [-1.25, 0.5, 3.1], [1.4, 1.2, eave + 0.3]] as const) {
        tube(0.1, 0.1, top - low, look.copper, cx + Math.sin(turn) * (round + 0.16), (top + low) / 2, cz + Math.cos(turn) * (round + 0.16), 8);
        for (const y of [low + 0.5, top - 0.6]) add(new THREE.TorusGeometry(0.14, 0.04, 5, 10).rotateX(Math.PI / 2), look.brass, cx + Math.sin(turn) * (round + 0.16), y, cz + Math.cos(turn) * (round + 0.16));
      }
      add(new THREE.TorusGeometry(round + 0.16, 0.1, 6, 12, 0.55).rotateX(Math.PI / 2), look.copper, cx, 3.1, cz, [0, Math.PI / 2 + 0.72, 0]);
      add(new THREE.TorusGeometry(0.2, 0.04, 5, 10), look.brass, cx + Math.sin(-1.25) * (round + 0.3), 1.5, cz + Math.cos(-1.25) * (round + 0.3), [0, -1.25, 0]);
      // The stair turret at its right hand.
      const [tx, tz] = [cx + round + 0.55, F + 0.7];
      tube(1.12, 1.25, 7.9, look.wall, tx, 3.95, tz, 12);
      tube(1.36, 1.1, 0.4, look.trim, tx, 7.9, tz, 12);
      add(new THREE.ConeGeometry(1.55, 2.7, 12), look.brass, tx, 9.45, tz);
      add(new THREE.ConeGeometry(0.95, 1.7, 12), look.snow, tx, 10, tz);
      add(new THREE.TorusGeometry(1.5, 0.16, 5, 12).rotateX(Math.PI / 2), look.snow, tx, 8.16, tz);
      for (const [turn, y] of [[0.2, 2.2], [0.5, 4.1], [0.2, 6.1]]) {
        const slit = facing(tx + Math.sin(turn) * 1.16, y, tz + Math.cos(turn) * 1.16, turn);
        slit(slab(0.26, 0.8, 0.08), look.glow, 0, 0, 0.02);
        slit(slab(0.42, 0.12, 0.16), look.trim, 0, -0.46, 0.04);
        slit(slab(0.42, 0.14, 0.16), look.trim, 0, 0.47, 0.04);
      }
      chimney(tx - 0.3, tz - 0.9, 0.3, true, 8.2);
      // Where the spring runs out: an arch in the rock, a stone race, the wheel standing in it.
      const flume = -2.95;
      const mouth = facing(flume, 0, F);
      mouth(new THREE.ShapeGeometry(arched(1.3, 1.25), 8), look.dark, 0, 0, 0.04);
      mouth(archway(1.3, 1.25, 0.3, 0.5), look.trim, 0, 0, -0.05);
      for (const side of [-1, 1]) box(0.3, 0.55, 3.4, look.trim, flume + side * 0.82, 0.12, F + 1.75);
      box(1.34, 0.08, 3.5, look.water, flume, 0.2, F + 1.75);
      const wheel = new THREE.Group();
      const spin = tools(wheel);
      const reach = 1.5;
      for (const z of [-0.36, 0.36]) spin.add(new THREE.TorusGeometry(reach, 0.08, 5, 18), look.timber, 0, 0, z);
      for (let n = 0; n < 8; n++) {
        const a = (n / 8) * Math.PI * 2;
        for (const z of [-0.36, 0.36]) spin.box(0.11, reach * 2, 0.09, look.timber, 0, 0, z, [0, 0, a]);
        spin.box(0.46, 0.06, 0.82, look.timber, Math.cos(a) * reach, Math.sin(a) * reach, 0, [0, 0, a + Math.PI / 2]);
      }
      spin.tube(0.12, 0.12, 2.1, look.iron, 0, 0, 0, 8, [Math.PI / 2, 0, 0]);
      fuse(wheel);
      wheel.position.set(flume, reach + 0.18, F + 1.9);
      wheel.rotation.y = Math.PI / 2;
      group.add(wheel);
      ticks.push((time) => (wheel.rotation.x = time * 0.55));
      for (const side of [-1, 1]) {
        add(batter(0.34, 0.5, reach + 0.4, 0.02), look.trim, flume + side * 1.05, 0, F + 1.9);
        box(0.36, 0.1, 0.52, look.snow, flume + side * 1.05, reach + 0.45, F + 1.9);
      }
      // A pipe carries the spring's water from the arch into the tower.
      tube(0.12, 0.12, cx - round - flume + 0.5, look.copper, (flume + cx - round) / 2 + 0.2, 1.85, F + 0.3, 8, [0, 0, Math.PI / 2]);
      tube(0.12, 0.12, 0.65, look.copper, flume + 0.1, 1.6, F + 0.3, 8);
      break;
    }
    case 'hewn-home': {
      // A home. Its gabled front room stands out of the rock: a round-arched door under a small hood, a shuttered
      // window with a bench beneath, a round window in the gable, the winter's wood stacked dry along the wall.
      const [out, eave, ridge] = [2.5, 2.95, 5];
      const [face, half, flip] = [F + out, r - 0.35, pick(11) < 0.5 ? -1 : 1];
      stands = out + 0.8;
      under = (x) => eave + (ridge - eave) * Math.max(1 - Math.abs(x) / (half + 0.5), 0);
      add(batter(2 * half + 0.5, out + 0.6, 0.55, 0.05), look.trim, 0, 0, F + out / 2 - 0.1);
      add(batter(2 * half, out + 0.4, eave, 0.035), look.wall, 0, 0, F + out / 2 - 0.2);
      add(gable(2 * half - 0.25, ridge - eave - 0.05, 0.42), look.wall, 0, eave, face - 0.46);
      // The gable is framed in timber: a post under the ridge and two braces.
      box(0.16, ridge - eave - 0.3, 0.1, look.timber, 0, (ridge + eave) / 2 - 0.1, face);
      for (const side of [-1, 1]) box(0.14, 1.5, 0.1, look.timber, side * 0.75, eave + 0.55, face, [0, 0, side * 0.9]);
      box(2 * half - 0.3, 0.2, 0.12, look.timber, 0, eave + 0.02, face + 0.02);
      pitched(0, half, eave, ridge, F - 0.5, face + 0.6);
      const paint = look.doors[Math.floor(pick(3) * 3)];
      doorway(facing(flip * 1.05, 0.16, face - 0.02), 1, 2.1, paint);
      box(1.7, 0.16, 0.75, look.trim, flip * 1.05, 0.08, face + 0.4);
      // The hood over the door, on two brackets.
      const hood = facing(flip * 1.05, 2.72, face);
      hood(slab(1.7, 0.1, 0.9), look.slate, 0, 0.14, 0.42);
      hood(slab(1.76, 0.16, 0.95), look.snow, 0, 0.27, 0.42);
      for (const side of [-1, 1]) hood(slab(0.1, 0.1, 0.8), look.timber, side * 0.72, -0.12, 0.34);
      hang(flip * 1.05 - 0.8, face + 0.9, flip * 1.05 + 0.8, face + 0.9, 2.82, 0.4);
      shuttered(facing(-flip * 1.15, 1.1, face - 0.02), 0.9, 0.95);
      add(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 14).rotateX(Math.PI / 2), look.glow, 0, eave + 0.95, face + 0.04);
      add(new THREE.TorusGeometry(0.32, 0.07, 5, 14), look.trim, 0, eave + 0.95, face + 0.08);
      lantern(facing(flip * 1.05 - flip * 0.95, 2.25, face));
      // The bench under the window; the barrel under the eave; the wood along the side wall.
      box(1.4, 0.08, 0.38, look.timber, -flip * 1.15, 0.46, face + 0.4);
      for (const x of [-0.55, 0.55]) box(0.08, 0.46, 0.32, look.timber, -flip * 1.15 + x, 0.23, face + 0.4);
      barrel(flip * (half + 0.55), face - 0.5);
      for (let n = 0; n < 12; n++) tube(0.11, 0.11, 0.7, look.timber, -flip * (half + 0.42), 0.12 + Math.floor(n / 4) * 0.21, F + 0.5 + (n % 4) * 0.24 + (Math.floor(n / 4) % 2) * 0.12, 6, [0, 0, Math.PI / 2]);
      box(0.9, 0.08, 1.2, look.snow, -flip * (half + 0.42), 0.78, F + 0.95);
      // A shovel for the snow leans by the door.
      box(0.05, 1.5, 0.05, look.timber, flip * 2.05, 0.75, face + 0.16, [-0.12, 0, 0]);
      box(0.34, 0.4, 0.04, look.iron, flip * 2.05, 0.2, face + 0.26, [-0.12, 0, 0]);
      lit(flip * 0.6, 2.1, face + 1.5, '#ffc27a', 9, 13);
      chimney(-flip * half * 0.5, F - 1.6, 0.85, false, ridge - 1.2);
      break;
    }
    case 'hewn-barn': {
      // The barn for the sledges. A broad gabled front with one great round arch a loaded sledge goes through, one
      // of its two doors standing open on the dark; the loft's hatch in the gable under a hoist; a lean-to at its
      // side with a sledge under it.
      const [out, eave, ridge] = [3, 3.9, 6.5];
      const [face, half, gate, body2] = [F + out, r - 1.3, -0.3, -1.1];
      stands = out + 0.9;
      under = (x) => (x > body2 + half + 0.4 ? 3.6 : eave + (ridge - eave) * Math.max(1 - Math.abs(x - body2) / (half + 0.5), 0));
      add(batter(2 * half + 0.5, out + 0.6, 0.6, 0.05), look.trim, body2, 0, F + out / 2 - 0.1);
      add(batter(2 * half, out + 0.4, eave, 0.03), look.wall, body2, 0, F + out / 2 - 0.2);
      add(gable(2 * half - 0.25, ridge - eave - 0.05, 0.45), look.wall, body2, eave, face - 0.5);
      pitched(body2, half, eave, ridge, F - 0.5, face + 0.7);
      // The gate: a dark arch, one leaf shut in it, the other swung out.
      const arch = facing(body2 + gate, 0, face - 0.02);
      arch(new THREE.ShapeGeometry(arched(3.5, 3.45), 10), look.dark, 0, 0, 0.03);
      arch(archway(3.5, 3.45, 0.42, 0.62), look.trim, 0, 0, -0.08);
      arch(batter(0.5, 0.66, 0.66, -0.13), look.trim, 0, 3.47, 0.22);
      const leaf = (set: Setter): void => {
        set(slab(1.72, 2.75, 0.12), look.door, 0, 1.375, 0);
        for (const y of [0.5, 1.4, 2.3]) set(slab(1.74, 0.1, 0.15), look.iron, 0, y, 0);
        set(slab(0.1, 2.9, 0.1), look.timber, 0, 1.4, 0.05, 0.55);
      };
      leaf(facing(body2 + gate - 0.87, 0, face + 0.08));
      leaf(facing(body2 + gate + 1.75 + 0.62, 0, face + 0.72, -1.2));
      // The hatch and the hoist over it: a beam, a rope, a sack on its way up.
      const loft = facing(body2, eave + 0.35, face - 0.02);
      loft(slab(1.05, 1.15, 0.1), look.door, 0, 0.58, 0.04);
      loft(slab(1.35, 0.14, 0.24), look.trim, 0, -0.07, 0.08);
      loft(slab(1.35, 0.16, 0.2), look.timber, 0, 1.24, 0.06);
      loft(slab(0.18, 0.18, 1.7), look.timber, 0, 1.6, 0.75);
      loft(slab(0.035, 1.5, 0.035), look.sack, 0, 0.82, 1.5);
      loft(new THREE.SphereGeometry(0.34, 8, 6).scale(1, 0.8, 0.85), look.sack, 0, -0.1, 1.5);
      // The lean-to, and the sledge under it: two runners turned up at the front, a deck of slats, a rail.
      const [lx0, lx1] = [body2 + half + 0.15, r + 0.2];
      pent(lx0, lx1 + 0.3, 3.3, 2.55, F - 0.3, face + 0.2);
      for (const z of [face - 0.2, F + 0.9]) box(0.18, 2.6, 0.18, look.timber, lx1, 1.3, z);
      box(0.18, 0.18, out, look.timber, lx1, 2.55, F + out / 2 + 0.2, [Math.atan2(0.5, out), 0, 0]);
      const sled = facing((lx0 + lx1) / 2 + 0.1, 0, F + 1.55, 0.12);
      for (const side of [-1, 1]) {
        sled(slab(0.07, 0.09, 2.2), look.timber, side * 0.42, 0.06, 0);
        sled(new THREE.TorusGeometry(0.34, 0.04, 5, 8, Math.PI / 2).rotateY(Math.PI / 2), look.timber, side * 0.42, 0.4, 1.1);
        for (const z of [-0.8, 0, 0.8]) sled(slab(0.06, 0.3, 0.06), look.timber, side * 0.42, 0.24, z);
        sled(slab(0.05, 0.05, 1.9), look.timber, side * 0.46, 0.72, -0.1);
        for (const z of [-0.9, 0.7]) sled(slab(0.05, 0.34, 0.05), look.timber, side * 0.46, 0.56, z);
      }
      for (let n = 0; n < 7; n++) sled(slab(0.96, 0.04, 0.2), look.timber, 0, 0.4, -0.95 + n * 0.3);
      sled(slab(0.8, 0.34, 0.9), look.sack, 0, 0.6, -0.3);
      // Barrels by the gate, a lantern over them.
      barrel(body2 - half + 0.55, face + 0.5);
      barrel(body2 - half + 1.25, face + 0.42);
      lantern(facing(body2 + gate - 2.35, 2.6, face));
      lit(body2 + gate, 2.6, face + 1.6);
      chimney(body2 - half * 0.5, F - 1.8, 0.85, false, ridge - 1.4);
      break;
    }
  }
  fuse(body);

  // The rock. Only where the building comes out of it is its face cut sheer: a wall as wide as the building.
  const pile = rockery();
  const reaches = Math.max(...[-1, -0.5, 0, 0.5, 1].map((part) => under(part * r)).filter(Number.isFinite), 3);
  pile.add(new THREE.BoxGeometry(2 * r + 2.4, reaches + 3, 3).translate(0, (reaches + 3) / 2 - 1, F - 1.5).toNonIndexed());
  /** Planes that keep a rock within the house's ground: `out` is how far it may stand beyond it. */
  const within = (x: number, z: number, out = 1): [number, number, number, number][] => [[0, 0, -1, z + back + out], [-1, 0, 0, x - from + out], [1, 0, 0, to - x + out]];
  // Everything else is the rock as it was found: tall slabs standing in each other, in two ranks. The front rank
  // hangs a little over the hewn wall where it stands above the building, and comes down to the ground and well
  // forward of the wall at either hand of it; the rank behind is the higher and makes the skyline.
  const count = Math.max(Math.round(span / 2.5), 3);
  for (let i = 0; i < count; i++) {
    const x = from + ((i + 0.5) * span) / count + (pick(i) - 0.5) * 1.1;
    const over = Math.abs(x) < r + 1.25;
    const low = over ? Math.max(under(x - 1.6), under(x), under(x + 1.6)) + 0.8 : -1.2;
    const top = over ? Math.max(tall * (0.7 + pick(i + 20) * 0.3), low + 3) : tall * (0.5 + pick(i + 20) * 0.34);
    const z = over ? F - 1.6 : F + 0.3;
    if (Number.isFinite(low)) pile.slab(seed + i, 1.9 + pick(i + 60) * 0.9, 2.2 + pick(i + 80) * 0.6, top - low, [x, low, z], {
      turn: (pick(i + 100) - 0.5) * 1.1,
      tilt: [(pick(i + 110) - 0.5) * 0.24, (pick(i + 115) - 0.5) * 0.2],
      floor: over,
      keep: [[0, 0, 1, F - z + (over ? 0.25 + pick(i + 120) * 0.6 : 2 + pick(i + 120) * 1.3)], ...within(x, z), ...(over ? [] : [[x < 0 ? 1 : -1, 0, 0, Math.abs(x) - r - 0.95] as [number, number, number, number]])],
    });
    if (Number.isFinite(low)) pile.drift(seed + 500 + i, [2.2 + pick(i + 60), 0.5 + pick(i + 240) * 0.4, 1.5], [x, top + 0.05, z - 0.4], pick(i + 250) * 6);
    // What has come down from a slab beside the building lies at its foot, and the snow is banked against it.
    if (!over) {
      pile.put(seed + 210 + i, [0.8 + pick(i + 130) * 0.7, 0.7 + pick(i + 140) * 0.5, 0.9 + pick(i + 130) * 0.6], [x + (pick(i + 150) - 0.5) * 1.6, 0.08, F + 3.6 + pick(i + 160) * 1.2], [0, pick(i) * 6, 0], { detail: 1 });
      pile.drift(seed + 520 + i, [2.4 + pick(i + 260), 0.7 + pick(i + 270) * 0.5, 1.5], [x + (pick(i + 280) - 0.5), 0.05, F + 3.1 + pick(i + 120) * 1.2], pick(i + 290) * 6);
    }
    const [behind, crest] = [middle - deep * 0.28 + (pick(i + 170) - 0.5) * 1.5, tall * (0.84 + pick(i + 180) * 0.36)];
    const at = from + ((i + 0.5) * span) / count + (pick(i + 190) - 0.5) * 2;
    pile.slab(seed + 300 + i, 2.4 + pick(i + 200) * 1.2, deep * 0.72, crest + 1.2, [at, -1.2, behind], {
      turn: (pick(i + 210) - 0.5) * 1.3,
      tilt: [(pick(i + 220) - 0.5) * 0.3, (pick(i + 225) - 0.5) * 0.3],
      keep: [[0, 0, 1, F - 1 - behind], ...within(at, behind)],
    });
    pile.drift(seed + 540 + i, [2.6 + pick(i + 200), 0.6 + pick(i + 300) * 0.5, 2.2], [at, crest + 0.05, behind - 0.3], pick(i + 310) * 6);
  }
  // Lower rock round its back and sides, so that from no side it ends in a wall.
  for (const [n, [x, z]] of ([[from + 0.5, middle + 1.5], [to - 0.5, middle + 1.5], [from + 1.5, -back + 1], [to - 1.5, -back + 1], [mid - span * 0.2, -back + 0.6], [mid + span * 0.22, -back + 0.8]] as [number, number][]).entries()) {
    const crest = tall * (0.3 + pick(n + 31) * 0.3);
    pile.slab(seed + 400 + n, 2.2 + pick(n + 41) * 1.1, 2.2 + pick(n + 51) * 1.1, crest + 1.2, [x, -1.2, z], { turn: pick(n + 61) * 6, tilt: [(pick(n + 71) - 0.5) * 0.4, (pick(n + 81) - 0.5) * 0.4], keep: [[0, 0, 1, F - 0.6 - z], ...within(x, z, 1.6)] });
    pile.drift(seed + 560 + n, [2 + pick(n + 41), 0.5 + pick(n + 91) * 0.4, 1.8], [x, crest + 0.05, z], pick(n + 95) * 6);
  }
  group.add(pile.build());
  if (ice.length) group.add(new THREE.Mesh(mergeGeometries(ice), iceLook()));
  ice.forEach((one) => one.dispose());

  // Where it fades for the camera: rings along the middle of the rock, well inside it.
  const round = Math.min(deep, span / 2) * 0.85;
  const veil: { x: number; z: number; r: number }[] = [];
  for (let n = 0, most = Math.max(Math.ceil((span - 2 * round) / (round * 1.2)), 0); n <= most; n++) veil.push({ x: most ? from + round + ((span - 2 * round) * n) / most : mid, z: middle, r: round });
  // And over the building before it, so that it fades too when the camera gets behind it.
  const before = (stands - 0.6) / 2;
  for (let x = -r + before; x <= r - before + 0.01; x += Math.max(before * 1.3, 0.5)) veil.push({ x, z: F + before, r: before + 0.2 });
  // Where it stands in a walker's way is the plan's to say (`rockRings` in src/frostplan.ts).
  return { group, blocks: Math.min(F - 0.3, 2.5), veil, tick: ticks.length ? (time) => ticks.forEach((tick) => tick(time)) : undefined };
}
