import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bluffRocks, cragRocks, mineSpur, strewnBoulders } from './frostcrag.ts';
import { FROST_FIRS, GLASSMERE, GREY_DRIFT, ICE_LEVEL, KETTLE, MINE_MOUTH, STAIR_GATE, rockRings } from './frostplan.ts';
import { horizon } from './horizon.ts';
import { hangingIce } from './icefall.ts';
import { rockery } from './rock.ts';
import { paint, softDot } from './textures.ts';
import { seeded } from './townparts.ts';
import { tree } from './treekinds.ts';

/**
 * What the Whitestair has beyond ground, houses and trees (its plan is src/frostplan.ts): the ice on Glassmere,
 * the rock of the crag and the boulders (src/frostcrag.ts), the timbered mouth of the Brightseam Mine with its
 * rails, the Hanging Ice on the crag (src/icefall.ts), the Stair Gate with the snow heaped against it, steam over
 * the hot spring, dead trees and a lightless lantern in the Grey Drift, the white mountains beyond, and the snow
 * that falls on all of it.
 */

/** Snow as the ground's picture: pale, with soft blue hollows, the wind's ripples and a few glints. It repeats. */
export function snowTexture(): THREE.CanvasTexture {
  const size = 256;
  return paint(size, '#f3f6fa', (pen, rand) => {
    // Whatever is drawn is drawn nine times, a picture apart, so the snow carries on across the edges.
    const all = (draw: (dx: number, dy: number) => void): void => {
      for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) draw(dx, dy);
    };
    for (let i = 0; i < 26; i++) {
      const [x, y, r] = [rand() * size, rand() * size, 18 + rand() * 34];
      const tone = rand() < 0.6 ? '201, 216, 234' : '255, 255, 255';
      all((dx, dy) => {
        const blot = pen.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        blot.addColorStop(0, `rgba(${tone}, 0.34)`);
        blot.addColorStop(1, `rgba(${tone}, 0)`);
        pen.fillStyle = blot;
        pen.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      });
    }
    pen.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const [x, y, long, bend] = [rand() * size, rand() * size, 16 + rand() * 30, (rand() - 0.5) * 8];
      pen.strokeStyle = `rgba(176, 196, 220, ${0.16 + rand() * 0.2})`;
      pen.lineWidth = 0.8 + rand() * 1.4;
      all((dx, dy) => {
        pen.beginPath();
        pen.moveTo(x + dx, y + dy);
        pen.quadraticCurveTo(x + dx + long / 2, y + dy + bend, x + dx + long, y + dy + bend * 0.3);
        pen.stroke();
      });
    }
    pen.fillStyle = '#ffffff';
    for (let i = 0; i < 150; i++) pen.fillRect(rand() * size, rand() * size, 1, 1);
  });
}

/** The lake's ice: blue-grey, with long white cracks and clouded patches. */
function iceTexture(): THREE.CanvasTexture {
  return paint(512, '#b4d6e6', (pen, rand) => {
    for (let i = 0; i < 40; i++) {
      const [x, y, r] = [rand() * 512, rand() * 512, 20 + rand() * 60];
      const blot = pen.createRadialGradient(x, y, 0, x, y, r);
      blot.addColorStop(0, rand() < 0.5 ? 'rgba(226, 240, 248, 0.5)' : 'rgba(120, 170, 196, 0.4)');
      blot.addColorStop(1, 'rgba(180, 214, 230, 0)');
      pen.fillStyle = blot;
      pen.fillRect(x - r, y - r, r * 2, r * 2);
    }
    pen.strokeStyle = 'rgba(244, 250, 253, 0.8)';
    for (let i = 0; i < 22; i++) {
      // A crack runs on in short straight pieces, and now and then a thinner one leaves it.
      let [x, y, turn] = [rand() * 512, rand() * 512, rand() * 6.28];
      pen.lineWidth = 0.7 + rand() * 1.2;
      pen.beginPath();
      pen.moveTo(x, y);
      for (let k = 0; k < 7; k++) {
        turn += (rand() - 0.5) * 0.9;
        x += Math.sin(turn) * (14 + rand() * 26);
        y += Math.cos(turn) * (14 + rand() * 26);
        pen.lineTo(x, y);
      }
      pen.stroke();
    }
  });
}

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

export function frostThings(cx: number, high: (x: number, z: number) => number, kit: { obstacles: { x: number; z: number; r: number }[]; stone: THREE.MeshStandardMaterial; wood: THREE.MeshStandardMaterial; occluder(thing: THREE.Object3D, x: number, z: number, r: number): void }): { group: THREE.Group; tick(time: number, dt: number, focus: THREE.Vector3): void } {
  const group = new THREE.Group();
  const stood = (x: number, z: number, r: number): void => void kit.obstacles.push({ x: cx + x, z, r });
  const snow = new THREE.MeshStandardMaterial({ color: '#f2f6fb', roughness: 1, flatShading: true });
  const timber = new THREE.MeshStandardMaterial({ color: '#4a3626', roughness: 0.95, flatShading: true });
  const iron = new THREE.MeshStandardMaterial({ color: '#4d5158', roughness: 0.55, metalness: 0.55, flatShading: true });
  const lit = new THREE.MeshBasicMaterial({ color: '#ffd27a' });
  /** Shapes that belong to one material, joined into one mesh when everything is placed. */
  const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const put = (material: THREE.Material, shape: THREE.BufferGeometry, x: number, y: number, z: number, turn: [number, number, number] = [0, 0, 0]): void => {
    const placed = (shape.index ? shape.toNonIndexed() : shape).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(cx + x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1)));
    placed.deleteAttribute('uv');
    parts.set(material, [...(parts.get(material) ?? []), placed]);
  };

  // Glassmere's ice: one sheet a little over the lake's floor, reaching under the snow of the shore all round.
  const sheet = iceTexture();
  sheet.repeat.set(3, 3);
  const ice = new THREE.Mesh(new THREE.CircleGeometry(GLASSMERE.r + 7, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: sheet, color: '#9fc6dd', roughness: 0.16, metalness: 0.22, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  ice.position.set(cx + GLASSMERE.x, ICE_LEVEL + 0.035, GLASSMERE.z);
  group.add(ice);

  // The crag across the north, and the boulders strewn over the land.
  group.add(cragRocks(cx, high, stood), strewnBoulders(cx, high, stood));

  // Coldkettle's rock: what stands between its hewn houses, and where all of it stands in a walker's way.
  for (const bluff of bluffRocks(cx, high)) {
    group.add(bluff.group);
    kit.occluder(bluff.group, bluff.x, bluff.z, bluff.r);
  }
  for (const ring of rockRings()) stood(ring.x, ring.z, ring.r);
  // Firs under snow stand behind the rock and between its masses, taller than anything sown.
  for (const [n, [x, z, size]] of FROST_FIRS.entries()) {
    const fir = tree(n % 3 ? 'fir' : 'snowspruce', 61 + n);
    fir.position.set(cx + x, high(x, z) - 0.15, z);
    fir.scale.setScalar(size);
    fir.rotation.y = n * 2.1;
    group.add(fir);
    stood(x, z, 0.55);
  }

  // The mouth of the Brightseam Mine: a timbered adit standing out of the crag's foot, rails running out of the
  // dark, an ore cart on them, a lantern on each post.
  const [mx, mz, my] = [MINE_MOUTH.x, MINE_MOUTH.z, high(MINE_MOUTH.x, MINE_MOUTH.z)];
  for (const back of [0, 2.2, 4.4]) {
    for (const side of [-1, 1]) put(timber, new THREE.BoxGeometry(0.42, 3.3, 0.42), mx + side * 1.75, my + 1.65, mz - 0.6 - back, [0, 0, side * -0.05]);
    put(timber, new THREE.BoxGeometry(4.4, 0.44, 0.5), mx, my + 3.4, mz - 0.6 - back);
  }
  put(timber, new THREE.BoxGeometry(4.2, 0.16, 5.2), mx, my + 3.7, mz - 2.8);
  for (const side of [-1, 1]) put(timber, new THREE.BoxGeometry(0.14, 3.2, 5), mx + side * 1.95, my + 1.6, mz - 2.9);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 3.2), new THREE.MeshBasicMaterial({ color: '#06050a' }));
  dark.position.set(cx + mx, my + 1.6, mz - 5.2);
  group.add(dark);
  for (const side of [-1, 1]) {
    put(iron, new THREE.BoxGeometry(0.07, 0.09, 15), mx + side * 0.5, my + 0.09, mz + 2.2);
    put(iron, new THREE.BoxGeometry(0.2, 0.26, 0.2), mx + side * 1.75, my + 2.5, mz - 0.3);
    put(lit, new THREE.OctahedronGeometry(0.09, 0), mx + side * 1.75, my + 2.5, mz - 0.14);
    // The rock the adit is driven into stands at either hand (the spur, below).
    stood(mx + side * 3.9, mz - 3, 2.1);
    stood(mx + side * 6.4, mz - 1.2, 1.9);
    stood(mx + side * 2.2, mz - 0.9, 0.8);
  }
  for (let n = 0; n < 11; n++) put(timber, new THREE.BoxGeometry(1.5, 0.08, 0.2), mx, my + 0.04, mz - 4.6 + n * 1.35);
  group.add(mineSpur(cx, my));
  const ore = rockery();
  const cartZ = mz + 7.4;
  put(timber, new THREE.BoxGeometry(1.15, 0.7, 1.7), mx, my + 0.72, cartZ);
  ore.put(5, [0.9, 0.75, 1.25], [cx + mx, my + 0.95, cartZ], [0, 0.4, 0], { detail: 1, snow: 0.5 });
  put(lit, new THREE.OctahedronGeometry(0.07, 0), mx + 0.2, my + 1.34, cartZ + 0.3);
  put(lit, new THREE.OctahedronGeometry(0.05, 0), mx - 0.22, my + 1.3, cartZ - 0.3);
  for (const side of [-1, 1]) for (const along of [-0.55, 0.55]) put(iron, new THREE.CylinderGeometry(0.2, 0.2, 0.1, 8).rotateZ(Math.PI / 2), mx + side * 0.5, my + 0.26, cartZ + along);
  stood(mx, cartZ, 1.0);
  // Nobody walks on through the dark at the adit's end: the way into the mine is its door.
  stood(mx, mz - 6.9, 1.9);
  group.add(ore.build());
  const mouthGlow = new THREE.PointLight('#ffc27a', 12, 17, 2);
  mouthGlow.position.set(cx + mx, my + 2.6, mz + 0.8);
  group.add(mouthGlow);

  // The Hanging Ice: the crag's waterfall, frozen as it fell.
  group.add(hangingIce(cx, high, stood));

  // The Stair Gate: a wall of cut stone across the way up, its great door shut, the winter's snow against it.
  const [gx, gz, gy] = [STAIR_GATE.x + 1.5, STAIR_GATE.z, high(STAIR_GATE.x, STAIR_GATE.z)];
  const masonry = kit.stone.clone();
  masonry.color.set('#c9ccd4');
  const wall = new THREE.Mesh(mergeGeometries([
    ...[-1, 1].map((side) => new THREE.BoxGeometry(2.6, 7.2, 11.5).translate(0, 3.6, side * 8.55)),
    new THREE.BoxGeometry(2.6, 2.4, 5.6).translate(0, 6, 0),
    ...[-1, 1].map((side) => new THREE.CylinderGeometry(2.5, 2.9, 9.4, 8).translate(0, 4.7, side * 4.6)),
    ...Array.from({ length: 12 }, (_, n) => new THREE.BoxGeometry(2.8, 0.8, 1.1).translate(0, 7.6, -12.6 + n * 2.3)).filter((_, n) => n !== 5 && n !== 6),
  ]), masonry);
  wall.position.set(cx + gx, gy, gz);
  wall.castShadow = true;
  group.add(wall);
  put(timber, new THREE.BoxGeometry(0.5, 4.8, 5.4), gx - 1.2, gy + 2.4, gz);
  for (const y of [1.1, 2.5, 3.9]) put(iron, new THREE.BoxGeometry(0.1, 0.22, 5.5), gx - 1.48, gy + y, gz);
  for (const side of [-1, 1]) {
    put(snow, new THREE.ConeGeometry(2.6, 1.5, 8), gx, gy + 10.1, gz + side * 4.6);
    put(snow, new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(3.4, 1.9, 4.2), gx - 2.4, gy - 0.1, gz + side * 1.6);
    put(iron, new THREE.BoxGeometry(0.16, 0.5, 0.16), gx - 1.5, gy + 3.4, gz + side * 3.6);
    put(lit, new THREE.OctahedronGeometry(0.12, 0), gx - 1.62, gy + 3.4, gz + side * 3.6);
  }
  put(snow, new THREE.BoxGeometry(2.9, 0.35, 28).translate(0, 0, 0), gx, gy + 7.3, gz);
  for (let z = -15; z <= 15; z += 1.8) stood(gx - 0.6, gz + z, 2.1);

  // The Grey Drift: dead trees round the old stamp mill, heaps of what it crushed, and a way lantern whose flame
  // burns while the snow round it stays dark.
  const waste = new THREE.MeshStandardMaterial({ color: '#5d5966', roughness: 1, flatShading: true });
  for (const [n, [dx, dz, kind]] of ([[-12, -8, 'ashpine'], [9, -13, 'snag'], [15, 6, 'ashpine'], [-5, 15, 'bonewood'], [-17, 6, 'snag'], [4, -19, 'ashpine']] as const).entries()) {
    const dead = tree(kind, 31 + n);
    dead.position.set(cx + GREY_DRIFT.x + dx, high(GREY_DRIFT.x + dx, GREY_DRIFT.z + dz) - 0.1, GREY_DRIFT.z + dz);
    dead.rotation.y = n * 1.3;
    group.add(dead);
    stood(GREY_DRIFT.x + dx, GREY_DRIFT.z + dz, 0.5);
  }
  for (const [dx, dz, r] of [[11, 13, 3.2], [-13, -15, 2.6], [17, -5, 2.2]] as const) put(waste, new THREE.ConeGeometry(r, r * 0.62, 7), GREY_DRIFT.x + dx, high(GREY_DRIFT.x + dx, GREY_DRIFT.z + dz) + r * 0.27, GREY_DRIFT.z + dz, [0, dx, 0]);
  const [lx, lz] = [GREY_DRIFT.x - 9.5, GREY_DRIFT.z + 3];
  put(timber, new THREE.CylinderGeometry(0.05, 0.07, 2, 5), lx, high(lx, lz) + 1, lz);
  put(iron, new THREE.BoxGeometry(0.24, 0.32, 0.24), lx, high(lx, lz) + 2.1, lz);
  put(new THREE.MeshBasicMaterial({ color: '#6a5a8c' }), new THREE.OctahedronGeometry(0.07, 0), lx, high(lx, lz) + 2.1, lz);

  for (const [material, shapes] of parts) {
    const mesh = new THREE.Mesh(mergeGeometries(shapes), material);
    mesh.castShadow = !(material instanceof THREE.MeshBasicMaterial);
    group.add(mesh);
  }

  // The white mountains beyond the valley's own.
  const beyond = horizon({ haze: '#dbe4ef', near: '#8e9db6', seed: 4409 });
  beyond.position.x = cx;
  group.add(beyond);

  // Steam over the Kettle: soft puffs that rise, widen and thin out.
  const dot = softDot();
  const puffs = Array.from({ length: 9 }, (_, n) => {
    const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#f4f7fb', transparent: true, opacity: 0, depthWrite: false }));
    group.add(puff);
    return { puff, at: n / 9, x: KETTLE.x + Math.sin(n * 2.4) * KETTLE.r * 0.55, z: KETTLE.z + Math.cos(n * 2.4) * KETTLE.r * 0.55 };
  });

  // The snow that falls: flakes in a box round whoever is looked at. Each has its own place in the world and comes
  // round again when it leaves the box, so walking does not drag the snowfall along.
  const [wide, tall, flakes] = [64, 24, 1500];
  const homes = new Float32Array(flakes * 3);
  const drift = seeded(1207);
  for (let i = 0; i < flakes * 3; i += 3) homes.set([drift() * wide, drift() * tall, drift() * wide], i);
  const fallen = new THREE.BufferGeometry();
  fallen.setAttribute('position', new THREE.BufferAttribute(new Float32Array(flakes * 3), 3));
  fallen.boundingSphere = new THREE.Sphere(new THREE.Vector3(), wide);
  const snowfall = new THREE.Points(fallen, new THREE.PointsMaterial({ map: dot, color: '#ffffff', size: 0.16, transparent: true, opacity: 0.9, depthWrite: false }));
  snowfall.frustumCulled = false;
  group.add(snowfall);
  const wrap = (value: number, span: number): number => ((value % span) + span) % span;

  return {
    group,
    tick(time, _dt, focus) {
      for (const one of puffs) {
        const t = (time * 0.11 + one.at) % 1;
        one.puff.position.set(cx + one.x + Math.sin(time * 0.4 + one.at * 9) * 0.5 + t * 1.4, -0.1 + t * 5.5, one.z + Math.cos(time * 0.3 + one.at * 7) * 0.4);
        one.puff.scale.setScalar(1.6 + t * 3.6);
        one.puff.material.opacity = 0.3 * smooth(0, 0.18, t) * (1 - smooth(0.45, 1, t));
      }
      const spot = fallen.attributes.position as THREE.BufferAttribute;
      const base = high(focus.x - cx, focus.z);
      for (let i = 0; i < flakes; i++) {
        const sway = Math.sin(time * 0.9 + i) * 0.35;
        spot.setXYZ(i, wrap(homes[i * 3] + time * 0.7 + sway - focus.x, wide) - wide / 2, wrap(homes[i * 3 + 1] - time * (1.1 + (i % 5) * 0.14), tall) - 3, wrap(homes[i * 3 + 2] + time * 0.25 - focus.z, wide) - wide / 2);
      }
      spot.needsUpdate = true;
      snowfall.position.set(focus.x, base, focus.z);
    },
  };
}
