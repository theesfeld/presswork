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
function hashStr(str, seed) {
    let h = (2166136261 ^ seed) >>> 0;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}
/**
 * Simulates hand-set movable metal type locked into a press chase:
 * gives each glyph deterministic sub-pixel baseline bounce (`±0.40px`),
 * plumb micro-tilt (`±0.34deg`), and subtle per-sort ink weight variation (`0.92..1.00`),
 * eliminating sterile mathematical digital alignment while preserving full screen-reader
 * accessibility via `aria-label`.
 */
export function applyMovableType(el, opts = {}) {
    if (typeof document === "undefined")
        return;
    if (el.dataset.pwMovableApplied === "1")
        return;
    const jitter = Math.max(0, Math.min(2.5, opts.jitter ?? 1.0));
    if (jitter <= 0)
        return;
    const fullText = el.textContent ?? "";
    if (!fullText.trim())
        return;
    if (!el.getAttribute("aria-label")) {
        el.setAttribute("aria-label", fullText.trim());
    }
    let s = hashStr(fullText, opts.seed ?? 1450);
    const nextRand = () => {
        s ^= s << 13;
        s ^= s >>> 17;
        s ^= s << 5;
        return (s >>> 0) / 4294967296;
    };
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    let node = walker.nextNode();
    while (node) {
        if (node.nodeValue && node.nodeValue.trim().length > 0) {
            textNodes.push(node);
        }
        node = walker.nextNode();
    }
    for (const tn of textNodes) {
        const str = tn.nodeValue ?? "";
        const frag = document.createDocumentFragment();
        for (let i = 0; i < str.length; i++) {
            const ch = str[i];
            if (/\s/.test(ch)) {
                frag.appendChild(document.createTextNode(ch));
                continue;
            }
            const dy = ((nextRand() - 0.5) * 0.82 * jitter).toFixed(2);
            const dx = ((nextRand() - 0.5) * 0.28 * jitter).toFixed(2);
            const rot = ((nextRand() - 0.5) * 0.68 * jitter).toFixed(2);
            const op = (1.0 - nextRand() * 0.075 * Math.min(jitter, 1.3)).toFixed(3);
            const span = document.createElement("span");
            span.className = "pw-sort";
            span.setAttribute("aria-hidden", "true");
            span.textContent = ch;
            span.style.display = "inline-block";
            span.style.transform = `translate(${dx}px, ${dy}px) rotate(${rot}deg)`;
            span.style.opacity = op;
            frag.appendChild(span);
        }
        tn.parentNode?.replaceChild(frag, tn);
    }
    el.dataset.pwMovableApplied = "1";
}
const paragraphResizeObservers = new WeakMap();
/**
 * Simulates cast Linotype slugs / hand-composed lines inside a body paragraph:
 * detects each rendered visual line via `Range.getClientRects()` and applies authentic
 * line-to-line pressroom variation — micro-slug tilt (`±0.05..0.11deg`), left-edge quad
 * lockup drift (`±0.25..0.55px`), leading burr breathing (clamped adjacent delta), and a
 * continuous Vandercook brayer-pass ink density wave (`0.89..1.00`) across consecutive lines!
 *
 * Automatically re-measures cleanly if the paragraph's container width changes.
 */
export function applyParagraphPress(el, opts = {}) {
    if (typeof document === "undefined" || typeof document.createRange !== "function")
        return;
    const intensity = Math.max(0, Math.min(2.0, opts.intensity ?? 1.0));
    if (intensity <= 0)
        return;
    const origText = (el.dataset.pwOrigText ?? el.textContent ?? "").replace(/\s+/g, " ").trim();
    if (!origText)
        return;
    el.dataset.pwOrigText = origText;
    if (!el.getAttribute("aria-label")) {
        el.setAttribute("aria-label", origText);
    }
    const measureAndWrap = () => {
        const rect = el.getBoundingClientRect();
        if (!rect || rect.width < 20)
            return;
        // Restore plain text to measure true natural word wrapping at the current column width
        el.textContent = origText;
        const textNode = el.firstChild;
        if (!textNode || textNode.nodeType !== Node.TEXT_NODE)
            return;
        const words = [];
        // Split on whitespace AND after hyphens so hyphenated words like "hand-set" cluster accurately across wraps
        const re = /[^\s-]+-|[^\s-]+/g;
        let m;
        while ((m = re.exec(origText)) !== null) {
            words.push({ start: m.index, end: m.index + m[0].length });
        }
        if (words.length <= 1)
            return;
        const range = document.createRange();
        const lines = [];
        let currentLineStart = words[0].start;
        let currentLineEnd = words[0].end;
        let currentTop = -9999;
        for (let i = 0; i < words.length; i++) {
            const w = words[i];
            range.setStart(textNode, w.start);
            range.setEnd(textNode, w.end);
            const rects = range.getClientRects();
            const top = rects.length > 0 ? rects[0].top : currentTop;
            if (i === 0) {
                currentTop = top;
                currentLineStart = w.start;
                currentLineEnd = w.end;
            }
            else if (Math.abs(top - currentTop) > 4.5) {
                lines.push(origText.slice(currentLineStart, currentLineEnd));
                currentTop = top;
                currentLineStart = w.start;
                currentLineEnd = w.end;
            }
            else {
                currentLineEnd = w.end;
            }
        }
        lines.push(origText.slice(currentLineStart, currentLineEnd));
        const hostStock = el.closest("[data-presswork-stock]")?.getAttribute("data-presswork-stock") ?? "";
        const isNews = opts.newsprint ?? hostStock === "aged-newsprint";
        const maxTilt = (isNews ? 0.16 : 0.095) * intensity;
        const maxDx = (isNews ? 0.85 : 0.48) * intensity;
        const maxDy = (isNews ? 0.36 : 0.24) * intensity;
        const waveAmp = (isNews ? 0.055 : 0.036) * intensity;
        const slugNoiseAmp = (isNews ? 0.045 : 0.028) * intensity;
        const minOpacity = isNews ? 0.83 : 0.89;
        let s = hashStr(origText, (opts.seed ?? 1450) + 911);
        const nextRand = () => {
            s ^= s << 13;
            s ^= s >>> 17;
            s ^= s << 5;
            return (s >>> 0) / 4294967296;
        };
        const frag = document.createDocumentFragment();
        let prevDy = 0;
        const phase = nextRand() * Math.PI * 2;
        for (let i = 0; i < lines.length; i++) {
            const tilt = ((nextRand() - 0.5) * 2 * maxTilt).toFixed(3);
            const dx = ((nextRand() - 0.5) * 2 * maxDx).toFixed(2);
            let rawDy = (nextRand() - 0.5) * 2 * maxDy;
            // Clamp adjacent-line vertical delta so baselines never crowd or collide
            const maxDelta = isNews ? 0.50 : 0.38;
            if (rawDy - prevDy > maxDelta)
                rawDy = prevDy + maxDelta;
            if (rawDy - prevDy < -maxDelta)
                rawDy = prevDy - maxDelta;
            prevDy = rawDy;
            // Smooth Vandercook form-roller wave + independent Linotype slug density + makeready edge-bite
            const rollerWave = Math.sin(i * 1.15 + phase) * waveAmp;
            const slugDelta = (nextRand() - 0.5) * 2 * slugNoiseAmp;
            const edgeBite = i === 0 || i === lines.length - 1 ? 0.018 : 0;
            const baseDensity = isNews ? 0.915 : 0.952;
            const opacity = Math.max(minOpacity, Math.min(1.0, baseDensity + rollerWave + slugDelta + edgeBite)).toFixed(3);
            const lineSpan = document.createElement("span");
            lineSpan.className = "pw-line";
            lineSpan.setAttribute("aria-hidden", "true");
            lineSpan.textContent = lines[i];
            lineSpan.style.display = "block";
            lineSpan.style.transformOrigin = "18% 50%";
            lineSpan.style.transform = `translate(${dx}px, ${rawDy.toFixed(2)}px) rotate(${tilt}deg)`;
            lineSpan.style.opacity = opacity;
            frag.appendChild(lineSpan);
        }
        el.textContent = "";
        el.appendChild(frag);
        el.dataset.pwLinesApplied = "1";
    };
    measureAndWrap();
    if (typeof document !== "undefined" && document.fonts && typeof document.fonts.ready?.then === "function") {
        void document.fonts.ready.then(() => {
            if (el.isConnected)
                measureAndWrap();
        });
    }
    if (typeof ResizeObserver !== "undefined" && !paragraphResizeObservers.has(el)) {
        const state = { lastWidth: el.getBoundingClientRect().width, ro: null };
        const ro = new ResizeObserver((entries) => {
            const w = entries[0]?.contentRect.width ?? 0;
            if (Math.abs(w - state.lastWidth) > 6) {
                state.lastWidth = w;
                measureAndWrap();
            }
        });
        state.ro = ro;
        paragraphResizeObservers.set(el, state);
        ro.observe(el);
    }
}
/**
 * Framework-agnostic DOM controller for `@theesfeld/presswork` v0.7.0.
 *
 * Synthesizes 100% NON-REPEATING 1:1 full-sheet photographic archival paper substrates,
 * mounts the paper-coupled `<feImage>` SVG printmaking shader plate (including `body-press`,
 * variable `distress`, `viscosity`, `bleed`, `pressure`, `tooth`, `inkType`, hand-set
 * `movable` sort micro-jitter, and Linotype `lines` per-line paragraph variation), and
 * binds CSS custom properties onto `target`.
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
        const nodes = scope.querySelectorAll("[data-pw-bleed], [data-pw-viscosity], [data-pw-pressure], [data-pw-tooth], [data-pw-distress], [data-pw-ink-type], [data-pw-roller], [data-pw-roughness], [data-pw-movable], [data-pw-lines]");
        nodes.forEach((el) => {
            if (!config.enabled) {
                el.style.removeProperty("--pw-custom-ink");
                return;
            }
            const movableAttr = el.getAttribute("data-pw-movable");
            if (movableAttr !== null && movableAttr !== "false" && movableAttr !== "0") {
                const j = movableAttr === "" || movableAttr === "true" ? 1.0 : parseOptNum(movableAttr) ?? 1.0;
                applyMovableType(el, { jitter: j, seed: parseOptNum(el.getAttribute("data-pw-seed")) ?? config.seed });
            }
            const linesAttr = el.getAttribute("data-pw-lines");
            if (linesAttr !== null && linesAttr !== "false" && linesAttr !== "0") {
                const lInt = linesAttr === "" || linesAttr === "true" ? 1.0 : parseOptNum(linesAttr) ?? 1.0;
                applyParagraphPress(el, {
                    intensity: lInt,
                    seed: parseOptNum(el.getAttribute("data-pw-seed")) ?? config.seed,
                    newsprint: config.stock === "aged-newsprint",
                });
            }
            const hasInkVars = el.hasAttribute("data-pw-bleed") ||
                el.hasAttribute("data-pw-viscosity") ||
                el.hasAttribute("data-pw-pressure") ||
                el.hasAttribute("data-pw-tooth") ||
                el.hasAttribute("data-pw-distress") ||
                el.hasAttribute("data-pw-ink-type") ||
                el.hasAttribute("data-pw-roller") ||
                el.hasAttribute("data-pw-roughness");
            if (!hasInkVars)
                return;
            const effectAttr = el.getAttribute("data-pw-ink");
            const inkTypeAttr = el.getAttribute("data-pw-ink-type");
            const binding = compileInk({
                effect: effectAttr ?? undefined,
                inkType: inkTypeAttr ?? undefined,
                viscosity: parseOptNum(el.getAttribute("data-pw-viscosity")),
                bleed: parseOptNum(el.getAttribute("data-pw-bleed")),
                pressure: parseOptNum(el.getAttribute("data-pw-pressure")),
                tooth: parseOptNum(el.getAttribute("data-pw-tooth")),
                distress: parseOptNum(el.getAttribute("data-pw-distress")),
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