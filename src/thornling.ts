import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beast } from './beasts.ts';

type Point = [number, number, number];

export function thornling(): Beast {
  const group = new T.Group();
  const wood = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true });
  const fire = new T.MeshStandardMaterial({ color: '#341b0d', emissive: '#ff8a3c', emissiveIntensity: 3 });
  const bark = '#935333', heart = '#d78a45', thorn = '#f6bc69', moss = '#609031', leaf = '#a4bf3d';
  const pieces: T.BufferGeometry[] = [];
  function add(shape: T.BufferGeometry, tint: string) {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    const c = new T.Color(tint);
    const colors = new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3);
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, c.r, c.g, c.b);
    pieces.push(geo.setAttribute('color', colors));
  }
  function bud(at: Point, size: Point, tint: string, tilt = 0) {
    add(new T.DodecahedronGeometry(1).scale(...size).rotateZ(tilt).translate(...at), tint);
  }
  function twig(a: Point, b: Point, base: number, tip: number, tint: string) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    const mid = new T.Vector3(...a).addScaledVector(v, 0.5);
    const shape = new T.CylinderGeometry(tip, base, v.length(), 5);
    shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()));
    add(shape.translate(mid.x, mid.y, mid.z), tint);
  }
  function part(parent: T.Object3D, at: Point) {
    const made = new T.Mesh(mergeGeometries(pieces), wood);
    for (const piece of pieces.splice(0)) piece.dispose();
    made.position.set(...at);
    parent.add(made);
    return made;
  }

  bud([0, -0.07, 0], [0.35, 0.36, 0.31], '#593122');
  bud([0, 0.01, 0.13], [0.32, 0.29, 0.22], bark);
  twig([0, 0.22, 0.31], [0, -0.08, 0.368], 0.061, 0.012, heart);
  for (const s of [-1, 1]) {
    bud([s * 0.137, 0.024, 0.304], [0.129, 0.123, 0.064], '#281713');
    bud([s * 0.163, 0.124, 0.307], [0.172, 0.052, 0.058], heart, s * 0.41);
    twig([s * 0.25, 0.018, 0.248], [s * 0.042, -0.248, 0.23], 0.071, 0.012, heart);
    twig([s * 0.144, -0.09, 0.292], [s * 0.04, -0.178, 0.31], 0.043, 0, thorn);
    twig([s * 0.27, 0.018, 0.02], [s * 0.51, 0.158, 0.02], 0.102, 0, leaf);
  }
  // Overlapping leaf mantle and hooked spines along the back.
  for (let i = 0; i < 11; i++) {
    const a = i * 2 * Math.PI / 11;
    const x = Math.sin(a), z = Math.cos(a);
    bud([0.245 * x, -0.25, 0.239 * z], [0.106, 0.151, 0.091], i % 2 ? moss : leaf, x * 0.58);
    if (z < 0.2) {
      twig([x * 0.19, 0, z * 0.18], [x * 0.41, 0.134, z * 0.39], 0.113, 0.061, bark);
      twig([x * 0.41, 0.134, z * 0.39], [x * 0.49, 0.29, z * 0.48], 0.064, 0, thorn);
    }
  }
  const body = part(group, [0, 0.615, 0]);
  bud([0, 0, 0], [0.304, 0.137, 0.248], moss);
  for (const s of [-1, 1]) {
    const fork: Point = [s * 0.268, 0.155, -0.026];
    twig([s * 0.105, 0, 0], fork, 0.084, 0.054, bark);
    twig(fork, [s * 0.305, 0.344, -0.062], 0.059, 0, thorn);
    twig(fork, [s * 0.462, 0.232, 0.018], 0.045, 0, heart);
    bud([s * 0.164, 0.145, 0.043], [0.048, 0.143, 0.061], leaf, s * 0.47);
    bud([s * 0.066, 0.098, 0.113], [0.054, 0.058, 0.054], '#d14c28');
  }
  const crown = part(body, [0, 0.21, 0]);
  const limbs = [-1, 1].map(s => {
    const eye = new T.Mesh(new T.IcosahedronGeometry(0.064, 1), fire);
    eye.position.set(s * 0.134, 0.015, 0.366);
    eye.rotation.z = s * 0.32;
    eye.scale.y = 0.76;
    body.add(eye);
    twig([0, 0, 0], [s * 0.135, -0.149, 0], 0.069, 0.051, heart);
    twig([s * 0.135, -0.149, 0], [s * 0.113, -0.26, 0.126], 0.055, 0.079, bark);
    twig([s * 0.135, -0.149, 0], [s * 0.252, -0.072, -0.04], 0.041, 0, thorn);
    for (let i = -1; i <= 1; i++) twig([s * 0.113 + i * 0.038, -0.243, 0.107], [s * 0.09 + i * 0.061, -0.339, 0.218], 0.031, 0, thorn);
    const arm = part(body, [s * 0.295, -0.081, 0]);
    twig([0, 0, 0], [s * 0.054, -0.24, 0.017], 0.09, 0.066, bark);
    for (let i = -1; i <= 1; i++) twig([s * 0.054, -0.22, 0.017], [s * 0.052 + i * 0.096, -0.279, 0.19 - Math.abs(i) * 0.053], 0.061, 0.019, heart);
    const leg = part(group, [s * 0.121, 0.297, 0]);
    return { s, arm, leg };
  });
  return { group, pose(time, { moving, attack, hurt }) {
    const beat = time * 11;
    const stride = moving ? Math.sin(beat) : 0;
    const swipe = Math.sin(attack * Math.PI);
    const breath = Math.sin(time * 2.7);
    body.position.y = 0.615 + breath * 0.014 + Math.abs(stride) * 0.034 - hurt * 0.078;
    body.rotation.set(0.09 + swipe * 0.24 - hurt * 0.4, stride * 0.21 + breath * 0.13, stride * 0.09);
    crown.rotation.z = 0.085 * breath - 0.14 * stride;
    for (const { s, arm, leg } of limbs) {
      arm.rotation.x = -0.14 + s * stride * 0.6 - 1.29 * swipe - breath * 0.084;
      leg.position.z = s * stride * 0.144;
      leg.position.y = 0.297 + (moving ? Math.max(0, s * Math.cos(beat)) * 0.104 : 0);
    }
  } };
}
