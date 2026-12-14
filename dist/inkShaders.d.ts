import type { InkEffect, PressPolarity } from "./types.js";
export interface InkShaderPlateOptions {
    /** Prefix for SVG `<filter id="...">` elements (default: "pw"). */
    prefix?: string;
    /** Mechanical ink-on-paper intensity multiplier (0..1.5, default: 1.0). */
    intensity?: number;
    /** Light cotton paper vs dark lithograph stone polarity. */
    polarity?: PressPolarity;
    /** Seed for deterministic organic fiber turbulence. */
    seed?: number;
}
export declare function sanitizeFilterPrefix(raw?: string): string;
/**
 * Generates physically-calibrated SVG `<defs>` filter graphs for all 7 mechanical
 * printmaking shaders (`letterpress`, `ink-bleed`, `lithograph`, `woodblock`,
 * `rubber-stamp`, `risograph`, `folio-etch`).
 *
 * Physics highlights:
 * - Letterpress: True top-left INNER deboss shadow (clipped inside glyph) + physical Heidelberg
 *   ink-squeeze perimeter bead + sunlit lower-right cotton paper rim highlight + fine fiber wicking.
 * - Ink Bleed: Continuous sub-pixel capillary fiber feathering (zero integer Morphology snapping).
 * - Lithograph / Woodblock / Rubber Stamp: Steep lower-tail alpha ramps driven by `toothStrength`
 *   so ~88% of ink stays razor-sharp 100% solid while ~12% of deepest stone/wood/stamp pores break through.
 * - Risograph: Subtractive multiply overprint on light paper with independent offset soy-ink grain.
 * - Folio Etch: Generous vertical region (`y="-150%" height="400%"`) so 1px hairlines never clip.
 */
export declare function buildInkShaderDefsMarkup(options?: InkShaderPlateOptions): string;
/** Returns the CSS `url(#...)` filter reference string for a given ink effect. */
export declare function getInkFilterUrl(effect: Exclude<InkEffect, "none">, prefix?: string): string;
/**
 * Mounts or updates the zero-footprint hidden SVG shader plate in `document.body ?? document.documentElement`.
 * NEVER uses `display: none` so Chromium/Safari/Firefox always resolve `url(#pw-*)`.
 */
export declare function upsertInkShaderSvgPlate(options?: InkShaderPlateOptions): SVGSVGElement | null;
//# sourceMappingURL=inkShaders.d.ts.map