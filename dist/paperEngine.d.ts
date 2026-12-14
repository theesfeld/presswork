import type { PaperStock, PaperStockRecipe, PaperTileResult, PressPolarity, SynthesizePaperOptions } from "./types.js";
/**
 * Synthesizes a seamless, high-DPI physically-based archival paper tile.
 * Reuses a single offscreen WebGL2 GLSL shader pipeline (zero context leaks) with exact Canvas2D fallback.
 */
export declare function synthesizePaperTile(options: SynthesizePaperOptions): PaperTileResult;
/**
 * Synthesizes a non-repeating, single-sheet macro archival paper scan overlay (1024x768).
 * Rendered ONCE and stretched `100% 100% no-repeat` across the viewport so NO TWO SPOTS
 * on the screen share the same tonal aging, edge deckle patina, faint handling crease,
 * or organic cellulose density cloud (eliminates digital tiling completely).
 */
export declare function synthesizeSheetMacroOverlay(options: {
    polarity?: PressPolarity;
    stock?: PaperStock;
    seed?: number;
    intensity?: number;
    output?: "data-url" | "blob-url";
}): {
    url: string;
    revoke: () => void;
};
/**
 * Synthesizes a transparent-alpha co-prime secondary micro-fiber & paper-tooth overprint tile (523px CSS pitch).
 * Layered over the 349px base paper (LCM = 182,527px = ZERO visual repetition) AND used as the
 * full-page scanned-document paper-over-ink optical integration layer so ink, borders, and charts
 * physically absorb cotton rag grain!
 */
export declare function synthesizeOverprintGrainTile(options: {
    polarity?: PressPolarity;
    stock?: PaperStock;
    seed?: number;
    intensity?: number;
    output?: "data-url" | "blob-url";
}): {
    url: string;
    tileCssSize: number;
    revoke: () => void;
};
/** Clears cached procedural paper tiles and revokes any Blob URLs. */
export declare function clearPaperTileCache(): void;
export declare function getPaperStockRecipe(stock: PaperStock): PaperStockRecipe;
//# sourceMappingURL=paperEngine.d.ts.map