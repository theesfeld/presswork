/**
 * @theesfeld/presswork — Physically-Based Paper Substrate & Mechanical Printmaking Shader Types
 */
/** Built-in archival paper stocks synthesized procedurally via WebGL2 / Canvas2D. */
export type PaperStock = "cotton-rag" | "laid-archival" | "cold-press" | "newsprint-1923" | "darkroom-litho" | "linen-binding";
/** Built-in mechanical printmaking & viscosity-aware ink-on-paper shader effects. */
export type InkEffect = "letterpress" | "ink-bleed" | "colored-ink" | "lithograph" | "woodblock" | "rubber-stamp" | "risograph" | "folio-etch" | "none";
/** Polarity of the press substrate (controls deboss highlight/shadow & stone grain inversion). */
export type PressPolarity = "light" | "dark";
/** Physical parameters controlling procedural paper substrate synthesis. */
export interface PaperStockRecipe {
    readonly id: PaperStock;
    readonly label: string;
    readonly description: string;
    readonly polarity: PressPolarity;
    /** Base paper RGB (0..255) before micro-relief lighting and fibers. */
    readonly baseRgb: readonly [number, number, number];
    /** Secondary subtle warm/cool pulp cloud tint RGB (0..255). */
    readonly cloudRgb: readonly [number, number, number];
    /** Surface relief amplitude controlling raking-light micro-bump shading (0..1). */
    readonly relief: number;
    /** Coarse deckle cloud undulation intensity (0..1). */
    readonly cloudStrength: number;
    /** High-frequency tooth / cold-press micro-grain intensity (0..1). */
    readonly tooth: number;
    /** Horizontal laid wire-line strength (0..1). */
    readonly laidWire: number;
    /** Vertical laid chain-line strength (0..1). */
    readonly laidChain: number;
    /** Woven linen warp/weft thread relief (0..1). */
    readonly weave: number;
    /** Count of toroidally-wrapped curved cotton/linen cellulose fibers per 512px tile. */
    readonly fiberCount: number;
    /** Contrast of cellulose fibers against base paper (0..1). */
    readonly fiberOpacity: number;
    /** Count of natural mineral / lignin shives & subtle archival flecks per 512px tile. */
    readonly fleckCount: number;
    /** Warm organic aging / foxing speckle contrast (0..1). */
    readonly fleckOpacity: number;
    /** Recommended CSS background-size in CSS pixels for crisp Retina rendering. */
    readonly tileCssSize: number;
}
/** Calibration parameters for an SVG printmaking ink filter shader. */
export interface InkShaderRecipe {
    readonly id: Exclude<InkEffect, "none">;
    readonly label: string;
    readonly description: string;
    /** Base frequency for fine cellulose capillary displacement. */
    readonly edgeFreq: number;
    /** Displacement scale in px (sub-pixel to ~1.8px to preserve typography legibility). */
    readonly edgeScale: number;
    /** Capillary bleed halo blur radius (0 disables halo). */
    readonly bleedStdDev: number;
    /** Capillary bleed opacity (0..1). */
    readonly bleedOpacity: number;
    /** Interior paper-tooth grain frequency for lithograph / woodblock ink voids. */
    readonly toothFreq: number;
    /** Interior ink grain punch-through strength (0..1). */
    readonly toothStrength: number;
    /** Letterpress platen deboss vertical bite offset in px (0 disables). */
    readonly debossOffset: number;
    /** Risograph secondary drum horizontal offset in px (0 disables). */
    readonly misoX: number;
    /** Risograph secondary drum vertical offset in px (0 disables). */
    readonly misoY: number;
    /** Optional secondary overprint ink hex for risograph drum. */
    readonly overprintColor?: string;
}
/** Options passed to `synthesizePaperTile()`. */
export interface SynthesizePaperOptions {
    stock: PaperStock;
    /** Tile width & height in physical pixels (default: 512; power of 2 recommended). */
    size?: number;
    /** Deterministic PRNG seed (default: 1923). */
    seed?: number;
    /** Override base paper color hex (e.g. "#EDE7D9" or "#141311") to match host design tokens. */
    baseColor?: string;
    /** Optional explicit polarity override (useful when tinting a stock such as linen-binding for dark mode). */
    polarity?: PressPolarity;
    /** Overall tactile relief & fiber intensity multiplier (0..1.6, default: 1.0). */
    intensity?: number;
    /** Rendering backend preference (default: "auto" — tries WebGL2, falls back cleanly to Canvas2D). */
    backend?: "auto" | "webgl2" | "canvas2d";
    /** Output encoding (default: "data-url" for universal CSS/SSR portability; "blob-url" for lowest DOM string overhead). */
    output?: "data-url" | "blob-url";
}
/** Result returned by `synthesizePaperTile()`. */
export interface PaperTileResult {
    readonly stock: PaperStock;
    readonly url: string;
    readonly size: number;
    readonly tileCssSize: number;
    readonly backend: "webgl2" | "canvas2d";
    readonly durationMs: number;
    readonly revoke: () => void;
}
/** Configuration for `mountPresswork()` and `<PressworkProvider>`. */
export interface PressworkConfig {
    /** Primary page canvas paper stock (default: "cotton-rag"). */
    stock?: PaperStock;
    /** Elevated card / broadsheet surface stock (defaults to lighter tint of `stock`). */
    surfaceStock?: PaperStock;
    /** Optional bookcloth / spine stock (default: "linen-binding"). */
    spineStock?: PaperStock;
    /** Light or dark press polarity (default: "light"). */
    polarity?: PressPolarity;
    /** Enable/disable shaders globally (default: true). */
    enabled?: boolean;
    /** Tactile paper texture intensity (0..1.6, default: 1.0). */
    paperIntensity?: number;
    /** Mechanical ink-on-paper shader intensity (0..1.5, default: 1.0). */
    inkIntensity?: number;
    /** Override base page hex to match host CSS `--bg` seamlessly. */
    bgColor?: string;
    /** Override elevated surface hex to match host CSS `--surface` seamlessly. */
    surfaceColor?: string;
    /** Override spine/rail hex to match host linen spine color. */
    spineColor?: string;
    /** Deterministic seed for reproducible print plates (default: 1923). */
    seed?: number;
    /** Tile pixel resolution (default: 512). */
    tileSize?: number;
    /** Target element on which CSS variables & `data-presswork` attributes are bound (default: `document.documentElement`). */
    target?: HTMLElement;
    /** Optional prefix for SVG filter IDs (default: "pw"). */
    filterPrefix?: string;
}
/** Live controller handle returned by `mountPresswork()`. */
export interface PressworkHandle {
    update: (next: Partial<PressworkConfig>) => void;
    getConfig: () => Required<Omit<PressworkConfig, "target" | "bgColor" | "surfaceColor" | "spineColor">> & {
        bgColor?: string;
        surfaceColor?: string;
        spineColor?: string;
    };
    getFilterUrl: (effect: Exclude<InkEffect, "none">) => string;
    unmount: () => void;
}
//# sourceMappingURL=types.d.ts.map