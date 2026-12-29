import * as T from 'three';
import { fabric } from './fabric.ts';

/**
 * Worn things that are shapes of their own and not paint on the body: a cloak, a lantern in the off hand, a ring,
 * a circlet or a helm, a sling. Each is built once for a figure, when it first wears one. Belts, gloves, leggings,
 * boots and the charm are painted (`bodyMap` in body.ts).
 */

/** What a figure wears beyond its painted clothes: a colour for each piece that is there. */
export interface Trappings {
  /** A hooded cloak of this colour. */
  mantle?: string;
  /** A ring of this metal on the hand that holds no weapon. */
  band?: string;
  /** A circlet round the brow in this colour, or a helm of it. */
  circlet?: string;
  helm?: boolean;
  /** A lit lantern hanging from the hand that holds no weapon. */
  lantern?: boolean;
  /** A staff of a make of its own: the colour of its wood and of the light in its stone. */
  staff?: [wood: string, stone: string];
}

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
 * A lantern on a short chain: brass, with a glass that glows green-white, and a small light of its own. It hangs
 * from its top (the origin), so whoever holds it sets only where the hand is.
 */
export function lantern(): T.Group {
  const group = new T.Group();
  const brass = new T.MeshStandardMaterial({ color: '#b98a3a', roughness: 0.35, metalness: 0.8 });
  const glass = new T.MeshStandardMaterial({ color: '#123a34', emissive: '#7ff0d0', emissiveIntensity: 1.9, roughness: 0.4 });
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
  const light = new T.PointLight('#9ff5dc', 5, 7, 2);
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
