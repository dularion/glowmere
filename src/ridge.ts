const ramp = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Coordinates along the cliff and inland from its mouth. Keep a flat apron for the door.
export function ridge(u: number, depth: number): number {
  const side = Math.abs(u);
  if (side >= 72 || depth < -6 || depth >= 64) return 0;
  const edge = ramp(5, 25, side) * (3 * Math.sin(u * 0.21) + 2 * Math.cos(u * 0.37));
  const inland = depth - edge;
  const crest = 12 + 2.2 * Math.sin(u * 0.17) + 1.4 * Math.cos(u * 0.41 + depth * 0.29);
  return crest * ramp(1, 10 + ramp(14, 45, side) * 9, inland)
    * (1 - ramp(16, 59, inland)) * (1 - ramp(37, 72, side));
}

// Beyond the meadows, broken ridgelines wrap around the outer edge of the map.
export function uplands(x: number, z: number, radius: number): number {
  const d = Math.hypot(x, z);
  if (d < radius - 36) return 0;
  return ramp(radius - 36, radius + 16, d) * (7 + 4 * Math.sin(0.1 * x + 0.08 * z)
    + 3 * Math.cos(0.14 * z - 0.045 * x) + 1.2 * Math.cos(x * 0.29 + z * 0.21));
}
