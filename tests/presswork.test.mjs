import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  PAPER_STOCKS,
  INK_SHADERS,
  INK_TYPES,
  parseHexRgb,
  periodicGradientNoise2D,
  periodicValueNoise2D,
  periodicFbm2D,
  buildInkShaderDefsMarkup,
  resolveCustomInkParams,
  getInkFilterUrl,
  sanitizeFilterPrefix,
  synthesizeFullSheetPaper,
  synthesizePaperTile,
  clearPaperTileCache,
  mountPresswork,
  PAPER_FRAGMENT_SHADER_GLSL300,
  FULLSCREEN_VERTEX_SHADER_GLSL300,
} from "../dist/index.js";
import * as ReactAdapter from "../dist/react/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("1. Toroidal periodic gradient noise wraps seamlessly for legacy tile mode", () => {
  for (const [px, py] of [
    [4, 4],
    [16, 16],
    [64, 64],
    [32, 4],
    [4, 32],
  ]) {
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const left = periodicGradientNoise2D(0, t, px, 1450, py);
      const right = periodicGradientNoise2D(1, t, px, 1450, py);
      const top = periodicGradientNoise2D(t, 0, px, 1450, py);
      const bottom = periodicGradientNoise2D(t, 1, px, 1450, py);
      assert.ok(Math.abs(left - right) < 1e-12);
      assert.ok(Math.abs(top - bottom) < 1e-12);
    }
  }
  assert.equal(periodicValueNoise2D(0.25, 0.75, 16, 1450), periodicGradientNoise2D(0.25, 0.75, 16, 1450));
  assert.ok(Math.abs(periodicFbm2D(0, 0.37, 4, 4, 1450) - periodicFbm2D(1, 0.37, 4, 4, 1450)) < 1e-12);
});

test("2. All 6 paper stocks, 8 ink chemistries, and 9 sub-Nyquist analog ink shaders are calibrated", () => {
  assert.deepEqual(Object.keys(PAPER_STOCKS).sort(), [
    "aged-newsprint",
    "cold-press",
    "cotton-rag",
    "darkroom-litho",
    "laid-archival",
    "linen-binding",
  ]);
  assert.deepEqual(Object.keys(INK_TYPES).sort(), [
    "carbon",
    "chalk",
    "custom",
    "ochre",
    "prussian",
    "sepia",
    "verdigris",
    "vermilion",
  ]);
  assert.deepEqual(Object.keys(INK_SHADERS).sort(), [
    "body-press",
    "colored-ink",
    "copperplate",
    "ink-bleed",
    "letterpress",
    "lithograph",
    "risograph",
    "rubber-stamp",
    "woodblock",
  ]);
  // Every shader must be strictly sub-Nyquist (<= 0.24) to guarantee ZERO bitmap pixelation
  for (const r of Object.values(INK_SHADERS)) {
    assert.ok(r.edgeFreq <= 0.14, `${r.id} edgeFreq ${r.edgeFreq} exceeds smooth analog limit`);
    assert.ok(r.toothFreq <= 0.24, `${r.id} toothFreq ${r.toothFreq} exceeds sub-Nyquist limit`);
  }
  assert.equal(INK_SHADERS.lithograph.debossOffset, 0);
});

test("3. SVG filter shader plate emits all 9 smooth analog filters with ZERO feMorphology & ZERO feDisplacementMap pixel-shifting", () => {
  assert.equal(sanitizeFilterPrefix("!!!"), "pw");
  const lightSvg = buildInkShaderDefsMarkup({ prefix: "demo", intensity: 1.0, polarity: "light" });
  const darkSvg = buildInkShaderDefsMarkup({ prefix: "demo", intensity: 1.0, polarity: "dark" });

  assert.ok(!lightSvg.includes("<feMorphology"), "Zero <feMorphology> tags allowed (prevents blocky 1px pixel stairs)");
  assert.ok(!darkSvg.includes("<feMorphology"), "Zero <feMorphology> tags allowed in dark mode");
  assert.ok(!lightSvg.includes("<feDisplacementMap"), "Zero <feDisplacementMap> tags allowed (prevents Skia pixel-shifting & wavy cartoon edges)");
  assert.ok(!darkSvg.includes("<feDisplacementMap"), "Zero <feDisplacementMap> tags allowed in dark mode");

  for (const id of [
    "demo-body-press",
    "demo-letterpress",
    "demo-ink-bleed",
    "demo-colored-ink",
    "demo-lithograph",
    "demo-woodblock",
    "demo-rubber-stamp",
    "demo-risograph",
    "demo-copperplate",
  ]) {
    assert.ok(lightSvg.includes(`id="${id}"`), `Missing ${id} in light SVG`);
    assert.ok(darkSvg.includes(`id="${id}"`), `Missing ${id} in dark SVG`);
  }
  assert.equal(getInkFilterUrl("body-press", "demo"), "url(#demo-body-press)");
});

test("4. Per-element viscosity / bleed / pressure / inkType compiler resolves distinct physical filters", () => {
  const wetCarmine = resolveCustomInkParams(
    { effect: "ink-bleed", inkType: "vermilion", viscosity: 0.2, bleed: 0.9, pressure: 0.85, tooth: 0.4 },
    { polarity: "light", intensity: 1.0, seed: 1450 },
  );
  const dryCarbon = resolveCustomInkParams(
    { effect: "letterpress", inkType: "carbon", viscosity: 0.9, bleed: 0.15, pressure: 0.95, tooth: 0.2 },
    { polarity: "light", intensity: 1.0, seed: 1450 },
  );
  assert.notEqual(wetCarmine.key, dryCarbon.key);
  assert.equal(wetCarmine.inkColor, "#A02C2D");
  assert.equal(dryCarbon.inkColor, "#18191B");
  assert.ok(wetCarmine.markupParams.bleedStdDev > dryCarbon.markupParams.bleedStdDev);
  assert.ok(dryCarbon.markupParams.debossOffset > wetCarmine.markupParams.debossOffset);
});

test("5. GLSL 300 es shader supports true aperiodic full-sheet synthesis & aligned northwest studio light", () => {
  assert.ok(FULLSCREEN_VERTEX_SHADER_GLSL300.startsWith("#version 300 es"));
  assert.ok(PAPER_FRAGMENT_SHADER_GLSL300.startsWith("#version 300 es"));
  assert.ok(PAPER_FRAGMENT_SHADER_GLSL300.includes("uniform float uAperiodic;"));
  assert.ok(PAPER_FRAGMENT_SHADER_GLSL300.includes("normalize(vec3(-0.62, 0.56, 0.55))"));
  assert.deepEqual(parseHexRgb("#F4F0E7"), [244, 240, 231]);
});

test("6. SSR safety, React adapter exports, zero-repetition CSS & compileInk() mock-DOM lifecycle", () => {
  const sheet = synthesizeFullSheetPaper({ stock: "cotton-rag" });
  assert.equal(sheet.url, "");
  assert.equal(synthesizePaperTile({ stock: "cotton-rag" }).url, "");
  clearPaperTileCache();

  assert.equal(typeof ReactAdapter.PressworkProvider, "function");
  assert.ok(ReactAdapter.PressText);
  assert.ok(ReactAdapter.PressBlock);
  assert.ok(ReactAdapter.PressScanOverprint);

  const distReact = fs.readFileSync(path.resolve(__dirname, "../dist/react/index.js"), "utf8");
  assert.ok(distReact.startsWith('"use client"'));

  const distCss = fs.readFileSync(path.resolve(__dirname, "../dist/styles.css"), "utf8");
  assert.ok(distCss.includes("background-repeat: no-repeat;"));
  assert.ok(distCss.includes(".pw-ink-body"));
  assert.ok(distCss.includes(".pw-line"));
  assert.ok(distCss.includes("@media (forced-colors: active)"));
  assert.ok(distCss.includes("@media print"));

  const handle = mountPresswork({ stock: "cotton-rag", polarity: "light" });
  const custom = handle.compileInk({ inkType: "prussian", viscosity: 0.35, bleed: 0.7, pressure: 0.6 });
  assert.ok(custom.filterUrl.startsWith("url(#pw-dyn-"));
  assert.equal(custom.inkColor, "#1C3F6E");
  handle.unmount();
});
