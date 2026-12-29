import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { leafTexture } from './trees.ts';

/**
 * Twenty kinds of tree for the world's climates (Antonia, 2026-12-29: "can u create 20 different trees for
 * different climates?"), built the way the game's own trees are: a trunk and boughs of plain tapered wood, and a
 * crown of many small cards of leaves, needles or fronds, turned every way. Each tree is made from its kind and a
 * seed, so no two of a kind are alike, and comes as one mesh of wood and one mesh for each sort of card, with its
 * colours in the corners, so that a whole wood of them is a handful of draw calls.
 *
 *   tree('linden', 3)        one tree, standing at nought, as tall as its kind says
 *   TREES.oak.climate        where it grows
 *
 * `_automatic_testing/trees.html` shows all twenty side by side.
 */

export type Climate = 'temperate' | 'cold' | 'dry' | 'hot' | 'wet';
/** What a crown's cards show: broad leaves, sprays of needles, one long frond, or blossom. */
type Look = 'broad' | 'needle' | 'frond' | 'dots';
type V3 = THREE.Vector3;
const v = (x: number, y: number, z: number): V3 => new THREE.Vector3(x, y, z);
const UP = v(0, 1, 0);

const pictures: Partial<Record<Look, THREE.Texture>> = {};
/** The picture on a card, white to grey on nothing, so each card can be tinted. */
function pictureOf(look: Look): THREE.Texture {
  const kept = pictures[look];
  if (kept) return kept;
  if (look === 'broad') return (pictures.broad = leafTexture());
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const pen = canvas.getContext('2d');
  let seed = 41;
  const rand = (): number => ((seed = (seed * 16807) % 2147483647) % 10000) / 10000;
  const grey = (): string => {
    const shade = 150 + Math.floor(rand() * 105);
    return `rgb(${shade}, ${shade}, ${shade})`;
  };
  if (pen && look === 'needle') {
    // Twigs set with needles on both sides, crowding towards the middle.
    pen.lineCap = 'round';
    for (let twig = 0; twig < 30; twig++) {
      const [a, d, turn, long] = [rand() * 6.28, Math.pow(rand(), 0.75) * 82, rand() * 6.28, 60 + rand() * 60];
      const [x, y] = [128 + Math.sin(a) * d, 128 + Math.cos(a) * d];
      pen.strokeStyle = grey();
      pen.lineWidth = 3.2;
      for (let k = 0; k < long; k += 4) {
        const [px, py] = [x + Math.cos(turn) * (k - long / 2), y + Math.sin(turn) * (k - long / 2)];
        for (const side of [-1, 1]) {
          pen.beginPath();
          pen.moveTo(px, py);
          pen.lineTo(px + Math.cos(turn + side * 1.05) * 16, py + Math.sin(turn + side * 1.05) * 16);
          pen.stroke();
        }
      }
    }
  } else if (pen && look === 'frond') {
    // One feather: a rib from the foot of the card to its tip, with leaflets that grow shorter towards the tip.
    for (let k = 0; k < 44; k++) {
      const t = k / 43;
      const y = 250 - t * 240;
      const long = (0.35 + 0.65 * Math.sin(Math.min(t * 1.25 + 0.12, 1) * Math.PI)) * 112;
      for (const side of [-1, 1]) {
        pen.fillStyle = grey();
        pen.save();
        pen.translate(128, y);
        pen.rotate(side * (1.05 - t * 0.35));
        pen.beginPath();
        pen.ellipse(0, -long / 2, 4.2, long / 2, 0, 0, 6.28);
        pen.fill();
        pen.restore();
      }
    }
    pen.fillStyle = 'rgb(200, 200, 200)';
    pen.fillRect(125.5, 8, 5, 246);
  } else if (pen) {
    for (let i = 0; i < 70; i++) {
      const [a, d] = [rand() * 6.28, Math.pow(rand(), 0.7) * 104];
      pen.fillStyle = grey();
      pen.beginPath();
      pen.arc(128 + Math.sin(a) * d, 128 + Math.cos(a) * d, 5 + rand() * 4, 0, 6.28);
      pen.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return (pictures[look] = texture);
}

let wood: THREE.Material | null = null;
const cardLooks = new Map<Look, THREE.Material>();
const woodLook = (): THREE.Material => (wood ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
const cardLook = (look: Look): THREE.Material => {
  let material = cardLooks.get(look);
  if (!material) cardLooks.set(look, (material = new THREE.MeshStandardMaterial({ map: pictureOf(look), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1, vertexColors: true })));
  return material;
};

/** Gives every corner of a shape one colour, a little lighter or darker by `shade`. */
function tinted(shape: THREE.BufferGeometry, colour: string, shade: number): THREE.BufferGeometry {
  const tone = new THREE.Color(colour).multiplyScalar(shade);
  const count = shape.attributes.position.count;
  const colours = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colours.set([tone.r, tone.g, tone.b], i * 3);
  shape.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return shape;
}

interface Puff { look: Look; tones: string[]; wide: number; tall: number; cards: number; size: number }
interface Boughs { forks: number; reach: number; rise: number; depth?: number; spread?: number; thick?: number }

/** One tree in the making: wood and cards are gathered here and joined at the end. */
class Maker {
  readonly wood: THREE.BufferGeometry[] = [];
  readonly cards = new Map<Look, THREE.BufferGeometry[]>();
  private seed: number;
  constructor(seed: number) {
    this.seed = (Math.floor(seed) * 9973 + 7919) % 2147483647 || 1;
    for (let k = 0; k < 3; k++) this.rand();
  }
  rand = (): number => ((this.seed = (this.seed * 16807) % 2147483647) % 100000) / 100000;
  between = (low: number, high: number): number => low + (high - low) * this.rand();
  pick = <T>(list: T[]): T => list[Math.floor(this.rand() * list.length) % list.length];

  /** A straight piece of wood from one place to another, thick at the first and thinner at the second. */
  limb(from: V3, to: V3, thick: number, thin: number, bark: string, sides = 7): void {
    // It runs a little past its end, so that no gap shows where the next piece goes on at another angle.
    const long = from.distanceTo(to) + Math.min(thin * 0.7, 0.1);
    if (long < 0.01) return;
    // A twig needs fewer sides than a trunk.
    const shape = new THREE.CylinderGeometry(thin, thick, long, thick < 0.07 ? 4 : thick < 0.15 ? 5 : sides, 1, true).toNonIndexed();
    shape.translate(0, long / 2, 0);
    shape.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, to.clone().sub(from).normalize()));
    shape.translate(from.x, from.y, from.z);
    this.wood.push(tinted(shape, bark, this.between(0.9, 1.07)));
  }

  /** A bough that does not run straight: it sags or kinks once on its way. */
  bough(from: V3, to: V3, thick: number, thin: number, bark: string, bend = 0.1): void {
    const long = from.distanceTo(to);
    const mid = from.clone().lerp(to, 0.5).add(v(this.between(-1, 1), this.between(-0.6, 0.6), this.between(-1, 1)).multiplyScalar(long * bend));
    this.limb(from, mid, thick, (thick + thin) / 2, bark);
    this.limb(mid, to, (thick + thin) / 2, thin, bark);
  }

  /** The trunk: up from `foot` in a few pieces that wander a little, broad where it meets the ground. Returns its top. */
  stem(tall: number, thick: number, bark: string, lean = 0.04, kink = 0.05, foot = v(0, 0, 0), flare = 1.45): V3 {
    const pieces = Math.max(2, Math.round(tall / 2.2));
    const drift = v(this.between(-1, 1), 0, this.between(-1, 1)).normalize().multiplyScalar(lean * tall);
    let at = foot.clone();
    for (let k = 1; k <= pieces; k++) {
      const t = k / pieces;
      const next = foot.clone().add(v(drift.x * t + this.between(-1, 1) * kink * tall * (k < pieces ? 1 : 0.4), tall * t, drift.z * t + this.between(-1, 1) * kink * tall * (k < pieces ? 1 : 0.4)));
      const [low, high] = [thick * (1 - 0.42 * ((k - 1) / pieces)), thick * (1 - 0.42 * t)];
      this.limb(at, next, k === 1 ? low * flare : low, high, bark, 8);
      at = next;
    }
    return at;
  }

  /**
   * A trunk turned like a jar: `girth` says how thick it is at each share of its height, given as a few marks it
   * runs smoothly between, and it is ribbed a little all the way up, so that it is nowhere quite round.
   */
  jar(tall: number, girth: [at: number, thick: number][], bark: string, sides = 16, rings = 12): void {
    const thickAt = (t: number): number => {
      const k = Math.max(girth.findIndex(([at]) => at >= t), 1);
      const [[a, low], [b, high]] = [girth[k - 1], girth[k]];
      const share = Math.min(Math.max((t - a) / (b - a), 0), 1);
      return low + (high - low) * share * share * (3 - 2 * share);
    };
    const shape = new THREE.CylinderGeometry(1, 1, tall, sides, rings, true);
    shape.translate(0, tall / 2, 0);
    const place = shape.attributes.position as THREE.BufferAttribute;
    const twist = this.rand() * 6.28;
    for (let i = 0; i < place.count; i++) {
      const t = place.getY(i) / tall;
      const a = Math.atan2(place.getX(i), place.getZ(i)) + twist;
      const r = thickAt(t) * (1 + 0.075 * Math.cos(a * 5 + t * 2.4) + 0.04 * Math.sin(a * 3 - t * 4.2));
      place.setXYZ(i, place.getX(i) * r, place.getY(i), place.getZ(i) * r);
    }
    this.wood.push(tinted(shape.toNonIndexed(), bark, 1));
  }

  /** One card, turned any way unless told how. */
  card(look: Look, at: V3, wide: number, long: number, tone: string, turn?: (shape: THREE.BufferGeometry) => void): void {
    const shape = new THREE.PlaneGeometry(wide, long).toNonIndexed();
    if (turn) turn(shape);
    else {
      shape.rotateX((this.rand() - 0.5) * 1.6);
      shape.rotateY(this.rand() * 6.28);
    }
    shape.translate(at.x, at.y, at.z);
    this.cards.set(look, [...(this.cards.get(look) ?? []), tinted(shape, tone, this.between(0.86, 1.1))]);
  }

  /** A cloud of cards filling an egg-shaped space. */
  puff(at: V3, { look, tones, wide, tall, cards, size }: Puff): void {
    for (let i = 0; i < cards; i++) {
      const [a, d, up] = [this.rand() * 6.28, Math.sqrt(this.rand()), this.rand() * 2 - 1];
      const out = d * wide * Math.sqrt(1 - up * up * 0.8);
      this.card(look, v(at.x + Math.sin(a) * out, at.y + up * tall, at.z + Math.cos(a) * out), size * this.between(0.75, 1.25), size * this.between(0.75, 1.25), this.pick(tones));
    }
  }

  /** A ribbon of cards along a row of places: a frond, a hanging withy, a liana. Its picture runs from the first place to the last. */
  ribbon(look: Look, places: V3[], wide: number, tone: string, flat = true): void {
    const points: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    for (let k = 0; k + 1 < places.length; k++) {
      const [a, b] = [places[k], places[k + 1]];
      const along = b.clone().sub(a).normalize();
      let across = new THREE.Vector3().crossVectors(along, UP);
      if (across.lengthSq() < 0.01) across = v(1, 0, 0);
      across.normalize();
      if (!flat) across = new THREE.Vector3().crossVectors(along, across).normalize();
      const normal = new THREE.Vector3().crossVectors(across, along).normalize();
      const [t0, t1] = [k / (places.length - 1), (k + 1) / (places.length - 1)];
      // The ribbon narrows a little towards its end.
      const [w0, w1] = [(wide / 2) * (1 - t0 * 0.25), (wide / 2) * (1 - t1 * 0.25)];
      const corners: [V3, number, number][] = [
        [a.clone().addScaledVector(across, -w0), 0, t0], [a.clone().addScaledVector(across, w0), 1, t0], [b.clone().addScaledVector(across, w1), 1, t1],
        [a.clone().addScaledVector(across, -w0), 0, t0], [b.clone().addScaledVector(across, w1), 1, t1], [b.clone().addScaledVector(across, -w1), 0, t1],
      ];
      for (const [corner, u, t] of corners) {
        points.push(corner.x, corner.y, corner.z);
        normals.push(normal.x, normal.y, normal.z);
        uvs.push(u, t);
      }
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    shape.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    shape.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    this.cards.set(look, [...(this.cards.get(look) ?? []), tinted(shape, tone, this.between(0.88, 1.08))]);
  }

  /** Boughs out of the top of a trunk, each parting once or twice; returns where they end. */
  boughs(top: V3, thick: number, bark: string, { forks, reach, rise, depth = 1, spread = 0.5, thick: share = 0.55 }: Boughs): V3[] {
    const tips: V3[] = [];
    const grow = (from: V3, way: V3, long: number, girth: number, left: number): void => {
      const to = from.clone().addScaledVector(way, long * this.between(0.85, 1.15));
      this.bough(from, to, girth, girth * 0.6, bark);
      if (!left) return void tips.push(to);
      const parts = this.rand() > 0.55 ? 3 : 2;
      for (let k = 0; k < parts; k++) grow(to, way.clone().add(v(this.between(-1, 1), this.between(-0.3, 0.8) * (0.4 + rise), this.between(-1, 1)).multiplyScalar(spread)).normalize(), long * 0.7, girth * 0.6, left - 1);
    };
    const first = this.rand() * 6.28;
    for (let k = 0; k < forks; k++) {
      const a = first + (k / forks) * 6.28 + this.between(-0.35, 0.35);
      grow(top, v(Math.sin(a) * (1 - rise), rise, Math.cos(a) * (1 - rise)).normalize(), reach, thick * share, depth);
    }
    return tips;
  }

  /** A conifer's skirts: rings of drooping boughs from `low` up to `high`, widest at the bottom. */
  tiers(low: number, high: number, wide: number, rings: number, tones: string[], droop: number, thin = 1): void {
    for (let ring = 0; ring < rings; ring++) {
      const t = ring / (rings - 1);
      const y = low + (high - low) * t;
      const reach = wide * Math.pow(1 - t, 0.85) + 0.3;
      const spokes = Math.max(5, Math.round((7 + 7 * (1 - t)) * thin));
      const first = this.rand() * 6.28;
      for (let k = 0; k < spokes; k++) {
        const a = first + (k / spokes) * 6.28 + this.between(-0.2, 0.2);
        const sag = droop + this.between(-0.1, 0.1);
        // A bough lying out from the trunk and sinking, and a fin standing on it.
        this.card('needle', v(0, y, 0), reach * 1.2, reach, this.pick(tones), (shape) => shape.translate(0, reach / 2, 0).rotateX(Math.PI / 2 + sag).rotateY(a));
        this.card('needle', v(0, y, 0), reach, reach * 0.7, this.pick(tones), (shape) => shape.translate(reach / 2, 0, 0).rotateZ(-sag).rotateY(a - Math.PI / 2));
      }
    }
  }

  /** Withies hanging from a place: thin ribbons that fall nearly straight, swaying out a little. */
  hang(from: V3, count: number, long: [number, number], look: Look, tones: string[], wide = 0.5): void {
    for (let k = 0; k < count; k++) {
      const start = from.clone().add(v(this.between(-0.9, 0.9), this.between(-0.2, 0.3), this.between(-0.9, 0.9)));
      const fall = Math.min(this.between(long[0], long[1]), Math.max(start.y - 0.4, 0.5));
      const sway = v(this.between(-0.25, 0.25), 0, this.between(-0.25, 0.25));
      this.ribbon(look, [start, start.clone().add(v(sway.x, -fall * 0.5, sway.z)), start.clone().add(v(sway.x * 1.6, -fall, sway.z * 1.6))], wide, this.pick(tones), false);
    }
  }

  /** The finished tree: the wood as one mesh, each sort of card as another. */
  done(): THREE.Group {
    const group = new THREE.Group();
    if (this.wood.length) group.add(new THREE.Mesh(mergeGeometries(this.wood), woodLook()));
    for (const [look, shapes] of this.cards) group.add(new THREE.Mesh(mergeGeometries(shapes), cardLook(look)));
    return group;
  }
}

/** A tree whose boughs part and end in clouds of leaves: most broad-leaved trees are this, each with its own numbers. */
function leafy(m: Maker, trunk: { tall: number; thick: number; bark: string; lean?: number; kink?: number; foot?: V3 }, boughs: Boughs, puff: Puff | null, heart = true): { top: V3; tips: V3[] } {
  const top = m.stem(trunk.tall, trunk.thick, trunk.bark, trunk.lean, trunk.kink, trunk.foot);
  const tips = m.boughs(top, trunk.thick, trunk.bark, boughs);
  if (puff) {
    for (const tip of tips) m.puff(tip, puff);
    // The middle of the crown, over the fork, so that no sky shows through it.
    if (heart) {
      m.puff(top.clone().add(v(0, boughs.reach * (0.45 + boughs.rise * 0.7), 0)), { ...puff, wide: puff.wide * 1.3, tall: puff.tall * 1.15, cards: Math.round(puff.cards * 1.8) });
      for (const tip of tips.filter((_, i) => i % 2 === 0)) m.puff(top.clone().lerp(tip, 0.6).add(v(0, puff.tall * 0.4, 0)), { ...puff, cards: Math.ceil(puff.cards * 0.6) });
    }
  }
  return { top, tips };
}

const GREENS = ['#4f7a32', '#5f8a3a', '#456e2e'];

export const TREES = {
  // Temperate lands: farm country, river meadows, towns.
  oak: { name: 'Oak', climate: 'temperate', grow: (m: Maker) => void leafy(m, { tall: 3.2, thick: 0.42, bark: '#5a4636', kink: 0.06 }, { forks: 5, reach: 2.6, rise: 0.42, spread: 0.55 }, { look: 'broad', tones: GREENS, wide: 1.7, tall: 1.2, cards: 8, size: 1.5 }) },
  birch: {
    name: 'Birch', climate: 'temperate', grow: (m: Maker) => {
      const { top, tips } = leafy(m, { tall: 4.8, thick: 0.17, bark: '#e8e5dc', lean: 0.07 }, { forks: 4, reach: 1.5, rise: 0.68, spread: 0.45 }, { look: 'broad', tones: ['#8fb04a', '#a4bf58', '#7f9f40'], wide: 1.0, tall: 1.2, cards: 6, size: 1.0 });
      // Dark scars on the white bark, and the tips of the twigs hanging.
      for (let k = 0; k < 5; k++) {
        const y = m.between(0.5, top.y - 0.6);
        const at = v((top.x * y) / top.y, y, (top.z * y) / top.y);
        m.limb(at, at.clone().add(v(0, m.between(0.08, 0.2), 0)), 0.178 * (1 - (0.42 * y) / top.y) + 0.012, 0.176 * (1 - (0.42 * y) / top.y) + 0.012, '#3a3632', 8);
      }
      for (const tip of tips) m.hang(tip, 2, [0.7, 1.5], 'broad', ['#8fb04a', '#a4bf58'], 0.55);
    },
  },
  linden: { name: 'Linden', climate: 'temperate', grow: (m: Maker) => void leafy(m, { tall: 2.9, thick: 0.2, bark: '#5c4a3a', lean: 0.03, kink: 0.03 }, { forks: 5, reach: 1.55, rise: 0.58, spread: 0.45 }, { look: 'broad', tones: ['#55863a', '#669a44', '#4a7a34'], wide: 1.2, tall: 1.15, cards: 8, size: 1.3 }) },
  willow: {
    name: 'Willow', climate: 'temperate', grow: (m: Maker) => {
      const tones = ['#8aa650', '#9cb85c', '#7a9644'];
      const { tips } = leafy(m, { tall: 2.6, thick: 0.4, bark: '#5e5240', lean: 0.12, kink: 0.12 }, { forks: 5, reach: 2.3, rise: 0.5, spread: 0.5 }, { look: 'broad', tones, wide: 1.2, tall: 0.7, cards: 5, size: 1.2 });
      for (const tip of tips) m.hang(tip, 4, [2.6, 4.6], 'broad', tones, 0.6);
    },
  },
  poplar: {
    name: 'Poplar', climate: 'temperate', grow: (m: Maker) => {
      const top = m.stem(11, 0.24, '#6a6456', 0.02, 0.015);
      for (let k = 0; k < 10; k++) m.puff(v((top.x * k) / 10, 1.7 + k * 1.05, (top.z * k) / 10), { look: 'broad', tones: ['#5c8a3c', '#6c9a46', '#4e7c36'], wide: 1.35 - Math.abs(k - 4) * 0.12, tall: 0.95, cards: 13, size: 1.45 });
    },
  },
  apple: {
    name: 'Apple in blossom', climate: 'temperate', grow: (m: Maker) => {
      const { tips } = leafy(m, { tall: 1.5, thick: 0.19, bark: '#5a4638', lean: 0.08, kink: 0.12 }, { forks: 4, reach: 1.35, rise: 0.45, spread: 0.55 }, { look: 'broad', tones: ['#5d8a3e', '#6b9846'], wide: 0.95, tall: 0.75, cards: 6, size: 1.0 });
      for (const tip of tips) m.puff(tip, { look: 'dots', tones: ['#fff0f6', '#ffd0e0', '#ffffff'], wide: 1.05, tall: 0.85, cards: 8, size: 1.15 });
    },
  },
  maple: { name: 'Maple in autumn', climate: 'temperate', grow: (m: Maker) => void leafy(m, { tall: 3, thick: 0.3, bark: '#4e4038' }, { forks: 5, reach: 2.2, rise: 0.5, spread: 0.5 }, { look: 'broad', tones: ['#c8552a', '#d97a2c', '#b03a24', '#e0a03a'], wide: 1.5, tall: 1.1, cards: 8, size: 1.4 }) },
  // Cold lands: the north, the high passes.
  spruce: {
    name: 'Spruce', climate: 'cold', grow: (m: Maker) => {
      m.stem(10, 0.26, '#4a3c30', 0.015, 0.01);
      m.tiers(1.3, 10.2, 2.4, 9, ['#2f5a3c', '#27503a', '#356442'], 0.35);
    },
  },
  pine: {
    name: 'Pine', climate: 'cold', grow: (m: Maker) => {
      const puff: Puff = { look: 'needle', tones: ['#3e6a44', '#4a7650', '#34603e'], wide: 1.5, tall: 0.75, cards: 9, size: 1.5 };
      const { top } = leafy(m, { tall: 8.6, thick: 0.28, bark: '#a0623c', lean: 0.06, kink: 0.04 }, { forks: 5, reach: 1.8, rise: 0.36, spread: 0.45 }, puff);
      // A bough or two lower down, as pines keep them.
      for (const y of [0.62, 0.78]) for (const tip of m.boughs(v(top.x * y, top.y * y, top.z * y), 0.16, '#a0623c', { forks: 1, reach: 1.7, rise: 0.2, depth: 0 })) m.puff(tip, puff);
    },
  },
  larch: {
    name: 'Larch in autumn', climate: 'cold', grow: (m: Maker) => {
      m.stem(9, 0.21, '#5a4638', 0.02, 0.012);
      m.tiers(1.6, 9.2, 2.0, 8, ['#d9a83a', '#c9962e', '#e0b84a'], 0.5, 0.75);
    },
  },
  fir: {
    name: 'Fir under snow', climate: 'cold', grow: (m: Maker) => {
      m.stem(8, 0.25, '#463a30', 0.015, 0.01);
      m.tiers(1.1, 8.1, 2.3, 8, ['#2c5240', '#24483a'], 0.48);
      // The snow lies on top of every skirt.
      m.tiers(1.28, 8.3, 2.0, 8, ['#f4f8fb', '#e6eef4'], 0.48, 0.6);
    },
  },
  // Dry lands: warm coasts, stony hills.
  cypress: {
    name: 'Cypress', climate: 'dry', grow: (m: Maker) => {
      const top = m.stem(9, 0.17, '#5a4a3c', 0.01, 0.008);
      for (let k = 0; k < 11; k++) m.puff(v((top.x * k) / 11, 0.9 + k * 0.82, (top.z * k) / 11), { look: 'needle', tones: ['#2f5236', '#28483a', '#365a3c'], wide: 0.8 - Math.abs(k - 4) * 0.06, tall: 0.8, cards: 11, size: 1.15 });
    },
  },
  olive: { name: 'Olive', climate: 'dry', grow: (m: Maker) => void leafy(m, { tall: 1.7, thick: 0.36, bark: '#6e675c', lean: 0.13, kink: 0.2 }, { forks: 4, reach: 1.5, rise: 0.5, spread: 0.6 }, { look: 'broad', tones: ['#8a9a78', '#9aa888', '#7a8a6a'], wide: 1.1, tall: 0.8, cards: 7, size: 0.95 }) },
  stonepine: { name: 'Umbrella pine', climate: 'dry', grow: (m: Maker) => void leafy(m, { tall: 7, thick: 0.27, bark: '#8a5a3c', lean: 0.06, kink: 0.03 }, { forks: 6, reach: 2.5, rise: 0.22, spread: 0.38 }, { look: 'needle', tones: ['#3f6e40', '#4a7a4a', '#36623a'], wide: 1.6, tall: 0.45, cards: 7, size: 1.35 }) },
  // Hot lands: the southern coasts, the grasslands, the jungle.
  palm: {
    name: 'Coconut palm', climate: 'hot', grow: (m: Maker) => {
      // The trunk leans out and bends back up, ringed where old fronds sat.
      const [turn, lean] = [m.rand() * 6.28, m.between(1.2, 2.2)];
      let at = v(0, 0, 0);
      for (let k = 1; k <= 7; k++) {
        const t = k / 7;
        const next = v(Math.sin(turn) * lean * Math.sin(t * 1.4), 8 * t, Math.cos(turn) * lean * Math.sin(t * 1.4));
        m.limb(at, next, k === 1 ? 0.32 : 0.21 - t * 0.05, 0.2 - t * 0.05, k % 2 ? '#8a7a62' : '#7c6c56', 8);
        at = next;
      }
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * 6.28 + m.between(-0.25, 0.25);
        const [long, lift] = [m.between(2.9, 3.7), m.between(0.1, 0.5)];
        const out = v(Math.sin(a), 0, Math.cos(a));
        const reach = (far: number, up: number): V3 => at.clone().addScaledVector(out, long * far).add(v(0, long * up, 0));
        const tone = m.pick(['#4f8a3a', '#5f9a44', '#3f7a34']);
        m.ribbon('frond', [at, reach(0.35, 0.16 + lift * 0.3), reach(0.72, 0.05 + lift * 0.2), reach(1, -0.38 + lift * 0.2)], long * 0.34, tone);
        m.ribbon('frond', [at, reach(0.35, 0.16 + lift * 0.3), reach(0.72, 0.05 + lift * 0.2), reach(1, -0.38 + lift * 0.2)], long * 0.2, tone, false);
      }
      for (let k = 0; k < 3; k++) m.limb(at.clone().add(v(Math.sin(k * 2.1) * 0.22, -0.3, Math.cos(k * 2.1) * 0.22)), at.clone().add(v(Math.sin(k * 2.1) * 0.22, -0.02, Math.cos(k * 2.1) * 0.22)), 0.15, 0.13, '#5a4630', 6);
    },
  },
  kapok: {
    name: 'Jungle giant', climate: 'hot', grow: (m: Maker) => {
      const bark = '#6a5a4a';
      const { tips } = leafy(m, { tall: 9, thick: 0.72, bark, kink: 0.02 }, { forks: 6, reach: 4, rise: 0.3, spread: 0.45 }, { look: 'broad', tones: ['#2f6a3a', '#3a7a40', '#28603a'], wide: 2.6, tall: 1.3, cards: 9, size: 2.2 });
      // Roots like the fins of a tower, and lianas down from the crown.
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * 6.28 + m.between(-0.3, 0.3);
        m.limb(v(Math.sin(a) * m.between(2, 2.8), -0.2, Math.cos(a) * m.between(2, 2.8)), v(Math.sin(a) * 0.3, m.between(2.2, 3), Math.cos(a) * 0.3), 0.34, 0.2, bark, 5);
      }
      for (const tip of tips.filter((_, i) => i % 2 === 0)) m.hang(tip, 1, [3, 6.5], 'broad', ['#4a7a3a', '#3a6a34'], 0.28);
    },
  },
  acacia: { name: 'Thorn acacia', climate: 'hot', grow: (m: Maker) => void leafy(m, { tall: 3.4, thick: 0.27, bark: '#6a5a44', lean: 0.1, kink: 0.1 }, { forks: 5, reach: 3, rise: 0.27, spread: 0.34 }, { look: 'broad', tones: ['#7a8a3e', '#8a9a48', '#6a7a36'], wide: 1.9, tall: 0.35, cards: 7, size: 1.3 }, false) },
  baobab: {
    name: 'Bottle tree', climate: 'hot', grow: (m: Maker) => {
      const bark = '#9a8270';
      // A trunk like a great jar: broad feet, a belly, and shoulders it draws in to at the top. Out of the shoulders
      // come short thick boughs that part into twigs at once, like roots held up into the air.
      m.jar(6, [[0, 1.95], [0.16, 1.7], [0.42, 1.8], [0.74, 1.36], [0.9, 0.9], [1, 0.3]], bark);
      const tips = m.boughs(v(0, 5.45, 0), 1.0, bark, { forks: 7, reach: 1.45, rise: 0.5, depth: 2, spread: 0.75, thick: 0.3 });
      for (const tip of tips.filter((_, i) => i % 2 === 0)) m.puff(tip, { look: 'broad', tones: ['#7f9a44', '#8faa4e', '#6f8a3c'], wide: 0.85, tall: 0.5, cards: 5, size: 0.95 });
    },
  },
  // Wet lands: tidal shores, bogs, and where the Dimming has been.
  mangrove: {
    name: 'Mangrove', climate: 'wet', grow: (m: Maker) => {
      const bark = '#7a6a58';
      // It stands on stilts: roots that leave the trunk at many heights, arch out and come down into the mud, none
      // as far as its neighbour. The trunk itself begins well clear of the ground.
      const foot = v(0, 0.9, 0);
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * 6.28 + m.between(-0.25, 0.25);
        const [far, from] = [m.between(1.2, 2.7), m.between(1.0, 2.3)];
        const out = (share: number, y: number): V3 => v(Math.sin(a) * far * share, y, Math.cos(a) * far * share);
        const [start, shoulder, knee, end] = [out(0.04, from), out(0.42, from + m.between(0, 0.25)), out(0.84, from * 0.55), out(1, -0.25)];
        m.limb(start, shoulder, 0.12, 0.1, bark, 6);
        m.limb(shoulder, knee, 0.1, 0.08, bark, 6);
        m.limb(knee, end, 0.08, 0.055, bark, 6);
      }
      const { tips } = leafy(m, { tall: 2.5, thick: 0.27, bark, kink: 0.06, lean: 0.06, foot }, { forks: 6, reach: 2.0, rise: 0.3, spread: 0.5 }, { look: 'broad', tones: ['#4a8a4c', '#5a9a54', '#3f7c46'], wide: 1.5, tall: 0.75, cards: 8, size: 1.25 });
      // Thin roots let down from the boughs, on their way to the water.
      for (const tip of tips.filter((_, i) => i % 4 === 0)) {
        const from = foot.clone().add(v(0, 2.5, 0)).lerp(tip, 0.7);
        m.limb(from, v(from.x + m.between(-0.2, 0.2), -0.2, from.z + m.between(-0.2, 0.2)), 0.04, 0.03, bark, 5);
      }
    },
  },
  snag: {
    name: 'Dead tree', climate: 'wet', grow: (m: Maker) => {
      const { tips } = leafy(m, { tall: 4, thick: 0.32, bark: '#6a665e', lean: 0.1, kink: 0.14 }, { forks: 4, reach: 2, rise: 0.55, depth: 2, spread: 0.7 }, null);
      // Nothing on it but grey moss, here and there.
      for (const tip of tips.filter((_, i) => i % 3 === 0)) m.hang(tip, 1, [0.8, 1.8], 'broad', ['#7a8a6a', '#6a7a60'], 0.35);
    },
  },
} satisfies Record<string, { name: string; climate: Climate; grow: (m: Maker) => void }>;

export type TreeKind = keyof typeof TREES;
export const TREE_KINDS = Object.keys(TREES) as TreeKind[];

/** One tree of a kind, standing at nought. The same kind and seed give the same tree. */
export function tree(kind: TreeKind, seed = 1): THREE.Group {
  const maker = new Maker(seed);
  TREES[kind].grow(maker);
  return maker.done();
}
