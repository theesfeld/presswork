/**
 * @theesfeld/presswork v0.3.0
 * True non-repeating photorealistic scanned-paper substrates & per-element
 * viscosity / bleed / pressure / ink-type mechanical printmaking shaders
 * for any web stack — zero runtime dependencies.
 */

export type {
  CompiledInkBinding,
  CustomInkParams,
  InkEffect,
  InkShaderRecipe,
  InkType,
  InkTypeProfile,
  PaperStock,
  PaperStockRecipe,
  PaperTileResult,
  PressPolarity,
  PressworkConfig,
  PressworkHandle,
  SynthesizePaperOptions,
} from "./types.js";

export { INK_SHADERS, INK_TYPES, PAPER_STOCKS, parseHexRgb } from "./presets.js";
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
  synthesizeFullSheetPaper,
  synthesizeFullSheetScanOverprint,
  synthesizeOverprintGrainTile,
  synthesizePaperInkMap,
  synthesizePaperTile,
  synthesizeSheetMacroOverlay,
} from "./paperEngine.js";
export {
  buildAnalogInkFilterMarkup,
  buildInkShaderDefsMarkup,
  getInkFilterUrl,
  resolveCustomInkParams,
  sanitizeFilterPrefix,
  upsertCustomInkFilter,
  upsertInkShaderSvgPlate,
} from "./inkShaders.js";
export type { InkShaderPlateOptions } from "./inkShaders.js";
export { applyMovableType, applyParagraphPress, mountPresswork } from "./dom.js";
