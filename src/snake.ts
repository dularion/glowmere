import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beast } from './beasts.ts';
import { skinOver, type Joint, type Ring } from './loft.ts';

export interface SnakeLook {
  back: string;
  belly: string;
  /** The bands or diamonds along its back. */
  mark: string;
  eyes: string;
  /** A hood behind the head that spreads when it rears up to strike: the great one has it. */
  hood?: boolean;
  size?: number;
}

const { smoothstep, lerp, clamp } = THREE.MathUtils;

/** How many snakes there are so far: no two lie in the same curves or move in time with each other. */
let snakes = 0;

/** At size 1: its length from nose to tail tip, the skull's share of it, and the links of its spine behind the skull. */
const LONG = 4.2, SKULL = 0.42, LINKS = 44, LINK = (LONG - SKULL) / LINKS;
/** Corners round the body. The marks are written for twelve: a scale then lies 6 half scales down from the ridge on the flank and 12 under the belly. */
const ROUND = 12;
/** How much of the neck folds into the S it strikes out of. */
const FOLD = 1.5;
/** How far behind the skull its curves are gathered about: when it stops they draw together towards there, when it sets out they draw apart. */
const MIDST = 1.9;
/** Half the body's width at a distance behind the nose: a slim neck, thickest a third of the way down, a long fine tail. */
const girth = (behind: number): number => Math.max(0.012, 0.2 * (0.52 + 0.48 * smoothstep(behind, SKULL, 1.45)) * (1 - smoothstep(behind, 2, LONG)) ** 0.6);

/**
 * A great jungle snake: at size 1 about four metres long and as thick as a thigh, so that it can be seen from across a clearing.
 *
 * One skin over a spine of forty-five joints, each of which carries one ring of the body, so the body is exactly the
 * curve the spine is laid in. The skin is a lattice of diamond-shaped scales, each of one colour: diamonds run down
 * the back, blotches down the flanks, the belly is pale and barred across, the tail ringed. A broad wedge of a head
 * with brow ridges over slit eyes, a jaw that drops open on two fangs (folded back along the roof of the mouth
 * until then) and a forked tongue that tastes the air. With `hood`, the neck behind the head can flatten and spread.
 *
 * It is not turned joint by joint: in every moment the whole spine is laid out anew, from the tail forward, by how
 * far each joint turns aside and how steeply it climbs. Lying, it rests in loose curves with its neck raised. Going,
 * the curves run down its body as fast as it goes over the ground, so that no part of it slides sideways. To strike
 * it draws its neck back into an S (the hooded one rears up and back instead), throws it out straight with its jaws
 * wide, and draws back; after a bite or a blow it stays roused for a while, drawn back and raised, its hood spread.
 *
 * It looks along +z and lies on the ground at nought, the middle of its length about over the group's own place.
 */
export function snake(look: SnakeLook): Beast {
  const nth = snakes++;
  const side = nth % 2 ? -1 : 1;
  const back = new THREE.Color(look.back).multiplyScalar([1, 0.9, 1.1][nth % 3]);
  const belly = new THREE.Color(look.belly);
  const mark = new THREE.Color(look.mark);
  const ink = new THREE.Color('#15131a');
  const tooth = new THREE.Color('#fff5d4');
  const mouth = new THREE.Color('#f6ded6');
  const throat = new THREE.Color('#a8444e');
  const shade = new THREE.Color();
  // Scales: every point is a touch lighter or darker than its neighbours.
  let points = 0;
  const fleck = (): number => 0.92 + Math.abs((Math.sin(++points * 12.9898) * 43758.5453) % 1) * 0.16;

  // The spine, from the tail's tip (0) to the base of the skull (LINKS): how far each link lies behind the skull,
  // and half the body's width and height there.
  const behind = new Float32Array(LINKS + 1);
  const wide = new Float32Array(LINKS + 1);
  const high = new Float32Array(LINKS + 1);
  for (let i = 0; i <= LINKS; i++) {
    behind[i] = (LINKS - i) * LINK;
    wide[i] = girth(behind[i] + SKULL);
    // Where it is thick it lies broad on the ground; neck and tail are round.
    high[i] = wide[i] * lerp(0.97, 0.84, smoothstep(wide[i], 0.1, 0.2));
  }
  const zAt = (i: number): number => i * LINK - LONG / 2;
  const HEAD = LINKS, JAW = LINKS + 1, FANGS = LINKS + 2, TONGUE = LINKS + 3;
  /** Where the skull begins, how high the middle of the neck lies there, and the line the lips close on. */
  const base = zAt(LINKS), nape = high[LINKS], lip = nape - 0.012;
  const joints: Joint[] = [];
  for (let i = 0; i <= LINKS; i++) joints.push([0, high[i], zAt(i), -1]);
  joints.push([0, lip - 0.005, base + 0.05, HEAD], [0, lip - 0.004, base + 0.335, HEAD], [0, lip - 0.014, base + 0.1, JAW]);
  const { loft, build } = skinOver(joints);

  /** The hood: how far each link of the neck takes part in it. */
  const hood = new Float32Array(LINKS + 1);
  if (look.hood) for (let i = 0; i <= LINKS; i++) hood[i] = Math.sin(Math.PI * clamp((behind[i] - 0.03) / 0.95, 0, 1)) ** 0.8;

  // Dark marks get a pale edge, light marks on a dark back a dark one: either way a diamond stands out from the back.
  const light = (colour: THREE.Color): number => colour.r * 0.3 + colour.g * 0.6 + colour.b * 0.1;
  const edge = light(mark) > light(back) ? back.clone().multiplyScalar(0.6) : back.clone().lerp(belly, 0.45);
  /** A scale of the skull, ring by ring from the nape (1) to the nose (7). */
  const crown = (h: number, down: number): THREE.Color => {
    // Underneath it is the roof of the mouth: dark in the throat, pale towards the lips.
    if (down >= 9) return shade.copy(throat).lerp(mouth, Math.min(0.3 + (h - 1) / 3, 1));
    if (down >= 7 || (down === 6 && h === 5)) return shade.copy(belly);
    if (h >= 6) return shade.copy(back).multiplyScalar(0.7);
    // A dark stripe runs back from each eye to the corner of the jaw, and a dark arrow lies on the crown, its point
    // between the eyes.
    if ((h === 3 && down === 4) || (h === 2 && down === 5) || (h === 1 && down === 6)) return shade.copy(mark);
    if (h + down <= 3) return shade.copy(mark);
    if (down === 6) return shade.copy(back).lerp(belly, 0.55);
    return shade.copy(back).lerp(belly, h === 5 ? 0 : 0.12).multiplyScalar(h === 5 ? 0.85 : 1);
  };
  /**
   * The colour of one scale. The skin is a lattice of scales: every ring carries as many as it has corners, each a
   * small diamond that reaches one ring forward and one back, and the scales of one ring sit between those of the
   * next. `ring` counts from the tail's tip; `down` says how far the scale lies from the ridge of the back, in half
   * scales: 0 on the ridge, 6 on the flank where the body is widest, 12 under the belly.
   */
  const scale = (ring: number, down: number): THREE.Color => {
    if (ring > LINKS) return crown(ring - LINKS, down);
    const from = LINKS - ring;
    const flare = hood[ring];
    // The belly: broad pale strips across, and under the hood dark bars across the throat.
    if (down >= 8) return flare > 0.5 && from % 4 % 3 === 0 ? shade.copy(back).multiplyScalar(0.75) : shade.copy(belly).multiplyScalar(ring % 2 ? 1.03 : 0.88);
    // The hood's rim.
    if (flare > 0.25 && down >= 5) return shade.copy(mark);
    // The tail is ringed.
    if (behind[ring] > 3.05) return shade.copy((from >> 1) % 2 ? mark : back);
    // A diamond every six rings: one scale, two, three, two, one, with an edge of its own round it; between two
    // diamonds a blotch on each flank.
    const off = Math.abs((from % 6) - 3);
    if (off + down <= 3) return shade.copy(mark);
    if (off + down === 4) return shade.copy(edge);
    if ((off === 3 && down === 5) || (off === 2 && down === 6)) return shade.copy(mark);
    return down >= 6 ? shade.copy(back).lerp(belly, down === 6 ? 0.25 : 0.55) : shade.copy(back);
  };
  const rings: Ring[] = [];
  for (let i = 0; i <= LINKS; i++) rings.push([0, high[i], zAt(i), wide[i], high[i], i]);
  // The skull: swelling out behind the eyes, then a wedge down to a blunt nose. Its lower half lies in the jaw.
  for (const [z, a, b] of [[0.06, 0.135, 0.098], [0.14, 0.172, 0.096], [0.23, 0.16, 0.088], [0.31, 0.122, 0.072], [0.375, 0.088, 0.054], [0.41, 0.055, 0.032], [0.422, 0.03, 0.016]]) rings.push([0, lip + b * 0.5, base + z, a, b, HEAD]);
  // Body and skull are one skin from the tail's tip to the nose. Its scales are coloured once it is built.
  loft(rings, 'z', () => shade.copy(back).multiplyScalar(0.7), ROUND);
  // The lower jaw, which drops open: pale underneath, and inside it the floor of the mouth.
  loft([[0, lip - 0.046, base + 0.02, 0.09, 0.048, JAW], [0, lip - 0.046, base + 0.14, 0.168, 0.054, JAW], [0, lip - 0.042, base + 0.24, 0.15, 0.049, JAW], [0, lip - 0.035, base + 0.33, 0.1, 0.039, JAW], [0, lip - 0.027, base + 0.395, 0.058, 0.026, JAW], [0, lip - 0.022, base + 0.412, 0.03, 0.013, JAW]],
    'z', (round, ring) => (round > 0.9 ? shade.copy(throat).lerp(mouth, Math.min(0.2 + ring / 3, 1)) : shade.copy(belly).multiplyScalar(round > 0.25 ? 0.94 : 1.02)), 10);
  for (const s of [-1, 1]) {
    // A fang to each side, long and curved back.
    loft([[s * 0.05, lip, base + 0.335, 0.015, 0.018, FANGS], [s * 0.053, lip - 0.052, base + 0.327, 0.009, 0.012, FANGS], [s * 0.05, lip - 0.104, base + 0.298, 0.001, 0.001, FANGS]], 'y', () => tooth, 5);
    // A ridge of bone over each eye, which makes its look a glare.
    loft([[s * 0.112, lip + 0.122, base + 0.165, 0.03, 0.014, HEAD], [s * 0.132, lip + 0.124, base + 0.245, 0.038, 0.02, HEAD], [s * 0.1, lip + 0.1, base + 0.325, 0.02, 0.012, HEAD]], 'z', () => shade.copy(back).multiplyScalar(0.62), 6);
    // A nostril pit to each side of the nose.
    loft([[s * 0.042, lip + 0.05, base + 0.378, 0.016, 0.011, HEAD], [s * 0.034, lip + 0.045, base + 0.403, 0.006, 0.005, HEAD]], 'z', () => ink, 5);
    // Each half of the tongue's fork.
    loft([[s * 0.004, lip - 0.014, base + 0.295, 0.006, 0.003, TONGUE], [s * 0.004, lip - 0.014, base + 0.38, 0.001, 0.001, TONGUE]], 'z', (_round, ring) => shade.set(ring ? '#5a0f20' : '#b3243e'), 4, new THREE.Euler(0, s * 0.3, 0));
  }
  // The tongue's stem.
  loft([[0, lip - 0.014, base + 0.1, 0.011, 0.004, TONGUE], [0, lip - 0.014, base + 0.3, 0.009, 0.0035, TONGUE]], 'z', () => shade.set('#b3243e'), 4);
  // The slit of each pupil: a thin upright lens on the eye, looking out and a little forward.
  const eye = new THREE.Vector3(0.136, lip + 0.078 - nape, 0.245);
  const EYE = 0.03, AHEAD = 0.7;
  for (const s of [-1, 1]) {
    const [x, z] = [s * (eye.x + Math.cos(AHEAD) * (EYE - 0.006)), base + eye.z + Math.sin(AHEAD) * (EYE - 0.006)];
    loft([[x, nape + eye.y, z, 0.0065, 0.027, HEAD], [x + s * 0.009, nape + eye.y, z, 0.003, 0.017, HEAD]], 'x', () => ink, 6, new THREE.Euler(0, -s * AHEAD, 0));
  }

  const { body, bones } = build();
  for (let i = 0; i <= LINKS; i++) bones[i].rotation.order = 'YXZ';
  // The skin of body and skull is laid as a lattice of scales. Every other ring is turned by half a corner, so the
  // faces between two rings are triangles that stand on the one ring or the other; the two triangles that stand on
  // the same edge, one reaching forward and one back, are one diamond-shaped scale and get one colour. The faces
  // are parted from each other for that: a corner shared by two scales would blend their colours.
  const skin = body.geometry;
  const spots = skin.getAttribute('position');
  const order = skin.index!.array;
  rings.forEach((ring, j) => {
    if (j % 2 === 0) return;
    for (let k = 0; k < ROUND; k++) {
      const t = ((k + 0.5) / ROUND) * Math.PI * 2;
      spots.setXYZ(j * ROUND + k, ring[0] + Math.cos(t) * ring[3], ring[1] + Math.sin(t) * ring[4], ring[2]);
    }
  });
  for (let j = 0; j < rings.length - 1; j++) {
    for (let k = 0; k < ROUND; k++) {
      const [a, b] = [j * ROUND + k, j * ROUND + ((k + 1) % ROUND)];
      // First the triangle that stands on this ring, then the one that stands on the next.
      order.set(j % 2 ? [a, b + ROUND, b, a, a + ROUND, b + ROUND] : [a, a + ROUND, b, b, a + ROUND, b + ROUND], (j * ROUND + k) * 6);
    }
  }
  const laid = skin.toNonIndexed();
  const tints = laid.getAttribute('color');
  for (let j = 0; j < rings.length; j++) {
    for (let k = 0; k < ROUND; k++) {
      // Where the scale lies round its ring, in half scales from the ridge of the back.
      const round = (2 * k + 1 + (j % 2) + ROUND * 1.5) % (ROUND * 2);
      const tint = scale(j, Math.min(round, ROUND * 2 - round)).multiplyScalar(fleck());
      for (const face of [j < rings.length - 1 ? (j * ROUND + k) * 2 : -1, j > 0 ? ((j - 1) * ROUND + k) * 2 + 1 : -1]) {
        if (face >= 0) for (let corner = 0; corner < 3; corner++) tints.setXYZ(face * 3 + corner, tint.r, tint.g, tint.b);
      }
    }
  }
  laid.computeVertexNormals();
  body.geometry = laid;
  skin.dispose();
  // Eyes that shine in the shade of the jungle, each with a point of light. They hang on the skull's bone and are
  // not part of the skin, because the skin cannot shine.
  const bead = new THREE.SphereGeometry(EYE, 8, 6);
  const spark = new THREE.SphereGeometry(0.0075, 5, 4);
  const glint = new THREE.Vector3(Math.cos(AHEAD + 0.1) * Math.cos(0.42), Math.sin(0.42), Math.sin(AHEAD + 0.1) * Math.cos(0.42)).multiplyScalar(EYE);
  bones[HEAD].add(
    new THREE.Mesh(mergeGeometries([bead.clone().translate(eye.x, eye.y, eye.z), bead.translate(-eye.x, eye.y, eye.z)]), new THREE.MeshStandardMaterial({ color: '#1a1206', roughness: 0.3, emissive: look.eyes, emissiveIntensity: 0.85 })),
    new THREE.Mesh(mergeGeometries([spark.clone().translate(eye.x + glint.x, eye.y + glint.y, eye.z + glint.z), spark.translate(-eye.x - glint.x, eye.y + glint.y, eye.z + glint.z)]), new THREE.MeshBasicMaterial({ color: '#fff8ec' })),
  );
  const size = look.size ?? 1;
  const group = new THREE.Group();
  group.add(body);
  group.scale.setScalar(size);
  const wrapper = new THREE.Group();
  wrapper.add(group);

  // What each link has a part in. Lying, the body's own curves begin behind the raised neck; going, they run
  // nearly up to the head. The rear holds the snake in its place; the fore part is steered so that the head stays
  // before the middle; the tail's end curls.
  const lies = behind.map((d) => smoothstep(d, 0.5, 1.5));
  const goes = behind.map((d) => 0.3 + 0.7 * smoothstep(d, 0.1, 1.1));
  const rear = behind.map((d) => smoothstep(d, 1.3, 2.1));
  const fore = behind.map((d) => 1 - smoothstep(d, 1.3, 1.9));
  const front = behind.map((d) => 1 - smoothstep(d, 2, 3.2));
  const tail = behind.map((d) => smoothstep(d, 2.8, LONG - SKULL) ** 2);
  const faces = behind.map((d) => 1 - smoothstep(d, 0, 0.35));
  const girthy = wide.map((w) => smoothstep(w, 0.08, 0.2));
  const FROM = fore.findIndex((share) => share > 0) - 1;
  const REAR = rear.reduce((sum, share) => sum + share, 0);
  /** Where the tongue lies when it is drawn in. */
  const sheath = joints[TONGUE][2] - joints[JAW][2];
  const turn = new Float32Array(LINKS + 1);
  const tilt = new Float32Array(LINKS + 1);
  const [xs, ys, zs] = [new Float32Array(LINKS + 1), new Float32Array(LINKS + 1), new Float32Array(LINKS + 1)];
  /** Lays the spine out from a link on, each link a step along the way the two links at its ends look. */
  const lay = (from: number): void => {
    for (let i = from + 1; i <= LINKS; i++) {
      const yaw = (turn[i - 1] + turn[i]) / 2;
      const pitch = (tilt[i - 1] + tilt[i]) / 2;
      const flat = Math.cos(pitch) * LINK;
      xs[i] = xs[i - 1] + Math.sin(yaw) * flat;
      zs[i] = zs[i - 1] + Math.cos(yaw) * flat;
      ys[i] = Math.max(ys[i - 1] + Math.sin(pitch) * LINK, 0);
    }
  };

  // What it is doing, each eased so that no pose snaps into the next: how much it is going and how fast, how fresh
  // a blow is, how roused it is, how tight its neck is folded, how far it is thrown out, how wide its jaws are.
  let going = 0, haste = 0, flinch = 0, alert = 0, coil = 0, reach = 0, gape = 0;
  /** How far along its curves it has gone, where the tip of its tail lies (unknown until it is first laid out), and when it was last asked. */
  let phase = nth * 2.3;
  let tipX = NaN, tipZ = NaN;
  let last = 0;
  return {
    group: wrapper,
    // It goes by its own curves: whoever moves it need not bob it up and down as well.
    strides: true,
    // Its strike is its own: the game does not hop it at its prey, or it would hang in the air for a bite.
    lunges: true,
    pose(time, { moving, attack, hurt, speed }) {
      const step = Math.min(Math.max(time - last, 0), 0.1);
      last = time;
      const t = time + nth * 1.7;
      going += ((moving ? 1 : 0) - going) * Math.min(step * 3.5, 1);
      if (moving) haste += (clamp(((speed ?? 1.1) - 1.2) / 3, 0, 1) - haste) * Math.min(step * 3, 1);
      flinch += (hurt - flinch) * Math.min(step * (hurt > flinch ? 30 : 9), 1);
      // Once it has bitten or been struck it stays roused for a good while: drawn back, raised, its hood spread.
      const roused = attack > 0 || hurt > 0.05;
      alert += ((roused ? 1 : 0) - alert) * Math.min(step * (roused ? 7 : 0.2), 1);
      // A strike: the neck is drawn back tight, is thrown out with the jaws wide, and is drawn back more slowly.
      const coilTo = smoothstep(attack, 0, 0.24) * (1 - smoothstep(attack, 0.28, 0.4));
      const reachTo = smoothstep(attack, 0.3, 0.44) * (1 - smoothstep(attack, 0.62, 1));
      const gapeTo = smoothstep(attack, 0.18, 0.36) * (1 - smoothstep(attack, 0.7, 0.96));
      coil += (coilTo - coil) * Math.min(step * (coilTo > coil ? 30 : 14), 1);
      reach += (reachTo - reach) * Math.min(step * (reachTo > reach ? 45 : 7), 1);
      gape += (gapeTo - gape) * Math.min(step * (gapeTo > gape ? 35 : 9), 1);
      const calm = 1 - going;
      const wary = alert * calm;

      // The body's curves: close together where it lies, wide and slow at a stroll, drawn out and quick in a chase,
      // tighter when it is struck.
      const sweep = lerp(1.3 + wary * (look.hood ? 0.25 : 0.12) + flinch * 0.2, lerp(1.05, 0.55, haste), going);
      const wave = (Math.PI * 2) / lerp(1.75, lerp(2.1, 2.7, haste), going);
      // They run down the body as fast as it goes forward, so every part follows the head's track.
      const forward = Math.max(1 - sweep ** 2 / 4 + sweep ** 4 / 64, 0.3);
      const gone = moving ? (Math.min(speed ?? 1.1, 9) * step) / size : 0;
      phase += (wave * gone) / forward;
      // The neck: how steeply it climbs and over what length, how far the head looks down, how tight the S is. The
      // hooded one rears straight up, so that its hood faces whoever stands before it, and draws its head back over
      // its own coils to strike; the others fold the neck sideways.
      // Going, it carries its head low; thrown out, the whole fore part is one long shallow ramp.
      const rise = lerp(lerp(lerp(0.82, look.hood ? 1.35 : 1.15, wary) + coil * (look.hood ? 0.6 : 0.12) + Math.sin(t * 1.1) * 0.025 - flinch * 0.1, lerp(0.45, 0.3, haste), going), 0.33, reach);
      const span = lerp(lerp(lerp(1, look.hood ? 1.6 : 1.25, wary), 0.8, going), 1.9, reach);
      const nod = lerp(lerp(lerp(0.1, look.hood ? 0.7 : 0.4, wary), 0.05, going), -0.12, reach);
      const fold = (lerp(lerp(0.7, look.hood ? 0.3 : 1.25, wary), look.hood ? 0.55 : 1.75, coil) + flinch * 0.3) * calm * (1 - reach);
      const hook = 1.4 * calm;
      for (let i = 0; i <= LINKS; i++) {
        const d = behind[i];
        const along = wave * (d - MIDST) - phase;
        const share = lerp(lies[i], goes[i], going) * (1 - reach * 0.9 * front[i]);
        turn[i] = side * (sweep * share * (Math.sin(along) + 0.22 * Math.sin(along * 0.53 + 1.3)) + hook * tail[i] - (d < FOLD ? fold * Math.sin((d / FOLD) * Math.PI * 2) : 0));
        const up = 1 - d / span;
        tilt[i] = up > 0 ? rise * Math.sin(Math.PI * up) - nod * up ** 3 : 0;
      }
      xs[0] = ys[0] = zs[0] = 0;
      lay(0);
      // The rear holds its place: its middle lies where it lay, whatever the fore part does.
      let cx = 0;
      let cz = 0;
      for (let i = 0; i <= LINKS; i++) {
        cx += xs[i] * rear[i];
        cz += zs[i] * rear[i];
      }
      cx /= REAR;
      cz /= REAR;
      // The fore part is turned so that the head comes to lie before the middle, a little to one side and the
      // other as it looks about; going, the head keeps more of its own weaving.
      const dx = xs[LINKS] - xs[FROM];
      const dz = zs[LINKS] - zs[FROM];
      const aside = cx + Math.sin(t * 0.45) * 0.14 * calm * (1 - reach) + Math.sin(time * 34) * 0.05 * flinch;
      const steer = (Math.asin(clamp((aside - xs[FROM]) / Math.hypot(dx, dz), -0.9, 0.9)) - Math.atan2(dx, dz)) * lerp(1, 0.45, going);
      const facing = Math.sin(t * 0.37 + 1) * 0.3 * calm * (1 - reach) * (1 - alert);
      for (let i = FROM + 1; i <= LINKS; i++) turn[i] = lerp(turn[i] + steer * fore[i], facing, faces[i] * lerp(1, 0.4, going));
      lay(FROM);

      // Where the tail's tip lies. Lying, the rear's middle keeps its place (roused, the whole length is drawn back
      // a little under the raised head). Going, the tip is carried along the way it looks while the snake as a
      // whole goes forward, which is what keeps every part on the head's track; it is only drawn gently towards
      // the place the rear's middle would give it, so that it does not stray.
      const lair = lerp(0.95, look.hood ? 1.55 : 1.2, wary);
      const hold = Number.isNaN(tipX) ? 1 : Math.min(step * lerp(14, 1.2, going), 1);
      if (hold === 1) tipX = tipZ = 0;
      tipX += (gone / forward) * Math.sin(turn[0]);
      tipZ += (gone / forward) * Math.cos(turn[0]) - gone;
      tipX += (-cx - tipX) * hold;
      tipZ += (-cz - lair - tipZ) * hold;
      const spread = look.hood ? (0.12 + 0.88 * alert) * (1 - going * 0.6) : 0;
      for (let i = 0; i <= LINKS; i++) {
        // It breathes: a swell runs slowly down the thick of the body. The hood flattens the neck and spreads it.
        const breath = Math.sin(t * 1.3 - behind[i] * 0.9) * 0.025 * girthy[i];
        const flare = spread * hood[i];
        const tall = 1 + breath - flare * 0.45;
        bones[i].scale.set(1 + breath + flare * 2, tall, 1);
        bones[i].position.set(xs[i] + tipX, high[i] * tall + ys[i], zs[i] + tipZ);
        bones[i].rotation.set(-tilt[i], turn[i], 0);
      }
      // The jaws gape to strike and hiss open at a blow: the skull tips back as the jaw drops, and the fangs swing
      // down out of the roof of the mouth.
      const open = Math.max(gape, flinch * 0.4);
      bones[HEAD].rotation.x -= open * 0.32;
      bones[HEAD].rotation.z = Math.sin(t * 0.6) * 0.05 * calm + Math.sin(time * 31) * 0.06 * flinch;
      bones[JAW].rotation.x = open * 0.95;
      bones[FANGS].rotation.x = lerp(1.3, -0.12, Math.min(open * 1.6, 1));
      // It tastes the air: the tongue goes out and in twice in quick succession, quivering, then rests.
      const beat = t / 2.6;
      const lick = Math.max(Math.sin(Math.min((beat - Math.floor(beat)) / 0.3, 1) * Math.PI * 3), 0) * (1 - open) * (1 - flinch);
      bones[TONGUE].position.z = sheath + lick * 0.19;
      bones[TONGUE].rotation.x = Math.sin(time * 40) * 0.1 * lick;
    },
  };
}
