import type { InkEffect, InkShaderRecipe, PaperStock, PaperStockRecipe } from "./types.js";

/**
 * Calibrated archival paper stock recipes modeled on physical printmaking papers
 * (300gsm Arches / Hahnemühle cotton rag, European laid mould-made, cold-press tooth,
 * 1923 Weimar broadsheet newsprint, darkroom Bavarian limestone litho, and bookcloth linen).
 */
export const PAPER_STOCKS: Record<PaperStock, PaperStockRecipe> = {
  "cotton-rag": {
    id: "cotton-rag",
    label: "300gsm Cotton Rag",
    description: "Warm uncoated 100% cotton rag broadsheet with raking-light felt tooth, interlaced cellulose fibers, and subtle raw-linen flecks.",
    polarity: "light",
    baseRgb: [237, 231, 217], // #EDE7D9
    cloudRgb: [222, 213, 194],
    relief: 0.72,
    cloudStrength: 0.38,
    tooth: 0.58,
    laidWire: 0.0,
    laidChain: 0.0,
    weave: 0.0,
    fiberCount: 420,
    fiberOpacity: 0.24,
    fleckCount: 165,
    fleckOpacity: 0.34,
    tileCssSize: 320,
  },
  "laid-archival": {
    id: "laid-archival",
    label: "Laid Archival",
    description: "Mould-made European laid paper with organic brass-wire horizontal ribs, vertical chain impressions, and warm cotton deckle clouds.",
    polarity: "light",
    baseRgb: [241, 236, 224], // #F1ECE0
    cloudRgb: [224, 216, 198],
    relief: 0.68,
    cloudStrength: 0.34,
    tooth: 0.46,
    laidWire: 0.68,
    laidChain: 0.55,
    weave: 0.0,
    fiberCount: 340,
    fiberOpacity: 0.20,
    fleckCount: 110,
    fleckOpacity: 0.28,
    tileCssSize: 320,
  },
  "cold-press": {
    id: "cold-press",
    label: "Cold-Press Heavy",
    description: "Deep-tooth 400gsm cold-press intaglio & letterpress stock with pronounced raking-light micro-valleys and heavy cotton nap.",
    polarity: "light",
    baseRgb: [235, 229, 214], // #EBE5D6
    cloudRgb: [215, 205, 185],
    relief: 1.0,
    cloudStrength: 0.48,
    tooth: 0.88,
    laidWire: 0.0,
    laidChain: 0.0,
    weave: 0.0,
    fiberCount: 540,
    fiberOpacity: 0.30,
    fleckCount: 210,
    fleckOpacity: 0.38,
    tileCssSize: 300,
  },
  "newsprint-1923": {
    id: "newsprint-1923",
    label: "1923 Weimar Newsprint",
    description: "Aged mechanical wood-pulp exhibition broadsheet with warm ochre mottling, dense lignin shives, and directional press streaks.",
    polarity: "light",
    baseRgb: [228, 219, 199], // #E4DBC7
    cloudRgb: [204, 190, 162],
    relief: 0.64,
    cloudStrength: 0.62,
    tooth: 0.72,
    laidWire: 0.14,
    laidChain: 0.0,
    weave: 0.0,
    fiberCount: 680,
    fiberOpacity: 0.34,
    fleckCount: 420,
    fleckOpacity: 0.48,
    tileCssSize: 288,
  },
  "darkroom-litho": {
    id: "darkroom-litho",
    label: "Darkroom Litho Stone",
    description: "Obsidian warm charcoal cotton & Bavarian limestone grain for dark-mode letterpress with subtle bone-chalk mineral tooth.",
    polarity: "dark",
    baseRgb: [20, 19, 17], // #141311
    cloudRgb: [33, 30, 26],
    relief: 0.66,
    cloudStrength: 0.44,
    tooth: 0.62,
    laidWire: 0.0,
    laidChain: 0.0,
    weave: 0.0,
    fiberCount: 360,
    fiberOpacity: 0.16,
    fleckCount: 150,
    fleckOpacity: 0.24,
    tileCssSize: 320,
  },
  "linen-binding": {
    id: "linen-binding",
    label: "Archival Bookcloth Linen",
    description: "Tightly woven archival bookbinder's linen spine with crisp warp/weft relief, subtle sizing sheen, and slub thread variation.",
    polarity: "light",
    baseRgb: [223, 215, 200],
    cloudRgb: [206, 197, 179],
    relief: 0.78,
    cloudStrength: 0.24,
    tooth: 0.35,
    laidWire: 0.0,
    laidChain: 0.0,
    weave: 0.92,
    fiberCount: 180,
    fiberOpacity: 0.16,
    fleckCount: 70,
    fleckOpacity: 0.20,
    tileCssSize: 240,
  },
};

/**
 * Physically-calibrated mechanical printmaking ink shader recipes.
 * Displacements are tuned to sub-pixel / low-pixel ranges so monumental display
 * typography stays crisp while breaking sterile digital Bezier outlines into
 * organic ink-on-cotton impressions.
 */
export const INK_SHADERS: Record<Exclude<InkEffect, "none">, InkShaderRecipe> = {
  letterpress: {
    id: "letterpress",
    label: "Letterpress Platen",
    description: "Movable lead type pressed into damp cotton rag: top inner platen bite, sunlit lower paper-rim highlight, micro ink-squeeze bead, and fine cellulose wicking.",
    edgeFreq: 0.085,
    edgeScale: 1.05,
    bleedStdDev: 0.32,
    bleedOpacity: 0.28,
    toothFreq: 0.42,
    toothStrength: 0.16,
    debossOffset: 0.9,
    misoX: 0,
    misoY: 0,
  },
  "ink-bleed": {
    id: "ink-bleed",
    label: "Capillary Ink Bleed",
    description: "Heavy oil/carbon press ink wicking organically along cotton rag fibers with subtle feathery edge bloom and pooled ink perimeter.",
    edgeFreq: 0.072,
    edgeScale: 1.65,
    bleedStdDev: 0.65,
    bleedOpacity: 0.44,
    toothFreq: 0.36,
    toothStrength: 0.20,
    debossOffset: 0.65,
    misoX: 0,
    misoY: 0,
  },
  lithograph: {
    id: "lithograph",
    label: "Bavarian Lithograph",
    description: "Hand-pulled stone lithography with microscopic grained paper-tooth show-through inside ink strokes and organic limestone edge bite.",
    edgeFreq: 0.12,
    edgeScale: 0.85,
    bleedStdDev: 0.2,
    bleedOpacity: 0.16,
    toothFreq: 0.58,
    toothStrength: 0.34,
    debossOffset: 0,
    misoX: 0,
    misoY: 0,
  },
  woodblock: {
    id: "woodblock",
    label: "Constructivist Woodblock",
    description: "Carved relief woodcut print with directional horizontal woodgrain micro-voids and bold hand-inked edges.",
    edgeFreq: 0.055,
    edgeScale: 1.45,
    bleedStdDev: 0.22,
    bleedOpacity: 0.22,
    toothFreq: 0.24,
    toothStrength: 0.38,
    debossOffset: 0.5,
    misoX: 0,
    misoY: 0,
  },
  "rubber-stamp": {
    id: "rubber-stamp",
    label: "Pressroom Stamp",
    description: "Archival folio rubber/metal press stamp with porous ink voids, subtle perimeter ink compression, and organic wobble.",
    edgeFreq: 0.105,
    edgeScale: 1.35,
    bleedStdDev: 0.28,
    bleedOpacity: 0.30,
    toothFreq: 0.48,
    toothStrength: 0.42,
    debossOffset: 0.25,
    misoX: 0,
    misoY: 0,
  },
  risograph: {
    id: "risograph",
    label: "Risograph Overprint",
    description: "Dual-drum soy-ink risograph registration offset with fine halftone tooth and slight chromatic ghosting.",
    edgeFreq: 0.14,
    edgeScale: 0.75,
    bleedStdDev: 0.25,
    bleedOpacity: 0.22,
    toothFreq: 0.65,
    toothStrength: 0.26,
    debossOffset: 0,
    misoX: 1.25,
    misoY: 0.85,
    overprintColor: "#B82924",
  },
  "folio-etch": {
    id: "folio-etch",
    label: "Copperplate Etch",
    description: "Delicate drypoint / copperplate engraving micro-wobble for hairline rules, borders, and fine technical plots.",
    edgeFreq: 0.16,
    edgeScale: 0.55,
    bleedStdDev: 0,
    bleedOpacity: 0,
    toothFreq: 0.72,
    toothStrength: 0.12,
    debossOffset: 0.35,
    misoX: 0,
    misoY: 0,
  },
};

/** Parse `#RGB` or `#RRGGBB` into `[r, g, b]` (0..255). Returns `null` if invalid. */
export function parseHexRgb(hex?: string): readonly [number, number, number] | null {
  if (!hex) return null;
  const clean = hex.trim().replace(/^#/, "");
  if (clean.length === 3 && /^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length === 6 && /^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}
