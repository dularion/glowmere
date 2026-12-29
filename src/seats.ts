import * as THREE from 'three';
import { zoneAt, type ZoneId } from '../shared/protocol.ts';

/**
 * Places to sit down: benches and chairs. Whoever builds one names it here with `seat`; the game then shows the
 * small gear over it and lets a player sit on it with a click, or with E from close by (`sitOn` in `src/main.ts`).
 * A new bench or chair anywhere needs nothing but its `seat` call.
 */
export interface Seat {
  /** The middle of the seat, in the world. */
  x: number;
  z: number;
  /** Which way a sitter looks. A seat with `sides: 2` is sat on the other way round as well. */
  ry: number;
  /** How high the seat is above the floor it stands on. */
  top: number;
  /** How long it is from end to end and how deep from back to front. A long one takes a sitter anywhere along it. */
  wide: number;
  deep: number;
  /** How far a back rises over the seat; nought for a bench or a stool. */
  back: number;
  /** 1: it has a back or stands at a table and is sat on one way. 2: a plain bench, sat on facing the side one came from. */
  sides: 1 | 2;
  zone: ZoneId;
}

export const SEATS: Seat[] = [];

export function seat(made: Omit<Seat, 'zone'>): void {
  SEATS.push({ ...made, zone: zoneAt(made.x) });
}

/**
 * The legs hang in a frame that is stretched, so a thigh is longer hanging down than pointing forward. `LEGS` is
 * that stretch and the lengths of thigh and shin before it; the figure (`src/ranger.ts`) is built from the same numbers.
 */
export const LEGS = { stretch: [0.9, 1.22, 0.96], hip: 0.911, thigh: 0.42, shin: 0.402 } as const;
const [UP, DOWN] = [LEGS.thigh * LEGS.stretch[1], LEGS.shin * LEGS.stretch[1]];
const [UP_AHEAD, DOWN_AHEAD] = [LEGS.thigh * LEGS.stretch[2], LEGS.shin * LEGS.stretch[2]];
/** How high the ankles are over the floor, and the hip joints over what the figure sits on. */
const ANKLE = LEGS.hip * LEGS.stretch[1] - UP - DOWN;
const PADDING = 0.095;

/**
 * How a figure sits on a seat `top` high, from standing (`sat` 0) to seated (1). `thigh` and `shin` are the angles
 * of the two from hanging straight down. The thighs lie level, sloping a little down to a high seat or up to a low
 * one, so the feet stand on the floor; a seat too high for that leaves them hanging by `hang`. The feet stay where
 * they stood: `drop` and `back` say how far the hips have gone down and back from over them.
 */
export function seated(top: number, sat = 1): { thigh: number; shin: number; hang: number; drop: number; back: number } {
  const lean = 0.1;
  const hips = top + PADDING;
  const level = Math.acos(THREE.MathUtils.clamp((hips - ANKLE - DOWN * Math.cos(lean)) / UP, -0.45, 0.14));
  const hang = Math.max(0, hips - UP * Math.cos(level) - DOWN * Math.cos(lean) - ANKLE) * sat;
  const [thigh, shin] = [level * sat, lean * sat];
  return {
    thigh,
    shin,
    hang,
    drop: UP * (1 - Math.cos(thigh)) + DOWN * (1 - Math.cos(shin)) - hang,
    back: UP_AHEAD * Math.sin(thigh) + DOWN_AHEAD * Math.sin(shin),
  };
}

/** Where a sitter's feet stand and which way they look, and the seat as the figure needs it (`Perch`). */
export interface Place extends Perch {
  x: number;
  z: number;
  ry: number;
  /** For a chair approached from behind: a spot beside it to walk round by. */
  via?: { x: number; z: number };
}
/** A seat as the figure sitting on it sees it: how high over the floor under its feet, and how far before its hips the seat ends. */
export interface Perch {
  top: number;
  edge: number;
}

/**
 * The place on a seat for someone coming from `from`: on a long bench the stretch nearest to them, on a plain bench
 * facing the side they come from. `floor` gives the height of the ground at a spot.
 */
export function placeOn(on: Seat, from: { x: number; z: number }, floor: (x: number, z: number) => number): Place {
  const [dx, dz] = [from.x - on.x, from.z - on.z];
  const ry = on.sides === 2 && dx * Math.sin(on.ry) + dz * Math.cos(on.ry) < 0 ? on.ry + Math.PI : on.ry;
  const [aheadX, aheadZ] = [Math.sin(ry), Math.cos(ry)];
  const [alongX, alongZ] = [Math.cos(on.ry), -Math.sin(on.ry)];
  const room = Math.max(on.wide / 2 - 0.36, 0);
  const along = THREE.MathUtils.clamp(dx * alongX + dz * alongZ, -room, room);
  // With a back to lean on, the sitter sits well back on the seat.
  const inward = on.back ? Math.max(on.deep / 2 - 0.26, 0) : 0;
  const out = seated(on.top).back - inward;
  const [x, z] = [on.x + alongX * along + aheadX * out, on.z + alongZ * along + aheadZ * out];
  // Nobody climbs over the back of a chair: from behind it, the way leads round its nearer side.
  const side = dx * alongX + dz * alongZ < 0 ? -1 : 1;
  const behind = on.back > 0 && dx * aheadX + dz * aheadZ < 0;
  const via = behind ? { x: on.x + alongX * side * (on.wide / 2 + 0.35), z: on.z + alongZ * side * (on.wide / 2 + 0.35) } : undefined;
  return { x, z, ry, via, ...perchOn(on, { x, z, ry }, floor) };
}

/** The seat as someone sees it whose feet stand at `at` and who looks along `at.ry`. */
export function perchOn(on: Seat, at: { x: number; z: number; ry: number }, floor: (x: number, z: number) => number): Perch {
  const top = on.top + floor(on.x, on.z) - floor(at.x, at.z);
  const [aheadX, aheadZ] = [Math.sin(at.ry), Math.cos(at.ry)];
  const back = seated(top).back;
  return { top, edge: on.deep / 2 - ((at.x - aheadX * back - on.x) * aheadX + (at.z - aheadZ * back - on.z) * aheadZ) };
}

/** The seat that someone standing at a spot sits on or stands right in front of, if any. */
export function seatAt(x: number, z: number): Seat | undefined {
  const zone = zoneAt(x);
  return SEATS.find((one) => {
    if (one.zone !== zone) return false;
    const [dx, dz] = [x - one.x, z - one.z];
    return Math.abs(dx * Math.cos(one.ry) - dz * Math.sin(one.ry)) < one.wide / 2 + 0.2 && Math.abs(dx * Math.sin(one.ry) + dz * Math.cos(one.ry)) < one.deep / 2 + 0.6;
  });
}

const inSeat = new THREE.Matrix4();
const local = new THREE.Ray();
const shape = new THREE.Box3();
const hit = new THREE.Vector3();
/** How far off a seat still answers to the pointer. */
const IN_SIGHT = 30;
/** The seat of a land that the pointer is over, the nearest if there are several: its whole shape counts, legs and back included. */
export function seatUnder(ray: THREE.Ray, zone: ZoneId, floor: (x: number, z: number) => number): Seat | undefined {
  let found: Seat | undefined;
  let nearest = IN_SIGHT;
  for (const one of SEATS) {
    if (one.zone !== zone) continue;
    inSeat.makeRotationY(one.ry).setPosition(one.x, floor(one.x, one.z), one.z).invert();
    local.copy(ray).applyMatrix4(inSeat);
    shape.min.set(-one.wide / 2, 0, -one.deep / 2);
    shape.max.set(one.wide / 2, one.top + one.back, one.deep / 2);
    if (!local.intersectBox(shape, hit)) continue;
    const gap = hit.distanceTo(local.origin);
    if (gap < nearest) [found, nearest] = [one, gap];
  }
  return found;
}
