/**
 * The edge of an open land. Nobody walks out of a land over its rim, and no unseen wall stops them either: a few
 * steps before the rim the ground is pulled up so steeply and so high that no walker can climb it.
 */

const ramp = (from: number, to: number, value: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/** How far inside a land's edge its rim begins to rise. Nothing that has to be reached stands beyond that. */
export const RIM_FOOT = 8;

/** Ground that rises by more than this for each step forward cannot be walked up. */
export const TOO_STEEP = 1.15;

/**
 * How much higher the ground stands at a spot because the land's edge is near: nothing inside the land, a wall of
 * broken hills at its rim. `x` and `z` are measured from the land's middle. A gate on the rim keeps level ground
 * round itself.
 */
export function rim(x: number, z: number, radius: number, gates: { x: number; z: number; r: number }[] = []): number {
  const out = Math.hypot(x, z);
  if (out < radius - RIM_FOOT) return 0;
  // The crest is not one height all round: it stands between twenty and thirty-four metres.
  const crest = 27 + 4 * Math.sin(Math.atan2(x, z) * 5 + 0.7) + 3 * Math.cos(x * 0.13 - z * 0.11);
  let rise = crest * ramp(radius - RIM_FOOT, radius + 9, out);
  for (const gate of gates) rise *= ramp(gate.r, gate.r + 10, Math.hypot(x - gate.x, z - gate.z));
  return rise;
}
