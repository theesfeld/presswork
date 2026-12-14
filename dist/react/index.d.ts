import React from "react";
import type { CompiledInkBinding, CustomInkParams, InkEffect, InkType, PaperStock, PressPolarity, PressworkConfig } from "../types.js";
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
export interface PressworkProviderProps extends PressworkConfig {
    children: React.ReactNode;
}
/**
 * React 18/19 (Next.js App Router compatible) Provider that mounts `@theesfeld/presswork`
 * non-repeating paper substrates & per-element mechanical printmaking shaders cleanly once.
 */
export declare const PressworkProvider: React.FC<PressworkProviderProps>;
export declare function usePresswork(): PressworkContextValue;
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
export declare const PressText: React.ForwardRefExoticComponent<PressTextProps & React.RefAttributes<HTMLElement>>;
/** Semantic alias for wrapping multi-paragraph body content or sections in per-element ink shaders. */
export declare const PressBlock: React.ForwardRefExoticComponent<PressTextProps & React.RefAttributes<HTMLElement>>;
export interface PressSurfaceProps extends React.HTMLAttributes<HTMLElement> {
    /** Which bound non-repeating paper substrate layer to apply (default: "surface"). */
    layer?: "canvas" | "surface" | "sheet" | "spine";
    /** Semantic HTML container element (default: "div"). */
    as?: "div" | "section" | "article" | "main" | "aside" | "header" | "footer" | "nav";
}
/** Applies the 100% non-repeating synthesized archival paper substrate to a container. */
export declare const PressSurface: React.ForwardRefExoticComponent<PressSurfaceProps & React.RefAttributes<HTMLElement>>;
export interface PressStampProps extends React.HTMLAttributes<HTMLSpanElement> {
    /** Stamp ink style (default: "rubber-stamp"). */
    effect?: "rubber-stamp" | "risograph" | "woodblock";
}
/** Pressroom archival stamp wrapper with porous ink voids and smooth compressed rim. */
export declare const PressStamp: React.ForwardRefExoticComponent<PressStampProps & React.RefAttributes<HTMLSpanElement>>;
/** Zero-interaction full-viewport non-repeating paper-over-ink scan veil unifying all printed ink & rules with paper fibers. */
export declare const PressScanOverprint: React.FC<{
    className?: string;
}>;
//# sourceMappingURL=index.d.ts.map