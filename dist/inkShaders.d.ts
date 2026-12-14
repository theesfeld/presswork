import type { CompiledInkBinding, CustomInkParams, InkEffect, InkType, PressPolarity } from "./types.js";
export interface InkShaderPlateOptions {
    /** Prefix for SVG `<filter id="...">` elements (default: "pw"). */
    prefix?: string;
    /** Mechanical ink-on-paper intensity multiplier (0..1.5, default: 1.0). */
    intensity?: number;
    /** Light cotton paper vs dark lithograph stone polarity. */
    polarity?: PressPolarity;
    /** Seed for deterministic organic fiber turbulence. */
    seed?: number;
    /** Optional 1:1 stock-matched RGB paper-contact absorption map data URL from `synthesizePaperInkMap()`. */
    paperMapUrl?: string;
}
export declare function sanitizeFilterPrefix(raw?: string): string;
/**
 * Core Paper-Coupled Physical Printmaking Shader Builder (v0.5.0).
 *
 * ZERO `<feDisplacementMap>` (eliminates Skia integer pixel-shifting & wavy cartoon edges!).
 * ZERO `<feMorphology>` (eliminates 1px square bitmap stair-stepping!).
 *
 * Couples EVERY printed letter, numeral, border, and rule directly to the active paper stock's
 * 1:1 photographic heightfield via `<feImage>` (`paperMapUrl`) so ink physically interacts with paper:
 *  1. **1:1 Paper-Grain Capillary Level-Set**: Softens sharp digital vector corners into organic
 *     wet-ink traps & microscopic cotton-fiber absorption along straight cast-metal stems.
 *  2. **Paper Texture Inside Every Ink Stroke**: Real 1:1 cotton valleys, laid wire ribs, and
 *     dry-ink micro-salting break authentically through the interior of every letter & rule.
 *  3. **Letterpress Ink-Squeeze Perimeter Bead ("Squash Ring")**: Platen pressure squeezes wet
 *     ink outward into a visibly richer, denser perimeter rim framing the paper-textured interior.
 *  4. **Visible Wet Capillary Ink Bleed**: Fluid ink feathers softly outward along real cotton
 *     capillaries (driven by `bleed` & inverse `viscosity`).
 *  5. **Physical 3D Platen Impression**: Clipped top-left recessed cavity shadow + bright sunlit
 *     lower-right cotton ridge + subtle outer paper compression dip.
 */
export declare function buildAnalogInkFilterMarkup(filterId: string, params: {
    edgeFreq: number;
    edgeScale: number;
    bleedStdDev: number;
    bleedOpacity: number;
    toothFreq: number;
    toothStrength: number;
    distress?: number;
    debossOffset: number;
    viscosity: number;
    rollerVariation: number;
    polarity: PressPolarity;
    seed: number;
    paperMapUrl?: string;
    anisotropicWood?: boolean;
    isLitho?: boolean;
    isStamp?: boolean;
    misoX?: number;
    misoY?: number;
    overprintColor?: string;
    isHairline?: boolean;
    inkType?: InkType;
}): string;
/**
 * Resolves high-level user-friendly printmaking variables (`effect`, `inkType`, `viscosity`,
 * `bleed`, `pressure`, `tooth`, `distress`, `rollerVariation`, `roughness`) into concrete physical SVG filter parameters.
 */
export declare function resolveCustomInkParams(params: CustomInkParams, defaults: {
    polarity: PressPolarity;
    intensity: number;
    seed: number;
    paperMapUrl?: string;
}): {
    key: string;
    markupParams: Parameters<typeof buildAnalogInkFilterMarkup>[1];
    inkColor?: string;
    blendMode: "multiply" | "normal";
};
/**
 * Generates all 9 built-in paper-coupled optical printmaking filters (`body-press`, `letterpress`,
 * `ink-bleed`, `colored-ink`, `lithograph`, `woodblock`, `rubber-stamp`, `risograph`, `copperplate`).
 */
export declare function buildInkShaderDefsMarkup(options?: InkShaderPlateOptions): string;
/** Returns the CSS `url(#...)` filter reference string for a given ink effect. */
export declare function getInkFilterUrl(effect: Exclude<InkEffect, "none">, prefix?: string): string;
/**
 * Mounts or updates the zero-footprint hidden SVG shader plate in `document.body ?? document.documentElement`.
 * NEVER uses `display: none` so Chromium/Safari/Firefox always resolve `url(#pw-*)`.
 */
export declare function upsertInkShaderSvgPlate(options?: InkShaderPlateOptions): SVGSVGElement | null;
/**
 * Compiles & deduplicates a custom per-element SVG filter directly inside the mounted shader plate.
 * Supports unlimited wrapped elements with distinct `viscosity`, `bleed`, `pressure`, `tooth`,
 * `rollerVariation`, `roughness`, and `inkType` settings!
 */
export declare function upsertCustomInkFilter(params: CustomInkParams, options?: {
    prefix?: string;
    polarity?: PressPolarity;
    intensity?: number;
    seed?: number;
    paperMapUrl?: string;
}): CompiledInkBinding;
//# sourceMappingURL=inkShaders.d.ts.map