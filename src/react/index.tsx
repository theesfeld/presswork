"use client";

import React, { createContext, forwardRef, useContext, useEffect, useMemo, useRef, useState } from "react";
import { mountPresswork } from "../dom.js";
import { getInkFilterUrl, upsertCustomInkFilter } from "../inkShaders.js";
import type {
  CompiledInkBinding,
  CustomInkParams,
  InkEffect,
  InkType,
  PaperStock,
  PressPolarity,
  PressworkConfig,
  PressworkHandle,
} from "../types.js";

export interface PressworkContextValue {
  stock: PaperStock;
  polarity: PressPolarity;
  enabled: boolean;
  paperIntensity: number;
  inkIntensity: number;
  filterPrefix: string;
  seed: number;
  setStock: (stock: PaperStock) => void;
  setPolarity: (polarity: PressPolarity) => void;
  setEnabled: (enabled: boolean) => void;
  setPaperIntensity: (intensity: number) => void;
  setInkIntensity: (intensity: number) => void;
  getFilterUrl: (effect: Exclude<InkEffect, "none">) => string;
  compileInk: (params: CustomInkParams) => CompiledInkBinding;
}

const PressworkContext = createContext<PressworkContextValue | null>(null);

export interface PressworkProviderProps extends PressworkConfig {
  children: React.ReactNode;
}

/**
 * React 18/19 (Next.js App Router compatible) Provider that mounts `@theesfeld/presswork`
 * non-repeating paper substrates & per-element mechanical printmaking shaders cleanly once.
 */
export const PressworkProvider: React.FC<PressworkProviderProps> = ({
  children,
  stock: propStock = "cotton-rag",
  surfaceStock,
  spineStock = "linen-binding",
  polarity: propPolarity = "light",
  enabled: propEnabled = true,
  paperIntensity: propPaperIntensity = 1.0,
  inkIntensity: propInkIntensity = 1.0,
  bgColor,
  surfaceColor,
  spineColor,
  seed = 1450,
  sheetWidth = 1600,
  sheetHeight = 1050,
  tileSize = 512,
  filterPrefix = "pw",
  target,
}) => {
  const [stock, setStock] = useState<PaperStock>(propStock);
  const [polarity, setPolarity] = useState<PressPolarity>(propPolarity);
  const [enabled, setEnabled] = useState<boolean>(propEnabled);
  const [paperIntensity, setPaperIntensity] = useState<number>(propPaperIntensity);
  const [inkIntensity, setInkIntensity] = useState<number>(propInkIntensity);
  const handleRef = useRef<PressworkHandle | null>(null);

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

  const latestConfigRef = useRef<PressworkConfig>({});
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

  const value = useMemo<PressworkContextValue>(
    () => ({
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
      compileInk: (params) =>
        enabled
          ? upsertCustomInkFilter(params, {
              prefix: filterPrefix,
              polarity: params.polarity ?? polarity,
              intensity: inkIntensity,
              seed: params.seed ?? seed,
            })
          : { filterId: "", filterUrl: "none", blendMode: "normal" },
    }),
    [stock, polarity, enabled, paperIntensity, inkIntensity, filterPrefix, seed],
  );

  return <PressworkContext.Provider value={value}>{children}</PressworkContext.Provider>;
};

export function usePresswork(): PressworkContextValue {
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
      setStock: () => {},
      setPolarity: () => {},
      setEnabled: () => {},
      setPaperIntensity: () => {},
      setInkIntensity: () => {},
      getFilterUrl: () => "none",
      compileInk: () => ({ filterId: "", filterUrl: "none", blendMode: "normal" }),
    };
  }
  return ctx;
}

const INK_CLASS: Record<InkEffect, string> = {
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

export interface PressTextProps extends React.HTMLAttributes<HTMLElement> {
  /** Base mechanical ink preset (default: "letterpress"). */
  effect?: InkEffect;
  /** Semantic HTML tag to render (default: "span"). */
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "span" | "div" | "strong" | "em" | "blockquote" | "section" | "article";
  /** Pigment chemistry preset ("carbon" | "vermilion" | "prussian" | "ochre" | "verdigris" | "sepia" | "chalk" | "custom"). */
  inkType?: InkType;
  /** Ink viscosity (0.0 fluid high-bleed .. 1.0 stiff linseed oil ink with dense edge bead). */
  viscosity?: number;
  /** Capillary bleed into cotton rag fibers (0.0 crisp .. 1.0 heavy wet wicking). */
  bleed?: number;
  /** Mechanical platen indentation pressure (0.0 flat litho .. 1.0 deep Heidelberg bite). */
  pressure?: number;
  /** Smooth paper-valley tooth inside strokes (0.0 smooth .. 1.0 heavy grained stone/wood). */
  tooth?: number;
  /** Variable ink distress / dry-brayer breakup (0.0 clean freshly inked museum proof .. 1.0 heavily distressed antique print). */
  distress?: number;
  /** Optional hand-set movable-type lead-sort micro-bounce & plumb tilt (true or 0.5..2.0 multiplier). */
  movable?: boolean | number;
  /** Optional Linotype line-by-line paragraph slug tilt, quad drift & brayer ink wave (true or 0.5..2.0 multiplier). */
  lines?: boolean | number;
  /** Uneven brayer / press-roller tonal variation across lines (0.0 .. 1.0). */
  rollerVariation?: number;
  /** Movable-type edge organic roughness (0.0 .. 1.0). */
  roughness?: number;
  /** Deterministic seed for unique organic impression per element. */
  seed?: number;
}

/**
 * Wraps ANY heading, paragraph, body content block, or graphic in a physically-calibrated
 * mechanical printmaking ink shader with optional per-element `inkType`, `viscosity`,
 * `bleed`, `pressure`, `tooth`, `distress`, `movable`, `lines`, `rollerVariation`, and `roughness` controls!
 */
export const PressText = forwardRef<HTMLElement, PressTextProps>(function PressText(
  {
    effect = "letterpress",
    as = "span",
    inkType,
    viscosity,
    bleed,
    pressure,
    tooth,
    distress,
    movable,
    lines,
    rollerVariation,
    roughness,
    seed,
    className = "",
    style,
    children,
    ...rest
  },
  ref,
) {
  const pw = usePresswork();
  const hasCustomVars =
    inkType !== undefined ||
    viscosity !== undefined ||
    bleed !== undefined ||
    pressure !== undefined ||
    tooth !== undefined ||
    distress !== undefined ||
    rollerVariation !== undefined ||
    roughness !== undefined ||
    seed !== undefined;

  const compiled = useMemo(() => {
    if (!hasCustomVars || effect === "none") return null;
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
  const mergedStyle: React.CSSProperties | undefined = compiled
    ? {
        ...style,
        filter: compiled.filterUrl,
        ...(compiled.inkColor && !style?.color ? { color: compiled.inkColor } : {}),
        mixBlendMode: compiled.blendMode,
      }
    : style;

  const movableAttr =
    movable === true ? "1" : typeof movable === "number" && movable > 0 ? String(movable) : undefined;
  const linesAttr =
    lines === true ? "1" : typeof lines === "number" && lines > 0 ? String(lines) : undefined;

  return React.createElement(
    as,
    {
      ...rest,
      ...(movableAttr ? { "data-pw-movable": movableAttr } : {}),
      ...(linesAttr ? { "data-pw-lines": linesAttr } : {}),
      ref,
      style: mergedStyle,
      className: `${inkCls}${className ? ` ${className}` : ""}`.trim(),
    },
    children,
  );
});

/** Semantic alias for wrapping multi-paragraph body content or sections in per-element ink shaders. */
export const PressBlock = PressText;

export interface PressSurfaceProps extends React.HTMLAttributes<HTMLElement> {
  /** Which bound non-repeating paper substrate layer to apply (default: "surface"). */
  layer?: "canvas" | "surface" | "sheet" | "spine";
  /** Semantic HTML container element (default: "div"). */
  as?: "div" | "section" | "article" | "main" | "aside" | "header" | "footer" | "nav";
}

/** Applies the 100% non-repeating synthesized archival paper substrate to a container. */
export const PressSurface = forwardRef<HTMLElement, PressSurfaceProps>(function PressSurface(
  { layer = "surface", as = "div", className = "", children, ...rest },
  ref,
) {
  const layerCls =
    layer === "canvas"
      ? "pw-paper-canvas"
      : layer === "spine"
        ? "pw-paper-spine"
        : layer === "sheet"
          ? "pw-paper-sheet"
          : "pw-paper-surface";
  return React.createElement(
    as,
    {
      ...rest,
      ref,
      className: `${layerCls}${className ? ` ${className}` : ""}`.trim(),
    },
    children,
  );
});

export interface PressStampProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Stamp ink style (default: "rubber-stamp"). */
  effect?: "rubber-stamp" | "risograph" | "woodblock";
}

/** Pressroom archival stamp wrapper with porous ink voids and smooth compressed rim. */
export const PressStamp = forwardRef<HTMLSpanElement, PressStampProps>(function PressStamp(
  { effect = "rubber-stamp", className = "", children, ...rest },
  ref,
) {
  return (
    <span ref={ref} className={`${INK_CLASS[effect]}${className ? ` ${className}` : ""}`.trim()} {...rest}>
      {children}
    </span>
  );
});

/** Zero-interaction full-viewport non-repeating paper-over-ink scan veil unifying all printed ink & rules with paper fibers. */
export const PressScanOverprint: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div aria-hidden="true" className={`pw-scan-overprint${className ? ` ${className}` : ""}`.trim()} />
);
