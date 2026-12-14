/**
 * @theesfeld/presswork
 * Physically-based procedural paper substrates & mechanical printmaking shaders
 * (letterpress, capillary ink bleed, stone lithography, woodblock, rubber stamp, risograph)
 * for any web stack — zero runtime dependencies.
 */

export type {
  InkEffect,
  InkShaderRecipe,
  PaperStock,
  PaperStockRecipe,
  PaperTileResult,
  PressPolarity,
  PressworkConfig,
  PressworkHandle,
  SynthesizePaperOptions,
} from "./types.js";

export { INK_SHADERS, PAPER_STOCKS, parseHexRgb } from "./presets.js";
export {
  mulberry32,
  periodicFbm2D,
  periodicGradientNoise2D,
  periodicHash2,
  periodicTooth2D,
  periodicValueNoise2D,
} from "./noise.js";
export { FULLSCREEN_VERTEX_SHADER_GLSL300, PAPER_FRAGMENT_SHADER_GLSL300 } from "./glsl.js";
export {
  clearPaperTileCache,
  getPaperStockRecipe,
  synthesizeOverprintGrainTile,
  synthesizePaperTile,
  synthesizeSheetMacroOverlay,
} from "./paperEngine.js";
export {
  buildInkShaderDefsMarkup,
  getInkFilterUrl,
  sanitizeFilterPrefix,
  upsertInkShaderSvgPlate,
} from "./inkShaders.js";
export type { InkShaderPlateOptions } from "./inkShaders.js";
export { mountPresswork } from "./dom.js";
