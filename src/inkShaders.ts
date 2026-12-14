import { INK_SHADERS } from "./presets.js";
import type { InkEffect, PressPolarity } from "./types.js";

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

/**
 * Generates physically-calibrated SVG `<defs>` filter graphs for all 7 mechanical
 * printmaking shaders (`letterpress`, `ink-bleed`, `lithograph`, `woodblock`,
 * `rubber-stamp`, `risograph`, `folio-etch`).
 *
 * Physics highlights:
 * - Letterpress: True top-left INNER deboss shadow (clipped inside glyph) + physical Heidelberg
 *   ink-squeeze perimeter bead + sunlit lower-right cotton paper rim highlight + fine fiber wicking.
 * - Ink Bleed: Continuous sub-pixel capillary fiber feathering (zero integer Morphology snapping).
 * - Lithograph / Woodblock / Rubber Stamp: Steep lower-tail alpha ramps driven by `toothStrength`
 *   so ~88% of ink stays razor-sharp 100% solid while ~12% of deepest stone/wood/stamp pores break through.
 * - Risograph: Subtractive multiply overprint on light paper with independent offset soy-ink grain.
 * - Folio Etch: Generous vertical region (`y="-150%" height="400%"`) so 1px hairlines never clip.
 */
export function buildInkShaderDefsMarkup(options: InkShaderPlateOptions = {}): string {
  const prefix = sanitizeFilterPrefix(options.prefix);
  const k = clamp(options.intensity ?? 1.0, 0, 1.5);
  const isDark = options.polarity === "dark";
  const seed = Math.abs(Math.round(options.seed ?? 1923)) % 9999;

  const lp = INK_SHADERS.letterpress;
  const ib = INK_SHADERS["ink-bleed"];
  const ci = INK_SHADERS["colored-ink"];
  const li = INK_SHADERS.lithograph;
  const wb = INK_SHADERS.woodblock;
  const rs = INK_SHADERS["rubber-stamp"];
  const ri = INK_SHADERS.risograph;
  const fe = INK_SHADERS["folio-etch"];

  // Northwest studio lighting: sunlit lower-right paper rim, top-left inner cavity shadow
  const rimHighlightColor = isDark ? "#3C3730" : "#FFFDF7";
  const rimHighlightOpacity = isDark ? fmt(0.42 * k) : fmt(0.84 * k);
  const innerBiteColor = isDark ? "#050404" : "#0A0907";
  const innerBiteOpacity = isDark ? fmt(0.48 * k) : fmt(0.36 * k);

  // Calibrated steep-tail grain thresholds driven by each recipe's toothStrength:
  // Keeps ~86-92% of ink 100% solid while deeply punching authentic micro-pits!
  const lpToothSlope = fmt(1.6 + lp.toothStrength * 2.2 * k);
  const lpToothIntercept = fmt(1.0 - (0.34 + lp.toothStrength * 1.15 * k));

  const ibToothSlope = fmt(1.7 + ib.toothStrength * 2.1 * k);
  const ibToothIntercept = fmt(1.0 - (0.36 + ib.toothStrength * 1.1 * k));

  const ciToothSlope = fmt(2.0 + ci.toothStrength * 3.4 * k);
  const ciToothIntercept = fmt(1.0 - (0.50 + ci.toothStrength * 1.65 * k));

  const liToothSlope = fmt(2.4 + li.toothStrength * 4.4 * k);
  const liToothIntercept = fmt(1.0 - (0.68 + li.toothStrength * 2.15 * k));

  const wbToothSlope = fmt(2.8 + wb.toothStrength * 4.8 * k);
  const wbToothIntercept = fmt(1.0 - (0.82 + wb.toothStrength * 2.35 * k));

  const rsToothSlope = fmt(3.2 + rs.toothStrength * 5.2 * k);
  const rsToothIntercept = fmt(1.0 - (0.98 + rs.toothStrength * 2.6 * k));

  const riToothSlope = fmt(2.2 + ri.toothStrength * 3.8 * k);
  const riToothIntercept = fmt(1.0 - (0.62 + ri.toothStrength * 1.75 * k));

  const feToothSlope = fmt(1.4 + fe.toothStrength * 2.4 * k);
  const feToothIntercept = fmt(1.0 - (0.30 + fe.toothStrength * 1.0 * k));

  // Subtle uneven mechanical brayer / inking-roller variation across words (0.88..1.00 alpha)
  const rollerSlope = fmt(0.26 * k);
  const rollerIntercept = fmt(1.0 - 0.14 * k);

  return `
  <defs>
    <!-- 1. LETTERPRESS PLATEN IMPRESSION (Heavy carbon ink: inner deboss + squeeze bead + uneven brayer density + cotton rim) -->
    <filter id="${prefix}-letterpress" x="-8%" y="-20%" width="116%" height="140%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="${fmt(lp.edgeFreq)}" numOctaves="3" seed="${seed}" result="lpFiberNoise" />
      <feDisplacementMap in="SourceGraphic" in2="lpFiberNoise" scale="${fmt(lp.edgeScale * k)}" xChannelSelector="R" yChannelSelector="G" result="lpWicked" />

      <!-- Interior paper tooth applied primarily inside core (leaving pressurized ink-squeeze perimeter bead dense & rich!) -->
      <feMorphology in="lpWicked" operator="erode" radius="0.6" result="lpCore" />
      <feComposite in="lpWicked" in2="lpCore" operator="out" result="lpEdgeBead" />

      <feTurbulence type="fractalNoise" baseFrequency="${fmt(lp.toothFreq)}" numOctaves="2" seed="${seed + 7}" result="lpToothRaw" />
      <feColorMatrix in="lpToothRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="lpToothAlpha" />
      <feComponentTransfer in="lpToothAlpha" result="lpToothMask">
        <feFuncA type="linear" slope="${lpToothSlope}" intercept="${lpToothIntercept}" />
      </feComponentTransfer>
      <feComposite in="lpCore" in2="lpToothMask" operator="in" result="lpTexturedCore" />

      <!-- Subtle low-frequency uneven brayer / press-roller ink density across the headline -->
      <feTurbulence type="fractalNoise" baseFrequency="0.015 0.045" numOctaves="2" seed="${seed + 13}" result="lpRollerRaw" />
      <feColorMatrix in="lpRollerRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="lpRollerAlpha" />
      <feComponentTransfer in="lpRollerAlpha" result="lpRollerMask">
        <feFuncA type="linear" slope="${rollerSlope}" intercept="${rollerIntercept}" />
      </feComponentTransfer>

      <feMerge result="lpCombinedInk">
        <feMergeNode in="lpTexturedCore" />
        <feMergeNode in="lpEdgeBead" />
      </feMerge>
      <feComposite in="lpCombinedInk" in2="lpRollerMask" operator="in" result="lpPressedInk" />

      <!-- True top-left INNER deboss shadow clipped strictly inside pressed glyph -->
      <feFlood flood-color="${innerBiteColor}" flood-opacity="${innerBiteOpacity}" result="lpInnerFlood" />
      <feComposite in="lpInnerFlood" in2="lpWicked" operator="out" result="lpOutsideMask" />
      <feOffset in="lpOutsideMask" dx="${fmt(0.25 * k)}" dy="${fmt(0.55 * k)}" result="lpOutsideShift" />
      <feGaussianBlur in="lpOutsideShift" stdDeviation="${fmt(0.32 * k)}" result="lpInnerBlur" />
      <feComposite in="lpInnerBlur" in2="lpWicked" operator="in" result="lpInnerDeboss" />

      <!-- Sunlit lower-right compressed cotton paper rim highlight -->
      <feOffset in="lpWicked" dx="${fmt(0.2 * k)}" dy="${fmt(lp.debossOffset * k)}" result="lpRimShift" />
      <feFlood flood-color="${rimHighlightColor}" flood-opacity="${rimHighlightOpacity}" result="lpRimFlood" />
      <feComposite in="lpRimFlood" in2="lpRimShift" operator="in" result="lpRimHighlight" />

      <!-- Subtle micro capillary wicking halo -->
      <feGaussianBlur in="lpWicked" stdDeviation="${fmt(lp.bleedStdDev * k)}" result="lpBleedBlur" />
      <feComponentTransfer in="lpBleedBlur" result="lpBleedSoft">
        <feFuncA type="linear" slope="${fmt(lp.bleedOpacity * k)}" intercept="0" />
      </feComponentTransfer>

      <feMerge>
        <feMergeNode in="lpRimHighlight" />
        <feMergeNode in="lpBleedSoft" />
        <feMergeNode in="lpPressedInk" />
        <feMergeNode in="lpInnerDeboss" />
      </feMerge>
    </filter>

    <!-- 2. CAPILLARY INK BLEED (Low-viscosity wet ink wicking into rag fibers + uneven roller pressure + cotton rim) -->
    <filter id="${prefix}-ink-bleed" x="-8%" y="-20%" width="116%" height="140%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="${fmt(ib.edgeFreq)}" numOctaves="4" seed="${seed + 19}" result="ibNoise" />

      <!-- Continuous sub-pixel capillary fiber feathering -->
      <feGaussianBlur in="SourceGraphic" stdDeviation="${fmt(0.48 * k)}" result="ibSoftSpread" />
      <feDisplacementMap in="ibSoftSpread" in2="ibNoise" scale="${fmt(ib.edgeScale * k)}" xChannelSelector="R" yChannelSelector="G" result="ibFeatherWarp" />
      <feGaussianBlur in="ibFeatherWarp" stdDeviation="${fmt(ib.bleedStdDev * 0.72 * k)}" result="ibFeatherBlur" />
      <feComponentTransfer in="ibFeatherBlur" result="ibBleedHalo">
        <feFuncA type="linear" slope="${fmt(ib.bleedOpacity * 1.15 * k)}" intercept="0" />
      </feComponentTransfer>

      <!-- Crisp pressed ink core with organic rag-edge wicking & ink-squeeze bead -->
      <feDisplacementMap in="SourceGraphic" in2="ibNoise" scale="${fmt(0.95 * k)}" xChannelSelector="R" yChannelSelector="G" result="ibCore" />
      <feMorphology in="ibCore" operator="erode" radius="0.55" result="ibInner" />
      <feComposite in="ibCore" in2="ibInner" operator="out" result="ibPerimeterBead" />

      <feTurbulence type="fractalNoise" baseFrequency="${fmt(ib.toothFreq)}" numOctaves="2" seed="${seed + 29}" result="ibToothRaw" />
      <feColorMatrix in="ibToothRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="ibToothAlpha" />
      <feComponentTransfer in="ibToothAlpha" result="ibToothMask">
        <feFuncA type="linear" slope="${ibToothSlope}" intercept="${ibToothIntercept}" />
      </feComponentTransfer>
      <feComposite in="ibInner" in2="ibToothMask" operator="in" result="ibInnerTextured" />

      <!-- Uneven brayer density across monumental headline -->
      <feTurbulence type="fractalNoise" baseFrequency="0.014 0.042" numOctaves="2" seed="${seed + 33}" result="ibRollerRaw" />
      <feColorMatrix in="ibRollerRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="ibRollerAlpha" />
      <feComponentTransfer in="ibRollerAlpha" result="ibRollerMask">
        <feFuncA type="linear" slope="${rollerSlope}" intercept="${rollerIntercept}" />
      </feComponentTransfer>

      <feMerge result="ibCombinedCore">
        <feMergeNode in="ibInnerTextured" />
        <feMergeNode in="ibPerimeterBead" />
      </feMerge>
      <feComposite in="ibCombinedCore" in2="ibRollerMask" operator="in" result="ibCoreTextured" />

      <!-- Lower-right cotton platen rim -->
      <feOffset in="ibCore" dx="${fmt(0.2 * k)}" dy="${fmt(ib.debossOffset * k)}" result="ibRimShift" />
      <feFlood flood-color="${rimHighlightColor}" flood-opacity="${fmt((isDark ? 0.36 : 0.78) * k)}" result="ibRimFlood" />
      <feComposite in="ibRimFlood" in2="ibRimShift" operator="in" result="ibRim" />

      <feMerge>
        <feMergeNode in="ibRim" />
        <feMergeNode in="ibBleedHalo" />
        <feMergeNode in="ibCoreTextured" />
      </feMerge>
    </filter>

    <!-- 2b. MINERAL PIGMENT COLORED INK (Vermilion / Prussian / Ochre: translucent tooth + oily edge bead + zero black fringe) -->
    <filter id="${prefix}-colored-ink" x="-8%" y="-20%" width="116%" height="140%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="${fmt(ci.edgeFreq)}" numOctaves="3" seed="${seed + 37}" result="ciNoise" />
      <feDisplacementMap in="SourceGraphic" in2="ciNoise" scale="${fmt(ci.edgeScale * k)}" xChannelSelector="R" yChannelSelector="G" result="ciWicked" />

      <!-- Translucent mineral pigment shows cotton paper grain slightly more visibly than dense carbon black -->
      <feMorphology in="ciWicked" operator="erode" radius="0.55" result="ciCore" />
      <feComposite in="ciWicked" in2="ciCore" operator="out" result="ciBead" />

      <feTurbulence type="fractalNoise" baseFrequency="${fmt(ci.toothFreq)}" numOctaves="2" seed="${seed + 43}" result="ciToothRaw" />
      <feColorMatrix in="ciToothRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="ciToothAlpha" />
      <feComponentTransfer in="ciToothAlpha" result="ciToothMask">
        <feFuncA type="linear" slope="${ciToothSlope}" intercept="${ciToothIntercept}" />
      </feComponentTransfer>
      <feComposite in="ciCore" in2="ciToothMask" operator="in" result="ciPigmentCore" />

      <!-- Delicate pigment bleed halo -->
      <feGaussianBlur in="ciWicked" stdDeviation="${fmt(ci.bleedStdDev * k)}" result="ciHaloRaw" />
      <feComponentTransfer in="ciHaloRaw" result="ciHalo">
        <feFuncA type="linear" slope="${fmt(ci.bleedOpacity * k)}" intercept="0" />
      </feComponentTransfer>

      <!-- Cotton platen rim -->
      <feOffset in="ciWicked" dx="${fmt(0.18 * k)}" dy="${fmt(ci.debossOffset * k)}" result="ciRimShift" />
      <feFlood flood-color="${rimHighlightColor}" flood-opacity="${fmt((isDark ? 0.3 : 0.74) * k)}" result="ciRimFlood" />
      <feComposite in="ciRimFlood" in2="ciRimShift" operator="in" result="ciRim" />

      <feMerge>
        <feMergeNode in="ciRim" />
        <feMergeNode in="ciHalo" />
        <feMergeNode in="ciPigmentCore" />
        <feMergeNode in="ciBead" />
      </feMerge>
    </filter>

    <!-- 3. BAVARIAN STONE LITHOGRAPH (Planographic flat stone — crisp ink with authentic micro limestone pits) -->
    <filter id="${prefix}-lithograph" x="-8%" y="-20%" width="116%" height="140%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="${fmt(li.edgeFreq)}" numOctaves="3" seed="${seed + 41}" result="liEdgeNoise" />
      <feDisplacementMap in="SourceGraphic" in2="liEdgeNoise" scale="${fmt(li.edgeScale * k)}" xChannelSelector="R" yChannelSelector="G" result="liWarped" />

      <!-- Steep-tail grained limestone pits inside tusche ink -->
      <feTurbulence type="fractalNoise" baseFrequency="${fmt(li.toothFreq)}" numOctaves="2" seed="${seed + 53}" result="liStoneRaw" />
      <feColorMatrix in="liStoneRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="liStoneAlpha" />
      <feComponentTransfer in="liStoneAlpha" result="liStoneMask">
        <feFuncA type="linear" slope="${liToothSlope}" intercept="${liToothIntercept}" />
      </feComponentTransfer>
      <feComposite in="liWarped" in2="liStoneMask" operator="in" result="liInked" />

      <feGaussianBlur in="liWarped" stdDeviation="${fmt(li.bleedStdDev * k)}" result="liBloomRaw" />
      <feComponentTransfer in="liBloomRaw" result="liBloom">
        <feFuncA type="linear" slope="${fmt(li.bleedOpacity * k)}" intercept="0" />
      </feComponentTransfer>

      <feMerge>
        <feMergeNode in="liBloom" />
        <feMergeNode in="liInked" />
      </feMerge>
    </filter>

    <!-- 4. CONSTRUCTIVIST WOODBLOCK / LINOCUT (Anisotropic horizontal woodgrain channels + carved ink relief) -->
    <filter id="${prefix}-woodblock" x="-8%" y="-20%" width="116%" height="140%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="${fmt(wb.edgeFreq)}" numOctaves="2" seed="${seed + 67}" result="wbEdge" />
      <feDisplacementMap in="SourceGraphic" in2="wbEdge" scale="${fmt(wb.edgeScale * k)}" xChannelSelector="R" yChannelSelector="G" result="wbCarved" />

      <!-- Steep-tail horizontal woodgrain striations -->
      <feTurbulence type="fractalNoise" baseFrequency="0.028 0.38" numOctaves="3" seed="${seed + 79}" result="wbGrainRaw" />
      <feColorMatrix in="wbGrainRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="wbGrainAlpha" />
      <feComponentTransfer in="wbGrainAlpha" result="wbGrainMask">
        <feFuncA type="linear" slope="${wbToothSlope}" intercept="${wbToothIntercept}" />
      </feComponentTransfer>
      <feComposite in="wbCarved" in2="wbGrainMask" operator="in" result="wbPrinted" />

      <feOffset in="wbCarved" dx="${fmt(0.18 * k)}" dy="${fmt(wb.debossOffset * k)}" result="wbRimShift" />
      <feFlood flood-color="${rimHighlightColor}" flood-opacity="${fmt((isDark ? 0.3 : 0.65) * k)}" result="wbRimFlood" />
      <feComposite in="wbRimFlood" in2="wbRimShift" operator="in" result="wbRim" />

      <feMerge>
        <feMergeNode in="wbRim" />
        <feMergeNode in="wbPrinted" />
      </feMerge>
    </filter>

    <!-- 5. PRESSROOM RUBBER / METAL STAMP (Porous dry ink interior + preserved compressed perimeter bead) -->
    <filter id="${prefix}-rubber-stamp" x="-10%" y="-20%" width="120%" height="140%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="${fmt(rs.edgeFreq)}" numOctaves="3" seed="${seed + 97}" result="rsNoise" />
      <feDisplacementMap in="SourceGraphic" in2="rsNoise" scale="${fmt(rs.edgeScale * k)}" xChannelSelector="R" yChannelSelector="G" result="rsWarped" />

      <!-- Protect compressed outer rim while punching authentic dry rubber pores inside stroke -->
      <feMorphology in="rsWarped" operator="erode" radius="0.65" result="rsInner" />
      <feComposite in="rsWarped" in2="rsInner" operator="out" result="rsOuterBead" />

      <feTurbulence type="fractalNoise" baseFrequency="${fmt(rs.toothFreq)}" numOctaves="3" seed="${seed + 103}" result="rsPoresRaw" />
      <feColorMatrix in="rsPoresRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="rsPoresAlpha" />
      <feComponentTransfer in="rsPoresAlpha" result="rsPoresMask">
        <feFuncA type="linear" slope="${rsToothSlope}" intercept="${rsToothIntercept}" />
      </feComponentTransfer>
      <feComposite in="rsInner" in2="rsPoresMask" operator="in" result="rsPorousInner" />

      <feGaussianBlur in="rsWarped" stdDeviation="${fmt(rs.bleedStdDev * k)}" result="rsRimBlur" />
      <feComponentTransfer in="rsRimBlur" result="rsRimSoft">
        <feFuncA type="linear" slope="${fmt(rs.bleedOpacity * k)}" intercept="0" />
      </feComponentTransfer>

      <feMerge>
        <feMergeNode in="rsRimSoft" />
        <feMergeNode in="rsPorousInner" />
        <feMergeNode in="rsOuterBead" />
      </feMerge>
    </filter>

    <!-- 6. RISOGRAPH DUAL-DRUM OVERPRINT (Subtractive multiply overprint + independent soy-ink drum grains) -->
    <filter id="${prefix}-risograph" x="-10%" y="-20%" width="120%" height="140%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="${fmt(ri.edgeFreq)}" numOctaves="2" seed="${seed + 127}" result="riNoise" />
      <feDisplacementMap in="SourceGraphic" in2="riNoise" scale="${fmt(ri.edgeScale * k)}" xChannelSelector="R" yChannelSelector="G" result="riPrimary" />

      <!-- Secondary misregistered vermilion drum with its own offset soy-ink halftone grain -->
      <feOffset in="riPrimary" dx="${fmt(ri.misoX * k)}" dy="${fmt(ri.misoY * k)}" result="riShift" />
      <feFlood flood-color="${ri.overprintColor ?? "#B82924"}" flood-opacity="${fmt((isDark ? 0.42 : 0.48) * k)}" result="riGhostColor" />
      <feComposite in="riGhostColor" in2="riShift" operator="in" result="riGhostSolid" />
      <feTurbulence type="fractalNoise" baseFrequency="${fmt(ri.toothFreq)}" numOctaves="2" seed="${seed + 151}" result="riGhostGrainRaw" />
      <feColorMatrix in="riGhostGrainRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="riGhostGrainAlpha" />
      <feComponentTransfer in="riGhostGrainAlpha" result="riGhostGrainMask">
        <feFuncA type="linear" slope="${riToothSlope}" intercept="${riToothIntercept}" />
      </feComponentTransfer>
      <feComposite in="riGhostSolid" in2="riGhostGrainMask" operator="in" result="riGhostDrum" />

      <!-- Primary drum soy-ink tooth -->
      <feTurbulence type="fractalNoise" baseFrequency="${fmt(ri.toothFreq)}" numOctaves="2" seed="${seed + 139}" result="riToothRaw" />
      <feColorMatrix in="riToothRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="riToothAlpha" />
      <feComponentTransfer in="riToothAlpha" result="riToothMask">
        <feFuncA type="linear" slope="${riToothSlope}" intercept="${riToothIntercept}" />
      </feComponentTransfer>
      <feComposite in="riPrimary" in2="riToothMask" operator="in" result="riPrimaryTooth" />

      ${
        isDark
          ? `<feMerge><feMergeNode in="riGhostDrum" /><feMergeNode in="riPrimaryTooth" /></feMerge>`
          : `<feBlend in="riPrimaryTooth" in2="riGhostDrum" mode="multiply" />`
      }
    </filter>

    <!-- 7. COPPERPLATE / FOLIO ETCH (Drypoint burr ink-density modulation + tall region so 1px hairlines never clip) -->
    <filter id="${prefix}-folio-etch" x="-6%" y="-150%" width="112%" height="400%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="${fmt(fe.edgeFreq)}" numOctaves="2" seed="${seed + 157}" result="feNoise" />
      <feDisplacementMap in="SourceGraphic" in2="feNoise" scale="${fmt(fe.edgeScale * k)}" xChannelSelector="R" yChannelSelector="G" result="feEtched" />

      <feTurbulence type="fractalNoise" baseFrequency="${fmt(fe.toothFreq)}" numOctaves="2" seed="${seed + 173}" result="feBurrRaw" />
      <feColorMatrix in="feBurrRaw" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.34 0.33 0.33 0 0" result="feBurrAlpha" />
      <feComponentTransfer in="feBurrAlpha" result="feBurrMask">
        <feFuncA type="linear" slope="${feToothSlope}" intercept="${feToothIntercept}" />
      </feComponentTransfer>
      <feComposite in="feEtched" in2="feBurrMask" operator="in" result="feDrypoint" />
    </filter>
  </defs>`;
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
