/**
 * @theesfeld/presswork v0.4.0 — True Non-Repeating Photographic Paper &
 * Zero-Displacement Capillary Level-Set Printmaking Shader Types
 */
/** Built-in archival paper stocks synthesized procedurally via WebGL2 / Canvas2D. */
export type PaperStock = "cotton-rag" | "laid-archival" | "cold-press" | "aged-newsprint" | "darkroom-litho" | "linen-binding";
/** Built-in mechanical printmaking & viscosity-aware ink-on-paper shader presets. */
export type InkEffect = "body-press" | "letterpress" | "ink-bleed" | "colored-ink" | "lithograph" | "woodblock" | "rubber-stamp" | "risograph" | "copperplate" | "none";
/** Physical pigment ink chemistry presets controlling warmth, translucency & bleed tint. */
export type InkType = "carbon" | "vermilion" | "prussian" | "ochre" | "verdigris" | "sepia" | "chalk" | "custom";
/** Polarity of the press substrate (controls deboss highlight/shadow & stone grain inversion). */
export type PressPolarity = "light" | "dark";
/** Per-element physical ink parameters allowing fine control over any wrapped heading, body block, or graphic. */
export interface CustomInkParams {
    /** Base printmaking preset to start from (default: "letterpress"). */
    effect?: Exclude<InkEffect, "none">;
    /** Pigment chemistry preset (affects default ink color, bleed warmth & paper absorption). */
    inkType?: InkType;
    /** Ink viscosity (0.0 = fluid high-capillary bleed .. 1.0 = stiff linseed oil ink with crisp edge bead). */
    viscosity?: number;
    /** Capillary bleed into cotton rag fibers (0.0 = crisp dry proof .. 1.0 = heavy wet wicking). */
    bleed?: number;
    /** Mechanical platen indentation pressure (0.0 = flat planographic litho .. 1.0 = deep Heidelberg bite). */
    pressure?: number;
    /** Paper-tooth micro-grain visibility inside ink strokes (0.0 = smooth hot-press .. 1.0 = heavy grained stone/wood). */
    tooth?: number;
    /** Ink distress / dry-brayer breakup (0.0 = rich freshly-pulled museum proof .. 1.0 = heavily distressed antique print, default ~0.18). */
    distress?: number;
    /** Uneven mechanical brayer / inking-roller tonal variation across lines (0.0 = uniform .. 1.0 = expressive hand-inked). */
    rollerVariation?: number;
    /** Organic movable-type edge roughness (0.0 = crisp .. 1.0 = worn metal/wood sort). */
    roughness?: number;
    /** Substrate polarity (defaults to active presswork polarity). */
    polarity?: PressPolarity;
    /** Deterministic seed for unique organic impression per element. */
    seed?: number;
}
/** Resolved CSS & SVG filter bindings returned by `compileInkShader()`. */
export interface CompiledInkBinding {
    readonly filterId: string;
    readonly filterUrl: string;
    readonly inkColor?: string;
    readonly blendMode: "multiply" | "normal";
}
/** Physical pigment chemistry calibration. */
export interface InkTypeProfile {
    readonly id: InkType;
    readonly label: string;
    readonly lightColor: string;
    readonly darkColor: string;
    readonly defaultViscosity: number;
    readonly defaultBleed: number;
    readonly defaultTooth: number;
    readonly multiplyOnLight: boolean;
}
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
    /** Density of curved cotton/linen cellulose fibers per megapixel. */
    readonly fiberCount: number;
    /** Contrast of cellulose fibers against base paper (0..1). */
    readonly fiberOpacity: number;
    /** Density of natural mineral / lignin shives & subtle archival flecks per megapixel. */
    readonly fleckCount: number;
    /** Warm organic aging / foxing speckle contrast (0..1). */
    readonly fleckOpacity: number;
    /** Recommended CSS size when using legacy tiled mode. */
    readonly tileCssSize: number;
}
/** Calibration parameters for a built-in printmaking ink shader preset. */
export interface InkShaderRecipe {
    readonly id: Exclude<InkEffect, "none">;
    readonly label: string;
    readonly description: string;
    /** Sub-Nyquist organic cellulose displacement frequency (always <= 0.24 to guarantee zero pixelation). */
    readonly edgeFreq: number;
    /** Displacement scale in px. */
    readonly edgeScale: number;
    /** Capillary bleed halo blur radius (0 disables halo). */
    readonly bleedStdDev: number;
    /** Capillary bleed opacity (0..1). */
    readonly bleedOpacity: number;
    /** Sub-Nyquist interior paper-tooth grain frequency (<= 0.26). */
    readonly toothFreq: number;
    /** Interior paper-tooth visibility (0..1). */
    readonly toothStrength: number;
    /** Letterpress platen deboss vertical bite offset in px (0 disables). */
    readonly debossOffset: number;
    /** Default viscosity (0..1). */
    readonly viscosity: number;
    /** Default uneven brayer roller tonal variation (0..1). */
    readonly rollerVariation: number;
    /** Risograph secondary drum horizontal offset in px (0 disables). */
    readonly misoX: number;
    /** Risograph secondary drum vertical offset in px (0 disables). */
    readonly misoY: number;
    /** Optional secondary overprint ink hex for risograph drum. */
    readonly overprintColor?: string;
}
/** Options passed to `synthesizePaperTile()` (legacy tile mode) or `synthesizeFullSheetPaper()` (aperiodic full-sheet mode). */
export interface SynthesizePaperOptions {
    stock: PaperStock;
    /** Width in physical pixels (default: 1600 for full-sheet, 512 for tile). */
    width?: number;
    /** Height in physical pixels (default: 1000 for full-sheet, 512 for tile). */
    height?: number;
    /** Square tile shorthand for `synthesizePaperTile()` (default: 512). */
    size?: number;
    /** Deterministic PRNG seed (default: 1450). */
    seed?: number;
    /** Override base paper color hex (e.g. "#F4F0E7" or "#18191C") to match host design tokens. */
    baseColor?: string;
    /** Optional explicit polarity override. */
    polarity?: PressPolarity;
    /** Overall tactile relief & fiber intensity multiplier (0..1.6, default: 1.0). */
    intensity?: number;
    /** Rendering backend preference (default: "auto" — tries WebGL2, falls back cleanly to Canvas2D). */
    backend?: "auto" | "webgl2" | "canvas2d";
    /** Output encoding (default: "blob-url" in browsers when available; "data-url" otherwise). */
    output?: "data-url" | "blob-url";
}
/** Result returned by `synthesizePaperTile()` and `synthesizeFullSheetPaper()`. */
export interface PaperTileResult {
    readonly stock: PaperStock;
    readonly url: string;
    readonly size: number;
    readonly width: number;
    readonly height: number;
    readonly tileCssSize: number;
    readonly backend: "webgl2" | "canvas2d";
    readonly durationMs: number;
    readonly revoke: () => void;
}
/** Configuration for `mountPresswork()` and `<PressworkProvider>`. */
export interface PressworkConfig {
    /** Primary page canvas paper stock (default: "cotton-rag"). */
    stock?: PaperStock;
    /** Elevated card / broadsheet surface stock (defaults to `stock`). */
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
    /** Deterministic seed for reproducible print plates (default: 1450). */
    seed?: number;
    /** Full-sheet physical width in pixels for true zero-repetition substrate (default: 1600). */
    sheetWidth?: number;
    /** Full-sheet physical height in pixels for true zero-repetition substrate (default: 1050). */
    sheetHeight?: number;
    /** Legacy tile size override (used for optional tiled API). */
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
    /** Compiles & caches a per-element custom SVG ink filter driven by viscosity/bleed/pressure/tooth/inkType. */
    compileInk: (params: CustomInkParams) => CompiledInkBinding;
    /** Scans `root` for declarative `[data-pw-bleed]`, `[data-pw-viscosity]`, `[data-pw-pressure]`, `[data-pw-ink-type]` elements and binds compiled filters. */
    bindDeclarativeElements: (root?: ParentNode) => void;
    unmount: () => void;
}
//# sourceMappingURL=types.d.ts.map