import { getInkFilterUrl, sanitizeFilterPrefix, upsertCustomInkFilter, upsertInkShaderSvgPlate, } from "./inkShaders.js";
import { synthesizeFullSheetPaper, synthesizeFullSheetScanOverprint, synthesizePaperInkMap, } from "./paperEngine.js";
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
    "--pw-ink-body",
    "--pw-ink-letterpress",
    "--pw-ink-bleed",
    "--pw-ink-colored",
    "--pw-ink-lithograph",
    "--pw-ink-woodblock",
    "--pw-ink-stamp",
    "--pw-ink-risograph",
    "--pw-ink-etch",
];
function parseOptNum(raw) {
    if (raw == null || raw === "")
        return undefined;
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
}
/**
 * Framework-agnostic DOM controller for `@theesfeld/presswork` v0.3.0.
 *
 * Synthesizes 100% NON-REPEATING full-sheet archival paper substrates (ZERO tiling!),
 * mounts the zero-footprint sub-Nyquist analog SVG printmaking shader plate (including
 * hot-metal `body-press` text + per-element `viscosity`/`bleed`/`pressure`/`tooth`/`inkType`
 * compiler), and binds CSS custom properties onto `target` (`<html>` by default).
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
        seed: initial.seed ?? 1450,
        sheetWidth: initial.sheetWidth ?? 1600,
        sheetHeight: initial.sheetHeight ?? 1050,
        tileSize: initial.tileSize ?? 512,
        filterPrefix: sanitizeFilterPrefix(initial.filterPrefix),
    };
    let activePlateId = null;
    let currentPaperMapUrl = "";
    let unmounted = false;
    const preferredOutput = typeof URL !== "undefined" && typeof URL.createObjectURL === "function" ? "blob-url" : "data-url";
    const compileInk = (params) => {
        if (!config.enabled) {
            return { filterId: "", filterUrl: "none", blendMode: "normal" };
        }
        return upsertCustomInkFilter(params, {
            prefix: config.filterPrefix,
            polarity: params.polarity ?? config.polarity,
            intensity: config.inkIntensity,
            seed: params.seed ?? config.seed,
            paperMapUrl: currentPaperMapUrl || undefined,
        });
    };
    const bindDeclarativeElements = (root) => {
        if (typeof document === "undefined")
            return;
        const scope = root ?? target ?? document;
        if (!scope || typeof scope.querySelectorAll !== "function")
            return;
        const nodes = scope.querySelectorAll("[data-pw-bleed], [data-pw-viscosity], [data-pw-pressure], [data-pw-tooth], [data-pw-ink-type], [data-pw-roller], [data-pw-roughness]");
        nodes.forEach((el) => {
            if (!config.enabled) {
                el.style.removeProperty("--pw-custom-ink");
                return;
            }
            const effectAttr = el.getAttribute("data-pw-ink");
            const inkTypeAttr = el.getAttribute("data-pw-ink-type");
            const binding = compileInk({
                effect: effectAttr ?? undefined,
                inkType: inkTypeAttr ?? undefined,
                viscosity: parseOptNum(el.getAttribute("data-pw-viscosity")),
                bleed: parseOptNum(el.getAttribute("data-pw-bleed")),
                pressure: parseOptNum(el.getAttribute("data-pw-pressure")),
                tooth: parseOptNum(el.getAttribute("data-pw-tooth")),
                rollerVariation: parseOptNum(el.getAttribute("data-pw-roller")),
                roughness: parseOptNum(el.getAttribute("data-pw-roughness")),
                seed: parseOptNum(el.getAttribute("data-pw-seed")),
            });
            el.style.setProperty("--pw-custom-ink", binding.filterUrl);
            el.style.filter = binding.filterUrl;
            if (binding.inkColor && (!el.style.color || el.dataset.pwManagedColor === "1")) {
                el.style.color = binding.inkColor;
                el.dataset.pwManagedColor = "1";
            }
            if (binding.blendMode === "multiply") {
                el.style.mixBlendMode = "multiply";
            }
            else {
                el.style.removeProperty("mix-blend-mode");
            }
        });
    };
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
            currentPaperMapUrl = "";
            target.style.removeProperty("--pw-paper-bg");
            target.style.removeProperty("--pw-paper-surface");
            target.style.removeProperty("--pw-paper-spine");
            target.style.removeProperty("--pw-paper-sheet-macro");
            target.style.removeProperty("--pw-paper-grain-overlay");
            target.style.setProperty("--pw-ink-body", "none");
            target.style.setProperty("--pw-ink-letterpress", "none");
            target.style.setProperty("--pw-ink-bleed", "none");
            target.style.setProperty("--pw-ink-colored", "none");
            target.style.setProperty("--pw-ink-lithograph", "none");
            target.style.setProperty("--pw-ink-woodblock", "none");
            target.style.setProperty("--pw-ink-stamp", "none");
            target.style.setProperty("--pw-ink-risograph", "none");
            target.style.setProperty("--pw-ink-etch", "none");
            bindDeclarativeElements();
            return;
        }
        // 0. Synthesize stock-matched 1:1 paper-contact RGB map so letters & borders carry real paper grain!
        currentPaperMapUrl = synthesizePaperInkMap({
            stock: effectiveBgStock,
            seed: config.seed,
            width: 768,
            height: 512,
        });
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
            paperMapUrl: currentPaperMapUrl || undefined,
        });
        // 2. Bind CSS custom properties for all 9 smooth analog ink shaders (including body-press!)
        target.style.setProperty("--pw-ink-body", getInkFilterUrl("body-press", prefix));
        target.style.setProperty("--pw-ink-letterpress", getInkFilterUrl("letterpress", prefix));
        target.style.setProperty("--pw-ink-bleed", getInkFilterUrl("ink-bleed", prefix));
        target.style.setProperty("--pw-ink-colored", getInkFilterUrl("colored-ink", prefix));
        target.style.setProperty("--pw-ink-lithograph", getInkFilterUrl("lithograph", prefix));
        target.style.setProperty("--pw-ink-woodblock", getInkFilterUrl("woodblock", prefix));
        target.style.setProperty("--pw-ink-stamp", getInkFilterUrl("rubber-stamp", prefix));
        target.style.setProperty("--pw-ink-risograph", getInkFilterUrl("risograph", prefix));
        target.style.setProperty("--pw-ink-etch", getInkFilterUrl("copperplate", prefix));
        // 3. Synthesize 100% NON-REPEATING full-sheet archival paper substrates (ZERO tiling!)
        const bgSheet = synthesizeFullSheetPaper({
            stock: effectiveBgStock,
            width: config.sheetWidth,
            height: config.sheetHeight,
            seed: config.seed,
            baseColor: config.bgColor,
            polarity: config.polarity,
            intensity: config.paperIntensity,
            output: preferredOutput,
        });
        const surfaceSheet = synthesizeFullSheetPaper({
            stock: effectiveSurfaceStock,
            width: Math.round(config.sheetWidth * 0.85),
            height: Math.round(config.sheetHeight * 0.85),
            seed: config.seed + 37,
            baseColor: config.surfaceColor ?? (config.polarity === "dark" ? "#212226" : "#FAF8F3"),
            polarity: config.polarity,
            intensity: config.paperIntensity * 0.86,
            output: preferredOutput,
        });
        const spineSheet = synthesizeFullSheetPaper({
            stock: config.spineStock,
            width: 320,
            height: Math.min(config.sheetHeight, 1080),
            seed: config.seed + 71,
            baseColor: config.spineColor ?? (config.polarity === "dark" ? "#1C1D20" : "#E4E0D6"),
            polarity: config.polarity,
            intensity: config.paperIntensity * 0.96,
            output: preferredOutput,
        });
        const scanOverprint = synthesizeFullSheetScanOverprint({
            stock: effectiveBgStock,
            width: Math.round(config.sheetWidth * 0.9),
            height: Math.round(config.sheetHeight * 0.9),
            polarity: config.polarity,
            seed: config.seed,
            intensity: config.paperIntensity,
            output: preferredOutput,
        });
        if (bgSheet.url) {
            target.style.setProperty("--pw-paper-bg", `url("${bgSheet.url}")`);
            target.style.setProperty("--pw-tile-size", "cover");
        }
        if (surfaceSheet.url) {
            target.style.setProperty("--pw-paper-surface", `url("${surfaceSheet.url}")`);
            target.style.setProperty("--pw-surface-tile-size", "cover");
        }
        if (spineSheet.url) {
            target.style.setProperty("--pw-paper-spine", `url("${spineSheet.url}")`);
            target.style.setProperty("--pw-spine-tile-size", "cover");
        }
        if (scanOverprint.url) {
            target.style.setProperty("--pw-paper-sheet-macro", `url("${scanOverprint.url}")`);
            target.style.setProperty("--pw-paper-grain-overlay", `url("${scanOverprint.url}")`);
            target.style.setProperty("--pw-grain-tile-size", "cover");
        }
        bindDeclarativeElements();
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
        compileInk,
        bindDeclarativeElements,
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