import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beast } from './beasts.ts';

/**
 * The two creatures that belong to the Sheaflands alone: the weevil that eats the corn (a beetle the size of a
 * hound, with the long snout its kind has), and the straw hollow, a scarecrow the Dimming has got into and that
 * has stepped down from its post. Both are a handful of faceted shapes painted at their corners; what moves is a
 * part of its own. A creature's front is its own +z.
 */

/** A shape in one colour, ready to be joined with others into one mesh. */
function piece(geometry: T.BufferGeometry, tint: string): T.BufferGeometry {
  const made = geometry.index ? geometry.toNonIndexed() : geometry;
  const tone = new T.Color(tint);
  const colours = new Float32Array(made.attributes.position.count * 3);
  for (let i = 0; i < colours.length; i += 3) colours.set([tone.r, tone.g, tone.b], i);
  made.setAttribute('color', new T.BufferAttribute(colours, 3));
  made.deleteAttribute('uv');
  return made;
}
const painted = (): T.MeshStandardMaterial => new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8, side: T.DoubleSide });
const part = (pieces: T.BufferGeometry[], material: T.Material): T.Mesh => new T.Mesh(mergeGeometries(pieces), material);
const ball = (r: number, w: number, h: number, d: number, x: number, y: number, z: number, detail = 1): T.BufferGeometry => new T.IcosahedronGeometry(r, detail).scale(w, h, d).translate(x, y, z);
/** A rod from one point to another, thicker at its start. */
function rod(from: [number, number, number], to: [number, number, number], thick: number, thin = thick * 0.6): T.BufferGeometry {
  const [a, b] = [new T.Vector3(...from), new T.Vector3(...to)];
  const made = new T.CylinderGeometry(thin, thick, a.distanceTo(b), 5).translate(0, a.distanceTo(b) / 2, 0);
  made.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
  return made.translate(a.x, a.y, a.z);
}

export interface WeevilLook { shell: string; mark: string; legs: string; eyes: string; size?: number }

/** A corn weevil: a domed shell in two wing cases, a long down-curved snout with elbowed feelers, six legs that go three and three. */
export function weevil(look: WeevilLook): Beast {
  const group = new T.Group();
  const size = look.size ?? 1;
  group.scale.setScalar(size);
  const skin = painted();
  const body = new T.Group();
  group.add(body);
  const shell: T.BufferGeometry[] = [];
  // The two wing cases, with a seam between them and pale pits in rows.
  for (const side of [-1, 1]) shell.push(piece(ball(0.3, 0.6, 0.78, 1.05, side * 0.085, 0.36, -0.14, 2), look.shell));
  for (const side of [-1, 1]) for (let n = 0; n < 4; n++) shell.push(piece(ball(0.03, 1, 0.5, 1.3, side * (0.1 + (n % 2) * 0.07), 0.55 - Math.abs(n - 1.5) * 0.035, -0.32 + n * 0.12, 0), look.mark));
  shell.push(piece(ball(0.2, 0.95, 0.85, 0.8, 0, 0.34, 0.2, 1), look.legs));
  body.add(part(shell, skin));
  // The head and its snout are one part: it stabs.
  const head = new T.Group();
  head.position.set(0, 0.32, 0.34);
  body.add(head);
  const snout: T.BufferGeometry[] = [piece(ball(0.11, 1, 0.9, 1, 0, 0, 0.04, 1), look.legs)];
  snout.push(piece(rod([0, -0.01, 0.1], [0, -0.1, 0.3], 0.045, 0.035), look.legs), piece(rod([0, -0.1, 0.3], [0, -0.22, 0.4], 0.035, 0.022), look.legs));
  for (const side of [-1, 1]) snout.push(piece(rod([side * 0.03, -0.07, 0.24], [side * 0.14, 0.04, 0.3], 0.012), look.mark), piece(rod([side * 0.14, 0.04, 0.3], [side * 0.2, 0.0, 0.42], 0.012), look.mark));
  head.add(part(snout, skin));
  const glow = new T.MeshStandardMaterial({ color: '#120a06', emissive: look.eyes, emissiveIntensity: 2.6 });
  for (const side of [-1, 1]) head.add(new T.Mesh(new T.IcosahedronGeometry(0.03, 0), glow).translateX(side * 0.085).translateY(0.035).translateZ(0.08));
  // Six legs: each goes out and up to a knee and down to its foot, and turns about its hip.
  const legs = [-1, 1].flatMap((side) => [0.24, 0.04, -0.18].map((z, n) => {
    const hip = new T.Group();
    hip.position.set(side * 0.13, 0.26, z);
    hip.add(part([piece(rod([0, 0, 0], [side * 0.22, 0.14, (n - 1) * -0.05], 0.03), look.legs), piece(rod([side * 0.22, 0.14, (n - 1) * -0.05], [side * 0.36, -0.26, (n - 1) * -0.1], 0.024, 0.012), look.legs)], skin));
    body.add(hip);
    return { hip, side, step: (n + (side > 0 ? 1 : 0)) % 2 };
  }));
  return {
    group,
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      const pace = moving ? Math.max(speed ?? 2, 1.2) * 4.2 : 1.4;
      const phase = time * pace;
      const stab = Math.sin(Math.min(attack, 1) * Math.PI);
      body.position.set(0, (moving ? Math.abs(Math.sin(phase)) * 0.018 : Math.sin(time * 1.6) * 0.008) - hurt * 0.05, stab * 0.2 - hurt * 0.14);
      body.rotation.set(-stab * 0.22 + hurt * 0.3, moving ? Math.sin(phase) * 0.05 : 0, 0);
      head.rotation.x = stab * 0.7 - hurt * 0.4 + (moving ? 0 : Math.sin(time * 0.9) * 0.12);
      head.rotation.y = moving ? 0 : Math.sin(time * 0.6) * 0.3;
      for (const { hip, side, step } of legs) {
        const swing = Math.sin(phase + step * Math.PI);
        hip.rotation.y = moving ? swing * 0.42 * side : 0;
        hip.rotation.z = (moving ? Math.max(0, Math.cos(phase + step * Math.PI)) * 0.22 : 0) * side + hurt * 0.3 * side;
      }
    },
  };
}

export interface StrawLook { straw: string; coat: string; sack: string; hat: string; eyes: string; size?: number }

/**
 * A straw hollow: what a scarecrow is once it has come down from its post. It walks on two bundles of straw, drags
 * the stump of the post behind its back, and swings stiff arms that end in twigs. Its stitched eyes are lit.
 */
export function strawHollow(look: StrawLook): Beast {
  const group = new T.Group();
  const size = look.size ?? 1;
  group.scale.setScalar(size);
  const skin = painted();
  const body = new T.Group();
  body.position.y = 0.95;
  group.add(body);
  // The coat, the straw that bursts from its collar and hem, and the post that still runs up its back.
  const torso: T.BufferGeometry[] = [piece(new T.CylinderGeometry(0.2, 0.34, 0.85, 7, 1, true).translate(0, 0.4, 0), look.coat)];
  torso.push(piece(new T.CylinderGeometry(0.19, 0.24, 0.8, 6).translate(0, 0.42, 0), look.straw));
  for (let n = 0; n < 7; n++) torso.push(piece(new T.ConeGeometry(0.05, 0.24, 4).rotateX(Math.PI).translate(Math.sin(n * 0.9) * 0.27, -0.08, Math.cos(n * 0.9) * 0.27), look.straw));
  for (let n = 0; n < 6; n++) torso.push(piece(new T.ConeGeometry(0.035, 0.18, 4).translate(Math.sin(n * 1.05) * 0.13, 0.9, Math.cos(n * 1.05) * 0.13), look.straw));
  torso.push(piece(rod([0, -0.5, -0.2], [0, 1.25, -0.16], 0.045, 0.04), look.hat), piece(new T.BoxGeometry(0.95, 0.07, 0.07).translate(0, 0.74, -0.12), look.hat));
  // A patch and a rope belt.
  torso.push(piece(new T.BoxGeometry(0.14, 0.16, 0.02).translate(0.1, 0.3, 0.26), look.sack), piece(new T.TorusGeometry(0.27, 0.02, 4, 9).rotateX(Math.PI / 2).translate(0, 0.2, 0), look.sack));
  body.add(part(torso, skin));
  const head = new T.Group();
  head.position.set(0, 1.0, 0.02);
  body.add(head);
  const face: T.BufferGeometry[] = [piece(ball(0.2, 0.95, 1.15, 0.95, 0, 0.12, 0, 1), look.sack)];
  face.push(piece(new T.CylinderGeometry(0.4, 0.4, 0.03, 9).translate(0, 0.3, 0), look.hat), piece(new T.ConeGeometry(0.22, 0.34, 7).translate(0.03, 0.47, 0).rotateZ(-0.12), look.hat));
  // The stitched mouth, and the cord that ties the sack at the neck.
  for (let n = -2; n <= 2; n++) face.push(piece(new T.BoxGeometry(0.012, 0.05, 0.012).translate(n * 0.035, 0.03 - Math.abs(n) * 0.008, 0.185), '#1c140e'));
  face.push(piece(new T.TorusGeometry(0.11, 0.018, 4, 8).rotateX(Math.PI / 2).translate(0, -0.1, 0), look.hat));
  head.add(part(face, skin));
  const glow = new T.MeshStandardMaterial({ color: '#0c0810', emissive: look.eyes, emissiveIntensity: 3 });
  for (const side of [-1, 1]) head.add(new T.Mesh(new T.BoxGeometry(0.05, 0.035, 0.02), glow).translateX(side * 0.075).translateY(0.15).translateZ(0.18));
  const arms = [-1, 1].map((side) => {
    const arm = new T.Group();
    arm.position.set(side * 0.36, 0.74, -0.04);
    const pieces: T.BufferGeometry[] = [piece(new T.CylinderGeometry(0.075, 0.1, 0.62, 6, 1, true).translate(0, -0.3, 0), look.coat), piece(rod([0, 0, 0], [0, -0.66, 0], 0.035), look.hat)];
    for (let n = 0; n < 4; n++) pieces.push(piece(rod([0, -0.6, 0], [(n - 1.5) * 0.07, -0.92 - (n % 2) * 0.06, 0.05], 0.018, 0.006), n % 2 ? look.straw : look.hat));
    arm.add(part(pieces, skin));
    body.add(arm);
    return { arm, side };
  });
  const legs = [-1, 1].map((side) => {
    const leg = new T.Group();
    leg.position.set(side * 0.13, 0.95, 0);
    const pieces: T.BufferGeometry[] = [piece(new T.CylinderGeometry(0.1, 0.075, 0.9, 6).translate(0, -0.45, 0), look.straw)];
    pieces.push(piece(new T.CylinderGeometry(0.12, 0.13, 0.5, 6, 1, true).translate(0, -0.28, 0), look.coat), piece(new T.TorusGeometry(0.08, 0.016, 4, 7).rotateX(Math.PI / 2).translate(0, -0.72, 0), look.sack));
    for (let n = 0; n < 5; n++) pieces.push(piece(new T.ConeGeometry(0.03, 0.16, 4).rotateX(Math.PI).translate(Math.sin(n * 1.26) * 0.06, -0.94, Math.cos(n * 1.26) * 0.06), look.straw));
    leg.add(part(pieces, skin));
    group.add(leg);
    return { leg, side };
  });
  return {
    group,
    strides: true,
    pose(time, { moving, attack, hurt, speed }) {
      const pace = moving ? Math.max(speed ?? 2, 1.2) * 2.3 : 0.9;
      const phase = time * pace;
      const swing = Math.sin(phase);
      const blow = Math.sin(Math.min(attack, 1) * Math.PI);
      // It lurches: the whole figure tips over the leg that stands, and the head lolls after it.
      body.position.y = 0.95 + (moving ? Math.abs(swing) * 0.05 : Math.sin(time * 1.1) * 0.012) - hurt * 0.08;
      body.rotation.set(blow * 0.4 - hurt * 0.35 + (moving ? 0.1 : 0), moving ? swing * 0.12 : Math.sin(time * 0.5) * 0.06, moving ? swing * 0.09 : Math.sin(time * 0.7) * 0.03);
      head.rotation.set(hurt * 0.6 - blow * 0.2, Math.sin(time * 0.8 + 1) * (moving ? 0.1 : 0.3), -body.rotation.z * 1.6 + Math.sin(time * 1.3) * 0.08);
      for (const { arm, side } of arms) {
        arm.rotation.x = -blow * 1.9 + (moving ? -swing * side * 0.35 : Math.sin(time * 0.9 + side) * 0.06) + hurt * 0.5;
        arm.rotation.z = side * (0.32 - blow * 0.2 + hurt * 0.5);
      }
      for (const { leg, side } of legs) {
        leg.rotation.x = moving ? swing * side * 0.5 : 0;
        leg.position.y = 0.95 + (moving ? Math.max(0, -swing * side) * 0.04 : 0);
      }
    },
  };
}
