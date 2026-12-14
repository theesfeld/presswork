/**
 * Deterministic Seeded PRNG & Strictly Periodic 2D Toroidal Gradient (Perlin) Noise.
 *
 * Every noise octave wraps modulo integer `(periodX, periodY)`, guaranteeing mathematical
 * C2-continuous seamlessness across `[0, 1) x [0, 1)` tile edges (ZERO seams, ZERO grid blobs).
 */

const TWO_PI = Math.PI * 2;

/** Fast deterministic 32-bit PRNG (Mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic integer hash on an anisotropic periodic 2D torus `[0..periodX-1] x [0..periodY-1]`. */
export function periodicHash2(
  ix: number,
  iy: number,
  periodX: number,
  seed: number,
  periodY = periodX,
): number {
  const px = ((ix % periodX) + periodX) % periodX;
  const py = ((iy % periodY) + periodY) % periodY;
  let h = (Math.imul(px, 374761393) + Math.imul(py, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Quintic Hermite fade curve (C2 continuous derivative at lattice boundaries). */
function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function gradDot(
  ix: number,
  iy: number,
  dx: number,
  dy: number,
  periodX: number,
  periodY: number,
  seed: number,
): number {
  const angle = periodicHash2(ix, iy, periodX, seed, periodY) * TWO_PI;
  return Math.cos(angle) * dx + Math.sin(angle) * dy;
}

/**
 * Periodic 2D gradient (Perlin) noise evaluated at normalized coordinates `u, v in [0, 1)`.
 * Returns values smoothly distributed in `[0, 1]`. Both `periodX` and `periodY` MUST be positive integers
 * so `noise(u + 1, v) === noise(u, v)` and `noise(u, v + 1) === noise(u, v)`.
 */
export function periodicGradientNoise2D(
  u: number,
  v: number,
  periodX: number,
  seed: number,
  periodY = periodX,
): number {
  const px = Math.max(1, Math.round(periodX));
  const py = Math.max(1, Math.round(periodY));
  const x = u * px;
  const y = v * py;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const dx = x - x0;
  const dy = y - y0;
  const fx = fade(dx);
  const fy = fade(dy);

  const n00 = gradDot(x0, y0, dx, dy, px, py, seed);
  const n10 = gradDot(x0 + 1, y0, dx - 1, dy, px, py, seed);
  const n01 = gradDot(x0, y0 + 1, dx, dy - 1, px, py, seed);
  const n11 = gradDot(x0 + 1, y0 + 1, dx - 1, dy - 1, px, py, seed);

  const ix0 = n00 + (n10 - n00) * fx;
  const ix1 = n01 + (n11 - n01) * fx;
  const val = ix0 + (ix1 - ix0) * fy;
  return Math.max(0, Math.min(1, val * 0.70710678 + 0.5));
}

/** Backwards-compatible alias delegating to smooth periodic 2D gradient noise. */
export function periodicValueNoise2D(
  u: number,
  v: number,
  periodX: number,
  seed: number,
  periodY = periodX,
): number {
  return periodicGradientNoise2D(u, v, periodX, seed, periodY);
}

/**
 * Multi-octave strictly periodic Fractional Brownian Motion (`fBm`) in `[0, 1]`.
 * Each octave doubles the integer `basePeriod`, preserving exact torus periodicity.
 */
export function periodicFbm2D(
  u: number,
  v: number,
  basePeriod: number,
  octaves: number,
  seed: number,
  persistence = 0.52,
): number {
  let sum = 0;
  let amp = 1;
  let norm = 0;
  let period = Math.max(1, Math.round(basePeriod));

  for (let i = 0; i < octaves; i++) {
    sum += periodicGradientNoise2D(u, v, period, seed + i * 1013) * amp;
    norm += amp;
    amp *= persistence;
    period *= 2;
  }
  return norm > 0 ? sum / norm : 0.5;
}

/**
 * Periodic ridged micro-tooth noise (simulates crisp cold-press paper valleys).
 */
export function periodicTooth2D(u: number, v: number, period: number, seed: number): number {
  const n = periodicGradientNoise2D(u, v, period, seed);
  const r = 1 - Math.abs(n * 2 - 1);
  return r * r;
}
