import { INK_SHADERS, INK_TYPES } from "./presets.js";
import type {
  CompiledInkBinding,
  CustomInkParams,
  InkEffect,
  InkType,
  PressPolarity,
} from "./types.js";

export interface InkShaderPlateOptions {
  /** Prefix for SVG `<filter id="...">` elements (default: "pw"). */
  prefix?: string;
  /** Mechanical ink-on-paper intensity multiplier (0..1.5, default: 1.0). */
  intensity?: number;
  /** Light cotton paper vs dark lithograph stone polarity. */
  polarity?: PressPolarity;
  /** Seed for deterministic organic fiber turbulence. */
  seed?: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function fmt(n: number): string {
  return Number(n.toFixed(3)).toString();
}

export function sanitizeFilterPrefix(raw?: string): string {
  const clean = (raw ?? "pw").replace(/[^a-zA-Z0-9_-]/g, "");
  return clean.length > 0 ? clean : "pw";
}

function shortHash(input: string): string {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

/**
 * Core Photographic Optical Printmaking Filter Builder (v0.4.0).
 *
 * ZERO `<feDisplacementMap>` (eliminates Chromium/Skia integer pixel-shifting & wavy cartoon edges!).
 * ZERO `<feMorphology>` (eliminates 1px square bitmap stair-stepping!).
 *
 * Cast metal movable type is RIGID SOLID LEAD: straight vertical stems stay straight and noble.
 * Authentic printmaking realism comes from 5 true physical ink-on-paper phenomena:
 *  1. **Reaction-Diffusion Capillary Level-Set**: `blur(SourceAlpha) * (base + wick * cottonFiber)`
 *     passed through a smooth floating-point anti-aliased alpha ramp — gently rounds harsh 90° digital
 *     corners into real optical ink-gain and microscopic cotton-fiber feathering with ZERO pixel shift!
 *  2. **Ink-Squeeze Perimeter Bead ("Squash Ring")**: Platen pressure pushes viscous ink slightly
 *     toward the glyph rim, leaving a richer carbon/mineral edge and slightly more translucent core.
 *  3. **Velvety Sub-Nyquist Paper Tooth**: Smooth low-passed cotton valleys show faintly through
 *     the ink stroke interior (`84%–97%` optical density) so pigment sits IN the paper, never on top.
 *  4. **Uneven Brayer / Cylinder Roller Transfer**: Gentle low-frequency press-roller density across
 *     lines of type so repeated glyphs (`S`, `S`, `E`, `E`) carry natural pressroom micro-variation.
 *  5. **Photographic Platen Impression Relief + Soft Capillary Halo**: Clipped inner top-left platen
 *     shadow, whisper-soft sunlit lower-right cotton shoulder, and fiber-modulated optical ink-bleed aura.
 */
export function buildAnalogInkFilterMarkup(
  filterId: string,
  params: {
    edgeFreq: number;
    edgeScale: number;
    bleedStdDev: number;
    bleedOpacity: number;
    toothFreq: number;
    toothStrength: number;
    debossOffset: number;
    viscosity: number;
    rollerVariation: number;
    polarity: PressPolarity;
    seed: number;
    anisotropicWood?: boolean;
    misoX?: number;
    misoY?: number;
    overprintColor?: string;
    isHairline?: boolean;
    inkType?: InkType;
  },
): string {
  const isDark = params.polarity === "dark";
  const seed = Math.abs(Math.round(params.seed)) % 9999;
  const edgeFreq = clamp(params.edgeFreq, 0.02, 0.14);
  const edgeScale = clamp(params.edgeScale, 0, 2.2);
  const bleedStd = clamp(params.bleedStdDev, 0, 1.4);
  const bleedOp = clamp(params.bleedOpacity, 0, 0.72);
  const toothFreq = clamp(params.toothFreq, 0.06, 0.24);
  const tooth = clamp(params.toothStrength, 0, 1);
  const deboss = clamp(params.debossOffset, 0, 1.4);
  const visc = clamp(params.viscosity, 0, 1);
  const roller = clamp(params.rollerVariation, 0, 1);

  // 1. Reaction-Diffusion Capillary Ink-Gain & Optical Corner Softening (ZERO pixel shift!)
  const spreadRadius = clamp(0.16 + bleedStd * 0.34 + edgeScale * 0.11, 0.14, 0.56);
  const pigmentBlur = clamp(spreadRadius * 0.75, 0.12, 0.38);
  const wickStrength = clamp(edgeScale * 0.16 + bleedOp * 0.24, 0.05, 0.36);
  const wickBase = 1.0 - wickStrength * 0.48;
  // Soft photographic optical ramp (lower viscosity = softer absorbed paper edge; higher = crisper cast edge)
  const rampSlope = clamp(2.15 + visc * 0.85, 2.0, 3.0);
  const rampIntercept = -(rampSlope * 0.485 - 0.5);

  // 2. Calibrated smooth rim & inner platen cavity tones
  const rimHighlightColor = isDark ? "#3C3730" : "#FFFDF6";
  const rimHighlightOpacity = fmt(clamp((isDark ? 0.32 : 0.72) * Math.min(deboss / 0.85, 1.15), 0, 0.82));
  const innerBiteColor = isDark ? "#050404" : "#120F0B";
  const innerBiteOpacity = fmt(clamp((isDark ? 0.28 : 0.20) * Math.min(deboss / 0.85, 1.15), 0, 0.36));

  // 3. Smooth velvety paper-tooth show-through inside ink strokes (strictly sub-Nyquist + pre-blurred)
  const toothSlope = fmt(0.32 + tooth * 1.15);
  const toothIntercept = fmt(1.0 - (0.10 + tooth * 0.54));

  // 4. Low-frequency uneven brayer / cylinder press-roller ink transfer across lines
  const rollerSlope = fmt(0.24 * roller);
  const rollerIntercept = fmt(1.0 - 0.12 * roller);

  // 5. Smooth analog ink-squeeze perimeter bead ("squash halo") driven by viscosity
  const beadCoreBlur = fmt(0.62 + visc * 0.38);
  const beadKeepCore = fmt(clamp(1.0 - tooth * 0.32, 0.58, 0.96));

  const xPad = params.misoX ? "-10%" : "-6%";
  const wPad = params.misoX ? "120%" : "112%";
  const yPad = params.isHairline ? "-150%" : "-18%";
  const hPad = params.isHairline ? "400%" : "136%";
  const toothFreqAttr = params.anisotropicWood ? `0.022 ${fmt(Math.min(toothFreq * 0.85, 0.18))}` : fmt(toothFreq * 0.85);
  const fiberFreqAttr = fmt(clamp(edgeFreq * 1.55, 0.05, 0.16));

  const hasMiso = Boolean(params.misoX && Math.abs(params.misoX) > 0.01);
  const hasColoredNoInnerBlack =
    params.inkType && params.inkType !== "carbon" && params.inkType !== "sepia" && params.inkType !== "custom";

  return `
    <filter id="${filterId}" x="${xPad}" y="${yPad}" width="${wPad}" height="${hPad}" color-interpolation-filters="sRGB">
      <!-- 1. Zero-Displacement Reaction-Diffusion Capillary Level-Set (ZERO feDisplacementMap / ZERO pixel shift!) -->
      <feGaussianBlur in="SourceAlpha" stdDeviation="${fmt(spreadRadius)}" result="pwBlurA" />
      <feTurbulence type="fractalNoise" baseFrequency="${fiberFreqAttr}" numOctaves="3" seed="${seed}" result="pwFiberRaw" />
      <feGaussianBlur in="pwFiberRaw" stdDeviation="0.55" result="pwFiberSmooth" />
      <feColorMatrix in="pwFiberSmooth" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.34 0.33 0.33 0 0" result="pwFiberA" />
      <feComposite in="pwBlurA" in2="pwFiberA" operator="arithmetic" k1="${fmt(wickStrength)}" k2="${fmt(wickBase)}" k3="0" k4="0" result="pwWickField" />
      <feComponentTransfer in="pwWickField" result="pwInkMask">
        <feFuncA type="linear" slope="${fmt(rampSlope)}" intercept="${fmt(rampIntercept)}" />
      </feComponentTransfer>

      <!-- Carry exact true CSS pigment color(s) cleanly into the smooth capillary ink mask -->
      <feGaussianBlur in="SourceGraphic" stdDeviation="${fmt(pigmentBlur)}" result="pwPigmentBlur" />
      <feComponentTransfer in="pwPigmentBlur" result="pwPigmentSolid">
        <feFuncA type="linear" slope="6" intercept="0" />
      </feComponentTransfer>
      <feComposite in="pwPigmentSolid" in2="pwInkMask" operator="in" result="pwShapedInk" />

      <!-- 2. Smooth Ink-Squeeze Perimeter Bead ("squash ring") + velvety paper tooth inside stroke core -->
      <feGaussianBlur in="pwShapedInk" stdDeviation="${beadCoreBlur}" result="pwInnerSoft" />
      <feComposite in="pwShapedInk" in2="pwInnerSoft" operator="out" result="pwSmoothBead" />

      <feTurbulence type="fractalNoise" baseFrequency="${toothFreqAttr}" numOctaves="2" seed="${seed + 11}" result="pwToothRaw" />
      <feGaussianBlur in="pwToothRaw" stdDeviation="0.45" result="pwToothSmooth" />
      <feColorMatrix in="pwToothSmooth" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="pwToothAlpha" />
      <feComponentTransfer in="pwToothAlpha" result="pwToothMask">
        <feFuncA type="linear" slope="${toothSlope}" intercept="${toothIntercept}" />
      </feComponentTransfer>
      <feComposite in="pwShapedInk" in2="pwToothMask" operator="in" result="pwToothedBody" />

      <!-- Merge pressurized outer perimeter ink bead over velvety paper-textured stroke interior -->
      <feComponentTransfer in="pwToothedBody" result="pwBodyGain">
        <feFuncA type="linear" slope="${beadKeepCore}" intercept="0" />
      </feComponentTransfer>
      <feComponentTransfer in="pwSmoothBead" result="pwBeadGain">
        <feFuncA type="linear" slope="${fmt(0.45 + visc * 0.55)}" intercept="0" />
      </feComponentTransfer>
      <feMerge result="pwBeadedInk">
        <feMergeNode in="pwBodyGain" />
        <feMergeNode in="pwBeadGain" />
      </feMerge>

      <!-- 3. Subtle low-frequency uneven brayer / press-roller ink transfer across lines of type -->
      ${
        roller > 0.02
          ? `<feTurbulence type="fractalNoise" baseFrequency="0.009 0.028" numOctaves="2" seed="${seed + 23}" result="pwRollerRaw" />
      <feColorMatrix in="pwRollerRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="pwRollerAlpha" />
      <feComponentTransfer in="pwRollerAlpha" result="pwRollerMask">
        <feFuncA type="linear" slope="${rollerSlope}" intercept="${rollerIntercept}" />
      </feComponentTransfer>
      <feComposite in="pwBeadedInk" in2="pwRollerMask" operator="in" result="pwPressedInk" />`
          : `<feOffset in="pwBeadedInk" dx="0" dy="0" result="pwPressedInk" />`
      }

      <!-- 4. Fiber-modulated soft optical capillary ink-bleed halo (ZERO displacement!) -->
      ${
        bleedStd > 0.02 && bleedOp > 0.01
          ? `<feGaussianBlur in="pwShapedInk" stdDeviation="${fmt(bleedStd * 0.92)}" result="pwBleedSoft" />
      <feComposite in="pwBleedSoft" in2="pwFiberA" operator="in" result="pwBleedFiber" />
      <feComponentTransfer in="pwBleedFiber" result="pwBleedHalo">
        <feFuncA type="linear" slope="${fmt(bleedOp * 0.72)}" intercept="0" />
      </feComponentTransfer>`
          : `<feFlood flood-opacity="0" result="pwBleedHalo" />`
      }

      <!-- 5. Photographic platen indentation (lower-right sunlit cotton shoulder + clipped top-left inner bite) -->
      ${
        deboss > 0.05
          ? `<feOffset in="pwShapedInk" dx="${fmt(deboss * 0.20)}" dy="${fmt(deboss * 0.78)}" result="pwRimShift" />
      <feGaussianBlur in="pwRimShift" stdDeviation="0.32" result="pwRimSoft" />
      <feFlood flood-color="${rimHighlightColor}" flood-opacity="${rimHighlightOpacity}" result="pwRimFlood" />
      <feComposite in="pwRimFlood" in2="pwRimSoft" operator="in" result="pwRimHighlight" />`
          : `<feFlood flood-opacity="0" result="pwRimHighlight" />`
      }
      ${
        deboss > 0.45 && !hasColoredNoInnerBlack
          ? `<feFlood flood-color="${innerBiteColor}" flood-opacity="${innerBiteOpacity}" result="pwInnerFlood" />
      <feComposite in="pwInnerFlood" in2="pwShapedInk" operator="out" result="pwOutsideMask" />
      <feOffset in="pwOutsideMask" dx="${fmt(deboss * 0.24)}" dy="${fmt(deboss * 0.48)}" result="pwOutsideShift" />
      <feGaussianBlur in="pwOutsideShift" stdDeviation="0.46" result="pwInnerBlur" />
      <feComposite in="pwInnerBlur" in2="pwShapedInk" operator="in" result="pwInnerDeboss" />`
          : `<feFlood flood-opacity="0" result="pwInnerDeboss" />`
      }

      <!-- 6. Final photographic optical merge (plus optional dual-drum subtractive risograph overprint) -->
      ${
        hasMiso
          ? `<feOffset in="pwShapedInk" dx="${fmt(params.misoX ?? 1.2)}" dy="${fmt(params.misoY ?? 0.8)}" result="pwMisoShift" />
      <feFlood flood-color="${params.overprintColor ?? "#B82924"}" flood-opacity="${fmt(isDark ? 0.42 : 0.48)}" result="pwMisoColor" />
      <feComposite in="pwMisoColor" in2="pwMisoShift" operator="in" result="pwMisoSolid" />
      <feComposite in="pwMisoSolid" in2="pwToothMask" operator="in" result="pwMisoDrum" />
      <feMerge result="pwMainLayer">
        <feMergeNode in="pwRimHighlight" />
        <feMergeNode in="pwBleedHalo" />
        <feMergeNode in="pwPressedInk" />
      </feMerge>
      ${
        isDark
          ? `<feMerge><feMergeNode in="pwMisoDrum" /><feMergeNode in="pwMainLayer" /></feMerge>`
          : `<feBlend in="pwMainLayer" in2="pwMisoDrum" mode="multiply" />`
      }`
          : `<feMerge>
        <feMergeNode in="pwRimHighlight" />
        <feMergeNode in="pwBleedHalo" />
        <feMergeNode in="pwPressedInk" />
        <feMergeNode in="pwInnerDeboss" />
      </feMerge>`
      }
    </filter>`;
}

/**
 * Resolves high-level user-friendly printmaking variables (`effect`, `inkType`, `viscosity`,
 * `bleed`, `pressure`, `tooth`, `rollerVariation`, `roughness`) into concrete physical SVG filter parameters.
 */
export function resolveCustomInkParams(
  params: CustomInkParams,
  defaults: { polarity: PressPolarity; intensity: number; seed: number },
): {
  key: string;
  markupParams: Parameters<typeof buildAnalogInkFilterMarkup>[1];
  inkColor?: string;
  blendMode: "multiply" | "normal";
} {
  const baseEffect = params.effect ?? "letterpress";
  const recipe = INK_SHADERS[baseEffect] ?? INK_SHADERS.letterpress;
  const inkProfile = params.inkType ? INK_TYPES[params.inkType] : undefined;
  const polarity = params.polarity ?? defaults.polarity;
  const k = clamp(defaults.intensity, 0, 1.5);

  const viscosity = clamp(params.viscosity ?? inkProfile?.defaultViscosity ?? recipe.viscosity, 0, 1);
  // Lower viscosity naturally increases fluid capillary bleed; higher viscosity tightens bleed & strengthens edge bead
  const viscBleedFactor = 1.35 - viscosity * 0.65;
  const bleedNorm = clamp(params.bleed ?? (inkProfile ? inkProfile.defaultBleed : recipe.bleedOpacity * 1.45), 0, 1);
  const pressureNorm = clamp(params.pressure ?? recipe.debossOffset / 0.95, 0, 1);
  const toothNorm = clamp(params.tooth ?? inkProfile?.defaultTooth ?? recipe.toothStrength, 0, 1);
  const rollerNorm = clamp(params.rollerVariation ?? recipe.rollerVariation, 0, 1);
  const roughNorm = clamp(params.roughness ?? recipe.edgeScale / 1.4, 0, 1);
  const seed = Math.abs(Math.round(params.seed ?? defaults.seed)) % 9999;

  const markupParams: Parameters<typeof buildAnalogInkFilterMarkup>[1] = {
    edgeFreq: recipe.edgeFreq,
    edgeScale: (0.25 + roughNorm * 1.35) * (0.82 + bleedNorm * 0.36) * k,
    bleedStdDev: (0.14 + bleedNorm * 0.78) * viscBleedFactor * k,
    bleedOpacity: clamp((0.08 + bleedNorm * 0.48) * viscBleedFactor * k, 0, 0.68),
    toothFreq: recipe.toothFreq,
    toothStrength: clamp(toothNorm * k, 0, 0.95),
    debossOffset: pressureNorm * 1.05 * k,
    viscosity,
    rollerVariation: clamp(rollerNorm * k, 0, 1),
    polarity,
    seed,
    anisotropicWood: baseEffect === "woodblock",
    misoX: recipe.misoX ? recipe.misoX * k : 0,
    misoY: recipe.misoY ? recipe.misoY * k : 0,
    overprintColor: recipe.overprintColor,
    isHairline: baseEffect === "folio-etch",
    inkType: params.inkType,
  };

  const q = (n: number) => Math.round(n * 100);
  const key = [
    baseEffect,
    params.inkType ?? "none",
    polarity,
    q(viscosity),
    q(bleedNorm),
    q(pressureNorm),
    q(toothNorm),
    q(rollerNorm),
    q(roughNorm),
    q(k),
    seed,
  ].join("|");

  const inkColor =
    inkProfile && inkProfile.id !== "custom"
      ? polarity === "dark"
        ? inkProfile.darkColor
        : inkProfile.lightColor
      : undefined;

  const blendMode: "multiply" | "normal" =
    polarity === "light" && (inkProfile ? inkProfile.multiplyOnLight : baseEffect !== "risograph")
      ? "multiply"
      : "normal";

  return { key, markupParams, inkColor, blendMode };
}

/**
 * Generates all 9 built-in smooth analog printmaking filters (`body-press`, `letterpress`,
 * `ink-bleed`, `colored-ink`, `lithograph`, `woodblock`, `rubber-stamp`, `risograph`, `folio-etch`).
 */
export function buildInkShaderDefsMarkup(options: InkShaderPlateOptions = {}): string {
  const prefix = sanitizeFilterPrefix(options.prefix);
  const k = clamp(options.intensity ?? 1.0, 0, 1.5);
  const polarity: PressPolarity = options.polarity ?? "light";
  const seed = Math.abs(Math.round(options.seed ?? 1923)) % 9999;

  const effects: Array<Exclude<InkEffect, "none">> = [
    "body-press",
    "letterpress",
    "ink-bleed",
    "colored-ink",
    "lithograph",
    "woodblock",
    "rubber-stamp",
    "risograph",
    "folio-etch",
  ];

  const filters = effects
    .map((effect, idx) => {
      const r = INK_SHADERS[effect];
      return buildAnalogInkFilterMarkup(`${prefix}-${effect}`, {
        edgeFreq: r.edgeFreq,
        edgeScale: r.edgeScale * k,
        bleedStdDev: r.bleedStdDev * k,
        bleedOpacity: r.bleedOpacity * k,
        toothFreq: r.toothFreq,
        toothStrength: clamp(r.toothStrength * k, 0, 0.95),
        debossOffset: r.debossOffset * k,
        viscosity: r.viscosity,
        rollerVariation: clamp(r.rollerVariation * k, 0, 1),
        polarity,
        seed: seed + idx * 19,
        anisotropicWood: effect === "woodblock",
        misoX: r.misoX ? r.misoX * k : 0,
        misoY: r.misoY ? r.misoY * k : 0,
        overprintColor: r.overprintColor,
        isHairline: effect === "folio-etch",
        inkType: effect === "colored-ink" ? "vermilion" : "carbon",
      });
    })
    .join("\n");

  return `<defs>${filters}\n</defs>`;
}

/** Returns the CSS `url(#...)` filter reference string for a given ink effect. */
export function getInkFilterUrl(effect: Exclude<InkEffect, "none">, prefix = "pw"): string {
  const safePrefix = sanitizeFilterPrefix(prefix);
  return `url(#${safePrefix}-${effect})`;
}

/**
 * Mounts or updates the zero-footprint hidden SVG shader plate in `document.body ?? document.documentElement`.
 * NEVER uses `display: none` so Chromium/Safari/Firefox always resolve `url(#pw-*)`.
 */
export function upsertInkShaderSvgPlate(options: InkShaderPlateOptions = {}): SVGSVGElement | null {
  if (typeof document === "undefined") return null;
  const prefix = sanitizeFilterPrefix(options.prefix);
  const plateId = `${prefix}-shader-plate`;
  let svg = document.getElementById(plateId) as SVGSVGElement | null;

  if (!svg) {
    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("id", plateId);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.style.position = "absolute";
    svg.style.width = "0";
    svg.style.height = "0";
    svg.style.overflow = "hidden";
    svg.style.pointerEvents = "none";
    const host = document.body ?? document.documentElement;
    host?.appendChild(svg);
  }

  svg.innerHTML = buildInkShaderDefsMarkup(options);
  return svg;
}

/**
 * Compiles & deduplicates a custom per-element SVG filter directly inside the mounted shader plate.
 * Supports unlimited wrapped elements with distinct `viscosity`, `bleed`, `pressure`, `tooth`,
 * `rollerVariation`, `roughness`, and `inkType` settings!
 */
export function upsertCustomInkFilter(
  params: CustomInkParams,
  options: { prefix?: string; polarity?: PressPolarity; intensity?: number; seed?: number } = {},
): CompiledInkBinding {
  const prefix = sanitizeFilterPrefix(options.prefix);
  const polarity: PressPolarity = params.polarity ?? options.polarity ?? "light";
  const intensity = options.intensity ?? 1.0;
  const seed = options.seed ?? 1923;

  const resolved = resolveCustomInkParams(params, { polarity, intensity, seed });
  const filterId = `${prefix}-dyn-${shortHash(resolved.key)}`;
  const filterUrl = `url(#${filterId})`;

  if (typeof document !== "undefined") {
    const plateId = `${prefix}-shader-plate`;
    const svg = (document.getElementById(plateId) as SVGSVGElement | null) ?? upsertInkShaderSvgPlate({ prefix, polarity, intensity, seed });
    const defs = svg?.querySelector("defs");
    if (defs && !document.getElementById(filterId)) {
      const markup = buildAnalogInkFilterMarkup(filterId, resolved.markupParams);
      const wrap = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      wrap.innerHTML = markup;
      const filterEl = wrap.firstElementChild;
      if (filterEl) {
        defs.appendChild(filterEl);
      }
    }
  }

  return {
    filterId,
    filterUrl,
    inkColor: resolved.inkColor,
    blendMode: resolved.blendMode,
  };
}
