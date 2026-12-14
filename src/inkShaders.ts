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
  /** Optional 1:1 stock-matched RGB paper-contact absorption map data URL from `synthesizePaperInkMap()`. */
  paperMapUrl?: string;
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
 * Core Paper-Coupled Physical Printmaking Shader Builder (v0.5.0).
 *
 * ZERO `<feDisplacementMap>` (eliminates Skia integer pixel-shifting & wavy cartoon edges!).
 * ZERO `<feMorphology>` (eliminates 1px square bitmap stair-stepping!).
 *
 * Couples EVERY printed letter, numeral, border, and rule directly to the active paper stock's
 * 1:1 photographic heightfield via `<feImage>` (`paperMapUrl`) so ink physically interacts with paper:
 *  1. **1:1 Paper-Grain Capillary Level-Set**: Softens sharp digital vector corners into organic
 *     wet-ink traps & microscopic cotton-fiber absorption along straight cast-metal stems.
 *  2. **Paper Texture Inside Every Ink Stroke**: Real 1:1 cotton valleys, laid wire ribs, and
 *     dry-ink micro-salting break authentically through the interior of every letter & rule.
 *  3. **Letterpress Ink-Squeeze Perimeter Bead ("Squash Ring")**: Platen pressure squeezes wet
 *     ink outward into a visibly richer, denser perimeter rim framing the paper-textured interior.
 *  4. **Visible Wet Capillary Ink Bleed**: Fluid ink feathers softly outward along real cotton
 *     capillaries (driven by `bleed` & inverse `viscosity`).
 *  5. **Physical 3D Platen Impression**: Clipped top-left recessed cavity shadow + bright sunlit
 *     lower-right cotton ridge + subtle outer paper compression dip.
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
    distress?: number;
    debossOffset: number;
    viscosity: number;
    rollerVariation: number;
    polarity: PressPolarity;
    seed: number;
    paperMapUrl?: string;
    anisotropicWood?: boolean;
    isLitho?: boolean;
    isStamp?: boolean;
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
  const bleedStd = clamp(params.bleedStdDev, 0, 1.8);
  const bleedOp = clamp(params.bleedOpacity, 0, 0.85);
  const toothFreq = clamp(params.toothFreq, 0.06, 0.24);
  const tooth = clamp(params.toothStrength, 0, 1);
  // Distress (0 = crisp freshly inked museum proof, 0.16 = rich fresh press, 0.65+ = vintage woodblock/stamp)
  const distress = clamp(params.distress ?? tooth * 0.36, 0, 1);
  const deboss = clamp(params.debossOffset, 0, 1.5);
  const visc = clamp(params.viscosity, 0, 1);
  const roller = clamp(params.rollerVariation, 0, 1);
  const isWood = Boolean(params.anisotropicWood);
  const isLitho = Boolean(params.isLitho);
  const isStamp = Boolean(params.isStamp);

  // 1. Zero-Displacement Capillary Level-Set Ink Shape (ZERO feDisplacementMap / ZERO feMorphology!)
  const spreadRadius = clamp(0.18 + bleedStd * 0.30 + edgeScale * 0.10, 0.15, 0.56);
  const pigmentBlur = clamp(spreadRadius * 0.68, 0.13, 0.38);
  const wickStrength = clamp(0.16 + edgeScale * 0.18 + bleedOp * 0.28, 0.12, 0.50);
  const wickBase = 1.0 - wickStrength * 0.46;
  const rampSlope = clamp(2.65 + visc * 1.25, 2.4, 3.9);
  const rampIntercept = -(rampSlope * 0.48 - 0.5);

  // 2. Variable Ink Distress & Paper Texture Inside Strokes
  //    Steeper contrast threshold keeps inked ridges DEEP & RICH (never washed-out grey!)
  //    while letting bare cotton valleys / woodgrain / limestone pores break cleanly through!
  const effDistress = clamp(distress * 0.88 + tooth * 0.14, 0, 1);
  const toothSlope = fmt(
    isWood ? 4.8 + effDistress * 2.4 : isStamp ? 3.2 + effDistress * 2.0 : isLitho ? 2.4 + effDistress * 1.8 : 1.05 + effDistress * 2.35,
  );
  const toothIntercept = fmt(
    isWood
      ? clamp(-0.20 - effDistress * 1.70, -1.65, -0.05)
      : isStamp
        ? clamp(0.50 - effDistress * 1.38, -1.15, 0.40)
        : isLitho
          ? clamp(0.66 - effDistress * 1.15, -0.75, 0.60)
          : clamp(0.96 - effDistress * 1.18, -0.45, 0.94),
  );

  // 3. Letterpress Ink-Squeeze Perimeter Bead ("Squash Ring")
  //    Heavy platen pressure pushes ink outward into a visibly darker/denser perimeter meniscus!
  const beadCoreBlur = fmt(0.68 + visc * 0.42);
  const coreKeep = fmt(
    isWood || isStamp
      ? 0.98
      : clamp(0.96 - effDistress * 0.12 - (deboss > 0.4 ? 0.06 : 0.02), 0.78, 0.97),
  );
  const beadBoost = fmt(clamp(0.85 + visc * 0.65 + (deboss > 0.4 ? 0.30 : 0), 0.75, 1.65));

  // 4. Low-frequency uneven Vandercook brayer / form-roller ink-film undulation across lines
  const rollerSlope = fmt(0.24 * roller);
  const rollerIntercept = fmt(1.0 - 0.10 * roller);

  // 5. Physical 3D Platen Deboss (315deg top-left grazing light — clearly tactile when pressure > 0, ZERO on litho!)
  const pNorm = Math.min(deboss / 0.85, 1.3);
  const rimHighlightColor = isDark ? "#5A5C64" : "#FFFDF8";
  const rimHighlightOpacity = fmt(clamp((isDark ? 0.34 : 0.92) * pNorm, 0, 0.96));
  const innerBiteColor = isDark ? "#050507" : "#120E09";
  const innerBiteOpacity = fmt(clamp((isDark ? 0.48 : 0.56) * pNorm, 0, 0.66));
  const pillowColor = isDark ? "#000000" : "#4A3B28";
  const pillowOpacity = fmt(clamp((isDark ? 0.24 : 0.18) * pNorm, 0, 0.26));

  const xPad = params.misoX ? "-14%" : "-8%";
  const wPad = params.misoX ? "128%" : "116%";
  const yPad = params.isHairline ? "-250%" : "-22%";
  const hPad = params.isHairline ? "600%" : "144%";
  const fiberFreqAttr = fmt(clamp(edgeFreq * 1.65, 0.06, 0.18));

  const hasMiso = Boolean(params.misoX && Math.abs(params.misoX) > 0.01);
  const hasColoredNoInnerBlack =
    params.inkType && params.inkType !== "carbon" && params.inkType !== "sepia" && params.inkType !== "custom";

  // Stock-matched 1:1 paper-coupled texture + specialty surface grain (anisotropic wood / limestone / porous rubber)
  const specialtyToothMarkup = isWood
    ? `<!-- Carved 12:1 anisotropic woodgrain channels cutting sharply through rich black relief ink -->
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.26" numOctaves="3" seed="${seed + 11}" result="pwWoodRaw" />
      <feColorMatrix in="pwWoodRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="pwWoodA" />
      <feColorMatrix in="pwPaperTex" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.65 0 0.35 0 0" result="pwPaperToothA" />
      <feComposite in="pwWoodA" in2="pwPaperToothA" operator="arithmetic" k1="0.25" k2="0.78" k3="0.14" k4="0" result="pwToothAlpha" />`
    : isLitho
      ? `<!-- Fine calcareous Solnhofen limestone micro-grain (1-2px stipple, strictly planographic) -->
      <feTurbulence type="fractalNoise" baseFrequency="0.28" numOctaves="2" seed="${seed + 17}" result="pwStoneRaw" />
      <feColorMatrix in="pwStoneRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="pwStoneA" />
      <feColorMatrix in="pwPaperTex" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.55 0 0.45 0 0" result="pwPaperToothA" />
      <feComposite in="pwStoneA" in2="pwPaperToothA" operator="arithmetic" k1="0.45" k2="0.58" k3="0.22" k4="0" result="pwToothAlpha" />`
      : isStamp
        ? `<!-- Coarse porous rubber-stamp foam pad stipple + dry-pad ink breakup -->
      <feTurbulence type="fractalNoise" baseFrequency="0.15" numOctaves="3" seed="${seed + 29}" result="pwFoamRaw" />
      <feColorMatrix in="pwFoamRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="pwFoamA" />
      <feColorMatrix in="pwPaperTex" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.50 0 0.50 0 0" result="pwPaperToothA" />
      <feComposite in="pwFoamA" in2="pwPaperToothA" operator="arithmetic" k1="0.40" k2="0.62" k3="0.20" k4="0" result="pwToothAlpha" />`
        : `<feColorMatrix in="pwPaperTex" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.60 0 0.40 0 0" result="pwToothAlpha" />`;

  const paperSourceMarkup = params.paperMapUrl
    ? `<!-- Stock-matched 1:1 photographic paper heightfield & cotton absorption map -->
      <feImage href="${params.paperMapUrl}" x="0" y="0" width="768" height="512" preserveAspectRatio="none" result="pwPaperTile" />
      <feTile in="pwPaperTile" result="pwPaperTex" />
      <!-- G channel -> 1:1 fine cotton capillary field -->
      <feColorMatrix in="pwPaperTex" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 1 0 0 0" result="pwFiberA" />
      <!-- R+B channels -> 1:1 paper valleys + specialty surface grain -->
      ${specialtyToothMarkup}`
    : `<feTurbulence type="fractalNoise" baseFrequency="${fiberFreqAttr}" numOctaves="3" seed="${seed}" result="pwFiberRaw" />
      <feGaussianBlur in="pwFiberRaw" stdDeviation="0.42" result="pwFiberSmooth" />
      <feColorMatrix in="pwFiberSmooth" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.34 0.33 0.33 0 0" result="pwFiberA" />
      <feTurbulence type="fractalNoise" baseFrequency="${isWood ? "0.014 0.21" : isLitho ? "0.28" : fmt(toothFreq * 0.85)}" numOctaves="2" seed="${seed + 11}" result="pwToothRaw" />
      <feGaussianBlur in="pwToothRaw" stdDeviation="0.30" result="pwToothSmooth" />
      <feColorMatrix in="pwToothSmooth" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="pwToothAlpha" />`;

  // Dark polarity physical invariant: opaque chalk/serigraph ink on black paper NEVER emits a glowing bright Gaussian outer halo!
  const emitBleed = !isDark && bleedStd > 0.02 && bleedOp > 0.01;

  return `
    <filter id="${filterId}" x="${xPad}" y="${yPad}" width="${wPad}" height="${hPad}" color-interpolation-filters="sRGB">
      ${paperSourceMarkup}

      <!-- 1. Zero-Displacement Capillary Level-Set Ink Shape (ZERO feDisplacementMap / ZERO feMorphology!) -->
      <feGaussianBlur in="SourceAlpha" stdDeviation="${fmt(spreadRadius)}" result="pwBlurA" />
      <feComposite in="pwBlurA" in2="pwFiberA" operator="arithmetic" k1="${fmt(wickStrength)}" k2="${fmt(wickBase)}" k3="0" k4="0" result="pwWickField" />
      <feComponentTransfer in="pwWickField" result="pwInkMask">
        <feFuncA type="linear" slope="${fmt(rampSlope)}" intercept="${fmt(rampIntercept)}" />
      </feComponentTransfer>

      <!-- Carry exact true CSS pigment color(s) cleanly into the fibrous capillary ink mask -->
      <feGaussianBlur in="SourceGraphic" stdDeviation="${fmt(pigmentBlur)}" result="pwPigmentBlur" />
      <feComponentTransfer in="pwPigmentBlur" result="pwPigmentSolid">
        <feFuncA type="linear" slope="6" intercept="0" />
      </feComponentTransfer>
      <feComposite in="pwPigmentSolid" in2="pwInkMask" operator="in" result="pwShapedInk" />

      <!-- 2. Paper Texture Inside Stroke Interior + Richer Squeezed Ink Perimeter Ring ("Squash Halo") -->
      <feGaussianBlur in="pwShapedInk" stdDeviation="${beadCoreBlur}" result="pwInnerSoft" />
      <feComposite in="pwShapedInk" in2="pwInnerSoft" operator="out" result="pwSmoothBead" />

      <feComponentTransfer in="pwToothAlpha" result="pwToothMask">
        <feFuncA type="linear" slope="${toothSlope}" intercept="${toothIntercept}" />
      </feComponentTransfer>
      <feComposite in="pwShapedInk" in2="pwToothMask" operator="in" result="pwToothedBody" />

      <!-- Interior carries crisp paper/wood/stone grain (coreKeep); squeezed perimeter pools richly (beadBoost) -->
      <feComponentTransfer in="pwToothedBody" result="pwBodyGain">
        <feFuncA type="linear" slope="${coreKeep}" intercept="0" />
      </feComponentTransfer>
      <feComponentTransfer in="pwSmoothBead" result="pwBeadGain">
        <feFuncA type="linear" slope="${beadBoost}" intercept="0" />
      </feComponentTransfer>
      <feMerge result="pwBeadedInk">
        <feMergeNode in="pwBodyGain" />
        <feMergeNode in="pwBeadGain" />
      </feMerge>

      <!-- 3. Subtle low-frequency uneven brayer / cylinder press-roller transfer across lines -->
      ${
        roller > 0.02
          ? `<feTurbulence type="fractalNoise" baseFrequency="0.006 0.022" numOctaves="2" seed="${seed + 23}" result="pwRollerRaw" />
      <feColorMatrix in="pwRollerRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="pwRollerAlpha" />
      <feComponentTransfer in="pwRollerAlpha" result="pwRollerMask">
        <feFuncA type="linear" slope="${rollerSlope}" intercept="${rollerIntercept}" />
      </feComponentTransfer>
      <feComposite in="pwBeadedInk" in2="pwRollerMask" operator="in" result="pwPressedInk" />`
          : `<feOffset in="pwBeadedInk" dx="0" dy="0" result="pwPressedInk" />`
      }

      <!-- 4. Fiber-Gated Anisotropic Capillary Wicking (ZERO symmetrical Photoshop outer-glow! Suppressed on dark stock!) -->
      ${
        emitBleed
          ? `<feComponentTransfer in="pwFiberA" result="pwCapillaryChannels">
        <feFuncA type="linear" slope="2.9" intercept="-1.05" />
      </feComponentTransfer>
      <feGaussianBlur in="pwShapedInk" stdDeviation="${fmt(clamp(bleedStd * 0.78, 0.18, 0.85))}" result="pwBleedSoft" />
      <feComposite in="pwBleedSoft" in2="pwCapillaryChannels" operator="in" result="pwBleedFiber" />
      <feComponentTransfer in="pwBleedFiber" result="pwBleedHalo">
        <feFuncA type="linear" slope="${fmt(clamp(bleedOp * 0.82, 0, 0.62))}" intercept="0" />
      </feComponentTransfer>`
          : `<feFlood flood-opacity="0" result="pwBleedHalo" />`
      }

      <!-- 5. Physical 3D Platen Impression (315deg grazing light: sunlit bottom-right cotton ridge + clipped top-left inner wall) -->
      ${
        deboss > 0.08
          ? `<feOffset in="pwShapedInk" dx="${fmt(-deboss * 0.28)}" dy="${fmt(-deboss * 0.32)}" result="pwPillowShift" />
      <feGaussianBlur in="pwPillowShift" stdDeviation="${fmt(0.65 + deboss * 0.45)}" result="pwPillowBlur" />
      <feFlood flood-color="${pillowColor}" flood-opacity="${pillowOpacity}" result="pwPillowFlood" />
      <feComposite in="pwPillowFlood" in2="pwPillowBlur" operator="in" result="pwPillowDip" />
      <feOffset in="pwShapedInk" dx="${fmt(deboss * 0.52)}" dy="${fmt(deboss * 0.96)}" result="pwRimShift" />
      <feGaussianBlur in="pwRimShift" stdDeviation="0.38" result="pwRimSoft" />
      <feFlood flood-color="${rimHighlightColor}" flood-opacity="${rimHighlightOpacity}" result="pwRimFlood" />
      <feComposite in="pwRimFlood" in2="pwRimSoft" operator="in" result="pwRimHighlight" />`
          : `<feFlood flood-opacity="0" result="pwPillowDip" />
      <feFlood flood-opacity="0" result="pwRimHighlight" />`
      }
      ${
        deboss > 0.35 && !hasColoredNoInnerBlack
          ? `<feFlood flood-color="${innerBiteColor}" flood-opacity="${innerBiteOpacity}" result="pwInnerFlood" />
      <feComposite in="pwInnerFlood" in2="pwShapedInk" operator="out" result="pwOutsideMask" />
      <feOffset in="pwOutsideMask" dx="${fmt(deboss * 0.56)}" dy="${fmt(deboss * 0.92)}" result="pwOutsideShift" />
      <feGaussianBlur in="pwOutsideShift" stdDeviation="0.46" result="pwInnerBlur" />
      <feComposite in="pwInnerBlur" in2="pwShapedInk" operator="in" result="pwInnerDeboss" />`
          : `<feFlood flood-opacity="0" result="pwInnerDeboss" />`
      }

      <!-- 6. Final photographic optical merge (plus independent dual-drum risograph stencil grain & overprint) -->
      ${
        hasMiso
          ? `<feTurbulence type="fractalNoise" baseFrequency="0.26" numOctaves="2" seed="${seed + 41}" result="pwRisoGrainRaw" />
      <feColorMatrix in="pwRisoGrainRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="pwRisoGrainA" />
      <feComponentTransfer in="pwRisoGrainA" result="pwRisoStencil">
        <feFuncA type="linear" slope="2.6" intercept="-0.62" />
      </feComponentTransfer>
      <feOffset in="pwShapedInk" dx="${fmt(params.misoX ?? 1.7)}" dy="${fmt(params.misoY ?? 1.0)}" result="pwMisoShift" />
      <feFlood flood-color="${isDark ? "#D97559" : params.overprintColor ?? "#A02C2D"}" flood-opacity="${fmt(isDark ? 0.72 : 0.76)}" result="pwMisoColor" />
      <feComposite in="pwMisoColor" in2="pwMisoShift" operator="in" result="pwMisoSolid" />
      <feComposite in="pwMisoSolid" in2="pwRisoStencil" operator="in" result="pwMisoDrum" />
      <feMerge result="pwMainLayer">
        <feMergeNode in="pwPillowDip" />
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
        <feMergeNode in="pwPillowDip" />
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
 * `bleed`, `pressure`, `tooth`, `distress`, `rollerVariation`, `roughness`) into concrete physical SVG filter parameters.
 */
export function resolveCustomInkParams(
  params: CustomInkParams,
  defaults: { polarity: PressPolarity; intensity: number; seed: number; paperMapUrl?: string },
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
  const distressNorm = clamp(params.distress ?? toothNorm * 0.36, 0, 1);
  const rollerNorm = clamp(params.rollerVariation ?? recipe.rollerVariation, 0, 1);
  const roughNorm = clamp(params.roughness ?? recipe.edgeScale / 1.4, 0, 1);
  const seed = Math.abs(Math.round(params.seed ?? defaults.seed)) % 9999;

  const markupParams: Parameters<typeof buildAnalogInkFilterMarkup>[1] = {
    edgeFreq: recipe.edgeFreq,
    edgeScale: (0.25 + roughNorm * 1.35) * (0.82 + bleedNorm * 0.36) * k,
    bleedStdDev: (0.14 + bleedNorm * 0.78) * viscBleedFactor * k,
    bleedOpacity: clamp((0.12 + bleedNorm * 0.56) * viscBleedFactor * k, 0, 0.82),
    toothFreq: recipe.toothFreq,
    toothStrength: clamp(toothNorm * k, 0, 0.98),
    distress: clamp(distressNorm * k, 0, 1),
    debossOffset: pressureNorm * 1.15 * k,
    viscosity,
    rollerVariation: clamp(rollerNorm * k, 0, 1),
    polarity,
    seed,
    paperMapUrl: defaults.paperMapUrl,
    anisotropicWood: baseEffect === "woodblock",
    isLitho: baseEffect === "lithograph",
    isStamp: baseEffect === "rubber-stamp",
    misoX: recipe.misoX ? recipe.misoX * k : 0,
    misoY: recipe.misoY ? recipe.misoY * k : 0,
    overprintColor: recipe.overprintColor,
    isHairline: baseEffect === "copperplate",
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
    q(distressNorm),
    q(rollerNorm),
    q(roughNorm),
    q(k),
    seed,
    defaults.paperMapUrl ? shortHash(defaults.paperMapUrl.slice(-64)) : "nomap",
  ].join("|");

  const inkColor =
    inkProfile && inkProfile.id !== "custom"
      ? polarity === "dark"
        ? inkProfile.darkColor
        : inkProfile.lightColor
      : undefined;

  // Keep `normal` blend mode when platen pressure > 0.35 so sunlit `#FFFDF8` lower-right cotton ridges stay 100% visible!
  const blendMode: "multiply" | "normal" =
    polarity === "light" &&
    pressureNorm <= 0.35 &&
    (inkProfile ? inkProfile.multiplyOnLight : baseEffect !== "risograph")
      ? "multiply"
      : "normal";

  return { key, markupParams, inkColor, blendMode };
}

/**
 * Generates all 9 built-in paper-coupled optical printmaking filters (`body-press`, `letterpress`,
 * `ink-bleed`, `colored-ink`, `lithograph`, `woodblock`, `rubber-stamp`, `risograph`, `copperplate`).
 */
export function buildInkShaderDefsMarkup(options: InkShaderPlateOptions = {}): string {
  const prefix = sanitizeFilterPrefix(options.prefix);
  const k = clamp(options.intensity ?? 1.0, 0, 1.5);
  const polarity: PressPolarity = options.polarity ?? "light";
  const seed = Math.abs(Math.round(options.seed ?? 1450)) % 9999;

  const effects: Array<Exclude<InkEffect, "none">> = [
    "body-press",
    "letterpress",
    "ink-bleed",
    "colored-ink",
    "lithograph",
    "woodblock",
    "rubber-stamp",
    "risograph",
    "copperplate",
  ];

  // Clean fresh museum press by default (~0.10..0.20); expressive dry-brayer reserved for woodblock/stamp
  const defaultDistress: Record<Exclude<InkEffect, "none">, number> = {
    "body-press": 0.10,
    letterpress: 0.15,
    "ink-bleed": 0.18,
    "colored-ink": 0.20,
    lithograph: 0.38,
    woodblock: 0.62,
    "rubber-stamp": 0.68,
    risograph: 0.28,
    copperplate: 0.12,
  };

  const filters = effects
    .map((effect, idx) => {
      const r = INK_SHADERS[effect];
      return buildAnalogInkFilterMarkup(`${prefix}-${effect}`, {
        edgeFreq: r.edgeFreq,
        edgeScale: r.edgeScale * k,
        bleedStdDev: r.bleedStdDev * k,
        bleedOpacity: r.bleedOpacity * k,
        toothFreq: r.toothFreq,
        toothStrength: clamp(r.toothStrength * k, 0, 0.98),
        distress: clamp(defaultDistress[effect] * k, 0, 1),
        debossOffset: r.debossOffset * k,
        viscosity: r.viscosity,
        rollerVariation: clamp(r.rollerVariation * k, 0, 1),
        polarity,
        seed: seed + idx * 19,
        paperMapUrl: options.paperMapUrl,
        anisotropicWood: effect === "woodblock",
        isLitho: effect === "lithograph",
        isStamp: effect === "rubber-stamp",
        misoX: r.misoX ? r.misoX * k : 0,
        misoY: r.misoY ? r.misoY * k : 0,
        overprintColor: r.overprintColor,
        isHairline: effect === "copperplate",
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
  options: { prefix?: string; polarity?: PressPolarity; intensity?: number; seed?: number; paperMapUrl?: string } = {},
): CompiledInkBinding {
  const prefix = sanitizeFilterPrefix(options.prefix);
  const polarity: PressPolarity = params.polarity ?? options.polarity ?? "light";
  const intensity = options.intensity ?? 1.0;
  const seed = options.seed ?? 1450;

  const resolved = resolveCustomInkParams(params, { polarity, intensity, seed, paperMapUrl: options.paperMapUrl });
  const filterId = `${prefix}-dyn-${shortHash(resolved.key)}`;
  const filterUrl = `url(#${filterId})`;

  if (typeof document !== "undefined") {
    const plateId = `${prefix}-shader-plate`;
    const svg =
      (document.getElementById(plateId) as SVGSVGElement | null) ??
      upsertInkShaderSvgPlate({ prefix, polarity, intensity, seed, paperMapUrl: options.paperMapUrl });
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
