import React from "react";
import type { InkEffect, PaperStock, PressPolarity, PressworkConfig } from "../types.js";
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
export interface PressworkProviderProps extends PressworkConfig {
    children: React.ReactNode;
}
/**
 * React 18/19 (Next.js App Router compatible) Provider that mounts `@theesfeld/presswork`
 * paper substrates & SVG printmaking shaders cleanly once and reacts smoothly to prop/state updates.
 */
export declare const PressworkProvider: React.FC<PressworkProviderProps>;
export declare function usePresswork(): PressworkContextValue;
export interface PressTextProps extends React.HTMLAttributes<HTMLElement> {
    /** Mechanical ink shader to apply (default: "letterpress"). */
    effect?: InkEffect;
    /** Semantic HTML tag to render (default: "span"). */
    as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div" | "strong" | "em";
}
/** Applies a calibrated mechanical printmaking ink shader to display headings or numerals. */
export declare const PressText: React.ForwardRefExoticComponent<PressTextProps & React.RefAttributes<HTMLElement>>;
export interface PressSurfaceProps extends React.HTMLAttributes<HTMLElement> {
    /** Which bound paper substrate layer to apply (default: "surface"). */
    layer?: "canvas" | "surface" | "sheet" | "spine";
    /** Semantic HTML container element (default: "div"). */
    as?: "div" | "section" | "article" | "main" | "aside" | "header" | "footer" | "nav";
}
/** Applies the seamless synthesized procedural paper substrate to a container. */
export declare const PressSurface: React.ForwardRefExoticComponent<PressSurfaceProps & React.RefAttributes<HTMLElement>>;
export interface PressStampProps extends React.HTMLAttributes<HTMLSpanElement> {
    /** Stamp ink style (default: "rubber-stamp"). */
    effect?: "rubber-stamp" | "risograph" | "woodblock";
}
/** Pressroom archival stamp wrapper with porous ink voids and subtle edge bite. */
export declare const PressStamp: React.ForwardRefExoticComponent<PressStampProps & React.RefAttributes<HTMLSpanElement>>;
/** Zero-interaction full-viewport paper-over-ink scan veil unifying all printed ink & rules with paper fibers. */
export declare const PressScanOverprint: React.FC<{
    className?: string;
}>;
//# sourceMappingURL=index.d.ts.map