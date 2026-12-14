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
 * Core Photographic Optical Printmaking Filter Builder (v0.4.0).
 *
 * ZERO `<feDisplacementMap>` (eliminates Chromium/Skia integer pixel-shifting & wavy cartoon edges!).
 * ZERO `<feMorphology>` (eliminates 1px square bitmap stair-stepping!).
 *
 * Cast metal movable type is RIGID SOLID LEAD: straight vertical stems stay straight and noble.
 * Authentic printmaking realism comes from 5 true physical ink-on-paper phenomena:
 *  1. **Reaction-Diffusion Capillary Level-Set**: `blur(SourceAlpha) * (base + wick * cottonFiber)`
 *     passed through a smooth floating-point anti-aliased alpha ramp — gently rounds harsh 90° digital
 *     corners into real optical ink-gain and microscopic cotton-fiber feathering with ZERO pixel shift!
 *  2. **Ink-Squeeze Perimeter Bead ("Squash Ring")**: Platen pressure pushes viscous ink slightly
 *     toward the glyph rim, leaving a richer carbon/mineral edge and slightly more translucent core.
 *  3. **Velvety Sub-Nyquist Paper Tooth**: Smooth low-passed cotton valleys show faintly through
 *     the ink stroke interior (`84%–97%` optical density) so pigment sits IN the paper, never on top.
 *  4. **Uneven Brayer / Cylinder Roller Transfer**: Gentle low-frequency press-roller density across
 *     lines of type so repeated glyphs (`S`, `S`, `E`, `E`) carry natural pressroom micro-variation.
 *  5. **Photographic Platen Impression Relief + Soft Capillary Halo**: Clipped inner top-left platen
 *     shadow, whisper-soft sunlit lower-right cotton shoulder, and fiber-modulated optical ink-bleed aura.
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