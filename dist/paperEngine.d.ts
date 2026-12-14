import type { PaperStock, PaperStockRecipe, PaperTileResult, SynthesizePaperOptions } from "./types.js";
/**
 * Synthesizes a seamless, high-DPI physically-based archival paper tile.
 * Reuses a single offscreen WebGL2 GLSL shader pipeline (zero context leaks) with exact Canvas2D fallback.
 */
export declare function synthesizePaperTile(options: SynthesizePaperOptions): PaperTileResult;
/** Clears cached procedural paper tiles and revokes any Blob URLs. */
export declare function clearPaperTileCache(): void;
export declare function getPaperStockRecipe(stock: PaperStock): PaperStockRecipe;
//# sourceMappingURL=paperEngine.d.ts.map