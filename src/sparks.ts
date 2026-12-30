import * as THREE from 'three';
import { softDot } from './textures.ts';

/** Sparks that rise and twinkle over something worth a look: a thing a quest wants, a fallen creature that still carries something. */

const SPARKS = 28;
const SPARK_HEIGHT = 2.8;
/**
 * From how near the sparks shine at full strength, and from how far they are not seen at all. They mark what lies
 * close by. The haze does not dim them, so without this they glittered across a whole land.
 */
const SPARKS_NEAR = 14;
const SPARKS_FAR = 26;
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

/**
 * Moves the sparks: they drift upwards in a slow spiral, glint, and fade out at the top. `away` is how far off the
 * player stands: from further away they grow faint and then are gone.
 */
export function twinkle(points: THREE.Points, time: number, away = 0): void {
  const position = points.geometry.attributes.position as THREE.BufferAttribute;
  const colour = points.geometry.attributes.color as THREE.BufferAttribute;
  const seen = 1 - THREE.MathUtils.smoothstep(away, SPARKS_NEAR, SPARKS_FAR);
  // Out of sight they are put out once and then left alone.
  if (seen <= 0) {
    if (!points.userData.dark) {
      (colour.array as Float32Array).fill(0);
      colour.needsUpdate = true;
      points.userData.dark = true;
    }
    return;
  }
  points.userData.dark = false;
  const tone = points.userData.tone as THREE.Color;
  const seeds = points.userData.seeds as { angle: number; out: number; pace: number; start: number; beat: number }[];
  seeds.forEach((seed, i) => {
    const y = (seed.start + time * seed.pace) % SPARK_HEIGHT;
    const turn = seed.angle + y * 1.4;
    position.setXYZ(i, Math.sin(turn) * seed.out, 0.2 + y, Math.cos(turn) * seed.out);
    const glint = Math.pow(0.5 + 0.5 * Math.sin(time * 5 + seed.beat), 3);
    const shine = seen * Math.min(y * 3, 1) * (1 - y / SPARK_HEIGHT) * (0.25 + 1.6 * glint);
    colour.setXYZ(i, tone.r * shine, tone.g * shine, tone.b * shine);
  });
  position.needsUpdate = true;
  colour.needsUpdate = true;
}

const FLARE_SPARKS = 90;
const FLARE_TIME = 2.2;

/**
 * A new level: sparks fly out from the figure and fall, and a soft golden glow swells round it and fades. Add
 * `group` to the figure; call `update` every frame until it returns false, then take the group away again.
 */
export function flare(): { group: THREE.Group; update(dt: number): boolean } {
  sparkDot ??= softDot();
  const group = new THREE.Group();
  const position = new THREE.BufferAttribute(new Float32Array(FLARE_SPARKS * 3), 3);
  const colour = new THREE.BufferAttribute(new Float32Array(FLARE_SPARKS * 3), 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', colour);
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ map: sparkDot, size: 0.16, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  points.frustumCulled = false;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkDot, color: '#ffd98a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  glow.position.y = 1;
  group.add(glow, points);
  // Each spark leaves the body at some height, outwards and up, and lives a little shorter or longer.
  const sparks = Array.from({ length: FLARE_SPARKS }, () => {
    const turn = Math.random() * Math.PI * 2;
    const out = 0.9 + Math.random() * 2.3;
    return { x: Math.sin(turn) * 0.2, y: 0.4 + Math.random() * 1.2, z: Math.cos(turn) * 0.2, vx: Math.sin(turn) * out, vy: 1.4 + Math.random() * 3.2, vz: Math.cos(turn) * out, life: 1.1 + Math.random() * 1.1, beat: Math.random() * 6.28 };
  });
  const tone = new THREE.Color('#ffe2a0');
  let age = 0;
  return {
    group,
    update(dt) {
      age += dt;
      sparks.forEach((spark, i) => {
        spark.vy -= 3.4 * dt;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        spark.z += spark.vz * dt;
        // The air slows them, so they hang for a moment before they fall.
        spark.vx *= 1 - 1.6 * dt;
        spark.vz *= 1 - 1.6 * dt;
        position.setXYZ(i, spark.x, spark.y, spark.z);
        const left = Math.max(1 - age / spark.life, 0);
        const shine = left * (0.5 + 1.3 * Math.pow(0.5 + 0.5 * Math.sin(age * 14 + spark.beat), 2));
        colour.setXYZ(i, tone.r * shine, tone.g * shine, tone.b * shine);
      });
      position.needsUpdate = true;
      colour.needsUpdate = true;
      // The glow comes up fast and goes slowly.
      const swell = Math.min(age / 0.18, 1) * Math.max(1 - age / 1.3, 0);
      glow.material.opacity = 0.5 * swell;
      glow.scale.setScalar(2 + 1.4 * Math.min(age / 0.5, 1));
      if (age < FLARE_TIME) return true;
      // Done: what was made for this one flare is given back. The dot's picture is shared and stays.
      geometry.dispose();
      points.material.dispose();
      glow.material.dispose();
      return false;
    },
  };
}

const MEND_MOTES = 64;
const MEND_TIME = 2.1;

/** The colours of a rise of motes: the light that swells about the figure and how strong it gets, the motes and the few pale ones, and their size. */
export interface Rising { glow: string; swell: number; mote: string; pale: string; size: number }
const MENDING: Rising = { glow: '#6dffa0', swell: 0.3, mote: '#7dff9c', pale: '#e6ffe9', size: 0.2 };
/** A new level: the same rise in gold, larger and brighter (a playtester, 2026-12-30: "more visual feedback when you level up"). */
export const RISEN: Rising = { glow: '#ffcf6a', swell: 0.62, mote: '#ffd27a', pale: '#fff6dc', size: 0.3 };

/**
 * Mending: green motes rise round the figure in a slow spiral, from the feet to over the head, and a soft green
 * light swells about it and fades. Used like `flare`: add `group` to the figure, call `update` every frame until
 * it returns false, then take the group away again.
 */
export function mending(tones: Rising = MENDING): { group: THREE.Group; update(dt: number): boolean } {
  sparkDot ??= softDot();
  const group = new THREE.Group();
  const position = new THREE.BufferAttribute(new Float32Array(MEND_MOTES * 3), 3);
  const colour = new THREE.BufferAttribute(new Float32Array(MEND_MOTES * 3), 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', colour);
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ map: sparkDot, size: tones.size, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  points.frustumCulled = false;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkDot, color: tones.glow, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  glow.position.y = 1.05;
  group.add(glow, points);
  // Each mote sets out a little later than the last, at its own distance from the body, and climbs at its own pace.
  const motes = Array.from({ length: MEND_MOTES }, (_, i) => ({
    turn: Math.random() * Math.PI * 2,
    out: 0.28 + Math.random() * 0.34,
    wait: (i / MEND_MOTES) * 0.9 + Math.random() * 0.15,
    pace: 1.5 + Math.random() * 1.1,
    spin: (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random() * 1.6),
    beat: Math.random() * 6.28,
    // Most are leaf green, a few almost white.
    tone: new THREE.Color(Math.random() < 0.22 ? tones.pale : tones.mote),
  }));
  let age = 0;
  return {
    group,
    update(dt) {
      age += dt;
      const ending = 1 - THREE.MathUtils.smoothstep(age, MEND_TIME - 0.5, MEND_TIME);
      motes.forEach((mote, i) => {
        const since = age - mote.wait;
        const y = Math.max(since, 0) * mote.pace;
        const turn = mote.turn + mote.spin * Math.max(since, 0);
        // They draw in a little as they rise, so the light closes over the head.
        const out = mote.out * (1 - 0.35 * Math.min(y / 2.3, 1));
        position.setXYZ(i, Math.sin(turn) * out, 0.05 + y, Math.cos(turn) * out);
        const shine = since < 0 ? 0 : ending * Math.min(since / 0.12, 1) * Math.max(1 - y / 2.4, 0) * (0.55 + 1.2 * Math.pow(0.5 + 0.5 * Math.sin(age * 11 + mote.beat), 2));
        colour.setXYZ(i, mote.tone.r * shine, mote.tone.g * shine, mote.tone.b * shine);
      });
      position.needsUpdate = true;
      colour.needsUpdate = true;
      const swell = Math.min(age / 0.25, 1) * Math.max(1 - age / 1.6, 0);
      glow.material.opacity = tones.swell * swell;
      glow.scale.set(1.4 + 0.4 * Math.min(age / 0.6, 1), 2.4 + 0.5 * Math.min(age / 0.6, 1), 1);
      if (age < MEND_TIME) return true;
      geometry.dispose();
      points.material.dispose();
      glow.material.dispose();
      return false;
    },
  };
}

/**
 * The light a caster gathers between the hands: a white heart in a soft glow, and motes that circle it on rings of
 * their own, each drawing a short tail behind it. Its size is its group's scale; `tint` gives it the spell's colour,
 * and `update` moves the motes on.
 */
export function spellOrb(): { group: THREE.Group; tint(colour: string): void; update(time: number): void } {
  sparkDot ??= softDot();
  const MOTES = 34;
  const TAIL = 4;
  const group = new THREE.Group();
  const colour = new THREE.Color('#8ff5e4');
  const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));
  const glow = new THREE.SpriteMaterial({ map: sparkDot, color: colour, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const halo = new THREE.Sprite(glow);
  const position = new THREE.BufferAttribute(new Float32Array(MOTES * TAIL * 3), 3);
  const shade = new THREE.BufferAttribute(new Float32Array(MOTES * TAIL * 3), 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', shade);
  const motes = new THREE.Points(geometry, new THREE.PointsMaterial({ map: sparkDot, size: 0.045, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  // The motes move every frame, so their bounds say nothing: they are always drawn.
  motes.frustumCulled = false;
  let seed = 4421;
  const rand = (): number => ((seed = (seed * 16807) % 2147483647) % 10000) / 10000;
  // Each mote has a ring of its own: how wide, how fast and which way round, and how the ring is tipped.
  const rings = Array.from({ length: MOTES }, (_, at) => ({ wide: 1.1 + rand() * 1.9, speed: (1.8 + rand() * 3) * (at % 2 ? 1 : -1), tip: rand() * Math.PI, turn: rand() * Math.PI * 2, from: rand() * Math.PI * 2 }));
  group.add(halo, heart, motes);
  return {
    group,
    tint(next) {
      colour.set(next);
      glow.color.copy(colour);
      (heart.material as THREE.MeshBasicMaterial).color.set('#ffffff').lerp(colour, 0.3);
    },
    update(time) {
      heart.scale.setScalar(1 + Math.sin(time * 11) * 0.14);
      halo.scale.setScalar(5.5 + Math.sin(time * 7) * 0.6);
      glow.opacity = 0.8 + Math.sin(time * 13) * 0.12;
      rings.forEach((ring, at) => {
        for (let k = 0; k < TAIL; k++) {
          // The tail is the mote itself a moment ago, fainter the longer ago.
          const round = ring.from + ring.speed * (time - k * 0.045);
          const wide = ring.wide * (1 + 0.16 * Math.sin(time * 3 + at));
          const [x, flat] = [Math.cos(round) * wide, Math.sin(round) * wide];
          const [up, deep] = [flat * Math.sin(ring.tip), flat * Math.cos(ring.tip)];
          const i = at * TAIL + k;
          position.setXYZ(i, x * Math.cos(ring.turn) + deep * Math.sin(ring.turn), up, deep * Math.cos(ring.turn) - x * Math.sin(ring.turn));
          const bright = (1 - k / TAIL) ** 1.6 * (0.7 + 0.3 * Math.sin(time * 9 + at * 1.7));
          shade.setXYZ(i, colour.r * bright + (k ? 0 : 0.25), colour.g * bright + (k ? 0 : 0.25), colour.b * bright + (k ? 0 : 0.25));
        }
      });
      position.needsUpdate = true;
      shade.needsUpdate = true;
    },
  };
}

/**
 * A boon laid on someone (Antonia, 2026-12-30: "the icon that you chose to show the buff ... semi-transparent
 * floating above their heads for a short moment, maybe pulsating, then going away again"): the boon's icon as a
 * round sign that comes up over the head, beats a few times, drifts up and fades. One picture a kind of icon,
 * kept; `picture` is the address of the icon as the bars show it. Used like `flare`: add `sign`, call `update`
 * every frame until it returns false, then take it away.
 */
const boonPictures = new Map<string, THREE.CanvasTexture>();
const BOON_SHOWN = 1.9;
function boonPicture(picture: string): THREE.CanvasTexture {
  const kept = boonPictures.get(picture);
  if (kept) return kept;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  boonPictures.set(picture, texture);
  const image = new Image();
  image.onload = () => {
    const pen = canvas.getContext('2d');
    if (!pen) return;
    // The icon in a round frame with a pale rim, so it reads as a sign and not as a tile.
    pen.save();
    pen.beginPath();
    pen.arc(64, 64, 58, 0, Math.PI * 2);
    pen.clip();
    pen.drawImage(image, 0, 0, 128, 128);
    pen.restore();
    pen.lineWidth = 5;
    pen.strokeStyle = 'rgba(255, 240, 200, 0.9)';
    pen.beginPath();
    pen.arc(64, 64, 58, 0, Math.PI * 2);
    pen.stroke();
    texture.needsUpdate = true;
  };
  image.src = picture;
  return texture;
}
export function boonSign(picture: string, high: number): { sign: THREE.Sprite; update(dt: number): boolean } {
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: boonPicture(picture), transparent: true, opacity: 0, depthWrite: false, fog: false }));
  sign.position.y = high;
  let age = 0;
  return {
    sign,
    update(dt) {
      age += dt;
      const size = 0.62 * (0.5 + 0.5 * Math.min(age / 0.18, 1)) * (1 + 0.09 * Math.sin(age * 10));
      sign.scale.set(size, size, 1);
      sign.position.y = high + 0.22 * age;
      sign.material.opacity = 0.8 * Math.min(age / 0.15, 1) * (1 - THREE.MathUtils.smoothstep(age, BOON_SHOWN - 0.6, BOON_SHOWN));
      if (age < BOON_SHOWN) return true;
      sign.material.dispose();
      return false;
    },
  };
}

/**
 * A wash of light that runs out over the ground from where a boon for a whole party was called, and fades as it
 * goes (Antonia, 2026-12-30, of the first one, a band with two hard edges: "can the glow over the ground be more
 * like a gradient?"). It has no edge anywhere: brightest at its crest, a short soft front before that, and behind
 * it a long tail that thins out towards the caster. It lies on the ground as it finds it (`ground` gives the
 * height at a spot), so it runs over rises and into dips and no part of it is buried.
 */
const RING_RUNS = 1.25;
const RING_REACH = 12;
const RING_PARTS = 72;
/** Across the wash from the tail's end (0) over the crest (1) to the front's end (2): how bright it is there. */
const RING_ROWS: [along: number, bright: number][] = [[0, 0], [0.25, 0.08], [0.5, 0.22], [0.72, 0.44], [0.88, 0.72], [1, 0.95], [1.35, 0.5], [1.7, 0.14], [2, 0]];
export function boonRing(colour: string, at: { x: number; z: number }, ground: (x: number, z: number) => number): { ring: THREE.Mesh; update(dt: number): boolean } {
  const rows = RING_ROWS.length;
  const place = new THREE.BufferAttribute(new Float32Array((RING_PARTS + 1) * rows * 3), 3);
  // The light is added to the picture, so a corner's grey is how much of the colour shows there.
  const bright = new Float32Array((RING_PARTS + 1) * rows * 3);
  for (let i = 0; i <= RING_PARTS; i++) for (const [r, [, share]] of RING_ROWS.entries()) bright.fill(share, (i * rows + r) * 3, (i * rows + r) * 3 + 3);
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', place);
  shape.setAttribute('color', new THREE.BufferAttribute(bright, 3));
  const faces: number[] = [];
  for (let i = 0; i < RING_PARTS; i++) for (let r = 0; r < rows - 1; r++) {
    const [here, next] = [i * rows + r, (i + 1) * rows + r];
    faces.push(here, here + 1, next, here + 1, next + 1, next);
  }
  shape.setIndex(faces);
  const look = new THREE.MeshBasicMaterial({ color: colour, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const ring = new THREE.Mesh(shape, look);
  ring.frustumCulled = false;
  let age = 0;
  return {
    ring,
    update(dt) {
      age += dt;
      const gone = Math.min(age / RING_RUNS, 1);
      // Quick at first, slower as it spreads; the tail grows longer and the front softer as it goes.
      const crest = 0.6 + (RING_REACH - 0.6) * (1 - (1 - gone) ** 2);
      const [tail, front] = [2 + 4 * gone, 0.6 + 0.8 * gone];
      for (let i = 0; i <= RING_PARTS; i++) {
        const turn = (i / RING_PARTS) * Math.PI * 2;
        const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
        for (const [r, [along]] of RING_ROWS.entries()) {
          const far = Math.max(along <= 1 ? crest - tail * (1 - along) : crest + front * (along - 1), 0);
          const [x, z] = [at.x + sin * far, at.z + cos * far];
          place.setXYZ(i * rows + r, x, ground(x, z) + 0.1, z);
        }
      }
      place.needsUpdate = true;
      look.opacity = 0.8 * Math.min(age / 0.1, 1) * (1 - gone) ** 1.2;
      if (age < RING_RUNS) return true;
      shape.dispose();
      look.dispose();
      return false;
    },
  };
}

/** The colours of the rise of motes round whoever a boon reaches: the boon's own. */
export const boonTones = (colour: string): Rising => ({ glow: colour, swell: 0.34, mote: colour, pale: '#ffffff', size: 0.2 });
