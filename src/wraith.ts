import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beast } from './beasts.ts';
import { skinOver, type Joint, type Paint, type Ring } from './loft.ts';
import { saber } from './arms.ts';

export interface WraithLook {
  /** 'warden': a fallen elf of the old watch. 'corsair': one of the pirate landing party that attacked it. 'captain': the pirates' captain, larger, who still holds what he stole. */
  kind: 'warden' | 'corsair' | 'captain';
  /** The cold light it is made of. */
  glow: string;
  /** The captain's stolen heart-stone: the one warm light on him. */
  stone?: string;
  size?: number;
}

/** How many wraiths there are so far: no two drift in time with each other, and the corsairs take turns with hat and head cloth. */
let wraiths = 0;

/** How high over the ground its hem of mist ends, and how thin a corner of the skin has to be to hide nothing behind it. */
const LIFT = 0.2;
const CUT = 0.3;

/** What a wraith's light is told every frame. Its skin and whatever it carries share these. */
interface Lights {
  /** From 1, whole, down towards nought as it gutters under a blow. */
  uLife: { value: number };
  /** How much of it is there where it is looked at straight on; at its edges it is all there. */
  uThin: { value: number };
  /** The light along its edges. */
  uRim: { value: THREE.Color };
  /** Where the captain's stone is, as the eye sees it, and how strongly it shines. */
  uStone: { value: THREE.Vector4 };
  uWarm: { value: THREE.Color };
}

/**
 * Makes an unlit material into a wraith's: its own colours are its light, shaded a little from above and from
 * over the eye's left shoulder so that its shapes can be told from wherever it is seen, brighter and denser
 * towards its edges, thinner where it is looked at straight on (but for corners that are wholly there: its eyes),
 * and lit warm near the stone if there is one. `this` is the material, which brings its own numbers
 * (`userData.wraith`).
 */
function lit(this: THREE.Material, shader: THREE.WebGLProgramParametersWithUniforms): void {
  Object.assign(shader.uniforms, this.userData.wraith);
  shader.vertexShader = shader.vertexShader
    .replace('void main() {', 'varying vec3 vWraithNormal;\nvarying vec3 vWraithView;\nvoid main() {')
    .replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      #ifdef USE_SKINNING
        vWraithNormal = normalize( transformedNormal );
      #else
        vWraithNormal = normalize( normalMatrix * normal );
      #endif
      vWraithView = - mvPosition.xyz;`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace(
      'void main() {',
      `varying vec3 vWraithNormal;
      varying vec3 vWraithView;
      uniform float uCut;
      uniform float uLife;
      uniform float uThin;
      uniform vec3 uRim;
      uniform vec4 uStone;
      uniform vec3 uWarm;
      void main() {`,
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      if ( diffuseColor.a < uCut ) discard;
      vec3 wraithNormal = normalize( vWraithNormal ) * ( gl_FrontFacing ? 1.0 : - 1.0 );
      float wraithEdge = pow( 1.0 - abs( dot( wraithNormal, normalize( vWraithView ) ) ), 1.6 );
      float wraithUp = dot( wraithNormal, normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) ) * 0.5 + 0.5;
      float wraithSide = dot( wraithNormal, vec3( - 0.46, 0.34, 0.82 ) ) * 0.5 + 0.5;
      diffuseColor.rgb *= mix( 0.46, 1.14, wraithUp * 0.45 + wraithSide * 0.55 );
      diffuseColor.rgb += uRim * wraithEdge;
      vec3 wraithToStone = uStone.xyz + vWraithView;
      float wraithWarm = uStone.w / ( 1.0 + dot( wraithToStone, wraithToStone ) * 26.0 );
      diffuseColor.rgb += uWarm * wraithWarm * ( 0.3 + 0.7 * max( dot( wraithNormal, normalize( wraithToStone ) ), 0.0 ) );
      diffuseColor.rgb *= 0.55 + 0.45 * uLife;
      diffuseColor.a *= mix( uThin, 1.0, max( wraithEdge, step( 0.995, vColor.a ) ) ) * uLife;`,
    );
}

/**
 * One of the two materials a wraith's shape is drawn with. A see-through skin drawn in one go shows its own far
 * side and its arms through its chest. So it is drawn twice: first only how far away it is (`depth`), then its
 * light, which then only lands on what of it is nearest the eye. Both are see-through materials of one program,
 * so they are drawn one right after the other, a wraith further off before a nearer one, and the two passes
 * agree to the last digit on where the skin lies.
 */
function veil(lights: Lights, depth: boolean): THREE.MeshBasicMaterial {
  const made = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: depth, colorWrite: !depth });
  made.userData.wraith = { ...lights, uCut: { value: depth ? CUT : 0.004 } };
  made.onBeforeCompile = lit;
  made.customProgramCacheKey = () => 'wraith';
  return made;
}

/** Lets a shape be drawn in the two passes: the whole of it once with each of its two materials. */
function twice<M extends THREE.Mesh>(mesh: M, lights: Lights): M {
  const count = mesh.geometry.index?.count ?? mesh.geometry.getAttribute('position').count;
  mesh.geometry.clearGroups();
  mesh.geometry.addGroup(0, count, 0);
  mesh.geometry.addGroup(0, count, 1);
  mesh.material = [veil(lights, true), veil(lights, false)];
  return mesh;
}

let dot: THREE.CanvasTexture | null = null;
/** A soft round of light, brightest in its middle and gone at its rim: painted once, for the glow round the captain's stone. */
function soft(): THREE.CanvasTexture {
  if (dot) return dot;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext('2d');
  if (pen) {
    const fade = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, 'rgba(255, 255, 255, 1)');
    fade.addColorStop(0.25, 'rgba(255, 255, 255, 0.5)');
    fade.addColorStop(0.6, 'rgba(255, 255, 255, 0.13)');
    fade.addColorStop(1, 'rgba(255, 255, 255, 0)');
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 64, 64);
  }
  return (dot = new THREE.CanvasTexture(canvas));
}

/** A plain shape in one tone with one share of light at every corner, for what is carried and is not part of the skin. */
function toned(shape: THREE.BufferGeometry, tone: THREE.Color, alpha: number): THREE.BufferGeometry {
  const flat = shape.index ? shape.toNonIndexed() : shape;
  const count = flat.getAttribute('position').count;
  const colours = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) colours.set([tone.r, tone.g, tone.b, alpha], i * 4);
  flat.setAttribute('color', new THREE.BufferAttribute(colours, 4));
  flat.deleteAttribute('uv');
  if (!flat.getAttribute('normal')) flat.computeVertexNormals();
  return flat;
}

const smooth = THREE.MathUtils.smoothstep;
const clamp = THREE.MathUtils.clamp;
/** How far a blow has come between two of its moments, eased at both ends. */
const between = (attack: number, from: number, to: number): number => smooth(attack, from, to);

/**
 * A wraith: the spirit of somebody who fell at the Pale Watch and still fights there. It is one skin of cold light
 * over a skeleton, see-through, densest at head and chest and gone at its trailing ends. It has no legs: from the
 * hips down its clothes fray into strips of mist over a tail of mist, and it hangs a hand's breadth over the
 * ground. Its face is a calm mask with two points of light.
 *
 * The warden is an elf of the watch: slender, in a helm with a tall swept crest and cheek guards, long ears,
 * a breastplate of leaves laid over each other, a cloak, a spear and a leaf-shaped shield. The corsair is one of
 * the pirates who came for the watch: a coat open over a shirt and a sash, a three-cornered hat or a head cloth,
 * a cutlass. The captain is the same and more of it: broad, in a great hat with a plume, with a beard of mist,
 * and in his left hand the stone he took, the one warm light on him.
 */
export function wraith(look: WraithLook): Beast {
  const nth = wraiths++;
  const { kind } = look;
  const elf = kind === 'warden';
  const chief = kind === 'captain';
  /** A corsair wears a hat or a head cloth, turn about; the captain his great hat. */
  const hatted = kind === 'corsair' && nth % 2 === 0;
  const build = { warden: { wide: 0.9, deep: 0.9, head: 0.96, tall: 1.07 }, corsair: { wide: 1.07, deep: 1.06, head: 1, tall: 0.98 }, captain: { wide: 1.3, deep: 1.3, head: 1.1, tall: 1.03 } }[kind];
  const { wide, deep } = build;

  // Its tones, all drawn from its one light: from nearly white down to a dark that is still of its colour.
  const glow = new THREE.Color(look.glow);
  const white = new THREE.Color('#ffffff');
  const bright = glow.clone().lerp(white, 0.62);
  const light = glow.clone().lerp(white, 0.25);
  const mid = glow.clone().multiplyScalar(0.66);
  const deepTone = glow.clone().multiplyScalar(0.4).lerp(new THREE.Color('#0b1424'), 0.3);
  const dark = glow.clone().multiplyScalar(0.2).lerp(new THREE.Color('#04070d'), 0.45);
  const lights: Lights = {
    uLife: { value: 1 },
    uThin: { value: 0.72 },
    uRim: { value: glow.clone().lerp(white, 0.3).multiplyScalar(0.55) },
    uStone: { value: new THREE.Vector4(0, 0, 0, 0) },
    uWarm: { value: new THREE.Color(look.stone ?? '#ffb060') },
  };

  // Every point of the skin is given its colour by a call of `ink`, once, in the order the points are laid: so the
  // share of light of each point can be kept beside its colour and put into the skin when it is built.
  const alphas: number[] = [];
  const shade = new THREE.Color();
  const ink = (tone: THREE.Color, alpha: number, gain = 1): THREE.Color => {
    alphas.push(alpha);
    return shade.copy(tone).multiplyScalar(gain);
  };
  /** One tone all round, a little darker towards the sides so that a round thing looks round. */
  const plain = (tone: THREE.Color, alpha: number, gain = 1): Paint => (round) => ink(tone, alpha, gain * (0.8 + 0.2 * Math.abs(round)));

  const ROOT = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4;
  const joints: Joint[] = [[0, 0.95 + LIFT, 0, -1], [0, 1.12 + LIFT, 0, ROOT], [0, 1.32 + LIFT, 0.01, SPINE], [0, 1.55 + LIFT, 0.015, CHEST], [0, 1.62 + LIFT, 0.02, NECK]];
  const { loft, build: finish } = skinOver(joints);
  const joint = (x: number, y: number, z: number, parent: number): number => joints.push([x, y, z, parent]) - 1;
  /** A ring of the skin, in the figure's own measure: across and deep by its build, up by the lift. */
  const ring = (x: number, y: number, z: number, a: number, b: number, bone: number, other?: number, share?: number): Ring => [x * wide, y + LIFT, z * deep, a * wide, b * deep, bone, other, share];
  /** The same for the head, which keeps its own size whatever the build: measured from the middle of the head. */
  const HEAD_AT: [number, number, number] = [0, 1.66 + LIFT, 0.02];
  const face = (x: number, y: number, z: number, a: number, b: number): Ring => [x * build.head, HEAD_AT[1] + y * build.head, HEAD_AT[2] + z * build.head, a * build.head, b * build.head, HEAD];

  /** Rings laid out somewhere, moved so that `loft`, which turns a piece about its own first ring, turns them about `pivot` instead. */
  const about = (rings: Ring[], pivot: [number, number, number], turn: THREE.Euler): Ring[] => {
    const first = new THREE.Vector3(rings[0][0] - pivot[0], rings[0][1] - pivot[1], rings[0][2] - pivot[2]).applyEuler(turn);
    const [dx, dy, dz] = [pivot[0] + first.x - rings[0][0], pivot[1] + first.y - rings[0][1], pivot[2] + first.z - rings[0][2]];
    return rings.map((one): Ring => [one[0] + dx, one[1] + dy, one[2] + dz, one[3], one[4], one[5], one[6], one[7]]);
  };

  // What sways: strips of cloth and mist, each on a short chain of bones, with how readily it streams back.
  const drifting: { chain: number[]; phase: number; stream: number; sway: number }[] = [];
  /**
   * A strip that hangs from `top` and frays to nothing: `faces` is the way its flat side looks (0 forward, turning
   * to the figure's left), `out` how far its end stands off that way, `hook` bends its end sideways. It keeps its
   * light for `keep` of its length and loses it from there. Thick, it is a tail of mist and not a strip.
   */
  const strip = (o: { top: [number, number, number]; faces: number; wide: number; long: number; out: number; hook?: number; thick?: number; gathered?: number; parent: number; tone: THREE.Color; alpha: number; keep?: number; gain?: number; stream?: number; sway?: number; seg?: number }): number[] => {
    const rings = 7;
    const [sin, cos] = [Math.sin(o.faces), Math.cos(o.faces)];
    const along = (f: number): [number, number, number] => [(o.hook ?? 0) * f * f * f * o.wide, -f * o.long, f * f * o.out];
    const chain: number[] = [];
    [0, 0.34, 0.67].forEach((f, k) => {
      const [x, y, z] = along(f);
      chain.push(joint(o.top[0] + x * cos + z * sin, o.top[1] + y, o.top[2] - x * sin + z * cos, k ? chain[k - 1] : o.parent));
    });
    const thick = o.thick ?? 0.012;
    const made: Ring[] = Array.from({ length: rings }, (_, at) => {
      const f = at / (rings - 1);
      const [x, y, z] = along(f);
      // As wide as it is gathered at its top, widest half way down, and drawn in towards its end, which is gone
      // before it comes to a point.
      const girth = THREE.MathUtils.lerp(o.gathered ?? 0.86, 1.12, smooth(f, 0, 0.5)) * (1 - smooth(f, 0.6, 1.08) * 0.8);
      const k = Math.min(Math.floor(f / 0.335), 2);
      return [o.top[0] + x, o.top[1] + y, o.top[2] + z, o.wide * girth, Math.max(thick * (o.thick ? girth : 1 - f * 0.5), 0.002), chain[k], chain[Math.min(k + 1, 2)], k < 2 ? clamp((f - k * 0.335) / 0.335, 0, 1) : 0];
    });
    const keep = o.keep ?? 0.2;
    loft(made, 'y', (round, at) => ink(o.tone, o.alpha * (1 - smooth(at / (rings - 1), keep, 0.94)), (o.gain ?? 1) * (0.74 + 0.26 * Math.abs(round))), o.seg ?? 6, new THREE.Euler(0, o.faces, 0));
    drifting.push({ chain, phase: drifting.length * 1.37 + nth, stream: o.stream ?? 1, sway: o.sway ?? 1 });
    return chain;
  };

  // The cloth of its trunk: the warden's robe, a pirate's coat over a shirt.
  const cloth = elf ? mid : deepTone;
  const shirt = elf ? mid : light;
  /** Coat over shirt: the coat is open down the front, as wide as two hands at the belly and wider at the collar. */
  const coat: Paint = (round, at) => {
    const open = !elf && round > 0.86 - at * 0.012;
    return ink(open ? shirt : cloth, open ? 0.9 : 0.86, (open ? 0.95 : 1) * (0.78 + 0.22 * Math.abs(round)));
  };
  const belly = chief ? 1.22 : 1;
  loft(
    [
      ring(0, 0.84, -0.01, 0.11, 0.085, ROOT),
      ring(0, 0.94, 0, 0.16 * belly, 0.12 * belly, ROOT),
      ring(0, 1.04, 0.005 * belly, 0.152 * belly, 0.112 * belly * belly, ROOT, SPINE, 0.5),
      ring(0, 1.13, 0.004 * belly, 0.138 * belly, 0.1 * belly * belly, SPINE),
      ring(0, 1.25, 0.005, 0.162, 0.116, SPINE, CHEST, 0.5),
      ring(0, 1.37, 0.01, 0.188, 0.13, CHEST),
      ring(0, 1.47, 0.008, 0.2, 0.118, CHEST),
      ring(0, 1.525, 0.008, 0.13, 0.092, CHEST),
      ring(0, 1.565, 0.012, 0.052 * (chief ? 1.12 : 1), 0.054, CHEST, NECK, 0.5),
      ring(0, 1.61, 0.018, 0.047 * (chief ? 1.12 : 1), 0.05, NECK),
    ],
    'y',
    (round, at) => (at === 0 ? ink(cloth, 0.5, 0.8) : at > 7 ? ink(bright, 0.9, 0.82 + 0.18 * Math.abs(round)) : coat(round, at)),
    14,
  );

  // The head: a calm mask in front, and behind and above it whatever the kind wears on it.
  const cover = elf ? light : hatted || chief ? deepTone : mid;
  loft(
    [face(0, -0.1, 0.012, 0.034, 0.044), face(0, -0.072, 0.008, 0.064, 0.076), face(0, -0.025, 0.004, 0.08, 0.093), face(0, 0.03, 0, 0.085, 0.099), face(0, 0.082, -0.004, 0.074, 0.09), face(0, 0.118, -0.008, 0.03, 0.04)],
    'y',
    (round, at) => {
      // The mask: the front of the head from the chin to the brow, in the shadow of whatever is worn over it, so
      // that the eyes are the brightest thing about it.
      if (round > 0.42 && at < 4) return ink(mid, 0.96, 0.62 + 0.26 * smooth(round, 0.42, 1) - (at === 3 ? 0.12 : 0));
      // Above the brow and behind the ears: a helm, a hat's lining, a head cloth.
      return ink(at >= 3 || round < -0.2 ? cover : mid, 0.92, 0.8 + 0.2 * Math.abs(round));
    },
    14,
  );
  // The nose, a brow over each eye, and a mouth that is shut: no more of a face than that.
  loft([face(0, 0.012, 0.092, 0.013, 0.014), face(0, -0.012, 0.106, 0.016, 0.018), face(0, -0.03, 0.098, 0.012, 0.01)], 'y', plain(light, 0.96, 0.92), 5);
  for (const s of [-1, 1]) loft([face(s * 0.012, 0.028, 0.092, 0.006, 0.007), face(s * 0.036, 0.034, 0.086, 0.008, 0.008), face(s * 0.062, 0.026, 0.066, 0.005, 0.006)], 'x', plain(light, 0.96, 0.8), 5);
  loft([face(-0.022, -0.06, 0.081, 0.004, 0.004), face(0, -0.061, 0.088, 0.005, 0.005), face(0.022, -0.06, 0.081, 0.004, 0.004)], 'x', plain(deepTone, 0.96, 0.9), 4);

  // Two points of light for eyes: far brighter than the rest of it, bright enough to bloom.
  const spark = glow.clone().lerp(white, 0.75).multiplyScalar(4);
  for (const s of [-1, 1]) loft([face(s * 0.034, 0.024, 0.09, 0.005, 0.005), face(s * 0.034, 0.013, 0.099, 0.013, 0.011), face(s * 0.034, 0.002, 0.09, 0.005, 0.005)], 'y', () => ink(spark, 1), 8);

  // The arms. Its left is at +x: the shield or the stone; its right carries the weapon.
  const arms = [1, -1].map((side) => {
    const shoulder = joint(side * 0.2 * wide, 1.48 + LIFT, 0.005, CHEST);
    const elbow = joint(side * 0.235 * wide, 1.2 + LIFT, -0.01, shoulder);
    const hand = joint(side * 0.245 * wide, 0.94 + LIFT, 0.03, elbow);
    const girth = chief ? 1.12 : elf ? 0.9 : 1;
    const arm = (x: number, y: number, z: number, a: number, bone: number, other?: number, share?: number): Ring => [side * x * wide, y + LIFT, z, a * girth, a * girth, bone, other, share];
    loft(
      [arm(0.195, 1.5, 0.005, 0.06, CHEST, shoulder, 0.5), arm(0.215, 1.42, 0, 0.052, shoulder), arm(0.235, 1.2, -0.01, 0.042, shoulder, elbow, 0.5), arm(0.24, 1.1, 0, 0.043, elbow), arm(0.245, 0.97, 0.025, 0.033, elbow, hand, 0.4)],
      'y',
      plain(cloth, 0.84),
      8,
    );
    // The hand: a fist of light, closed round what it holds.
    const fist = (y: number, z: number, a: number): Ring => [side * 0.245 * wide, y + LIFT, z, a, a * 1.06, hand];
    loft([fist(0.96, 0.03, 0.026), fist(0.928, 0.04, 0.036), fist(0.88, 0.045, 0.037), fist(0.845, 0.045, 0.022)], 'y', plain(light, 0.93, 0.95), 8);
    if (elf) {
      // A sleeve that widens to the wrist and hangs open there.
      loft([arm(0.238, 1.16, -0.004, 0.047, elbow), arm(0.242, 1.07, -0.014, 0.058, elbow), arm(0.245, 0.99, -0.03, 0.068, elbow, hand, 0.3), arm(0.246, 0.93, -0.05, 0.064, elbow, hand, 0.3), arm(0.246, 0.87, -0.075, 0.04, elbow, hand, 0.3)], 'y', (round, at) => ink(mid, at === 4 ? 0.1 : at === 3 ? 0.6 : 0.82, 0.74 + 0.2 * Math.abs(round)), 10);
    } else {
      // A cuff turned back over the sleeve, deep on the captain.
      const turned = chief ? 1.24 : 0.92;
      loft([arm(0.241, 1.08 + (chief ? 0.05 : 0), 0.004, 0.048, elbow), arm(0.243, 1.06 + (chief ? 0.05 : 0), 0.008, 0.062 * turned, elbow), arm(0.245, 0.985, 0.022, 0.058 * turned, elbow, hand, 0.3), arm(0.245, 0.975, 0.024, 0.036, elbow, hand, 0.3)], 'y', plain(light, 0.9, 0.92), 8);
    }
    return { shoulder, elbow, hand, side };
  });
  const [left, right] = arms;

  // From the hips down: a tail of mist that thins away, under what is left of the clothes.
  strip({ top: [0, 0.9 + LIFT, -0.01], faces: Math.PI, wide: 0.105 * wide, thick: 0.085 * deep, long: 0.8, out: 0.2, parent: ROOT, tone: elf ? mid : deepTone, alpha: 0.72, keep: 0.05, gain: 0.85, stream: 1.25, seg: 8 });

  if (elf) {
    // The robe: eight strips round the hips, long behind and at the sides, each fraying to its own length.
    const lengths = [0.86, 0.74, 0.92, 0.98, 1.04, 0.96, 0.9, 0.76];
    lengths.forEach((long, k) => {
      const turn = ((k + 0.5) / lengths.length) * Math.PI * 2;
      strip({ top: [Math.sin(turn) * 0.125 * wide, 1.07 + LIFT, Math.cos(turn) * 0.092 * deep], faces: turn, wide: 0.092, long, out: 0.16 + 0.1 * Math.abs(Math.sin(turn)), hook: k % 2 ? 0.5 : -0.4, parent: ROOT, tone: k % 2 ? deepTone : mid, alpha: 0.84, keep: 0.25, gain: k % 2 ? 1.2 : 1 });
    });
    // The tabard over it in front, belted, with the watch's leaf on it; and the belt.
    strip({ top: [0, 1.1 + LIFT, 0.118 * deep], faces: 0, wide: 0.075, long: 0.74, out: 0.07, parent: ROOT, tone: light, alpha: 0.9, keep: 0.45, sway: 0.6 });
    loft([ring(0, 1.085, 0.004, 0.146, 0.108, SPINE), ring(0, 1.105, 0.004, 0.156, 0.117, SPINE), ring(0, 1.135, 0.004, 0.156, 0.117, SPINE), ring(0, 1.155, 0.004, 0.146, 0.108, SPINE)], 'y', plain(deepTone, 0.94), 14);
    loft([ring(0, 1.15, 0.118, 0.026, 0.012, SPINE), ring(0, 1.12, 0.126, 0.034, 0.014, SPINE), ring(0, 1.09, 0.118, 0.012, 0.01, SPINE)], 'y', plain(bright, 0.95), 6);

    // The breastplate: leaves laid over each other like scales, each a shade apart from the next and darker
    // where the row above lies over it.
    const rows: [y: number, across: number, depth: number, count: number][] = [[1.475, 0.15, 0.118, 4], [1.405, 0.165, 0.128, 5], [1.335, 0.16, 0.126, 4], [1.265, 0.15, 0.117, 5], [1.2, 0.135, 0.107, 4]];
    rows.forEach(([y, across, depth, count], row) => {
      for (let k = 0; k < count; k++) {
        const x = ((k + 0.5) / count - 0.5) * 2 * across * 0.84;
        const round = Math.asin(clamp(x / across, -0.95, 0.95));
        const z = depth * Math.cos(round) + 0.012;
        const bone = row < 3 ? CHEST : SPINE;
        loft(
          [ring(x, y + 0.012, z - 0.006, 0.014, 0.008, bone), ring(x, y - 0.022, z + 0.006, 0.037, 0.011, bone), ring(x, y - 0.062, z + 0.012, 0.027, 0.009, bone), ring(x, y - 0.102, z + 0.016, 0.003, 0.004, bone)],
          'y',
          (_, at) => ink((row + k) % 2 ? light : bright, 0.95, at === 0 ? 0.62 : at === 3 ? 1.06 : 0.92),
          6,
          new THREE.Euler(0, round * 0.9, 0),
        );
      }
    });
    // A gorget round the neck, and two leaves over each shoulder.
    loft([ring(0, 1.5, 0.008, 0.112, 0.088, CHEST), ring(0, 1.545, 0.01, 0.086, 0.078, CHEST), ring(0, 1.575, 0.012, 0.068, 0.068, CHEST)], 'y', plain(light, 0.94, 0.9), 12);
    for (const s of [-1, 1]) {
      const shoulder = (s > 0 ? left : right).shoulder;
      loft([ring(s * 0.115, 1.5, 0.005, 0.085, 0.03, CHEST), ring(s * 0.2, 1.512, 0.005, 0.1, 0.04, CHEST, shoulder, 0.5), ring(s * 0.275, 1.48, 0.005, 0.072, 0.032, shoulder), ring(s * 0.325, 1.415, 0.005, 0.008, 0.006, shoulder)], 'x', (_, at) => ink(bright, 0.95, at === 0 ? 0.7 : 1), 8);
      loft([ring(s * 0.19, 1.465, 0.005, 0.07, 0.024, shoulder), ring(s * 0.262, 1.445, 0.005, 0.08, 0.03, shoulder), ring(s * 0.305, 1.385, 0.005, 0.055, 0.022, shoulder), ring(s * 0.33, 1.315, 0.005, 0.006, 0.005, shoulder)], 'x', (_, at) => ink(light, 0.95, at === 0 ? 0.62 : 0.95), 8);
    }

    // The helm: a dome drawn up to a point, a band over the brow, a guard down each cheek and one down the nose,
    // and a tall crest like a leaf swept back.
    loft([face(0, 0.026, -0.004, 0.093, 0.107), face(0, 0.07, -0.006, 0.088, 0.103), face(0, 0.118, -0.012, 0.062, 0.08), face(0, 0.158, -0.022, 0.022, 0.034)], 'y', (round, at) => ink(light, 0.96, (at === 0 ? 0.72 : 1) * (0.82 + 0.18 * Math.abs(round))), 14);
    loft([face(0, 0.034, -0.002, 0.097, 0.111), face(0, 0.05, -0.002, 0.099, 0.113), face(0, 0.066, -0.004, 0.094, 0.109)], 'y', plain(bright, 0.96), 14);
    loft([face(0, 0.05, 0.106, 0.011, 0.01), face(0, 0.0, 0.118, 0.009, 0.008), face(0, -0.036, 0.112, 0.006, 0.006)], 'y', plain(bright, 0.96), 5);
    for (const s of [-1, 1]) {
      loft([face(s * 0.074, 0.04, 0.05, 0.016, 0.04), face(s * 0.076, -0.02, 0.058, 0.014, 0.036), face(s * 0.064, -0.07, 0.06, 0.011, 0.024), face(s * 0.05, -0.102, 0.056, 0.004, 0.006)], 'y', (_, at) => ink(light, 0.96, at === 0 ? 0.75 : 1), 6);
      // A long ear that comes out under the helm's rim and points back and up.
      loft([face(s * 0.078, 0.0, -0.01, 0.034, 0.03), face(s * 0.118, 0.03, -0.05, 0.024, 0.022), face(s * 0.158, 0.085, -0.12, 0.004, 0.004)], 'x', plain(bright, 0.93, 0.9), 6);
      // A small wing of the helm over each temple.
      loft([face(s * 0.09, 0.06, 0.0, 0.03, 0.012), face(s * 0.112, 0.1, -0.05, 0.022, 0.009), face(s * 0.124, 0.15, -0.12, 0.003, 0.003)], 'x', plain(bright, 0.95), 5);
    }
    loft([face(0, 0.092, 0.092, 0.008, 0.016), face(0, 0.168, 0.05, 0.011, 0.05), face(0, 0.225, -0.03, 0.012, 0.082), face(0, 0.24, -0.12, 0.011, 0.07), face(0, 0.2, -0.21, 0.008, 0.036), face(0, 0.13, -0.275, 0.003, 0.006)], 'z', (round, at) => ink(round > 0.3 ? bright : light, 0.95, 0.85 + at * 0.03), 6);

    // The cloak: gathered at the neck under a hood thrown back, and three lengths from there that lie over each
    // other down the back and part into tatters.
    loft([ring(0, 1.535, -0.075, 0.105, 0.05, CHEST), ring(0, 1.5, -0.105, 0.14, 0.075, CHEST), ring(0, 1.43, -0.125, 0.115, 0.07, CHEST), ring(0, 1.36, -0.12, 0.05, 0.03, CHEST)], 'y', (round, at) => ink(deepTone, 0.9, (at === 1 ? 1.25 : 0.95) * (0.75 + 0.25 * Math.abs(round))), 10);
    loft([ring(-0.2, 1.51, -0.03, 0.06, 0.03, CHEST), ring(-0.1, 1.525, -0.07, 0.08, 0.036, CHEST), ring(0.1, 1.525, -0.07, 0.08, 0.036, CHEST), ring(0.2, 1.51, -0.03, 0.06, 0.03, CHEST)], 'x', plain(deepTone, 0.9, 1.15), 8);
    [-1, 0, 1].forEach((s) => {
      strip({ top: [s * 0.1 * wide, (s ? 1.47 : 1.5) + LIFT, (s ? -0.085 : -0.11) * deep], faces: Math.PI - s * 0.3, wide: s ? 0.125 : 0.15, gathered: 0.5, long: 1.06 + (s ? 0 : 0.16), out: 0.22, hook: s * 0.5, parent: CHEST, tone: deepTone, alpha: 0.88, keep: 0.4, gain: s ? 0.92 : 1.1, stream: 1.1 });
    });

    // The shield on its left forearm: a long leaf with a rib down its middle. It lies along the hanging arm here
    // and stands upright before the body once the arm is brought up and across.
    const shield = (z: number, thick: number, across: number): Ring => [left.side * (0.245 * wide + 0.08 + thick * 0.4), 1.09 + LIFT, z, thick, across, left.elbow];
    loft([shield(-0.46, 0.004, 0.004), shield(-0.34, 0.012, 0.085), shield(-0.16, 0.02, 0.165), shield(0.03, 0.024, 0.2), shield(0.2, 0.02, 0.165), shield(0.33, 0.013, 0.09), shield(0.42, 0.004, 0.004)], 'z', (round, at) => ink(Math.abs(round) > 0.82 ? bright : light, 0.95, at === 3 ? 1 : 0.86), 10);
    loft([[left.side * (0.245 * wide + 0.115), 1.09 + LIFT, -0.4, 0.009, 0.012, left.elbow], [left.side * (0.245 * wide + 0.125), 1.09 + LIFT, 0.02, 0.012, 0.02, left.elbow], [left.side * (0.245 * wide + 0.115), 1.09 + LIFT, 0.37, 0.008, 0.01, left.elbow]], 'z', plain(bright, 0.96, 1.08), 5);
    // The two straps that hold it to the arm.
    for (const y of [1.16, 1.0]) loft([[left.side * (0.245 * wide + 0.02), y + LIFT, 0.0, 0.05, 0.016, left.elbow], [left.side * (0.245 * wide + 0.085), y + LIFT, 0.0, 0.04, 0.014, left.elbow]], 'x', plain(deepTone, 0.94), 6);
  } else {
    // A pirate's coat: two long tails behind, a skirt at each side and one each side of the open front.
    const skirts: [turn: number, width: number, long: number][] = [[0.52, 0.085, 0.62], [1.3, 0.1, 0.7], [2.25, 0.105, 0.86], [2.9, 0.085, 0.94], [-2.9, 0.085, 0.9], [-2.25, 0.105, 0.84], [-1.3, 0.1, 0.72], [-0.52, 0.085, 0.6]];
    const longer = chief ? 1.16 : 1;
    skirts.forEach(([turn, width, long], k) => {
      strip({ top: [Math.sin(turn) * 0.142 * wide * belly, 1.05 + LIFT, Math.cos(turn) * 0.104 * deep * belly], faces: turn, wide: width * (chief ? 1.25 : 1), long: long * longer, out: 0.13 + 0.07 * Math.abs(Math.sin(turn)), hook: k % 2 ? 0.45 : -0.35, parent: ROOT, tone: deepTone, alpha: 0.88, keep: 0.34, gain: k % 2 ? 0.9 : 1.04 });
    });
    // The coat's two fronts down the chest, turned back as lapels.
    for (const s of [-1, 1]) {
      loft([ring(s * 0.07, 1.51, 0.085, 0.03, 0.014, CHEST), ring(s * 0.1, 1.42, 0.118, 0.046, 0.016, CHEST), ring(s * 0.108, 1.3, 0.118, 0.036, 0.014, CHEST, SPINE, 0.5), ring(s * 0.118 * belly, 1.14, 0.1 * belly * belly, 0.03, 0.012, SPINE), ring(s * 0.126 * belly, 1.0, 0.112 * belly * belly, 0.026, 0.012, ROOT)], 'y', (round, at) => ink(mid, 0.93, (at === 1 ? 1.1 : 0.94) * (0.8 + 0.2 * Math.abs(round))), 6);
      // Three buttons down each front.
      for (const y of [1.38, 1.27, 1.16]) loft([ring(s * 0.118, y + 0.012, 0.134 + (y < 1.2 ? 0.01 * belly : 0), 0.003, 0.003, y > 1.3 ? CHEST : SPINE), ring(s * 0.118, y, 0.14 + (y < 1.2 ? 0.01 * belly : 0), 0.011, 0.007, y > 1.3 ? CHEST : SPINE), ring(s * 0.118, y - 0.012, 0.134 + (y < 1.2 ? 0.01 * belly : 0), 0.003, 0.003, y > 1.3 ? CHEST : SPINE)], 'y', plain(bright, 0.96, 1.1), 5);
    }
    // A sash round the waist with its end hanging at the left hip, and a strap across the chest.
    loft([ring(0, 1.03, 0.005 * belly, 0.156 * belly, 0.118 * belly * belly, ROOT, SPINE, 0.5), ring(0, 1.06, 0.005 * belly, 0.164 * belly, 0.126 * belly * belly, ROOT, SPINE, 0.5), ring(0, 1.105, 0.004 * belly, 0.158 * belly, 0.12 * belly * belly, SPINE), ring(0, 1.13, 0.004 * belly, 0.148 * belly, 0.11 * belly * belly, SPINE)], 'y', plain(light, 0.94, 0.95), 14);
    strip({ top: [0.13 * wide * belly, 1.05 + LIFT, 0.075 * deep * belly], faces: 0.9, wide: 0.04, long: 0.42, out: 0.06, hook: 0.6, parent: ROOT, tone: light, alpha: 0.92, keep: 0.5, sway: 1.4 });
    loft([ring(0.15, 1.5, 0.07, 0.03, 0.012, CHEST), ring(0.07, 1.38, 0.132, 0.03, 0.012, CHEST), ring(-0.04, 1.24, 0.122, 0.03, 0.012, SPINE, CHEST, 0.5), ring(-0.128 * belly, 1.11, 0.062 * belly * belly, 0.03, 0.012, SPINE)], 'y', plain(dark, 0.95, 1.3), 6);
    // The collar stands up behind the neck.
    loft([ring(0, 1.5, -0.02, 0.1, 0.07, CHEST), ring(0, 1.55, -0.026, 0.074, 0.062, CHEST), ring(0, 1.585, -0.034, 0.07, 0.058, CHEST)], 'y', (round, at) => ink(deepTone, round > 0.2 ? 0.0 : 0.9, at === 2 ? 1.15 : 0.9), 12);

    if (chief) {
      // The great hat: a wide brim worn tipped back, so that the face under it can be seen, and pinned up on the
      // left; a tall crown with a band; a plume swept back from where the brim is pinned.
      loft([face(0, 0.07, -0.004, 0.09, 0.104), face(0, 0.064, -0.004, 0.25, 0.265), face(0, 0.082, -0.004, 0.242, 0.257), face(0, 0.09, -0.004, 0.09, 0.104)], 'y', (round, at) => ink(at === 1 || at === 2 ? deepTone : dark, 0.95, at === 2 ? 1.3 : 0.9 + 0.1 * Math.abs(round)), 18, new THREE.Euler(-0.16, 0, -0.07));
      {
        const flap = [[-0.19, 0.08, 0.17, 0.004, 0.004], [-0.1, 0.13, 0.215, 0.014, 0.06], [0, 0.145, 0.23, 0.016, 0.075], [0.1, 0.13, 0.215, 0.014, 0.06], [0.19, 0.08, 0.17, 0.004, 0.004]].map(([x, y, z, thick, high]) => face(x, y, z, thick, high));
        const laid = new THREE.Euler(0, Math.PI / 2 - 0.25, 0);
        loft(about(flap, HEAD_AT, laid), 'x', (round, k) => ink(round > 0.5 ? light : deepTone, 0.95, k === 2 ? 1.15 : 0.95), 6, laid);
      }
      loft([face(0, 0.078, -0.004, 0.096, 0.11), face(0, 0.13, -0.006, 0.1, 0.112), face(0, 0.2, -0.01, 0.092, 0.104), face(0, 0.232, -0.012, 0.05, 0.06)], 'y', (round, at) => ink(deepTone, 0.95, (at === 0 ? 0.8 : 1.15) * (0.8 + 0.2 * Math.abs(round))), 14);
      loft([face(0, 0.092, -0.004, 0.102, 0.116), face(0, 0.108, -0.005, 0.104, 0.118), face(0, 0.124, -0.006, 0.102, 0.116)], 'y', plain(bright, 0.95), 14);
      const plume = [joint(0.08 * build.head, HEAD_AT[1] + 0.13 * build.head, HEAD_AT[2] + 0.07 * build.head, HEAD)];
      plume.push(joint(0.13 * build.head, HEAD_AT[1] + 0.24 * build.head, HEAD_AT[2] - 0.08 * build.head, plume[0]));
      const feather = (x: number, y: number, z: number, a: number, b: number, k: number, share = 0): Ring => [x * build.head, HEAD_AT[1] + y * build.head, HEAD_AT[2] + z * build.head, a, b, plume[k], plume[1], share];
      loft([feather(0.08, 0.1, 0.1, 0.012, 0.014, 0), feather(0.1, 0.19, 0.07, 0.04, 0.05, 0, 0.4), feather(0.13, 0.26, -0.04, 0.05, 0.07, 1), feather(0.165, 0.27, -0.19, 0.045, 0.062, 1), feather(0.2, 0.22, -0.34, 0.03, 0.04, 1), feather(0.23, 0.12, -0.44, 0.004, 0.006, 1)], 'z', (round, at) => ink(bright, at > 3 ? 0.55 : 0.9, 0.86 + 0.14 * round), 7);
      drifting.push({ chain: plume, phase: 4.2 + nth, stream: 0.5, sway: 0.7 });
      // A beard of mist from the chin to the chest.
      // It grows from under the mouth and along the jaw, and hangs out over the chest in two lengths that sway.
      loft([face(0, -0.066, 0.03, 0.074, 0.078), face(0, -0.092, 0.036, 0.074, 0.08), face(0, -0.125, 0.05, 0.05, 0.058)], 'y', (round, at) => ink(light, round > -0.15 ? (at === 0 ? 0.5 : 0.93) : 0, 0.82 + 0.18 * round), 12);
      const beard = [joint(0, HEAD_AT[1] - 0.1 * build.head, HEAD_AT[2] + 0.07 * build.head, HEAD)];
      beard.push(joint(0, HEAD_AT[1] - 0.24 * build.head, HEAD_AT[2] + 0.15 * build.head, beard[0]));
      const tuft = (y: number, z: number, a: number, b: number, k: number, share = 0): Ring => [0, HEAD_AT[1] + y * build.head, HEAD_AT[2] + z * build.head, a * build.head, b * build.head, beard[k], beard[1], share];
      loft([tuft(-0.085, 0.07, 0.05, 0.04, 0), tuft(-0.15, 0.105, 0.07, 0.05, 0, 0.4), tuft(-0.24, 0.15, 0.062, 0.042, 1), tuft(-0.33, 0.175, 0.04, 0.028, 1), tuft(-0.41, 0.185, 0.008, 0.008, 1)], 'y', (round, at) => ink(light, at > 2 ? 0.8 - (at - 2) * 0.35 : 0.93, 0.8 + 0.2 * round), 9);
      drifting.push({ chain: beard, phase: 2.6 + nth, stream: -0.5, sway: 0.6 });
      for (const s of [-1, 1]) loft([face(s * 0.006, -0.045, 0.094, 0.012, 0.012), face(s * 0.04, -0.052, 0.086, 0.013, 0.012), face(s * 0.072, -0.075, 0.066, 0.004, 0.005)], 'x', plain(bright, 0.95), 6);
      // A fringed board on each shoulder.
      for (const s of [-1, 1]) loft([ring(s * 0.13, 1.5, 0.005, 0.07, 0.022, CHEST), ring(s * 0.2, 1.51, 0.005, 0.082, 0.028, CHEST), ring(s * 0.25, 1.49, 0.005, 0.08, 0.034, CHEST), ring(s * 0.262, 1.44, 0.005, 0.07, 0.012, CHEST)], 'x', (_, at) => ink(at === 3 ? light : bright, at === 3 ? 0.7 : 0.95, at === 3 ? 0.8 : 1), 8);
    } else if (hatted) {
      // A three-cornered hat: a low crown on a brim, and the brim's three sides turned up against it.
      loft([face(0, 0.072, -0.004, 0.09, 0.104), face(0, 0.066, -0.004, 0.172, 0.19), face(0, 0.08, -0.004, 0.166, 0.184), face(0, 0.088, -0.004, 0.09, 0.104)], 'y', plain(dark, 0.95, 1.2), 14);
      loft([face(0, 0.08, -0.004, 0.094, 0.108), face(0, 0.13, -0.006, 0.09, 0.104), face(0, 0.168, -0.008, 0.05, 0.062)], 'y', (round, at) => ink(deepTone, 0.95, (at === 0 ? 0.8 : 1.1) * (0.8 + 0.2 * Math.abs(round))), 12);
      for (const turn of [Math.PI / 3, Math.PI, -Math.PI / 3]) {
        // Each side is a long low leaf that stands against the crown; they meet in the hat's three corners. It is
        // laid out before the head and turned about the head's middle to its side.
        const flap = [[-0.2, 0.074, 0.105, 0.004, 0.004], [-0.11, 0.108, 0.132, 0.012, 0.04], [0, 0.118, 0.146, 0.014, 0.05], [0.11, 0.108, 0.132, 0.012, 0.04], [0.2, 0.074, 0.105, 0.004, 0.004]].map(([x, y, z, thick, high]) => face(x, y, z, thick, high));
        const laid = new THREE.Euler(0, turn, 0);
        loft(about(flap, HEAD_AT, laid), 'x', (round, k) => ink(round > 0.55 ? bright : deepTone, 0.95, k === 2 ? 1.1 : 0.95), 6, laid);
      }
    } else {
      // A head cloth tied behind, with its two ends hanging.
      loft([face(0, 0.02, -0.006, 0.09, 0.104), face(0, 0.07, -0.008, 0.086, 0.1), face(0, 0.112, -0.012, 0.062, 0.078), face(0, 0.132, -0.016, 0.02, 0.03)], 'y', (round, at) => ink(light, 0.95, (at === 0 ? 1.12 : 0.92) * (0.8 + 0.2 * Math.abs(round))), 14);
      loft([face(0.03, 0.03, -0.1, 0.02, 0.02), face(0.035, 0.022, -0.122, 0.028, 0.024), face(0.03, 0.012, -0.14, 0.016, 0.016)], 'z', plain(bright, 0.95), 6);
      // A ring in the left ear.
      loft([face(0.09, -0.028, -0.008, 0.004, 0.004), face(0.094, -0.042, -0.008, 0.012, 0.013), face(0.09, -0.056, -0.008, 0.004, 0.004)], 'y', plain(bright, 0.97, 1.3), 6);
      for (const s of [-1, 1]) strip({ top: [(0.03 + s * 0.018) * build.head, HEAD_AT[1] + 0.012 * build.head, HEAD_AT[2] - 0.13 * build.head], faces: Math.PI + s * 0.5, wide: 0.022, long: 0.26 + s * 0.05, out: 0.08, hook: s, parent: HEAD, tone: light, alpha: 0.92, keep: 0.6, sway: 1.5, stream: 0.7 });
    }
    // The coat's shoulders are rounded over the tops of the arms; the captain's carry his boards instead.
    if (!chief) for (const s of [-1, 1]) loft([ring(s * 0.11, 1.5, 0.005, 0.085, 0.028, CHEST), ring(s * 0.19, 1.498, 0.005, 0.078, 0.046, CHEST, (s > 0 ? left : right).shoulder, 0.5), ring(s * 0.248, 1.46, 0.005, 0.064, 0.05, (s > 0 ? left : right).shoulder), ring(s * 0.272, 1.4, 0.005, 0.03, 0.03, (s > 0 ? left : right).shoulder)], 'x', plain(deepTone, 0.9, 1.12), 8);
    // A human's small ears.
    for (const s of [-1, 1]) loft([face(s * 0.076, -0.005, -0.004, 0.016, 0.022), face(s * 0.092, 0.0, -0.012, 0.012, 0.018), face(s * 0.098, 0.004, -0.02, 0.003, 0.005)], 'x', plain(mid, 0.94, 0.9), 6);
    if (!chief) {
      // Hair tied in a short tail at the nape.
      strip({ top: [0, HEAD_AT[1] - 0.04 * build.head, HEAD_AT[2] - 0.09 * build.head], faces: Math.PI, wide: 0.03, thick: 0.022, long: 0.2, out: 0.05, parent: HEAD, tone: mid, alpha: 0.9, keep: 0.5, sway: 1.2, stream: 0.6, seg: 6 });
    }
  }

  const { body, bones } = finish(false);
  // The skin's colours get their fourth number: how much of the light is there at each point.
  const skin = body.geometry;
  const colours = skin.getAttribute('color');
  if (alphas.length !== colours.count) throw new Error(`wraith: ${colours.count} points and ${alphas.length} shares of light`);
  const lightOf = new Float32Array(colours.count * 4);
  for (let i = 0; i < colours.count; i++) lightOf.set([colours.getX(i), colours.getY(i), colours.getZ(i), alphas[i]], i * 4);
  skin.setAttribute('color', new THREE.BufferAttribute(lightOf, 4));
  (body.material as THREE.Material).dispose();
  twice(body, lights);

  // What it carries hangs in its right hand and is turned by hand every frame.
  const carried = new THREE.Group();
  bones[right.hand].add(carried);
  carried.position.set(0, -0.085, 0.045);
  let weapon: THREE.Mesh;
  if (elf) {
    // A spear taller than its bearer: a slim shaft, a long leaf of a blade with two small wings under it, a shod butt.
    const blade = new THREE.OctahedronGeometry(1, 0).scale(0.04, 0.16, 0.012).translate(0, 1.12, 0);
    const wings = new THREE.OctahedronGeometry(1, 0).scale(0.07, 0.026, 0.01).translate(0, 0.985, 0);
    weapon = twice(
      new THREE.Mesh(
        mergeGeometries([
          toned(new THREE.CylinderGeometry(0.013, 0.015, 1.82, 6).translate(0, 0.06, 0), light, 0.95),
          toned(blade, bright, 0.97),
          toned(wings, bright, 0.97),
          toned(new THREE.CylinderGeometry(0.02, 0.022, 0.07, 6).translate(0, 0.975, 0), bright, 0.97),
          toned(new THREE.ConeGeometry(0.02, 0.1, 6).rotateX(Math.PI).translate(0, -0.9, 0), bright, 0.97),
        ]),
      ),
      lights,
    );
  } else {
    // The cutlass the living carry (src/arms.ts), in its own light: its blade runs out of the fist, edge leading.
    const [steel, fittings, grip] = saber().map((part) => part.geometry);
    weapon = twice(new THREE.Mesh(mergeGeometries([toned(steel, bright, 0.97), toned(fittings, light, 0.97), toned(grip, deepTone, 0.97)])), lights);
    weapon.rotation.set(-Math.PI / 2, Math.PI / 2, 0);
    weapon.scale.setScalar(chief ? 1.22 : 1.04);
  }
  // Drawn after the skins: what of it lies behind a body is then hidden by it, from whichever side it is seen.
  weapon.renderOrder = 1;
  const held = new THREE.Group();
  held.add(weapon);
  carried.add(held);

  // The captain's stone lies in his left hand: a rough crystal, its own light, and a glow round it.
  let stone: THREE.Group | null = null;
  let halo: THREE.Sprite | null = null;
  if (chief) {
    const warm = new THREE.Color(look.stone ?? '#ffb060');
    stone = new THREE.Group();
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.058, 0).scale(0.78, 1.3, 0.78), new THREE.MeshBasicMaterial({ color: warm.clone().lerp(white, 0.15).multiplyScalar(1.9) }));
    stone.add(crystal);
    halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: warm, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    // The glow is no part of the turning stone: it hangs on the hand beside it.
    halo.position.copy(stone.position.set(0, -0.14, 0.07));
    bones[left.hand].add(halo);
    bones[left.hand].add(stone);
    // Where the stone is, as the eye sees it, is told to the skin's light just before each picture.
    const seen = new THREE.Vector3();
    const told = body.onBeforeRender;
    body.onBeforeRender = function (renderer, scene, camera, ...rest): void {
      told.call(this, renderer, scene, camera, ...rest);
      seen.setFromMatrixPosition(stone!.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      lights.uStone.value.set(seen.x, seen.y, seen.z, lights.uStone.value.w);
    };
  }

  const figure = new THREE.Group();
  figure.add(body);
  figure.scale.setScalar((look.size ?? 1) * build.tall);
  const group = new THREE.Group();
  group.add(figure);

  const rootAt = bones[ROOT].position.clone();
  const turned = new THREE.Quaternion();
  const wanted = new THREE.Quaternion();
  const pitch = new THREE.Euler();
  /** The way the right hand is turned against the figure, from the hips down the arm. */
  const handTurn = (): THREE.Quaternion => {
    turned.copy(bones[ROOT].quaternion);
    for (const k of [SPINE, CHEST, right.shoulder, right.elbow, right.hand]) turned.multiply(bones[k].quaternion);
    return turned;
  };
  let pace = 0;
  let last = 0;
  return {
    group,
    // It hangs in the air and goes by itself: whoever moves it need neither bob it nor hop it at its prey.
    strides: true,
    lunges: true,
    pose(time, { moving, attack, hurt, speed }) {
      const step = clamp(time - last, 0, 0.1);
      last = time;
      pace += ((moving ? speed ?? 1.1 : 0) - pace) * Math.min(step * 5, 1);
      const t = time + nth * 1.7;
      const going = smooth(pace, 0.05, 0.7);
      const lean = Math.min(pace / 4.5, 1);
      // A blow in three parts: it gathers, it lands, it comes back.
      const [gather, land, back] = chief ? [between(attack, 0.34, 0.56), between(attack, 0.56, 0.7), between(attack, 0.78, 1)] : [between(attack, 0, 0.36), between(attack, 0.36, 0.52), between(attack, 0.66, 1)];
      const drawn = gather * (1 - land);
      const struck = land * (1 - back);
      /** Only the captain: the stone held up before the blow, and let sink as the blade goes back. */
      const raised = chief ? between(attack, 0, 0.26) * (1 - between(attack, 0.5, 0.78)) : 0;
      // Struck, it gutters: its light shrinks and stutters, and it is thrown back.
      const life = (1 - hurt * 0.4) * (hurt > 0.15 && Math.sin(t * 57) > 0.2 ? 0.5 : 1);
      lights.uLife.value = life * (0.96 + 0.04 * Math.sin(t * 2.3));

      const reach = elf ? 0.22 : chief ? 0.2 : 0.16;
      bones[ROOT].position.set(rootAt.x + Math.sin(t * 0.7) * 0.03 * (1 - going), rootAt.y + Math.sin(t * 1.3) * 0.05 + lean * 0.04 - struck * 0.05 + raised * 0.06, rootAt.z - drawn * 0.1 + struck * reach - hurt * 0.2);
      bones[ROOT].rotation.set(lean * 0.3 + struck * 0.16 - drawn * 0.06 - hurt * 0.2, Math.sin(t * 0.45) * 0.08 * (1 - going), Math.sin(t * 0.9) * 0.025);
      // The trunk winds up against the blow and goes with it: the right shoulder back, then forward.
      const wind = elf ? struck * 0.38 - drawn * 0.3 : struck * 0.55 - drawn * 0.5;
      bones[SPINE].rotation.set(struck * 0.14 - raised * 0.1 - hurt * 0.12, wind * 0.6, 0);
      bones[CHEST].rotation.set(lean * 0.05 + struck * 0.1 - raised * 0.12, wind * 0.6, 0);
      const glance = Math.sin(t * 0.5) * 0.38 * (1 - going) * (1 - Math.min(attack * 4, 1));
      bones[NECK].rotation.set(-lean * 0.18 + raised * 0.25 - struck * 0.12 + hurt * 0.25, glance * 0.5 - wind * 0.5, 0);
      bones[HEAD].rotation.set(-lean * 0.12 + Math.sin(t * 0.8) * 0.03, glance * 0.5 - wind * 0.4, Math.sin(t * 0.37) * 0.04);

      // Whatever trails: it sways where it hangs and streams back the faster the wraith goes.
      for (const { chain, phase, stream, sway } of drifting) {
        chain.forEach((bone, k) => {
          const loose = 0.4 + k * 0.4;
          bones[bone].rotation.set(
            lean * stream * (0.26 + k * 0.2) + Math.sin(t * 1.1 + phase + k * 0.9) * 0.07 * sway * loose - struck * 0.12 * loose + hurt * 0.2 * loose,
            0,
            Math.sin(t * 0.83 + phase * 1.3 + k * 1.1) * 0.06 * sway * loose,
          );
        });
      }

      if (elf) {
        // The shield stands before its left side; the spear stands upright in its right hand. To strike it levels
        // the spear behind the shield, drives it forward as the shield swings clear, and draws it back.
        bones[left.shoulder].rotation.set(-0.32 - drawn * 0.3 + struck * 0.15 + Math.sin(t * 0.9) * 0.02, -0.5 - drawn * 0.6 + struck * 0.55, 0.12 + struck * 0.2);
        bones[left.elbow].rotation.set(-1.3 + drawn * 0.1 + struck * 0.3, 0, 0);
        bones[left.hand].rotation.set(0, 0, 0);
        const level = between(attack, 0, 0.22) * (1 - between(attack, 0.72, 1));
        bones[right.shoulder].rotation.set(THREE.MathUtils.lerp(-0.2 + Math.sin(t * 1.3) * 0.015, 0.75, drawn) - struck * 1.25 * (1 - drawn), 0, -0.12 - level * 0.1);
        bones[right.elbow].rotation.set(THREE.MathUtils.lerp(-0.5, -1.75, drawn) + struck * 0.25, 0, 0);
        bones[right.hand].rotation.set(0, 0, 0);
        // The spear keeps to the way it is meant to point, whatever the arm does: upright, or level at its prey.
        pitch.set(THREE.MathUtils.lerp(0.05 + lean * 0.12, Math.PI / 2 - 0.04 + struck * 0.06, level), level * -0.06, 0);
        carried.quaternion.copy(handTurn()).invert().multiply(wanted.setFromEuler(pitch));
        held.position.set(0, -level * 0.3, 0);
      } else {
        // The cutlass is carried low before it, point up. To strike it goes back over the right shoulder and
        // comes down across the body. The captain first holds the stone up, and its light swells.
        const guard = Math.sin(t * 1.1) * 0.03;
        bones[right.shoulder].rotation.set(THREE.MathUtils.lerp(THREE.MathUtils.lerp(-0.25 + guard, -2.55, drawn), -0.7, struck), 0.15 - drawn * 0.35 + struck * 0.75, -0.1 - drawn * 0.25);
        bones[right.elbow].rotation.set(THREE.MathUtils.lerp(THREE.MathUtils.lerp(-0.95, -1.5, drawn), -0.3, struck), 0, 0);
        bones[right.hand].rotation.set(THREE.MathUtils.lerp(0.35, -0.2, drawn) + struck * 0.75, 0, 0);
        carried.quaternion.identity();
        if (chief) {
          bones[left.shoulder].rotation.set(THREE.MathUtils.lerp(-0.4 + Math.sin(t * 0.9) * 0.03, -2.7, raised), -0.5 * (1 - raised), 0.1 + raised * 0.2);
          bones[left.elbow].rotation.set(THREE.MathUtils.lerp(-1.35, -0.35, raised), 0, 0);
        } else {
          // The free hand is held out for balance and thrown back with the blow.
          bones[left.shoulder].rotation.set(-0.2 - drawn * 0.5 + struck * 0.7 + Math.sin(t * 1.0 + 1) * 0.03, -0.3, 0.2 + drawn * 0.25);
          bones[left.elbow].rotation.set(-0.7 - drawn * 0.3 + struck * 0.4, 0, 0);
        }
        bones[left.hand].rotation.set(0, 0, 0);
      }
      if (stone && halo) {
        // The stone beats slowly, flares when it is held up, and dims when its bearer is struck.
        const beat = 0.75 + 0.25 * Math.sin(t * 2.1) + raised * 1.6;
        lights.uStone.value.w = beat * life;
        stone.rotation.set(t * 0.4, t * 0.7, 0);
        halo.scale.setScalar(0.5 + 0.06 * Math.sin(t * 2.1) + raised * 0.75);
        halo.material.opacity = (0.7 + 0.15 * Math.sin(t * 2.1)) * life;
      }
    },
  };
}
