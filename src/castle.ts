import * as THREE from 'three';
import { doorway, fuse, pane, shell, steadLooks, tools } from './stead.ts';
import { STAG_WALL, type Court } from './stagwallplan.ts';
import { tree } from './treekinds.ts';

/**
 * What a city of men is built of beyond a village's houses (Antonia, 2026-12-29: "mit burg und schloss und rittern
 * und so"): the city wall with its towers and gatehouse, the keep on its mound (the Burg), the palace (the
 * Schloss), a chapel, tall town houses with a timbered upper floor, and what stands about a tiltyard. All of it is
 * the Sheaflands' field stone and the same plain shapes (`src/stead.ts`), joined into one mesh a material. A
 * building's front is its own +z. Everything is in the land's own coordinates or the building's.
 */

type Look = ReturnType<typeof steadLooks>;
/** A circle a walker cannot enter, in a building's own coordinates or the land's. */
type Ring = { x: number; z: number; r: number };
export interface Built {
  group: THREE.Group;
  /** How wide it stands in a walker's way round its middle. */
  blocks: number;
  /** What else of it stands in the way: its wings and towers. */
  walls?: Ring[];
  /** How near its middle the line from the camera to the walker has to pass for it to fade. */
  fades?: number;
}

let own: { plaster: THREE.Material; cloth: THREE.Material; pale: THREE.Material; gold: THREE.Material; sand: THREE.Material } | null = null;
const more = (look: Look) =>
  (own ??= {
    plaster: look.flat('#e7dcc2'),
    cloth: look.flat('#27478c', true),
    pale: look.flat('#ece4cf', true),
    gold: new THREE.MeshStandardMaterial({ color: '#c9a24a', roughness: 0.45, metalness: 0.6, flatShading: true, side: THREE.DoubleSide }),
    sand: look.flat('#c9b98a'),
  });
const roofOf = (look: Look, colour: string): THREE.Material => {
  let roof = look.roofs.get(colour);
  if (!roof) look.roofs.set(colour, (roof = look.flat(colour, true)));
  return roof;
};
/** How many street trees have been planted: each grows from the next seed. */
let planted = 0;
/** A colour that is one material for the whole city, however many houses use it. */
const tints = new Map<string, THREE.Material>();
const tintOf = (look: Look, colour: string, cloth = false): THREE.Material => {
  const key = `${colour}${cloth ? ' cloth' : ''}`;
  let tint = tints.get(key);
  if (!tint) tints.set(key, (tint = look.flat(colour, cloth)));
  return tint;
};
/** The plaster of the town houses, the paint of their signs, their awnings and their flowers. */
const PLASTERS = ['#e7dcc2', '#dcc79e', '#d2d4bf', '#e3cdbb', '#cbc4b4', '#ead9a8'];
const SIGNS = ['#b8442e', '#d6a83a', '#3f6f8a', '#4f7a3e', '#e8dcc0'];
const AWNINGS = ['#a8482e', '#c9a23a', '#5a7a4a', '#b9a888'];
const FLOWERS = ['#d86a5a', '#e8c44a', '#d889b8', '#f0ece0'];
const SLATE = '#59605e';
/** How high the city wall's walk lies, and how high its towers stand. */
const WALL = { high: 7.2, thick: 2.2, tower: 10.6, gate: 12.6 };

/** Battlements along a straight edge at a height: merlons a pace wide with gaps of the same between them. */
function merlons(group: THREE.Group, look: Look, ax: number, az: number, bx: number, bz: number, y: number): void {
  const { box } = tools(group);
  const length = Math.hypot(bx - ax, bz - az);
  const count = Math.max(Math.round(length / 1.9), 1);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    box((length / count) * 0.56, 0.95, 0.45, look.wall, ax + (bx - ax) * t, y + 0.47, az + (bz - az) * t, [0, Math.atan2(-(bz - az), bx - ax), 0]);
  }
}

/** A round tower: battlements round its top, or under a `roof` a pointed cap of slate with a gilded knob. */
function roundTower(group: THREE.Group, look: Look, x: number, z: number, r: number, h: number, roof?: THREE.Material): void {
  const { add, box, tube } = tools(group);
  tube(r, r * 1.09, h + 1, look.wall, x, (h - 1) / 2, z, 14);
  tube(r + 0.34, r + 0.04, 0.5, look.quoin, x, h + 0.05, z, 14);
  if (roof) {
    add(new THREE.ConeGeometry(r + 0.6, r * 1.7 + 1.2, 14), roof, x, h + 0.3 + (r * 1.7 + 1.2) / 2, z);
    add(new THREE.SphereGeometry(0.2, 8, 6), more(look).gold, x, h + 0.45 + r * 1.7 + 1.2, z);
    return;
  }
  const count = Math.max(Math.round((r * 6.28) / 1.9), 6);
  for (let k = 0; k < count; k++) {
    const turn = (k / count) * Math.PI * 2;
    box(0.95, 0.95, 0.42, look.wall, x + Math.sin(turn) * (r + 0.08), h + 0.77, z + Math.cos(turn) * (r + 0.08), [0, turn, 0]);
  }
}

/** A long banner hanging flat against something: royal blue with a pale lozenge and a gilded hem. `turn` is the way it faces. */
function hanging(group: THREE.Group, look: Look, x: number, y: number, z: number, turn: number, wide = 1.3, long = 4.6): void {
  const { box } = tools(group);
  const kit = more(look);
  const [sx, sz] = [Math.sin(turn), Math.cos(turn)];
  box(wide, long, 0.05, kit.cloth, x, y, z, [0, turn, 0]);
  box(wide, 0.28, 0.07, kit.gold, x, y - long / 2 + 0.14, z, [0, turn, 0]);
  box(wide * 0.42, wide * 0.42, 0.06, kit.pale, x + sx * 0.02, y + long * 0.14, z + sz * 0.02, [0, turn, Math.PI / 4]);
}

/** A tall window of a great house: the light of many candles behind it, in a frame of dressed stone. `along` says which wall it sits in. */
function tall(group: THREE.Group, look: Look, x: number, y: number, z: number, along: 'x' | 'z', high = 2.2, wide = 0.9): void {
  const { box } = tools(group);
  const [w, d] = along === 'x' ? [wide, 0.1] : [0.1, wide];
  const [fw, fd] = along === 'x' ? [wide + 0.3, 0.22] : [0.22, wide + 0.3];
  box(w, high, d, look.glow, x, y, z);
  box(fw, 0.16, fd, look.quoin, x, y - high / 2 - 0.08, z);
  box(fw, 0.2, fd, look.quoin, x, y + high / 2 + 0.1, z);
  box(along === 'x' ? 0.07 : 0.13, high, along === 'x' ? 0.13 : 0.07, look.timber, x, y, z);
}

/** A part of a building with its ridge turned a quarter: built in a group of its own, joined, and set in place. */
function turned(parent: THREE.Group, x: number, z: number, build: (group: THREE.Group) => void): void {
  const part = new THREE.Group();
  build(part);
  fuse(part);
  part.position.set(x, 0, z);
  part.rotation.y = Math.PI / 2;
  parent.add(part);
}

/**
 * The wall of Stagwall, in the land's own coordinates: one piece for each stretch between two towers, each with
 * the tower at its beginning, and the gatehouse over the West Gate. Each piece says where it stands in a walker's
 * way and, as `fades`, the rings by which it turns see-through when it stands between the camera and the walker.
 */
export function cityWall(): { group: THREE.Group; walls: Ring[] }[] {
  const look = steadLooks();
  const pieces: { group: THREE.Group; walls: Ring[] }[] = [];
  const last = STAG_WALL.length - 1;
  STAG_WALL.forEach(([ax, az], i) => {
    const group = new THREE.Group();
    const { box } = tools(group);
    const walls: Ring[] = [];
    const gate = i === 0 || i === last;
    // The two towers of the gate stand taller, under caps of slate, each with the city's banner on its outer face.
    roundTower(group, look, ax, az, gate ? 3.3 : 3.1, gate ? WALL.gate : WALL.tower, gate || i % 4 === 2 ? roofOf(look, SLATE) : undefined);
    if (gate) hanging(group, look, ax - 3.42, 7.6, az, -Math.PI / 2);
    walls.push({ x: ax, z: az, r: 3.5 });
    if (i < last) {
      const [bx, bz] = STAG_WALL[i + 1];
      const length = Math.hypot(bx - ax, bz - az);
      const [dx, dz] = [(bx - ax) / length, (bz - az) / length];
      const [mx, mz] = [(ax + bx) / 2, (az + bz) / 2];
      const turn: [number, number, number] = [0, Math.atan2(-dz, dx), 0];
      // Outward is away from the market.
      const out = dz * mx - dx * mz > 0 ? 1 : -1;
      const [nx, nz] = [dz * out, -dx * out];
      box(length, WALL.high + 1, WALL.thick, look.wall, mx, (WALL.high - 1) / 2, mz, turn);
      box(length, 0.3, WALL.thick + 0.7, look.quoin, mx, WALL.high + 0.15, mz, turn);
      box(length, 0.5, 0.45, look.wall, mx + nx * 1.2, WALL.high + 0.55, mz + nz * 1.2, turn);
      merlons(group, look, ax + nx * 1.2, az + nz * 1.2, bx + nx * 1.2, bz + nz * 1.2, WALL.high + 0.8);
      for (let d = 3.2; d < length - 2.6; d += 2.4) walls.push({ x: ax + dx * d, z: az + dz * d, r: 1.7 });
    }
    fuse(group);
    pieces.push({ group, walls });
  });
  // The gatehouse: a chamber over the passage between the two gate towers, battlements on both its faces, the teeth
  // of the raised portcullis under it, the crown's shield over the arch, and a torch at either side.
  const [[gx, north], [, south]] = [STAG_WALL[0], STAG_WALL[last]];
  const gatehouse = new THREE.Group();
  const { box } = tools(gatehouse);
  const [mid, span, kit] = [(north + south) / 2, south - north, more(look)];
  box(3.6, 4.6, span - 4.6, look.wall, gx, 7.3, mid);
  box(4.2, 0.3, span - 4.6, look.quoin, gx, 9.75, mid);
  for (const side of [-1, 1]) {
    merlons(gatehouse, look, gx + side * 1.85, north + 2.6, gx + side * 1.85, south - 2.6, 9.9);
    for (const end of [-1, 1]) box(3.7, 1.25, 1.25, look.quoin, gx, 4.75, mid + end * (span / 2 - 3.5), [Math.PI / 4, 0, 0]);
    // A torch in an iron cresset at either side of the arch.
    for (const z of [north + 3.05, south - 3.05]) {
      box(0.08, 0.5, 0.08, look.iron, gx + side * 1.95, 2.9, z);
      box(0.26, 0.1, 0.26, look.iron, gx + side * 2, 3.16, z);
      box(0.16, 0.34, 0.16, look.flame, gx + side * 2, 3.38, z);
    }
    const torch = new THREE.PointLight('#ffb060', 13, 18, 2);
    torch.position.set(gx + side * 3, 3.6, mid);
    gatehouse.add(torch);
  }
  for (let z = north + 3.6; z < south - 3.4; z += 0.55) box(0.1, 1.2, 0.1, look.iron, gx - 1.2, 4.5, z);
  box(0.12, 0.12, span - 6.4, look.iron, gx - 1.2, 4.9, mid);
  box(0.14, 1.5, 1.2, kit.cloth, gx - 1.86, 7.2, mid);
  box(0.18, 0.55, 0.55, kit.gold, gx - 1.9, 7.3, mid, [Math.PI / 4, 0, 0]);
  fuse(gatehouse);
  pieces.push({ group: gatehouse, walls: [] });
  return pieces;
}

/** A building of the city: a town house, the chapel, the keep or the palace. */
export function castle(style: Court, place: { r: number; h: number; roof: string }, seed: number): Built {
  const look = steadLooks();
  const kit = more(look);
  const roof = roofOf(look, place.roof);
  const group = new THREE.Group();
  const { add, box, tube } = tools(group);
  const pick = (n: number): number => Math.abs(Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453) % 1;
  const { r, h } = place;
  let built: Omit<Built, 'group'> = { blocks: r * 1.15 };
  switch (style) {
    case 'townhouse': {
      // A narrow house on a ground floor of stone, plastered between dark timbers above. No two are alike (Antonia,
      // 2026-12-29: "can we make stagwall look more versatile?"): by its seed a house has one upper floor or two,
      // a front that juts out over the street or stands flush, plaster of its own colour, one of three ways of
      // timbering, its gable or its eaves to the street, and some hang out a sign, an awning or boxes of flowers.
      const floors = pick(3) > 0.56 ? 2 : 1;
      const upper = 2.5 * floors;
      const jetty = pick(4) > 0.42 ? 0.45 : 0;
      const gabled = pick(6) > 0.32;
      const plaster = tintOf(look, PLASTERS[Math.floor(pick(5) * PLASTERS.length)]);
      const [w, d, rise] = [r * 1.3, r * 1.75, r * (gabled ? 0.78 : 0.56)];
      const front = d / 2 + jetty;
      // The upper floors and the roof: one shell, set on the stone and reaching out over it in front.
      const top = new THREE.Group();
      if (gabled) shell(top, d + jetty, w, upper, rise, roof, plaster);
      else shell(top, w, d + jetty, upper, rise, roof, plaster);
      fuse(top);
      top.position.set(0, h, jetty / 2);
      if (gabled) top.rotation.y = Math.PI / 2;
      group.add(top);
      box(w + 0.14, h + 0.7, d + 0.14, look.wall, 0, (h - 0.7) / 2, 0);
      box(w + 0.5, 0.26, d + 0.5 + jetty, look.timber, 0, h + 0.05, jetty / 2);
      // The brackets that carry a jettied front.
      if (jetty) for (const x of [-w * 0.42, 0, w * 0.42]) box(0.16, 0.5, 0.16, look.timber, x, h - 0.2, d / 2 + 0.2, [0.7, 0, 0]);
      // Timbering on the front: corner posts and a rail at each floor, then studs, braces or crosses between them.
      const face = front + 0.03;
      const pattern = Math.floor(pick(7) * 3);
      for (const x of [-w / 2, w / 2]) box(0.18, upper, 0.1, look.timber, x * 0.97, h + upper / 2, face);
      for (let floor = 1; floor <= floors; floor++) box(w, 0.16, 0.1, look.timber, 0, h + 2.5 * floor, face);
      for (let floor = 0; floor < floors; floor++) {
        const y = h + 2.5 * floor + 1.25;
        if (pattern === 0) {
          for (const x of [-w * 0.18, w * 0.18]) box(0.14, 2.5, 0.1, look.timber, x, y, face);
          for (const side of [-1, 1]) box(0.13, 2.6, 0.09, look.timber, side * w * 0.34, y, face + 0.005, [0, 0, side * 0.36]);
        } else if (pattern === 1) {
          for (const x of [-w * 0.2, w * 0.2]) box(0.14, 2.5, 0.1, look.timber, x, y, face);
          box(w, 0.13, 0.1, look.timber, 0, y - 0.45, face);
          for (const x of [-w * 0.35, 0, w * 0.35]) for (const lean of [-1, 1]) box(0.1, 0.95, 0.09, look.timber, x, y - 0.86, face + 0.005, [0, 0, lean * 0.62]);
        } else {
          for (let k = 1; k < 7; k++) box(0.11, 2.5, 0.1, look.timber, -w / 2 + (w * k) / 7, y, face);
        }
        for (const x of [-w * 0.27, w * 0.27]) {
          pane(group, x, y + 0.15, face + 0.03, 'x', look, 0.6);
          // Flowers under a window, on some houses.
          if (pick(11) > 0.6 && floor === 0) {
            box(0.82, 0.16, 0.22, look.timber, x, y - 0.38, face + 0.14);
            box(0.74, 0.14, 0.18, tintOf(look, '#5f8a3c'), x, y - 0.26, face + 0.14);
            for (const dx of [-0.24, 0.02, 0.26]) box(0.12, 0.1, 0.12, tintOf(look, FLOWERS[Math.floor(pick(12) * FLOWERS.length)]), x + dx, y - 0.18, face + 0.15);
          }
        }
      }
      if (gabled) {
        box(0.16, rise * 0.9, 0.1, look.timber, 0, h + upper + rise * 0.45, face);
        pane(group, 0, h + upper + rise * 0.3, face + 0.03, 'x', look, 0.5);
      } else {
        // Eaves to the street: a dormer looks out of the roof.
        const [dy, dz] = [h + upper + rise * 0.42, front - d * 0.22];
        box(1.3, 1.0, 1.1, plaster, 0, dy, dz);
        for (const lean of [-1, 1]) box(0.95, 0.09, 1.3, roof, lean * 0.36, dy + 0.72, dz, [0, 0, -lean * 0.72]);
        pane(group, 0, dy + 0.05, dz + 0.57, 'x', look, 0.5);
      }
      // The side walls are timbered too, more plainly: a rail at each floor and a few posts.
      for (const side of [-1, 1]) {
        const x = side * (w / 2 + 0.035);
        const [long, mid] = [d + jetty, jetty / 2];
        for (let floor = 1; floor <= floors; floor++) box(0.1, 0.15, long, look.timber, x, h + 2.5 * floor, mid);
        for (const z of [-long / 2 + 0.1, -long * 0.18, long * 0.18, long / 2 - 0.1]) box(0.1, upper, 0.15, look.timber, x, h + upper / 2, mid + z);
      }
      const off = (pick(1) > 0.5 ? 1 : -1) * w * 0.22;
      doorway(group, off, d / 2 + 0.07, 1, 2, look);
      pane(group, -off, h * 0.55, d / 2 + 0.09, 'x', look, 0.9);
      for (const side of [-1, 1]) pane(group, side * (w / 2 + 0.09), h + 1.4, -d * 0.15, 'z', look, 0.6);
      box(0.85, h + upper + rise * 0.8, 0.8, look.quoin, (pick(2) > 0.5 ? 1 : -1) * (w / 2 - 0.5), (h + upper + rise * 0.8) / 2, -d * 0.22);
      // A shop hangs out its sign on an iron arm: a painted board, set across the street so it is read walking by.
      if (pick(8) > 0.45) {
        const [sx, sy] = [-off * 1.9, h + 1.15];
        box(0.07, 0.07, 1.25, look.iron, sx, sy, front + 0.62);
        box(0.06, 0.5, 0.06, look.iron, sx, sy - 0.2, front + 0.08, [0.6, 0, 0]);
        box(0.07, 0.62, 0.8, look.timber, sx, sy - 0.48, front + 0.78);
        box(0.09, 0.3, 0.3, tintOf(look, SIGNS[Math.floor(pick(9) * SIGNS.length)]), sx, sy - 0.48, front + 0.78, [Math.PI / 4, 0, 0]);
      }
      // An awning over the shop window, on two posts.
      if (pick(10) > 0.66) {
        const cloth = tintOf(look, AWNINGS[Math.floor(pick(13) * AWNINGS.length)], true);
        box(1.7, 0.05, 1.25, cloth, -off, h * 0.86, d / 2 + 0.62, [0.34, 0, 0]);
        for (const x of [-0.78, 0.78]) box(0.07, h * 0.66, 0.07, look.timber, -off + x, h * 0.33, d / 2 + 1.15);
      }
      built = { blocks: r * 1.15 };
      break;
    }
    case 'chapel': {
      // A nave of stone under slate, a square bell tower at its west end, lancets full of candlelight and a round
      // window in the east gable.
      const [w, d, rise] = [r * 2, r, r * 0.6];
      shell(group, w, d, h, rise, roof, look.wall);
      const tower = h + rise + 5.4;
      box(4.6, tower + 1, 4.6, look.wall, -w / 2 - 1.7, (tower - 1) / 2, 0);
      box(5, 0.4, 5, look.quoin, -w / 2 - 1.7, tower, 0);
      add(new THREE.ConeGeometry(3.7, 4.8, 4), roof, -w / 2 - 1.7, tower + 2.6, 0, [0, Math.PI / 4, 0]);
      add(new THREE.SphereGeometry(0.2, 8, 6), kit.gold, -w / 2 - 1.7, tower + 5.1, 0);
      for (const [x, z] of [[0, 2.32], [0, -2.32], [-2.32, 0], [2.32, 0]]) box(x ? 0.1 : 1.1, 1.9, x ? 1.1 : 0.1, look.dark, -w / 2 - 1.7 + x, tower - 1.7, z);
      doorway(group, w * 0.12, d / 2, 1.5, 2.7, look);
      for (const x of [-w * 0.3, -w * 0.1, w * 0.34]) tall(group, look, x, h * 0.55, d / 2 + 0.02, 'x', 2.4, 0.7);
      for (const x of [-w * 0.3, -w * 0.08, w * 0.14, w * 0.34]) tall(group, look, x, h * 0.55, -d / 2 - 0.02, 'x', 2.4, 0.7);
      tube(1.15, 1.15, 0.12, look.glow, w / 2 + 0.02, h + rise * 0.28, 0, 12, [0, 0, Math.PI / 2]);
      add(new THREE.TorusGeometry(1.2, 0.13, 5, 14), look.quoin, w / 2 + 0.05, h + rise * 0.28, 0, [0, Math.PI / 2, 0]);
      built = { blocks: 0, walls: [{ x: -w * 0.3, z: 0, r: d * 0.6 }, { x: 0, z: 0, r: d * 0.6 }, { x: w * 0.3, z: 0, r: d * 0.6 }, { x: -w / 2 - 1.7, z: 0, r: 3.3 }], fades: d * 0.75 };
      break;
    }
    case 'keep': {
      // The Burg: a great square tower on a battered foot, a turret at each corner, a forebuilding with the door,
      // and the garrison's hall against its side.
      const half = r * 0.72;
      box(half * 2, h + 1, half * 2, look.wall, 0, (h - 1) / 2, 0);
      box(half * 2 + 1.2, 2.4, half * 2 + 1.2, look.quoin, 0, 0.7, 0);
      box(half * 2 + 0.6, 0.35, half * 2 + 0.6, look.quoin, 0, h + 0.17, 0);
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        roundTower(group, look, sx * half, sz * half, 2.1, h + 2.6, sx * sz > 0 ? undefined : roofOf(look, SLATE));
        merlons(group, look, sx * half, sz * (half + 0.08), -sx * half, sz * (half + 0.08), h + 0.3);
        merlons(group, look, sz * (half + 0.08), sx * half, sz * (half + 0.08), -sx * half, h + 0.3);
      }
      // Arrow loops on every face, and a few lit rooms high up.
      for (const side of [-1, 1]) {
        for (const level of [0.28, 0.52]) for (const across of [-0.4, 0.4]) {
          box(0.2, 1.5, 0.1, look.dark, across * half, h * level, side * (half + 0.02));
          box(0.1, 1.5, 0.2, look.dark, side * (half + 0.02), h * level, across * half);
        }
        tall(group, look, side * half * 0.4, h * 0.78, half + 0.03, 'x', 1.8, 0.7);
        tall(group, look, side * (half + 0.03), h * 0.78, 0, 'z', 1.8, 0.7);
      }
      // The forebuilding: a flight of steps up to the door, under battlements of its own.
      box(6, 7.4, 5, look.wall, 0, 3.2, half + 2.3);
      box(6.5, 0.3, 5.4, look.quoin, 0, 7.05, half + 2.3);
      merlons(group, look, -3, half + 4.85, 3, half + 4.85, 7.2);
      doorway(group, 0, half + 4.8, 1.7, 2.8, look);
      for (let step = 0; step < 3; step++) box(4.6 + step * 0.9, 0.2, 1, look.quoin, 0, 0.3 - step * 0.14, half + 5.6 + step * 0.8);
      for (const side of [-1, 1]) hanging(group, look, side * 2.1, 4.9, half + 4.84, 0, 1.1, 3.4);
      // The hall: long and low against the keep's left flank, under slate.
      const hall = new THREE.Group();
      shell(hall, 11, 7.4, 5.4, 3.6, roofOf(look, SLATE), look.wall);
      for (const x of [-3.4, 0, 3.4]) tall(hall, look, x, 3, 3.72, 'x', 2.2, 0.8);
      doorway(hall, -4.6, 3.7, 1.2, 2.2, look);
      fuse(hall);
      hall.position.set(-half - 5.4, 0, 0.6);
      group.add(hall);
      // The crown's standard over all.
      tube(0.07, 0.09, 6, look.timber, 0, h + 3.2, 0, 6);
      box(2.4, 1.4, 0.05, kit.cloth, 1.25, h + 5.4, 0);
      box(0.5, 0.5, 0.06, kit.pale, 1.25, h + 5.4, 0, [0, 0, Math.PI / 4]);
      const torch = new THREE.PointLight('#ffb060', 12, 18, 2);
      torch.position.set(0, 3.4, half + 6.4);
      group.add(torch);
      built = { blocks: half * 1.42 + 1.2, walls: [{ x: 0, z: half + 2.6, r: 3.6 }, { x: -half - 3, z: 0.6, r: 4.4 }, { x: -half - 8, z: 0.6, r: 4.4 }], fades: half + 1 };
      break;
    }
    case 'palace': {
      // The Schloss: a long house of two tall floors under steep slate, a wing coming forward at either end to
      // hold a court between them, a gabled bay with the great door in its middle, and four slender towers.
      const [w, d, rise] = [r * 2.25, r * 0.73, r * 0.36];
      const back = new THREE.Group();
      shell(back, w, d, h, rise, roof, look.wall);
      fuse(back);
      back.position.z = -r * 0.2;
      group.add(back);
      const front = -r * 0.2 + d / 2;
      const [wing, reach] = [r * 0.6, r * 0.86];
      for (const side of [-1, 1]) {
        const x = side * (w / 2 - wing / 2);
        turned(group, x, front + reach / 2 - 0.2, (part) => shell(part, reach, wing, h - 1, rise * 0.86, roof, look.wall));
        roundTower(group, look, side * (w / 2 + 0.3), front + reach - 0.4, 1.9, h + 4.2, roof);
        roundTower(group, look, side * (w / 2 + 0.3), -r * 0.2 - d / 2 + 0.3, 1.9, h + 5.4, roof);
        // Windows: on the wing's end, on its side to the court and on its outer side, two floors of them.
        for (const level of [0.3, 0.72]) {
          tall(group, look, x, (h - 1) * level + 0.3, front + reach - 0.16, 'x');
          for (const along of [0.28, 0.66]) {
            tall(group, look, x - side * (wing / 2 + 0.03), (h - 1) * level + 0.3, front + reach * along, 'z');
            tall(group, look, x + side * (wing / 2 + 0.03), (h - 1) * level + 0.3, front + reach * along, 'z');
          }
          tall(group, look, side * (w / 2 - wing - 1.6), h * level + 0.2, front + 0.03, 'x');
          for (const across of [0.12, 0.3, 0.42]) tall(group, look, side * w * across, h * level + 0.2, -r * 0.2 - d / 2 - 0.03, 'x');
        }
      }
      // The bay with the great door, the steps before it and the crown's banners beside it.
      const bay = r * 0.52;
      turned(group, 0, front + 1.3, (part) => shell(part, 3.2, bay, h + 1.6, bay * 0.5, roof, look.wall));
      doorway(group, 0, front + 2.92, 2.3, 3.7, look);
      tall(group, look, 0, h * 0.78, front + 2.95, 'x', 2.4, 1.5);
      for (let step = 0; step < 3; step++) box(bay + 1 + step * 1.6, 0.2, 1.1, look.quoin, 0, 0.32 - step * 0.14, front + 3.6 + step * 0.9);
      for (const side of [-1, 1]) {
        hanging(group, look, side * (bay / 2 - 0.9), h * 0.5, front + 2.96, 0, 1.2, 4.4);
        box(0.26, 0.1, 0.26, look.iron, side * (bay / 2 + 0.7), 2.7, front + 0.26);
        box(0.16, 0.34, 0.16, look.flame, side * (bay / 2 + 0.7), 2.92, front + 0.26);
      }
      const lamp = new THREE.PointLight('#ffc070', 15, 22, 2);
      lamp.position.set(0, 4, front + 6);
      group.add(lamp);
      const rings: Ring[] = [{ x: 0, z: front + 1.3, r: bay * 0.55 }];
      for (const across of [-0.4, -0.2, 0, 0.2, 0.4]) rings.push({ x: w * across, z: -r * 0.2, r: d * 0.62 });
      for (const side of [-1, 1]) for (const along of [0.3, 0.75]) rings.push({ x: side * (w / 2 - wing / 2), z: front + reach * along, r: wing * 0.62 });
      built = { blocks: 0, walls: rings, fades: d * 0.8 };
      break;
    }
  }
  fuse(group);
  return { group, ...built };
}

export const CASTLE_PROPS = ['statue', 'quintain', 'banner', 'lists', 'lances', 'firebowl', 'planter'] as const;
export type CastleProp = (typeof CASTLE_PROPS)[number];

/** What stands about a city of knights: the founder's statue, a quintain, a banner on its pole, the lists, a rack of lances, a fire bowl. */
export function castleProp(kind: CastleProp): Built {
  const look = steadLooks();
  const kit = more(look);
  const group = new THREE.Group();
  const { add, box, tube } = tools(group);
  let built: Omit<Built, 'group'> = { blocks: 0.5 };
  switch (kind) {
    case 'statue': {
      // A knight in stone on a stepped plinth, both hands on the sword that stands before him.
      box(4.2, 0.36, 4.2, look.quoin, 0, 0.18, 0);
      box(3.2, 0.36, 3.2, look.quoin, 0, 0.54, 0);
      box(2.1, 1.7, 2.1, look.wall, 0, 1.55, 0);
      box(2.4, 0.22, 2.4, look.quoin, 0, 2.5, 0);
      for (const side of [-1, 1]) tube(0.19, 0.22, 1.5, look.quoin, side * 0.24, 3.35, 0, 7);
      tube(0.44, 0.36, 1.25, look.quoin, 0, 4.7, 0, 8);
      for (const side of [-1, 1]) tube(0.13, 0.15, 1.05, look.quoin, side * 0.44, 4.55, 0.26, 6, [-0.55, 0, side * 0.42]);
      add(new THREE.SphereGeometry(0.27, 9, 7), look.quoin, 0, 5.62, 0);
      add(new THREE.ConeGeometry(0.3, 0.32, 8), look.quoin, 0, 5.92, 0);
      box(0.11, 2.3, 0.06, look.quoin, 0, 3.75, 0.5);
      box(0.6, 0.09, 0.1, look.quoin, 0, 4.5, 0.5);
      box(1.1, 1.9, 0.06, look.quoin, 0, 4.2, -0.34, [0.1, 0, 0]);
      for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]]) box(0.18, 0.3, 0.18, look.flame, x, 0.87, z);
      const lamp = new THREE.PointLight('#ffc070', 12, 18, 2);
      lamp.position.set(0, 2.2, 2.6);
      group.add(lamp);
      built = { blocks: 2.5 };
      break;
    }
    case 'quintain': {
      // A post with an arm that swings: a shield to strike at one end, a sandbag at the other for whoever is slow.
      for (const turn of [0, Math.PI / 2]) box(1.5, 0.12, 0.14, look.timber, 0, 0.06, 0, [0, turn, 0]);
      tube(0.08, 0.1, 2.6, look.timber, 0, 1.3, 0, 6);
      box(2.6, 0.1, 0.1, look.timber, 0, 2.5, 0);
      tube(0.42, 0.42, 0.06, kit.cloth, -1.25, 2.2, 0.08, 9, [Math.PI / 2, 0, 0]);
      tube(0.14, 0.14, 0.08, kit.gold, -1.25, 2.2, 0.1, 7, [Math.PI / 2, 0, 0]);
      box(0.03, 0.55, 0.03, look.iron, 1.25, 2.2, 0);
      add(new THREE.SphereGeometry(0.22, 7, 6), look.sack, 1.25, 1.78, 0).scale.set(1, 1.35, 1);
      built = { blocks: 0.5 };
      break;
    }
    case 'banner': {
      tube(0.06, 0.08, 6.4, look.timber, 0, 3.2, 0, 6);
      box(1.6, 0.07, 0.07, look.timber, 0, 6.1, 0);
      add(new THREE.SphereGeometry(0.12, 7, 5), kit.gold, 0, 6.48, 0);
      hanging(group, look, 0, 4.15, 0.06, 0, 1.35, 3.7);
      built = { blocks: 0.3 };
      break;
    }
    case 'lists': {
      // The barrier two riders pass on either side of: a long rail hung with cloth in the crown's two colours.
      const long = 26;
      box(long, 0.12, 0.12, look.timber, 0, 1.25, 0);
      const walls: Ring[] = [];
      for (let x = -long / 2; x <= long / 2 + 0.01; x += 2.6) {
        tube(0.08, 0.09, 1.3, look.timber, x, 0.65, 0, 6);
        walls.push({ x, z: 0, r: 0.9 }, { x: x + 1.3, z: 0, r: 0.9 });
      }
      for (let i = 0; i < 10; i++) box(2.5, 0.8, 0.04, i % 2 ? kit.pale : kit.cloth, -long / 2 + 1.3 + i * 2.6, 0.78, 0);
      built = { blocks: 0, walls };
      break;
    }
    case 'lances': {
      for (const side of [-1, 1]) tube(0.07, 0.08, 1.7, look.timber, side * 1.3, 0.85, 0, 6);
      box(2.8, 0.09, 0.09, look.timber, 0, 1.55, 0);
      for (let i = 0; i < 6; i++) {
        const x = -1.05 + i * 0.42;
        tube(0.025, 0.045, 3.5, look.timber, x, 1.72, 0.3, 5, [-0.2, 0, 0]);
        tube(0.05, 0.05, 0.4, i % 2 ? kit.pale : kit.cloth, x, 1.1, 0.42, 5, [-0.2, 0, 0]);
      }
      built = { blocks: 1.1 };
      break;
    }
    case 'planter': {
      // A street tree: a kerb of dressed stone round a bed of earth, and a linden in it (src/treekinds.ts), each one
      // grown from its own seed. The tree is joined to the rest as it is: its colours sit in its corners.
      for (const [x, z, wide, deep] of [[0, 1.05, 2.4, 0.3], [0, -1.05, 2.4, 0.3], [1.05, 0, 0.3, 1.8], [-1.05, 0, 0.3, 1.8]]) box(wide, 0.42, deep, look.quoin, x, 0.21, z);
      box(1.8, 0.3, 1.8, look.earth, 0, 0.15, 0);
      fuse(group);
      const linden = tree('linden', ++planted);
      linden.position.y = 0.25;
      linden.scale.setScalar(1.12);
      group.add(linden);
      return { group, blocks: 1.1 };
    }
    case 'firebowl': {
      for (let k = 0; k < 3; k++) tube(0.035, 0.035, 1.25, look.iron, Math.sin(k * 2.094) * 0.22, 0.58, Math.cos(k * 2.094) * 0.22, 4, [Math.cos(k * 2.094) * 0.22, 0, -Math.sin(k * 2.094) * 0.22]);
      tube(0.4, 0.2, 0.24, look.iron, 0, 1.24, 0, 9);
      add(new THREE.ConeGeometry(0.26, 0.5, 6), look.flame, 0, 1.56, 0);
      const fire = new THREE.PointLight('#ffa050', 11, 16, 2);
      fire.position.set(0, 1.9, 0);
      group.add(fire);
      built = { blocks: 0.5 };
      break;
    }
  }
  fuse(group);
  return { group, ...built };
}
