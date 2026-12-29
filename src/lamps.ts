import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * The elves' way lamps: a post that curls over like a young fern, a lantern hanging from its tip. The glade
 * stands them one by one (src/world.ts); a land with many of them along its ways takes `fernLamps`, which draws
 * them all as a handful of meshes.
 */

export interface LampLooks {
  wood: THREE.Material;
  gold: THREE.Material;
  flames: THREE.MeshStandardMaterial[];
}

/** Where a way lamp throws its pool of light: under the lantern, this far towards the way and this high. */
export const LAMP_POOL = { out: 0.8, up: 2.5 };

/** The looks of the lamps along the ways: dark wood, old gold, and flames in warm, teal and pale warm by turns. */
export const wayLampLooks = (): LampLooks => ({
  wood: new THREE.MeshStandardMaterial({ color: '#5a4030', roughness: 1 }),
  gold: new THREE.MeshStandardMaterial({ color: '#c9a25a', roughness: 0.5, metalness: 0.5 }),
  flames: ['#ffc061', '#8ff5e4', '#ffd9a0'].map((c) => new THREE.MeshStandardMaterial({ color: '#201408', emissive: c, emissiveIntensity: 1.5 })),
});

/** The pool of light of the way lamp with this number: every third one is teal, the others warm. */
export const wayLampLight = (index: number): THREE.PointLight => new THREE.PointLight(index % 3 === 1 ? '#8ff5e4' : '#ffc061', 11, 16, 2);

/** The lantern itself: a glowing drop inside two thin rings, hanging from y = 0 downwards. */
export function lantern(looks: LampLooks, flame: number): THREE.Group {
  const group = new THREE.Group();
  const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 1), looks.flames[flame % looks.flames.length]);
  drop.scale.set(1, 1.6, 1);
  drop.position.y = -0.36;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.16, 6), looks.gold);
  cap.position.y = -0.06;
  group.add(drop, cap);
  for (const turn of [0, Math.PI / 2]) {
    const cage = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 4, 12), looks.gold);
    cage.scale.y = 1.45;
    cage.rotation.y = turn;
    cage.position.y = -0.36;
    group.add(cage);
  }
  return group;
}

/** A post that curls over like a young fern, with a lantern hanging from its tip. The curl runs towards its own -x. */
export function fernLamp(looks: LampLooks, flame: number): THREE.Group {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.05, 1.5, 0),
    new THREE.Vector3(0.0, 2.7, 0),
    new THREE.Vector3(-0.3, 3.25, 0),
    new THREE.Vector3(-0.75, 3.2, 0),
    new THREE.Vector3(-0.85, 2.9, 0),
  ]);
  const post = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.055, 5), looks.wood);
  post.castShadow = true;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 0.3, 6), looks.wood);
  foot.position.y = 0.15;
  const hung = lantern(looks, flame);
  hung.position.set(-0.85, 2.9, 0);
  group.add(post, foot, hung);
  return group;
}

/** A lamp of a row: where its foot stands, which way its curl points (a turn about y), and which flame it carries. */
export interface LampSpot {
  x: number;
  y: number;
  z: number;
  turn: number;
  flame: number;
}

/**
 * A whole land's fern lamps, drawn as one mesh a material (wood, gold, and one for each colour of flame) instead
 * of six meshes a lamp. They are the same lamp `fernLamp` builds: its parts are taken from one and joined.
 */
/** A lamp's shapes, sorted by what they are made of and set where they stand in the lamp. */
function partsOf(model: THREE.Object3D): Map<THREE.Material, THREE.BufferGeometry[]> {
  model.updateMatrixWorld(true);
  const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  model.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const shape = (part.geometry as THREE.BufferGeometry).clone().applyMatrix4(part.matrixWorld);
    parts.set(part.material, [...(parts.get(part.material) ?? []), shape.index ? shape.toNonIndexed() : shape]);
  });
  return parts;
}

/** The same shapes at every one of some spots, as one mesh. */
function standAt(group: THREE.Group, material: THREE.Material, shapes: THREE.BufferGeometry[], those: Omit<LampSpot, 'flame'>[]): void {
  if (!those.length) return;
  const at = new THREE.Object3D();
  const mesh = new THREE.InstancedMesh(mergeGeometries(shapes), material, those.length);
  those.forEach((spot, i) => {
    at.position.set(spot.x, spot.y, spot.z);
    at.rotation.set(0, spot.turn, 0);
    at.updateMatrix();
    mesh.setMatrixAt(i, at.matrix);
  });
  group.add(mesh);
}

/** How far out from its post and how high a street lantern hangs: its light stands there. */
export const STREET_LAMP = { out: 0.62, up: 2.75 };

/**
 * A town's street lanterns (Antonia, 2026-12-29, on Stagwall): an iron post on a stone foot with an arm, and a
 * glazed lantern under a little roof hanging from it. All of a land's as three meshes. The arm reaches towards a
 * lamp's own -x, as the fern lamp's curl does.
 */
export function streetLamps(spots: Omit<LampSpot, 'flame'>[]): THREE.Group {
  const iron = new THREE.MeshStandardMaterial({ color: '#2b2e33', roughness: 0.6, metalness: 0.5, flatShading: true });
  const glass = new THREE.MeshStandardMaterial({ color: '#201408', emissive: '#ffc667', emissiveIntensity: 2.1 });
  const stone = new THREE.MeshStandardMaterial({ color: '#8d8676', roughness: 1, flatShading: true });
  const model = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z = 0, lean = 0): void => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.z = lean;
    model.add(mesh);
  };
  const hang = -STREET_LAMP.out;
  add(new THREE.BoxGeometry(0.36, 0.32, 0.36), stone, 0, 0.16);
  add(new THREE.CylinderGeometry(0.05, 0.075, 3.05, 6), iron, 0, 1.84);
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 6), iron, 0, 0.95);
  add(new THREE.SphereGeometry(0.08, 6, 5), iron, 0, 3.4);
  add(new THREE.BoxGeometry(0.72, 0.055, 0.055), iron, hang / 2 - 0.03, 3.26);
  add(new THREE.BoxGeometry(0.5, 0.045, 0.045), iron, -0.19, 3.05, 0, -0.75);
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 4), iron, hang, 3.17);
  add(new THREE.ConeGeometry(0.2, 0.17, 6), iron, hang, 3.04);
  add(new THREE.CylinderGeometry(0.14, 0.1, 0.3, 6), glass, hang, 2.8);
  add(new THREE.CylinderGeometry(0.11, 0.07, 0.06, 6), iron, hang, 2.62);
  const group = new THREE.Group();
  for (const [material, shapes] of partsOf(model)) standAt(group, material, shapes, spots);
  return group;
}

export function fernLamps(looks: LampLooks, spots: LampSpot[]): THREE.Group {
  const group = new THREE.Group();
  const parts = partsOf(fernLamp(looks, 0));
  const row = (material: THREE.Material, shapes: THREE.BufferGeometry[], those: LampSpot[]): void => standAt(group, material, shapes, those);
  for (const [material, shapes] of parts) {
    if (material !== looks.flames[0]) row(material, shapes, spots);
    else looks.flames.forEach((flame, f) => row(flame, shapes, spots.filter((spot) => spot.flame % looks.flames.length === f)));
  }
  return group;
}
