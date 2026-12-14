/**
 * Deterministic Seeded PRNG & Strictly Periodic 2D Toroidal Gradient (Perlin) Noise.
 *
 * Every noise octave wraps modulo integer `(periodX, periodY)`, guaranteeing mathematical
 * C2-continuous seamlessness across `[0, 1) x [0, 1)` tile edges (ZERO seams, ZERO grid blobs).
 */
/** Fast deterministic 32-bit PRNG (Mulberry32). */
export declare function mulberry32(seed: number): () => number;
/** Deterministic integer hash on an anisotropic periodic 2D torus `[0..periodX-1] x [0..periodY-1]`. */
export declare function periodicHash2(ix: number, iy: number, periodX: number, seed: number, periodY?: number): number;
/**
 * Periodic 2D gradient (Perlin) noise evaluated at normalized coordinates `u, v in [0, 1)`.
 * Returns values smoothly distributed in `[0, 1]`. Both `periodX` and `periodY` MUST be positive integers
 * so `noise(u + 1, v) === noise(u, v)` and `noise(u, v + 1) === noise(u, v)`.
 */
export declare function periodicGradientNoise2D(u: number, v: number, periodX: number, seed: number, periodY?: number): number;
/** Backwards-compatible alias delegating to smooth periodic 2D gradient noise. */
export declare function periodicValueNoise2D(u: number, v: number, periodX: number, seed: number, periodY?: number): number;
/**
 * Multi-octave strictly periodic Fractional Brownian Motion (`fBm`) in `[0, 1]`.
 * Each octave doubles the integer `basePeriod`, preserving exact torus periodicity.
 */
export declare function periodicFbm2D(u: number, v: number, basePeriod: number, octaves: number, seed: number, persistence?: number): number;
/**
 * Periodic ridged micro-tooth noise (simulates crisp cold-press paper valleys).
 */
export declare function periodicTooth2D(u: number, v: number, period: number, seed: number): number;
//# sourceMappingURL=noise.d.ts.map