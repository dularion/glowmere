import * as THREE from 'three';
import { softDot } from './textures.ts';

export interface HorizonLook {
  /** The sky's colour where it meets the land: the farthest mountains are almost of it. */
  haze: string;
  /** The colour of what is dark and near, which the nearer mountains lean towards. */
  near: string;
  seed: number;
  /**
   * Where the land has no rim and lies open to water: there a wooded shore with a few lit windows closes the view.
   * `towards` is the way to look from the land's middle (0 is south, a quarter turn is east), `spread` how far the
   * shore runs to either side of that, `out` how far away it lies. The land's water has to reach it. The lights
   * are given as `#rrggbb`.
   */
  shore?: { towards: number; spread: number; out: number; lights: string };
}

/**
 * What stands beyond a land's own rim of hills, where nobody walks: two lines of mountains, the farther one paler,
 * as mountains are in haze, and a few long clouds low in the sky. They are plain silhouettes that the fog does not
 * swallow, tall enough to look over the rim from anywhere in the land, so that the sky does not end on a bare edge.
 * Where the rim is open to water, a far shore stands in front of them.
 */
export function horizon(look: HorizonLook): THREE.Group {
  const group = new THREE.Group();
  let state = look.seed;
  const rand = (): number => ((state = (state * 16807) % 2147483647) % 100000) / 100000;
  const [haze, near] = [new THREE.Color(look.haze), new THREE.Color(look.near)];
  const flat = (colour: THREE.ColorRepresentation, more: THREE.MeshBasicMaterialParameters = {}): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ color: colour, fog: false, ...more });

  /** A line of mountains all the way round: so far out, between so low and so high, of one tone that pales into the haze towards its foot. */
  const range = (out: number, low: number, high: number, depth: number): void => {
    const steps = 360;
    const [spots, tones]: [number[], number[]] = [[], []];
    const tone = haze.clone().lerp(near, depth);
    const foot = tone.clone().lerp(haze, 0.6);
    const [a, b, c] = [rand() * 6.28, rand() * 6.28, rand() * 6.28];
    for (let k = 0; k <= steps; k++) {
      // Whole turns only, so the line closes on itself: long swells, and crags on them.
      const turn = (k / steps) * Math.PI * 2;
      const swell = 0.5 + 0.5 * (Math.sin(turn * 3 + a) * 0.5 + Math.sin(turn * 7 + b) * 0.3 + Math.sin(turn * 17 + c) * 0.2);
      const crags = Math.abs(Math.sin(turn * 29 + b)) * 0.2 + Math.abs(Math.sin(turn * 53 + a)) * 0.1;
      spots.push(Math.sin(turn) * out, 0, Math.cos(turn) * out, Math.sin(turn) * out, low + (high - low) * (swell + crags), Math.cos(turn) * out);
      tones.push(foot.r, foot.g, foot.b, tone.r, tone.g, tone.b);
    }
    const strip = new THREE.BufferGeometry();
    strip.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
    strip.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
    strip.setIndex(Array.from({ length: steps }, (_, k) => [k * 2, k * 2 + 2, k * 2 + 1, k * 2 + 1, k * 2 + 2, k * 2 + 3]).flat());
    group.add(new THREE.Mesh(strip, flat('#ffffff', { vertexColors: true, side: THREE.DoubleSide })));
  };
  range(392, 70, 118, 0.2);
  range(330, 46, 82, 0.5);

  if (look.shore) {
    const { towards, spread, out } = look.shore;
    const turnAt = (share: number): number => towards + (share * 2 - 1) * spread;
    // Treetops, every two metres one, dark against the mountains.
    const steps = Math.round((spread * out) / 1);
    const [spots, tones]: [number[], number[]] = [[], []];
    const foot = near.clone().lerp(haze, 0.45);
    const lie = rand() * 6.28;
    for (let k = 0; k <= steps; k++) {
      const turn = turnAt(k / steps);
      const top = 5 + 3 * (0.5 + 0.5 * Math.sin(turn * 9 + lie)) + rand() * 3.2 - (k % 2 ? 0 : 1.6);
      spots.push(Math.sin(turn) * out, -1, Math.cos(turn) * out, Math.sin(turn) * out, top, Math.cos(turn) * out);
      tones.push(foot.r, foot.g, foot.b, near.r, near.g, near.b);
    }
    const trees = new THREE.BufferGeometry();
    trees.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
    trees.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
    trees.setIndex(Array.from({ length: steps }, (_, k) => [k * 2, k * 2 + 2, k * 2 + 1, k * 2 + 1, k * 2 + 2, k * 2 + 3]).flat());
    group.add(new THREE.Mesh(trees, flat('#ffffff', { vertexColors: true, side: THREE.DoubleSide })));

    // A few houses along the shore have their lamps lit, and the water carries each light a little way towards the land.
    const warm = new THREE.Color(look.shore.lights);
    const [windows, gleams, glints]: [number[], number[], number[]] = [[], [], []];
    for (let k = 0; k < 14; k++) {
      const turn = turnAt(rand());
      const [sx, sz] = [Math.sin(turn), Math.cos(turn)];
      windows.push(sx * (out - 1), 1.6 + rand() * 2.4, sz * (out - 1));
      for (const [side, far, bright] of [[-1, out - 3, 0.5], [1, out - 3, 0.5], [1, out - 24, 0], [-1, out - 3, 0.5], [1, out - 24, 0], [-1, out - 24, 0]] as const) {
        gleams.push(sx * far + sz * side * 0.5, -0.3, sz * far - sx * side * 0.5);
        glints.push(warm.r * bright, warm.g * bright, warm.b * bright);
      }
    }
    const lit = new THREE.BufferGeometry();
    lit.setAttribute('position', new THREE.Float32BufferAttribute(windows, 3));
    group.add(new THREE.Points(lit, new THREE.PointsMaterial({ color: warm, map: softDot(), size: 3.4, transparent: true, depthWrite: false, fog: false })));
    const gleam = new THREE.BufferGeometry();
    gleam.setAttribute('position', new THREE.Float32BufferAttribute(gleams, 3));
    gleam.setAttribute('color', new THREE.Float32BufferAttribute(glints, 3));
    group.add(new THREE.Mesh(gleam, flat('#ffffff', { vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide })));

    // Mist lies on the far water and hides where the shore begins.
    const mist = new THREE.Mesh(new THREE.CylinderGeometry(out - 6, out - 6, 9, Math.round(spread * 40), 1, true, towards - spread, spread * 2), flat(haze, { alphaMap: fadeUp(), transparent: true, depthWrite: false, side: THREE.BackSide }));
    mist.position.y = 3.5;
    group.add(mist);
  }

  // Long thin clouds low in the sky, a shade lighter than it.
  const cloud = flat(haze.clone().lerp(new THREE.Color('#ffffff'), 0.22), { map: softDot(), transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide });
  for (let k = 0; k < 9; k++) {
    const turn = rand() * Math.PI * 2;
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(110 + rand() * 120, 7 + rand() * 9), cloud);
    streak.position.set(Math.sin(turn) * 372, 120 + rand() * 80, Math.cos(turn) * 372);
    streak.lookAt(0, streak.position.y, 0);
    group.add(streak);
  }

  // All of this is drawn without the haze and in the colours of the night it was made for. By day the land in front
  // of it grows light and it stood there as a dark band under a pale sky (Antonia, 2026-12-30: "this looks weird in
  // daytime"). So it is told the hour: by day every tone goes most of the way to the day's haze, as far hills do in
  // daylight, and the lit windows and their gleam on the water go out.
  const tinted: { colours: THREE.BufferAttribute; night: Float32Array }[] = [];
  const plain: { material: THREE.MeshBasicMaterial; night: THREE.Color }[] = [];
  const glows: { material: THREE.Material; full: number }[] = [];
  group.traverse((part) => {
    if (part instanceof THREE.Points) return void glows.push({ material: part.material as THREE.Material, full: (part.material as THREE.Material).opacity });
    if (!(part instanceof THREE.Mesh)) return;
    const material = part.material as THREE.MeshBasicMaterial;
    if (material.blending === THREE.AdditiveBlending) return void glows.push({ material, full: material.opacity });
    const colours = part.geometry.getAttribute('color') as THREE.BufferAttribute | undefined;
    if (material.vertexColors && colours) tinted.push({ colours, night: Float32Array.from(colours.array as ArrayLike<number>) });
    else if (!plain.some((one) => one.material === material)) plain.push({ material, night: material.color.clone() });
  });
  let shown = '';
  HORIZONS.push((air, day) => {
    const key = `${air.getHexString()} ${day.toFixed(2)}`;
    if (key === shown) return;
    shown = key;
    const share = day * BY_DAY;
    const to = [air.r, air.g, air.b];
    for (const { colours, night } of tinted) {
      const tones = colours.array as Float32Array;
      for (let i = 0; i < tones.length; i++) tones[i] = night[i] + (to[i % 3] - night[i]) * share;
      colours.needsUpdate = true;
    }
    for (const { material, night } of plain) material.color.copy(night).lerp(air, share);
    for (const { material, full } of glows) material.opacity = full * (1 - day);
  });
  return group;
}

/** How far the horizon's tones go towards the day's haze at full day: not all the way, or there would be no hills left to see. */
const BY_DAY = 0.84;
const HORIZONS: ((air: THREE.Color, day: number) => void)[] = [];
/** Tells every horizon the hour: the colour of the air just now, and how much of the day is in it (0 at night, 1 at noon). */
export function horizonsAt(air: THREE.Color, day: number): void {
  for (const tell of HORIZONS) tell(air, day);
}

/** A picture that is solid at its lower edge and gone at its upper one: for mist that thins upwards. */
function fadeUp(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 64;
  const pen = canvas.getContext('2d')!;
  const fade = pen.createLinearGradient(0, 64, 0, 0);
  fade.addColorStop(0, 'rgb(190, 190, 190)');
  fade.addColorStop(1, 'rgb(0, 0, 0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(canvas);
}
