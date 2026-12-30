import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fabric } from './fabric.ts';
import { PLATE_SHINE } from './body.ts';
import { EAR, TOP, skullAt } from './hair.ts';

/**
 * Worn things that are shapes of their own and not paint on the body: a cloak, a lantern in the off hand, a ring,
 * a circlet or a helm, a sling. Each is built once for a figure, when it first wears one. Belts, gloves, leggings,
 * boots and the charm are painted (`bodyMap` in body.ts).
 */

/**
 * The helms that cover the whole head (Antonia, 2026-12-29: "there should also be helmets that cover the whole
 * head"): `great` is the flat-topped pot with an eye slit and a cross of brass, `visored` the rounded helm with a
 * comb and a visor, `barbute` the helm whose face is one T-shaped opening edged in brass, with the wearer's eyes
 * shining out of the dark in it. Under any of them the figure puts its hair, ears and beard away.
 */
export type FullHelm = 'great' | 'visored' | 'barbute';

/** What a figure wears beyond its painted clothes: a colour for each piece that is there. */
export interface Trappings {
  /** A hooded cloak of this colour. */
  mantle?: string;
  /** A ring of this metal on the hand that holds no weapon. */
  band?: string;
  /** A circlet round the brow in this colour, or a helm of it: the open cap, or one that covers the whole head. */
  circlet?: string;
  helm?: boolean | FullHelm;
  /** A lit lantern hanging from the hand that holds no weapon: `true` glows green-white as the elves' lamps do, a colour glows in that colour. */
  lantern?: boolean | string;
  /**
   * A waylight at the belt: the small lantern of whoever has woken a Great Lantern, lit from its flame. The number
   * is how many they have woken, and it burns brighter for each.
   */
  waylight?: number;
  /** A staff of a make of its own: the colour of its wood and of the light in its stone. */
  staff?: [wood: string, stone: string];
  /** Plate armour is worn: a plate of this metal on each shoulder. */
  pauldrons?: string;
  /** The head piece is a hat of this kind, in the circlet's colour. */
  hat?: Hat;
  /** A patch over one eye, on its strap. */
  patch?: boolean;
}

/** The hats there are: the pirates' three-cornered one, and a cloth tied round the head. */
export type Hat = 'tricorn' | 'bandana';

const COLS = 9, ROWS = 12;
/** How long the cloak hangs from the shoulders, and how far behind the spine its top lies, in metres. */
const CLOAK_LONG = 1.14, CLOAK_BACK = 0.118;

/**
 * A cloak: a hood thrown back on the shoulders and the cloth itself down to the calves. (The cord that holds it
 * round the neck is painted on the skin.) Everything is given in the chest's own space; `group` is hung on the chest.
 *
 * The cloth is one sheet whose rows are laid anew every frame (`hang`): it hangs by its own weight however the
 * chest leans, swings out behind a runner and lifts in a fall.
 */
export function cloak(colour: string): { group: T.Group; hang(lean: number, swing: number, time: number, flutter: number, drop: number): void } {
  const group = new T.Group();
  const cloth = fabric(new T.Color(colour), true);

  // Where each point of the sheet lies at rest, measured from the middle of its top edge.
  const rest = new Float32Array(COLS * ROWS * 3), uv: number[] = [], index: number[] = [];
  for (let row = 0; row < ROWS; row++) {
    const v = row / (ROWS - 1);
    // Narrow where it is gathered at the shoulders, wide at the hem, and standing further off the body the lower it hangs.
    const wide = 0.15 + 0.17 * v ** 0.85;
    for (let col = 0; col < COLS; col++) {
      const u = (col / (COLS - 1)) * 2 - 1;
      const at = (row * COLS + col) * 3;
      rest[at] = wide * Math.sin(u * 1.2) / Math.sin(1.2);
      // The top edge follows the slope of the shoulders; a few broad folds run down the cloth.
      rest[at + 1] = -CLOAK_LONG * v - 0.035 * u * u * (1 - v);
      rest[at + 2] = -(0.145 * v ** 0.75) + 0.07 * u * u * (0.4 + 0.6 * v) + 0.012 * v * Math.cos(u * 7.5);
      // The cloth's picture has a seam that a cloak has no use for: only the plain part between two seams is used.
      uv.push(0.09 + 0.32 * (col / (COLS - 1)), 1 - v);
      if (row && col) {
        const [a, b, c, d] = [at / 3 - COLS - 1, at / 3 - COLS, at / 3 - 1, at / 3];
        index.push(a, c, b, b, c, d);
      }
    }
  }
  const sheet = new T.BufferGeometry();
  const place = new T.BufferAttribute(rest.slice(), 3);
  place.setUsage(T.DynamicDrawUsage);
  sheet.setAttribute('position', place);
  sheet.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  sheet.setIndex(index);
  sheet.computeVertexNormals();
  const hanging = new T.Mesh(sheet, cloth);
  hanging.position.set(0, 0.445, -CLOAK_BACK);
  // The sheet moves with the figure and is small: it is never worth testing against the view.
  hanging.frustumCulled = false;
  group.add(hanging);

  // The cord that holds the cloak round the neck lies on the skin and is painted there (`cord` in body.ts).
  group.add(hood(colour));

  return {
    group,
    /**
     * `lean`: how far the chest leans forward, in radians. `swing`: how far the cloth is blown out behind, from
     * running or falling. `flutter` (0 to 1): how much the hem is astir. `drop`: how far under the cloak's top the
     * ground lies; what would hang lower (the wearer sits or kneels) is laid out behind on the ground instead.
     */
    hang(lean, swing, time, flutter, drop) {
      const low = 0.03 - drop;
      const at = place.array as Float32Array;
      for (let row = 1; row < ROWS; row++) {
        const v = row / (ROWS - 1);
        // Leaning forward, the cloth falls back towards the body's own line only part of the way, so that it
        // clears the hips; leaning back, it simply hangs. The swing grows towards the hem.
        const turn = (lean > 0 ? -0.42 * lean : -lean) * Math.min(1, v * 3.5) + swing * v ** 1.25;
        for (let col = 0; col < COLS; col++) {
          const k = (row * COLS + col) * 3;
          const wave = turn + flutter * v * v * 0.09 * Math.sin(time * 5.2 + col * 0.9 + row * 0.5);
          const [y, z] = [rest[k + 1], rest[k + 2]];
          at[k + 1] = y * Math.cos(wave) - z * Math.sin(wave);
          at[k + 2] = y * Math.sin(wave) + z * Math.cos(wave);
          if (at[k + 1] < low) {
            at[k + 2] -= low - at[k + 1];
            at[k + 1] = low;
          }
        }
      }
      place.needsUpdate = true;
      sheet.computeVertexNormals();
    },
  };
}

/**
 * The cloak's hood, thrown back: cloth that hangs from the shoulders down between the shoulder blades and runs out
 * into a soft point, with the hood's opening lying open at the top: a rolled rim, and the darker lining inside it.
 * In the chest's own space.
 */
function hood(colour: string): T.Group {
  const group = new T.Group();
  const [rows, cols] = [10, 13];
  const long = 0.33;
  /** How wide the cloth is at a height (`s`: 0 at the neck, 1 at the point), and how wide the opening in it. */
  const wide = (s: number): number => 0.152 * (1 - s) ** 0.62 + 0.01;
  const mouth = (s: number): number => 0.128 * Math.sqrt(Math.max(0, 1 - (s / 0.55) ** 1.7));
  /** A point of the cloth: `t` runs across it from -1 to 1. Inside the opening it lies deeper, as the inside of a bag does. */
  const at = (s: number, t: number): [number, number, number] => {
    const x = wide(s) * t;
    const inside = Math.abs(x) < mouth(s) ? Math.min(1, (mouth(s) - Math.abs(x)) / 0.03) : 0;
    // It hangs like a bag: fullest a little below its middle, and flat where it is sewn on at the neck.
    const full = 0.062 * Math.sin(Math.PI * s ** 0.75) ** 0.9;
    const y = 0.478 - long * s - 0.045 * t * t * (1 - s);
    const z = -CLOAK_BACK - 0.008 - full * (1 - 0.75 * t * t) + 0.02 * inside - 0.005 * s * Math.cos(t * 8.5);
    return [x, y, z];
  };
  const place: number[] = [], shade: number[] = [], index: number[] = [];
  const cloth = new T.Color(colour).multiplyScalar(0.8), lining = new T.Color(colour).multiplyScalar(0.3);
  const tone = new T.Color();
  for (let row = 0; row <= rows; row++) for (let col = 0; col <= cols; col++) {
    const [s, t] = [row / rows, (col / cols) * 2 - 1];
    const [x, y, z] = at(s, t);
    place.push(x, y, z);
    const deep = Math.abs(x) < mouth(s) ? Math.min(1, (mouth(s) - Math.abs(x)) / 0.02) : 0;
    tone.copy(cloth).lerp(lining, deep);
    shade.push(tone.r, tone.g, tone.b);
    if (row && col) {
      const d = row * (cols + 1) + col, [a, b, c] = [d - cols - 2, d - cols - 1, d - 1];
      index.push(a, c, b, b, c, d);
    }
  }
  const bag = new T.BufferGeometry();
  bag.setAttribute('position', new T.Float32BufferAttribute(place, 3));
  bag.setAttribute('color', new T.Float32BufferAttribute(shade, 3));
  bag.setIndex(index);
  bag.computeVertexNormals();
  group.add(new T.Mesh(bag, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide })));
  // The rim of the opening: a soft roll that runs down from one shoulder, round the bottom of the opening and up to the other.
  const edge: T.Vector3[] = [];
  for (const side of [-1, 1]) {
    const run = Array.from({ length: 9 }, (_, i) => {
      const s = 0.02 + (0.53 * i) / 8;
      const [x, y, z] = at(s, (side * (mouth(s) + 0.004)) / wide(s));
      return new T.Vector3(x, y, z - 0.009);
    });
    edge.push(...(side < 0 ? run : run.reverse()));
  }
  group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge), 40, 0.011, 5), new T.MeshStandardMaterial({ color: new T.Color(colour).multiplyScalar(0.62), roughness: 0.95 })));
  return group;
}

/**
 * A lantern on a short chain: brass, with a glass that glows (green-white unless told another colour), and a small
 * light of its own. It hangs from its top (the origin), so whoever holds it sets only where the hand is.
 */
export function lantern(glow = '#7ff0d0'): T.Group {
  const group = new T.Group();
  const brass = new T.MeshStandardMaterial({ color: '#b98a3a', roughness: 0.35, metalness: 0.8 });
  const glass = new T.MeshStandardMaterial({ color: new T.Color(glow).multiplyScalar(0.2), emissive: glow, emissiveIntensity: 1.9, roughness: 0.4 });
  const add = (material: T.Material, geometry: T.BufferGeometry): void => void group.add(new T.Mesh(geometry, material));
  add(brass, new T.TorusGeometry(0.02, 0.004, 5, 10).translate(0, -0.02, 0));
  add(brass, new T.CylinderGeometry(0.004, 0.004, 0.05, 5).translate(0, -0.065, 0));
  add(brass, new T.ConeGeometry(0.052, 0.045, 6).translate(0, -0.11, 0));
  add(glass, new T.CylinderGeometry(0.036, 0.042, 0.1, 6).translate(0, -0.18, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    add(brass, new T.CylinderGeometry(0.0045, 0.0045, 0.105, 4).translate(Math.sin(a) * 0.043, -0.18, Math.cos(a) * 0.043));
  }
  add(brass, new T.CylinderGeometry(0.05, 0.044, 0.022, 6).translate(0, -0.24, 0));
  const light = new T.PointLight(new T.Color(glow).lerp(new T.Color('#ffffff'), 0.25), 5, 7, 2);
  light.position.y = -0.18;
  group.add(light);
  return group;
}

/** A circlet: a thin band round the brow with a stone over the forehead. In the head's own space. */
export function circlet(colour: string): T.Group {
  const group = new T.Group();
  const band = new T.MeshStandardMaterial({ color: colour, roughness: 0.45, metalness: 0.4 });
  const stone = new T.MeshStandardMaterial({ color: '#1c4a3a', emissive: '#7ff0c0', emissiveIntensity: 1.3, flatShading: true });
  const ring = new T.Mesh(new T.TorusGeometry(0.146, 0.0075, 5, 28).rotateX(Math.PI / 2), band);
  // Two strands twisted round each other, like woven reed.
  const twist = new T.Mesh(new T.TorusGeometry(0.146, 0.0065, 5, 28).rotateX(Math.PI / 2), band);
  twist.position.y = 0.011;
  const gem = new T.Mesh(new T.OctahedronGeometry(0.016, 0).scale(1, 1.4, 0.6), stone);
  gem.position.set(0, 0.004, 0.147);
  group.add(ring, twist, gem);
  // It sits level on the brow in front and a little lower behind.
  group.position.set(0, 0.062, -0.002);
  group.rotation.x = 0.1;
  return group;
}

/**
 * A helm: a round cap of metal with a rim, a ridge over the crown and a guard down over the nose. In the head's own
 * space, and wide enough to take the thickest hair under it: long hair falls out below the rim.
 */
export function helm(colour: string): T.Group {
  const group = new T.Group();
  const metal = new T.MeshStandardMaterial({ color: colour, roughness: 0.4, metalness: 0.75, flatShading: true });
  const cap = new T.Mesh(new T.SphereGeometry(1, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(0.174, 0.176, 0.178), metal);
  cap.position.set(0, 0.034, -0.004);
  const rim = new T.Mesh(new T.TorusGeometry(0.174, 0.0095, 5, 24).rotateX(Math.PI / 2).scale(1, 1, 1.02), metal);
  rim.position.set(0, 0.024, -0.004);
  const ridge = new T.Mesh(new T.TorusGeometry(0.179, 0.008, 4, 14, Math.PI).rotateY(Math.PI / 2), metal);
  ridge.position.set(0, 0.034, -0.004);
  const nose = new T.Mesh(new T.BoxGeometry(0.02, 0.085, 0.008), metal);
  nose.position.set(0, -0.018, 0.172);
  group.add(cap, rim, ridge, nose);
  return group;
}

/**
 * A shape for a piece made of one metal, with a colour at each corner that the metal's own is multiplied by: 1 leaves
 * it, less darkens it, and three unlike numbers turn steel to brass. So a whole piece is one mesh of one material.
 */
function tinted(shape: T.BufferGeometry, red: number, green = red, blue = red): T.BufferGeometry {
  const flat = shape.index ? shape.toNonIndexed() : shape;
  const colours = new Float32Array(flat.attributes.position.count * 3);
  for (let i = 0; i < colours.length; i += 3) colours.set([red, green, blue], i);
  flat.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  return flat;
}
const DARK = 0.05;

/**
 * A helm that covers the whole head, in the head's own space like the open one: the head reaches 0.135 to each
 * side and to the back, 0.17 forward at the nose, from -0.18 at the chin to 0.16 at the crown
 * (`bun _automatic_testing/garb/head-bounds.ts`). It is open below, where the neck comes out.
 */
export function fullHelm(colour: string, kind: FullHelm, eyes?: { colour: string; glow: boolean }): T.Group {
  // What the helm's own colour has to be multiplied by to come out as brass, whatever that colour is.
  const metal = new T.Color(colour), gilt = new T.Color('#c9a24e');
  const BRASS: [number, number, number] = [gilt.r / metal.r, gilt.g / metal.g, gilt.b / metal.b];
  const extras: T.Mesh[] = [];
  // A helm is a little longer from front to back than from side to side.
  const deep = 1.1;
  // A band round the helm at a height, a little outside a wall of radius `r`: `half` is how far round it reaches
  // to each side of the front, `high` how tall it is. Its corners lie `step` apart: over a faceted wall that has
  // to be the wall's own step, with `half` a whole number of steps, or the band dips into the wall's faces.
  const band = (r: number, y: number, high: number, half: number, lift = 0.003, step = 0.15): T.BufferGeometry =>
    new T.CylinderGeometry(r + lift, r + lift, high, Math.max(1, Math.round(2 * half / step)), 1, true, -half, 2 * half).scale(1, 1, deep).translate(0, y, 0);
  // A curtain of mail from the helm's foot down over the neck; the shoulders begin at -0.29. It is dull where the
  // plate shines, so it is a mesh of its own: as part of the helm, one of its faces mirrored the light like a
  // strip of bare neck.
  const aventail = (r: number, from: number): T.Mesh =>
    new T.Mesh(new T.CylinderGeometry(r - 0.012, r + 0.012, from + 0.285, 16, 1, true).scale(1, 1, deep).translate(0, (from - 0.285) / 2, 0),
      new T.MeshStandardMaterial({ color: new T.Color(colour).multiplyScalar(0.42), roughness: 0.9, metalness: 0.15, flatShading: true, side: T.DoubleSide }));
  let mail: T.Mesh;
  // A small upright slot on a wall of radius `r`, `turn` round from the front.
  const slot = (r: number, y: number, turn: number, wide = 0.007, high = 0.036): T.BufferGeometry =>
    new T.BoxGeometry(wide, high, 0.006).translate(0, y, r + 0.002).rotateY(turn).scale(1, 1, deep);
  const shapes: T.BufferGeometry[] = [];
  if (kind === 'great') {
    // The pot: a wall that widens a little downwards, under a low flat top.
    const top = 0.168, foot = 0.186, from = -0.197, to = 0.173, at = (y: number): number => foot + (top - foot) * (y - from) / (to - from);
    // The wall has sixteen faces; the bands on it reach three faces to each side of the front.
    const face = Math.PI / 8, round = 3 * face;
    shapes.push(
      tinted(new T.CylinderGeometry(top, foot, to - from, 16, 1, true).scale(1, 1, deep).translate(0, (from + to) / 2, 0), 1),
      tinted(new T.CylinderGeometry(0.075, top, 0.046, 16, 1, false).scale(1, 1, deep).translate(0, to + 0.023, 0), 0.9),
      // The eye slit, and the cross of brass that strengthens the front: one arm along the slit above and below
      // it, the other down the middle.
      tinted(band(at(-0.012), -0.012, 0.017, round, 0.003, face), DARK),
      tinted(band(at(0.012), 0.012, 0.02, round, 0.0045, face), ...BRASS),
      tinted(band(at(-0.036), -0.036, 0.02, round, 0.0045, face), ...BRASS),
      tinted(new T.CylinderGeometry(top + 0.0045, foot + 0.0045, to - from, 3, 1, true, -0.075, 0.15).scale(1, 1, deep).translate(0, (from + to) / 2, 0), ...BRASS),
      // A darker rim at the foot, and the mail under it.
      tinted(band(foot, from + 0.011, 0.022, Math.PI, 0.004, face), 0.5),
    );
    mail = aventail(0.165, from);
    // Breathing holes low on both cheeks.
    for (const side of [-1, 1]) for (const [turn, y] of [[0.3, -0.085], [0.45, -0.085], [0.6, -0.085], [0.375, -0.125], [0.525, -0.125]]) shapes.push(tinted(slot(at(y), y, side * turn, 0.011, 0.011), DARK));
  } else if (kind === 'barbute') {
    // The helm with the open face: a round skull over a wall that comes down to below the chin, cut open in front
    // in the shape of a T, a slot across the eyes and one down from it to the foot. Behind the opening lies a
    // dark lining, so that it is a shadow and not a face without eyes; its edges, the brow and the foot are bound
    // in brass, a comb runs over the skull.
    const skull = 0.174, jaw = 0.168, seam = 0.02, foot = -0.2, at = (y: number): number => jaw + (skull - jaw) * (y - foot) / (seam - foot);
    // How far round from the front the eye slot and the slot below it reach, and the eye slot's upper and lower edge.
    const wide = 0.62, slim = 0.2, brow = 0.008, cheek = -0.04, lift = 0.005;
    // A piece of the wall from one height to another, `start` round from the front and `length` on from there.
    const wall = (from: number, to: number, start: number, length: number, out = 0): T.BufferGeometry =>
      new T.CylinderGeometry(at(to) + out, at(from) + out, to - from, Math.max(1, Math.round(length / 0.26)), 1, true, start, length).scale(1, 1, deep).translate(0, (from + to) / 2, 0);
    shapes.push(
      tinted(new T.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(skull, 0.182, skull * deep).translate(0, seam, 0), 1),
      tinted(wall(foot, seam, wide, 2 * Math.PI - 2 * wide), 1),
      tinted(wall(brow, seam, -wide, 2 * wide), 1),
      tinted(wall(foot, seam, -wide - 0.04, 2 * wide + 0.08, -0.008), DARK),
      // The band round the brow, the rim at the foot and the comb.
      tinted(wall(brow, brow + 0.026, 0, 2 * Math.PI, lift), ...BRASS),
      tinted(wall(foot, foot + 0.02, 0, 2 * Math.PI, lift), ...BRASS),
      tinted(new T.TorusGeometry(skull + 0.004, 0.009, 4, 14, Math.PI).rotateY(Math.PI / 2).scale(1, 0.182 / skull, deep).translate(0, seam, 0), ...BRASS),
      tinted(new T.OctahedronGeometry(0.02).scale(0.8, 1.5, 0.6).translate(0, brow + 0.03, (skull + 0.008) * deep), ...BRASS),
    );
    for (const side of [-1, 1]) {
      // From `a` round to `b`, on this side of the face.
      const arc = (from: number, to: number, a: number, b: number, out = 0): T.BufferGeometry => wall(from, to, side > 0 ? a : -b, b - a, out);
      shapes.push(
        tinted(arc(foot, cheek, slim, wide), 1),
        // Brass along the opening: under the eye slot, down the slot below it, and up the eye slot's outer end.
        tinted(arc(cheek - 0.014, cheek, slim, wide + 0.06, lift), ...BRASS),
        tinted(arc(foot, cheek, slim, slim + 0.07, lift), ...BRASS),
        tinted(arc(cheek - 0.014, brow, wide, wide + 0.06, lift), ...BRASS),
      );
      for (const y of [-0.105, -0.15]) shapes.push(tinted(new T.SphereGeometry(0.011, 6, 4).translate(side * (at(y) + 0.003) * Math.sin(0.46), y, (at(y) + 0.003) * Math.cos(0.46) * deep), ...BRASS));
    }
    // The eyes in the dark: lights of the wearer's own eye colour where eyes shine, a dull glint where they do not.
    if (eyes) {
      const lining = at(-0.016) - 0.008, across = 0.055, before = Math.sqrt(lining * lining - across * across) * deep + 0.002;
      const pair = mergeGeometries([-1, 1].map((side) => new T.SphereGeometry(1, 8, 6).scale(0.021, 0.0095, 0.004).translate(side * across, -0.016, before)));
      extras.push(new T.Mesh(pair, new T.MeshBasicMaterial({ color: new T.Color(eyes.colour).multiplyScalar(eyes.glow ? 3.4 : 0.45) })));
    }
    mail = aventail(0.165, foot);
  } else {
    // The rounded helm: a skull with a comb over it, a wall round jaw and neck that flares out at the foot, and a
    // visor before the face with a slit for the eyes and slots to breathe through.
    const skull = 0.172, jaw = 0.158, seam = 0.02, foot = -0.18, at = (y: number): number => jaw + (skull - jaw) * (y - foot) / (seam - foot);
    shapes.push(
      tinted(new T.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(skull, 0.178, skull * deep).translate(0, seam, 0), 1),
      tinted(new T.CylinderGeometry(skull, jaw, seam - foot, 12, 1, true).scale(1, 1, deep).translate(0, (seam + foot) / 2, 0), 1),
      tinted(new T.CylinderGeometry(jaw, 0.19, 0.04, 12, 1, true).scale(1, 1, deep).translate(0, foot - 0.02, 0), 0.82),
      tinted(new T.TorusGeometry(skull + 0.004, 0.009, 4, 14, Math.PI).rotateY(Math.PI / 2).scale(1, 0.178 / skull, deep).translate(0, seam, 0), 0.7),
      // The visor stands a little off the helm, from the brow down to the chin.
      tinted(new T.CylinderGeometry(at(0.035) + 0.014, at(-0.125) + 0.012, 0.16, 10, 1, true, -1.08, 2.16).scale(1, 1, deep).translate(0, -0.045, 0), 0.94),
      tinted(band(at(-0.012) + 0.0135, -0.012, 0.015, 0.86), DARK),
      // The ridge down the visor's middle, and the pins it turns on.
      tinted(new T.BoxGeometry(0.012, 0.15, 0.012).translate(0, -0.047, (at(-0.045) + 0.016) * deep), 0.7),
    );
    for (const side of [-1, 1]) {
      shapes.push(tinted(new T.SphereGeometry(0.016, 6, 4).translate(side * (at(0.01) + 0.012), 0.012, 0.03), ...BRASS));
      for (const turn of [0.28, 0.42, 0.56]) shapes.push(tinted(slot(at(-0.085) + 0.0125, -0.085, side * turn), DARK));
    }
    mail = aventail(0.16, foot - 0.03);
  }
  const helm = new T.Mesh(mergeGeometries(shapes), new T.MeshStandardMaterial({ color: colour, ...PLATE_SHINE, vertexColors: true, flatShading: true, side: T.DoubleSide }));
  helm.castShadow = true;
  return new T.Group().add(helm, mail, ...extras);
}

/**
 * A three-cornered hat (Antonia, 2026-12-29: "add pirate outfits - with hat and eye patch"), in the head's own
 * space: a low crown over the skull and a broad brim turned up against it on three sides, so that one corner
 * points forward and two back. The brim's edge and the band round the crown are gold, a red plume lies back along
 * one side. The hair stays as it is under it.
 */
export function tricorn(colour: string): T.Group {
  const felt = new T.Color(colour), gilt = new T.Color('#c9a24e'), deep = 1.08, around = 36, foot = 0.088;
  const gold: [number, number, number] = [gilt.r / Math.max(felt.r, 0.01), gilt.g / Math.max(felt.g, 0.01), gilt.b / Math.max(felt.b, 0.01)];
  // The brim, ring by ring from the crown outwards: where it is turned up it is short and its edge stands high,
  // at the three corners it reaches far out and stays low. The last ring is the gold edge.
  const rings = 4, spots: number[] = [], colours: number[] = [], corners: [number, number, number][][] = [];
  for (let i = 0; i <= around; i++) {
    const turn = (i / around) * Math.PI * 2, up = (1 - Math.cos(3 * turn)) / 2;
    const reach = 0.185 + 0.105 * (1 - up) ** 1.5, edge = foot + 0.112 * up - 0.012 * (1 - up);
    corners.push([0.158, 0.158 + (reach - 0.158) * 0.55, reach, reach + 0.013].map((r, ring) => {
      const y = ring === 0 ? foot : ring === 1 ? foot + (edge - foot) * 0.3 : ring === 2 ? edge : edge + 0.006 * up;
      return [r * Math.sin(turn), y, r * Math.cos(turn) * deep] as [number, number, number];
    }));
  }
  for (let i = 0; i < around; i++) for (let ring = 0; ring < rings - 1; ring++) {
    const [a, b, c, d] = [corners[i][ring], corners[i + 1][ring], corners[i][ring + 1], corners[i + 1][ring + 1]];
    spots.push(...a, ...c, ...b, ...b, ...c, ...d);
    for (let k = 0; k < 6; k++) colours.push(...(ring === rings - 2 ? gold : [1, 1, 1]));
  }
  const brim = new T.BufferGeometry();
  brim.setAttribute('position', new T.Float32BufferAttribute(spots, 3));
  brim.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  brim.computeVertexNormals();
  brim.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(spots.length / 3 * 2), 2));
  const hat = new T.Mesh(mergeGeometries([
    brim,
    tinted(new T.CylinderGeometry(0.138, 0.158, 0.115, 14, 1, true).scale(1, 1, deep).translate(0, foot + 0.0575, 0), 1),
    tinted(new T.SphereGeometry(1, 14, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.138, 0.034, 0.138 * deep).translate(0, foot + 0.115, 0), 1),
    tinted(new T.CylinderGeometry(0.157, 0.162, 0.022, 14, 1, true).scale(1, 1, deep).translate(0, foot + 0.014, 0), ...gold),
  ]), new T.MeshStandardMaterial({ color: colour, roughness: 0.95, vertexColors: true, side: T.DoubleSide }));
  hat.castShadow = true;
  const plume = new T.Mesh(new T.ConeGeometry(0.03, 0.24, 6).scale(1, 1, 0.4).rotateZ(1.15).rotateY(-1.2).translate(-0.13, foot + 0.1, -0.06),
    new T.MeshStandardMaterial({ color: '#a8281f', roughness: 0.9, flatShading: true, side: T.DoubleSide }));
  return new T.Group().add(hat, plume);
}

/**
 * The head cloth's net: the height in the head its middle lies at, how far its top leans back and how far down from
 * the top it reaches (angles), how many rings it has and how many points round, how far off what is under it it
 * lies, and how far off the bare skull at the most: a knot or a tail that stands further out comes through.
 */
const BANDANA = { middle: 0.02, lean: -0.3, down: 1.47, rings: 9, round: 28, off: 0.006, most: 0.045 };

/** Points all over the bare skull, from a little under the temples up, closest together where its top turns flat. */
function* skull(): Generator<[number, number, number]> {
  for (let step = 0; step <= 60; step++) {
    const y = TOP - (TOP - EAR + 0.05) * (step / 60) ** 2, { wide, middle, deep } = skullAt(Math.max(y, EAR));
    for (let turn = 0; turn < 48; turn++) yield [wide * Math.sin(turn * Math.PI / 24), y, middle + deep * Math.cos(turn * Math.PI / 24)];
  }
}

/** Points all over a shape's faces, so close together that nothing of it lies between two of them. */
function* strewn(shape: T.BufferGeometry, apart = 0.012): Generator<[number, number, number]> {
  const at = shape.attributes.position, index = shape.index, [a, b, c] = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  for (let face = 0, faces = (index ? index.count : at.count) / 3; face < faces; face++) {
    [a, b, c].forEach((corner, k) => corner.fromBufferAttribute(at, index ? index.getX(face * 3 + k) : face * 3 + k));
    const steps = Math.min(Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / apart), 8) || 1;
    for (let u = 0; u <= steps; u++) for (let v = 0; u + v <= steps; v++) {
      const w = steps - u - v;
      yield [(a.x * u + b.x * v + c.x * w) / steps, (a.y * u + b.y * v + c.y * w) / steps, (a.z * u + b.z * v + c.z * w) / steps];
    }
  }
}

/**
 * How far from its middle each point of the head cloth's net has to lie for the cloth to cover the given points
 * (in the head's own space): every point lifts the four corners of the mesh it lies under.
 */
function reach(points: Iterable<[number, number, number]>): Float32Array {
  const { middle, lean, down, rings, round } = BANDANA, far = new Float32Array((rings + 1) * round), cos = Math.cos(lean), sin = Math.sin(lean);
  for (const [x, high, deep] of points) {
    // The point as the cloth sees it before it is leant back.
    const y = (high - middle) * cos + deep * sin, z = -(high - middle) * sin + deep * cos, r = Math.hypot(x, y, z);
    if (r < 1e-6) continue;
    const ring = Math.acos(y / r) / down * rings, turn = (Math.atan2(x, z) / (Math.PI * 2) + 1) % 1 * round;
    // What lies just under the rim still lifts the rim, so the fold along it does not sink into it.
    if (ring > rings + 0.4) continue;
    for (const i of [Math.min(Math.floor(ring), rings), Math.min(Math.ceil(ring), rings)]) for (const j of [Math.floor(turn) % round, Math.ceil(turn) % round]) {
      far[i * round + j] = Math.max(far[i * round + j], r);
    }
  }
  // The net's top is a single point.
  return far.fill(Math.max(...far.subarray(0, round)), 0, round);
}
let bare: Float32Array | undefined;

/** A sheet through rows of points, each row closed into a ring; `closed` also joins the last row to the first. */
function net(rows: number, round: number, closed: boolean, spot: (row: number, turn: number) => [number, number, number]): T.BufferGeometry {
  const spots: number[] = [], uv: number[] = [], index: number[] = [];
  for (let row = 0; row < rows; row++) for (let turn = 0; turn < round; turn++) {
    spots.push(...spot(row, turn));
    uv.push(turn / round, row / rows);
    if (row === rows - 1 && !closed) continue;
    const [a, b, c, d] = [row * round + turn, row * round + (turn + 1) % round, (row + 1) % rows * round + turn, (row + 1) % rows * round + (turn + 1) % round];
    index.push(a, c, b, b, c, d);
  }
  const sheet = new T.BufferGeometry();
  sheet.setAttribute('position', new T.Float32BufferAttribute(spots, 3));
  sheet.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  sheet.setIndex(index);
  sheet.computeVertexNormals();
  return sheet;
}

/**
 * A cloth tied round the head, a sailor's: it lies over the crown from high on the brow to low behind, with a
 * darker fold along its edge, and is knotted at the back, where its two ends hang. In the head's own space; the
 * hair below it stays.
 *
 * It lies close (Antonia, 2026-12-30: "the bandana needs to be closer around the head"): the cloth is a net laid
 * on the skull and on the hair that is there, each of its points just clear of what is under it. It was one half
 * ball made larger as a whole until the hair fitted in, which stood off the head like a bowl.
 */
export function bandana(colour: string, hair?: T.BufferGeometry): T.Mesh {
  const { middle, lean, down, rings, round, off, most } = BANDANA;
  bare ??= reach(skull());
  const grown = hair ? reach(strewn(hair)) : bare, far = bare.map((skin, k) => Math.max(skin, Math.min(grown[k], skin + most)) + off);
  // Cloth spans a hollow and does not sink into it: twice over, a point that lies lower than its neighbours' mean is lifted to it.
  for (let pass = 0; pass < 2; pass++) {
    const was = far.slice();
    for (let ring = 1; ring <= rings; ring++) for (let turn = 0; turn < round; turn++) {
      const beside = [was[ring * round + (turn + 1) % round], was[ring * round + (turn + round - 1) % round], was[(ring - 1) * round + turn], ...(ring < rings ? [was[(ring + 1) * round + turn]] : [])];
      far[ring * round + turn] = Math.max(was[ring * round + turn], beside.reduce((sum, r) => sum + r, 0) / beside.length);
    }
  }
  // Which way a point of the net lies from the cloth's middle, and which way the cloth runs down from it.
  const out = (ring: number, turn: number): T.Vector3 => new T.Vector3().setFromSphericalCoords(1, ring / rings * down, turn / round * Math.PI * 2);
  const at = (ring: number, turn: number, further = 0): T.Vector3 => out(ring, turn).multiplyScalar(far[ring * round + turn % round] + further);
  const cloth = net(rings + 1, round, false, (ring, turn) => at(ring, turn).toArray());
  // The fold along the edge: the cloth turned over once, a flat roll round the rim.
  const sides = 6, thick = 0.0045, broad = 0.009;
  const fold = net(round, sides, true, (turn, side) => {
    const angle = side / sides * Math.PI * 2, along = out(rings + 0.01, turn).sub(out(rings, turn)).normalize();
    return at(rings, turn, 0.001).addScaledVector(out(rings, turn), thick * Math.cos(angle)).addScaledVector(along, broad * Math.sin(angle)).toArray();
  });
  const tied = (shape: T.BufferGeometry): T.BufferGeometry => shape.rotateX(lean).translate(0, middle, 0);
  // The knot sits on the rim behind, a little to one side, and the two ends hang from it clear of the hair.
  const knot = at(rings, Math.round(round * 0.44), 0.014).applyAxisAngle(new T.Vector3(1, 0, 0), lean).add(new T.Vector3(0, middle, 0));
  const ends = [-0.3, 0.42].map((turn) => new T.ConeGeometry(0.02, 0.14, 4).scale(1, 1, 0.3).translate(0, -0.07, 0).rotateZ(turn).rotateX(0.12).translate(knot.x, knot.y - 0.006, knot.z - 0.004));
  const made = new T.Mesh(mergeGeometries([tinted(tied(cloth), 1), tinted(tied(fold), 0.62), tinted(new T.SphereGeometry(0.02, 6, 5).translate(knot.x, knot.y, knot.z), 0.7), ...ends.map((end) => tinted(end, 0.85))]),
    new T.MeshStandardMaterial({ color: colour, roughness: 0.95, vertexColors: true, side: T.DoubleSide }));
  made.castShadow = true;
  return made;
}

/** A patch of black leather over the left eye, on a strap that runs slantwise round the head. In the head's own space. */
export function eyePatch(): T.Mesh {
  const strap = new T.TorusGeometry(0.1425, 0.0055, 4, 28).rotateX(Math.PI / 2).scale(1, 1, 1.07).rotateZ(-0.36).translate(0, 0.03, 0.004);
  const patch = new T.SphereGeometry(1, 8, 5).scale(0.037, 0.029, 0.009).rotateY(0.4).translate(0.058, -0.016, 0.134);
  const made = new T.Mesh(mergeGeometries([strap, patch]), new T.MeshStandardMaterial({ color: '#17130f', roughness: 0.85 }));
  made.castShadow = true;
  return made;
}

/**
 * A shoulder plate for plate armour: three lames one over the other, the top one a dome over the shoulder, each
 * lower one a little further out and down the arm. Built round the shoulder's joint in the chest's own space, for
 * the side `side` (-1 or 1); `slight` makes it smaller for a slighter frame. The figure turns it part of the way
 * with the arm, as a plate strapped to the shoulder goes.
 */
export function pauldron(colour: string, side: number, slight: boolean): T.Mesh {
  const lames: [out: number, up: number, wide: number, high: number, deep: number][] = [[0.014, 0.004, 0.09, 0.06, 0.083], [0.031, -0.03, 0.088, 0.05, 0.081], [0.042, -0.064, 0.08, 0.046, 0.077]];
  // One mesh for the whole plate: a figure in armour should not cost a dozen more things to draw. A dark edge
  // under each lame sets it off from the next; it is the same metal, darkened by a colour at each corner.
  const shapes = lames.flatMap(([out, up, wide, high, deep]) => [
    tinted(new T.SphereGeometry(1, 9, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(wide, high, deep).translate(side * out, up, 0), 1),
    tinted(new T.TorusGeometry(1, 0.045, 4, 18).rotateX(Math.PI / 2).scale(wide, 0.1, deep).translate(side * out, up, 0), 0.3),
  ]);
  const plate = new T.Mesh(mergeGeometries(shapes), new T.MeshStandardMaterial({ color: colour, ...PLATE_SHINE, vertexColors: true, flatShading: true, side: T.DoubleSide }));
  plate.castShadow = true;
  if (slight) plate.scale.setScalar(0.86);
  return plate;
}

/**
 * A ring on the ring finger of a hand that hangs. In the hand's own space (the wrist at the origin, the fingers
 * pointing down): it lies a little below the knuckle, where the finger hardly moves whatever the hand does.
 */
export function fingerRing(colour: string): T.Mesh {
  const ring = new T.Mesh(new T.TorusGeometry(0.0102, 0.0026, 5, 12), new T.MeshStandardMaterial({ color: colour, roughness: 0.25, metalness: 0.9, emissive: colour, emissiveIntensity: 0.12 }));
  ring.position.set(-0.0031, -0.0701, -0.0081);
  ring.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(-0.324, -0.945, -0.037).normalize());
  return ring;
}

/**
 * A sling of the forked kind: a grip that divides into two prongs, a band between them and a leather pouch in the
 * band. Built along the hand's own axis like every held thing: the grip in the fist, the fork pointing out of it.
 */
export function sling(): T.Mesh[] {
  const wood = new T.MeshStandardMaterial({ color: '#7a5230', roughness: 0.9, flatShading: true });
  const band = new T.MeshStandardMaterial({ color: '#3a2a1c', roughness: 1 });
  const hide = new T.MeshStandardMaterial({ color: '#8a6238', roughness: 1, side: T.DoubleSide });
  const parts: T.Mesh[] = [new T.Mesh(new T.CylinderGeometry(0.014, 0.017, 0.17, 6).translate(0, -0.035, 0), wood)];
  for (const side of [-1, 1]) {
    parts.push(new T.Mesh(new T.CylinderGeometry(0.009, 0.013, 0.15, 5).translate(0, -0.075, 0).rotateX(side * 0.5).translate(0, -0.115, 0), wood));
    // The band runs from each prong's tip back to the pouch, which hangs slack beside the grip.
    const tip = new T.Vector3(0, -0.115 - 0.15 * Math.cos(0.5), -side * 0.15 * Math.sin(0.5));
    parts.push(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([tip, new T.Vector3(-0.035, -0.2, side * 0.04), new T.Vector3(-0.06, -0.13, side * 0.012)]), 8, 0.0035, 4), band));
  }
  parts.push(new T.Mesh(new T.SphereGeometry(0.022, 7, 5).scale(0.5, 1.2, 1).translate(-0.062, -0.125, 0), hide));
  return parts;
}
