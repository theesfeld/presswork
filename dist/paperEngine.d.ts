import type { PaperStock, PaperStockRecipe, PaperTileResult, PressPolarity, SynthesizePaperOptions } from "./types.js";
/**
 * Synthesizes ONE continuous, 100% NON-REPEATING full-viewport archival paper sheet (`1600x1050` default).
 * ZERO repeating patterns, ZERO tiling seams, ZERO digital repetition anywhere on screen!
 */
export declare function synthesizeFullSheetPaper(options: SynthesizePaperOptions): PaperTileResult;
/**
 * Synthesizes a legacy seamless toroidal square tile (when explicit repeating CSS tiles are desired).
 */
export declare function synthesizePaperTile(options: SynthesizePaperOptions): PaperTileResult;
/**
 * Synthesizes a 100% NON-REPEATING full-sheet transparent-alpha paper-over-ink scan veil (`1440x960`).
 * Placed cleanly over ink, rules, charts, and body text via `mix-blend-mode: multiply` (`soft-light` dark)
 * so EVERY printed pixel absorbs unique cotton fibers & paper-tooth grain with ZERO tiling!
 */
export declare function synthesizeFullSheetScanOverprint(options: {
    polarity?: PressPolarity;
    stock?: PaperStock;
    width?: number;
    height?: number;
    seed?: number;
    intensity?: number;
    output?: "data-url" | "blob-url";
}): {
    url: string;
    revoke: () => void;
};
/** Backwards-compatible aliases for v0.2.0 consumers. */
export declare const synthesizeSheetMacroOverlay: typeof synthesizeFullSheetScanOverprint;
export declare const synthesizeOverprintGrainTile: (opts: Parameters<typeof synthesizeFullSheetScanOverprint>[0]) => {
    tileCssSize: number;
    url: string;
    revoke: () => void;
};
/** Clears cached procedural paper sheets/tiles and revokes any Blob URLs. */
export declare function clearPaperTileCache(): void;
export declare function getPaperStockRecipe(stock: PaperStock): PaperStockRecipe;
//# sourceMappingURL=paperEngine.d.ts.map