import * as THREE from 'three';
import { batch } from './sculpt.ts';

/**
 * What stands at the side of the teachers of the seven later trades, so that their places can be told apart from
 * across the street: the weaver's loom, the gemcutter's bench with its grinding wheel, the runebinder's standing
 * stone, the tinker's bench, the scribe's desk, the wound dresser's cot and the scholar's table of finds; the
 * alchemist's bench with its still and the tanner's stretching rack, which the older trades got when making was
 * tied to a workplace (`STATIONS` in src/trades.ts); and the dig sites the delvers work at (`digSite`). Each is a few dozen plain shapes, faceted like the rest of the town's
 * small things, and joined into one mesh a material.
 * The side someone works at is the piece's own +z.
 */
export type Workshop = 'loom' | 'gembench' | 'runestone' | 'tinkerbench' | 'lectern' | 'cot' | 'finds' | 'still' | 'rack';
export const WORKSHOPS: readonly Workshop[] = ['loom', 'gembench', 'runestone', 'tinkerbench', 'lectern', 'cot', 'finds', 'still', 'rack'];

const matte = (colour: string, both = false): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: colour, roughness: 1, flatShading: true, side: both ? THREE.DoubleSide : THREE.FrontSide });
const metal = (colour: string): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: colour, roughness: 0.45, metalness: 0.65, flatShading: true });
const lit = (colour: string, strength: number): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: '#10141a', emissive: colour, emissiveIntensity: strength, flatShading: true });

/** The materials every piece shares. They are made once, on the first piece. */
let shared: ReturnType<typeof looks> | null = null;
const looks = () => ({
  linen: matte('#d8d0ba', true), silk: matte('#b4b0d6', true), blue: matte('#4a6aa8', true), thread: matte('#c8ccd8', true), wool: matte('#7a6a5a'),
  clay: matte('#b07a52', true), earth: matte('#6b523a'), flame: lit('#ffc46a', 3.2), straw: matte('#c8a85a'), paper: matte('#e4d8b4', true), ink: matte('#1c2430'), feather: matte('#f0ece0', true),
  peg: matte('#8a6240'),
  copper: metal('#c8703a'), iron: metal('#4a4e58'), brass: metal('#c9a25a'), grit: matte('#8f8c84'),
  hide: matte('#a8855a', true), leaf: matte('#5a8a5a'), bloom: matte('#8a5ab0'), tonic: lit('#6fe08a', 1.1), draught: lit('#b070ff', 1.1),
  glass: new THREE.MeshStandardMaterial({ color: '#bfe8e0', roughness: 0.2, metalness: 0.1, flatShading: true }),
  moon: lit('#bfe0ff', 1.6), garnet: lit('#ff3a2a', 1.2), rune: lit('#8fb8ff', 2.4), dust: lit('#ffd98a', 1.8), glaze: matte('#3a5a8a'),
});

/**
 * A delver's dig site: turned earth, a broken urn half out of the ground, a carved slab with one shard that still
 * holds a little light, and four pegs with a cord round the trench. `seed` turns the heaps, so no two look alike.
 */
export function digSite(seed: number): THREE.Group {
  const look = (shared ??= looks());
  const site = new THREE.Group();
  const part = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, turn: [number, number, number] = [0, 0, 0]): void => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(...turn);
    site.add(mesh);
  };
  // The spoil heaps beside the trench, and the trench's own dark floor.
  part(new THREE.DodecahedronGeometry(0.62, 0).scale(1.25, 0.42, 1), look.earth, -0.55, 0.12, 0.15, [0, seed, 0]);
  part(new THREE.DodecahedronGeometry(0.38, 0).scale(1.2, 0.4, 1), look.earth, 0.5, 0.08, -0.55, [0, seed * 2, 0]);
  part(new THREE.CylinderGeometry(0.62, 0.7, 0.06, 7), look.earth, 0.3, 0.03, 0.2);
  // The urn: a round belly with a narrow neck, lying on its side with the mouth broken open.
  const urn = new THREE.LatheGeometry([[0.0, 0], [0.16, 0.02], [0.27, 0.2], [0.25, 0.4], [0.13, 0.52], [0.15, 0.6]].map(([r, y]) => new THREE.Vector2(r, y)), 7, 0, Math.PI * 1.55);
  part(urn, look.clay, 0.32, 0.16, 0.18, [1.25, seed, 0.2]);
  part(new THREE.TetrahedronGeometry(0.11, 0), look.clay, 0.02, 0.07, 0.52, [0.4, seed, 0.9]);
  part(new THREE.TetrahedronGeometry(0.08, 0), look.clay, 0.62, 0.06, 0.5, [1.1, seed * 3, 0.3]);
  // A carved slab, cracked and leaning.
  part(new THREE.BoxGeometry(0.5, 0.62, 0.11), look.grit, -0.12, 0.26, -0.42, [-0.34, 0.5 + seed, 0.08]);
  part(new THREE.OctahedronGeometry(0.07, 0).scale(1, 1.6, 1), look.dust, 0.52, 0.12, -0.02, [0.3, seed, 0.5]);
  const corners: [number, number][] = [[-0.25, 0.75], [0.95, 0.7], [0.9, -0.3], [-0.2, -0.25]];
  corners.forEach(([x, z], k) => {
    part(new THREE.CylinderGeometry(0.025, 0.035, 0.42, 5), look.peg, x, 0.2, z, [0.06 * (k % 2 ? 1 : -1), 0, 0.05]);
    const [nx, nz] = corners[(k + 1) % 4];
    part(new THREE.CylinderGeometry(0.008, 0.008, Math.hypot(nx - x, nz - z), 4), look.paper, (x + nx) / 2, 0.34, (z + nz) / 2, [Math.PI / 2, 0, -Math.atan2(nx - x, nz - z)]);
  });
  // A delver's lantern hangs from a taller peg at one corner, so that the site can be found at night.
  part(new THREE.CylinderGeometry(0.03, 0.045, 1.25, 5), look.peg, -0.42, 0.62, 0.86, [0.04, 0, -0.05]);
  part(new THREE.BoxGeometry(0.34, 0.035, 0.035), look.peg, -0.28, 1.2, 0.86);
  part(new THREE.CylinderGeometry(0.07, 0.085, 0.16, 6), look.flame, -0.14, 1.05, 0.86);
  part(new THREE.ConeGeometry(0.1, 0.07, 6), look.iron, -0.14, 1.165, 0.86);
  part(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 6), look.iron, -0.14, 0.96, 0.86);
  batch(site);
  return site;
}

/**
 * `forge` is the smith's workplace and is built here like the others (Antonia, 2026-12-29: nobody found the forge,
 * which was a grey block with a slab on it). It is no `Workshop`: in town it keeps its old part in the sowing of
 * the trees, so none of them moved.
 */
export function workshop(kind: Workshop | 'forge', wood: THREE.Material, stone: THREE.Material): { group: THREE.Group; blocks: number } {
  const look = (shared ??= looks());
  const group = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, turn: [number, number, number] = [0, 0, 0]): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(...turn);
    group.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number, turn?: [number, number, number]): THREE.Mesh => add(new THREE.BoxGeometry(w, h, d), material, x, y, z, turn);
  const tube = (top: number, bottom: number, h: number, material: THREE.Material, x: number, y: number, z: number, sides = 7, turn?: [number, number, number]): THREE.Mesh =>
    add(new THREE.CylinderGeometry(top, bottom, h, sides), material, x, y, z, turn);
  /** A table: a top on four legs that are not quite straight. */
  const table = (w: number, d: number, h: number, x = 0, z = 0): void => {
    box(w, 0.07, d, wood, x, h, z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) tube(0.04, 0.05, h, wood, x + sx * (w / 2 - 0.09), h / 2, z + sz * (d / 2 - 0.08), 5, [sz * 0.04, 0, -sx * 0.04]);
  };
  /** A cogwheel lying flat: a disc with square teeth round it. */
  const cog = (r: number, material: THREE.Material, x: number, y: number, z: number, turn: [number, number, number] = [0, 0, 0], teeth = 8): void => {
    const wheel = new THREE.Group();
    wheel.position.set(x, y, z);
    wheel.rotation.set(...turn);
    const part = (geometry: THREE.BufferGeometry, px: number, pz: number, ry: number): void => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(px, 0, pz);
      mesh.rotation.y = ry;
      wheel.add(mesh);
    };
    part(new THREE.CylinderGeometry(r * 0.8, r * 0.8, r * 0.22, 10), 0, 0, 0);
    for (let n = 0; n < teeth; n++) {
      const a = (n / teeth) * Math.PI * 2;
      part(new THREE.BoxGeometry(r * 0.3, r * 0.22, r * 0.3), Math.sin(a) * r * 0.88, Math.cos(a) * r * 0.88, a);
    }
    group.add(wheel);
  };
  /** A thin cord or rod from one point to another. */
  const line = (from: [number, number, number], to: [number, number, number], r: number, material: THREE.Material): void => {
    const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 4), material);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    group.add(mesh);
  };
  let blocks = 1;
  switch (kind) {
    case 'forge': {
      // The hearth: a block of stone with a kerb round a bed of coals, and an ash hole in its front.
      box(1.5, 0.78, 1.1, stone, 0, 0.39, -0.2);
      box(1.64, 0.12, 1.24, stone, 0, 0.84, -0.2);
      box(1.2, 0.06, 0.78, look.ink, 0, 0.92, -0.16);
      box(0.46, 0.34, 0.06, look.ink, 0.1, 0.3, 0.36);
      for (const [x, z, r, a] of [[-0.3, -0.25, 0.15, 0.4], [0.02, -0.12, 0.19, 1.3], [0.33, -0.28, 0.14, 2.1], [-0.12, -0.42, 0.16, 0.9], [0.2, -0.46, 0.13, 2.8], [-0.4, 0.02, 0.11, 1.7], [0.36, 0.04, 0.1, 0.2]]) {
        add(new THREE.DodecahedronGeometry(r, 0).scale(1, 0.6, 1), look.flame, x, 0.97, z, [0.3, a, 0.2]);
      }
      // A bar left in the fire, glowing at the end that lies in the coals.
      box(0.34, 0.035, 0.05, look.flame, 0.02, 1.04, 0.02, [0, 1.25, 0.08]);
      box(0.4, 0.035, 0.05, look.iron, 0.13, 1.04, 0.36, [0, 1.25, 0]);
      // The back wall, the hood that gathers the smoke, and the chimney on it: what is seen from across the street.
      box(1.64, 1.6, 0.26, stone, 0, 1.7, -0.69);
      add(new THREE.CylinderGeometry(0.34, 1.04, 0.86, 4), look.iron, 0, 2.2, -0.24, [0, Math.PI / 4, 0]);
      box(0.5, 1.3, 0.5, stone, 0, 3.25, -0.36);
      box(0.66, 0.1, 0.66, stone, 0, 3.94, -0.36);
      line([-0.74, 0.9, 0.34], [-0.72, 1.78, 0.42], 0.03, look.iron);
      line([0.74, 0.9, 0.34], [0.72, 1.78, 0.42], 0.03, look.iron);
      // The bellows at the hearth's side: two boards with leather between them, a nozzle into the coals, a pole to work them.
      for (const z of [-0.5, 0.06]) tube(0.05, 0.06, 1.02, wood, -1.14, 0.51, z, 5, [0, 0, 0.03]);
      box(0.5, 0.05, 0.74, wood, -1.14, 1.03, -0.22, [0, 0, -0.1]);
      box(0.46, 0.22, 0.68, look.hide, -1.14, 1.17, -0.22);
      box(0.5, 0.05, 0.74, wood, -1.14, 1.31, -0.22, [0, 0, 0.12]);
      tube(0.03, 0.06, 0.4, look.iron, -0.78, 1.1, -0.22, 6, [0, 0, Math.PI / 2 - 0.15]);
      line([-1.14, 1.34, 0.1], [-1.3, 1.82, 0.72], 0.026, wood);
      // The anvil on its stump, with the hammer lying on it.
      tube(0.29, 0.33, 0.52, wood, 0.95, 0.26, 0.78, 8);
      box(0.36, 0.1, 0.24, look.iron, 0.95, 0.57, 0.78);
      box(0.2, 0.16, 0.16, look.iron, 0.95, 0.7, 0.78);
      box(0.58, 0.13, 0.22, look.iron, 0.93, 0.845, 0.78);
      add(new THREE.ConeGeometry(0.1, 0.32, 6), look.iron, 1.37, 0.85, 0.78, [0, 0, -Math.PI / 2]);
      box(0.16, 0.08, 0.08, look.iron, 0.82, 0.95, 0.8, [0, 0.5, 0]);
      tube(0.018, 0.022, 0.36, wood, 0.97, 0.95, 0.72, 5, [0, 0.5, Math.PI / 2]);
      // The quench tub with its hoops, and tongs leaning on the hearth.
      tube(0.32, 0.28, 0.5, wood, -0.62, 0.25, 0.84, 9);
      tube(0.285, 0.285, 0.02, look.glaze, -0.62, 0.47, 0.84, 9);
      for (const y of [0.12, 0.4]) add(new THREE.TorusGeometry(0.31, 0.018, 4, 9), look.iron, -0.62, y, 0.84, [Math.PI / 2, 0, 0]);
      line([-0.2, 0, 0.62], [-0.3, 0.92, 0.38], 0.016, look.iron);
      line([-0.12, 0, 0.6], [-0.36, 0.92, 0.4], 0.016, look.iron);
      // The fire lights whoever stands at it.
      const fire = new THREE.PointLight('#ff9a4a', 5, 9, 2);
      fire.position.set(0, 1.5, 0.3);
      group.add(fire);
      blocks = 1.5;
      break;
    }
    case 'still': {
      table(1.5, 0.75, 0.86);
      // The still: a copper pot over a small brazier, and its long neck running down into a glass.
      tube(0.13, 0.16, 0.12, look.iron, -0.42, 0.955, -0.05, 7);
      tube(0.105, 0.105, 0.02, look.flame, -0.42, 1.02, -0.05, 7);
      add(new THREE.SphereGeometry(0.17, 8, 6), look.copper, -0.42, 1.2, -0.05);
      add(new THREE.ConeGeometry(0.1, 0.2, 7), look.copper, -0.42, 1.43, -0.05);
      line([-0.42, 1.5, -0.05], [-0.2, 1.46, -0.05], 0.018, look.copper);
      line([-0.2, 1.46, -0.05], [0.16, 1.08, -0.05], 0.018, look.copper);
      tube(0.075, 0.06, 0.17, look.glass, 0.16, 0.98, -0.05, 7);
      tube(0.05, 0.05, 0.05, look.tonic, 0.16, 0.925, -0.05, 7);
      // Bottles in a row, each with a narrow neck, a mortar with its pestle, and jars on the shelf below.
      const bottles: [number, THREE.Material, number][] = [[-0.1, look.tonic, 0.16], [0.03, look.draught, 0.2], [0.16, look.glass, 0.14], [0.29, look.rune, 0.18], [0.42, look.tonic, 0.13]];
      for (const [x, liquid, tall] of bottles) {
        tube(0.045, 0.055, tall, liquid, x, 0.895 + tall / 2, 0.22, 6);
        tube(0.018, 0.022, 0.06, look.glass, x, 0.925 + tall, 0.22, 5);
      }
      tube(0.1, 0.065, 0.09, look.grit, 0.56, 0.94, -0.1, 8);
      line([0.56, 0.95, -0.1], [0.63, 1.12, -0.04], 0.016, wood);
      box(1.3, 0.04, 0.55, wood, 0, 0.3, 0);
      for (const [x, s] of [[-0.45, 0.13], [-0.14, 0.11], [0.2, 0.14], [0.5, 0.1]]) add(new THREE.SphereGeometry(s, 7, 5), look.clay, x, 0.32 + s * 0.9, 0.02);
      // Herbs hang to dry from a rail over the back of the bench.
      for (const x of [-0.7, 0.7]) box(0.05, 0.92, 0.05, wood, x, 1.34, -0.34);
      box(1.5, 0.05, 0.05, wood, 0, 1.8, -0.34);
      for (let n = 0; n < 6; n++) add(new THREE.ConeGeometry(0.06, 0.26 + (n % 3) * 0.04, 5), n % 2 ? look.bloom : look.leaf, -0.55 + n * 0.22, 1.63, -0.34, [Math.PI, n, 0]);
      blocks = 1.0;
      break;
    }
    case 'rack': {
      // A stretching frame that leans back, with a hide laced into it by cords all round.
      const lean = 0.2;
      const back = (y: number): number => -0.12 - (y - 0.93) * Math.tan(lean);
      for (const x of [-0.85, 0.85]) box(0.08, 1.95, 0.08, wood, x, 0.95, -0.12, [-lean, 0, 0]);
      for (const y of [0.28, 1.78]) box(1.78, 0.08, 0.08, wood, 0, y, back(y), [-lean, 0, 0]);
      add(new THREE.CircleGeometry(0.58, 9).scale(1.06, 1.1, 1), look.hide, 0, 1.03, back(1.03) + 0.01, [-lean, 0, 0.3]);
      for (let n = 0; n < 10; n++) {
        const a = (n / 10) * Math.PI * 2 + 0.2;
        const [hx, hy] = [Math.cos(a) * 0.6, 1.03 + Math.sin(a) * 0.62];
        // Each cord runs to the nearest bar of the frame: the posts at the sides, the rails above and below.
        const sideways = Math.abs(Math.cos(a)) > 0.72;
        const [fx, fy] = sideways ? [Math.sign(Math.cos(a)) * 0.82, hy + Math.sin(a) * 0.1] : [hx + Math.cos(a) * 0.12, Math.sin(a) > 0 ? 1.75 : 0.31];
        line([hx, hy, back(hy) + 0.01], [fx, fy, back(fy)], 0.008, look.paper);
      }
      // The scraping beam: a log on crossed legs with a hide laid over it, and the scraper lying on top.
      tube(0.13, 0.15, 1.35, wood, 1.45, 0.72, 0.35, 7, [Math.PI / 2 - 0.16, 0, 0]);
      for (const z of [-0.12, 0.72]) for (const side of [-1, 1]) box(0.06, 0.8, 0.06, wood, 1.45 + side * 0.14, 0.36 + (z > 0 ? -0.08 : 0.08), z, [0, 0, side * 0.38]);
      add(new THREE.CylinderGeometry(0.17, 0.17, 0.7, 7, 1, true, -Math.PI / 2, Math.PI), look.hide, 1.45, 0.74, 0.3, [Math.PI / 2 - 0.16, 0, 0]);
      box(0.3, 0.02, 0.06, look.iron, 1.45, 0.94, 0.42, [0, 0.3, 0]);
      // A tub of bark water, and two rolled hides waiting on the ground.
      tube(0.32, 0.27, 0.42, wood, -1.3, 0.21, 0.5, 9);
      tube(0.29, 0.29, 0.02, look.earth, -1.3, 0.38, 0.5, 9);
      tube(0.1, 0.1, 0.7, look.hide, -0.3, 0.1, 0.62, 7, [0.1, 0.5, Math.PI / 2]);
      tube(0.09, 0.09, 0.62, look.hide, -0.25, 0.27, 0.6, 7, [-0.1, 0.3, Math.PI / 2]);
      blocks = 1.2;
      break;
    }
    case 'loom': {
      // An upright frame loom: silver warp, and a hand's breadth of blue cloth already woven at its foot.
      for (const x of [-0.8, 0.8]) {
        box(0.1, 2.0, 0.1, wood, x, 1.0, 0, [0, 0, x * 0.012]);
        box(0.12, 0.08, 0.8, wood, x, 0.04, 0);
      }
      box(1.8, 0.1, 0.12, wood, 0, 1.96, 0);
      tube(0.07, 0.07, 1.62, wood, 0, 0.42, 0.02, 7, [0, 0, Math.PI / 2]);
      tube(0.025, 0.025, 1.66, wood, 0, 1.12, 0.06, 5, [0, 0, Math.PI / 2]);
      add(new THREE.PlaneGeometry(1.42, 1.34), look.thread, 0, 1.24, 0.01);
      add(new THREE.PlaneGeometry(1.42, 0.34), look.blue, 0, 0.66, 0.03);
      // The shuttle rests on the woven edge, and a basket of finished bolts stands at the weaver's feet.
      box(0.3, 0.04, 0.07, wood, 0.3, 0.85, 0.07, [0, 0.3, 0]);
      tube(0.34, 0.27, 0.3, look.straw, 1.25, 0.15, 0.35, 8);
      tube(0.11, 0.11, 0.62, look.linen, 1.2, 0.36, 0.32, 7, [0.2, 0.4, Math.PI / 2 - 0.5]);
      tube(0.1, 0.1, 0.58, look.silk, 1.33, 0.4, 0.4, 7, [-0.1, -0.5, Math.PI / 2 - 0.9]);
      tube(0.1, 0.1, 0.5, look.blue, 1.18, 0.33, 0.5, 7, [0.5, 0.2, 0.4]);
      blocks = 1.1;
      break;
    }
    case 'gembench': {
      table(1.4, 0.75, 0.86);
      // The grinding wheel: a stone disc on edge between two posts, turned by a crank.
      for (const z of [-0.14, 0.14]) box(0.06, 0.34, 0.05, wood, -0.38, 1.06, z);
      tube(0.2, 0.2, 0.07, look.grit, -0.38, 1.16, 0, 12, [Math.PI / 2, 0, 0]);
      tube(0.015, 0.015, 0.5, look.iron, -0.38, 1.16, 0.06, 5, [Math.PI / 2, 0, 0]);
      box(0.03, 0.16, 0.03, look.iron, -0.38, 1.09, 0.3);
      // A tray of stones waiting for the wheel, and three already cut on a square of dark cloth.
      box(0.42, 0.04, 0.28, wood, 0.34, 0.92, -0.12);
      for (const [x, z, s, stone] of [[0.22, -0.16, 0.06, look.grit], [0.36, -0.08, 0.07, look.moon], [0.46, -0.18, 0.05, look.grit], [0.3, -0.04, 0.045, look.garnet]] as [number, number, number, THREE.Material][])
        add(new THREE.DodecahedronGeometry(s, 0), stone, x, 0.97, z, [x * 9, z * 7, 0]);
      box(0.3, 0.012, 0.22, look.ink, 0.12, 0.902, 0.2, [0, 0.2, 0]);
      add(new THREE.OctahedronGeometry(0.045, 0).scale(1, 0.7, 1), look.moon, 0.06, 0.94, 0.2);
      add(new THREE.OctahedronGeometry(0.04, 0).scale(1, 0.7, 1), look.garnet, 0.17, 0.935, 0.24);
      add(new THREE.OctahedronGeometry(0.035, 0).scale(1, 0.7, 1), look.moon, 0.15, 0.93, 0.14);
      // A small brass burner to warm the setting wax, and a stool pushed half under.
      tube(0.05, 0.07, 0.1, look.brass, 0.56, 0.95, 0.22, 6);
      tube(0.2, 0.17, 0.06, wood, 0.15, 0.5, 0.62, 8);
      for (let n = 0; n < 3; n++) tube(0.025, 0.03, 0.5, wood, 0.15 + Math.sin(n * 2.1) * 0.13, 0.25, 0.62 + Math.cos(n * 2.1) * 0.13, 5);
      blocks = 1.0;
      break;
    }
    case 'runestone': {
      // A standing stone, leaning a little, with a column of marks that hold light.
      add(new THREE.DodecahedronGeometry(0.5, 0).scale(0.95, 1.9, 0.52), stone, 0, 0.88, 0, [0.05, 0.4, -0.06]);
      const marks: [number, number, number, number, number][] = [[0, 1.42, 0.26, 0.05, 0.5], [-0.07, 1.36, 0.2, 0.04, -0.7], [0.02, 1.08, 0.24, 0.05, 0], [0.08, 1.02, 0.14, 0.04, 1.1], [-0.06, 0.98, 0.14, 0.04, -1.1], [0, 0.7, 0.22, 0.05, 0.9], [0, 0.7, 0.22, 0.05, -0.9]];
      for (const [x, y, long, wide, lean] of marks) box(wide, long, 0.03, look.rune, x, y, 0.285 - Math.abs(y - 1.05) * 0.09, [0.05, 0, lean]);
      // Three flat stones lie round it, one mark each, and a bowl of glimmer dust stands on a low block.
      for (const [x, z, a] of [[-0.85, 0.5, 0.3], [0.8, 0.62, 1.4], [0.15, 1.0, 2.3]]) {
        add(new THREE.DodecahedronGeometry(0.22, 0).scale(1.1, 0.34, 0.9), stone, x, 0.07, z, [0, a, 0]);
        box(0.03, 0.022, 0.2, look.rune, x, 0.145, z, [0, a * 1.7, 0]);
      }
      box(0.4, 0.42, 0.4, stone, -0.75, 0.21, -0.25, [0, 0.5, 0]);
      tube(0.17, 0.09, 0.1, look.clay, -0.75, 0.47, -0.25, 8);
      tube(0.145, 0.145, 0.02, look.dust, -0.75, 0.51, -0.25, 8);
      blocks = 0.8;
      break;
    }
    case 'tinkerbench': {
      table(1.6, 0.8, 0.88);
      // A shelf under the top for the pots, and a board at the back hung with cogs.
      box(1.4, 0.04, 0.6, wood, 0, 0.3, 0);
      box(1.6, 0.7, 0.05, wood, 0, 1.27, -0.37);
      cog(0.17, look.copper, -0.5, 1.4, -0.33, [Math.PI / 2, 0, 0.2]);
      cog(0.11, look.brass, -0.2, 1.26, -0.33, [Math.PI / 2, 0, 0.5]);
      cog(0.14, look.iron, 0.42, 1.42, -0.33, [Math.PI / 2, 0, 0.1]);
      // On the bench: a vice, a spring, a half-built contraption with a funnel, and loose cogs.
      box(0.16, 0.14, 0.2, look.iron, -0.62, 0.99, 0.22);
      box(0.05, 0.12, 0.24, look.iron, -0.5, 1.0, 0.22);
      tube(0.012, 0.012, 0.3, look.iron, -0.6, 0.98, 0.36, 5, [0, 0, Math.PI / 2]);
      for (let n = 0; n < 5; n++) add(new THREE.TorusGeometry(0.045, 0.011, 4, 8), look.iron, -0.18, 0.935 + n * 0.028, 0.2, [Math.PI / 2, 0, n]);
      box(0.3, 0.22, 0.24, look.copper, 0.3, 1.03, 0.05, [0, 0.25, 0]);
      tube(0.1, 0.03, 0.14, look.brass, 0.3, 1.21, 0.05, 7);
      cog(0.09, look.brass, 0.47, 1.05, 0.14, [Math.PI / 2, 0.25, 0]);
      cog(0.07, look.copper, 0.02, 0.93, 0.28);
      cog(0.055, look.iron, 0.1, 0.93, 0.16);
      for (const [x, s] of [[-0.42, 0.14], [-0.1, 0.12], [0.28, 0.15]]) add(new THREE.SphereGeometry(s, 7, 5), look.clay, x, 0.32 + s * 0.9, 0.02);
      // A big wheel leans against one leg.
      cog(0.34, look.iron, 0.98, 0.36, 0.3, [Math.PI / 2 - 0.25, 0, 0.3], 10);
      blocks = 1.1;
      break;
    }
    case 'lectern': {
      // A slanted writing desk on a post, a sheet half written, inkwell and quill, and a rack of scrolls beside it.
      box(0.5, 0.06, 0.5, wood, 0, 0.03, 0);
      tube(0.05, 0.07, 1.0, wood, 0, 0.53, 0, 6);
      box(0.8, 0.05, 0.56, wood, 0, 1.08, 0.02, [0.42, 0, 0]);
      box(0.8, 0.05, 0.05, wood, 0, 0.97, 0.27, [0.42, 0, 0]);
      add(new THREE.PlaneGeometry(0.5, 0.36), look.paper, -0.06, 1.115, 0.03, [-Math.PI / 2 + 0.42, 0, 0.08]);
      for (let n = 0; n < 4; n++) box(0.34 - n * 0.03, 0.004, 0.012, look.ink, -0.08, 1.165 - n * 0.026, -0.08 + n * 0.058, [0.42, 0, 0.08]);
      tube(0.035, 0.045, 0.06, look.ink, 0.31, 1.2, -0.14, 6);
      add(new THREE.ConeGeometry(0.02, 0.34, 4), look.feather, 0.33, 1.36, -0.12, [0.3, 0, -0.35]);
      box(0.5, 0.5, 0.36, wood, 0.85, 0.25, -0.05, [0, -0.2, 0]);
      const ribbons = [look.blue, look.brass, look.garnet, look.silk];
      for (let n = 0; n < 6; n++) {
        const x = 0.7 + (n % 3) * 0.15;
        const z = -0.12 + Math.floor(n / 3) * 0.15;
        tube(0.05, 0.05, 0.4, look.paper, x, 0.62, z, 6, [0.12 * (n % 2 ? 1 : -1), 0, 0.1 * (n % 3 - 1)]);
        tube(0.054, 0.054, 0.05, ribbons[n % 4], x, 0.66, z, 6, [0.12 * (n % 2 ? 1 : -1), 0, 0.1 * (n % 3 - 1)]);
      }
      blocks = 0.8;
      break;
    }
    case 'cot': {
      // A low cot with a straw mattress, a pillow and a folded blanket, and a stool with what a dresser needs.
      for (const x of [-0.9, 0.9]) for (const z of [-0.36, 0.36]) tube(0.04, 0.045, 0.42, wood, x, 0.21, z, 5);
      box(1.95, 0.08, 0.84, wood, 0, 0.38, 0);
      box(1.85, 0.14, 0.76, look.linen, 0, 0.49, 0);
      box(0.42, 0.11, 0.56, look.linen, -0.66, 0.6, 0, [0, 0, 0.08]);
      box(0.5, 0.1, 0.7, look.wool, 0.6, 0.61, 0);
      box(0.9, 0.5, 0.06, wood, -0.96, 0.6, 0, [0, Math.PI / 2, 0]);
      tube(0.2, 0.17, 0.06, wood, 0.2, 0.5, 0.85, 8);
      for (let n = 0; n < 3; n++) tube(0.025, 0.03, 0.5, wood, 0.2 + Math.sin(n * 2.1) * 0.12, 0.25, 0.85 + Math.cos(n * 2.1) * 0.12, 5);
      tube(0.1, 0.06, 0.07, look.clay, 0.26, 0.565, 0.82, 8);
      for (const [x, z, a] of [[0.1, 0.9, 0.3], [0.14, 0.8, 1.2]]) tube(0.04, 0.04, 0.09, look.linen, x, 0.555, z, 7, [Math.PI / 2, 0, a]);
      // A bucket of clean water and a basket of linen at the foot of the cot.
      tube(0.17, 0.14, 0.3, wood, 1.3, 0.15, 0.4, 8);
      tube(0.15, 0.15, 0.02, look.glaze, 1.3, 0.27, 0.4, 8);
      tube(0.24, 0.19, 0.22, look.straw, 1.3, 0.11, -0.25, 8);
      for (let n = 0; n < 4; n++) tube(0.05, 0.05, 0.12, look.linen, 1.3 + Math.sin(n * 1.7) * 0.1, 0.25, -0.25 + Math.cos(n * 1.7) * 0.1, 7, [Math.PI / 2, 0, n]);
      blocks = 1.2;
      break;
    }
    case 'finds': {
      table(1.7, 0.8, 0.84);
      // What came out of the ground, laid out and numbered in the scholar's head: an urn pieced together, shards,
      // a slab with a spiral, old coins.
      const urn = new THREE.LatheGeometry([[0.0, 0], [0.1, 0.01], [0.17, 0.13], [0.16, 0.26], [0.08, 0.34], [0.1, 0.4]].map(([r, y]) => new THREE.Vector2(r, y)), 8);
      add(urn, look.clay, -0.55, 0.875, -0.08);
      for (const [x, z, s, a] of [[-0.2, 0.12, 0.08, 0.4], [-0.08, -0.12, 0.06, 1.3], [0.02, 0.16, 0.07, 2.2], [-0.3, -0.2, 0.05, 3.1]]) add(new THREE.TetrahedronGeometry(s, 0).scale(1, 0.4, 1), look.clay, x, 0.9, z, [0.2, a, 0.1]);
      add(new THREE.TetrahedronGeometry(0.07, 0).scale(1, 0.4, 1), look.glaze, 0.12, 0.9, -0.05, [0.1, 0.7, 0]);
      box(0.4, 0.06, 0.3, stone, 0.5, 0.905, 0.02, [0, 0.3, 0]);
      for (let n = 0; n < 7; n++) box(0.03, 0.012, 0.03, look.rune, 0.5 + Math.sin(n * 0.9) * (0.02 + n * 0.014), 0.94, 0.02 + Math.cos(n * 0.9) * (0.02 + n * 0.014));
      for (const [x, z] of [[0.2, 0.26], [0.27, 0.22], [0.23, 0.31]]) tube(0.03, 0.03, 0.008, look.brass, x, 0.88, z, 8);
      // A brush, an open notebook, and under the table a crate packed with straw.
      tube(0.012, 0.012, 0.22, wood, -0.25, 0.885, 0.3, 5, [0, 0.5, Math.PI / 2]);
      add(new THREE.PlaneGeometry(0.3, 0.22), look.paper, 0.72, 0.878, 0.26, [-Math.PI / 2, 0, -0.3]);
      box(0.6, 0.36, 0.45, wood, -0.35, 0.18, 0, [0, 0.15, 0]);
      box(0.52, 0.06, 0.38, look.straw, -0.35, 0.37, 0, [0, 0.15, 0]);
      // A bucket of earth with the trowel stuck in it, and a sieve leaning on a table leg.
      tube(0.18, 0.15, 0.3, wood, 1.15, 0.15, 0.3, 8);
      tube(0.165, 0.165, 0.04, look.earth, 1.15, 0.29, 0.3, 8);
      box(0.07, 0.2, 0.015, look.iron, 1.17, 0.38, 0.3, [0.2, 0.4, 0.1]);
      tube(0.016, 0.02, 0.16, wood, 1.19, 0.55, 0.33, 5, [0.2, 0, 0.1]);
      add(new THREE.TorusGeometry(0.24, 0.025, 4, 10), wood, 0.86, 0.26, 0.5, [0.35, 0, 0]);
      add(new THREE.CircleGeometry(0.23, 10), look.straw, 0.86, 0.26, 0.5, [0.35, 0, 0]);
      blocks = 1.1;
      break;
    }
  }
  batch(group);
  return { group, blocks };
}
