import { rim } from './rim.ts';
import type { Stead } from './fieldplan.ts';

/**
 * The Lantern Spire: the tower of Hearthmoor's Great Lantern, in a land of its own north of the Drovers' Road
 * (Antonia, 2026-12-30, of a goal for a character to crave: "die persönliche sache find ich gut - aber dann muss
 * das auch verbunden werden mit einem epischen turm mit wendeltreppe oder so"). Every region is to have one Great
 * Lantern that the Dimming put out; a character wakes it once, for themselves, at the end of the region's story.
 *
 * The tower is a spiral: a stair of stone winds round it four turns and a bit, from the ground at its east side
 * to a round platform at the top, where the lantern stands under a roof. The ground of this game is one height
 * over every spot, so the stair winds round the OUTSIDE of a tower that draws in with every turn, as a stepped
 * spiral: each turn is a ledge with a kerb at its outer edge and the wall of the next turn at its inner one.
 * Everything here is plain numbers in the land's own coordinates (x east, z south, the tower's middle at nought);
 * src/spire.ts raises the tower from them, src/lands.ts the land round it.
 */

export const SPIRE_REACH = 160;
export const SPIRE = {
  /** How far out the stair begins, and how far out it ends, at the platform's widest. */
  r: 25,
  top: 10,
  /** How much the tower draws in with every turn: the width of the stair with its kerb. */
  pitch: 3.5,
  /** How much the stair climbs with every turn. */
  rise: 11,
  /** The kerb at the stair's outer edge: how wide and how high. A walker does not get over it. */
  kerb: 0.5,
  kerbHigh: 0.6,
  /** Where the stair begins, as the angle of its mouth (a quarter turn: due east), and which way it winds from there (towards the north). */
  from: Math.PI / 2,
};
/** How far the stair winds in all, as an angle, and how high the platform lies. */
export const SPIRE_TURN = (2 * Math.PI * (SPIRE.r - SPIRE.top)) / SPIRE.pitch;
export const SPIRE_HIGH = (SPIRE.rise * SPIRE_TURN) / (2 * Math.PI);

/** The stair's outer edge and its floor's height, a way `s` along it (an angle, nought at the mouth). */
export const stairOut = (s: number): number => SPIRE.r - (SPIRE.pitch * s) / (2 * Math.PI);
export const stairHigh = (s: number): number => Math.min((SPIRE.rise * Math.max(s, 0)) / (2 * Math.PI), SPIRE_HIGH);
/** A spot of the tower: a way `s` along the stair and `out` metres from the tower's middle. */
export const stairSpot = (s: number, out: number): [number, number] => [Math.sin(SPIRE.from + s) * out, Math.cos(SPIRE.from + s) * out];
/** A spot on the stair, a way along it and a way across (nought at the wall of the next turn, one at the kerb). */
export function onStair(s: number, across: number): [number, number] {
  const out = stairOut(s);
  return stairSpot(s, out - SPIRE.pitch + across * (SPIRE.pitch - SPIRE.kerb));
}

const TURN = 2 * Math.PI;
const wrap = (angle: number): number => ((angle % TURN) + TURN) % TURN;

/** The tower's own height over a spot, or nothing outside it: the stair's floor, its kerb, the platform. */
export function towerHeight(x: number, z: number): number | null {
  const out = Math.hypot(x, z);
  if (out > SPIRE.r) return null;
  const along = wrap(Math.atan2(x, z) - SPIRE.from);
  // The platform: whatever lies inside the first stretch of spiral past the stair's end.
  const past = wrap(along - SPIRE_TURN) || TURN;
  const edge = stairOut(SPIRE_TURN + past);
  if (out <= edge) return SPIRE_HIGH + (out > edge - SPIRE.kerb ? SPIRE.kerbHigh : 0);
  // The stair: the turn whose ledge the spot lies on.
  const turn = Math.floor((SPIRE.r - out) / SPIRE.pitch - along / TURN);
  if (turn < 0) return null;
  const s = along + TURN * turn;
  return stairHigh(s) + (out > stairOut(s) - SPIRE.kerb ? SPIRE.kerbHigh : 0);
}

/** Where a walker arrives from the Drovers' Road, and the gate back, at the land's south end. */
export const SPIRE_GATE = { x: 0, z: 80 };
export const SPIRE_ARRIVAL = { x: 0, z: 70 };
/** Where the Great Lantern's fire bowl stands, on the platform before the lantern. */
export const GREAT_BOWL: [number, number] = [0, 2.9];

/** How far out the middle of the stair's mouth lies, due east of the tower's middle. */
export const SPIRE_MOUTH = SPIRE.r - SPIRE.pitch / 2;
export const SPIRE_WAYS: [number, number, number, number][] = [
  // From the gate north, round the tower's foot to the mouth of the stair on its east side.
  [SPIRE_GATE.x, SPIRE_GATE.z, 2, 58], [2, 58, 13, 42], [13, 42, SPIRE_MOUTH, 21], [SPIRE_MOUTH, 21, SPIRE_MOUTH, 2],
];

const house = (x: number, z: number, r: number, h: number, style: Stead, roof: string, label: string, face: number) => ({ x, z, r, h, label, roof, style, face, room: r * 1.3 + 1.3 });
/** The keeper's lodge, east of the way. */
export const SPIRE_PLACES: { x: number; z: number; r: number; h: number; label?: string; roof: string; style: Stead; face?: number; room: number }[] = [
  house(47, 38, 4.4, 3.1, 'cottage', '#5a5f6c', "The Keeper's Lodge", Math.atan2(30 - 47, 30 - 38)),
];

export type SpireProp = { kind: string; x: number; z: number; turn?: number; late?: boolean };
export const SPIRE_PROPS: SpireProp[] = [
  { kind: 'gate', x: SPIRE_GATE.x, z: SPIRE_GATE.z + 2, turn: 0 },
  { kind: 'fire', x: 39.5, z: 31 }, { kind: 'woodpile', x: 52.5, z: 31, turn: 0.4 }, { kind: 'crates', x: 41.5, z: 44 },
  { kind: 'stones', x: -46, z: 36 },
];

/** Where no tree stands: the tower's foot, the way in, the lodge. */
export const SPIRE_CLEARINGS = [{ x: 0, z: 0, r: 46 }, { x: 0, z: 70, r: 12 }, { x: 45, z: 36, r: 13 }, { x: -46, z: 36, r: 11 }];

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/**
 * The ground round the tower, without the tower: level at its foot and along the way in, long swells of heath
 * beyond, and at the land's edge hills too steep to climb. This is what the land's ground is drawn by.
 */
export function spireGround(x: number, z: number): number {
  const wave = Math.sin(x * 0.043 + 0.6) * Math.cos(z * 0.039 - 1.1) * 1.9 + Math.sin((x + z) * 0.024 + 2.3) * 1.3;
  let room = Math.hypot(x, z) - 44;
  for (const [ax, az, bx, bz] of SPIRE_WAYS) {
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0), 1);
    room = Math.min(room, Math.hypot(x - ax - dx * t, z - az - dz * t) - 5);
  }
  for (const place of SPIRE_PLACES) room = Math.min(room, Math.hypot(x - place.x, z - place.z) - place.r - 4);
  for (const item of SPIRE_PROPS) room = Math.min(room, Math.hypot(x - item.x, z - item.z) - 6);
  return wave * smooth(0, 16, room) + rim(x, z, SPIRE_REACH, []);
}

/** What a walker stands on: the tower where it is, the ground elsewhere. */
export function spireHeight(x: number, z: number): number {
  return towerHeight(x, z) ?? spireGround(x, z);
}
