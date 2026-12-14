"use client";

import React, { createContext, forwardRef, useContext, useEffect, useMemo, useRef, useState } from "react";
import { mountPresswork } from "../dom.js";
import { getInkFilterUrl } from "../inkShaders.js";
import type { InkEffect, PaperStock, PressPolarity, PressworkConfig, PressworkHandle } from "../types.js";

export interface PressworkContextValue {
  stock: PaperStock;
  polarity: PressPolarity;
  enabled: boolean;
  paperIntensity: number;
  inkIntensity: number;
  setStock: (stock: PaperStock) => void;
  setPolarity: (polarity: PressPolarity) => void;
  setEnabled: (enabled: boolean) => void;
  setPaperIntensity: (intensity: number) => void;
  setInkIntensity: (intensity: number) => void;
  getFilterUrl: (effect: Exclude<InkEffect, "none">) => string;
}

const PressworkContext = createContext<PressworkContextValue | null>(null);

export interface PressworkProviderProps extends PressworkConfig {
  children: React.ReactNode;
}

/**
 * React 18/19 (Next.js App Router compatible) Provider that mounts `@theesfeld/presswork`
 * paper substrates & SVG printmaking shaders cleanly once and reacts smoothly to prop/state updates.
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
  seed = 1923,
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

  // Sync controlled props cleanly in a single effect (zero double-synthesis desync)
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

  // Latest config snapshot for target mount/remount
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
    tileSize,
    filterPrefix,
    target,
  };

  // Mount/unmount lifecycle strictly keyed by `target` (prevents stale attributes on old targets)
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

  // Config update effect (fast cached synthesis / SVG update)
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
      setStock,
      setPolarity,
      setEnabled,
      setPaperIntensity,
      setInkIntensity,
      getFilterUrl: (effect) => (enabled ? getInkFilterUrl(effect, filterPrefix) : "none"),
    }),
    [stock, polarity, enabled, paperIntensity, inkIntensity, filterPrefix],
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
      setStock: () => {},
      setPolarity: () => {},
      setEnabled: () => {},
      setPaperIntensity: () => {},
      setInkIntensity: () => {},
      getFilterUrl: () => "none",
    };
  }
  return ctx;
}

const INK_CLASS: Record<InkEffect, string> = {
  letterpress: "pw-ink-letterpress",
  "ink-bleed": "pw-ink-bleed",
  "colored-ink": "pw-ink-colored",
  lithograph: "pw-ink-lithograph",
  woodblock: "pw-ink-woodblock",
  "rubber-stamp": "pw-ink-stamp",
  risograph: "pw-ink-risograph",
  "folio-etch": "pw-ink-etch",
  none: "",
};

export interface PressTextProps extends React.HTMLAttributes<HTMLElement> {
  /** Mechanical ink shader to apply (default: "letterpress"). */
  effect?: InkEffect;
  /** Semantic HTML tag to render (default: "span"). */
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div" | "strong" | "em";
}

/** Applies a calibrated mechanical printmaking ink shader to display headings or numerals. */
export const PressText = forwardRef<HTMLElement, PressTextProps>(function PressText(
  { effect = "letterpress", as = "span", className = "", children, ...rest },
  ref,
) {
  const inkCls = INK_CLASS[effect] ?? "";
  return React.createElement(
    as,
    {
      ...rest,
      ref,
      className: `${inkCls}${className ? ` ${className}` : ""}`.trim(),
    },
    children,
  );
});

export interface PressSurfaceProps extends React.HTMLAttributes<HTMLElement> {
  /** Which bound paper substrate layer to apply (default: "surface"). */
  layer?: "canvas" | "surface" | "sheet" | "spine";
  /** Semantic HTML container element (default: "div"). */
  as?: "div" | "section" | "article" | "main" | "aside" | "header" | "footer" | "nav";
}

/** Applies the seamless synthesized procedural paper substrate to a container. */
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

/** Pressroom archival stamp wrapper with porous ink voids and subtle edge bite. */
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

/** Zero-interaction full-viewport paper-over-ink scan veil unifying all printed ink & rules with paper fibers. */
export const PressScanOverprint: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div aria-hidden="true" className={`pw-scan-overprint${className ? ` ${className}` : ""}`.trim()} />
);
