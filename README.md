# `@theesfeld/presswork`

> **Photorealistic non-repeating procedural archival paper substrates & viscosity-aware mechanical printmaking shaders for the web.**
> Zero runtime dependencies. Reused WebGL2 GLSL 300 es + Canvas2D fallback + 8 physically calibrated SVG printmaking filter shaders. Works anywhere: vanilla HTML/CSS/JS, React 18/19, Next.js App Router, Vue, Svelte.

---

## Live Specimens (100% Procedural HTML/CSS/SVG/WebGL2 — Zero Stock Photos)

### 300gsm Uncoated Cotton Rag — Full Broadsheet Proof
*Aperiodic 3-layer non-repeating cotton substrate + Capillary Ink Bleed, Heidelberg Letterpress Platen, Bavarian Stone Lithograph, Mineral Colored Ink, Constructivist Woodblock, Subtractive Risograph, Pressroom Stamp, and Scanned-Document Overprint Veil:*

![300gsm Uncoated Cotton Rag Specimen](assets/specimen-cotton-rag.png)

### Macro Close-Up — Capillary Ink Bleed, Platen Bite & Cotton Cellulose Fibers
![Macro Close-Up of Capillary Ink Bleed and Letterpress](assets/macro-ink-bleed.png)

### Archival Paper Stocks & Polarity Gallery

| Mould-Made European Laid Archival (`laid-archival`) | 1923 Weimar Exhibition Newsprint (`newsprint-1923`) |
| :---: | :---: |
| ![Laid Archival Paper Specimen](assets/specimen-laid-archival.png) | ![1923 Weimar Newsprint Specimen](assets/specimen-newsprint-1923.png) |

### Darkroom Bavarian Lithograph Stone (`darkroom-litho`, Dark Polarity)
![Darkroom Litho Stone Specimen](assets/specimen-darkroom-litho.png)

---

## Why It Doesn't Look Digital

Digital interfaces look flat because infinite-precision vectors sit on uniform hex fills or obvious repeating noise tiles. **`@theesfeld/presswork` v0.2.0** models physical pressroom optics at 60fps with **zero external image files**:

### 1. Aperiodic Zero-Repetition 3-Layer Paper Engine (LCM > 170,000px)
Every substrate composites three distinct procedural layers synthesized once (~4–12ms) and cached as compact Blob URLs:
1. **Single-Sheet Non-Repeating Macro Scan (`--pw-paper-sheet-macro`, `100% 100% no-repeat`)**: Archival deckle margin aging, gentle flatbed-scanner edge falloff, organic cellulose density clouds, and subtle broadsheet handling/roller bands — **no two spots on screen ever repeat**.
2. **Co-Prime Secondary Fiber & Tooth Overlay (`523px`)**: Transparent-alpha curved cotton/hemp fibers, raw seed-coat flecks, and fine paper tooth layered at a mutually prime pitch against Layer 3 (`349px`, least common multiple **182,527px**).
3. **WebGL2 GLSL 300 es Heightfield + Normal-Mapped Raking Light (`349px`)**: 32-bit `uint` PCG hashing (zero `sin()` banding), anisotropic strictly periodic 2D gradient (Perlin) noise, finite-difference surface normals illuminated by northwest gallery studio light, smooth woven bookcloth linen cylinders, and 3×3 toroidally-wrapped curved fibers with micro-shadows.
4. **Paper-Over-Ink Optical Integration Veil (`.pw-scan-overprint`)**: Subtle full-viewport `mix-blend-mode: multiply` (`soft-light` in dark mode) paper-tooth veil so solid rules, borders, charts, and type physically absorb the cotton grain underneath.

| Stock ID | Physical Material |
| --- | --- |
| `cotton-rag` | 300gsm uncoated 100% cotton rag broadsheet (Arches / Hahnemühle feel) |
| `laid-archival` | Mould-made European laid paper with organic brass-wire & vertical chain lines |
| `cold-press` | Deep-tooth 400gsm cold-press intaglio & letterpress stock with heavy nap |
| `newsprint-1923` | Aged Weimar 1923 wood-pulp broadsheet with warm mottling, foxing halos & lignin shives |
| `darkroom-litho` | Warm obsidian charcoal cotton & Bavarian limestone grain for dark-mode letterpress |
| `linen-binding` | Tightly woven archival bookbinder's linen spine with warp/weft thread relief & sizing sheen |

### 2. Viscosity-Aware Mechanical Printmaking Shaders (8 SVG Filter Graphs)
| Class / Effect | Printmaking Physics |
| --- | --- |
| `.pw-ink-letterpress` | Heavy linseed carbon ink: clipped top-left inner platen cavity shadow + pressurized perimeter ink-squeeze bead + uneven brayer roller density + sunlit lower-right cotton rim |
| `.pw-ink-bleed` | Low-viscosity wet ink: continuous sub-pixel capillary fiber feathering + uneven roller pressure + crisp pressed core |
| `.pw-ink-colored` | Medium-viscosity mineral pigment (`#B82924` vermilion, `#0B5D5B` Prussian teal, `#8C5E1A` ochre): translucent paper-grain show-through + multiplicative blend + oily edge bead (zero black fringe) |
| `.pw-ink-lithograph` | Planographic Bavarian stone lithography: flat stone (zero deboss) with steep-tail micro limestone pits |
| `.pw-ink-woodblock` | Carved Constructivist woodblock / linocut with anisotropic horizontal woodgrain striations |
| `.pw-ink-stamp` | Porous archival pressroom rubber/metal stamp with dry interior pores & protected compressed perimeter bead |
| `.pw-ink-risograph` | Dual-drum soy-ink misregistration offset with independent drum grains & subtractive `multiply` overprint |
| `.pw-ink-etch` | Drypoint / copperplate engraving burr & subtle hairline micro-wobble for rules & plots |

---

## Quick Start

### Install
```bash
# Clone & pack, or install directly from GitHub:
npm install --allow-git=all github:theesfeld/presswork#v0.2.0
```

### Vanilla TypeScript / JavaScript / Vue / Svelte / Plain HTML
```ts
import "@theesfeld/presswork/styles.css";
import { mountPresswork } from "@theesfeld/presswork";

const press = mountPresswork({
  stock: "cotton-rag",
  polarity: "light",
  paperIntensity: 1.15,
  inkIntensity: 1.05,
  bgColor: "#EDE7D9",
  surfaceColor: "#F5F1E6",
});

// Live-switch stocks or polarity anytime:
press.update({ stock: "newsprint-1923" });
press.update({ polarity: "dark", stock: "darkroom-litho", bgColor: "#141311" });
```

```html
<body class="pw-paper-canvas">
  <div class="pw-scan-overprint" aria-hidden="true"></div>
  <article class="pw-paper-sheet">
    <h1 class="pw-ink-bleed">STAATLICHES BAUHAUS · 1923</h1>
    <h2 class="pw-ink-letterpress">Mechanical Typepress Headline</h2>
    <p class="pw-ink-colored" style="color: #B82924;">VERMILION MINERAL PIGMENT</p>
    <span class="pw-ink-stamp">VERIFIED PRESS PROOF</span>
  </article>
</body>
```

### React 18 / React 19 / Next.js App Router (`"use client"`)
```tsx
import "@theesfeld/presswork/styles.css";
import {
  PressworkProvider,
  PressSurface,
  PressText,
  PressStamp,
  PressScanOverprint,
} from "@theesfeld/presswork/react";

export function App() {
  return (
    <PressworkProvider stock="cotton-rag" polarity="light" paperIntensity={1.15} inkIntensity={1.05}>
      <PressScanOverprint />
      <PressSurface as="main" layer="canvas">
        <PressText as="h1" effect="ink-bleed">Executive Broadsheet</PressText>
        <PressText as="div" effect="lithograph">$5.14M</PressText>
        <PressText as="span" effect="colored-ink" style={{ color: "#B82924" }}>VERMILION</PressText>
        <PressStamp>PLATE 01 · ARCHIVAL</PressStamp>
      </PressSurface>
    </PressworkProvider>
  );
}
```

### Interactive Playground
Open [`demo/index.html`](demo/index.html) over any local static server (`npx serve .`) to test all 6 paper stocks, light/dark polarity, relief & ink-bite sliders, and all 8 printmaking ink shaders live.

---

## Performance, Accessibility & Safety
- **Zero-seam toroidal math** (`u=0 === u=1`, `v=0 === v=1` verified for both isotropic and anisotropic periods in automated unit tests).
- **Zero WebGL context leaks**: Reuses a single lazily-initialized offscreen WebGL2 pipeline with automatic Canvas2D fallback and 50-byte Blob URL CSS variables.
- **Zero per-frame animation cost**: Paper substrates synthesize once (~4–12ms) and stay cached in memory; scrolling stays locked at 60fps.
- **High-Contrast, Forced-Colors & Print Safe**: Automatically strips textures, overprint veils, shadows, and SVG ink filters under `[data-presswork="off"]`, `@media (forced-colors: active)`, and `@media print`.
- **Zero runtime dependencies & SSR-safe**.

## License
MIT © 2026 TJ Theesfeld
