import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Glowmere's own trees, built here instead of loaded: slender saplings with a spray of small leaves,
 * and giants whose fluted trunks stand like towers and carry their canopy far overhead.
 * Each kind is one set of instances, so a whole forest costs a handful of draw calls.
 */

export interface TreeSpot {
  x: number;
  y: number;
  z: number;
  turn: number;
  /** Saplings: height in metres. Giants: radius of the trunk in metres. */
  size: number;
}

/** A sheet of small leaves on a clear background. It is white to grey, so each tree can tint it. */
function leafTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const pen = canvas.getContext('2d');
  if (pen) {
    let seed = 99;
    const rand = (): number => ((seed = (seed * 16807) % 2147483647) % 10000) / 10000;
    for (let i = 0; i < 95; i++) {
      // Leaves crowd towards the middle, so a card has a soft ragged outline instead of a square one.
      const a = rand() * 6.28;
      const d = Math.pow(rand(), 0.7) * 108;
      const shade = 150 + Math.floor(rand() * 105);
      pen.save();
      pen.translate(128 + Math.sin(a) * d, 128 + Math.cos(a) * d);
      pen.rotate(rand() * 6.28);
      pen.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
      pen.beginPath();
      pen.ellipse(0, 0, 13 + rand() * 7, 5 + rand() * 3, 0, 0, 6.28);
      pen.fill();
      pen.restore();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Many leaf cards, turned every way, filling an egg-shaped space: one crown. */
function crown(cards: number, card: number, centre: number, wide: number, tall: number, seed: number): THREE.BufferGeometry {
  const rand = (): number => ((seed = (seed * 16807) % 2147483647) % 10000) / 10000;
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < cards; i++) {
    const a = rand() * 6.28;
    const d = Math.sqrt(rand());
    const up = rand() * 2 - 1;
    const part = new THREE.PlaneGeometry(card * (0.75 + rand() * 0.5), card * (0.75 + rand() * 0.5));
    part.rotateX((rand() - 0.5) * 1.6);
    part.rotateY(rand() * 6.28);
    part.translate(Math.sin(a) * d * wide * Math.sqrt(1 - up * up * 0.8), centre + up * tall, Math.cos(a) * d * wide * Math.sqrt(1 - up * up * 0.8));
    parts.push(part);
  }
  return mergeGeometries(parts);
}

/** A trunk like a tower: it flares into the ground and has deep flutes running up it. */
function flutedTrunk(height: number): THREE.BufferGeometry {
  const geometry = new THREE.CylinderGeometry(1, 1, height, 30, 16, true);
  geometry.translate(0, height / 2, 0);
  const position = geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const angle = Math.atan2(position.getX(i), position.getZ(i));
    const flare = 1 + 1.5 * Math.exp(-y / 3.2);
    const flute = 1 + 0.11 * Math.cos(angle * 9 + Math.sin(y * 0.08) * 1.5) * (0.5 + Math.exp(-y / 9));
    const taper = 1 - 0.3 * (y / height);
    const r = flare * flute * taper;
    position.setX(i, position.getX(i) * r);
    position.setZ(i, position.getZ(i) * r);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function place(mesh: THREE.InstancedMesh, spots: TreeSpot[], scale: (spot: TreeSpot) => [number, number, number]): void {
  const dummy = new THREE.Object3D();
  spots.forEach((spot, i) => {
    dummy.position.set(spot.x, spot.y, spot.z);
    dummy.rotation.set(0, spot.turn, 0);
    dummy.scale.set(...scale(spot));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
}

function tint(mesh: THREE.InstancedMesh, tones: string[], pick: (i: number) => number): void {
  const colours = tones.map((tone) => new THREE.Color(tone));
  for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, colours[pick(i) % colours.length]);
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

/**
 * Adds the forest: slender saplings in loose groves, giants standing far apart. Each giant's trunk has
 * a material of its own, so one that stands between the camera and the player can fade by itself.
 */
export function forest(saplings: TreeSpot[], giants: TreeSpot[], bark: THREE.MeshStandardMaterial): { group: THREE.Group; trunks: THREE.MeshStandardMaterial[] } {
  const group = new THREE.Group();
  const leaves = new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 });

  // Saplings, modelled 7 m tall: a pale stem and a tall narrow spray of leaves.
  const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.14, 7, 6).translate(0, 3.5, 0), new THREE.MeshStandardMaterial({ color: '#b9c2bd', roughness: 1 }), saplings.length);
  const spray = new THREE.InstancedMesh(crown(30, 1.5, 5.1, 1.25, 2.2, 7), leaves, saplings.length);
  const slim = (spot: TreeSpot): [number, number, number] => [spot.size / 7, spot.size / 7, spot.size / 7];
  place(stem, saplings, slim);
  place(spray, saplings, slim);
  // Dusk teal for most, a silver-mint and a few in autumn amber.
  tint(spray, ['#2f8f80', '#3fa08c', '#2a7a78', '#6fb8a4', '#2f8f80', '#3a9486', '#c9963f'], (i) => (i * 7 + 3) % 7);

  // Giants, modelled 48 m tall for a trunk 1 m thick: the canopy hangs high above the haze.
  const tallBark = bark.clone();
  tallBark.map = bark.map?.clone() ?? null;
  tallBark.map?.repeat.set(5, 9);
  tallBark.color.set('#5f4a3e');
  const pillar = flutedTrunk(48);
  const trunks = giants.map((spot) => {
    const material = tallBark.clone();
    const trunk = new THREE.Mesh(pillar, material);
    trunk.position.set(spot.x, spot.y, spot.z);
    trunk.rotation.y = spot.turn;
    trunk.scale.set(spot.size, 1, spot.size);
    group.add(trunk);
    return material;
  });
  const canopy = new THREE.InstancedMesh(crown(38, 9, 39, 15, 7, 23), leaves, giants.length);
  place(canopy, giants, (spot) => [spot.size / 3, 1, spot.size / 3]);
  tint(canopy, ['#1f5f5c', '#266a60', '#1b5252', '#2f6f5c'], (i) => i);

  group.add(stem, spray, canopy);
  return { group, trunks };
}

/**
 * A cave: boulders heaped in a wide ring with a roof of slabs, open towards `face` (an angle in radians).
 * `room` is the radius of the floor inside. Returns the heap and the circles a walker cannot pass.
 */
export function cave(x: number, y: number, z: number, face: number, room: number, stone: THREE.Material): { group: THREE.Group; walls: { x: number; z: number; r: number }[] } {
  const group = new THREE.Group();
  const walls: { x: number; z: number; r: number }[] = [];
  let seed = 311;
  const rand = (): number => ((seed = (seed * 16807) % 2147483647) % 10000) / 10000;
  const boulder = (bx: number, by: number, bz: number, r: number, flat = 1): void => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), stone);
    rock.position.set(bx, by, bz);
    rock.rotation.set(rand() * 6, rand() * 6, rand() * 6);
    rock.scale.y = flat;
    group.add(rock);
  };
  // The wall: a ring of boulders with a gap for the mouth.
  const ring = room + 3.5;
  const stones = 20;
  for (let i = 0; i < stones; i++) {
    const a = face + Math.PI + ((i - (stones - 1) / 2) / ((stones - 1) / 2)) * (Math.PI - 0.34);
    const r = 4.2 + rand() * 1.6;
    const bx = Math.sin(a) * ring;
    const bz = Math.cos(a) * ring;
    boulder(bx, r * 0.6, bz, r, 1.25);
    walls.push({ x: x + bx, z: z + bz, r: r * 0.8 });
  }
  // The roof: flat slabs resting on the wall, and a few smaller rocks on top.
  for (let i = 0; i < 18; i++) {
    const a = rand() * 6.28;
    const d = Math.sqrt(rand()) * (room + 1);
    boulder(Math.sin(a) * d, 8.6 + rand() * 1.2, Math.cos(a) * d, 6 + rand() * 2.5, 0.36);
  }
  for (let i = 0; i < 8; i++) boulder((rand() - 0.5) * room * 1.6, 10.6 + rand(), (rand() - 0.5) * room * 1.6, 2 + rand() * 2, 0.7);
  // The dark inside, and pale caps that give it a faint light of its own.
  const dark = new THREE.Mesh(new THREE.SphereGeometry(room + 1.5, 18, 10, 0, 6.28, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#03080a', side: THREE.BackSide }));
  dark.position.y = 0.1;
  dark.scale.y = 0.72;
  group.add(dark);
  const cap = new THREE.MeshStandardMaterial({ color: '#12302e', emissive: '#7fe8d8', emissiveIntensity: 1.1 });
  for (let i = 0; i < 16; i++) {
    const a = rand() * 6.28;
    const d = 2 + rand() * (room - 2.5);
    const shroom = new THREE.Mesh(new THREE.SphereGeometry(0.16 + rand() * 0.14, 8, 5, 0, 6.28, 0, Math.PI / 2), cap);
    shroom.position.set(Math.sin(a) * d, 0.3 + rand() * 0.2, Math.cos(a) * d);
    group.add(shroom);
  }
  // A few lights of its own, or nothing could be seen in there.
  for (const [lx, lz] of [[0, 0], [room * 0.55, 0], [-room * 0.55, 0], [0, room * 0.55], [0, -room * 0.55]]) {
    const glow = new THREE.PointLight('#7fe8d8', 7, room * 1.3, 2);
    glow.position.set(lx, 2.2, lz);
    group.add(glow);
  }
  group.position.set(x, y, z);
  return { group, walls };
}
