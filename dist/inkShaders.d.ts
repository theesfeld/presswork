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
}
export declare function sanitizeFilterPrefix(raw?: string): string;
/**
 * Core Analog Sub-Nyquist Printmaking Filter Builder.
 *
 * ZERO `feMorphology` (eliminates integer 1px square stair-stepping).
 * ALL noise frequencies stay strictly sub-Nyquist (`<= 0.24`) and are smoothly low-pass
 * filtered (`feGaussianBlur stdDeviation="0.32"`) before compositing so typography looks
 * 100% photographic and analog — NEVER pixelated or digital.
 *
 * Models real physical ink-on-paper variables:
 * - `viscosity` (0..1): low = fluid spreading ink; high = stiff linseed ink with smooth DoG perimeter ink-squeeze bead.
 * - `bleed` (0..1): organic capillary fiber wicking halo around stems & serifs.
 * - `pressure` (0..1): mechanical platen indentation (clipped inner cavity shadow + sunlit lower-right cotton rim).
 * - `tooth` (0..1): smooth velvety paper-valley show-through inside ink strokes.
 * - `rollerVariation` (0..1): authentic uneven brayer / cylinder inking across lines of type.
 * - `roughness` (0..1): organic movable-type / woodcut edge displacement.
 */
export declare function buildAnalogInkFilterMarkup(filterId: string, params: {
    edgeFreq: number;
    edgeScale: number;
    bleedStdDev: number;
    bleedOpacity: number;
    toothFreq: number;
    toothStrength: number;
    debossOffset: number;
    viscosity: number;
    rollerVariation: number;
    polarity: PressPolarity;
    seed: number;
    anisotropicWood?: boolean;
    misoX?: number;
    misoY?: number;
    overprintColor?: string;
    isHairline?: boolean;
    inkType?: InkType;
}): string;
/**
 * Resolves high-level user-friendly printmaking variables (`effect`, `inkType`, `viscosity`,
 * `bleed`, `pressure`, `tooth`, `rollerVariation`, `roughness`) into concrete physical SVG filter parameters.
 */
export declare function resolveCustomInkParams(params: CustomInkParams, defaults: {
    polarity: PressPolarity;
    intensity: number;
    seed: number;
}): {
    key: string;
    markupParams: Parameters<typeof buildAnalogInkFilterMarkup>[1];
    inkColor?: string;
    blendMode: "multiply" | "normal";
};
/**
 * Generates all 9 built-in smooth analog printmaking filters (`body-press`, `letterpress`,
 * `ink-bleed`, `colored-ink`, `lithograph`, `woodblock`, `rubber-stamp`, `risograph`, `folio-etch`).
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
}): CompiledInkBinding;
//# sourceMappingURL=inkShaders.d.ts.map