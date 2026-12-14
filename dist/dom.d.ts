import type { PressworkConfig, PressworkHandle } from "./types.js";
/**
 * Framework-agnostic DOM controller for `@theesfeld/presswork`.
 *
 * Synthesizes a 3-layer non-repeating archival paper substrate (single-sheet macro scan +
 * co-prime 523px overprint fiber grain + 349px WebGL2/Canvas2D felt relief — LCM > 170,000px =
 * ZERO visual repetition), ref-counts the zero-footprint SVG printmaking shader plate, and binds
 * CSS custom properties onto `target` (`<html>` by default).
 */
export declare function mountPresswork(initial?: PressworkConfig): PressworkHandle;
//# sourceMappingURL=dom.d.ts.map