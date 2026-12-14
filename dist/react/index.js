"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import React, { createContext, forwardRef, useContext, useEffect, useMemo, useRef, useState } from "react";
import { mountPresswork } from "../dom.js";
import { getInkFilterUrl, upsertCustomInkFilter } from "../inkShaders.js";
const PressworkContext = createContext(null);
/**
 * React 18/19 (Next.js App Router compatible) Provider that mounts `@theesfeld/presswork`
 * non-repeating paper substrates & per-element mechanical printmaking shaders cleanly once.
 */
export const PressworkProvider = ({ children, stock: propStock = "cotton-rag", surfaceStock, spineStock = "linen-binding", polarity: propPolarity = "light", enabled: propEnabled = true, paperIntensity: propPaperIntensity = 1.0, inkIntensity: propInkIntensity = 1.0, bgColor, surfaceColor, spineColor, seed = 1450, sheetWidth = 1600, sheetHeight = 1050, tileSize = 512, filterPrefix = "pw", target, }) => {
    const [stock, setStock] = useState(propStock);
    const [polarity, setPolarity] = useState(propPolarity);
    const [enabled, setEnabled] = useState(propEnabled);
    const [paperIntensity, setPaperIntensity] = useState(propPaperIntensity);
    const [inkIntensity, setInkIntensity] = useState(propInkIntensity);
    const handleRef = useRef(null);
    const prevPropsRef = useRef({
        propStock,
        propPolarity,
        propEnabled,
        propPaperIntensity,
        propInkIntensity,
    });
    if (prevPropsRef.current.propStock !== propStock) {
        prevPropsRef.current.propStock = propStock;
        setStock(propStock);
    }
    if (prevPropsRef.current.propPolarity !== propPolarity) {
        prevPropsRef.current.propPolarity = propPolarity;
        setPolarity(propPolarity);
    }
    if (prevPropsRef.current.propEnabled !== propEnabled) {
        prevPropsRef.current.propEnabled = propEnabled;
        setEnabled(propEnabled);
    }
    if (prevPropsRef.current.propPaperIntensity !== propPaperIntensity) {
        prevPropsRef.current.propPaperIntensity = propPaperIntensity;
        setPaperIntensity(propPaperIntensity);
    }
    if (prevPropsRef.current.propInkIntensity !== propInkIntensity) {
        prevPropsRef.current.propInkIntensity = propInkIntensity;
        setInkIntensity(propInkIntensity);
    }
    const latestConfigRef = useRef({});
    latestConfigRef.current = {
        stock,
        surfaceStock: surfaceStock ?? stock,
        spineStock,
        polarity,
        enabled,
        paperIntensity,
        inkIntensity,
        bgColor,
        surfaceColor,
        spineColor,
        seed,
        sheetWidth,
        sheetHeight,
        tileSize,
        filterPrefix,
        target,
    };
    useEffect(() => {
        const handle = mountPresswork(latestConfigRef.current);
        handleRef.current = handle;
        return () => {
            handle.unmount();
            if (handleRef.current === handle) {
                handleRef.current = null;
            }
        };
    }, [target]);
    useEffect(() => {
        handleRef.current?.update({
            stock,
            surfaceStock: surfaceStock ?? stock,
            spineStock,
            polarity,
            enabled,
            paperIntensity,
            inkIntensity,
            bgColor,
            surfaceColor,
            spineColor,
            seed,
            sheetWidth,
            sheetHeight,
            tileSize,
            filterPrefix,
        });
    }, [
        stock,
        surfaceStock,
        spineStock,
        polarity,
        enabled,
        paperIntensity,
        inkIntensity,
        bgColor,
        surfaceColor,
        spineColor,
        seed,
        sheetWidth,
        sheetHeight,
        tileSize,
        filterPrefix,
    ]);
    const value = useMemo(() => ({
        stock,
        polarity,
        enabled,
        paperIntensity,
        inkIntensity,
        filterPrefix,
        seed,
        setStock,
        setPolarity,
        setEnabled,
        setPaperIntensity,
        setInkIntensity,
        getFilterUrl: (effect) => (enabled ? getInkFilterUrl(effect, filterPrefix) : "none"),
        compileInk: (params) => enabled
            ? upsertCustomInkFilter(params, {
                prefix: filterPrefix,
                polarity: params.polarity ?? polarity,
                intensity: inkIntensity,
                seed: params.seed ?? seed,
            })
            : { filterId: "", filterUrl: "none", blendMode: "normal" },
    }), [stock, polarity, enabled, paperIntensity, inkIntensity, filterPrefix, seed]);
    return _jsx(PressworkContext.Provider, { value: value, children: children });
};
export function usePresswork() {
    const ctx = useContext(PressworkContext);
    if (!ctx) {
        return {
            stock: "cotton-rag",
            polarity: "light",
            enabled: false,
            paperIntensity: 1,
            inkIntensity: 1,
            filterPrefix: "pw",
            seed: 1450,
            setStock: () => { },
            setPolarity: () => { },
            setEnabled: () => { },
            setPaperIntensity: () => { },
            setInkIntensity: () => { },
            getFilterUrl: () => "none",
            compileInk: () => ({ filterId: "", filterUrl: "none", blendMode: "normal" }),
        };
    }
    return ctx;
}
const INK_CLASS = {
    "body-press": "pw-ink-body",
    letterpress: "pw-ink-letterpress",
    "ink-bleed": "pw-ink-bleed",
    "colored-ink": "pw-ink-colored",
    lithograph: "pw-ink-lithograph",
    woodblock: "pw-ink-woodblock",
    "rubber-stamp": "pw-ink-stamp",
    risograph: "pw-ink-risograph",
    copperplate: "pw-ink-etch",
    none: "",
};
/**
 * Wraps ANY heading, paragraph, body content block, or graphic in a physically-calibrated
 * mechanical printmaking ink shader with optional per-element `inkType`, `viscosity`,
 * `bleed`, `pressure`, `tooth`, `distress`, `movable`, `lines`, `rollerVariation`, and `roughness` controls!
 */
export const PressText = forwardRef(function PressText({ effect = "letterpress", as = "span", inkType, viscosity, bleed, pressure, tooth, distress, movable, lines, rollerVariation, roughness, seed, className = "", style, children, ...rest }, ref) {
    const pw = usePresswork();
    const hasCustomVars = inkType !== undefined ||
        viscosity !== undefined ||
        bleed !== undefined ||
        pressure !== undefined ||
        tooth !== undefined ||
        distress !== undefined ||
        rollerVariation !== undefined ||
        roughness !== undefined ||
        seed !== undefined;
    const compiled = useMemo(() => {
        if (!hasCustomVars || effect === "none")
            return null;
        return pw.compileInk({
            effect,
            inkType,
            viscosity,
            bleed,
            pressure,
            tooth,
            distress,
            rollerVariation,
            roughness,
            seed,
        });
    }, [pw, hasCustomVars, effect, inkType, viscosity, bleed, pressure, tooth, distress, rollerVariation, roughness, seed]);
    const inkCls = hasCustomVars ? "" : INK_CLASS[effect] ?? "";
    const mergedStyle = compiled
        ? {
            ...style,
            filter: compiled.filterUrl,
            ...(compiled.inkColor && !style?.color ? { color: compiled.inkColor } : {}),
            mixBlendMode: compiled.blendMode,
        }
        : style;
    const movableAttr = movable === true ? "1" : typeof movable === "number" && movable > 0 ? String(movable) : undefined;
    const linesAttr = lines === true ? "1" : typeof lines === "number" && lines > 0 ? String(lines) : undefined;
    return React.createElement(as, {
        ...rest,
        ...(movableAttr ? { "data-pw-movable": movableAttr } : {}),
        ...(linesAttr ? { "data-pw-lines": linesAttr } : {}),
        ref,
        style: mergedStyle,
        className: `${inkCls}${className ? ` ${className}` : ""}`.trim(),
    }, children);
});
/** Semantic alias for wrapping multi-paragraph body content or sections in per-element ink shaders. */
export const PressBlock = PressText;
/** Applies the 100% non-repeating synthesized archival paper substrate to a container. */
export const PressSurface = forwardRef(function PressSurface({ layer = "surface", as = "div", className = "", children, ...rest }, ref) {
    const layerCls = layer === "canvas"
        ? "pw-paper-canvas"
        : layer === "spine"
            ? "pw-paper-spine"
            : layer === "sheet"
                ? "pw-paper-sheet"
                : "pw-paper-surface";
    return React.createElement(as, {
        ...rest,
        ref,
        className: `${layerCls}${className ? ` ${className}` : ""}`.trim(),
    }, children);
});
/** Pressroom archival stamp wrapper with porous ink voids and smooth compressed rim. */
export const PressStamp = forwardRef(function PressStamp({ effect = "rubber-stamp", className = "", children, ...rest }, ref) {
    return (_jsx("span", { ref: ref, className: `${INK_CLASS[effect]}${className ? ` ${className}` : ""}`.trim(), ...rest, children: children }));
});
/** Zero-interaction full-viewport non-repeating paper-over-ink scan veil unifying all printed ink & rules with paper fibers. */
export const PressScanOverprint = ({ className = "" }) => (_jsx("div", { "aria-hidden": "true", className: `pw-scan-overprint${className ? ` ${className}` : ""}`.trim() }));
//# sourceMappingURL=index.js.map