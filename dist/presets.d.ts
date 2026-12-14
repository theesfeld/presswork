import type { InkEffect, InkShaderRecipe, PaperStock, PaperStockRecipe } from "./types.js";
/**
 * Calibrated archival paper stock recipes modeled on physical printmaking papers
 * (300gsm Arches / Hahnemühle cotton rag, European laid mould-made, cold-press tooth,
 * 1923 Weimar broadsheet newsprint, darkroom Bavarian limestone litho, and bookcloth linen).
 */
export declare const PAPER_STOCKS: Record<PaperStock, PaperStockRecipe>;
/**
 * Physically-calibrated mechanical printmaking ink shader recipes.
 * Displacements are tuned to sub-pixel / low-pixel ranges so monumental display
 * typography stays crisp while breaking sterile digital Bezier outlines into
 * organic ink-on-cotton impressions.
 */
export declare const INK_SHADERS: Record<Exclude<InkEffect, "none">, InkShaderRecipe>;
/** Parse `#RGB` or `#RRGGBB` into `[r, g, b]` (0..255). Returns `null` if invalid. */
export declare function parseHexRgb(hex?: string): readonly [number, number, number] | null;
//# sourceMappingURL=presets.d.ts.map