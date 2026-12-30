import * as THREE from 'three';
import type { Air } from './lands.ts';

/**
 * Day and night (Antonia, 2026-12-29: "lets add day and night cycles"). The world has one clock, read off the clock
 * on the wall, so everyone sees the same hour without the server saying it: a whole day lasts `DAY_MINUTES` real
 * minutes. Night runs from nine to five, the day from half past seven to half past six, with dawn and dusk between.
 *
 * Every land's own air (`Air` in src/lands.ts) is its look at one time of the day: the elven lands at night, the
 * Sheaflands and the sea on a warm evening (`time`). From it the two other looks are worked out here, and what
 * shows at an hour is laid between the three. Under a roof and under ground nothing changes.
 */
export const DAY_MINUTES = 40;
/** Until Antonia has seen it and let it out, the day turns on the development copy only: elsewhere every land keeps its own look. */
export const TURNING: boolean = import.meta.env.DEV;

export type Phase = 'night' | 'dawn' | 'day' | 'dusk';

/** A fixed hour for looking at one time of day, in the development copy; null lets the clock run. */
let held: number | null = null;
export function holdHour(hour: number | null): void {
  held = hour;
}

/** The hour of the world's day, from 0 up to 24. */
export function hourNow(): number {
  return held ?? (((Date.now() / 60000) % DAY_MINUTES) / DAY_MINUTES) * 24;
}

export const phaseAt = (hour: number): Phase => (hour < 5 || hour >= 21 ? 'night' : hour < 7.5 ? 'dawn' : hour < 18.5 ? 'day' : 'dusk');

const clamp = (x: number): number => Math.min(Math.max(x, 0), 1);
const smooth = (from: number, to: number, x: number): number => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** How much of the day's light there is at an hour (0 at night, 1 by day), and how much of the low sun's warmth at dawn and dusk. */
export function lightAt(hour: number): { day: number; warm: number } {
  const bump = (middle: number, half: number): number => smooth(0, 1, 1 - Math.abs(hour - middle) / half);
  return { day: smooth(5, 7.5, hour) * (1 - smooth(18.5, 21, hour)), warm: Math.max(bump(6.2, 1.7), bump(19.6, 1.9)) };
}

const tone = new THREE.Color();
const other = new THREE.Color();
/** A colour moved towards another. */
const towards = (from: string, to: string, by: number): string => `#${tone.set(from).lerp(other.set(to), by).getHexString()}`;

interface Looks {
  night: Required<Air>;
  day: Required<Air>;
  warm: Required<Air>;
}
const known = new Map<Air, Looks>();

/** A land's three looks: its own air at the time it stands for, and the two worked out from it. */
function looksOf(base: Air, haze: string, zenith: string): Looks {
  let looks = known.get(base);
  if (looks) return looks;
  const own: Required<Air> = { ...base, fog: base.fog || haze, heaven: base.heaven ?? [zenith, haze], time: base.time ?? 'night', dim: base.dim ?? 1 };
  if (own.time === 'evening') {
    looks = {
      warm: own,
      day: { ...own, fog: towards(own.fog, '#bfdbe6', 0.72), light: own.light * 1.08, tint: towards(own.tint, '#ffffff', 0.7), sun: Math.max(own.sun, 1.05), heaven: ['#2c6cb0', '#c4e2ea'] },
      night: { ...own, fog: towards(own.fog, '#0b1b2b', 0.88), near: own.near * 0.45, far: own.far * 0.55, light: own.light * 0.6, tint: towards(own.tint, '#7fb2d2', 0.8), sun: 0.3, heaven: ['#030a1a', '#102536'] },
    };
  } else {
    const fogByDay = towards(own.fog, '#a8cdd6', 0.72);
    looks = {
      night: own,
      day: { ...own, fog: fogByDay, near: own.near * 3, far: own.far * 2, light: own.light * 1.5, tint: towards(own.tint, '#ffffff', 0.7), sun: 1, heaven: ['#2c6cb0', towards(fogByDay, '#c4e2ea', 0.7)] },
      warm: { ...own, fog: towards(own.fog, '#c79a7c', 0.42), near: own.near * 1.5, far: own.far * 1.35, light: own.light * 1.25, tint: towards(own.tint, '#ffd6a6', 0.6), sun: 0.8, heaven: ['#2a2c66', '#ee9c5e'] },
    };
  }
  known.set(base, looks);
  return looks;
}

const between = (a: Required<Air>, b: Required<Air>, by: number): Required<Air> => ({
  ...a,
  fog: towards(a.fog, b.fog, by),
  near: a.near + (b.near - a.near) * by,
  far: a.far + (b.far - a.far) * by,
  light: a.light + (b.light - a.light) * by,
  tint: towards(a.tint, b.tint, by),
  sun: a.sun + (b.sun - a.sun) * by,
  heaven: [towards(a.heaven[0], b.heaven[0], by), towards(a.heaven[1], b.heaven[1], by)],
});

/**
 * A land's air at an hour. `haze` and `zenith` are the colours a land without its own takes for its fog and the top
 * of its sky. A land without a sky has no hours.
 */
export function airAt(base: Air, hour: number, haze: string, zenith: string): Required<Air> {
  const looks = looksOf(base, haze, zenith);
  if (!base.sky || !TURNING) return base.time === 'evening' ? looks.warm : looks.night;
  const { day, warm } = lightAt(hour);
  // A land under the Dimming gets only a share of the day (`dim`): its noon is hardly brighter than its dusk.
  const share = base.dim ?? 1;
  return between(between(looks.night, looks.day, day * share), looks.warm, warm * share);
}

/** Where the moon stands all night: where the light of the elven lands has always come from, so their painted shadows hold. */
const MOON = new THREE.Vector3(-45, 60, -50).normalize();
const SUN_UP = 5.5;
const SUN_DOWN = 20;

/**
 * The sky at an hour: where its light stands (the sun on its way from east over south to west, else the moon), the
 * glow of that light in the sky, how bright the stars are, and where and in what colour the land's one directed
 * light shines from.
 */
export function skyAt(hour: number): { body: THREE.Vector3; glow: THREE.Color; stars: number; from: THREE.Vector3; shine: THREE.Color } {
  const turn = ((hour - SUN_UP) / (SUN_DOWN - SUN_UP)) * Math.PI;
  const high = hour > SUN_UP - 1 && hour < SUN_DOWN + 1 ? Math.sin(turn) : -1;
  // East is +x, south +z: the sun climbs in the east, stands in the south at noon and goes down in the west.
  const sun = new THREE.Vector3(Math.cos(turn), Math.max(high, -0.2) * 0.9, 0.12 + Math.max(high, 0) * 0.34).normalize();
  const up = high > -0.1;
  const { day } = lightAt(hour);
  // Low, the sun is orange; high, nearly white. The moon is pale and only there once the sun is well down.
  const glow = up
    ? new THREE.Color(1, 0.55, 0.3).lerp(new THREE.Color(1, 0.93, 0.78), smooth(0.1, 0.6, high)).multiplyScalar(smooth(-0.1, 0.03, high))
    : new THREE.Color(0.7, 0.82, 1).multiplyScalar(0.75 * (1 - smooth(0, 0.3, day)));
  // The directed light slides from the moon's place to the sun's as the sun comes up, and never shines flat along the ground.
  const risen = smooth(-0.05, 0.22, high);
  const from = MOON.clone().lerp(new THREE.Vector3(sun.x, Math.max(sun.y, 0.3), sun.z).normalize(), risen).normalize();
  const shine = new THREE.Color('#b9d2ff').lerp(new THREE.Color('#ffb877').lerp(new THREE.Color('#fff4e0'), smooth(0.15, 0.6, high)), risen);
  return { body: up ? sun : MOON, glow, stars: 1 - smooth(0.05, 0.5, day), from, shine };
}
