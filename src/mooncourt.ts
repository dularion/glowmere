import * as T from 'three';
import { Parts, vine, houseSize, strand as line, type TownLooks } from './townparts.ts';
import type { Place } from './lands.ts';

export type CityRace = 'elf' | 'human';
// The city owns its style. A visitor's ancestry never changes the street.
export const cityStyles: Record<string, CityRace> = { town: 'elf' };

type Point = [number, number, number];
const tau = Math.PI * 2;
const foliage = new T.MeshStandardMaterial({ color: 0x36886d, flatShading: true });
const petals = new T.MeshStandardMaterial({ color: 0xec5180, flatShading: true });
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new T.BoxGeometry(w, h, d).translate(x, y, z);
const round = (r: number, b: number, h: number, x: number, y: number, z: number) => new T.CylinderGeometry(r, b, h, 16).translate(x, y, z);

// A tent of overlapping leaves. The corners turn up independently of the steep central spire.
function crown(p: Parts, m: TownLooks, x: number, y: number, z: number, w: number, d: number, h: number, roundPlan = false) {
  const corner = (v: number) => (roundPlan ? v : Math.sign(v) * Math.pow(Math.abs(v), 0.27));
  const point = (a: number, t: number): Point => {
    const radius = (1 - t) * (1 - 0.55 * t);
    return [x + w * corner(Math.cos(a)) * radius, y + h * t + 0.12 * h * Math.sin(2 * a) ** 2 * (1 - t) ** 5, z + d * corner(Math.sin(a)) * radius];
  };
  const roof = new T.PlaneGeometry(1, 1, 32, 8);
  const pos = roof.attributes.position;
  for (let j = 0; j <= 8; j++) for (let i = 0; i <= 32; i++) pos.setXYZ(j * 33 + i, ...point((i * tau) / 32, j / 8));
  roof.computeVertexNormals();
  p.add(m.roof, roof);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    p.add(
      m.copper,
      line(
        Array.from({ length: 9 }, (_, j) => point(a, j / 8)),
        0.075,
      ),
    );
    p.add(
      m.copper,
      line(
        Array.from({ length: 5 }, (_, k) => point(a + (k * tau) / 32, 0)),
        0.12,
      ),
    );
    if (i % 2) {
      const [u, v, s] = point(a, 0);
      p.add(m.copper, round(0.01, 0.13, 0.86, u, v + 0.36, s));
      p.add(m.glow, new T.OctahedronGeometry(0.15).scale(1, 2, 1).translate(u, v - 0.35, s));
    }
  }
  p.add(m.copper, round(0.015, 0.23, 1.8, x, y + h + 0.35, z));
}

// Pointed windows, with two forked mullions following the outline of a leaf.
function lancet(p: Parts, m: TownLooks, x: number, y: number, z: number, w: number, h: number, door = false) {
  const shape = new T.Shape();
  shape.moveTo(-w, 0);
  shape.lineTo(-w, h * 0.56);
  shape.quadraticCurveTo(-w, h * 0.81, 0, h);
  shape.quadraticCurveTo(w, h * 0.81, w, h * 0.56);
  shape.lineTo(w, 0);
  p.add(door ? m.door : m.glow, new T.ShapeGeometry(shape, 6).translate(x, y, z));
  for (const s of [-1, 1]) {
    const a = x + s * w;
    p.add(
      m.copper,
      line(
        [
          [a, y, z],
          [a, y + h * 0.54, z],
          [x + s * w * 0.78, y + h * 0.8, z],
          [x, y + h, z],
        ],
        door ? 0.14 : 0.062,
      ),
    );
    if (!door)
      p.add(
        m.copper,
        line(
          [
            [x, y, z + 0.03],
            [x, y + h * 0.38, z + 0.03],
            [a, y + h * 0.63, z + 0.03],
          ],
          0.032,
          5,
        ),
      );
    else p.add(m.glow, new T.OctahedronGeometry(0.11).scale(1, 2, 1).translate(x + s * 0.21, y + 1.35, z + 0.06));
  }
  p.add(m.ashlar, box(2 * w + 0.3, 0.14, 0.34, x, y, z));
}

function tower(p: Parts, m: TownLooks, x: number, z: number, r: number, h: number) {
  p.add(m.ashlar, round(r, r * 1.05, h, x, h / 2, z));
  for (const y of [0.5, h * 0.68, h - 0.25]) {
    p.add(m.copper, round(r + 0.27, r + 0.17, 0.18, x, y, z));
    p.add(m.stone, round(r + 0.17, r, 0.32, x, y - 0.25, z));
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    const bay = new Parts();
    lancet(bay, m, 0, h * 0.72, r + 0.04, r * 0.17, h * 0.21);
    bay.add(m.copper, round(0.055, 0.11, h * 0.65, 0, h * 0.34, r * 1.035).rotateY(tau / 16));
    p.take(bay, x, 0, z, a);
  }
  crown(p, m, x, h, z, r * 1.45, r * 1.45, h * 0.46, true);
}

export function moonHouse(place: Place, m: TownLooks, variant: number) {
  const hall = place.style === 'townhall',
    inn = place.style === 'tavern';
  const roof = m.roof.clone(),
    glass = m.glow.clone();
  roof.color.set(['#41968a', '#3e7091', '#477979', '#475091'][variant % 4]);
  glass.emissive.set(inn ? '#ffb366' : ['#80cfff', '#ffce8f', '#70e7dc', '#cabaff'][variant % 4]);
  glass.emissiveIntensity = inn ? 1.18 : 0.68;
  m = { ...m, roof, glow: glass };
  const size = houseSize(place.r, place.h);
  const w = hall ? 15 : inn ? 19 : size.wide,
    d = hall ? 8.4 : inn ? 16 : size.deep;
  const h = hall ? 13 : inn ? 9.8 : size.eave + [0.65, 2.4, 0.15][variant % 3];
  const p = new Parts(),
    front = d / 2 + 0.065,
    door = inn ? -5 : 0;
  p.add(m.plaster, box(w, h, d, 0, h / 2, 0));
  p.add(m.stone, box(w + 0.22, 0.86, d + 0.22, 0, 0.36, 0));
  for (const y of [0.86, h - 0.24]) p.add(m.copper, box(w + 0.34, 0.13, d + 0.34, 0, y, 0));
  for (let i = 0; i < 4; i++) {
    const bay = new Parts(),
      span = i % 2 ? d : w,
      depth = (i % 2 ? w : d) / 2 + 0.07;
    const n = hall || inn ? 5 : 3;
    for (let k = 0; k < n; k++) {
      const x = ((k - (n - 1) / 2) * span) / n;
      if (i !== 0 || Math.abs(x - door) > 2.35) lancet(bay, m, x, 1.24, depth, 0.59, Math.min(h - 1.85, 3.8));
      if (h > 8) lancet(bay, m, x, h * 0.57, depth, 0.68, h * 0.34);
    }
    for (const s of [-1, 1]) {
      const x = s * (span / 2 - 0.16);
      bay.add(m.ashlar, round(0.2, 0.35, h, x, h / 2, depth));
      bay.add(
        m.copper,
        line(
          [
            [x, 0.25, depth + 0.26],
            [x, h * 0.52, depth + 0.2],
            [x * 0.87, h * 0.8, depth + 0.15],
            [0, h, depth + 0.1],
          ],
          0.102,
        ),
      );
    }
    p.take(bay, 0, 0, 0, (i * tau) / 4);
  }
  const sill = inn ? 0.88 : 0;
  lancet(p, m, door, sill, front + 0.14, hall ? 2 : 1.29, hall ? 6.6 : 4.15, true);
  for (const s of [-1, 1]) {
    const x = door + s * (inn ? 2.52 : 2.05),
      z = inn ? 10.9 : front + 0.68;
    p.add(m.ashlar, round(0.16, 0.3, 3.6, x, 1.8, z));
    p.add(
      m.copper,
      line(
        [
          [x, 0.3, z + 0.26],
          [x, 3.3, z + 0.18],
          [door + s * 1.5, 4.35, z],
          [door, hall ? 7 : 5.2, z],
        ],
        0.13,
      ),
    );
    p.add(m.glow, new T.OctahedronGeometry(0.21).scale(1, 2, 1).translate(x, 2.8, z + 0.35));
  }
  // Window gardens and climbing roses give the shop fronts a human scale.
  let seed = variant + 17;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const s of [-1, 1]) {
    const x = s * w * 0.33;
    if (!inn) {
      p.add(m.stone, box(1.95, 0.38, 0.72, x, 0.75, front + 0.28));
      p.add(m.copper, box(2, 0.08, 0.78, x, 0.95, front + 0.28));
      for (let j = 0; j < 9; j++) {
        const u = x - 0.79 + j * 0.2,
          v = 1 + rand() * 0.23;
        p.add(foliage, new T.IcosahedronGeometry(0.26).scale(0.82, 1.3, 1).translate(u, v, front + 0.31));
        p.add(petals, new T.IcosahedronGeometry(0.11).translate(u, v + 0.22, front + 0.42));
      }
    }
    const a = variant + s;
    vine(p, rand, (up) => [s * (w * 0.5 - 0.16) + 0.34 * Math.sin(up * 2 + a), up, front + 0.34 * Math.cos(up * 2 + a)], Math.min(h, 4.6));
  }
  if (!inn && !hall && variant % 3 === 1) tower(p, m, w * 0.28, -d * 0.22, 1.36, h + 3.45);
  if (inn) {
    for (let i = 0; i < 5; i++) p.add(m.ashlar, box(5.2, 0.176 * (i + 1), 6 - i * 0.8, door, 0.088 * (i + 1), 11 - i * 0.4));
    crown(p, m, door, 4.95, 9.5, 3.2, 2.2, 3.3);
  }
  crown(p, m, 0, h, 0, w * 0.61, d * 0.63, hall ? 10 : inn ? 7 : 3.5 + (variant % 3));
  if (hall) {
    for (const s of [-1, 1]) tower(p, m, s * 9.6, 6.4, 2.12, 16);
    tower(p, m, 0, -1.7, 3.35, 22);
    // Offset inner arc leaves a tapered crescent enclosing a floating star.
    const moon = new T.Shape();
    moon.absarc(0, 0, 2.7, 2.36, Math.PI * 2 + 0.78, false);
    moon.absarc(0, 1.24, 2.03, 0.34, 2.8, true);
    p.add(
      m.copper,
      new T.ExtrudeGeometry(moon, { depth: 0.36, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 }).translate(0, 11, front + 0.38),
    );
    p.add(m.glow, new T.OctahedronGeometry(0.76).scale(1, 1.7, 1).translate(0, 11.6, front + 0.75));
    const base = new Parts();
    base.add(m.stone, box(22, 1, 14, 0, 0.5, 0));
    for (let i = 0; i < 3; i++) base.add(m.ashlar, box(8, 0.75 - i * 0.25, 0.6, 0, 0.375 - i * 0.125, 7.3 + i * 0.6));
    return base.take(p, 0, 1, -1.8).build();
  }
  if (inn) tower(p, m, 6, -3, 2.6, 12.5);
  return p.build();
}

// Painted guild silhouettes in a 100-unit square, shared by both faces and every race.
const guilds: Record<string, string> = {
  'The Gilded Kettle': 'M20 33H72V42H88V70H72V83H20ZM72 49V63H81V49ZM16 29Q44 6 76 29Z',
  Smithy: 'M6 32H89V48L64 54L59 68L76 78H23L40 68L36 53Q14 50 6 32Z',
  Armourer: 'M16 20L50 12L84 20Q84 73 50 90Q16 73 16 20M50 24V76Q70 58 71 32Z',
  Weaponsmith: 'M45 68L43 25L50 8L57 25L55 68H73V75H54V92H46V75H27V68Z',
  Alchemist: 'M35 14H65V21H59V43L84 79Q84 86 76 86H24Q16 86 16 79L41 43V21H35ZM48 21V45L40 57H60L52 45V21Z',
  Bakery: 'M9 65Q7 39 30 33L37 49L36 30L49 28L57 45L56 28Q93 30 91 65L83 74H17Z',
  'Herb Garden': 'M22 76Q8 23 85 12Q86 82 32 79L70 30Z',
  'Fishers’ Hut': 'M9 27L30 42Q59 12 93 50Q59 88 30 58L9 73Z',
  'Tea House': 'M12 32H74V39Q104 34 85 58L68 62Q43 89 21 63ZM15 78H80V84H15Z',
  "Miners' Lodge": 'M10 49Q30 8 90 30L58 34L43 88L34 85L48 35Z',
  Tannery: 'M15 22L33 13Q50 34 67 13L85 22Q64 50 85 78L67 87Q50 66 33 87L15 78Q36 50 15 22Z',
  Scriptorium: 'M15 86L36 59Q31 22 85 10L78 38L59 43L73 46L41 65Z',
  Wheelwright: 'M50 10A40 40 0 1 1 49 10ZM45 20V45H20Q25 23 45 20M55 20V45H80Q75 23 55 20M45 80V55H20Q25 77 45 80M55 80V55H80Q75 77 55 80',
  Stable: 'M22 16H37Q12 73 50 74Q88 73 63 16H78Q105 89 50 89Q-5 89 22 16',
  Cloth: 'M14 30L36 14L50 23L64 14L86 30L75 48L68 44V83H32V44L25 48Z',
  'Net Loft': 'M20 16H80L65 80H35ZM30 25L50 46L70 25ZM37 66L50 53L63 66Z',
  'Coal Shed': 'M10 67L27 36L49 48L64 20L91 65L78 78H21Z',
  'Hall of Callings': 'M50 6L60 39L90 50L60 61L50 94L40 61L10 50L40 39Z',
};
guilds.Smokehouse = guilds['Fishers’ Hut'];

export function guildSign(m: TownLooks, label: string) {
  const p = new Parts();
  p.add(
    m.copper,
    line(
      [
        [0, 3.8, 0],
        [0, 4.55, 0.65],
        [0, 4.55, 2.2],
        [0, 4.85, 2.55],
      ],
      0.08,
    ),
  );
  for (const z of [0.63, 2.07]) {
    p.add(m.copper, round(0.035, 0.035, 0.68, 0, 4.27, z));
    p.add(m.copper, box(0.22, 1.3, 0.09, 0, 3.47, z));
  }
  p.add(m.door, box(0.17, 1.24, 1.72, 0, 3.47, 1.35));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d')!;
  c.scale(1.28, 1.28);
  c.fillStyle = '#ffdc87';
  c.fill(new Path2D(guilds[label] ?? 'M16 37H84V81H16ZM30 37Q50 -9 70 37H62Q50 9 38 37Z'), 'evenodd');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const paint = new T.MeshBasicMaterial({ map, alphaTest: 0.4 });
  for (const s of [-1, 1]) p.add(paint, new T.PlaneGeometry(1.23, 1.23).rotateY((s * Math.PI) / 2).translate(s * 0.091, 3.47, 1.35));
  return p.build();
}

// The crown of the bridge frames the skyline from both banks. Feet sit on the parapets.
export function bridgeCrown(m: TownLooks, half: number) {
  const p = new Parts();
  for (const s of [-1, 1]) {
    const z = s * (half - 0.18);
    p.add(m.ashlar, round(0.16, 0.33, 4.2, 0, 2.1, z));
    for (const y of [1.32, 3.8, 4.1]) p.add(m.copper, round(0.33, 0.31, 0.14, 0, y, z));
    for (const side of [-1, 1]) {
      const x = side * 0.19;
      p.add(
        m.copper,
        line(
          [
            [x, 1.3, z],
            [x, 4, z],
            [x, 5.8, z * 0.74],
            [x, 7.6, 0],
          ],
          0.12,
          12,
        ),
      );
      p.add(
        m.ashlar,
        line(
          [
            [x, 3.8, z],
            [x, 5.2, z * 0.78],
            [x, 6.6, 0],
          ],
          0.14,
        ),
      );
      p.add(
        m.copper,
        line(
          [
            [side * 4, 0.52, z],
            [side * 1.6, 1.38, z],
            [x, 3.8, z],
          ],
          0.085,
        ),
      );
    }
    p.add(m.copper, round(0.018, 0.2, 2.9, 0, 5.48, z));
  }
  p.add(m.copper, new T.TorusGeometry(0.78, 0.065, 6, 24).rotateY(Math.PI / 2).translate(0, 5.7, 0));
  p.add(m.glow, new T.OctahedronGeometry(0.34).scale(1, 1.85, 1).translate(0, 5.7, 0));
  return p.build();
}

export function streetLanterns(m: TownLooks, posts: Point[]) {
  const p = new Parts();
  for (const [x, y, z] of posts) {
    p.add(m.ashlar, round(0.14, 0.28, 0.84, x, y + 0.42, z));
    for (const height of [0.86, 3, 3.69]) p.add(m.copper, round(0.2, 0.23, 0.11, x, y + height, z));
    for (const s of [-1, 1])
      p.add(
        m.copper,
        line(
          [
            [x, y + 2.6, z],
            [x + s * 0.28, y + 3.32, z],
            [x, y + 3.98, z],
          ],
          0.042,
        ),
      );
    p.add(m.copper, round(0.01, 0.13, 0.68, x, y + 4, z));
  }
  return p.build();
}
