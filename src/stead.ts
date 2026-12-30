import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Stead } from './fieldplan.ts';
import { stoneMaps } from './paving.ts';
import { grainTexture } from './textures.ts';

/**
 * The houses and small things of the Sheaflands. Humans build in field stone (Antonia, 2026-12-29: "the buildings
 * should be more like stone buildings"): thick walls of grey-gold stone, a steep roof of thatch or slate, a stone
 * chimney, small windows with the fire showing in them. `stead` builds a house of one of six kinds: a cottage, the
 * reeve's hall, a barn, the water mill with its turning wheel, a round watch tower, and the roofless old granary.
 * `steadProp` builds what stands about a farm village. Everything is plain shapes, joined into one mesh a material.
 * A house's front is its own +z.
 */

export const STEAD_PROPS = ['cross', 'trough', 'woodpile', 'scarecrow', 'hatch', 'stonewell'] as const;
/** How many metres one repeat of the wall stone covers: its courses come out about two hands high. */
const TILE = 2.1;
export type SteadProp = (typeof STEAD_PROPS)[number];

let shared: ReturnType<typeof looks> | null = null;
/** The looks every stone house shares, made once: the village's houses and the city's (src/castle.ts). */
export const steadLooks = (): ReturnType<typeof looks> => (shared ??= looks());
const looks = () => {
  // The walls are a photographed wall of large stones in courses (Antonia, 2026-12-29: "use better stone
  // textures"), tinted the grey-gold of field stone; corner stones, chimneys and well heads are the same, darker.
  const [stone, grain] = [stoneMaps('field-wall'), grainTexture(false)];
  const flat = (colour: string, both = false): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: colour, roughness: 1, flatShading: true, side: both ? THREE.DoubleSide : THREE.FrontSide });
  return {
    wall: new THREE.MeshStandardMaterial({ ...stone, color: '#e4d8be', roughness: 0.95 }),
    quoin: new THREE.MeshStandardMaterial({ ...stone, color: '#b3a792', roughness: 0.95 }),
    timber: new THREE.MeshStandardMaterial({ map: grain, color: '#6a4a30', roughness: 1 }),
    door: new THREE.MeshStandardMaterial({ map: grain, color: '#4f3a26', roughness: 1 }),
    glow: new THREE.MeshStandardMaterial({ color: '#2a1a08', emissive: '#ffc46a', emissiveIntensity: 1.5 }),
    dark: flat('#1a1612'),
    iron: new THREE.MeshStandardMaterial({ color: '#3c3f46', roughness: 0.5, metalness: 0.7, flatShading: true }),
    straw: flat('#c8a85a', true), sack: flat('#b7a17a'), rag: flat('#7a4a3c', true), hat: flat('#4a3a2a'), water: new THREE.MeshStandardMaterial({ color: '#2f6f7c', roughness: 0.15, metalness: 0.35 }),
    moss: flat('#5f7a44'), earth: flat('#5a4632'), flame: new THREE.MeshStandardMaterial({ color: '#201008', emissive: '#ff9a3a', emissiveIntensity: 3 }),
    roofs: new Map<string, THREE.MeshStandardMaterial>(),
    flat,
  };
};

/** Joins every still mesh of a group into one mesh a material, so a house costs a handful of draws and not sixty. */
export function fuse(group: THREE.Group): void {
  const sets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  for (const child of [...group.children]) {
    if (!(child instanceof THREE.Mesh)) continue;
    child.updateMatrix();
    const made = (child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone()).applyMatrix4(child.matrix);
    const list = sets.get(child.material as THREE.Material) ?? [];
    list.push(made);
    sets.set(child.material as THREE.Material, list);
    group.remove(child);
  }
  for (const [material, parts] of sets) group.add(new THREE.Mesh(mergeGeometries(parts), material));
}

/** A box whose stone runs at its own size over its sides: one repeat of the picture every `TILE` metres. */
export function slab(w: number, h: number, d: number): THREE.BoxGeometry {
  const geometry = new THREE.BoxGeometry(w, h, d);
  const uv = geometry.attributes.uv as THREE.BufferAttribute;
  // The six sides of a box come in this order: +x, -x, +y, -y, +z, -z, four corners each.
  const sizes: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * sizes[Math.floor(i / 4)][0]) / TILE, (uv.getY(i) * sizes[Math.floor(i / 4)][1]) / TILE);
  return geometry;
}

/** A drum or a post whose stone runs at its own size round it and up it, and over its two ends. */
export function drum(top: number, bottom: number, h: number, sides: number): THREE.CylinderGeometry {
  const geometry = new THREE.CylinderGeometry(top, bottom, h, sides);
  const uv = geometry.attributes.uv as THREE.BufferAttribute;
  const [round, wide] = [(Math.PI * (top + bottom)) / TILE, (top + bottom) / TILE];
  // The wall's corners come first, two rings of them; the two ends follow, each drawn as a disc in the picture.
  const wall = (sides + 1) * 2;
  for (let i = 0; i < uv.count; i++) {
    if (i < wall) uv.setXY(i, uv.getX(i) * round, (uv.getY(i) * h) / TILE);
    else uv.setXY(i, (uv.getX(i) - 0.5) * wide, (uv.getY(i) - 0.5) * wide);
  }
  return geometry;
}

interface Kit { wall: THREE.Material; wood: THREE.Material }

/** The plain tools every house is built with. */
export function tools(group: THREE.Group) {
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, turn: [number, number, number] = [0, 0, 0]): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(...turn);
    group.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number, turn?: [number, number, number]): THREE.Mesh => add(slab(w, h, d), material, x, y, z, turn);
  const tube = (top: number, bottom: number, h: number, material: THREE.Material, x: number, y: number, z: number, sides = 8, turn?: [number, number, number]): THREE.Mesh =>
    add(drum(top, bottom, h, sides), material, x, y, z, turn);
  return { add, box, tube };
}

/**
 * The stone shell of a house: four thick walls that go a little way into the ground (so they stand on a slope),
 * two stone gables, and a steep roof of two leaves that hangs over all round. Its ridge runs along x.
 */
export function shell(group: THREE.Group, w: number, d: number, h: number, rise: number, roof: THREE.Material, wall: THREE.Material): void {
  const { add, box } = tools(group);
  const sunk = 0.7;
  box(w, h + sunk, 0.42, wall, 0, (h - sunk) / 2, d / 2 - 0.21);
  box(w, h + sunk, 0.42, wall, 0, (h - sunk) / 2, -d / 2 + 0.21);
  box(0.42, h + sunk, d - 0.84, wall, w / 2 - 0.21, (h - sunk) / 2, 0);
  box(0.42, h + sunk, d - 0.84, wall, -w / 2 + 0.21, (h - sunk) / 2, 0);
  // The gables: a triangle of stone at either end, under the roof.
  for (const side of [-1, 1]) {
    const gable = new THREE.BufferGeometry();
    const [x, thick] = [side * (w / 2 - 0.21), 0.21];
    const corners = [[-d / 2, h], [d / 2, h], [0, h + rise]];
    const points: number[] = [];
    const uvs: number[] = [];
    for (const face of [1, -1]) for (const k of face * side > 0 ? [0, 1, 2] : [0, 2, 1]) {
      points.push(x + face * thick, corners[k][1], corners[k][0]);
      uvs.push(corners[k][0] / TILE, corners[k][1] / TILE);
    }
    gable.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    gable.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    gable.computeVertexNormals();
    add(gable, wall, 0, 0, 0);
  }
  const [slant, pitch] = [Math.hypot(d / 2 + 0.5, rise * (1 + 1 / d)), Math.atan2(rise, d / 2)];
  for (const side of [-1, 1]) box(w + 0.9, 0.16, slant, roof, 0, h + rise / 2 - 0.02, side * (d / 4 + 0.12), [side * pitch, 0, 0]);
  // A ridge pole caps where the two leaves meet.
  box(w + 0.95, 0.14, 0.2, roof, 0, h + rise + 0.03, 0);
}

/** A door in a wall that faces +z at depth `z`: planks, a stone lintel and a step before it. */
export function doorway(group: THREE.Group, x: number, z: number, wide: number, high: number, look: ReturnType<typeof looks>): void {
  const { box } = tools(group);
  box(wide, high, 0.12, look.door, x, high / 2, z + 0.04);
  box(wide + 0.5, 0.26, 0.34, look.quoin, x, high + 0.13, z + 0.06);
  box(wide + 0.7, 0.16, 0.7, look.quoin, x, 0.04, z + 0.4);
  box(0.06, 0.06, 0.1, look.iron, x + wide * 0.32, high * 0.5, z + 0.12);
}

/** A small window with the firelight in it: a lit pane, a wooden cross and a stone sill. `along` says which wall it sits in. */
export { window as pane };
function window(group: THREE.Group, x: number, y: number, z: number, along: 'x' | 'z', look: ReturnType<typeof looks>, wide = 0.7): void {
  const { box } = tools(group);
  const [w, d] = along === 'x' ? [wide, 0.1] : [0.1, wide];
  box(w, 0.8, d, look.glow, x, y, z);
  box(along === 'x' ? wide + 0.24 : 0.2, 0.12, along === 'x' ? 0.2 : wide + 0.24, look.quoin, x, y - 0.46, z);
  box(along === 'x' ? 0.06 : 0.13, 0.8, along === 'x' ? 0.13 : 0.06, look.timber, x, y, z);
  box(along === 'x' ? wide : 0.13, 0.06, along === 'x' ? 0.13 : wide, look.timber, x, y, z);
}

/** A stone chimney up the gable at one end, with a little light in its mouth. */
function chimney(group: THREE.Group, x: number, z: number, top: number, look: ReturnType<typeof looks>): void {
  const { box } = tools(group);
  box(0.9, top + 0.7, 0.8, look.quoin, x, (top - 0.7) / 2, z);
  box(1.05, 0.18, 0.95, look.quoin, x, top + 0.05, z);
  box(0.5, 0.06, 0.4, look.flame, x, top + 0.12, z);
}

/** A house of the Sheaflands. `blocks` is how wide it stands in a walker's way; a mill also turns its wheel. */
export function stead(style: Stead, place: { r: number; h: number; roof: string }, _stone: THREE.Material, _wood: THREE.Material, seed: number): { group: THREE.Group; blocks: number; tick?: (time: number) => void } {
  const look = steadLooks();
  let roof = look.roofs.get(place.roof);
  if (!roof) look.roofs.set(place.roof, (roof = look.flat(place.roof, true)));
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const { add, box, tube } = tools(body);
  const kit: Kit = { wall: look.wall, wood: look.timber };
  const pick = (n: number): number => Math.abs(Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453) % 1;
  let blocks = place.r * 1.25 + 0.4;
  let tick: ((time: number) => void) | undefined;
  const { r, h } = place;
  switch (style) {
    case 'cottage': {
      const [w, d, rise] = [r * 1.7, r * 1.3, r * 0.62];
      shell(body, w, d, h, rise, roof, kit.wall);
      const off = (pick(1) - 0.5) * w * 0.3;
      doorway(body, off, d / 2, 0.95, 1.95, look);
      for (const side of [-1, 1]) if (Math.abs(side * w * 0.3 - off) > 1) window(body, side * w * 0.3, h * 0.55, d / 2 + 0.01, 'x', look);
      window(body, -w * 0.2, h * 0.55, -d / 2 - 0.01, 'x', look);
      window(body, w * 0.22, h * 0.55, -d / 2 - 0.01, 'x', look);
      chimney(body, (pick(2) > 0.5 ? 1 : -1) * (w / 2 + 0.2), 0, h + rise + 0.5, look);
      // What a household leaves outside: a water butt, a bench, firewood under the eave.
      tube(0.34, 0.3, 0.8, kit.wood, -w / 2 + 0.5, 0.4, d / 2 + 0.55, 9);
      box(1.3, 0.08, 0.36, kit.wood, w * 0.3, 0.45, d / 2 + 0.5);
      for (const x of [-0.5, 0.5]) box(0.08, 0.45, 0.3, kit.wood, w * 0.3 + x, 0.22, d / 2 + 0.5);
      if (pick(3) > 0.4) for (let n = 0; n < 5; n++) tube(0.11, 0.11, 0.7, kit.wood, w / 2 + 0.35, 0.12 + Math.floor(n / 3) * 0.2, -d * 0.2 + (n % 3) * 0.24 + Math.floor(n / 3) * 0.12, 6, [Math.PI / 2, 0, Math.PI / 2]);
      break;
    }
    case 'hall': {
      // The reeve's hall: a long house of two floors, a stone porch over its door, and a small turret for the harvest bell.
      const [w, d, rise] = [r * 2, r * 1.25, r * 0.66];
      shell(body, w, d, h, rise, roof, kit.wall);
      box(2.6, h * 0.62, 1.7, kit.wall, 0, h * 0.31 - 0.2, d / 2 + 0.8);
      for (const side of [-1, 1]) box(1.75, 0.14, 1.9, roof, side * 0.72, h * 0.62 + 0.36, d / 2 + 0.85, [0, 0, -side * 0.62]);
      doorway(body, 0, d / 2 + 1.65, 1.15, 2.1, look);
      for (const x of [-w * 0.36, -w * 0.19, w * 0.19, w * 0.36]) {
        window(body, x, h * 0.32, d / 2 + 0.01, 'x', look);
        window(body, x, h * 0.78, d / 2 + 0.01, 'x', look, 0.6);
        window(body, x, h * 0.55, -d / 2 - 0.01, 'x', look);
      }
      for (const side of [-1, 1]) window(body, side * (w / 2 + 0.01), h * 0.6, 0, 'z', look);
      chimney(body, w / 2 + 0.2, -d * 0.2, h + rise + 0.6, look);
      chimney(body, -w / 2 - 0.2, d * 0.15, h + rise + 0.4, look);
      // The bell turret on the ridge.
      for (const [x, z] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) box(0.12, 1.1, 0.12, kit.wood, x, h + rise + 0.55, z);
      add(new THREE.ConeGeometry(0.75, 0.8, 4), roof, 0, h + rise + 1.5, 0, [0, Math.PI / 4, 0]);
      tube(0.2, 0.26, 0.34, look.iron, 0, h + rise + 0.75, 0, 8);
      // A banner pole and the reeve's bench by the door.
      tube(0.04, 0.05, 3.4, kit.wood, 1.9, 1.7, d / 2 + 1.4, 6);
      box(0.7, 1.0, 0.03, look.rag, 2.28, 2.8, d / 2 + 1.4);
      blocks = r * 1.35 + 0.6;
      break;
    }
    case 'barn': {
      const [w, d, rise] = [r * 1.9, r * 1.4, r * 0.72];
      shell(body, w, d, h, rise, roof, kit.wall);
      // Two tall doors that a loaded cart goes through, one standing a little open; the hay loft's hatch over them.
      box(1.5, 3, 0.12, look.door, -0.8, 1.5, d / 2 + 0.05);
      box(1.5, 3, 0.12, look.door, 1.05, 1.5, d / 2 + 0.5, [0, -0.6, 0]);
      box(3.6, 0.3, 0.36, kit.wood, 0, 3.16, d / 2 + 0.06);
      box(1.1, 1.0, 0.1, look.door, 0, h + rise * 0.42, d / 2 - 0.1);
      box(0.12, 0.12, 1.3, kit.wood, 0, h + rise * 0.42 + 0.7, d / 2 + 0.5);
      box(1.2, 0.5, 0.6, look.straw, 0, h + rise * 0.2, d / 2 + 0.12);
      for (const side of [-1, 1]) window(body, side * (w / 2 + 0.01), h * 0.6, d * 0.2, 'z', look, 0.5);
      // A lean-to for the cart on one side.
      box(0.16, 2.2, 0.16, kit.wood, w / 2 + 2.2, 1.1, d * 0.3);
      box(0.16, 2.2, 0.16, kit.wood, w / 2 + 2.2, 1.1, -d * 0.3);
      box(2.7, 0.12, d * 0.86, roof, w / 2 + 1.1, 2.55, 0, [0, 0, -0.26]);
      blocks = r * 1.3 + 0.6;
      break;
    }
    case 'mill': {
      const [w, d, rise] = [r * 1.5, r * 1.3, r * 0.7];
      shell(body, w, d, h, rise, roof, kit.wall);
      doorway(body, w * 0.18, d / 2, 1.05, 2.05, look);
      window(body, -w * 0.24, h * 0.36, d / 2 + 0.01, 'x', look);
      window(body, 0, h * 0.82, d / 2 + 0.01, 'x', look, 0.6);
      window(body, w / 2 + 0.01, h * 0.55, 0, 'z', look);
      chimney(body, w / 2 + 0.2, -d * 0.25, h + rise + 0.4, look);
      // Sacks stacked by the door, and the worn millstone that leans against the wall.
      for (const [x, y, z] of [[1.9, 0.22, 0.9], [2.4, 0.22, 0.6], [2.1, 0.62, 0.75]]) add(new THREE.SphereGeometry(0.36, 7, 5).scale(1, 0.7, 0.8), look.sack, w * 0.18 + x, y, d / 2 + z, [0, x, 0]);
      tube(0.7, 0.7, 0.22, look.quoin, -w * 0.34, 0.66, d / 2 + 0.3, 12, [Math.PI / 2 - 0.22, 0, 0]);
      // The race: a stone channel along the west wall with water in it, and the wheel that hangs in it.
      box(1.5, 0.7, d + 2.4, look.quoin, -w / 2 - 1.0, -0.05, 0);
      box(1.0, 0.1, d + 2.3, look.water, -w / 2 - 1.0, 0.33, 0);
      fuse(body);
      const wheel = new THREE.Group();
      const spin = tools(wheel);
      const reach = Math.min(h * 0.62, 2.6);
      for (const z of [-0.4, 0.4]) spin.add(new THREE.TorusGeometry(reach, 0.09, 5, 16), kit.wood, 0, 0, z);
      for (let n = 0; n < 8; n++) {
        const a = (n / 8) * Math.PI * 2;
        spin.box(0.12, reach * 2, 0.1, kit.wood, 0, 0, -0.4, [0, 0, a]);
        spin.box(0.12, reach * 2, 0.1, kit.wood, 0, 0, 0.4, [0, 0, a]);
        spin.box(0.5, 0.06, 0.9, kit.wood, Math.cos(a) * reach, Math.sin(a) * reach, 0, [0, 0, a + Math.PI / 2]);
      }
      spin.tube(0.14, 0.14, 1.6, look.iron, 0, 0, 0, 8, [Math.PI / 2, 0, 0]);
      fuse(wheel);
      wheel.position.set(-w / 2 - 1.0, reach + 0.1, 0);
      wheel.rotation.y = Math.PI / 2;
      group.add(wheel);
      tick = (time) => (wheel.rotation.x = -time * 0.5);
      blocks = r * 1.3 + 1.2;
      break;
    }
    case 'tower': {
      // A round tower of the field watch: a door at its foot, slits up its side, and a fire basket under a slate cap.
      tube(r * 0.92, r, h + 0.7, kit.wall, 0, (h - 0.7) / 2, 0, 10);
      tube(r * 1.1, r * 0.92, 0.5, look.quoin, 0, h + 0.25, 0, 10);
      for (let n = 0; n < 10; n++) if (n % 2) box(0.7, 0.6, 0.4, look.quoin, Math.sin((n / 10) * Math.PI * 2) * r * 1.02, h + 0.8, Math.cos((n / 10) * Math.PI * 2) * r * 1.02, [0, (n / 10) * Math.PI * 2, 0]);
      doorway(body, 0, r * 0.94, 0.9, 1.9, look);
      for (const [a, y] of [[0.9, 0.42], [2.4, 0.62], [4.1, 0.5], [5.4, 0.74]]) box(0.14, 0.7, 0.16, look.dark, Math.sin(a) * r * 0.95, h * y, Math.cos(a) * r * 0.95, [0, a, 0]);
      for (let n = 0; n < 4; n++) box(0.14, 1.9, 0.14, kit.wood, Math.sin(n * 1.571 + 0.785) * r * 0.7, h + 1.45, Math.cos(n * 1.571 + 0.785) * r * 0.7);
      add(new THREE.ConeGeometry(r * 1.25, 1.5, 8), roof, 0, h + 3.1, 0);
      tube(0.42, 0.3, 0.4, look.iron, 0, h + 0.85, 0, 8);
      add(new THREE.ConeGeometry(0.3, 0.7, 6), look.flame, 0, h + 1.35, 0);
      blocks = r + 0.5;
      break;
    }
    case 'ruin': {
      // The old granary: its roof is gone, its walls stand to different heights, and ivy and moss have the rest.
      const [w, d] = [r * 1.9, r * 1.35];
      const heights = [h, h * 0.72, h * 0.4, h * 0.86, h * 0.55, h * 0.3];
      // Where each piece of wall ends: its middle and how high it stands.
      const heads: [x: number, top: number, z: number][] = [];
      const stretch = (x: number, z: number, long: number, along: 'x' | 'z', n: number): void => {
        const pieces = Math.max(Math.round(long / 2.4), 1);
        for (let k = 0; k < pieces; k++) {
          const tall = heights[(n * 3 + k * 2 + Math.floor(pick(n + k) * 3)) % heights.length];
          const at = -long / 2 + (long / pieces) * (k + 0.5);
          box(along === 'x' ? long / pieces : 0.5, tall + 0.7, along === 'x' ? 0.5 : long / pieces, kit.wall, x + (along === 'x' ? at : 0), (tall - 0.7) / 2, z + (along === 'z' ? at : 0));
          heads.push([x + (along === 'x' ? at : 0), tall, z + (along === 'z' ? at : 0)]);
        }
      };
      stretch(0, -d / 2, w, 'x', 1);
      stretch(-w / 2, 0, d, 'z', 2);
      stretch(w / 2, 0, d, 'z', 3);
      // The front has fallen outward for most of its length: a doorway's two jambs are left, and rubble.
      box(0.6, h * 0.8 + 0.7, 0.5, kit.wall, -w * 0.32, h * 0.4 - 0.35, d / 2);
      box(0.6, h * 0.5 + 0.7, 0.5, kit.wall, w * 0.38, h * 0.25 - 0.35, d / 2);
      for (let n = 0; n < 9; n++) add(new THREE.DodecahedronGeometry(0.3 + pick(n + 20) * 0.3, 0), look.quoin, (pick(n + 30) - 0.5) * w * 0.9, 0.15, d / 2 + 0.6 + pick(n + 40) * 2.2, [n, n * 2, 0]);
      // Charred beams lie where the roof came down, and moss sits on the wall heads.
      box(w * 0.8, 0.22, 0.22, look.dark, 0.3, 0.5, -d * 0.1, [0.12, 0.3, 0.1]);
      box(w * 0.6, 0.2, 0.2, look.dark, -0.6, 0.3, d * 0.16, [-0.08, -0.4, 0.06]);
      for (let n = 0; n < 6; n++) {
        // Each cushion lies on the head of a piece of wall, not at a height of its own in the air beside one.
        const [x, top, z] = heads[Math.floor(pick(n + 50) * heads.length) % heads.length];
        add(new THREE.SphereGeometry(0.4, 6, 4).scale(1.1, 0.35, 0.8), look.moss, x + (pick(n + 60) - 0.5) * 0.5, top - 0.02, z, [0, n, 0]);
      }
      blocks = r * 0.95;
      break;
    }
  }
  fuse(body);
  return { group, blocks, tick };
}

/** The small things of a farm village: a market cross, a stone trough, a stack of firewood, a scarecrow, a cellar hatch. */
export function steadProp(kind: SteadProp, _stone: THREE.Material, wood: THREE.Material, seed = 1): { group: THREE.Group; blocks: number } {
  const look = (shared ??= looks());
  const group = new THREE.Group();
  const { add, box, tube } = tools(group);
  let blocks = 0;
  switch (kind) {
    case 'cross': {
      // The market cross: three worn steps, a shaft, and a lantern where the arms meet.
      for (let n = 0; n < 3; n++) tube(1.5 - n * 0.4, 1.6 - n * 0.4, 0.26, look.quoin, 0, 0.13 + n * 0.26, 0, 8);
      tube(0.16, 0.2, 2.6, look.wall, 0, 2.08, 0, 6);
      box(1.1, 0.2, 0.2, look.wall, 0, 3.0, 0);
      box(0.2, 0.6, 0.2, look.wall, 0, 3.5, 0);
      add(new THREE.OctahedronGeometry(0.16, 0), look.glow, 0, 2.62, 0.2);
      blocks = 1.7;
      break;
    }
    case 'stonewell': {
      // The village well: a head of wall stone with a coping, two posts, a little roof over the windlass, a bucket.
      tube(1.32, 1.42, 0.86, look.wall, 0, 0.43, 0, 14);
      add(new THREE.TorusGeometry(1.32, 0.11, 5, 14).rotateX(Math.PI / 2), look.quoin, 0, 0.88, 0);
      tube(1.2, 1.2, 0.04, look.water, 0, 0.6, 0, 14);
      for (const x of [-1.2, 1.2]) box(0.16, 2.3, 0.16, look.timber, x, 1.95, 0);
      tube(0.07, 0.07, 2.5, look.timber, 0, 2.55, 0, 6, [0, 0, Math.PI / 2]);
      for (const side of [-1, 1]) box(2.9, 0.07, 0.85, look.timber, 0, 3.22, side * 0.36, [side * 0.62, 0, 0]);
      tube(0.012, 0.012, 1.3, look.sack, 0.25, 1.9, 0, 4);
      tube(0.17, 0.14, 0.26, look.timber, 0.25, 1.2, 0, 8);
      blocks = 1.6;
      break;
    }
    case 'trough': {
      box(2.2, 0.6, 0.9, look.quoin, 0, 0.3, 0);
      box(1.9, 0.06, 0.62, look.water, 0, 0.58, 0);
      blocks = 1.1;
      break;
    }
    case 'woodpile': {
      for (let row = 0; row < 3; row++) for (let n = 0; n < 6 - row; n++) tube(0.13, 0.13, 0.9, look.timber, -0.8 + n * 0.28 + row * 0.14, 0.14 + row * 0.24, 0, 6, [Math.PI / 2, 0, 0]);
      for (const x of [-1.0, 0.85]) box(0.08, 0.9, 0.08, wood, x, 0.45, 0);
      blocks = 0.9;
      break;
    }
    case 'scarecrow': {
      // An honest scarecrow: a post and a crossbar, a stuffed sack for a head, an old coat and a hat nobody wanted.
      tube(0.05, 0.06, 2.1, wood, 0, 1.05, 0, 5);
      box(1.7, 0.07, 0.07, wood, 0, 1.55, 0, [0, 0, 0.06]);
      add(new THREE.SphereGeometry(0.2, 7, 6).scale(1, 1.15, 1), look.sack, 0, 1.95, 0);
      add(new THREE.ConeGeometry(0.34, 0.3, 8), look.hat, 0, 2.2, 0);
      tube(0.38, 0.38, 0.03, look.hat, 0, 2.07, 0, 9);
      add(new THREE.CylinderGeometry(0.2, 0.36, 0.9, 7, 1, true), look.rag, 0, 1.2, 0);
      for (const side of [-1, 1]) {
        add(new THREE.CylinderGeometry(0.09, 0.12, 0.7, 6, 1, true), look.rag, side * 0.5, 1.56, 0, [0, 0, Math.PI / 2 + 0.06]);
        add(new THREE.ConeGeometry(0.1, 0.3, 5), look.straw, side * 0.95, 1.6, 0, [0, 0, -side * Math.PI / 2]);
      }
      add(new THREE.ConeGeometry(0.2, 0.3, 6), look.straw, 0, 0.72, 0, [Math.PI, 0, 0]);
      for (const side of [-1, 1]) box(0.05, 0.02, 0.02, look.dark, side * 0.08, 1.99, 0.19);
      group.rotation.z = (seed % 5 - 2) * 0.012;
      blocks = 0.35;
      break;
    }
    case 'hatch': {
      // The way down to a cellar: a low stone frame in the ground and two heavy doors laid aslant on it, one thrown back.
      box(2.6, 0.5, 0.4, look.quoin, 0, 0.25, -1.3);
      for (const side of [-1, 1]) box(0.4, 0.5, 2.4, look.quoin, side * 1.1, 0.14, -0.1, [0.22, 0, 0]);
      box(0.9, 0.08, 2.3, look.door, -0.46, 0.34, -0.1, [0.22, 0, 0]);
      box(0.9, 0.08, 2.3, look.door, 1.5, 0.5, -0.1, [0.22, 0, 1.25]);
      box(0.8, 0.02, 2.0, look.dark, 0.46, 0.2, -0.1, [0.22, 0, 0]);
      for (const z of [-0.8, 0.5]) box(0.92, 0.05, 0.1, look.iron, -0.46, 0.4 - z * 0.22, z - 0.1, [0.22, 0, 0]);
      add(new THREE.OctahedronGeometry(0.14, 0), look.glow, -1.5, 0.9, -1.2);
      tube(0.03, 0.04, 0.9, wood, -1.5, 0.45, -1.2, 5);
      blocks = 0;
      break;
    }
  }
  fuse(group);
  return { group, blocks };
}
