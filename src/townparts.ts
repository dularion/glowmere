import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { roseTexture } from './textures.ts';
import { PAVILION_STEP, TERRACE, WATER_LEVEL, deckHeight, type Deck } from './townplan.ts';

/**
 * What Amberford is built from: arched bridges, timber houses on stone feet, the Town Hall with its two lantern
 * towers, round pavilions and the fountain. Each is made of plain shapes that are joined by material, so a whole
 * house costs a handful of draw calls. Everything faces +z until it is turned.
 */

export interface TownLooks {
  stone: THREE.MeshStandardMaterial;
  /** Pale dressed stone for the Town Hall and the pavilions. */
  ashlar: THREE.MeshStandardMaterial;
  paving: THREE.MeshStandardMaterial;
  /** Cobbles, for what is walked on like a way: the decks of the stone bridges. */
  cobbles: THREE.MeshStandardMaterial;
  plaster: THREE.MeshStandardMaterial;
  timber: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  door: THREE.MeshStandardMaterial;
  roof: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  /** Lit windows and lamp glass: amber, the town's own light. */
  glow: THREE.MeshStandardMaterial;
}

export function seeded(seed: number): () => number {
  let state = seed;
  return () => ((state = (state * 16807) % 2147483647) % 100000) / 100000;
}

const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const tube = (top: number, bottom: number, h: number, x = 0, y = 0, z = 0, sides = 8): THREE.BufferGeometry => new THREE.CylinderGeometry(top, bottom, h, sides).translate(x, y, z);

/** Collects shapes by what they are made of, and at the end makes one mesh of each. */
export class Parts {
  private lists = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(material: THREE.Material, geometry: THREE.BufferGeometry): this {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    flat.clearGroups();
    for (const name of Object.keys(flat.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv') flat.deleteAttribute(name);
    if (!flat.attributes.normal) flat.computeVertexNormals();
    if (!flat.attributes.uv) flat.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(flat.attributes.position.count * 2), 2));
    this.lists.set(material, [...(this.lists.get(material) ?? []), flat]);
    return this;
  }

  /** An extruded shape: its two flat ends in one material, the walls that run round it in another. */
  extruded(ends: THREE.Material, walls: THREE.Material, geometry: THREE.BufferGeometry): this {
    const slice = (start: number, count: number): THREE.BufferGeometry => {
      const part = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'uv']) {
        const all = geometry.getAttribute(name);
        part.setAttribute(name, new THREE.BufferAttribute((all.array as Float32Array).slice(start * all.itemSize, (start + count) * all.itemSize), all.itemSize));
      }
      return part;
    };
    for (const group of geometry.groups) this.add(group.materialIndex === 0 ? ends : walls, slice(group.start, group.count));
    return this;
  }

  /** The other parts of something, moved to their place in it. */
  take(other: Parts, x: number, y: number, z: number, turn = 0): this {
    for (const [material, list] of other.lists) for (const one of list) this.add(material, one.clone().rotateY(turn).translate(x, y, z));
    return this;
  }

  build(): THREE.Group {
    const group = new THREE.Group();
    for (const [material, list] of this.lists) group.add(new THREE.Mesh(mergeGeometries(list), material));
    return group;
  }
}

/** A strand of metal or stone that runs through the given points in one curve. */
export const strand = (points: [number, number, number][], r: number, steps = 8): THREE.BufferGeometry =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point))), steps, r, 5, false);

/** A shape drawn from the side (along, up) and pushed out to a width: `turned` lays its length along x, centred. */
function pushed(points: [number, number][], width: number, alongX = false): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  const made = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  // The stone and wood pictures repeat every few metres rather than once a metre.
  const uv = made.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.3, uv.getY(i) * 0.3);
  return alongX ? made.rotateY(Math.PI / 2).translate(-width / 2, 0, 0) : made.translate(0, 0, -width / 2);
}

let rosePaint: THREE.MeshStandardMaterial | undefined;
/** The painted climbing rose, cut out along its leaves. One look for every rose in town, so they join into one mesh a building. */
const roseLook = (): THREE.MeshStandardMaterial => (rosePaint ??= new THREE.MeshStandardMaterial({ map: roseTexture(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 }));

/**
 * A rose climbing a wall or a column: a strip of the painted rose laid along a path that wanders upwards. Round a
 * column or a tower the strip is bent to it; on a wall, which faces +z, it lies flat and keeps to the wall's side of
 * the corner it climbs.
 */
export function vine(parts: Parts, rand: () => number, at: (up: number) => [number, number, number], tall: number): void {
  const STEP = 0.2, PICTURE = 1.2, OFF = 0.035;
  const spots: THREE.Vector3[] = [];
  for (let up = 0.2; up < tall; up += STEP) spots.push(new THREE.Vector3(...at(up)));
  if (spots.length < 2) return;
  // A path that keeps one distance from its own middle winds round something; any other climbs a wall.
  const [mx, mz] = [spots.reduce((sum, spot) => sum + spot.x, 0) / spots.length, spots.reduce((sum, spot) => sum + spot.z, 0) / spots.length];
  const radii = spots.map((spot) => Math.hypot(spot.x - mx, spot.z - mz));
  const r = radii.reduce((sum, one) => sum + one, 0) / radii.length;
  const round = r > 0.1 && Math.max(...radii) - Math.min(...radii) < r * 0.45;
  const half = round ? Math.min(0.3, r) : 0.3;
  const angle = (spot: THREE.Vector3): number => Math.atan2(spot.x - mx, spot.z - mz);
  /** A point of the strip at a spot of the path: `across` is -1 at one edge, 0 in the middle, 1 at the other. */
  const rim = (i: number, across: number): [number, number, number] => {
    const [here, back, on] = [spots[i], spots[Math.max(i - 1, 0)], spots[Math.min(i + 1, spots.length - 1)]];
    if (round) {
      // The way the path runs on the unrolled wall: round the column, and up it.
      const turned = Math.atan2(Math.sin(angle(on) - angle(back)), Math.cos(angle(on) - angle(back))) * r;
      const run = Math.hypot(turned, on.y - back.y) || 1;
      const a = angle(here) + (across * half * (on.y - back.y)) / run / r;
      return [mx + Math.sin(a) * (r + OFF), here.y - (across * half * turned) / run, mz + Math.cos(a) * (r + OFF)];
    }
    const run = Math.hypot(on.x - back.x, on.y - back.y) || 1;
    const inward = -Math.sign(here.x) * half * 0.85 * Math.abs(on.y - back.y) / run;
    return [here.x + inward + (across * half * (on.y - back.y)) / run, here.y - (across * half * (on.x - back.x)) / run, here.z + OFF];
  };
  const [position, uv]: [number[], number[]] = [[], []];
  const [shift, flip] = [rand(), rand() < 0.5];
  const point = (i: number, across: number): void => {
    position.push(...rim(i, across));
    uv.push(flip ? (1 - across) / 2 : (1 + across) / 2, (i * STEP) / PICTURE + shift);
  };
  for (let i = 0; i < spots.length - 1; i++) {
    // Where the path leaps, from a house's foot to the storey that juts out over it, the strip breaks off.
    if (spots[i].distanceTo(spots[i + 1]) > STEP * 2.5) continue;
    for (const across of round ? [-1, 0] : [-1]) {
      const next = round ? across + 1 : 1;
      for (const [at, side] of [[i, across], [i, next], [i + 1, across], [i + 1, across], [i, next], [i + 1, next]]) point(at, side);
    }
  }
  if (!position.length) return;
  const strip = new THREE.BufferGeometry();
  strip.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  strip.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  parts.add(roseLook(), strip);
}

/** A lamp of amber glass with a copper cap: the kind that stands on every bridge post in town. */
function lamp(parts: Parts, looks: TownLooks, x: number, y: number, z: number, size = 1): void {
  parts.add(looks.copper, tube(0.05 * size, 0.07 * size, 0.3 * size, x, y + 0.15 * size, z, 5));
  parts.add(looks.glow, new THREE.OctahedronGeometry(0.21 * size, 0).scale(1, 1.25, 1).translate(x, y + 0.5 * size, z));
  parts.add(looks.copper, new THREE.ConeGeometry(0.2 * size, 0.2 * size, 6).translate(x, y + 0.82 * size, z));
}

/**
 * A bridge, seen from one end: along +x from nought to its length, the water under it. A stone bridge is one
 * arched body with openings for the water, low walls and lamp posts; a wooden one is a planked walk on piles with
 * a rail; a landing stage is a flat walk out over the river. An `elven` town builds its bridges like its houses:
 * pale stone with pointed openings framed in bright metal, a kerb with slender balusters under a metal rail, and
 * posts that carry crystals. It builds its plank bridges that way too; only its landing stages stay wood.
 */
export function bridge(deck: Deck, looks: TownLooks, elven = false): THREE.Group {
  const length = Math.hypot(deck.bx - deck.ax, deck.bz - deck.az);
  const high = (s: number): number => deckHeight(deck, s / length);
  const parts = new Parts();
  const steps = Math.max(Math.round(length / 1.1), 10);
  const top: [number, number][] = Array.from({ length: steps + 1 }, (_, i) => [(length * i) / steps, high((length * i) / steps)]);
  const group = new THREE.Group();
  const DEEP = 2.7;

  // An elven town builds all its bridges of pale stone, also where a town of men lays planks on piles.
  if (deck.kind === 'stone' || (elven && deck.kind === 'wood')) {
    const walls = elven ? looks.ashlar : looks.stone;
    const body: [number, number][] = [[0, -DEEP], ...top, [length, -DEEP]];
    // A long low walk of planks becomes a row of small arches.
    const arches = deck.arches ?? (deck.kind === 'wood' ? Math.max(Math.round(length / 7), 1) : 1);
    const abutment = Math.min(3.4, length * 0.2);
    const pier = 1.1;
    const wide = (length - 2 * abutment - (arches - 1) * pier) / arches;
    const spring = WATER_LEVEL + 0.1;
    // The opening under the walk, from one foot (-1) to the other (1): half a round in a town of men, two arcs
    // that meet in a point in an elven one.
    const span = (u: number): number => (elven ? Math.sqrt(Math.max(1 - ((Math.abs(u) + 0.55) / 1.55) ** 2, 0)) / 0.935 : Math.sqrt(Math.max(1 - u * u, 0)));
    const openings: { mid: number; tall: number }[] = [];
    for (let k = 0; k < arches; k++) {
      const right = length - abutment - k * (wide + pier);
      const mid = right - wide / 2;
      // As tall as leaves a good span of stone under the walk at every point of the arch.
      let tall = 9;
      for (let turn = 0.2; turn < Math.PI - 0.1; turn += 0.2) tall = Math.min(tall, (high(mid + (wide / 2) * Math.cos(turn)) - 0.55 - spring) / span(Math.cos(turn)));
      tall = Math.max(tall, 0.3);
      body.push([right, -DEEP], [right, spring]);
      for (let turn = 0.15; turn < Math.PI; turn += 0.15) body.push([mid + (wide / 2) * Math.cos(turn), spring + tall * span(Math.cos(turn))]);
      body.push([right - wide, spring], [right - wide, -DEEP]);
      openings.push({ mid, tall });
    }
    parts.add(walls, pushed(body, deck.half * 2));
    // The walk itself is cobbled, between the two sides.
    parts.add(looks.cobbles, pushed([...top.map(([s, y]): [number, number] => [s, y + 0.03]), ...top.map(([s, y]): [number, number] => [s, y - 0.04]).reverse()], (deck.half - 0.33) * 2));
    for (const side of [-1, 1]) {
      const z = side * (deck.half - 0.18);
      const ends = deck.half > 2 ? [0.35, length - 0.35] : [0.3, length - 0.3];
      if (elven) {
        // A low kerb, slender balusters and a rail of bright metal that follows the walk; a line of the same
        // metal runs along the outer face under the kerb.
        parts.add(walls, pushed([...top.map(([s, y]): [number, number] => [s, y + 0.02]), ...top.map(([s, y]): [number, number] => [s, y + 0.26]).reverse()], 0.32).translate(0, 0, z));
        for (let s = 0.6; s < length - 0.4; s += 0.75) parts.add(walls, tube(0.04, 0.06, 0.62, s, high(s) + 0.57, z, 5));
        parts.add(looks.copper, strand(top.map(([s, y]): [number, number, number] => [s, y + 0.9, z]), 0.055, steps * 2));
        parts.add(looks.copper, strand(top.map(([s, y]): [number, number, number] => [s, y + 0.02, side * (deck.half + 0.02)]), 0.05, steps * 2));
        // At each end a tapered post that carries a crystal between two curls of metal, under a spike. A narrow
        // bridge that is long has one in the middle too; a wide one has its crown there.
        for (const s of deck.half <= 2 && length > 14 ? [...ends, length / 2] : ends) {
          const foot = high(s);
          parts.add(walls, tube(0.1, 0.2, 1.7, s, foot + 0.85, z, 6));
          for (const [up, r] of [[0.34, 0.2], [1.52, 0.13]]) parts.add(looks.copper, tube(r, r, 0.08, s, foot + up, z, 6));
          for (const turn of [-1, 1]) parts.add(looks.copper, strand([[s, foot + 1.62, z], [s + turn * 0.27, foot + 2.02, z], [s, foot + 2.44, z]], 0.03));
          parts.add(looks.glow, new THREE.OctahedronGeometry(0.19, 0).scale(1, 1.6, 1).translate(s, foot + 2.04, z));
          parts.add(looks.copper, new THREE.ConeGeometry(0.07, 0.52, 5).translate(s, foot + 2.68, z));
        }
        // Each opening is framed in metal on its face, with a crystal over its point.
        for (const { mid, tall } of openings) {
          const face = side * (deck.half + 0.03);
          const rib: [number, number, number][] = [];
          for (let turn = 0.08; turn < Math.PI; turn += 0.16) rib.push([mid + (wide / 2) * Math.cos(turn), spring + tall * span(Math.cos(turn)), face]);
          parts.add(looks.copper, strand(rib, 0.06, rib.length * 2));
          parts.add(looks.glow, new THREE.OctahedronGeometry(0.16, 0).scale(1, 1.7, 0.6).translate(mid, spring + tall + 0.36, face));
        }
      } else {
        // Low walls to both sides, and a post with a lamp at each end of each.
        const wall: [number, number][] = [...top.map(([s, y]): [number, number] => [s, y + 0.02]), ...top.map(([s, y]): [number, number] => [s, y + 0.78]).reverse()];
        parts.add(looks.stone, pushed(wall, 0.36).translate(0, 0, z));
        for (const s of deck.half > 2 ? [ends[0], length / 2, ends[1]] : ends) {
          parts.add(looks.stone, box(0.62, 1.3, 0.62, s, high(s) + 0.65, z));
          parts.add(looks.ashlar, box(0.8, 0.14, 0.8, s, high(s) + 1.37, z));
          lamp(parts, looks, s, high(s) + 1.44, z);
        }
      }
    }
    if (deck.half > 2) {
      for (const s of [1.2, length - 1.2]) {
        const light = new THREE.PointLight('#ffc070', 14, 17, 2);
        light.position.set(s, high(s) + 2.4, 0);
        group.add(light);
      }
    }
  } else if (deck.kind === 'wood') {
    const walk: [number, number][] = [...top, ...top.map(([s, y]): [number, number] => [s, y - 0.2]).reverse()];
    parts.add(looks.wood, pushed(walk, deck.half * 2));
    for (const side of [-1, 1]) {
      const z = side * (deck.half - 0.08);
      for (const [low, tall] of [[0.5, 0.56], [0.96, 1.04]]) {
        const rail: [number, number][] = [...top.map(([s, y]): [number, number] => [s, y + low]), ...top.map(([s, y]): [number, number] => [s, y + tall]).reverse()];
        parts.add(looks.timber, pushed(rail, 0.07).translate(0, 0, z));
      }
      for (let s = 0.3; s < length; s += 2.4) parts.add(looks.timber, tube(0.055, 0.065, 1.05, s, high(s) + 0.52, z, 5));
      for (let s = 2.5; s < length - 1; s += 5) parts.add(looks.timber, tube(0.14, 0.16, high(s) + DEEP, s, (high(s) - DEEP) / 2 - 0.1, side * (deck.half - 0.2), 6));
    }
    // A tall post with a lamp at each end.
    for (const [s, side] of [[0.5, -1], [length - 0.5, 1]]) {
      parts.add(looks.timber, tube(0.07, 0.09, 2.5, s, high(s) + 1.25, side * (deck.half + 0.05), 5));
      lamp(parts, looks, s, high(s) + 2.5, side * (deck.half + 0.05));
    }
  } else {
    // Planks up from the bank, then level out over the water on piles.
    const ramp = length * 0.18;
    parts.add(looks.wood, pushed([[0, -0.1], [ramp, deck.rise - 0.14], [length, deck.rise - 0.14], [length, deck.rise], [ramp, deck.rise], [0, 0.02]], deck.half * 2));
    for (const side of [-1, 1]) for (const s of [ramp + 0.6, (ramp + length) / 2, length - 0.4]) parts.add(looks.timber, tube(0.11, 0.13, deck.rise + DEEP + 0.5, s, (deck.rise + 0.5 - DEEP) / 2, side * (deck.half - 0.12), 6));
    lamp(parts, looks, length - 0.4, deck.rise + 0.5, deck.half - 0.12);
  }

  const built = parts.build();
  group.add(built);
  group.position.set(deck.ax, 0, deck.az);
  group.rotation.y = Math.atan2(-(deck.bz - deck.az), deck.bx - deck.ax);
  return group;
}

/** How wide and how deep a house of a given size stands, and where its eave is. */
export const houseSize = (r: number, h: number): { wide: number; deep: number; eave: number } => ({ wide: r * 1.9, deep: r * 1.4, eave: 1.15 + h - 0.3 });

/**
 * A town house: a foot of stone, an upper floor of plaster in a timber frame that juts out over it, a steep roof
 * with deep eaves, lit windows, a lamp by the door and a vine up one corner.
 */
export function townHouse(plan: { r: number; h: number; roof: string }, looks: TownLooks, seed: number): THREE.Group {
  const rand = seeded(seed);
  const parts = new Parts();
  const { wide, deep, eave } = houseSize(plan.r, plan.h);
  const foot = 1.15;
  const upper = eave - foot;
  const [uw, ud] = [wide + 0.5, deep + 0.5];
  const rise = deep * 0.62;
  const roof = looks.roof.clone();
  roof.color.set(plan.roof);

  parts.add(looks.stone, box(wide, foot, deep, 0, foot / 2, 0));
  parts.add(looks.plaster, box(uw, upper, ud, 0, foot + upper / 2, 0));
  // The frame: a sill and a head beam all round, a post at each corner, studs and braces on the long sides.
  for (const y of [foot + 0.12, eave - 0.12]) parts.add(looks.timber, box(uw + 0.14, 0.24, ud + 0.14, 0, y, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.add(looks.timber, box(0.26, upper, 0.26, (sx * uw) / 2, foot + upper / 2, (sz * ud) / 2));
  for (const sz of [-1, 1]) {
    for (const x of [-uw * 0.17, uw * 0.17]) parts.add(looks.timber, box(0.16, upper, 0.1, x, foot + upper / 2, sz * (ud / 2 + 0.02)));
    for (const sx of [-1, 1]) parts.add(looks.timber, box(0.15, upper * 0.95, 0.09).rotateZ(sx * 0.5).translate(sx * (uw / 2 - 0.75), foot + upper * 0.5, sz * (ud / 2 + 0.03)));
  }

  // Windows: glass with a cross of glazing bars in a timber frame.
  const pane = (x: number, y: number, z: number, w: number, h: number, sideways: boolean): void => {
    const turned = (shape: THREE.BufferGeometry): THREE.BufferGeometry => (sideways ? shape.rotateY(Math.PI / 2) : shape).translate(x, y, z);
    parts.add(looks.timber, turned(box(w + 0.2, h + 0.2, 0.05)));
    parts.add(looks.glow, turned(box(w, h, 0.09)));
    parts.add(looks.timber, turned(box(0.06, h, 0.13)));
    parts.add(looks.timber, turned(box(w, 0.06, 0.13)));
  };
  const sill = foot + upper * 0.56;
  for (const x of [-uw * 0.34, uw * 0.34]) pane(x, sill, ud / 2 + 0.03, 0.95, 1.15, false);
  if (rand() < 0.6) pane(0, sill, ud / 2 + 0.03, 0.8, 1.0, false);
  for (const x of rand() < 0.5 ? [-uw * 0.3, uw * 0.3] : [0]) pane(x, sill, -ud / 2 - 0.03, 0.9, 1.1, false);
  for (const sx of [-1, 1]) pane(sx * (uw / 2 + 0.03), sill, (rand() - 0.5) * ud * 0.3, 0.9, 1.1, true);

  // The door in its case, set forward to the line of the upper floor, under a small hood.
  parts.add(looks.timber, box(1.75, 2.35, 0.34, 0, 1.175, deep / 2 + 0.13));
  parts.add(looks.door, box(1.25, 2.1, 0.1, 0, 1.05, deep / 2 + 0.32));
  parts.add(looks.copper, new THREE.SphereGeometry(0.05, 6, 4).translate(0.42, 1.05, deep / 2 + 0.4));
  parts.add(roof, box(2.3, 0.12, 0.95).rotateX(0.32).translate(0, 2.62, deep / 2 + 0.62));
  parts.add(looks.stone, box(1.9, 0.16, 0.7, 0, 0.08, deep / 2 + 0.6));
  // The lamp by the door.
  const lampSide = rand() < 0.5 ? -1 : 1;
  parts.add(looks.timber, box(0.08, 0.08, 0.5, lampSide * 1.25, 2.55, deep / 2 + 0.5));
  parts.add(looks.glow, box(0.24, 0.32, 0.24, lampSide * 1.25, 2.3, deep / 2 + 0.7));
  parts.add(looks.copper, new THREE.ConeGeometry(0.22, 0.16, 4).rotateY(Math.PI / 4).translate(lampSide * 1.25, 2.54, deep / 2 + 0.7));

  // The roof: two steep slopes with deep eaves, a gable of plaster with a small lit window at each end, a chimney.
  const reach = ud / 2 + 0.95;
  const slopes: [number, number][] = [[-reach, -0.28], [0, rise], [reach, -0.28], [reach - 0.42, -0.28], [0, rise - 0.36], [-reach + 0.42, -0.28]];
  parts.extruded(looks.timber, roof, pushed(slopes, uw + 1.5, true).translate(0, eave, 0));
  for (const sx of [-1, 1]) {
    parts.add(looks.plaster, pushed([[-ud / 2, 0], [0, rise - 0.42], [ud / 2, 0]], 0.14, true).translate(sx * (uw / 2 - 0.07), eave, 0));
    parts.add(looks.timber, box(0.1, rise - 0.5, 0.18, sx * (uw / 2 + 0.01), eave + (rise - 0.5) / 2, 0));
    pane(sx * (uw / 2 + 0.03), eave + rise * 0.34, ud * 0.14 * sx, 0.5, 0.55, true);
  }
  const stack = rand() < 0.5 ? -1 : 1;
  parts.add(looks.stone, box(0.78, rise, 0.78, stack * uw * 0.27, eave + rise * 0.62, -ud * 0.12));
  parts.add(looks.ashlar, box(0.95, 0.14, 0.95, stack * uw * 0.27, eave + rise * 1.12 + 0.07, -ud * 0.12));

  // A vine up one front corner, spreading along under the eave.
  const corner = -lampSide;
  vine(parts, rand, (up) => [corner * (uw / 2 - Math.max(up - upper * 0.7, 0) * 0.9), 0.1 + Math.min(up, foot + upper - 0.4), (up < foot ? deep : ud) / 2 + 0.1], foot + upper + 2.2);

  const group = parts.build();
  const light = new THREE.PointLight('#ffc978', 14, 16, 2);
  light.position.set(0, 2.5, deep / 2 + 1.9);
  group.add(light);
  return group;
}

/**
 * The Town Hall: a hall of pale stone on a terrace, with steps and a porch of columns in front, a broad red roof
 * with a lantern turret on its ridge, and a round tower with a room of amber glass under a copper dome to each side.
 */
export function townHall(roofColour: string, looks: TownLooks): THREE.Group {
  const rand = seeded(8131);
  const parts = new Parts();
  const roof = looks.roof.clone();
  roof.color.set(roofColour);
  const floor = TERRACE.high;
  const halfDeep = TERRACE.deep / 2;

  // The terrace and the steps up to it, with a cheek and a lamp to each side.
  parts.add(looks.stone, box(TERRACE.wide, floor, TERRACE.deep, 0, floor / 2, 0));
  parts.add(looks.paving, box(TERRACE.wide + 0.3, 0.1, TERRACE.deep + 0.3, 0, floor + 0.01, 0));
  const tread = TERRACE.steps.deep / 4;
  for (let i = 0; i < 3; i++) parts.add(looks.paving, box(TERRACE.steps.wide, floor - 0.25 * (i + 1), tread, 0, (floor - 0.25 * (i + 1)) / 2, halfDeep + tread * (i + 0.5)));
  for (const sx of [-1, 1]) {
    parts.add(looks.stone, box(0.8, floor + 0.1, TERRACE.steps.deep - 0.4, sx * (TERRACE.steps.wide / 2 + 0.4), (floor + 0.1) / 2, halfDeep + (TERRACE.steps.deep - 0.4) / 2));
    lamp(parts, looks, sx * (TERRACE.steps.wide / 2 + 0.4), floor + 0.1, halfDeep + TERRACE.steps.deep - 0.8, 1.5);
  }

  // The hall itself.
  const [bw, bh, bd, bz] = [15, 5.4, 8.4, -1.8];
  const front = bz + bd / 2;
  parts.add(looks.ashlar, box(bw, bh, bd, 0, floor + bh / 2, bz));
  parts.add(looks.stone, box(bw + 0.4, 0.55, bd + 0.4, 0, floor + 0.275, bz));
  parts.add(looks.stone, box(bw + 0.6, 0.36, bd + 0.6, 0, floor + bh + 0.18, bz));
  const tall = (x: number, z: number, sideways: boolean): void => {
    const turned = (shape: THREE.BufferGeometry): THREE.BufferGeometry => (sideways ? shape.rotateY(Math.PI / 2) : shape).translate(x, floor + 2.9, z);
    parts.add(looks.timber, turned(box(1.3, 3.1, 0.06)));
    parts.add(looks.glow, turned(box(1.05, 2.85, 0.1)));
    parts.add(looks.timber, turned(box(0.07, 2.85, 0.15)));
    for (const y of [-0.5, 0.6]) parts.add(looks.timber, turned(box(1.05, 0.07, 0.15).translate(0, y, 0)));
  };
  for (const x of [-5.7, -3.1, 3.1, 5.7]) tall(x, front + 0.03, false);
  for (const x of [-5, 0, 5]) tall(x, bz - bd / 2 - 0.03, false);
  for (const sx of [-1, 1]) for (const z of [-3.8, -0.4]) tall(sx * (bw / 2 + 0.03), z, true);
  for (const x of [-7.2, -4.4, -1.8, 1.8, 4.4, 7.2]) parts.add(looks.stone, box(0.5, bh, 0.16, x, floor + bh / 2, front + 0.08));
  // The great door with a fanlight over it.
  parts.add(looks.timber, box(2.9, 4.3, 0.2, 0, floor + 2.15, front + 0.1));
  parts.add(looks.door, box(2.3, 3.3, 0.14, 0, floor + 1.65, front + 0.2));
  parts.add(looks.timber, box(0.08, 3.3, 0.18, 0, floor + 1.65, front + 0.2));
  parts.add(looks.glow, box(2.3, 0.75, 0.12, 0, floor + 3.72, front + 0.2));

  // The porch: four columns carrying a beam, the roof coming forward over them.
  const row = halfDeep - 1.1;
  for (const x of [-5.8, -2.2, 2.2, 5.8]) {
    parts.add(looks.ashlar, tube(0.36, 0.42, 4.5, x, floor + 2.5, row, 10));
    parts.add(looks.stone, box(1.0, 0.26, 1.0, x, floor + 0.13, row));
    parts.add(looks.stone, box(0.95, 0.24, 0.95, x, floor + 4.87, row));
    vine(parts, rand, (up) => [x + Math.sin(up * 2.4) * 0.42, floor + up, row + Math.cos(up * 2.4) * 0.42], Math.abs(x) > 3 ? 3.4 : 0);
  }
  parts.add(looks.ashlar, box(bw + 1.6, 0.62, 1.1, 0, floor + 5.3, row));
  for (const sx of [-1, 1]) parts.add(looks.ashlar, box(1.0, 0.62, row - front, sx * (bw / 2 + 0.3), floor + 5.3, (row + front) / 2));
  parts.add(looks.timber, box(bw + 1.4, 0.16, row - front + 0.6, 0, floor + 5.68, (row + front) / 2));

  // The roof: one broad pitch over hall and porch, the ridge running from side to side.
  const eave = floor + bh + 0.36;
  const [span, mid, rise] = [halfDeep + 0.6 - (bz - bd / 2 - 0.6), (halfDeep + 0.6 + bz - bd / 2 - 0.6) / 2, 4.6];
  const half = span / 2;
  parts.extruded(looks.timber, roof, pushed([[-half, -0.2], [0, rise], [half, -0.2], [half - 0.5, -0.2], [0, rise - 0.4], [-half + 0.5, -0.2]], bw + 3.4, true).translate(0, eave, mid));
  for (const sx of [-1, 1]) {
    parts.add(looks.ashlar, pushed([[-half + 0.5, 0], [0, rise - 0.45], [half - 0.5, 0]], 0.2, true).translate(sx * (bw / 2 + 0.5), eave, mid));
    parts.add(looks.glow, tube(0.62, 0.62, 0.12, 0, 0, 0, 12).rotateZ(Math.PI / 2).translate(sx * (bw / 2 + 0.62), eave + rise * 0.36, mid));
  }
  // A lantern turret on the middle of the ridge.
  const ridge = eave + rise;
  parts.add(looks.timber, box(1.9, 0.5, 1.9, 0, ridge + 0.05, mid));
  parts.add(looks.glow, box(1.45, 1.5, 1.45, 0, ridge + 1.05, mid));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.add(looks.timber, box(0.18, 1.5, 0.18, sx * 0.74, ridge + 1.05, mid + sz * 0.74));
  parts.add(looks.copper, new THREE.ConeGeometry(1.5, 1.7, 4).rotateY(Math.PI / 4).translate(0, ridge + 2.65, mid));
  parts.add(looks.glow, new THREE.SphereGeometry(0.17, 8, 6).translate(0, ridge + 3.7, mid));

  // The two towers at the ends of the porch.
  for (const sx of [-1, 1]) {
    const tower = new Parts();
    tower.add(looks.ashlar, tube(1.9, 2.0, 9.4, 0, 4.7, 0, 12));
    tower.add(looks.stone, tube(2.22, 2.3, 0.9, 0, 0.45, 0, 12));
    tower.add(looks.stone, tube(2.08, 2.08, 0.3, 0, 6.6, 0, 12));
    tower.add(looks.stone, tube(2.12, 1.95, 0.36, 0, 9.5, 0, 12));
    // The lantern room: amber glass between posts, under a copper dome.
    tower.add(looks.glow, tube(1.6, 1.6, 1.7, 0, 10.5, 0, 12));
    for (let i = 0; i < 8; i++) tower.add(looks.timber, box(0.2, 1.7, 0.2, Math.sin((i / 8) * 6.283) * 1.66, 10.5, Math.cos((i / 8) * 6.283) * 1.66));
    tower.add(looks.stone, tube(2.1, 2.0, 0.3, 0, 11.5, 0, 12));
    tower.add(looks.copper, new THREE.SphereGeometry(2.3, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.85, 1).translate(0, 11.62, 0));
    tower.add(looks.copper, tube(0.07, 0.1, 1.2, 0, 14.1, 0, 5));
    tower.add(looks.glow, new THREE.SphereGeometry(0.2, 8, 6).translate(0, 14.8, 0));
    for (const y of [3.4, 6.0]) {
      tower.add(looks.timber, box(0.5, 1.5, 0.1, 0, y, 1.93));
      tower.add(looks.glow, box(0.32, 1.3, 0.14, 0, y, 1.94));
    }
    vine(tower, rand, (up) => [Math.sin(up * 0.9 + sx) * 2.08, up, Math.cos(up * 0.9 + sx) * 2.08], 7.5);
    parts.take(tower, sx * 9.6, 0, row - 1.3, sx * 0.35);
  }

  const group = parts.build();
  for (const sx of [-1, 1]) {
    const light = new THREE.PointLight('#ffc978', 18, 20, 2);
    light.position.set(sx * 4, floor + 4.4, row - 0.9);
    group.add(light);
  }
  return group;
}

/** Where the Town Hall blocks the way, as circles in its own space: the hall, the towers and the columns of the porch. */
export const HALL_BLOCKS: [x: number, z: number, r: number][] = [
  [-4.7, -1.8, 4.5], [0, -1.8, 4.5], [4.7, -1.8, 4.5], [-9.6, TERRACE.deep / 2 - 2.4, 2.35], [9.6, TERRACE.deep / 2 - 2.4, 2.35],
  ...[-5.8, -2.2, 2.2, 5.8].map((x): [number, number, number] => [x, TERRACE.deep / 2 - 1.1, 0.55]),
];

/** The stone bench in a pavilion, in the pavilion's own space: where it stands, how long, how deep, and how high its top is over the floor. */
export const PAVILION_BENCH = { z: -1.75, wide: 2, deep: 0.55, top: 0.57 };

/** A round, open pavilion: six columns on a stepped floor under a copper dome, a lamp hanging in the middle, a bench. */
export function pavilion(looks: TownLooks, seed: number): THREE.Group {
  const rand = seeded(seed);
  const parts = new Parts();
  const floor = PAVILION_STEP;
  parts.add(looks.stone, tube(3.5, 3.6, 0.2, 0, 0.1, 0, 18));
  parts.add(looks.paving, tube(3.15, 3.2, floor - 0.2, 0, 0.2 + (floor - 0.2) / 2, 0, 18));
  for (let i = 0; i < 6; i++) {
    const turn = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const [x, z] = [Math.sin(turn) * 2.55, Math.cos(turn) * 2.55];
    parts.add(looks.ashlar, tube(0.19, 0.24, 3.1, x, floor + 1.55, z, 8));
    parts.add(looks.stone, box(0.6, 0.2, 0.6, x, floor + 0.1, z));
    parts.add(looks.stone, box(0.56, 0.18, 0.56, x, floor + 3.19, z));
    if (i % 3 === 0) vine(parts, rand, (up) => [x + Math.sin(up * 2.6 + i) * 0.26, floor + up, z + Math.cos(up * 2.6 + i) * 0.26], 3.3);
  }
  parts.add(looks.ashlar, new THREE.TorusGeometry(2.6, 0.26, 5, 18).rotateX(Math.PI / 2).translate(0, floor + 3.5, 0));
  const dome = looks.copper.clone();
  dome.side = THREE.DoubleSide;
  parts.add(dome, new THREE.SphereGeometry(3.05, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1).translate(0, floor + 3.62, 0));
  parts.add(looks.copper, new THREE.ConeGeometry(0.3, 0.9, 6).translate(0, floor + 5.9, 0));
  parts.add(looks.glow, new THREE.SphereGeometry(0.16, 8, 6).translate(0, floor + 6.45, 0));
  // The lamp hangs from the dome on a chain.
  parts.add(looks.copper, tube(0.02, 0.02, 1.9, 0, floor + 4.5, 0, 4));
  parts.add(looks.glow, new THREE.OctahedronGeometry(0.3, 0).scale(1, 1.3, 1).translate(0, floor + 3.3, 0));
  const bench = PAVILION_BENCH;
  parts.add(looks.ashlar, box(bench.wide, 0.14, bench.deep, 0, floor + bench.top - 0.07, bench.z));
  for (const x of [-0.8, 0.8]) parts.add(looks.stone, box(0.22, bench.top - 0.12, bench.deep - 0.05, x, floor + (bench.top - 0.12) / 2, bench.z));
  const group = parts.build();
  const light = new THREE.PointLight('#ffc978', 11, 13, 2);
  light.position.set(0, floor + 3, 0);
  group.add(light);
  return group;
}

/** Water coming down in threads: white streaks on a clear ground, to be slid down a surface. */
function fallingWater(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const pen = canvas.getContext('2d');
  if (pen) {
    let seed = 41;
    const rand = (): number => ((seed = (seed * 16807) % 2147483647) % 10000) / 10000;
    // Water does not come over a lip evenly: it runs in strands that keep together, with thin places between them.
    // The picture goes once round the whole fall, so no stretch of it comes twice.
    const strands = Array.from({ length: 34 }, () => rand() * 512);
    for (let i = 0; i < 300; i++) {
      const loose = rand() < 0.22;
      const x = loose ? rand() * 512 : strands[Math.floor(rand() * strands.length)] + (rand() + rand() - 1) * 13;
      const [y, long, wide] = [rand() * 256, loose ? 8 + rand() * 26 : 36 + rand() * 150, loose ? 1.2 + rand() * 1.6 : 0.9 + rand() * 3];
      const fade = pen.createLinearGradient(0, y, 0, y + long);
      fade.addColorStop(0, 'rgba(255,255,255,0)');
      fade.addColorStop(0.5, `rgba(255,255,255,${0.3 + rand() * 0.55})`);
      fade.addColorStop(1, 'rgba(255,255,255,0)');
      pen.fillStyle = fade;
      // Each thread is drawn again one sheet higher and to either side, so the picture repeats without a seam.
      for (const up of [0, -256]) for (const across of [-512, 0, 512]) pen.fillRect(x + across, y + up, wide, long);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 1.2);
  return texture;
}

/**
 * The fountain of the square: a stepped basin, and in its middle a slender stem with two bowls, one over the other.
 * Under a tall crystal the water wells up, runs over the lip of each bowl and falls in a veil into the one below.
 */
export function fountain(looks: TownLooks): { group: THREE.Group; solid: THREE.Group; tick(dt: number): void } {
  const parts = new Parts();
  const turned = (profile: [r: number, y: number][], sides = 20): THREE.BufferGeometry => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides);
  parts.add(looks.stone, tube(5.3, 5.4, 0.25, 0, 0.125, 0, 20));
  parts.add(looks.paving, tube(4.7, 4.75, 0.25, 0, 0.375, 0, 20));
  // The basin's wall is a ring, so the water lies inside it.
  parts.add(looks.ashlar, turned([[3.7, 0.5], [3.7, 1.06], [4.15, 1.06], [4.2, 0.5]]));
  parts.add(looks.stone, tube(3.72, 3.72, 0.1, 0, 0.55, 0, 20));
  // A slender stem carries two bowls, the upper one half as wide as the lower. Each is a dish with a lip.
  parts.add(looks.ashlar, turned([[1.15, 0.5], [0.95, 1.1], [0.55, 1.5], [0.42, 2.4], [0.5, 2.75], [1.4, 2.95], [2.0, 3.25], [2.12, 3.42], [2.0, 3.42], [1.9, 3.3], [0.5, 3.1]]));
  parts.add(looks.ashlar, turned([[0.36, 3.1], [0.3, 4.3], [0.36, 4.55], [0.8, 4.68], [1.1, 4.9], [1.18, 5.02], [1.08, 5.02], [1.0, 4.94], [0.36, 4.8]], 16));
  for (const [r, y] of [[0.47, 2.38], [0.62, 1.46], [0.34, 4.3]]) parts.add(looks.copper, tube(r, r, 0.09, 0, y, 0, 12));
  // Over the upper bowl a tall crystal stands in four curls of metal, under a spike: the town's own light.
  for (let k = 0; k < 4; k++) {
    const [sx, sz] = [Math.sin(k * 1.571 + 0.4), Math.cos(k * 1.571 + 0.4)];
    parts.add(looks.copper, strand([[sx * 0.3, 4.86, sz * 0.3], [sx * 0.66, 5.6, sz * 0.66], [sx * 0.52, 6.4, sz * 0.52], [sx * 0.1, 7.05, sz * 0.1]], 0.05, 12));
  }
  parts.add(looks.glow, new THREE.OctahedronGeometry(0.46, 0).scale(1, 2.1, 1).translate(0, 6.05, 0));
  parts.add(looks.copper, new THREE.ConeGeometry(0.09, 0.8, 5).translate(0, 7.4, 0));
  // The stone is kept apart from the water, so it alone fades when it stands between the camera and the walker.
  const solid = parts.build();
  const group = new THREE.Group();

  const still = new THREE.MeshStandardMaterial({ color: '#3a7f8c', roughness: 0.12, metalness: 0.4, emissive: '#5a3a14', emissiveIntensity: 0.5, transparent: true, opacity: 0.9 });
  const level = (r: number, y: number): THREE.Mesh => {
    const water = new THREE.Mesh(new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2), still);
    water.position.y = y;
    return water;
  };
  // The water wells up under the crystal, runs over the lip of each bowl and falls in a thin veil that spreads a
  // little on its way down: from the upper bowl into the lower, and from there into the basin. The veils are given
  // from their foot up, so their threads run down as the picture moves.
  const threads = fallingWater();
  // A second sheet of the same water, turned a third of the way round and falling slower, lies just outside the
  // first: where the two cross, no two moments of the fall look alike.
  const slower = threads.clone();
  slower.offset.x = 0.37;
  slower.repeat.set(1, 0.8);
  slower.needsUpdate = true;
  const tint = new THREE.Color('#ffffff').lerp(looks.glow.emissive, 0.3);
  const falling = (map: THREE.Texture, opacity: number): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ map, color: tint, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
  const veils = [
    [[1.45, 3.38], [1.38, 3.9], [1.28, 4.4], [1.19, 4.85], [1.16, 5.0]],
    [[2.75, 0.98], [2.62, 1.6], [2.42, 2.3], [2.22, 2.95], [2.11, 3.3], [2.09, 3.42]],
  ].flatMap((profile) => {
    const veil = turned(profile as [number, number][], 40);
    const outer = new THREE.Mesh(veil, falling(slower, 0.38));
    outer.scale.set(1.035, 1, 1.035);
    return [new THREE.Mesh(veil, falling(threads, 0.55)), outer];
  });
  // Where a veil strikes the water below it, the water is white with foam.
  const foam = new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.2, depthWrite: false });
  const rings = [[1.25, 1.65, 3.385], [2.45, 3.05, 0.975]].map(([inner, outer, y]) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 24).rotateX(-Math.PI / 2), foam);
    ring.position.y = y;
    return ring;
  });
  const light = new THREE.PointLight('#ffc070', 42, 34, 2);
  light.position.y = 7.4;
  group.add(solid, level(3.7, 0.96), level(1.95, 3.36), level(1.04, 4.97), ...veils, ...rings, light);
  return {
    group,
    solid,
    tick: (dt) => {
      threads.offset.y = (threads.offset.y + dt * 0.75) % 1;
      slower.offset.y = (slower.offset.y + dt * 0.52) % 1;
    },
  };
}

/** A lantern hung from a bracket on a great tree's trunk: the bracket points out along +z from the tree's middle. */
export function treeLanterns(spots: { x: number; y: number; z: number; size: number }[], looks: TownLooks, seed: number): THREE.Group {
  const rand = seeded(seed);
  const parts = new Parts();
  for (const spot of spots) {
    for (let i = 0; i < 3; i++) {
      const turn = (i / 3) * Math.PI * 2 + rand() * 1.4;
      const high = 5.4 + rand() * 1.6;
      const [from, to] = [spot.size * 1.1, spot.size * 1.35 + 1.5];
      const hung = new Parts();
      hung.add(looks.timber, box(0.14, 0.14, to - from, 0, high, (from + to) / 2));
      hung.add(looks.timber, box(0.1, 0.1, 1.2).rotateX(0.7).translate(0, high - 0.45, from + 0.5));
      const drop = 1.1 + rand() * 0.9;
      hung.add(looks.copper, tube(0.015, 0.015, drop, 0, high - drop / 2, to - 0.15, 4));
      hung.add(looks.copper, new THREE.ConeGeometry(0.24, 0.2, 6).translate(0, high - drop + 0.02, to - 0.15));
      hung.add(looks.glow, tube(0.17, 0.14, 0.42, 0, high - drop - 0.28, to - 0.15, 6));
      hung.add(looks.copper, tube(0.16, 0.16, 0.05, 0, high - drop - 0.51, to - 0.15, 6));
      parts.take(hung, spot.x, spot.y, spot.z, turn);
    }
  }
  return parts.build();
}

/**
 * Stairs down into the ground, seen from their top: the top step's middle at nought, the steps going down towards -z
 * to a level landing and a door in the wall at its foot. The well is walled in pale stone and railed at ground
 * level, two crystals on its first posts show where to go down, and the wall behind the door stands up out of the
 * ground with a lamp on it, whose light fills the well. The lawn has to have a hole where the well is.
 */
export function stairwell(well: { wide: number; long: number; deep: number; landing: number }, looks: TownLooks, seed: number): { group: THREE.Group; light: THREE.PointLight } {
  const rand = seeded(seed);
  const parts = new Parts();
  const { wide, long, deep, landing } = well;
  const steps = Math.round(deep / 0.2);
  const [rise, run] = [deep / steps, (long - landing) / steps];
  // Each step is a block from the well's floor up to its tread, a touch out of line with the one above it.
  for (let k = 0; k < steps - 1; k++) {
    const tall = deep - (k + 1) * rise + (rand() - 0.5) * 0.016;
    parts.add(k % 2 ? looks.paving : looks.ashlar, box(wide, tall, run + 0.03, 0, -deep + tall / 2, -(k + 0.5) * run + (rand() - 0.5) * 0.02));
  }
  parts.add(looks.paving, box(wide, 0.14, long, 0, -deep - 0.07, -long / 2));
  // A slab at the top, and the walls that hold the earth back: their tops stand a hand above the lawn.
  parts.add(looks.ashlar, box(wide + 0.9, 0.1, 0.62, 0, 0, 0.3));
  const kerb = 0.28;
  for (const side of [-1, 1]) parts.add(looks.ashlar, box(0.34, deep + 0.1 + kerb, long + 0.5, side * (wide / 2 + 0.17), (kerb - deep - 0.1) / 2, -long / 2 - 0.08));
  // The wall at the foot rises out of the ground to a point, so the way down is seen from afar.
  const [half, shoulder, peak] = [wide / 2 + 0.34, 1.05, 1.95];
  const gable = new THREE.Shape();
  gable.moveTo(-half, -deep - 0.1);
  gable.lineTo(half, -deep - 0.1);
  gable.lineTo(half, shoulder);
  gable.quadraticCurveTo(half * 0.62, peak * 0.86, 0, peak);
  gable.quadraticCurveTo(-half * 0.62, peak * 0.86, -half, shoulder);
  parts.add(looks.ashlar, new THREE.ExtrudeGeometry(gable, { depth: 0.42, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -long - 0.42));
  parts.add(looks.copper, strand([[-half, shoulder, -long + 0.02], [-half * 0.62, peak * 0.84, -long + 0.02], [0, peak + 0.02, -long + 0.02], [half * 0.62, peak * 0.84, -long + 0.02], [half, shoulder, -long + 0.02]], 0.04, 14));
  // The door: dark boards under a pointed arch, framed and banded in bright metal, with a ring to pull it by.
  const [reach, spring, crown] = [0.64, 1.28, 2.04];
  const leaf = new THREE.Shape();
  leaf.moveTo(-reach, 0);
  leaf.lineTo(reach, 0);
  leaf.lineTo(reach, spring);
  leaf.quadraticCurveTo(reach * 0.7, crown * 0.88, 0, crown);
  leaf.quadraticCurveTo(-reach * 0.7, crown * 0.88, -reach, spring);
  parts.add(looks.door, new THREE.ShapeGeometry(leaf, 8).translate(0, -deep, -long + 0.03));
  for (const x of [-0.38, -0.13, 0.12, 0.37]) parts.add(looks.timber, box(0.014, 1.5 + rand() * 0.25, 0.012, x + (rand() - 0.5) * 0.03, -deep + 0.85, -long + 0.036));
  const arch = (r: number, out: number): THREE.BufferGeometry =>
    strand([[-reach, 0, out], [-reach, 0.66, out], [-reach, spring, out], [-reach * 0.6, crown * 0.87, out], [0, crown + 0.03, out], [reach * 0.6, crown * 0.87, out], [reach, spring, out], [reach, 0.66, out], [reach, 0, out]], r, 26).translate(0, -deep, -long);
  parts.add(looks.copper, arch(0.05, 0.07));
  for (const up of [0.42, 1.14]) parts.add(looks.copper, box(reach * 2 - 0.1, 0.07, 0.03, 0, -deep + up, -long + 0.05));
  parts.add(looks.copper, new THREE.TorusGeometry(0.075, 0.015, 5, 10).translate(0.36, -deep + 0.86, -long + 0.085));
  // A crystal on a bracket over the door.
  parts.add(looks.copper, box(0.09, 0.07, 0.36, 0, 0.5, -long + 0.2));
  lamp(parts, looks, 0, 0.5, -long + 0.33, 0.95);
  // The rail at ground level: posts along both sides, the first pair taller and crowned with crystals.
  const stations = [0.06, -long * 0.26, -long * 0.52, -long * 0.77, -long - 0.1];
  for (const side of [-1, 1]) {
    const x = side * (wide / 2 + 0.17);
    const tops: [number, number, number][] = stations.map((z, at) => [x + (rand() - 0.5) * 0.03, kerb + 0.92 + (at ? (rand() - 0.5) * 0.04 : 0), z + (at ? (rand() - 0.5) * 0.1 : 0)]);
    tops.forEach(([px, top, z], at) => {
      const tall = (at ? top - kerb : 1.25) + 0.02;
      parts.add(looks.copper, tube(0.03, 0.04, tall, px, kerb + tall / 2 - 0.02, z, 5));
      if (!at) lamp(parts, looks, px, kerb + tall - 0.06, z, 0.62);
    });
    parts.add(looks.copper, strand(tops, 0.03, 12));
    parts.add(looks.copper, strand(tops.map(([px, top, z]): [number, number, number] => [px, kerb + (top - kerb) * 0.5, z]), 0.018, 12));
  }
  const group = parts.build();
  // The lamp's light falls down the steps and on the door.
  const light = new THREE.PointLight('#ffc978', 11, 10, 2);
  light.position.set(0, -0.35, -long + 1.0);
  group.add(light);
  return { group, light };
}
