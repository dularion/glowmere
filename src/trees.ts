import * as THREE from 'three';
import { grove, type TreeKind } from './treekinds.ts';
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

/**
 * How high a great tree's foot has to stand so that none of it hangs in the air. Its trunk flares out wide at the
 * ground, and on a slope the downhill side of that flare would float and show the sky under it. The lowest ground
 * under the flare decides, less a little, so the roots sink in all round. `trunk` is the trunk's radius.
 */
export function rooted(height: (x: number, z: number) => number, x: number, z: number, trunk: number): number {
  let low = height(x, z);
  for (let k = 0; k < 8; k++) low = Math.min(low, height(x + Math.sin((k * Math.PI) / 4) * trunk * 2.6, z + Math.cos((k * Math.PI) / 4) * trunk * 2.6));
  return low - 0.6;
}

/** A sheet of small leaves on a clear background. It is white to grey, so each tree can tint it. */
export function leafTexture(): THREE.CanvasTexture {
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
/**
 * Where a land's small trees stand in a walker's way (a playtester, 2026-12-30: "i can walk through trees"): a
 * ring round each trunk, as wide as the tree is tall allows, none for a tree that lost its size to something
 * built in its spot. Whoever sows a wood adds these to the land's obstacles. Until the small trees became real
 * trees (src/treekinds.ts) a walker passed through them, which suited the thin sprays they were.
 */
export function trunks(saplings: TreeSpot[]): { x: number; z: number; r: number }[] {
  return saplings.filter((tree) => tree.size > 0).map((tree) => ({ x: tree.x, z: tree.z, r: Math.max(0.38, 0.5 * Math.min(tree.size / 7, 1.2)) }));
}

export function forest(saplings: TreeSpot[], giants: TreeSpot[], bark: THREE.MeshStandardMaterial, tones?: { saplings: string[]; giants: string[] }, kinds?: TreeKind[]): { group: THREE.Group; trunks: THREE.MeshStandardMaterial[] } {
  const group = new THREE.Group();
  const leaves = new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 });

  // Saplings, modelled 7 m tall: a pale stem and a tall narrow spray of leaves.
  const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.14, 7, 6).translate(0, 3.5, 0), new THREE.MeshStandardMaterial({ color: '#b9c2bd', roughness: 1 }), saplings.length);
  const spray = new THREE.InstancedMesh(crown(30, 1.5, 5.1, 1.25, 2.2, 7), leaves, saplings.length);
  const slim = (spot: TreeSpot): [number, number, number] => [spot.size / 7, spot.size / 7, spot.size / 7];
  // With `kinds` the small trees are trees of those kinds (src/treekinds.ts), each at the spot a sapling had.
  const lots = kinds ? [] : saplings;
  if (kinds) group.add(grove(saplings, kinds));
  stem.count = spray.count = lots.length;
  place(stem, lots, slim);
  place(spray, lots, slim);
  // Dusk teal for most, a silver-mint and a few in autumn amber; a land may bring colours of its own.
  tint(spray, tones?.saplings ?? ['#2f8f80', '#3fa08c', '#2a7a78', '#6fb8a4', '#2f8f80', '#3a9486', '#c9963f'], (i) => (i * 7 + 3) % 7);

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
  tint(canopy, tones?.giants ?? ['#1f5f5c', '#266a60', '#1b5252', '#2f6f5c'], (i) => i);

  group.add(stem, spray, canopy);
  return { group, trunks };
}

/** The exposed rock face of a terrain ridge. Local +Z points out of the doorway. */
export function cave(x: number, y: number, z: number, face: number, room: number, stone: THREE.Material): { group: THREE.Group; walls: { x: number; z: number; r: number }[] } {
  const group = new THREE.Group();
  const walls: { x: number; z: number; r: number }[] = [];
  let seed = 311;
  const rand = (): number => ((seed = (seed * 16807) % 2147483647) % 10000) / 10000;
  const ring = room + 3.5;
  const entry = new THREE.Group();
  entry.rotation.y = face;
  entry.position.set(Math.sin(face) * ring, 0, Math.cos(face) * ring);
  group.add(entry);
  const glow = new THREE.MeshStandardMaterial({ color: '#264c50', emissive: room === 8 ? '#c098ff' : '#72fbe2', emissiveIntensity: 2 });
  function place(geo: THREE.BufferGeometry, mat: THREE.Material, u: number, v: number, depth: number) {
    const part = new THREE.Mesh(geo, mat);
    part.position.set(u, v, depth);
    entry.add(part);
    return part;
  }
  // Weathered ribs of stone rise from the apron and lean back into the hillside.
  const ledges: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const u = side * (6.7 + i * 3.5);
      const front = i < 3 ? 1.5 : 1 - 4 * Math.sin(u * 0.21) - 2 * Math.cos(u * 0.37);
      const height = (8.7 + Math.sin(u * 0.17) * 2.4 + rand() * 3.8) * Math.min(1, (54 - Math.abs(u)) / 18);
      const width = i === 0 ? 3.85 : 4 + rand() * 1.8;
      const column = new THREE.CylinderGeometry(width * 0.72, width, height + 3, 7, 3);
      const vertices = column.attributes.position;
      for (let j = 0; j < vertices.count; j++) {
        const vx = vertices.getX(j), vy = vertices.getY(j), vz = vertices.getZ(j);
        const t = vy / (height + 3) + 0.5;
        vertices.setXYZ(j, u + vx + side * t * (0.55 + 1.15 * Math.cos(u)), vy + (height - 3) / 2 + vx * 0.26 - vz * 0.31,
          front + (vz - width) * 1.42 - 2.5 * t + Math.sin(vx + vy) * 0.86);
      }
      ledges.push(column.toNonIndexed());
      // Broken shelves and talus interrupt the vertical seams at the foot of the cliff.
      if (i > 0) {
        const shelf = new THREE.DodecahedronGeometry(1).rotateY(rand() * 3)
          .scale(2.4 + rand() * 2, height * (0.28 + rand() * 0.26), 2.5)
          .rotateZ(side * (rand() - 0.5) * 0.68).translate(u, height * 0.17, front - 0.9);
        ledges.push(shelf);
        for (let k = 0; k < 3; k++) {
          const r = 0.3 + rand() * 0.74;
          const chip = new THREE.DodecahedronGeometry(r).scale(1.37, 0.74, 1)
            .rotateY(rand() * 6).translate(u + rand() * 3 - 1.5, 0.34, front + rand() * 2);
          ledges.push(chip);
        }
      }
      const distance = ring + front - 2.6;
      walls.push({ x: x + Math.sin(face) * distance + Math.cos(face) * u,
        z: z + Math.cos(face) * distance - Math.sin(face) * u, r: 2.9 });
    }
  }
  const cliff = mergeGeometries(ledges);
  cliff.computeVertexNormals();
  entry.add(new THREE.Mesh(cliff, stone));
  for (const ledge of ledges) ledge.dispose();
  // The recessed arch faces local +Z, directly down the approach.
  const opening = new THREE.Shape();
  opening.moveTo(-3.7, 0);
  opening.lineTo(-3.7, 3.5);
  opening.absarc(0, 3.5, 3.7, Math.PI, 0, true);
  opening.lineTo(3.7, 0);
  place(new THREE.ShapeGeometry(opening), new THREE.MeshBasicMaterial({ color: '#020309' }), 0, 0, -1.6);
  for (const side of [-1, 1]) {
    const u = side * 4.5;
    for (let i = 0; i < 3; i++) {
      place(new THREE.DodecahedronGeometry(1), stone, u, i * 2.5 + 1, -0.8).scale.set(2.1, 2.4, 3.2);
    }
    walls.push({ x: x + entry.position.x + Math.cos(face) * u, z: z + entry.position.z - Math.sin(face) * u, r: 2 });
    for (let i = 0; i < 3; i++) {
      place(new THREE.OctahedronGeometry(1), glow, side * 3.54, 1.1 + i * 0.97, 1.78).scale.set(0.19, 0.38, 0.19);
    }
  }
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * i / 10;
    place(new THREE.BoxGeometry(1.47, 1.65, 3.8), stone, 4 * Math.cos(a), 3.5 + 4 * Math.sin(a), 0).rotation.z = a - Math.PI / 2;
    place(new THREE.OctahedronGeometry(1), glow, 3.55 * Math.cos(a), 3.5 + 3.55 * Math.sin(a), 1.93)
      .scale.set(0.14, i === 5 ? 0.62 : 0.21, 0.14);
  }
  place(new THREE.DodecahedronGeometry(1), stone, 0, 9.6, -4).scale.set(8.5, 3.3, 6);
  group.position.set(x, y, z);
  return { group, walls };
}
