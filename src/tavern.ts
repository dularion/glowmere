import { hearthFire } from './hearth.ts';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Warren } from './warren.ts';
import { seat } from './seats.ts';

type Obstacle = { x: number; z: number; r: number };
type Point = [number, number, number];
type Finish = 'oak' | 'plain' | 'shine' | 'glass' | 'rug' | 'brick' | 'tile';

// The plan is shared by the map, movement, camera and the building.
export const innScale = 0.85;
export const innRooms: Record<string, [number, number, number, number]> = {
  doorway: [-5, 13, 5, 24], taproom: [-10, -9, 10, 13], hearth: [-18, -9, -10, 13],
  kitchen: [10, -9, 18, 13], snug: [-6, -22, 6, -9],
};
/** Where the inn's fires burn, in its own measure, and which way each looks: the hearth in the west wall, and a smaller one facing the snug. */
export const HEARTHS: [x: number, z: number, yaw: number][] = [[-18, -2, Math.PI / 2], [0, -22, 0]];

export function timberHall(plan: Warren): Warren {
  const scale = (point: [number, number]): [number, number] => [plan.x + (point[0] - plan.x) * innScale, point[1] * innScale];
  const rooms = plan.rooms.map(room => {
    const [x, z] = scale([room.x, room.z]);
    return { ...room, x, z, r: room.r * innScale };
  });
  const edge = (x: number, worldZ: number) => {
    const u = Math.abs(x - plan.x) / innScale, z = worldZ / innScale;
    return innScale * Math.min(Math.max(u - 18, -9 - z, z - 13), Math.max(u - 5, z - 24, -z),
      Math.max(u - 6, -22 - z, z));
  };
  return { ...plan, rooms, entry: scale(plan.entry), exit: scale(plan.exit),
    inRoom: (id, dx, dz) => scale(plan.inRoom(id, dx, dz)),
    edge, walkable: (x, z, slack = 0) => edge(x, z) < slack,
    roomAt: (x, z) => rooms.find(room => {
      const [l, n, r, s] = innRooms[room.id];
      return x >= plan.x + l * innScale && x <= plan.x + r * innScale && z >= n * innScale && z <= s * innScale;
    }) };
}

export function innHeight(x: number, z: number) {
  return stairHeight(x / innScale, z / innScale);
}
function stairHeight(x: number, z: number) {
  return x > 14.5 && x <= 18 && z >= -9 ? T.MathUtils.clamp((7 - z) * 0.4, 0, 2.8) : 0;
}
export function porchHeight(x: number, z: number) {
  return Math.abs(x - 21) <= 2.6 && z >= -15.6 ? T.MathUtils.clamp((-10 - z) * 0.22, 0, 0.88) : 0;
}

const textures = new Map<Finish, T.Texture>();
function surface(kind: Finish) {
  if (textures.has(kind)) return textures.get(kind);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const p = canvas.getContext('2d')!;
  let seed = 193;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function rect(color: string, x: number, y: number, w: number, h: number) {
    p.fillStyle = color;
    p.fillRect(x, y, w, h);
  }
  rect('#fff', 0, 0, 512, 512);
  if (kind === 'oak') {
    for (let i = 0; i < 420; i++) {
      const y = rand() * 512, a = rand() * 7;
      p.strokeStyle = i % 3 ? 'rgba(77,29,5,.13)' : 'rgba(255,230,155,.32)';
      p.lineWidth = rand() * 5;
      p.beginPath();
      for (let x = 0; x <= 512; x += 4) {
        const knot = Math.exp(-(((x - 234) / 58) ** 2 + ((y - 217) / 52) ** 2));
        p.lineTo(x, y + Math.sin(x * Math.PI / 128 + y * 0.05) * a + (y - 217) * 3 * knot);
      }
      p.stroke();
    }
    for (let i = 0; i < 7; i++) {
      p.strokeStyle = '#a37853'; p.lineWidth = 3; p.beginPath();
      p.ellipse(234, 217, 8 + i * 6, 3 + i * 3, 0, 0, 2 * Math.PI); p.stroke();
    }
  } else if (kind === 'glass') {
    const sky = p.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#37719c'); sky.addColorStop(0.65, '#b9f1ff'); sky.addColorStop(1, '#ffe8ac');
    p.fillStyle = sky; p.fillRect(0, 0, 512, 512);
    for (let j = -5; j <= 10; j++) for (const sign of [-1, 1]) {
      p.strokeStyle = '#253347'; p.lineWidth = 11; p.beginPath();
      p.moveTo(j * 102.4, 0); p.lineTo(j * 102.4 + sign * 307.2, 512); p.stroke();
    }
  } else if (kind === 'rug') {
    rect('#862f28', 0, 0, 512, 512);
    for (const i of [6, 15, 42, 49]) {
      p.strokeStyle = '#e2a958'; p.lineWidth = 4; p.strokeRect(i, i, 512 - i * 2, 512 - i * 2);
    }
    for (let i = 0; i < 4; i++) {
      p.translate(512, 0); p.rotate(Math.PI / 2);
      for (let j = 0; j < 19; j++) {
        p.save(); p.translate(31 + j * 25, 28); p.rotate(Math.PI / 4);
        rect('#f1bf74', -6, -6, 12, 12); p.restore();
      }
    }
    p.translate(256, 256); p.rotate(Math.PI / 4);
    for (const r of [137, 119, 72, 58, 22]) {
      p.lineWidth = 9; p.strokeRect(-r, -r, r * 2, r * 2);
    }
    p.resetTransform();
  } else {
    const roof = kind === 'tile';
    rect('#47342d', 0, 0, 512, 512);
    for (let i = 0; i < 8; i++) for (let j = -1; j < 5; j++) {
      const x = (j + i % 2 * 0.5) * 128, y = 64 * i;
      const v = 55 + rand() * 22;
      rect('hsl(32 16% ' + v + '%)', x, y, 125, 60);
      rect('#fff4d255', x + 1, y + 1, 124, 4);
      rect('#1f15145c', x, y + 53, 125, roof ? 10 : 5);
    }
  }
  for (let i = 0; i < 19000; i++) rect('#31180312', rand() * 512, rand() * 512, 2, 2);
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  textures.set(kind, map);
  return map;
}

const beam = '#754027', oak = '#ba7440', honey = '#ebaa60', iron = '#443637', gold = '#e4a948';
const plaster = '#ffe4b3', red = '#a33827', dark = '#34201d', wax = '#ffe7a7';

// Bake small fittings and their pools of warm light into a handful of static batches.
function workshop(inside: boolean) {
  const group = new T.Group();
  const batches = new Map<Finish, T.BufferGeometry[]>();
  const lights: Point[] = [];
  const chandeliers: Point[] = [];
  const windows: Point[] = [];
  const tables: TableSetting[] = [];
  let active: typeof tables[number] | undefined;
  function overhead(x: number, y: number, z: number) {
    chandeliers.push([x, y, z]);
    light(x, y, z);
  }
  function table(x: number, floor: number, z: number, width: number, lit: boolean, key: Point | undefined, draw: () => void) {
    const distance = (p: Point) => (p[0] - x) ** 2 + (p[2] - z) ** 2;
    const source = key ?? chandeliers.reduce((best, p) => distance(p) < distance(best) ? p : best);
    active = { x, z, floor, source, width, lit, pieces: [] };
    tables.push(active);
    at(x, floor, z, 0, draw);
    active = undefined;
  }
  let frame = new T.Matrix4();
  function at(x: number, y: number, z: number, yaw: number, draw: () => void) {
    const saved = frame;
    frame = frame.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z));
    draw();
    frame = saved;
  }
  function light(x: number, y: number, z: number) {
    lights.push(new T.Vector3(x, y, z).applyMatrix4(frame).toArray());
  }
  function put(shape: T.BufferGeometry, color: string, finish: Finish, x: number, y: number, z: number) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    g.translate(x, y, z).applyMatrix4(frame);
    const c = new T.Color(color);
    const buffer = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3);
    for (let i = 0; i < buffer.count; i++) buffer.setXYZ(i, c.r, c.g, c.b);
    g.setAttribute('color', buffer);
    if (!batches.has(finish)) batches.set(finish, []);
    batches.get(finish)!.push(g);
    if (active && finish !== 'rug' && finish !== 'shine') {
      active.pieces.push(g);
      g.userData.source = active.source;
      if (active.lit) g.userData.candle = [active.x, active.floor + 1.67, active.z];
    }
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, color = oak, finish: Finish = 'oak', roll = 0, pitch = 0) {
    const g = new T.BoxGeometry(w, h, d, Math.ceil(w / 2), Math.ceil(h / 2), Math.ceil(d / 2));
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const side = Math.abs(g.attributes.normal.getX(i)) > 0.5;
      const top = Math.abs(g.attributes.normal.getY(i)) > 0.5;
      const a = side ? d : w, b = top ? d : h;
      const u = uv.getX(i), v = uv.getY(i);
      if (finish === 'oak') uv.setXY(i, a > b ? u * a / 3 : v * b / 3, a > b ? v * b : u * a);
      if (finish === 'brick' || finish === 'tile') uv.setXY(i, u * a / 3, v * b / 3);
    }
    put(g.rotateZ(roll).rotateX(pitch), color, finish, x, y, z);
  }
  function round(x: number, y: number, z: number, top: number, bottom: number, h: number, color: string, pitch = 0, finish: Finish = 'plain') {
    put(new T.CylinderGeometry(top, bottom, h, 12).rotateX(pitch), color, finish, x, y, z);
  }
  function ring(x: number, y: number, z: number, r: number, thick: number, color: string, flat = false) {
    put(new T.TorusGeometry(r, thick, 5, 24).rotateX(flat ? Math.PI / 2 : 0), color, 'plain', x, y, z);
  }
  function candle(x: number, y: number, z: number) {
    round(x, y + 0.023, z, 0.112, 0.13, 0.046, gold);
    round(x, y + 0.168, z, 0.056, 0.065, 0.28, wax);
    put(new T.OctahedronGeometry(1).scale(0.05, 0.119, 0.05), '#ffad31', 'shine', x, y + 0.407, z);
  }
  function bottle(x: number, y: number, z: number, tint = '#26956c') {
    round(x, y + 0.146, z, 0.078, 0.094, 0.292, tint);
    round(x, y + 0.326, z, 0.038, 0.078, 0.068, tint);
    round(x, y + 0.427, z, 0.038, 0.038, 0.14, tint);
    round(x, y + 0.509, z, 0.046, 0.046, 0.045, gold);
  }
  function barrel(x: number, y: number, z: number, sideways = false) {
    const turn = sideways ? Math.PI / 2 : 0;
    for (const s of [-1, 1]) {
      round(x, y + (sideways ? 0 : s * 0.308), z + (sideways ? s * 0.308 : 0),
        s > 0 ? 0.445 : 0.522, s > 0 ? 0.522 : 0.445, 0.62, oak, turn, 'oak');
      for (const t of [0.19, 0.53]) {
        const r = 0.553 - t * 0.13;
        round(x, y + (sideways ? 0 : s * t), z + (sideways ? s * t : 0), r, r, 0.073, iron, turn);
      }
    }
    if (sideways) {
      ring(x, y, z + 0.624, 0.408, 0.037, honey);
      round(x, y - 0.25, z + 0.69, 0.047, 0.047, 0.18, gold, turn);
    }
  }
  function windowPane(x: number, y: number, z: number, w = 2.65, h = 2.3) {
    if (inside) windows.push(new T.Vector3(x, y, z).applyMatrix4(frame).toArray());
    box(x, y, z, w, h, 0.08, inside ? '#fffaff' : '#ffc16a', 'glass');
    for (const s of [-1, 1]) {
      box(x + s * w / 2, y, z, 0.15, h + 0.26, 0.23, beam);
      box(x, y + s * h / 2, z, w + 0.42, 0.16, 0.34, oak);
    }
    box(x, y, z + 0.052, 0.09, h, 0.1, beam);
    box(x, y, z + 0.052, w, 0.086, 0.1, beam);
  }
  function finish() {
    for (const setting of tables) castShadows(group, setting);
    for (const [kind, parts] of batches) {
      const luminous = kind === 'shine' || kind === 'glass';
      for (const part of parts) {
        const { position: p, color: c, normal: n } = part.attributes;
        const key: Point | undefined = part.userData.source;
        const sources = key ? (part.userData.candle ? [key, part.userData.candle as Point] : [key]) : lights;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          let warmth = 0;
          if (!luminous) for (const source of sources) {
            const [lx, ly, lz] = source;
            const dx = (lx - x) * innScale, dy = ly - y, dz = (lz - z) * innScale;
            const d = dx * dx + dy * dy + dz * dz;
            if (d > 100) continue;
            const incidence = Math.max(0, (n.getX(i) * dx + n.getY(i) * dy + n.getZ(i) * dz) / Math.sqrt(d + 0.0001));
            const overheadLight = key ? source === key : chandeliers.includes(source);
            if (key && !overheadLight && y < ly - 0.66) continue;
            const power = overheadLight ? 15 : key ? 1.45 : 3.8;
            warmth += (0.08 + 0.92 * incidence) * power * Math.max(0, 1 / (0.82 + d) - 0.01);
          }
          let cool = 0;
          if (!luminous) for (const [wx, wy, wz] of windows) {
            const d = (x - wx) ** 2 + (y - wy) ** 2 + (z - wz) ** 2;
            if (d < 26) cool += 0.33 * (1 - d / 26) ** 2;
          }
          const shade = luminous ? (kind === 'shine' ? 3.4 : (inside ? 0.59 : 1.28)) :
            inside ? 0.105 + 0.029 * n.getY(i) : 0.64 * (0.85 + n.getY(i) * 0.34 + n.getX(i) * 0.12 + n.getZ(i) * 0.09);
          c.setXYZ(i, c.getX(i) * (shade + warmth), c.getY(i) * (shade + warmth * 0.56 + cool * 0.6), c.getZ(i) * (shade + warmth * 0.22 + cool));
        }
      }
      const g = mergeGeometries(parts);
      const map = kind === 'plain' || kind === 'shine' ? null : surface(kind);
      group.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, map })));
      for (const part of parts) part.dispose();
    }
    return group;
  }
  return { group, at, table, overhead, box, round, ring, put, light, candle, bottle, barrel, windowPane, finish };
}

interface TableSetting {
  x: number; z: number; floor: number; width: number; lit: boolean; source: Point; pieces: T.BufferGeometry[];
}

// Project chair and dish silhouettes from the same sources used for their shading.
function castShadows(group: T.Group, setting: TableSetting) {
  const { x, z, floor, source, pieces } = setting;
  for (const tabletop of [false, true]) {
    if (tabletop && !setting.lit && source[1] <= floor + 1.03) continue;
    const [lx, ly, lz] = tabletop && setting.lit ? [x, floor + 1.67, z] : source;
    const y = floor + (tabletop ? 1.022 : 0.055);
    const w = tabletop ? setting.width : floor ? 3.5 : 10, d = tabletop ? 1.39 : 8;
    const size = tabletop ? 256 : 384;
    const mask = document.createElement('canvas').getContext('2d')!;
    mask.canvas.width = mask.canvas.height = size;
    mask.setTransform(size / w, 0, 0, size / d, size / 2, size / 2);
    for (const g of pieces) {
      g.computeBoundingBox();
      const bounds = g.boundingBox!;
      if (tabletop && (bounds.min.y < floor + 1.01 || bounds.max.y >= ly - 0.03)) continue;
      if (!tabletop && bounds.min.y > floor + 1) continue;
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i += 3) {
        mask.beginPath();
        for (let j = i; j < i + 3; j++) {
          const ratio = (ly - y) / Math.max(0.1, ly - Math.max(y, p.getY(j)));
          mask.lineTo(lx - x + (p.getX(j) - lx) * ratio, lz - z + (p.getZ(j) - lz) * ratio);
        }
        mask.fill();
      }
    }
    const blurred = document.createElement('canvas').getContext('2d')!;
    blurred.canvas.width = blurred.canvas.height = size;
    blurred.filter = tabletop ? 'blur(1px)' : 'blur(2px)';
    blurred.drawImage(mask.canvas, 0, 0);
    // A low fire casts a long shadow. Fade its far end before the edge of the mask.
    if (!tabletop && ly - y < 2) {
      const fade = blurred.createRadialGradient(size / 2, size / 2, size * 0.23, size / 2, size / 2, size * 0.5);
      fade.addColorStop(0, '#000');
      fade.addColorStop(1, '#0000');
      blurred.filter = 'none';
      blurred.globalCompositeOperation = 'destination-in';
      blurred.fillStyle = fade;
      blurred.fillRect(0, 0, size, size);
    }
    const projected = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ map: new T.CanvasTexture(blurred.canvas), color: '#170900', transparent: true,
        opacity: tabletop ? 0.51 : 0.65, depthWrite: false }));
    projected.position.set(x, y, z);
    group.add(projected);
  }
}

export function taproom(cx: number, obstacles: Obstacle[]) {
  const { group, at, table, overhead, box, round, ring, put, light, candle, bottle, barrel, windowPane, finish } = workshop(true);
  const block = (x: number, z: number, r: number) => obstacles.push({ x: cx + x * innScale, z: z * innScale, r: r * innScale });
  // A chair or a bench to sit on, in the room's own measure: where it stands, which way a sitter looks, how wide
  // and deep it is, how high its seat and its back.
  const sitOn = (x: number, z: number, ry: number, wide: number, deep: number, top: number, back: number) =>
    seat({ x: cx + x * innScale, z: z * innScale, ry, wide: wide * innScale, deep: deep * innScale, top, back, sides: 1 });
  // Feathered contact shadows on the boards and rugs, batched into one draw.
  const shadows: T.BufferGeometry[] = [];
  function shadow(x: number, y: number, z: number, w: number, d: number) {
    shadows.push(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z));
  }
  for (const x of [-17.9, 17.9]) shadow(x, 0.009, 2, 3.8, 39);
  shadow(10, 0.008, -3.49, 12, 3.8);
  shadow(-10.4, 0.008, -7.89, 8, 3.7);
  shadow(-16, 0.008, -2, 5, 11);
  shadow(0, 0.031, -20.46, 11, 5);
  // A continuous floor with staggered board ends, and a lower ceiling of cross-beams.
  function boards(w: number, start: number, end: number) {
    for (let i = 0; i < (end - start) * 2; i++) {
      let x = -w;
      while (x < w) {
        const length = Math.min(w - x, x === -w ? 2 + i * 7 % 6 : 6);
        box(x + length / 2, -0.07, start + i / 2 + 0.25, length - 0.013, 0.14, 0.488, ['#bf8049', '#ce925a', '#b77646'][i % 3]);
        x += length;
      }
    }
    box(0, -0.17, (start + end) / 2, w * 2, 0.1, end - start, dark, 'plain');
    box(0, 7.7, (start + end) / 2, w * 2, 0.3, end - start, beam);
    for (let z = start; z < end; z += 3) box(0, 7.19, z, w * 2, 0.7, 0.43, beam);
    for (let x = -w + 1; x < w; x += 2) box(x, 7.44, (start + end) / 2, 0.19, 0.23, end - start, oak);
  }
  boards(18, -9, 13);
  boards(5, 13, 24);
  boards(6, -22, -9);
  function wall(x: number, z: number, yaw: number, length: number, windows: boolean) {
    at(x, 0, z, yaw, () => {
      box(0, 3.8, -0.15, length, 7.6, 0.3, plaster, 'plain');
      box(0, 0.72, 0, length, 1.44, 0.19, oak);
      for (const y of [0.16, 1.43, 5.52, 7.1]) box(0, y, 0.1, length, 0.22, 0.27, beam);
      const count = Math.round(length / 5.3);
      for (let i = 0; i <= count; i++) {
        const u = -length / 2 + i * length / count;
        box(u, 3.8, 0.12, 0.36, 7.6, 0.4, beam);
        if (i === count) break;
        for (const s of [-1, 1]) box(u + length / count * 0.5 + s * (length / count / 2 - 0.71), 4.77, 0.095, 0.24, 2, 0.24, oak, 'oak', -s * 0.79);
        if (!windows) continue;
        const mid = u + length / count / 2;
        if ((x === -18 && i === 2) || (x === 18 && i >= 2)) continue;
        if ((i + (x > 0 ? 1 : 0)) % 2 === 0) {
          windowPane(mid, 3.14, 0.14);
        } else {
          box(mid, 3.4, 0.034, length / count - 0.49, 3.84, 0.139, beam);
          for (const y of [2.26, 3.35]) {
            box(mid, y, 0.26, 3.3, 0.13, 0.43, oak);
            for (let j = 0; j < 5; j++) {
              const u = mid - 1.21 + j * 0.45;
              if (j % 3) bottle(u, y + 0.065, 0.29, j % 2 ? '#327065' : '#a06842');
              else round(u, y + 0.246, 0.3, 0.113, 0.18, 0.361, '#c58b61');
            }
          }
        }
      }
    });
  }
  for (const s of [-1, 1]) {
    wall(s * 12, -9, 0, 12, false);
    wall(s * 11.5, 13, Math.PI, 13, true);
    wall(s * 18, 2, -s * Math.PI / 2, 22, true);
    wall(s * 5, 18.5, -s * Math.PI / 2, 11, true);
    wall(s * 6, -15.5, -s * Math.PI / 2, 13, true);
    for (const z of [-9, 13]) {
      const w = z < 0 ? 6 : 5;
      box(s * (w - 1), 5.7, z, 0.46, 3.25, 0.52, oak, 'oak', -s * 0.67);
      box(0, 6.84, z, 2 * w, 0.52, 0.56, beam);
    }
  }
  wall(0, -22, 0, 12, false);
  wall(0, 24, Math.PI, 10, false);
  box(0, 1.88, 23.69, 3.25, 3.76, 0.32, beam);
  for (const s of [-1, 1]) {
    box(s * 0.76, 1.8, 23.5, 1.46, 3.6, 0.14, oak);
    box(s * 1.68, 1.87, 23.4, 0.11, 3.74, 0.1, '#ffdb91', 'shine');
    ring(s * 0.32, 1.48, 23.37, 0.135, 0.033, gold);
  }
  box(0, 3.74, 23.4, 3.45, 0.11, 0.1, wax, 'shine');
  box(0, 0.012, 16, 3.6, 0.024, 13.8, '#ffffff', 'rug');
  box(0, 0.012, -15.4, 8, 0.024, 9.6, '#ffffff', 'rug');

  function chandelier(x: number, z: number, y: number) {
    round(x, (7.5 + y) / 2, z, 0.039, 0.039, 7.5 - y, iron);
    ring(x, y, z, 1.17, 0.195, oak, true);
    ring(x, y - 0.1, z, 1.18, 0.048, gold, true);
    for (let i = 0; i < 6; i++) at(x, y, z, i * Math.PI / 3, () => {
      candle(0, 0.19, 1.17);
      if (i % 2 === 0) box(0, 0.73, 0.58, 0.048, 1.87, 0.048, iron, 'plain', 0, -0.68);
    });
    overhead(x, y + 0.59, z);
    const lamp = new T.PointLight('#ffd298', 9, 9);
    lamp.position.set(x, y + 0.59, z);
    group.add(lamp);
  }
  chandelier(-9, 6, 4.93);
  chandelier(7, 7.6, 5.26);
  chandelier(9, -2.7, 5.5);
  for (const [x, z] of [[-4.58, 18], [5.53, -14.4], [17.54, -3.2]]) {
    const y = x > 10 ? 5.1 : 2.67;
    box(x, y, z, 0.46, 0.12, 0.43, beam);
    candle(x, y + 0.06, z);
    light(x, y + 0.46, z);
  }

  type Setting = 'feast' | 'dice' | 'hearth' | 'empty' | 'mugs' | 'reading';
  function dining(x: number, z: number, kind: Setting, floor = 0) {
    const feast = kind === 'feast', armchairs = kind === 'hearth' || kind === 'reading';
    const width = feast ? 5.6 : kind === 'dice' ? 1.75 : armchairs ? 1.42 : 2.85;
    const lit = feast || kind === 'reading' || kind === 'mugs';
    const rug = kind === 'hearth' || kind === 'dice';
    const key: Point | undefined = kind === 'hearth' ? [-15.95, 1.65, -2] :
      kind === 'mugs' ? [0, 1.47, -20.1] : floor ? [17.54, 5.56, -3.2] : undefined;
    block(x, z, feast ? 1.42 : 1.26);
    shadow(x, floor + 0.046, z, width + 1.1, 2.65);
    table(x, floor, z, width, lit, key, () => {
      if (rug) box(0, 0.027, 0, 4.9, 0.032, 4.65, '#ffffff', 'rug');
      box(0, 0.898, 0, width - 0.04, 0.156, 1.43, beam);
      for (let i = -2; i <= 2; i++) box(0, 0.989, i * 0.279, width, 0.058, 0.273, i % 2 ? honey : oak);
      for (const s of [-1, 1]) {
        for (const t of [-1, 1]) box(s * (width / 2 - 0.18), 0.46, t * 0.51, 0.15, 0.92, 0.15, beam);
        if (feast) {
          box(0, 0.54, s * 1.29, 5.31, 0.14, 0.55, oak);
          sitOn(x, z + s * 1.29, s > 0 ? Math.PI : 0, 5.31, 0.55, 0.61, 0);
          box(0, 0.32, s * 1.29, 4.82, 0.14, 0.15, beam);
          for (const u of [-2.32, 0, 2.32]) box(u, 0.24, s * 1.29, 0.18, 0.48, 0.5, beam);
          for (let u = -2.4; u <= 2.41; u += 0.96) {
            block(x + u, z + s * 1.29, 0.67);
            block(x + u, z, 0.97);
          }
          for (const u of [-1.95, -0.63, 0.63, 1.95]) {
            if (s < 0 && u > 1) continue;
            round(u, 1.081, s * 0.381, 0.189, 0.098, 0.119, '#ead29e');
            round(u, 1.144, s * 0.381, 0.157, 0.157, 0.01, '#9c4323');
          }
          bottle(s * 1.44, 1.02, 0, s < 0 ? '#923c25' : '#298454');
          continue;
        }
        const u = armchairs ? 0.16 * s : kind === 'empty' ? 0.59 * s : -0.19 * s;
        const v = (s > 0 ? 1.38 : 1.16) * s;
        block(x + u, z + v, armchairs ? 0.85 : 0.67);
        shadow(x + u, floor + 0.05, z + v, 1.66, 1.48);
        const yaw = (s > 0 ? 0 : Math.PI) + s * (armchairs ? 0.52 : 0.16);
        // The chair's back stands on its far side from the table, so a sitter looks the other way.
        sitOn(x + u, z + v, yaw + Math.PI, armchairs ? 1.08 : 0.78, 0.7, 0.7, 0.8);
        at(u, 0, v, yaw, () => {
          const w = armchairs ? 1.08 : 0.78;
          box(0, 0.53, 0, w, 0.115, 0.7, beam);
          box(0, 0.635, 0, w - 0.06, 0.13, 0.68, armchairs ? '#17544e' : red, 'plain');
          for (const k of [-1, 1]) {
            const edge = k * (w / 2 - 0.061);
            box(edge, 0.75, 0.285, 0.1, 1.5, 0.1, oak);
            box(edge, armchairs ? 0.45 : 0.26, -0.27, 0.1, armchairs ? 0.9 : 0.52, 0.1, oak);
            if (armchairs) box(edge, 0.926, 0, 0.163, 0.112, 0.81, honey);
            round(edge, 1.51, 0.285, 0.065, 0.065, 0.08, gold);
          }
          box(0, 1.138, 0.29, w - 0.17, 0.64, 0.111, armchairs ? '#17544e' : oak, armchairs ? 'plain' : 'oak');
          box(0, 1.46, 0.29, w + 0.03, 0.107, 0.144, beam);
          box(0, 1.18, 0.29, 0.19, 0.19, 0.126, gold, 'plain', 0.785);
        });
      }
      if (lit) {
        round(0, 1.14, 0, 0.047, 0.174, 0.25, gold);
        candle(0, 1.264, 0);
        light(0, 1.67, 0);
      }
      if (kind === 'dice') {
        box(0, 1.028, 0, 1.34, 0.018, 1, '#32634d', 'plain');
        for (const s of [-1, 1]) {
          at(s * 0.16, 1.119, s * 0.1, s * 0.53, () => {
            box(0, 0, 0, 0.16, 0.16, 0.16, wax, 'plain');
            for (const k of [-1, 1]) round(k * 0.039, 0.081, k * 0.039, 0.015, 0.015, 0.005, dark);
            if (s > 0) round(0, 0.081, 0, 0.015, 0.015, 0.005, dark);
          });
          for (let j = 0; j < 5; j++) round(s * 0.51, 1.05 + j * 0.021, 0.29, 0.077, 0.077, 0.021, gold);
        }
      } else if (kind === 'reading') {
        for (const s of [-1, 1]) box(0.35, 1.078, s * 0.13, 0.44, 0.068, 0.263, wax, 'plain', 0, -s * 0.21);
      } else if (kind !== 'empty') {
        for (const s of [-1, 1]) {
          const u = s * width * 0.302;
          round(u, 1.142, s * 0.29, 0.105, 0.119, 0.247, '#a08c75');
          ring(u + s * 0.125, 1.144, s * 0.29, 0.078, 0.023, gold);
        }
      }
    });
  }
  dining(-11.1, -2, 'hearth');
  dining(-9.4, 7, 'feast');
  dining(7.5, 6.7, 'dice');
  dining(11.45, 1.44, 'empty');
  dining(0, -15.8, 'mugs');
  dining(16.25, -4, 'reading', 2.8);

  // The hearth sits in the west wall, with a second smaller one facing the snug.
  const fires: ((time: number) => void)[] = [];
  function hearth(x: number, z: number, yaw: number) {
    at(x, 0, z, yaw, () => {
      box(0, 3.76, 0.43, 6.36, 7.52, 1.05, '#cd6643', 'brick');
      box(0, 1.52, 1, 4.41, 2.96, 0.18, '#7b3022', 'brick');
      for (const s of [-1, 1]) {
        box(s * 2.581, 1.62, 1.25, 1.038, 3.24, 1.36, '#cb6240', 'brick');
        box(s * 2.581, 0.35, 1.3, 1.21, 0.7, 1.48, '#b59172', 'brick');
      }
      box(0, 3.45, 1.33, 6.7, 0.62, 1.44, '#f2cf92', 'plain');
      box(0, 3.83, 1.4, 6.98, 0.19, 1.61, beam);
      box(0, 0.158, 1.46, 6.7, 0.316, 2.36, '#b99972', 'brick');
      const scale = x === 0 ? 0.6 : 1;
      box(0, 0.34, 1.77, 3.86, 0.056, 1.22, '#574740', 'plain');
      for (let i = 0; i < 36; i++) {
        const col = i % 4 === 0 ? '#ff4a0b' : i % 3 === 0 ? '#968175' : dark;
        put(new T.IcosahedronGeometry(0.113).scale(1.47, 0.62, 1), col, i % 4 ? 'plain' : 'shine',
          Math.sin(i * 5.31) * 1.61 * scale, 0.42, 1.83 + Math.cos(i * 2.77) * 0.44);
      }
      for (const s of [-1, 1]) {
        box(s * 1.27 * scale, 0.51, 1.83, 0.098, 0.38, 1.14, iron, 'plain');
        box(s * 1.27 * scale, 0.68, 2.32, 0.11, 0.73, 0.11, iron, 'plain');
        for (const j of [0, 1]) {
          put(new T.CylinderGeometry(0.165, 0.19, 3.13 * scale, 8).rotateZ(Math.PI / 2 + s * 0.13)
            .rotateY(s * 0.15), j ? '#3d201a' : '#231819', 'oak', 0, 0.55 + j * 0.31, 1.78 + s * 0.19);
        }
        bottle(s * 2.5, 3.93, 1.54, '#54684c');
      }
      const fire = hearthFire();
      fire.group.position.set(x, 0.34 * (1 - scale), z);
      fire.group.rotation.y = yaw;
      fire.group.scale.set(scale, scale, 1);
      group.add(fire.group);
      fires.push(fire.tick);
      light(0, 1.45, 2.04);
      if (x !== 0) {
        light(-1.22, 1.46, 2.11);
        light(1.22, 1.46, 2.11);
        light(0, 1.27, 2.86);
      }
      ring(0, 5.26, 1.04, 0.94, 0.107, gold);
      box(0, 5.26, 1.04, 0.99, 0.99, 0.1, gold, 'plain', Math.PI / 4);
    });
  }
  for (const [x, z, yaw] of HEARTHS) hearth(x, z, yaw);
  for (let i = -2; i <= 2; i++) { block(-16.46, -2 + i * 1.29, 1.38); block(i * 1.29, -20.46, 1.38); }

  // Counter, bottle shelves and casks. Hulda stands at (11.5, -2).
  box(10, 0.574, -3.49, 7, 1.148, 1, beam);
  box(10, 1.19, -3.49, 7.4, 0.168, 1.35, honey);
  for (let i = 0; i < 6; i++) {
    const x = 7.1 + i * 1.16;
    block(x, -3.49, 0.982);
    box(x, 0.573, -2.96, 1.01, 0.884, 0.083, oak);
    bottle(x, 1.28, -3.45, i % 2 ? '#219871' : '#9d4c32');
    if (i === 2) candle(x - 0.29, 1.28, -3.24);
  }
  light(9.13, 1.69, -3.24);
  for (let j = 0; j < 3; j++) {
    box(10, 1.31 + j * 1.27, -8.37, 7.36, 0.155, 1.15, oak);
    for (let i = 0; i < 12; i++) bottle(6.89 + i * 0.556, 1.389 + j * 1.27, -8.08, ['#16835c', '#9c4323', '#d2a463'][i % 3]);
  }
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) {
    barrel(-12 + i * 1.08 + j * 0.54, 0.53 + j * 0.936, -7.89, true);
    if (!j) block(-12 + i * 1.08, -7.89, 0.83);
  }
  // A low rail backs the bench, leaving both ends of the table open.
  for (let i = 0; i < 9; i++) {
    const x = -12.6 + i * 0.8;
    box(x, 0.53, 10.37, 0.14, 1.06, 0.14, beam);
    block(x, 10.37, 0.47);
  }
  for (const y of [0.27, 1.09]) box(-9.4, y, 10.37, 6.63, 0.15, 0.21, oak);
  // Stair and gallery. The rail separates the raised landing from the taproom.
  box(16.25, 1.4, -4.5, 3.5, 2.8, 9, oak);
  for (let i = 0; i < 16; i++) {
    const h = (16 - i) * 0.175;
    box(16.25, h / 2, 0.4375 * (i + 0.5), 3.5, h, 0.438, oak);
    box(16.25, h - 0.025, 0.4375 * (i + 1), 3.55, 0.053, 0.09, honey);
  }
  for (let i = -17; i <= 14; i++) {
    const z = i * 0.5;
    block(14.5, z, 0.46);
    box(14.5, stairHeight(16, z) + 0.51, z, 0.118, 1.037, 0.118, beam);
  }
  box(14.5, 3.85, -4.5, 0.19, 0.183, 9, oak);
  box(14.5, 2.45, 3.5, 0.19, 0.183, 7.56, oak, 'oak', 0, Math.atan(0.4));
  const pen = document.createElement('canvas').getContext('2d')!;
  pen.canvas.width = pen.canvas.height = 128;
  const falloff = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  falloff.addColorStop(0, '#170704dd');
  falloff.addColorStop(0.52, '#17070492');
  falloff.addColorStop(1, '#17070400');
  pen.fillStyle = falloff;
  pen.fillRect(0, 0, 128, 128);
  const contact = new T.Mesh(mergeGeometries(shadows), new T.MeshBasicMaterial({
    map: new T.CanvasTexture(pen.canvas), transparent: true, depthWrite: false,
  }));
  group.add(contact);
  for (const part of shadows) part.dispose();
  const fire = new T.PointLight('#ffaf60', 19, 12);
  fire.position.set(-14.97, 1.68, -2);
  group.add(fire);
  group.position.x = cx;
  group.scale.set(innScale, 1, innScale);
  return { group: finish(), tick(time: number) {
    fires[0](time);
    fires[1](time + 3.27);
  } };
}

// Street coordinates relative to the building centre at (26, -24).
export function tavernFront() {
  const { at, box, round, ring, barrel, light, windowPane, finish } = workshop(false);
  box(0, 0.96, 0, 19, 1.92, 16, '#99867b', 'brick');
  box(0, 4.12, 0, 18.8, 4.4, 15.8, plaster, 'plain');
  box(0, 8.44, 0, 19.8, 4.24, 16.8, plaster, 'plain');
  for (const s of [-1, 1]) {
    box(0, 13.05, 4.61 * s, 21.6, 0.42, 11.4, '#a34728', 'tile', 0, s * 0.575);
    box(0, 10.02, 9.35 * s, 21.9, 0.44, 0.36, beam);
    for (let i = 0; i < 16; i++) box(s * 9.78, 10.57 + i * 0.327, 0, 0.28, 0.33, 16.62 - i * 1.01, oak);
    for (let k = -1; k <= 1; k++) at(k * 8, 0, 0, 0, () => {
      box(0, 12.85, 4.61 * s, 0.36, 0.44, 11.4, beam, 'oak', 0, s * 0.575);
    });
  }
  box(0, 16.16, 0, 21.9, 0.36, 0.51, beam);
  box(6.95, 14.5, -2.02, 2.4, 7.12, 2.14, '#b98061', 'brick');
  box(6.95, 18.02, -2.02, 2.71, 0.49, 2.48, '#9a8078', 'brick');
  for (let i = 0; i < 4; i++) {
    const wide = i % 2 === 0;
    const span = wide ? 19 : 16;
    at(0, 0, 0, i * Math.PI / 2, () => at(0, 0, wide ? 8 : 9.5, 0, () => {
      for (const y of [1.95, 5.86, 6.35, 7.57, 10.31]) box(0, y, y > 6 ? 0.49 : 0, span + 1.1, 0.31, 0.33, beam);
      for (let j = 0; j <= 4; j++) {
        const x = (j - 2) * span / 4;
        box(x, 3.93, 0, 0.37, 4.28, 0.44, beam);
        box(x, 8.38, 0.47, 0.36, 4.22, 0.37, beam);
        box(x, 5.73, 0.43, 0.41, 1.42, 0.45, oak, 'oak', 0, 0.63);
        if (j === 4) continue;
        const mid = x + span / 8;
        windowPane(mid, 8.91, 0.53, 1.91, 1.99);
        if (i || j >= 2) windowPane(mid, 3.88, 0.1, 2.26, 2.54);
        for (const s of [-1, 1]) box(mid + s * span / 16, 6.97, 0.52, 0.19, span / 7, 0.19, oak, 'oak', s * 1.11);
      }
    }));
  }
  at(-5, 0, 8.27, 0, () => {
    box(0, 2.91, 0.1, 3.6, 4.11, 0.18, '#241612', 'plain');
    for (const s of [-1, 1]) {
      box(s * 1.91, 2.86, 0.18, 0.45, 4.31, 0.57, oak);
      box(s * 2.51, 2.88, 1.63, 0.28, 4.18, 0.28, beam);
      box(s * 1.32, 2.7, 0.28, 0.48, 3.61, 0.18, beam);
      box(s * 1.76, 4.62, 1.65, 0.23, 1.97, 0.24, oak, 'oak', s * 0.88);
      const u = s * 2.47;
      round(u, 1.48, 2.73, 0.066, 0.104, 2.89, iron);
      round(u, 3.1, 2.73, 0.25, 0.174, 0.49, '#ffc542', 0, 'shine');
      round(u, 3.46, 2.73, 0.049, 0.368, 0.26, iron);
      round(u, 2.82, 2.73, 0.24, 0.104, 0.139, iron);
      light(u, 3.08, 2.7);
    }
    box(0, 5.02, 0.15, 4.43, 0.48, 0.72, beam);
    box(0, 5.33, 1.09, 6.31, 0.27, 3.39, '#a85432', 'tile', 0, 0.22);
    for (const s of [-1, 1]) {
      box(s * 2.64, 0.47, 3.73, 0.29, 0.29, 4.25, beam, 'oak', 0, 0.217);
      box(s * 3.47, 3.78, 0, 0.29, 4.07, 0.33, beam);
      box(s * 3.45, 4.78, 0.06, 0.24, 2.48, 0.28, oak, 'oak', -s * 0.77);
    }
    box(0, 0.44, 0.86, 5.39, 0.88, 2.29, oak);
    for (let i = 0; i < 8; i++) {
      const h = (8 - i) * 0.11;
      box(0, h / 2, 1.98 + i * 0.5, 5.18, h, 0.5, oak);
      box(0, h - 0.021, 2.23 + i * 0.5, 5.18, 0.047, 0.077, honey);
    }
    light(0, 3.1, 0.71);
    // Suspended tavern emblem, with a brass kettle on both faces.
    box(3.88, 5.76, 1.9, 0.21, 0.22, 4.3, iron);
    for (const u of [3.1, 4.66]) box(u, 5.29, 3.69, 0.084, 1.08, 0.098, iron);
    box(3.88, 4.27, 3.69, 2.46, 1.72, 0.27, beam);
    for (const s of [-1, 1]) {
      box(3.88, 4.27 + s * 0.8, 3.69, 2.54, 0.093, 0.36, gold);
      ring(3.88, 4.41, 3.69 + s * 0.16, 0.426, 0.052, gold);
    }
    round(3.88, 4.12, 3.69, 0.469, 0.394, 0.52, gold);
    box(3.34, 4.26, 3.69, 0.178, 0.58, 0.48, gold, 'plain', 0.85);
  });
  for (const x of [-8.42, 0.62, 1.75, 7.41, 8.45]) barrel(x, 0.63, 8.87);
  for (const x of [3.35, 4.72]) {
    box(x, 0.62, 8.96, 1.28, 1.24, 1.21, oak);
    for (const s of [-1, 1]) box(x, 0.62, 9.61, 0.13, 1.62, 0.1, beam, 'oak', s * 0.78);
  }
  return finish();
}
