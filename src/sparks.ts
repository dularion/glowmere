import * as THREE from 'three';
import { softDot } from './textures.ts';

/** Sparks that rise and twinkle over something worth a look: a thing a quest wants, a fallen creature that still carries something. */

const SPARKS = 28;
const SPARK_HEIGHT = 2.8;
let sparkDot: THREE.Texture | null = null;

/** A small cloud of sparks over a thing. Each spark has its own place, pace and beat, kept beside the points. */
export function sparkle(colour: string): THREE.Points {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
  sparkDot ??= softDot();
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ map: sparkDot, size: 0.2, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
  );
  points.frustumCulled = false;
  points.userData.tone = new THREE.Color(colour);
  points.userData.seeds = Array.from({ length: SPARKS }, () => ({ angle: Math.random() * 6.28, out: 0.12 + Math.random() * 0.45, pace: 0.3 + Math.random() * 0.5, start: Math.random() * SPARK_HEIGHT, beat: Math.random() * 6.28 }));
  return points;
}

/** Moves the sparks: they drift upwards in a slow spiral, glint, and fade out at the top. */
export function twinkle(points: THREE.Points, time: number): void {
  const position = points.geometry.attributes.position as THREE.BufferAttribute;
  const colour = points.geometry.attributes.color as THREE.BufferAttribute;
  const tone = points.userData.tone as THREE.Color;
  const seeds = points.userData.seeds as { angle: number; out: number; pace: number; start: number; beat: number }[];
  seeds.forEach((seed, i) => {
    const y = (seed.start + time * seed.pace) % SPARK_HEIGHT;
    const turn = seed.angle + y * 1.4;
    position.setXYZ(i, Math.sin(turn) * seed.out, 0.2 + y, Math.cos(turn) * seed.out);
    const glint = Math.pow(0.5 + 0.5 * Math.sin(time * 5 + seed.beat), 3);
    const shine = Math.min(y * 3, 1) * (1 - y / SPARK_HEIGHT) * (0.25 + 1.6 * glint);
    colour.setXYZ(i, tone.r * shine, tone.g * shine, tone.b * shine);
  });
  position.needsUpdate = true;
  colour.needsUpdate = true;
}
