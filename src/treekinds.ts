import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { leafTexture } from './trees.ts';

/**
 * Twenty kinds of tree for the world's climates (Antonia, 2026-12-29: "can u create 20 different trees for
 * different climates?"), four of the elves' own, violet and with a light in them ("now add 4 more with elvish
 * magical purpleish look"), four more under snow and five dead ones for the lands of the undead, built the way the game's own trees are: a trunk and boughs of plain tapered wood, and a
 * crown of many small cards of leaves, needles or fronds, turned every way. Each tree is made from its kind and a
 * seed, so no two of a kind are alike, and comes as one mesh of wood and one mesh for each sort of card, with its
 * colours in the corners, so that a whole wood of them is a handful of draw calls.
 *
 *   tree('linden', 3)        one tree, standing at nought, as tall as its kind says
 *   TREES.oak.climate        where it grows
 *
 * `_automatic_testing/trees.html` shows them all side by side.
 */

export type Climate = 'temperate' | 'cold' | 'snow' | 'dry' | 'hot' | 'wet' | 'elven' | 'dead';
/**
 * What a crown's cards show: broad leaves, sprays of needles, one long frond, or blossom. `shine` and `sparks` are
 * leaves and blossom that keep a light of their own, for the trees of the elves' lands: no shadow falls on them.
 */
type Look = 'broad' | 'needle' | 'frond' | 'dots' | 'shine' | 'sparks';
type V3 = THREE.Vector3;
const v = (x: number, y: number, z: number): V3 => new THREE.Vector3(x, y, z);
const UP = v(0, 1, 0);

const pictures: Partial<Record<Look, THREE.Texture>> = {};
/** The picture on a card, white to grey on nothing, so each card can be tinted. */
function pictureOf(look: Look): THREE.Texture {
  if (look === 'shine') return pictureOf('broad');
  if (look === 'sparks') return pictureOf('dots');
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
  const lit = look === 'shine' || look === 'sparks';
  if (!material) cardLooks.set(look, (material = lit
    ? new THREE.MeshBasicMaterial({ map: pictureOf(look), alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true, toneMapped: false })
    : new THREE.MeshStandardMaterial({ map: pictureOf(look), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1, vertexColors: true })));
  return material;
};
let glow: THREE.Material | null = null;
/** What shines by itself on a tree: a lantern fruit, a crystal among the roots. */
const glowLook = (): THREE.Material => (glow ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));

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
  readonly lights: THREE.BufferGeometry[] = [];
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

  /** Snow drifted round the foot of a tree: a low dome on the ground, a little out of round. */
  mound(wide: number, tone = '#eef3f7'): void {
    const shape: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 1);
    shape.scale(wide, wide * 0.2, wide * this.between(0.8, 1.1));
    shape.translate(this.between(-0.2, 0.2), 0, this.between(-0.2, 0.2));
    this.wood.push(tinted(shape.index ? shape.toNonIndexed() : shape, tone, 1));
  }

  /** The bare whorls of a dead conifer on a straight trunk: at each height a few boughs stand out and sag, shorter towards the top, some broken off short. */
  stubs(low: number, high: number, reach: number, rings: number, bark: string): void {
    for (let ring = 0; ring < rings; ring++) {
      const t = ring / (rings - 1);
      const from = v(0, low + (high - low) * t, 0);
      const count = 3 + Math.floor(this.rand() * 3);
      const first = this.rand() * 6.28;
      for (let k = 0; k < count; k++) {
        const a = first + (k / count) * 6.28 + this.between(-0.3, 0.3);
        const long = (reach * (1 - t * 0.8) + 0.3) * (this.rand() > 0.3 ? 1 : 0.35);
        const end = v(Math.sin(a) * long, from.y - long * this.between(0.1, 0.45), Math.cos(a) * long);
        this.bough(from, end, 0.07, 0.025, bark, 0.12);
        const knot = from.clone().lerp(end, 0.6);
        if (long > 1 && this.rand() > 0.5) this.limb(knot, knot.clone().add(v(this.between(-0.5, 0.5), -this.between(0.2, 0.6), this.between(-0.5, 0.5))), 0.03, 0.015, bark);
      }
    }
  }

  /** Something small that shines: a round fruit of light, or with `tall` above one a crystal standing up out of the ground. */
  gem(at: V3, size: number, tone: string, tall = 1): void {
    const shape: THREE.BufferGeometry = tall > 1 ? new THREE.OctahedronGeometry(size, 0) : new THREE.IcosahedronGeometry(size, 0);
    shape.scale(1, tall, 1);
    if (tall > 1) shape.rotateZ(this.between(-0.35, 0.35));
    shape.translate(at.x, at.y + (tall > 1 ? size * tall * 0.5 : 0), at.z);
    // No brighter than its colour: the game's glow adds its own halo, and anything brighter burns out to white.
    this.lights.push(tinted(shape.index ? shape.toNonIndexed() : shape, tone, 1));
  }

  /** The finished tree: the wood as one mesh, each sort of card as another. */
  done(): THREE.Group {
    const group = new THREE.Group();
    if (this.wood.length) group.add(new THREE.Mesh(mergeGeometries(this.wood), woodLook()));
    for (const [look, shapes] of this.cards) group.add(new THREE.Mesh(mergeGeometries(shapes), cardLook(look)));
    if (this.lights.length) group.add(new THREE.Mesh(mergeGeometries(this.lights), glowLook()));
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
/** Snow lying on a bough or on a clump of needles: a flat cloud of white cards. */
const snowOn = (wide: number, cards: number, size: number): Puff => ({ look: 'broad', tones: ['#f4f8fb', '#e4edf4', '#ffffff'], wide, tall: 0.22, cards, size });
/** The dark scars on a birch's white bark. */
function scars(m: Maker, top: V3): void {
  for (let k = 0; k < 5; k++) {
    const y = m.between(0.5, top.y - 0.6);
    const at = v((top.x * y) / top.y, y, (top.z * y) / top.y);
    const thick = 0.178 * (1 - (0.42 * y) / top.y) + 0.012;
    m.limb(at, at.clone().add(v(0, m.between(0.08, 0.2), 0)), thick, thick, '#3a3632', 8);
  }
}

export const TREES = {
  // Temperate lands: farm country, river meadows, towns.
  oak: { name: 'Oak', climate: 'temperate', grow: (m: Maker) => void leafy(m, { tall: 3.2, thick: 0.42, bark: '#5a4636', kink: 0.06 }, { forks: 5, reach: 2.6, rise: 0.42, spread: 0.55 }, { look: 'broad', tones: GREENS, wide: 1.7, tall: 1.2, cards: 8, size: 1.5 }) },
  birch: {
    name: 'Birch', climate: 'temperate', grow: (m: Maker) => {
      const { top, tips } = leafy(m, { tall: 4.8, thick: 0.17, bark: '#e8e5dc', lean: 0.07 }, { forks: 4, reach: 1.5, rise: 0.68, spread: 0.45 }, { look: 'broad', tones: ['#8fb04a', '#a4bf58', '#7f9f40'], wide: 1.0, tall: 1.2, cards: 6, size: 1.0 });
      // Dark scars on the white bark, and the tips of the twigs hanging.
      scars(m, top);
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
    name: 'Fir under snow', climate: 'snow', grow: (m: Maker) => {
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
  // The elves' lands: twilight woods in violet, where leaf and blossom keep a little light of their own. Each tree
  // is of one violet, its tones close together, and little of it shines: with rose and amber in the crowns and many
  // shining leaves they were "too contrasty" in the game (Antonia, 2026-12-29).
  duskwillow: {
    name: 'Dusk willow', climate: 'elven', grow: (m: Maker) => {
      const { tips } = leafy(m, { tall: 2.8, thick: 0.36, bark: '#cfc8dc', lean: 0.1, kink: 0.1 }, { forks: 5, reach: 2.3, rise: 0.5, spread: 0.5 }, { look: 'broad', tones: ['#a078e0', '#b088ea', '#9068d0'], wide: 1.2, tall: 0.7, cards: 5, size: 1.2 });
      for (const tip of tips) {
        m.hang(tip, 3, [2.6, 4.6], 'broad', ['#b894ec', '#a884e4', '#c4a0f0'], 0.6);
        // One withy in each fall keeps a little light of its own.
        m.hang(tip, 1, [2.2, 4.2], 'shine', ['#8e7cbc', '#8070ac'], 0.4);
      }
    },
  },
  lanterntree: {
    name: 'Lantern tree', climate: 'elven', grow: (m: Maker) => {
      const bark = '#5a4a78';
      const { tips } = leafy(m, { tall: 4.6, thick: 0.2, bark, lean: 0.06, kink: 0.05 }, { forks: 5, reach: 1.9, rise: 0.55, spread: 0.5 }, { look: 'broad', tones: ['#7650b8', '#8460c6', '#6a48aa'], wide: 1.15, tall: 0.8, cards: 6, size: 1.2 });
      // A fruit of light under every bough, on a thread: teal and amber, as the lamps of the glade burn.
      tips.forEach((tip, i) => {
        const at = tip.clone().add(v(m.between(-0.3, 0.3), -m.between(0.8, 1.6), m.between(-0.3, 0.3)));
        m.limb(tip, at, 0.012, 0.012, bark, 4);
        m.gem(at, 0.12, i % 3 ? '#ffd27a' : '#8ff5e4');
      });
    },
  },
  moonbloom: {
    name: 'Moonbloom', climate: 'elven', grow: (m: Maker) => {
      const { tips } = leafy(m, { tall: 1.7, thick: 0.22, bark: '#3a3050', lean: 0.1, kink: 0.12 }, { forks: 5, reach: 1.6, rise: 0.42, spread: 0.55 }, { look: 'broad', tones: ['#5470b4', '#6080c8', '#4a66a4'], wide: 1.05, tall: 0.75, cards: 6, size: 1.05 });
      for (const tip of tips) {
        m.puff(tip, { look: 'dots', tones: ['#e8b4f4', '#d8a0ec', '#f0d8f8'], wide: 1.1, tall: 0.85, cards: 6, size: 1.2 });
        m.puff(tip, { look: 'sparks', tones: ['#a894c4', '#9c88b8'], wide: 1.0, tall: 0.8, cards: 1, size: 1.0 });
      }
    },
  },
  violetelder: {
    name: 'Violet elder', climate: 'elven', grow: (m: Maker) => {
      const bark = '#6a5078';
      // An old giant on a ribbed foot with roots like wings, its crown wide and deep, all of one violet.
      m.jar(6.2, [[0, 1.9], [0.12, 1.25], [0.5, 0.98], [0.85, 0.84], [1, 0.62]], bark, 14, 10);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * 6.28 + m.between(-0.3, 0.3);
        m.limb(v(Math.sin(a) * m.between(2.3, 3.1), -0.2, Math.cos(a) * m.between(2.3, 3.1)), v(Math.sin(a) * 0.5, m.between(1.8, 2.6), Math.cos(a) * 0.5), 0.36, 0.22, bark, 5);
      }
      const top = v(0, 5.9, 0);
      const puff: Puff = { look: 'broad', tones: ['#8a48b0', '#9a56c0', '#7e40a4'], wide: 2.8, tall: 1.4, cards: 11, size: 2.3 };
      const tips = m.boughs(top, 1.1, bark, { forks: 7, reach: 4.2, rise: 0.34, spread: 0.5, thick: 0.4 });
      for (const tip of tips) m.puff(tip, puff);
      for (const tip of tips.filter((_, i) => i % 2 === 0)) m.puff(top.clone().lerp(tip, 0.55).add(v(0, 0.8, 0)), { ...puff, cards: 7 });
      m.puff(top.clone().add(v(0, 2.8, 0)), { ...puff, wide: 3.6, tall: 1.6, cards: 20 });
      // Motes of light drift under the crown, and crystals have grown among the roots.
      m.puff(top.clone().add(v(0, 0.4, 0)), { look: 'sparks', tones: ['#7ca8a4', '#9088b4'], wide: 4.6, tall: 2.4, cards: 6, size: 0.9 });
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * 6.28 + m.between(-0.4, 0.4);
        m.gem(v(Math.sin(a) * m.between(1.9, 2.5), m.between(0.05, 0.2), Math.cos(a) * m.between(1.9, 2.5)), m.between(0.16, 0.26), k % 2 ? '#d090ff' : '#8ff5e4', 2.4);
      }
    },
  },
  // Snow lands: the far north and the passes above the tree line (Antonia, 2026-12-29: "we need more snow trees too").
  snowspruce: {
    name: 'Spruce under snow', climate: 'snow', grow: (m: Maker) => {
      m.stem(11, 0.26, '#463a30', 0.012, 0.008);
      m.tiers(1.5, 11.2, 2.0, 10, ['#2a4e3c', '#234636'], 0.62);
      m.tiers(1.72, 11.45, 1.8, 10, ['#f4f8fb', '#e6eef4', '#ffffff'], 0.62, 0.7);
      m.mound(2.2);
    },
  },
  snowpine: {
    name: 'Pine under snow', climate: 'snow', grow: (m: Maker) => {
      const { tips } = leafy(m, { tall: 8.2, thick: 0.28, bark: '#8a5a40', lean: 0.06, kink: 0.04 }, { forks: 5, reach: 1.8, rise: 0.34, spread: 0.45 }, { look: 'needle', tones: ['#34583e', '#3e6646', '#2c5038'], wide: 1.5, tall: 0.7, cards: 8, size: 1.5 });
      // The snow sits on top of every clump of needles, clear of them.
      for (const tip of tips) m.puff(tip.clone().add(v(0, 0.95, 0)), snowOn(1.5, 8, 1.5));
      m.mound(1.8);
    },
  },
  winterbirch: {
    name: 'Birch in hoarfrost', climate: 'snow', grow: (m: Maker) => {
      const { top, tips } = leafy(m, { tall: 4.8, thick: 0.17, bark: '#e8e5dc', lean: 0.07 }, { forks: 4, reach: 1.6, rise: 0.68, depth: 2, spread: 0.5 }, null);
      scars(m, top);
      // Bare, and every twig furred white with frost.
      for (const tip of tips) m.puff(tip, { look: 'dots', tones: ['#ffffff', '#e8f2fa', '#d8e8f6'], wide: 0.7, tall: 0.5, cards: 3, size: 0.95 });
      m.mound(1.5);
    },
  },
  frostoak: {
    name: 'Oak in winter', climate: 'snow', grow: (m: Maker) => {
      const { tips } = leafy(m, { tall: 3.2, thick: 0.42, bark: '#4a3c34', kink: 0.06 }, { forks: 5, reach: 2.6, rise: 0.42, depth: 2, spread: 0.6 }, null);
      // Snow lies along its boughs, and a few brown leaves have not let go.
      tips.forEach((tip, i) => {
        m.puff(tip.clone().add(v(0, 0.15, 0)), snowOn(0.8, 3, 1.0));
        if (i % 4 === 0) m.puff(tip, { look: 'broad', tones: ['#8a5a30', '#9a6a38'], wide: 0.6, tall: 0.4, cards: 2, size: 0.8 });
      });
      m.mound(2.6);
    },
  },
  // Dead lands: where the undead keep their country, and nothing has leafed in living memory ("some dead trees for
  // the undead areas").
  gallows: {
    name: 'Hanging tree', climate: 'dead', grow: (m: Maker) => {
      const bark = '#3e3a3c';
      const top = m.stem(4.2, 0.36, bark, 0.14, 0.14);
      // One long bough reaches out level, and old ropes still hang from it.
      const a = m.rand() * 6.28;
      const end = top.clone().add(v(Math.sin(a) * 3.6, 0.4, Math.cos(a) * 3.6));
      m.bough(top, end, 0.2, 0.07, bark, 0.06);
      for (const share of [0.55, 0.85]) {
        const from = top.clone().lerp(end, share);
        m.limb(from, from.clone().add(v(0, -m.between(1.1, 1.9), 0)), 0.018, 0.018, '#7a6a4a', 4);
      }
      // What is left of its other boughs, with rags of something on them.
      for (const tip of m.boughs(top, 0.34, bark, { forks: 3, reach: 1.5, rise: 0.6, depth: 1, spread: 0.7 })) if (m.rand() > 0.4) m.hang(tip, 1, [0.5, 1.2], 'broad', ['#5a5046', '#4a423a'], 0.3);
    },
  },
  ashpine: {
    name: 'Ashen pine', climate: 'dead', grow: (m: Maker) => {
      const bark = '#4a4648';
      m.stem(9, 0.25, bark, 0, 0);
      m.stubs(1.4, 8.7, 2.0, 8, bark);
      // A few grey rags of needles near the top are all it has kept.
      m.tiers(4.6, 8.4, 1.1, 4, ['#5a5c58', '#4a4e4a'], 0.75, 0.3);
    },
  },
  bonewood: { name: 'Bonewood', climate: 'dead', grow: (m: Maker) => void leafy(m, { tall: 3, thick: 0.3, bark: '#d8d2c4', lean: 0.08, kink: 0.1 }, { forks: 5, reach: 2.3, rise: 0.72, depth: 2, spread: 0.42 }, null) },
  blightwood: {
    name: 'Blighted tree', climate: 'dead', grow: (m: Maker) => {
      const { top, tips } = leafy(m, { tall: 3.6, thick: 0.4, bark: '#2a2428', lean: 0.12, kink: 0.16 }, { forks: 4, reach: 2.2, rise: 0.5, depth: 2, spread: 0.7 }, null);
      // Sores on the trunk that glow, a sick light drifting where the leaves were, and black strands hanging.
      for (let k = 0; k < 6; k++) {
        const [y, a] = [m.between(0.5, 3.2), m.rand() * 6.28];
        m.gem(v((top.x * y) / top.y + Math.sin(a) * 0.3, y, (top.z * y) / top.y + Math.cos(a) * 0.3), m.between(0.07, 0.13), '#b6ff8a');
      }
      m.puff(top.clone().add(v(0, 1.6, 0)), { look: 'sparks', tones: ['#b6ff8a', '#8ad860', '#e0ffd0'], wide: 2.6, tall: 1.4, cards: 6, size: 0.9 });
      for (const tip of tips.filter((_, i) => i % 3 === 0)) m.hang(tip, 1, [0.8, 2], 'broad', ['#2c2a30', '#3a3440'], 0.3);
    },
  },
  hollow: {
    name: 'Hollow stump', climate: 'dead', grow: (m: Maker) => {
      const bark = '#3c3632';
      // A great trunk broken off above a man's height: splinters stand round the rim, roots crawl out from the foot,
      // and a cold light sits in the hollow.
      m.jar(2.4, [[0, 1.15], [0.2, 0.8], [0.75, 0.7], [1, 0.76]], bark, 12, 6);
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * 6.28 + m.between(-0.2, 0.2);
        const from = v(Math.sin(a) * 0.7, 2.3, Math.cos(a) * 0.7);
        m.limb(from, from.clone().add(v(Math.sin(a) * 0.1, m.between(0.3, 1.5), Math.cos(a) * 0.1)), 0.13, 0.02, bark, 5);
      }
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * 6.28 + m.between(-0.5, 0.5);
        m.limb(v(Math.sin(a) * 0.8, 0.5, Math.cos(a) * 0.8), v(Math.sin(a) * m.between(1.8, 2.6), -0.2, Math.cos(a) * m.between(1.8, 2.6)), 0.2, 0.06, bark, 5);
      }
      m.gem(v(0, 1.3, 0), 0.3, '#9a7cff');
      m.puff(v(0, 3, 0), { look: 'sparks', tones: ['#b6a0ff', '#e0d8ff'], wide: 0.7, tall: 0.6, cards: 3, size: 0.7 });
    },
  },
} satisfies Record<string, { name: string; climate: Climate; grow: (m: Maker) => void }>;

export type TreeKind = keyof typeof TREES;
export const TREE_KINDS = Object.keys(TREES) as TreeKind[];

/**
 * What grows in the woods of the lands that are built (Antonia, 2026-12-29: "place the trees everywhere. snow and
 * undead belong to areas not yet built"): the elves' twilight woods, the humans' farm country and town, the warm
 * shore of the pirates' island. Only slender kinds: a walker passes through a small tree, and through a trunk as
 * thick as a tower that would look wrong. A kind named more than once grows more often.
 */
export const GROVES = {
  elven: ['lanterntree', 'moonbloom', 'duskwillow', 'lanterntree', 'moonbloom', 'birch', 'lanterntree'],
  farmland: ['oak', 'linden', 'birch', 'maple', 'apple', 'poplar', 'linden', 'oak', 'pine'],
  shore: ['acacia', 'acacia', 'mangrove'],
  jungle: ['kapok', 'palm', 'kapok', 'mangrove', 'palm', 'acacia', 'kapok'],
  // The land under the Dimming: what still lives of the old jungle, between trees that died standing.
  gloom: ['kapok', 'snag', 'ashpine', 'kapok', 'bonewood', 'mangrove', 'snag', 'ashpine', 'pine', 'hollow', 'blightwood'],
  // The high valleys under snow: firs and spruces carrying it, a birch in hoarfrost, a bare oak.
  snow: ['snowspruce', 'fir', 'fir', 'snowspruce', 'winterbirch', 'fir', 'frostoak'],
} satisfies Record<string, TreeKind[]>;

/** How many trees of each kind are grown: every spot shows one of them. */
const VARIANTS = 3;
/** A small tree's height the lands count in: at this size a kind stands as tall as it is by nature. */
const NATURAL = 7;

/**
 * A wood: a tree at each spot, of kinds that take turns, each drawn as it grew from one of a few seeds. All trees
 * of one kind and seed are one mesh a material, so a land's whole wood is a few dozen draw calls. `size` is a spot's
 * height as the lands give it for small trees; a spot of no size is left empty (a tree that made room for something).
 */
export function grove(spots: { x: number; y: number; z: number; turn: number; size: number }[], kinds: TreeKind[]): THREE.Group {
  const group = new THREE.Group();
  const lots = new Map<string, typeof spots>();
  spots.forEach((spot, i) => {
    if (!(spot.size > 0)) return;
    // By chance, not by turns: a list as long as the stride of a count would give every spot the same kind.
    const chance = Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1;
    const key = `${kinds[Math.floor(chance * kinds.length) % kinds.length]}:${(i * 13 + 5) % VARIANTS}`;
    lots.set(key, [...(lots.get(key) ?? []), spot]);
  });
  const at = new THREE.Object3D();
  for (const [key, those] of lots) {
    const [kind, seed] = key.split(':');
    for (const part of tree(kind as TreeKind, Number(seed) + 1).children) {
      if (!(part instanceof THREE.Mesh)) continue;
      const mesh = new THREE.InstancedMesh(part.geometry, part.material, those.length);
      those.forEach((spot, i) => {
        at.position.set(spot.x, spot.y, spot.z);
        at.rotation.set(0, spot.turn, 0);
        // No tree grows much past its kind's own size, however tall the spot says.
        at.scale.setScalar(Math.min(spot.size / NATURAL, 1.2));
        at.updateMatrix();
        mesh.setMatrixAt(i, at.matrix);
      });
      group.add(mesh);
    }
  }
  return group;
}

/** One tree of a kind, standing at nought. The same kind and seed give the same tree. */
export function tree(kind: TreeKind, seed = 1): THREE.Group {
  const maker = new Maker(seed);
  TREES[kind].grow(maker);
  return maker.done();
}
