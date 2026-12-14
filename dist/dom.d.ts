import type { PressworkConfig, PressworkHandle } from "./types.js";
/**
 * Framework-agnostic DOM controller for `@theesfeld/presswork`.
 *
 * Synthesizes seamless GPU/Canvas2D procedural paper tiles (preferring 50-byte Blob URLs over
 * megabyte inline base64), ref-counts the zero-footprint SVG printmaking shader plate, and binds
 * CSS custom properties (`--pw-paper-bg`, `--pw-paper-surface`, `--pw-paper-spine`, `--pw-ink-*`)
 * onto `target` (`<html>` by default).
 */
export declare function mountPresswork(initial?: PressworkConfig): PressworkHandle;
//# sourceMappingURL=dom.d.ts.map