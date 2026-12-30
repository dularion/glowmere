import * as THREE from 'three';
import { drum, fuse, slab } from './stead.ts';

/**
 * A graveyard: a handful of graves round a monument with a light. Whoever is beaten rises here as a spirit and
 * walks back to where they fell (`src/spirit.ts`). Every land where people live has one, built the way its people
 * build: the elves' pale standing stones with a crystal at each foot, the farm country's field-stone headstones
 * inside a low wall, the shore's driftwood markers behind a rope with an old anchor in their middle.
 *
 * The yard's open side, where a spirit rises, is its own +z.
 */
export type Graves = 'elven' | 'farm' | 'shore';

/** How far before the yard's middle a spirit rises, towards the open side. */
export const GRAVE_STAND = 2.6;
/** How far the yard reaches from its middle. */
export const GRAVE_REACH = 5.2;
/** The Dawnglade's graveyard, south-east of the stone ring, looking at the way south. It is no prop of a plan: the glade is built by hand. */
export const GLADE_GRAVES = { x: 22, z: 30, turn: -1.57 };

/** Where the graves lie round the monument, which stands a little behind the middle: none before it, where the spirit rises. */
const PLOTS: [number, number][] = [
  [-3.1, -3.3], [-1.5, -3.9], [0.1, -4.1], [1.7, -3.8], [3.2, -3.1],
  [-3.9, -1.1], [3.9, -0.9], [-3.6, 1.0], [3.5, 1.2],
];
const MONUMENT = { x: 0, z: -1.5 };

/**
 * Builds one. `lie(x, z)` is how high the ground lies at a spot of the yard above the ground under its middle, so
 * that every stone stands on the slope it is on. `walls` are the pieces a walker cannot pass through. `masonry`
 * is the stone the land's houses are built of: the farm country's yard is walled and set with it.
 */
export function graveyard(style: Graves, seed: number, lie: (x: number, z: number) => number, masonry?: THREE.Material): { group: THREE.Group; walls: { x: number; z: number; r: number }[] } {
  const group = new THREE.Group();
  const walls: { x: number; z: number; r: number }[] = [{ x: MONUMENT.x, z: MONUMENT.z, r: 0.85 }];
  let dice = seed * 9301 + 49297;
  const rand = (): number => ((dice = (dice * 16807) % 2147483647) % 10000) / 10000;
  const dull = (colour: string): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: colour, roughness: 1, flatShading: true });
  const lit = (colour: string, strength: number): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: '#10161a', emissive: colour, emissiveIntensity: strength, flatShading: true });
  /** Sets a shape on the ground at a spot, `up` above it. */
  const put = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, up: number, z: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, lie(x, z) + up, z);
    group.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, d: number): THREE.BoxGeometry => new THREE.BoxGeometry(w, h, d);
  const post = (top: number, foot: number, h: number, sides = 6): THREE.CylinderGeometry => new THREE.CylinderGeometry(top, foot, h, sides);
  /** Round the yard's back and sides, leaving the front open: one spot every `step` metres. */
  const round = (step: number, each: (x: number, z: number, turn: number, i: number) => void): void => {
    const from = 0.62, to = Math.PI * 2 - 0.62, count = Math.round(((to - from) * GRAVE_REACH) / step);
    for (let i = 0; i <= count; i++) {
      const turn = from + ((to - from) * i) / count;
      each(Math.sin(turn) * GRAVE_REACH, Math.cos(turn) * GRAVE_REACH, turn, i);
    }
  };
  const light = (colour: string, strength: number, high: number): void => {
    const lamp = new THREE.PointLight(colour, strength, 15, 2);
    lamp.position.set(MONUMENT.x, lie(MONUMENT.x, MONUMENT.z) + high, MONUMENT.z + 0.5);
    group.add(lamp);
  };

  if (style === 'farm') {
    const stone = masonry ?? dull('#8f8b80'), old = masonry ?? dull('#77736a'), earth = dull('#5b4a39'), iron = dull('#2c2e31'), flame = lit('#ffdf9c', 2.6);
    // A low wall of field stones, a little uneven, with a taller stone at each end of the opening.
    round(1.15, (x, z, turn, i) => {
      const tall = 0.55 + rand() * 0.22;
      put(slab(1.3, tall, 0.46), i % 3 === 1 ? old : stone, x, tall / 2 - 0.06, z).rotation.y = turn + Math.PI / 2;
      walls.push({ x, z, r: 0.5 });
    });
    for (const side of [-1, 1]) put(slab(0.52, 1.15, 0.52), old, Math.sin(0.62) * GRAVE_REACH * side, 0.5, Math.cos(0.62) * GRAVE_REACH);
    for (const [gx, gz] of PLOTS) {
      const [x, z, tall, wide] = [gx + rand() * 0.5 - 0.25, gz + rand() * 0.4 - 0.2, 0.5 + rand() * 0.45, 0.42 + rand() * 0.16];
      // Each stone looks at the monument, and has settled a little to one side over the years.
      const turn = Math.atan2(MONUMENT.x - x, MONUMENT.z - z) + rand() * 0.3 - 0.15, lean = rand() * 0.2 - 0.1;
      const head = put(slab(wide, tall, 0.13), rand() < 0.4 ? old : stone, x, tall / 2 - 0.05, z);
      head.rotation.set(0, turn, lean, 'YXZ');
      const top = put(drum(wide / 2, wide / 2, 0.13, 9), head.material as THREE.Material, x - Math.sin(lean) * Math.cos(turn) * tall, tall - 0.06, z + Math.sin(lean) * Math.sin(turn) * tall);
      top.rotation.set(Math.PI / 2, turn, lean, 'YXZ');
      const mound = put(new THREE.SphereGeometry(0.5, 7, 5), earth, x + Math.sin(turn) * 0.95, -0.02, z + Math.cos(turn) * 0.95);
      mound.scale.set(0.8, 0.26, 1.55);
      mound.rotation.y = turn;
      walls.push({ x, z, r: 0.34 });
    }
    // The monument: a pillar on two steps with a lantern that is never let go out.
    const [mx, mz] = [MONUMENT.x, MONUMENT.z];
    put(slab(1.7, 0.3, 1.7), old, mx, 0.1, mz);
    put(slab(1.25, 0.3, 1.25), stone, mx, 0.4, mz);
    put(drum(0.27, 0.36, 2.1, 6), stone, mx, 1.6, mz);
    put(slab(0.74, 0.14, 0.74), old, mx, 2.72, mz);
    put(box(0.3, 0.36, 0.3), flame, mx, 2.98, mz);
    for (const [ax, az] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) put(box(0.045, 0.44, 0.045), iron, mx + ax, 3.0, mz + az);
    put(new THREE.ConeGeometry(0.34, 0.26, 4), iron, mx, 3.34, mz).rotation.y = Math.PI / 4;
    light('#ffd9a0', 9, 3);
  } else if (style === 'elven') {
    const pale = dull('#cdd5d0'), grey = dull('#aab5b3'), moss = dull('#55704c'), silver = new THREE.MeshStandardMaterial({ color: '#b9c6cc', roughness: 0.35, metalness: 0.6, flatShading: true }), glow = lit('#8ff5e4', 2.4);
    // No wall: a ring of low pale stones, with gaps where the moss has taken one.
    round(1.7, (x, z, turn) => {
      if (rand() < 0.22) return;
      const stone = put(new THREE.DodecahedronGeometry(0.3 + rand() * 0.12), rand() < 0.5 ? pale : grey, x, 0.08, z);
      stone.scale.set(1.3, 0.62, 0.9);
      stone.rotation.y = turn + rand();
    });
    for (const [gx, gz] of PLOTS) {
      const [x, z, tall] = [gx + rand() * 0.5 - 0.25, gz + rand() * 0.4 - 0.2, 1.05 + rand() * 0.65];
      const turn = Math.atan2(MONUMENT.x - x, MONUMENT.z - z);
      // A slender standing stone, a bed of moss before it, and at its foot a crystal that keeps a little light.
      put(post(0.06, 0.2, tall, 5), rand() < 0.35 ? grey : pale, x, tall / 2 - 0.05, z).rotation.set(rand() * 0.14 - 0.07, rand() * 3, rand() * 0.14 - 0.07);
      const bed = put(new THREE.SphereGeometry(0.5, 7, 5), moss, x + Math.sin(turn) * 0.9, -0.03, z + Math.cos(turn) * 0.9);
      bed.scale.set(0.74, 0.2, 1.5);
      bed.rotation.y = turn;
      put(new THREE.OctahedronGeometry(0.11), glow, x + Math.sin(turn) * 0.3, 0.2, z + Math.cos(turn) * 0.3).rotation.y = rand() * 3;
      walls.push({ x, z, r: 0.3 });
    }
    // The monument: a tall stone that carries a crystal in a silver ring.
    const [mx, mz] = [MONUMENT.x, MONUMENT.z];
    const foot = put(post(0.95, 1.1, 0.24, 9), grey, mx, 0.08, mz);
    foot.scale.z = 0.8;
    put(post(0.15, 0.42, 3.1, 6), pale, mx, 1.7, mz);
    put(new THREE.TorusGeometry(0.44, 0.04, 6, 18), silver, mx, 3.62, mz);
    put(new THREE.OctahedronGeometry(0.25), glow, mx, 3.62, mz).scale.y = 1.5;
    light('#a9f7ea', 10, 3.6);
  } else {
    const wood = dull('#8b7b67'), grey = dull('#6f6557'), rope = dull('#b9a985'), stone = dull('#7e7b73'), sand = dull('#cbb88c'), iron = new THREE.MeshStandardMaterial({ color: '#3a3d41', roughness: 0.7, metalness: 0.4, flatShading: true }), flame = lit('#ffd28a', 2.6);
    // Short posts with a rope slung from one to the next.
    const strung: [number, number][] = [];
    round(2.3, (x, z) => {
      put(post(0.07, 0.09, 0.95, 5), rand() < 0.5 ? wood : grey, x, 0.4, z).rotation.set(rand() * 0.12 - 0.06, 0, rand() * 0.12 - 0.06);
      const last = strung.at(-1);
      if (last) {
        const [mx, mz, length] = [(x + last[0]) / 2, (z + last[1]) / 2, Math.hypot(x - last[0], z - last[1])];
        put(box(length, 0.045, 0.045), rope, mx, 0.62, mz).rotation.y = Math.atan2(last[1] - z, x - last[0]);
      }
      strung.push([x, z]);
      walls.push({ x, z, r: 0.3 });
    });
    for (const [gx, gz] of PLOTS) {
      const [x, z, tall] = [gx + rand() * 0.5 - 0.25, gz + rand() * 0.4 - 0.2, 0.75 + rand() * 0.4];
      const turn = Math.atan2(MONUMENT.x - x, MONUMENT.z - z) + rand() * 0.3 - 0.15, lean = rand() * 0.26 - 0.13;
      // A plank of driftwood with a board nailed askew across it, in a heap of stones, on a mound of sand.
      const tint = rand() < 0.5 ? wood : grey;
      put(box(0.2, tall, 0.05), tint, x, tall / 2 - 0.08, z).rotation.set(0, turn, lean, 'YXZ');
      put(box(0.5, 0.13, 0.045), tint, x - Math.sin(lean) * Math.cos(turn) * tall * 0.7, tall * 0.68, z + Math.sin(lean) * Math.sin(turn) * tall * 0.7).rotation.set(0, turn, lean + 0.35 + rand() * 0.3, 'YXZ');
      for (let i = 0; i < 3; i++) put(new THREE.DodecahedronGeometry(0.13 + rand() * 0.06), stone, x + Math.sin(turn + i * 2.1) * 0.22, 0.04, z + Math.cos(turn + i * 2.1) * 0.22).rotation.y = rand() * 3;
      const mound = put(new THREE.SphereGeometry(0.5, 7, 5), sand, x + Math.sin(turn) * 0.95, -0.03, z + Math.cos(turn) * 0.95);
      mound.scale.set(0.8, 0.24, 1.55);
      mound.rotation.y = turn;
      walls.push({ x, z, r: 0.3 });
    }
    // The monument: an old anchor set upright in a heap of stones, a ship's lantern hung from its stock.
    const [mx, mz] = [MONUMENT.x, MONUMENT.z];
    put(post(0.85, 1.05, 0.42, 7), stone, mx, 0.12, mz);
    put(post(0.07, 0.09, 2.3, 6), iron, mx, 1.4, mz);
    put(post(0.055, 0.055, 1.25, 6), iron, mx, 2.3, mz).rotation.z = Math.PI / 2;
    put(new THREE.TorusGeometry(0.15, 0.04, 6, 12), iron, mx, 2.68, mz);
    const arms = put(new THREE.TorusGeometry(0.62, 0.075, 6, 12, Math.PI), iron, mx, 0.98, mz);
    arms.rotation.z = Math.PI;
    for (const side of [-1, 1]) put(new THREE.ConeGeometry(0.17, 0.34, 4), iron, mx + side * 0.62, 1.06, mz).rotation.z = side * 0.5;
    put(box(0.03, 0.34, 0.03), iron, mx + 0.5, 2.1, mz);
    put(box(0.2, 0.26, 0.2), flame, mx + 0.5, 1.82, mz);
    put(new THREE.ConeGeometry(0.2, 0.14, 4), iron, mx + 0.5, 2.02, mz).rotation.y = Math.PI / 4;
    light('#ffcf8c', 9, 2.2);
  }
  fuse(group);
  return { group, walls };
}
