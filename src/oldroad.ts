import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * What the elves of the Pale Watch built along the old road, and what is left of it (Vinegloom, src/gloomplan.ts):
 * pointed arches of pale stone on square piers. One stands whole over the way into the watch, one broken in the
 * gap of the hills where the old road passes from the Tangle into the dim land. Shared by both lands.
 */

/** Many small shapes gathered into one mesh a material. Each shape is moved to its place as it is added. */
export class Heap {
  private readonly lots = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private readonly dummy = new THREE.Object3D();
  add(geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, turn: [number, number, number] = [0, 0, 0], scale: [number, number, number] = [1, 1, 1]): void {
    this.dummy.position.set(x, y, z);
    this.dummy.rotation.set(...turn);
    this.dummy.scale.set(...scale);
    this.dummy.updateMatrix();
    const shape = (geometry.index ? geometry.toNonIndexed() : geometry.clone()).applyMatrix4(this.dummy.matrix);
    for (const name of Object.keys(shape.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv') shape.deleteAttribute(name);
    this.lots.set(material, [...(this.lots.get(material) ?? []), shape]);
  }
  build(): THREE.Group {
    const group = new THREE.Group();
    for (const [material, shapes] of this.lots) {
      const merged = mergeGeometries(shapes);
      if (merged) group.add(new THREE.Mesh(merged, material));
      shapes.forEach((shape) => shape.dispose());
    }
    return group;
  }
}

/** A square pier of a few courses of stone, each a touch out of line with the one below, `high` tall. */
export function pier(heap: Heap, stone: THREE.Material, x: number, z: number, wide: number, high: number, seed: number): void {
  const courses = Math.max(2, Math.round(high / 0.95));
  for (let i = 0; i < courses; i++) {
    const tall = high / courses;
    const off = Math.sin(seed * 3.7 + i * 2.1) * 0.035;
    heap.add(new THREE.BoxGeometry(wide - (i % 2) * 0.05, tall - 0.03, wide - ((i + 1) % 2) * 0.05), stone, x + off, tall * (i + 0.5), z - off, [0, Math.sin(seed + i * 1.3) * 0.03, 0]);
  }
}

/**
 * A pointed arch over a way: two piers and the two bows that meet in a point over the middle. `wide` is the
 * opening, `spring` how high the piers stand before the bows begin, `rise` how far the point lies above that.
 * `left` and `right` say how much of each bow still stands, from the pier up (one is all of it): a broken arch
 * has one bow that ends in the air. It stands across its own x and is walked through along z.
 */
export function pointedArch(heap: Heap, stone: THREE.Material, wide: number, spring: number, rise: number, left = 1, right = 1, thick = 0.9): void {
  const half = wide / 2;
  // Each bow is part of a circle whose middle lies beyond the way's middle, on the line where the bows begin: so
  // they leave the piers upright and meet in a point.
  const beyond = Math.max((rise * rise - half * half) / (2 * half), 0);
  const round = half + beyond;
  const most = Math.acos(beyond / round);
  const stones = 7;
  for (const [side, share] of [[-1, left], [1, right]] as const) {
    pier(heap, stone, side * (half + thick / 2), 0, thick, spring * (share > 0 ? 1 : 0.55), side * 7 + 3);
    for (let i = 0; i < Math.round(stones * share); i++) {
      const turn = ((i + 0.5) / stones) * most;
      const out = round + thick / 2;
      heap.add(new THREE.BoxGeometry(thick * (0.94 + 0.06 * Math.sin(i * 2.3 + side)), ((most * out) / stones) * 1.05, thick), stone, side * (-beyond + out * Math.cos(turn)), spring + out * Math.sin(turn), 0, [0, 0, side * turn]);
    }
  }
  // The keystone, where both bows still stand.
  if (left >= 1 && right >= 1) heap.add(new THREE.BoxGeometry(thick * 0.7, thick * 0.9, thick * 1.08), stone, 0, spring + Math.sqrt(Math.max((round + thick) ** 2 - beyond ** 2, 0)) - thick * 0.35, 0, [0, 0, Math.PI / 4]);
}

/**
 * The gap where the old road passes between two lands: a broken arch of pale stone, its fallen stones in the
 * grass, a thicket closing the gap to either side (`thicket`: its two tones, green on the jungle's side, dead
 * thorn on the dim land's), and the dark under the arch. Built looking along its own +z, at whoever comes up the
 * road; the dark behind it is -z.
 */
export function oldRoadGate(stone: THREE.MeshStandardMaterial, thicket: [string, string] = ['#2c302a', '#20231f']): THREE.Group {
  const gate = new THREE.Group();
  const pale = stone.clone();
  pale.color.set('#b4b2a8');
  const heap = new Heap();
  pointedArch(heap, pale, 4.2, 3.6, 2.5, 1, 0.45, 1.1);
  // What fell out of the broken bow lies where it struck.
  for (const [x, z, turn, big] of [[2.6, 1.7, 0.7, 0.9], [3.6, 0.6, 2.1, 0.7], [1.5, 2.6, 1.2, 0.6], [4.4, 2.2, 0.3, 0.55]]) {
    heap.add(new THREE.BoxGeometry(1.1 * big, 0.7 * big, 0.9 * big), pale, x, 0.22 * big, z, [0.3 * turn, turn, 0.2]);
  }
  // The thicket: in clumps, higher than a walker sees over.
  const [thorn, deep] = thicket.map((colour) => new THREE.MeshStandardMaterial({ color: colour, roughness: 1, flatShading: true }));
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const out = 4.4 + i * 1.9;
      heap.add(new THREE.DodecahedronGeometry(1.9 + (i % 3) * 0.35, 0), i % 2 ? deep : thorn, side * out, 1.3 + (i % 2) * 0.9, -0.9 - (i % 3) * 0.5, [i, side * i * 1.7, 0.4]);
      heap.add(new THREE.DodecahedronGeometry(1.5, 0), i % 2 ? thorn : deep, side * (out + 0.8), 3.4 + (i % 3) * 0.5, -1.6, [i * 2, i, side]);
    }
  }
  gate.add(heap.build());
  // The dark under the arch: beyond it the next land begins.
  const opening = new THREE.Shape([new THREE.Vector2(-2.6, 0), new THREE.Vector2(2.6, 0), new THREE.Vector2(2.6, 3.9), new THREE.Vector2(0, 6.6), new THREE.Vector2(-2.6, 3.9)]);
  const dark = new THREE.Mesh(new THREE.ShapeGeometry(opening), new THREE.MeshBasicMaterial({ color: '#090b0f' }));
  dark.position.set(0, 0, -0.75);
  gate.add(dark);
  return gate;
}
