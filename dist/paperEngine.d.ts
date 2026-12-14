import type { PaperStock, PaperStockRecipe, PaperTileResult, PressPolarity, SynthesizePaperOptions } from "./types.js";
/**
 * Synthesizes ONE continuous, 100% NON-REPEATING full-viewport photographic archival paper sheet.
 * ZERO fake Perlin crinkling, ZERO cartoon hair strands, ZERO Photoshop radial vignettes, ZERO tiling!
 */
export declare function synthesizeFullSheetPaper(options: SynthesizePaperOptions): PaperTileResult;
/**
 * Synthesizes a compact square paper patch (optional legacy API).
 */
export declare function synthesizePaperTile(options: SynthesizePaperOptions): PaperTileResult;
/**
 * Synthesizes a 100% NON-REPEATING full-sheet 1:1 optical flatbed-scan paper-tooth veil.
 * Applied gently over ALL rendered content (`mix-blend-mode: multiply` light / `soft-light` dark)
 * so every border, rule, card, and letter sits physically IN the scanned paper surface!
 * ZERO radial corner vignette!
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
/**
 * Synthesizes a 1:1 FULL-RESOLUTION stock-matched RGB paper-contact absorption map (`768x512`)
 * embedded directly into SVG printmaking filters via `<feImage>`.
 *
 * Ensures EVERY printed letter, numeral, border, and rule LITERALLY CARRIES THE REAL PAPER TEXTURE:
 * - **R**: 1:1 Paper surface contact map (cotton valleys = low ink contact -> paper shines through!)
 * - **G**: 1:1 Fine cotton capillary absorption field (drives organic fibrous ink-edge wicking, ZERO pixel shift!)
 * - **B**: 1:1 Dry-ink micro-salting peaks (authentic letterpress / woodblock / litho interior paper breakup!)
 */
export declare function synthesizePaperInkMap(options: {
    stock?: PaperStock;
    seed?: number;
    width?: number;
    height?: number;
}): string;
/** Backwards-compatible aliases. */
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