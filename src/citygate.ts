import * as THREE from 'three';
import { Parts, strand } from './townparts.ts';

/**
 * The gate of Amberford: a gatehouse of pale stone with a tall pointed archway between two round towers under jade
 * spires, and a curtain wall that runs off into the hills on both sides. It stands at the south end of the Willow
 * Road and, the same again, on the town's own side. Nothing of the town is built behind it: whoever steps into the
 * archway is in the next land, and a made-up street there would only show a town that is not the real one
 * (Antonia, 2026-12-29). Its banners and lanterns are on its -z face; turn it to make them look the other way.
 *
 * `walls` are the circles a walker cannot enter, measured from the gate's own middle.
 */
export function cityGate(stone: THREE.MeshStandardMaterial): { group: THREE.Group; walls: { x: number; z: number; r: number }[] } {
  const wall = stone.clone();
  wall.color.set('#d3cde0');
  const roof = new THREE.MeshStandardMaterial({ color: '#2f7d77', roughness: 0.55, flatShading: true });
  const trim = new THREE.MeshStandardMaterial({ color: '#c98f4e', roughness: 0.35, metalness: 0.7 });
  const dark = new THREE.MeshStandardMaterial({ color: '#221f2b', roughness: 1 });
  const cloth = new THREE.MeshStandardMaterial({ color: '#5b3f90', roughness: 0.9, side: THREE.DoubleSide });
  const lit = new THREE.MeshBasicMaterial({ color: '#ffd9a0', side: THREE.DoubleSide });
  const cool = new THREE.MeshBasicMaterial({ color: '#a8e6ff' });
  const parts = new Parts();
  const box = (material: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number): void => void parts.add(material, new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  const round = (material: THREE.Material, top: number, foot: number, h: number, x: number, y: number, z: number, sides = 10): void => void parts.add(material, new THREE.CylinderGeometry(top, foot, h, sides).translate(x, y, z));
  /** A lit window: a tall narrow pane that looks along `turn`. */
  const pane = (x: number, y: number, z: number, turn: number, tall = 2.2): void => void parts.add(lit, new THREE.PlaneGeometry(0.7, tall).rotateY(turn).translate(x, y, z));
  /** A round tower under a spire, a crystal at its tip, windows up its front and back. */
  const tower = (x: number, z: number, r: number, high: number): void => {
    round(wall, r, r * 1.1, high + 2, x, high / 2 - 1, z);
    round(wall, r * 1.2, r * 1.05, 1, x, high + 0.3, z);
    parts.add(roof, new THREE.ConeGeometry(r * 1.32, high * 0.48, 10).translate(x, high + 0.8 + high * 0.24, z));
    parts.add(cool, new THREE.OctahedronGeometry(0.45, 0).scale(1, 1.8, 1).translate(x, high + 1.2 + high * 0.48, z));
    for (const [y, side] of [[high * 0.5, 1], [high * 0.76, 1], [high * 0.62, -1]] as const) pane(x, y, z - side * (r * 1.06 + 0.02), side > 0 ? Math.PI : 0);
  };

  // The gatehouse: one front of stone with the archway cut out of it, as deep as a wagon is long.
  const arch = (x: number): number => 9.4 - (Math.abs(x) / 3.1) ** 1.6 * 4;
  const front = new THREE.Shape();
  front.moveTo(-6, -2);
  front.lineTo(-6, 13);
  front.lineTo(6, 13);
  front.lineTo(6, -2);
  front.lineTo(3.1, -2);
  for (let x = 3.1; x >= -3.1; x -= 0.31) front.lineTo(x, arch(x));
  front.lineTo(-3.1, -2);
  front.closePath();
  parts.add(wall, new THREE.ExtrudeGeometry(front, { depth: 4.4, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -2.2));
  // Battlements along its top, a band of copper round the arch on both faces, a crystal over its point.
  for (let x = -5.4; x <= 5.41; x += 1.8) box(wall, 1, 1.1, 4.6, x, 13.5, 0);
  for (const z of [-2.26, 2.26]) {
    const rim: [number, number, number][] = [];
    for (let x = -3.1; x <= 3.11; x += 0.31) rim.push([x, arch(x) + 0.12, z]);
    parts.add(trim, strand([[-3.1, 0, z], ...rim, [3.1, 0, z]], 0.13, 48));
    parts.add(cool, new THREE.OctahedronGeometry(0.42, 0).scale(1, 1.7, 0.6).translate(0, 10.5, z));
  }
  // The portcullis, drawn up into the point of the arch.
  for (let x = -2.4; x <= 2.41; x += 0.6) box(dark, 0.11, 2.3, 0.11, x, arch(x) - 1.15, 0);
  box(dark, 5.2, 0.12, 0.12, 0, 6.2, 0);
  // The two gate towers, each with a banner, and a hanging lantern on either side of the archway.
  for (const side of [-1, 1]) {
    tower(side * 8.6, 0, 3.4, 16);
    parts.add(cloth, new THREE.PlaneGeometry(1.7, 6.2).translate(side * 8.6, 8.4, -3.72));
    box(trim, 2.1, 0.14, 0.14, side * 8.6, 11.6, -3.74);
    box(trim, 0.08, 1.4, 0.08, side * 3.9, 6.1, -2.5);
    parts.add(lit, new THREE.OctahedronGeometry(0.3, 0).scale(1, 1.5, 1).translate(side * 3.9, 5.2, -2.5));
  }
  // The curtain wall, with a lesser tower on it, running off into the hills.
  for (const side of [-1, 1]) {
    box(wall, 66, 11, 2.4, side * 44.8, 3.5, 0);
    for (let x = 12.4; x < 77; x += 2.4) box(wall, 1.2, 1, 2.6, side * x, 9.5, 0);
    tower(side * 32, 0, 2.7, 13);
  }

  const group = parts.build();
  // Warm light at the archway: one lantern on each side, and one inside it so the passage glows.
  for (const [x, y, z, strength] of [[-3.9, 5, -3.2, 16], [3.9, 5, -3.2, 16], [0, 6.4, 0.6, 12]]) {
    const light = new THREE.PointLight('#ffc37a', strength, 22, 2);
    light.position.set(x, y, z);
    group.add(light);
  }

  const walls: { x: number; z: number; r: number }[] = [];
  for (const side of [-1, 1]) {
    walls.push({ x: side * 8.6, z: 0, r: 3.9 }, { x: side * 4.7, z: -1.1, r: 1.6 }, { x: side * 4.7, z: 1.1, r: 1.6 }, { x: side * 32, z: 0, r: 3.1 });
    for (let x = 12.2; x < 70; x += 2.6) walls.push({ x: side * x, z: 0, r: 1.8 });
  }
  return { group, walls };
}
