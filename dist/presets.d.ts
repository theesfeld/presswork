import type { InkEffect, InkShaderRecipe, InkType, InkTypeProfile, PaperStock, PaperStockRecipe } from "./types.js";
/**
 * Physical ink chemistry profiles controlling warm pigment hues, default viscosity,
 * capillary bleed affinity, and multiplicative cotton-rag absorption.
 */
export declare const INK_TYPES: Record<InkType, InkTypeProfile>;
/**
 * Calibrated archival paper stock recipes modeled on real 600dpi scanned
 * Arches / Hahnemühle 300gsm cotton rag, European laid mould-made, cold-press tooth,
 * 1923 Weimar wood-pulp broadsheet newsprint, darkroom Bavarian limestone, and bookcloth linen.
 */
export declare const PAPER_STOCKS: Record<PaperStock, PaperStockRecipe>;
/**
 * Physically-calibrated analog printmaking ink shader presets.
 * ALL frequencies are strictly sub-Nyquist (<= 0.24) and pre-smoothed so typography
 * NEVER exhibits 1px digital bitmap pixelation on 1x or 2x Retina displays.
 */
export declare const INK_SHADERS: Record<Exclude<InkEffect, "none">, InkShaderRecipe>;
/** Parse `#RGB` or `#RRGGBB` into `[r, g, b]` (0..255). Returns `null` if invalid. */
export declare function parseHexRgb(hex?: string): readonly [number, number, number] | null;
//# sourceMappingURL=presets.d.ts.map