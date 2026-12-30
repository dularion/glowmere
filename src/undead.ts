import * as T from 'three';
import type { Beast } from './beasts.ts';

type Point = [number, number, number];
type Regalia = { skin: string; eyes: string; cloth: string; hood?: boolean; crown?: boolean; hat?: boolean; size?: number };

// Rigid anatomy. Bake the little pieces into one vertex-coloured mesh per moving bone.
export function undead({ skin, eyes, cloth, hood, crown, hat, size = 1 }: Regalia): Beast {
  const group = new T.Group();
  const surface = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 });
  const light = new T.MeshBasicMaterial({ color: eyes });
  const ivory = '#fff1cf', cavity = '#170f21', bronze = crown ? '#ffce67' : '#aa7844';
  const parts = new Map<T.Bone, { positions: number[]; colors: number[] }>();
  function joint(parent: T.Object3D, name: string, x: number, y: number, z: number) {
    const bone = new T.Bone();
    bone.position.set(x, y, z);
    bone.name = name;
    parent.add(bone);
    parts.set(bone, { positions: [], colors: [] });
    return bone;
  }
  function add(bone: T.Bone, geo: T.BufferGeometry, tint = skin) {
    const { positions, colors } = parts.get(bone)!;
    const c = new T.Color(tint);
    const p = geo.attributes.position;
    for (let i = 0; i < (geo.index?.count ?? p.count); i++) {
      const j = geo.index ? geo.index.getX(i) : i;
      positions.push(p.getX(j), p.getY(j), p.getZ(j));
      colors.push(c.r, c.g, c.b);
    }
    geo.dispose();
  }
  function lump(b: T.Bone, at: Point, radii: Point, color = skin) {
    add(b, new T.DodecahedronGeometry(1).scale(...radii).translate(...at), color);
  }
  function rod(b: T.Bone, from: Point, to: Point, r: number, end = r, color = skin) {
    const axis = new T.Vector3(...to).sub(new T.Vector3(...from));
    const mid = axis.clone().multiplyScalar(0.5).add(new T.Vector3(...from));
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.clone().normalize());
    add(b, new T.CylinderGeometry(end, r, axis.length(), 7).applyQuaternion(q).translate(mid.x, mid.y, mid.z), color);
  }

  const hips = joint(group, 'Pelvis', 0, 0.94, 0);
  hips.scale.setScalar(size);
  const chest = joint(hips, 'Spine', 0, 0.07, -0.035);
  const head = joint(chest, 'Skull', 0, 0.72, 0.105);
  const jaw = joint(head, 'Jaw', 0, -0.075, 0.015);
  lump(hips, [0, 0, 0], [0.19, 0.087, 0.104]);
  rod(hips, [0, 0.04, 0], [0, 0.108, 0], 0.19, 0.165, cloth);
  lump(hips, [0, 0.074, 0.177], [0.055, 0.046, 0.024], bronze);
  for (let i = 0; i < 10; i++) {
    const z = i < 7 ? -0.065 * Math.sin(i * 0.42) : (i - 7) * 0.035;
    rod(chest, [0, i * 0.066, z], [0, i * 0.066 + 0.069, z], 0.058, 0.043);
  }
  rod(chest, [0, 0.495, 0.125], [0, 0.24, 0.13], 0.047, 0.02, ivory);
  lump(head, [0, 0.036, -0.012], [0.19, 0.18, 0.174]);
  lump(head, [0, -0.047, 0.088], [0.156, 0.083, 0.092], ivory);
  add(head, new T.ConeGeometry(0.032, 0.062, 3).translate(0, -0.055, 0.177), cavity);
  lump(jaw, [0, -0.077, 0.109], [0.11, 0.037, 0.061]);
  for (let i = -2; i <= 2; i++) {
    const z = 0.159 - i * i * 0.004;
    add(head, new T.BoxGeometry(0.029, 0.041, 0.029).translate(i * 0.033, -0.105, z), ivory);
    add(jaw, new T.BoxGeometry(0.028, 0.033, 0.026).translate(i * 0.032, -0.052, z - 0.018), ivory);
  }
  if (hood) {
    lump(head, [0, 0.04, -0.078], [0.239, 0.253, 0.217], cloth);
    rod(head, [0, 0.158, -0.03], [0, 0.28, -0.17], 0.2, 0, cloth);
  }
  if (hat) {
    // A seaman's three-cornered hat: a low crown, and a brim turned up on three sides, bound with a tarnished cord.
    rod(head, [0, 0.12, -0.02], [0, 0.27, -0.02], 0.2, 0.17, cloth);
    rod(head, [0, 0.118, -0.02], [0, 0.14, -0.02], 0.34, 0.335, cloth);
    for (let i = 0; i < 3; i++) {
      const [x, z] = [Math.sin(i * 2.094 + Math.PI / 3), Math.cos(i * 2.094 + Math.PI / 3)];
      rod(head, [x * 0.22, 0.13, z * 0.22 - 0.02], [x * 0.32, 0.27, z * 0.32 - 0.02], 0.14, 0.04, cloth);
    }
    rod(head, [0, 0.142, -0.02], [0, 0.158, -0.02], 0.205, 0.2, bronze);
  }
  if (crown) {
    rod(head, [0, 0.117, 0], [0, 0.168, 0], 0.19, 0.204, bronze);
    for (let i = 0; i < 8; i++) {
      const x = Math.sin(i * Math.PI / 4), z = Math.cos(i * Math.PI / 4);
      rod(head, [x * 0.17, 0.15, z * 0.17], [x * 0.23, i % 2 ? 0.25 : 0.34, z * 0.23], 0.059, 0, bronze);
    }
  }

  const limbs = [-1, 1].map(s => {
    const side = s < 0 ? 'L' : 'R';
    lump(head, [s * 0.081, 0.012, 0.145], [0.076, 0.069, 0.043], cavity);
    rod(head, [s * 0.014, 0.051, 0.17], [s * 0.15, 0.088, 0.113], 0.029, 0.039, ivory);
    const eye = new T.Mesh(new T.OctahedronGeometry(0.033), light);
    eye.position.set(s * 0.08, 0.009, 0.188);
    head.add(eye);
    rod(jaw, [s * 0.123, 0, 0], [s * 0.085, -0.078, 0.105], 0.025);
    if (hood) rod(head, [s * 0.166, 0.118, 0.03], [s * 0.19, -0.18, 0.035], 0.068, 0.093, cloth);

    // Each rib curls from the spine around to the breastbone. The last two float.
    for (let i = 0; i < 6; i++) {
      const y = 0.468 - i * 0.061;
      const w = [0.179, 0.216, 0.229, 0.224, 0.205, 0.175][i] * s;
      const path = new T.CatmullRomCurve3([
        new T.Vector3(0, y, -0.077), new T.Vector3(w * 0.72, y - 0.01, -0.104),
        new T.Vector3(w, y - 0.046, 0.014), new T.Vector3(w * 0.72, y - 0.07, 0.112),
        new T.Vector3(i < 4 ? 0 : w * 0.45, y - 0.036, 0.134),
      ]);
      add(chest, new T.TubeGeometry(path, 12, 0.021 - i * 0.001, 5), i < 2 ? ivory : skin);
    }
    rod(chest, [0, 0.485, 0.102], [s * 0.297, 0.503, 0], 0.025, 0.04);
    lump(chest, [s * 0.154, 0.427, -0.092], [0.105, 0.109, 0.042]);
    lump(hips, [s * 0.134, 0.008, 0], [0.093, 0.103, 0.094]);
    const arm = joint(chest, side + ' shoulder', s * 0.295, 0.495, 0);
    const elbow = joint(arm, side + ' elbow', 0, -0.34, 0);
    const hand = joint(elbow, side + ' wrist', 0, -0.302, 0);
    const thigh = joint(hips, side + ' hip', s * 0.128, -0.032, 0);
    const knee = joint(thigh, side + ' knee', 0, -0.43, 0);
    const foot = joint(knee, side + ' ankle', 0, -0.426, 0);
    for (const [upper, lower, length, radius] of [[arm, elbow, 0.34, 0.039], [thigh, knee, 0.43, 0.05]] as const) {
      lump(upper, [0, 0, 0], [radius * 1.65, radius * 1.55, radius * 1.65]);
      rod(upper, [0, 0, 0], [0, -length, 0], radius, radius * 0.72);
      lump(lower, [0, 0, 0], [radius * 1.47, radius * 1.25, radius * 1.4], ivory);
      const reach = lower === knee ? 0.426 : 0.302;
      rod(lower, [0, 0, 0], [0, -reach, 0], radius * 0.85, radius * 0.6);
      rod(lower, [s * radius, 0, 0], [s * radius * 0.72, -reach, 0], radius * 0.4);
      rod(lower, [0, -reach + 0.085, 0], [0, -reach + 0.026, 0], radius * 1.4, radius * 1.25, cloth);
      rod(lower, [0, -reach + 0.04, 0], [0, -reach + 0.021, 0], radius * 1.36, radius * 1.4, bronze);
    }
    lump(foot, [0, 0, 0.037], [0.076, 0.054, 0.112]);
    lump(hand, [0, -0.046, 0], [0.055, 0.071, 0.062]);
    for (let i = 0; i < 4; i++) {
      const d = (i - 1.5) * 0.03;
      rod(foot, [d, 0, 0.071], [d * 1.3, -0.026, 0.197 - i * 0.011], 0.019, 0.015);
      rod(hand, [0, -0.065, d], [-0.025, s > 0 ? -0.115 : -0.157, d], 0.016, 0.012, ivory);
    }
    if (s > 0 || crown) {
      lump(arm, [0, 0.008, 0], [0.126, 0.099, 0.133], '#53475e');
      rod(arm, [0, -0.044, 0], [0, -0.065, 0], 0.124, 0.129, bronze);
    }
    if (s > 0) {
      rod(hand, [0, -0.06, -0.19], [0, -0.06, 0.12], 0.025, 0.025, cloth);
      lump(hand, [0, -0.06, -0.19], [0.048, 0.048, 0.051], bronze);
      rod(hand, [0, -0.21, 0.121], [0, 0.09, 0.121], 0.032, 0.032, bronze);
      add(hand, new T.CylinderGeometry(0.061, 0.082, 0.62, 4).scale(0.37, 1, 1).rotateX(Math.PI / 2).translate(0, -0.06, 0.438), '#b7bdcf');
      add(hand, new T.ConeGeometry(0.061, 0.18, 4).scale(0.37, 1, 1).rotateX(Math.PI / 2).translate(0, -0.06, 0.838), '#e2e8ff');
    }
    return { s, arm, elbow, hand, thigh, knee, foot };
  });
  for (const [bone, { positions, colors }] of parts) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    bone.add(new T.Mesh(geometry, surface));
  }

  return { group, pose(time, { moving, attack, hurt }) {
    const phase = time * 9;
    const breath = Math.sin(time * 2.2);
    const stride = moving ? Math.sin(phase) : 0;
    const swing = Math.sin(Math.PI * attack);
    const lift = attack < 0.45 ? Math.sin(attack / 0.45 * Math.PI / 2) : Math.max(0, 1 - (attack - 0.45) / 0.23);
    const cut = Math.sin(Math.PI * Math.max(0, (attack - 0.45) / 0.55));
    hips.position.y = size * (0.94 - 0.116 * stride ** 2);
    hips.rotation.y = stride * 0.12;
    chest.rotation.set(0.12 + 0.025 * breath + 0.29 * cut - 0.38 * hurt, -stride * 0.24 + 0.52 * lift - 0.46 * cut, hurt * 0.16);
    head.rotation.set(-0.1 - 0.18 * hurt, moving ? stride * 0.1 : Math.sin(time * 0.6) * 0.29, 0.075 * breath);
    jaw.rotation.x = 0.09 + 0.075 * breath + 0.48 * swing + 0.22 * hurt;
    for (const { s, arm, elbow, hand, thigh, knee, foot } of limbs) {
      const step = s * stride;
      const bend = 0.14 + (moving ? Math.max(0, s * Math.cos(phase)) * 0.73 : 0);
      thigh.rotation.set(-step * 0.53 - bend / 2, 0, s * 0.086);
      knee.rotation.x = bend;
      foot.rotation.set(-thigh.rotation.x - bend, s * 0.13, -s * 0.086);
      const armed = s > 0;
      arm.rotation.set(step * 0.38 + 0.11 - (armed ? 1.97 * lift + 0.69 * cut : 0.64 * swing), 0, s * (0.19 + 0.19 * lift));
      elbow.rotation.x = armed ? -0.52 - 0.59 * lift : -0.36 - 0.08 * breath;
      hand.rotation.set(armed ? 0.48 + 1.19 * cut : 0.13, armed ? 0.64 - 1.15 * cut : 0, 0);
    }
  } };
}
