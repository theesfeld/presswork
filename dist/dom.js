import { getInkFilterUrl, sanitizeFilterPrefix, upsertInkShaderSvgPlate } from "./inkShaders.js";
import { synthesizeOverprintGrainTile, synthesizePaperTile, synthesizeSheetMacroOverlay, } from "./paperEngine.js";
/** Reference count per mounted SVG shader plate ID for multi-instance & prefix-change safety. */
const plateRefCounts = new Map();
function acquirePlateRef(plateId) {
    plateRefCounts.set(plateId, (plateRefCounts.get(plateId) ?? 0) + 1);
}
function releasePlateRef(plateId) {
    const prev = plateRefCounts.get(plateId) ?? 0;
    if (prev <= 1) {
        plateRefCounts.delete(plateId);
        if (typeof document !== "undefined") {
            const svg = document.getElementById(plateId);
            if (svg && svg.parentNode) {
                svg.parentNode.removeChild(svg);
            }
        }
    }
    else {
        plateRefCounts.set(plateId, prev - 1);
    }
}
function defaultStockForPolarity(polarity, stock) {
    if (polarity === "dark") {
        if (!stock || (stock !== "darkroom-litho" && stock !== "linen-binding")) {
            return "darkroom-litho";
        }
        return stock;
    }
    if (!stock || stock === "darkroom-litho") {
        return "cotton-rag";
    }
    return stock;
}
const ALL_BOUND_PROPS = [
    "--pw-paper-bg",
    "--pw-paper-surface",
    "--pw-paper-spine",
    "--pw-paper-sheet-macro",
    "--pw-paper-grain-overlay",
    "--pw-tile-size",
    "--pw-surface-tile-size",
    "--pw-spine-tile-size",
    "--pw-grain-tile-size",
    "--pw-ink-letterpress",
    "--pw-ink-bleed",
    "--pw-ink-colored",
    "--pw-ink-lithograph",
    "--pw-ink-woodblock",
    "--pw-ink-stamp",
    "--pw-ink-risograph",
    "--pw-ink-etch",
];
/**
 * Framework-agnostic DOM controller for `@theesfeld/presswork`.
 *
 * Synthesizes a 3-layer non-repeating archival paper substrate (single-sheet macro scan +
 * co-prime 523px overprint fiber grain + 349px WebGL2/Canvas2D felt relief — LCM > 170,000px =
 * ZERO visual repetition), ref-counts the zero-footprint SVG printmaking shader plate, and binds
 * CSS custom properties onto `target` (`<html>` by default).
 */
export function mountPresswork(initial = {}) {
    const target = initial.target ?? (typeof document !== "undefined" ? document.documentElement : null);
    let config = {
        stock: initial.stock ?? "cotton-rag",
        surfaceStock: initial.surfaceStock ?? initial.stock ?? "cotton-rag",
        spineStock: initial.spineStock ?? "linen-binding",
        polarity: initial.polarity ?? "light",
        enabled: initial.enabled ?? true,
        paperIntensity: initial.paperIntensity ?? 1.0,
        inkIntensity: initial.inkIntensity ?? 1.0,
        bgColor: initial.bgColor,
        surfaceColor: initial.surfaceColor,
        spineColor: initial.spineColor,
        seed: initial.seed ?? 1923,
        tileSize: initial.tileSize ?? 512,
        filterPrefix: sanitizeFilterPrefix(initial.filterPrefix),
    };
    let activePlateId = null;
    let unmounted = false;
    const preferredOutput = typeof URL !== "undefined" && typeof URL.createObjectURL === "function" ? "blob-url" : "data-url";
    const apply = () => {
        if (unmounted || !target || typeof document === "undefined")
            return;
        const prefix = sanitizeFilterPrefix(config.filterPrefix);
        const nextPlateId = `${prefix}-shader-plate`;
        const effectiveBgStock = defaultStockForPolarity(config.polarity, config.stock);
        const effectiveSurfaceStock = defaultStockForPolarity(config.polarity, config.surfaceStock);
        target.dataset.presswork = config.enabled ? "on" : "off";
        target.dataset.pressworkStock = effectiveBgStock;
        target.dataset.pressworkPolarity = config.polarity;
        if (!config.enabled) {
            if (activePlateId) {
                releasePlateRef(activePlateId);
                activePlateId = null;
            }
            target.style.removeProperty("--pw-paper-bg");
            target.style.removeProperty("--pw-paper-surface");
            target.style.removeProperty("--pw-paper-spine");
            target.style.removeProperty("--pw-paper-sheet-macro");
            target.style.removeProperty("--pw-paper-grain-overlay");
            target.style.setProperty("--pw-ink-letterpress", "none");
            target.style.setProperty("--pw-ink-bleed", "none");
            target.style.setProperty("--pw-ink-colored", "none");
            target.style.setProperty("--pw-ink-lithograph", "none");
            target.style.setProperty("--pw-ink-woodblock", "none");
            target.style.setProperty("--pw-ink-stamp", "none");
            target.style.setProperty("--pw-ink-risograph", "none");
            target.style.setProperty("--pw-ink-etch", "none");
            return;
        }
        // 1. Ref-counted SVG ink shader plate mount / prefix swap
        if (activePlateId && activePlateId !== nextPlateId) {
            releasePlateRef(activePlateId);
            activePlateId = null;
        }
        if (!activePlateId) {
            acquirePlateRef(nextPlateId);
            activePlateId = nextPlateId;
        }
        upsertInkShaderSvgPlate({
            prefix,
            intensity: config.inkIntensity,
            polarity: config.polarity,
            seed: config.seed,
        });
        // 2. Bind CSS custom properties for all 8 viscosity-aware ink shaders
        target.style.setProperty("--pw-ink-letterpress", getInkFilterUrl("letterpress", prefix));
        target.style.setProperty("--pw-ink-bleed", getInkFilterUrl("ink-bleed", prefix));
        target.style.setProperty("--pw-ink-colored", getInkFilterUrl("colored-ink", prefix));
        target.style.setProperty("--pw-ink-lithograph", getInkFilterUrl("lithograph", prefix));
        target.style.setProperty("--pw-ink-woodblock", getInkFilterUrl("woodblock", prefix));
        target.style.setProperty("--pw-ink-stamp", getInkFilterUrl("rubber-stamp", prefix));
        target.style.setProperty("--pw-ink-risograph", getInkFilterUrl("risograph", prefix));
        target.style.setProperty("--pw-ink-etch", getInkFilterUrl("folio-etch", prefix));
        // 3. Synthesize & bind 3-layer non-repeating archival paper substrate
        const bgTile = synthesizePaperTile({
            stock: effectiveBgStock,
            size: config.tileSize,
            seed: config.seed,
            baseColor: config.bgColor,
            polarity: config.polarity,
            intensity: config.paperIntensity,
            output: preferredOutput,
        });
        const surfaceTile = synthesizePaperTile({
            stock: effectiveSurfaceStock,
            size: config.tileSize,
            seed: config.seed + 37,
            baseColor: config.surfaceColor ?? (config.polarity === "dark" ? "#1D1B18" : "#F5F1E6"),
            polarity: config.polarity,
            intensity: config.paperIntensity * 0.85,
            output: preferredOutput,
        });
        const spineTile = synthesizePaperTile({
            stock: config.spineStock,
            size: Math.min(config.tileSize, 384),
            seed: config.seed + 71,
            baseColor: config.spineColor ?? (config.polarity === "dark" ? "#181614" : "#DFD7C8"),
            polarity: config.polarity,
            intensity: config.paperIntensity * 0.95,
            output: preferredOutput,
        });
        const macroSheet = synthesizeSheetMacroOverlay({
            stock: effectiveBgStock,
            polarity: config.polarity,
            seed: config.seed,
            intensity: config.paperIntensity,
            output: preferredOutput,
        });
        const overprintGrain = synthesizeOverprintGrainTile({
            stock: effectiveBgStock,
            polarity: config.polarity,
            seed: config.seed,
            intensity: config.paperIntensity,
            output: preferredOutput,
        });
        if (bgTile.url) {
            target.style.setProperty("--pw-paper-bg", `url("${bgTile.url}")`);
            target.style.setProperty("--pw-tile-size", `${bgTile.tileCssSize}px`);
        }
        if (surfaceTile.url) {
            target.style.setProperty("--pw-paper-surface", `url("${surfaceTile.url}")`);
            target.style.setProperty("--pw-surface-tile-size", `${surfaceTile.tileCssSize}px`);
        }
        if (spineTile.url) {
            target.style.setProperty("--pw-paper-spine", `url("${spineTile.url}")`);
            target.style.setProperty("--pw-spine-tile-size", `${spineTile.tileCssSize}px`);
        }
        if (macroSheet.url) {
            target.style.setProperty("--pw-paper-sheet-macro", `url("${macroSheet.url}")`);
        }
        if (overprintGrain.url) {
            target.style.setProperty("--pw-paper-grain-overlay", `url("${overprintGrain.url}")`);
            target.style.setProperty("--pw-grain-tile-size", `${overprintGrain.tileCssSize}px`);
        }
    };
    apply();
    return {
        update(next) {
            if (unmounted)
                return;
            config = {
                ...config,
                ...next,
                filterPrefix: sanitizeFilterPrefix(next.filterPrefix ?? config.filterPrefix),
                surfaceStock: next.surfaceStock ?? (next.stock ? next.stock : config.surfaceStock),
            };
            apply();
        },
        getConfig() {
            return { ...config };
        },
        getFilterUrl(effect) {
            return config.enabled ? getInkFilterUrl(effect, config.filterPrefix) : "none";
        },
        unmount() {
            if (unmounted)
                return;
            unmounted = true;
            if (activePlateId) {
                releasePlateRef(activePlateId);
                activePlateId = null;
            }
            if (target) {
                delete target.dataset.presswork;
                delete target.dataset.pressworkStock;
                delete target.dataset.pressworkPolarity;
                for (const prop of ALL_BOUND_PROPS) {
                    target.style.removeProperty(prop);
                }
            }
        },
    };
}
//# sourceMappingURL=dom.js.map