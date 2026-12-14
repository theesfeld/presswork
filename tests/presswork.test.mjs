import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  PAPER_STOCKS,
  INK_SHADERS,
  parseHexRgb,
  periodicGradientNoise2D,
  periodicValueNoise2D,
  periodicFbm2D,
  buildInkShaderDefsMarkup,
  getInkFilterUrl,
  sanitizeFilterPrefix,
  synthesizePaperTile,
  clearPaperTileCache,
  mountPresswork,
  PAPER_FRAGMENT_SHADER_GLSL300,
  FULLSCREEN_VERTEX_SHADER_GLSL300,
} from "../dist/index.js";
import * as ReactAdapter from "../dist/react/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("1. Toroidal periodic gradient noise wraps with mathematical zero-seam precision (isotropic & anisotropic)", () => {
  for (const [px, py] of [
    [4, 4],
    [16, 16],
    [64, 64],
    [32, 4],
    [4, 32],
  ]) {
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const left = periodicGradientNoise2D(0, t, px, 1923, py);
      const right = periodicGradientNoise2D(1, t, px, 1923, py);
      const top = periodicGradientNoise2D(t, 0, px, 1923, py);
      const bottom = periodicGradientNoise2D(t, 1, px, 1923, py);
      assert.ok(Math.abs(left - right) < 1e-12, `Horizontal seam mismatch at (${px},${py}), t=${t}`);
      assert.ok(Math.abs(top - bottom) < 1e-12, `Vertical seam mismatch at (${px},${py}), t=${t}`);
    }
  }

  assert.equal(periodicValueNoise2D(0.25, 0.75, 16, 1923), periodicGradientNoise2D(0.25, 0.75, 16, 1923));
  const fbmLeft = periodicFbm2D(0, 0.37, 4, 4, 1923);
  const fbmRight = periodicFbm2D(1, 0.37, 4, 4, 1923);
  assert.ok(Math.abs(fbmLeft - fbmRight) < 1e-12, "fBm must wrap seamlessly at u=0 and u=1");
});

test("2. All 6 archival paper stocks and 7 ink shaders are defined with valid physical ranges", () => {
  assert.deepEqual(Object.keys(PAPER_STOCKS).sort(), [
    "cold-press",
    "cotton-rag",
    "darkroom-litho",
    "laid-archival",
    "linen-binding",
    "newsprint-1923",
  ]);
  for (const stock of Object.values(PAPER_STOCKS)) {
    assert.equal(stock.baseRgb.length, 3);
    assert.ok(stock.tileCssSize >= 180 && stock.tileCssSize <= 512);
    assert.ok(stock.fiberCount >= 100);
  }

  assert.deepEqual(Object.keys(INK_SHADERS).sort(), [
    "colored-ink",
    "folio-etch",
    "ink-bleed",
    "letterpress",
    "lithograph",
    "risograph",
    "rubber-stamp",
    "woodblock",
  ]);
  // Bavarian stone lithography is planographic (zero mechanical platen deboss)
  assert.equal(INK_SHADERS.lithograph.debossOffset, 0);
});

test("3. SVG filter shader plate emits all 8 physical ink filters with safe regions and prefix fallback", () => {
  assert.equal(sanitizeFilterPrefix("!!!"), "pw");
  assert.equal(sanitizeFilterPrefix(""), "pw");

  const lightSvg = buildInkShaderDefsMarkup({ prefix: "cw", intensity: 1.0, polarity: "light" });
  const darkSvg = buildInkShaderDefsMarkup({ prefix: "cw", intensity: 1.0, polarity: "dark" });

  for (const id of [
    "cw-letterpress",
    "cw-ink-bleed",
    "cw-colored-ink",
    "cw-lithograph",
    "cw-woodblock",
    "cw-rubber-stamp",
    "cw-risograph",
    "cw-folio-etch",
  ]) {
    assert.ok(lightSvg.includes(`id="${id}"`), `Missing ${id} in light SVG`);
    assert.ok(darkSvg.includes(`id="${id}"`), `Missing ${id} in dark SVG`);
  }

  assert.ok(lightSvg.includes('flood-color="#FFFDF7"'));
  assert.ok(lightSvg.includes('mode="multiply"'), "Light risograph should use subtractive multiply overprint");
  assert.ok(lightSvg.includes('height="400%"'), "Folio etch must have generous vertical bounds for 1px rules");
  assert.ok(darkSvg.includes('flood-color="#3C3730"'));
  assert.equal(getInkFilterUrl("letterpress", "cw"), "url(#cw-letterpress)");
});

test("4. GLSL 300 es shader uses uint PCG hash, vec2 periodic noise, and aligned northwest light", () => {
  assert.ok(FULLSCREEN_VERTEX_SHADER_GLSL300.startsWith("#version 300 es"));
  assert.ok(PAPER_FRAGMENT_SHADER_GLSL300.startsWith("#version 300 es"));
  assert.ok(PAPER_FRAGMENT_SHADER_GLSL300.includes("uint(ip.x)"));
  assert.ok(PAPER_FRAGMENT_SHADER_GLSL300.includes("vec2(32.0, 4.0)"));
  assert.ok(PAPER_FRAGMENT_SHADER_GLSL300.includes("normalize(vec3(-0.62, 0.56, 0.55))"));
  assert.ok(!PAPER_FRAGMENT_SHADER_GLSL300.includes("step(0.0, wx * wy)"));

  assert.deepEqual(parseHexRgb("#EDE7D9"), [237, 231, 217]);
  assert.deepEqual(parseHexRgb("#fff"), [255, 255, 255]);
  assert.equal(parseHexRgb("not-a-color"), null);
});

test("5. SSR safety, React adapter exports, and compiled CSS accessibility guards", () => {
  const tile = synthesizePaperTile({ stock: "cotton-rag" });
  assert.equal(tile.url, "");
  clearPaperTileCache();

  const handle = mountPresswork({ stock: "laid-archival", polarity: "light" });
  assert.equal(handle.getConfig().stock, "laid-archival");
  assert.equal(handle.getFilterUrl("ink-bleed"), "url(#pw-ink-bleed)");
  handle.update({ enabled: false });
  assert.equal(handle.getFilterUrl("ink-bleed"), "none");
  handle.unmount();

  assert.equal(typeof ReactAdapter.PressworkProvider, "function");
  assert.equal(typeof ReactAdapter.usePresswork, "function");
  assert.ok(ReactAdapter.PressText);
  assert.ok(ReactAdapter.PressSurface);
  assert.ok(ReactAdapter.PressStamp);

  const distReact = fs.readFileSync(path.resolve(__dirname, "../dist/react/index.js"), "utf8");
  assert.ok(distReact.startsWith('"use client"'), "React entry must preserve 'use client' directive");

  const distCss = fs.readFileSync(path.resolve(__dirname, "../dist/styles.css"), "utf8");
  assert.ok(distCss.includes('[data-presswork="off"] .pw-paper-canvas'));
  assert.ok(distCss.includes("@media (forced-colors: active)"));
  assert.ok(distCss.includes("@media print"));
});

test("6. Mock DOM lifecycle: prefix swap, multi-instance ref-counting, off-state, and zero leaks", () => {
  const nodesById = new Map();
  const makeEl = (tag) => {
    const props = new Map();
    const attrs = new Map();
    const children = [];
    const el = {
      tagName: tag,
      dataset: {},
      style: {
        setProperty: (k, v) => props.set(k, v),
        removeProperty: (k) => props.delete(k),
        getPropertyValue: (k) => props.get(k) ?? "",
        _props: props,
      },
      setAttribute: (k, v) => {
        attrs.set(k, v);
        if (k === "id") nodesById.set(v, el);
      },
      getAttribute: (k) => attrs.get(k) ?? null,
      appendChild: (c) => {
        c.parentNode = el;
        children.push(c);
        return c;
      },
      removeChild: (c) => {
        const idx = children.indexOf(c);
        if (idx >= 0) children.splice(idx, 1);
        const id = c.getAttribute("id");
        if (id && nodesById.get(id) === c) nodesById.delete(id);
        c.parentNode = null;
        return c;
      },
      getContext: () => null,
      innerHTML: "",
      children,
      parentNode: null,
    };
    return el;
  };

  const docEl = makeEl("html");
  const body = makeEl("body");
  const prevDocument = globalThis.document;
  globalThis.document = {
    documentElement: docEl,
    body,
    getElementById: (id) => nodesById.get(id) ?? null,
    createElement: (tag) => makeEl(tag),
    createElementNS: (_ns, tag) => makeEl(tag),
  };

  try {
    const h1 = mountPresswork({ stock: "cotton-rag", filterPrefix: "p1", target: docEl });
    const h2 = mountPresswork({ stock: "cotton-rag", filterPrefix: "p1", target: makeEl("div") });
    assert.ok(nodesById.has("p1-shader-plate"));

    // Unmounting h2 keeps shared p1-shader-plate alive for h1
    h2.unmount();
    assert.ok(nodesById.has("p1-shader-plate"));

    // Changing prefix removes p1-shader-plate and mounts p2-shader-plate (zero orphan SVG!)
    h1.update({ filterPrefix: "p2" });
    assert.ok(!nodesById.has("p1-shader-plate"));
    assert.ok(nodesById.has("p2-shader-plate"));

    // Toggling polarity light -> dark -> light keeps stock valid
    h1.update({ polarity: "dark" });
    assert.equal(docEl.dataset.pressworkStock, "darkroom-litho");
    h1.update({ polarity: "light", stock: "darkroom-litho" });
    assert.equal(docEl.dataset.pressworkStock, "cotton-rag");

    // Unmounting h1 leaves zero SVG plates, zero CSS vars, zero dataset attributes
    h1.unmount();
    assert.equal(nodesById.size, 0);
    assert.equal(docEl.style._props.size, 0);
    assert.equal(Object.keys(docEl.dataset).length, 0);
  } finally {
    globalThis.document = prevDocument;
  }
});
