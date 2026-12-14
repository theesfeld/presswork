import type { PressworkConfig, PressworkHandle } from "./types.js";
/**
 * Simulates hand-set movable metal type locked into a press chase:
 * gives each glyph deterministic sub-pixel baseline bounce (`±0.40px`),
 * plumb micro-tilt (`±0.34deg`), and subtle per-sort ink weight variation (`0.92..1.00`),
 * eliminating sterile mathematical digital alignment while preserving full screen-reader
 * accessibility via `aria-label`.
 */
export declare function applyMovableType(el: HTMLElement, opts?: {
    jitter?: number;
    seed?: number;
}): void;
/**
 * Simulates cast Linotype slugs / hand-composed lines inside a body paragraph:
 * detects each rendered visual line via `Range.getClientRects()` and applies authentic
 * line-to-line pressroom variation — micro-slug tilt (`±0.05..0.11deg`), left-edge quad
 * lockup drift (`±0.25..0.55px`), leading burr breathing (clamped adjacent delta), and a
 * continuous Vandercook brayer-pass ink density wave (`0.89..1.00`) across consecutive lines!
 *
 * Automatically re-measures cleanly if the paragraph's container width changes.
 */
export declare function applyParagraphPress(el: HTMLElement, opts?: {
    intensity?: number;
    seed?: number;
    newsprint?: boolean;
}): void;
/**
 * Framework-agnostic DOM controller for `@theesfeld/presswork` v0.7.0.
 *
 * Synthesizes 100% NON-REPEATING 1:1 full-sheet photographic archival paper substrates,
 * mounts the paper-coupled `<feImage>` SVG printmaking shader plate (including `body-press`,
 * variable `distress`, `viscosity`, `bleed`, `pressure`, `tooth`, `inkType`, hand-set
 * `movable` sort micro-jitter, and Linotype `lines` per-line paragraph variation), and
 * binds CSS custom properties onto `target`.
 */
export declare function mountPresswork(initial?: PressworkConfig): PressworkHandle;
//# sourceMappingURL=dom.d.ts.map