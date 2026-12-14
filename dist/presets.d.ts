import type { InkEffect, InkShaderRecipe, InkType, InkTypeProfile, PaperStock, PaperStockRecipe } from "./types.js";
/**
 * Physical ink chemistry profiles controlling warm pigment hues, default viscosity,
 * capillary bleed affinity, and multiplicative cotton-rag absorption.
 */
export declare const INK_TYPES: Record<InkType, InkTypeProfile>;
/**
 * Calibrated archival paper stock recipes modeled on real 600dpi scanned
 * 300gsm cotton rag, European laid mould-made, cold-press watercolor tooth,
 * aged wood-pulp newsprint, darkroom Bavarian limestone, and bookcloth linen.
 */
export declare const PAPER_STOCKS: Record<PaperStock, PaperStockRecipe>;
/**
 * Physically-calibrated optical printmaking ink shader presets.
 * Zero `<feDisplacementMap>` and zero `<feMorphology>`; strictly sub-Nyquist (<= 0.24).
 */
export declare const INK_SHADERS: Record<Exclude<InkEffect, "none">, InkShaderRecipe>;
/** Parse `#RGB` or `#RRGGBB` into `[r, g, b]` (0..255). Returns `null` if invalid. */
export declare function parseHexRgb(hex?: string): readonly [number, number, number] | null;
//# sourceMappingURL=presets.d.ts.map