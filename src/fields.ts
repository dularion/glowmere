import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FIELDS, FIELD_PROPS, FIELD_WAYS, inField, type Crop, type Field } from './fieldplan.ts';

/**
 * What grows in the fields of the Sheaflands: corn taller than a man, wheat to the hip, the stubble of a reaped
 * field, and the dark stalks of the field the Dimming has got into. Every field is one instanced mesh of a small
 * faceted plant, set in rows as a plough leaves them, each plant a little turned and of its own size. The plants
 * sway together in the evening wind (one `time` uniform). Nothing here stops a walker: one walks between the rows.
 */

const SOIL: Record<Crop, string> = { corn: '#6b5536', wheat: '#b0934c', stubble: '#a68c55', blight: '#3a2f3c' };

/** Tints a spot of the ground to the soil of the field it lies in; the edge wanders and fades over a pace or two. */
const soil = new THREE.Color();
export function fieldTint(x: number, z: number, tint: THREE.Color): void {
  for (const field of FIELDS) {
    const inside = inField(field, x, z) + Math.sin(x * 0.83 + z * 0.31) * 0.7 + Math.cos(z * 0.97 - x * 0.2) * 0.5;
    if (inside <= -1.2) continue;
    const share = Math.min(Math.max((inside + 1.2) / 2.6, 0), 1);
    // Furrows: a darker line every pace and a half, across the field.
    const [c, s] = [Math.cos(field.turn), Math.sin(field.turn)];
    const across = -(x - field.x) * s + (z - field.z) * c;
    const furrow = field.crop === 'wheat' ? 0 : 0.5 + 0.5 * Math.sin((across / 1.5) * Math.PI * 2);
    tint.lerp(soil.set(SOIL[field.crop]).multiplyScalar(1 - furrow * 0.16), share * 0.92);
    return;
  }
}

/** A shape in one colour: the plants are painted at their corners, so one material serves them all. */
function tinted(geometry: THREE.BufferGeometry, colour: string): THREE.BufferGeometry {
  const made = geometry.index ? geometry.toNonIndexed() : geometry;
  const tone = new THREE.Color(colour);
  const count = made.attributes.position.count;
  const colours = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colours.set([tone.r, tone.g, tone.b], i * 3);
  made.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  made.deleteAttribute('uv');
  return made;
}

/** A leaf: a narrow strip that leaves the stalk at `from`, rises and then droops to its tip. */
function leaf(from: number, turn: number, long: number, droop: number, wide: number): THREE.BufferGeometry {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const spine: [number, number][] = [[0, from], [long * 0.45, from + long * 0.5], [long * 0.85, from + long * 0.5 - droop * 0.5], [long, from + long * 0.3 - droop]];
  const points: number[] = [];
  for (let k = 0; k < spine.length - 1; k++) {
    const [a, b] = [spine[k], spine[k + 1]];
    const [wa, wb] = [wide * (1 - k / 3), wide * (1 - (k + 1) / 3)];
    const corner = (out: number, y: number, side: number): number[] => [c * out - s * side, y, s * out + c * side];
    points.push(...corner(a[0], a[1], -wa), ...corner(b[0], b[1], -wb), ...corner(b[0], b[1], wb), ...corner(a[0], a[1], -wa), ...corner(b[0], b[1], wb), ...corner(a[0], a[1], wa));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const bare = (geometry: THREE.BufferGeometry): THREE.BufferGeometry => {
  geometry.deleteAttribute('uv');
  return geometry;
};

/** One plant of a crop, standing at nought. */
function plant(crop: Crop): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  if (crop === 'corn' || crop === 'blight') {
    const sick = crop === 'blight';
    const [stalk, green, pale] = sick ? ['#3b3342', '#4a3d52', '#8d80aa'] : ['#718f3c', '#86a644', '#d9bf62'];
    parts.push(tinted(new THREE.CylinderGeometry(0.018, 0.034, sick ? 1.7 : 2.15, 4).translate(0, sick ? 0.85 : 1.075, 0), stalk));
    const leaves: [number, number, number, number][] = sick
      ? [[0.4, 0.3, 0.6, 0.7], [0.7, 2.3, 0.62, 0.8], [1.0, 4.2, 0.55, 0.75], [1.25, 1.2, 0.5, 0.7]]
      : [[0.35, 0.3, 0.6, 0.28], [0.7, 2.4, 0.66, 0.3], [1.05, 4.3, 0.62, 0.26], [1.35, 1.3, 0.56, 0.24], [1.62, 3.4, 0.46, 0.2]];
    for (const [from, turn, long, droop] of leaves) parts.push(tinted(leaf(from, turn, long, droop, 0.06), green));
    // The cob in its husk, and the tassel at the top.
    parts.push(tinted(new THREE.ConeGeometry(0.055, 0.3, 5).rotateZ(-0.5).translate(0.09, sick ? 0.9 : 1.12, 0), pale));
    if (!sick) parts.push(tinted(new THREE.ConeGeometry(0.035, 0.3, 4).translate(0, 2.28, 0), '#d8c98a'));
  } else if (crop === 'wheat') {
    for (let n = 0; n < 6; n++) {
      const turn = n * 1.05 + 0.3;
      const [out, top] = [0.1 + (n % 3) * 0.07, 0.72 + (n % 2) * 0.14];
      const [x, z] = [Math.cos(turn) * out, Math.sin(turn) * out];
      const blade = new THREE.BufferGeometry();
      blade.setAttribute('position', new THREE.Float32BufferAttribute([x * 0.2 - 0.02, 0, z * 0.2, x * 0.2 + 0.02, 0, z * 0.2, x, top, z], 3));
      blade.computeVertexNormals();
      parts.push(tinted(blade, '#c2a34a'));
      parts.push(tinted(new THREE.OctahedronGeometry(0.04, 0).scale(1, 3, 1).translate(x * 1.08, top + 0.08, z * 1.08), '#e3c463'));
    }
  } else {
    for (let n = 0; n < 5; n++) parts.push(tinted(new THREE.ConeGeometry(0.03, 0.16 + (n % 2) * 0.06, 4).translate(Math.cos(n * 1.3) * 0.16, 0.09, Math.sin(n * 1.3) * 0.16), '#bda263'));
  }
  return mergeGeometries(parts.map(bare));
}

/** How far apart the rows lie and the plants stand in them. */
const SPACING: Record<Crop, [rows: number, plants: number]> = { corn: [1.5, 0.72], wheat: [0.86, 0.86], stubble: [1.1, 1.1], blight: [1.5, 0.9] };

const mulberry = (seed: number) => (): number => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const nearWay = (x: number, z: number): number => {
  let best = Infinity;
  for (const [ax, az, bx, bz] of FIELD_WAYS) {
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0), 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};

/** Every field of the Sheaflands, planted. `cx` is where the land's middle lies in the world. */
export function cornFields(cx: number, height: (x: number, z: number) => number): { group: THREE.Group; tick: (time: number) => void } {
  const group = new THREE.Group();
  const wind = { value: 0 };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, roughness: 1 });
  // The plants lean with the wind, the more the higher up, each in step with its place in the field.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float wind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float gust = sin(wind * 1.3 + instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23) + 0.5 * sin(wind * 2.9 + instanceMatrix[3].x * 0.9);
          transformed.x += gust * 0.035 * position.y * position.y;
          transformed.z += gust * 0.02 * position.y * position.y;
        #endif`);
  };
  const shapes = new Map<Crop, THREE.BufferGeometry>();
  const at = new THREE.Object3D();
  FIELDS.forEach((field: Field, number) => {
    const rand = mulberry(977 + number * 131);
    const [rows, plants] = SPACING[field.crop];
    const [c, s] = [Math.cos(field.turn), Math.sin(field.turn)];
    const spots: [number, number, number, number][] = [];
    for (let v = -field.d / 2 + rows / 2; v < field.d / 2; v += rows) {
      for (let u = -field.w / 2 + plants / 2; u < field.w / 2; u += plants) {
        const [ju, jv] = [u + (rand() - 0.5) * plants * 0.5, v + (rand() - 0.5) * rows * 0.22];
        const [size, turn] = [0.82 + rand() * 0.4, rand() * 6.28];
        const [x, z] = [field.x + ju * c - jv * s, field.z + ju * s + jv * c];
        // The edge of a field is ragged, nothing grows on a way, and a scarecrow keeps a little room.
        const edge = inField(field, x, z);
        if (edge < 1.4 && rand() > edge / 1.4) continue;
        if (nearWay(x, z) < 2.4) continue;
        if (FIELD_PROPS.some((item) => Math.hypot(x - item.x, z - item.z) < 1.3)) continue;
        // A reaped field has gaps, and in the bad field every third plant has fallen.
        if ((field.crop === 'stubble' && rand() < 0.25) || (field.crop === 'blight' && rand() < 0.3)) continue;
        spots.push([x, z, size, turn]);
      }
    }
    let shape = shapes.get(field.crop);
    if (!shape) shapes.set(field.crop, (shape = plant(field.crop)));
    const mesh = new THREE.InstancedMesh(shape, material, spots.length);
    spots.forEach(([x, z, size, turn], i) => {
      at.position.set(cx + x, height(x, z) - 0.03, z);
      at.rotation.set((Math.sin(i * 7.1) * 0.06) * (field.crop === 'blight' ? 4 : 1), turn, Math.cos(i * 3.3) * 0.06 * (field.crop === 'blight' ? 4 : 1));
      at.scale.set(size, size * (0.9 + (i % 5) * 0.05), size);
      at.updateMatrix();
      mesh.setMatrixAt(i, at.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.name = `field-${field.name}`;
    group.add(mesh);
  });
  return { group, tick: (time) => (wind.value = time) };
}
