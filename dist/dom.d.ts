import type { PressworkConfig, PressworkHandle } from "./types.js";
/**
 * Simulates hand-set movable metal type locked into a press chase:
 * gives each glyph deterministic sub-pixel baseline bounce (`±0.55px`),
 * plumb micro-tilt (`±0.48deg`), and subtle per-sort ink weight variation (`0.91..1.00`),
 * eliminating sterile mathematical digital alignment while preserving full screen-reader
 * accessibility via `aria-label`.
 */
export declare function applyMovableType(el: HTMLElement, opts?: {
    jitter?: number;
    seed?: number;
}): void;
/**
 * Framework-agnostic DOM controller for `@theesfeld/presswork` v0.6.0.
 *
 * Synthesizes 100% NON-REPEATING 1:1 full-sheet photographic archival paper substrates,
 * mounts the paper-coupled `<feImage>` SVG printmaking shader plate (including `body-press`,
 * variable `distress`, `viscosity`, `bleed`, `pressure`, `tooth`, `inkType`, and hand-set
 * `movable` sort micro-jitter), and binds CSS custom properties onto `target`.
 */
export declare function mountPresswork(initial?: PressworkConfig): PressworkHandle;
//# sourceMappingURL=dom.d.ts.map