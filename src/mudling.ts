import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Beast } from './beasts.ts';

export function mudling(): Beast {
  const group = new T.Group();
  const body = new T.Group();
  group.add(body);
  const clay = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.39 });
  const amber = new T.MeshStandardMaterial({ emissive: '#ffe27a', emissiveIntensity: 2.4 });
  const pieces: T.BufferGeometry[] = [];
  function lump(x: number, y: number, z: number, w: number, h: number, d: number, tint: string, tilt = 0, detail = 0) {
    const geo = new T.DodecahedronGeometry(1, detail).scale(w, h, d).rotateZ(tilt).translate(x, y, z);
    const color = new T.Color(tint);
    const colors = new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3);
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, color.r, color.g, color.b);
    pieces.push(geo.setAttribute('color', colors));
  }
  function bake() {
    const mesh = new T.Mesh(mergeGeometries(pieces), clay);
    for (const piece of pieces.splice(0)) piece.dispose();
    return mesh;
  }
  // The skirt stays on the ground while the upper mass sways and lunges.
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * Math.PI / 9;
    lump(Math.sin(a) * 0.39, 0.07, Math.cos(a) * 0.36, 0.26, 0.135 + 0.04 * Math.sin(3 * a), 0.235, i % 2 ? '#65432e' : '#795034');
  }
  group.add(bake());
  lump(0, 0.22, 0, 0.56, 0.34, 0.5, '#855939', 0, 2);
  lump(-0.035, 0.419, 0, 0.473, 0.36, 0.428, '#a27147', -0.09, 2);
  lump(0, 0.291, 0.477, 0.147, 0.046, 0.032, '#291927');
  lump(0, 0.259, 0.481, 0.128, 0.03, 0.032, '#b68054');
  for (let i = 0; i < 11; i++) {
    const a = 0.92 + i * 0.44;
    const r = 0.055 + 0.026 * Math.cos(i * 5);
    lump(0.422 * Math.sin(a) - 0.03, 0.49 + Math.sin(i * 4) * 0.066, 0.374 * Math.cos(a), r, r, r, i % 3 ? '#bf8951' : '#61544a');
  }
  for (const s of [-1, 1]) {
    lump(s * 0.179, 0.47, 0.371, 0.134, 0.131, 0.075, '#412b25');
    lump(s * 0.187, 0.579, 0.373, 0.162, 0.053, 0.065, '#c28a50', s * 0.29);
    const eye = new T.Mesh(new T.IcosahedronGeometry(0.075, 1), amber);
    eye.position.set(s * 0.176, 0.46, 0.429);
    eye.scale.x = 0.78;
    body.add(eye);
  }
  body.add(bake());
  lump(0, 0.079, 0, 0.024, 0.14, 0.024, '#788443', -0.2);
  lump(0.154, 0.237, 0, 0.18, 0.05, 0.094, '#95b740', 0.52);
  lump(-0.088, 0.182, 0, 0.138, 0.048, 0.084, '#659139', -0.34);
  const sprout = bake();
  sprout.position.set(-0.101, 0.742, -0.04);
  body.add(sprout);
  const hands = [-1, 1].map(s => {
    lump(0, 0, 0, 0.167, 0.21, 0.185, '#865336', s * 0.43, 1);
    for (let i = -1; i <= 1; i++) lump(i * 0.075, -0.074, 0.12, 0.066, 0.098, 0.083, '#ac7243');
    const hand = bake();
    body.add(hand);
    return { hand, s };
  });
  return { group, pose(time, { moving, attack, hurt }) {
    const phase = time * (moving ? 8 : 2.4);
    const sway = Math.sin(phase);
    const strike = Math.sin(attack * Math.PI);
    const stretch = Math.cos(phase * 2) * (moving ? 0.1 : 0.035) - hurt * 0.32 + strike * 0.12;
    body.scale.set(1 - stretch * 0.5, 1 + stretch, 1 - stretch * 0.5);
    body.rotation.z = sway * (moving ? 0.13 : 0.042);
    body.position.z = strike * 0.21 - hurt * 0.09;
    sprout.rotation.z = Math.sin(phase - 1) * 0.32 - hurt * 0.8;
    for (const { hand, s } of hands) {
      const step = moving ? s * sway : 0;
      hand.position.set(s * 0.458, 0.234 + 0.077 * Math.max(0, step) + strike * 0.12, 0.225 + step * 0.11 + strike * 0.185);
    }
  } };
}
