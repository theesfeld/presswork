# `@theesfeld/presswork`

> **True zero-repetition photorealistic scanned-paper substrates & per-element viscosity / bleed / pressure mechanical printmaking shaders for the web.**
> Zero runtime dependencies. Reused WebGL2 GLSL 300 es + bicubic Canvas2D fallback + strictly sub-Nyquist zero-pixelation SVG analog printmaking shaders (headlines, body paragraphs, mineral pigments, letterpress, stone lithography, woodblock, risograph). Works anywhere: vanilla HTML/CSS/JS, React 18/19, Next.js App Router, Vue, Svelte.

---

## Live Specimens (100% Procedural HTML/CSS/SVG/WebGL2 — Zero Stock Photos, Zero Tiling)

### 300gsm Uncoated Cotton Rag — Full Broadsheet Proof (Headlines + Hot-Metal Body Type)
*Single continuous non-repeating 1600×1050 cotton rag sheet + per-element `viscosity` / `bleed` / `pressure` / `inkType` shaders + `.pw-ink-body` Linotype body text + full-sheet scan overprint veil:*

![300gsm Uncoated Cotton Rag Specimen](assets/specimen-cotton-rag.png)

### Macro Close-Up — Zero-Pixelation Capillary Bleed, Platen Bite & Hot-Metal Body Copy
![Macro Close-Up of Capillary Ink Bleed and Hot-Metal Body Text](assets/macro-ink-bleed.png)

### Archival Paper Stocks & Polarity Gallery

| Mould-Made European Laid Archival (`laid-archival`) | 1923 Weimar Exhibition Newsprint (`newsprint-1923`) |
| :---: | :---: |
| ![Laid Archival Paper Specimen](assets/specimen-laid-archival.png) | ![1923 Weimar Newsprint Specimen](assets/specimen-newsprint-1923.png) |

### Darkroom Bavarian Lithograph Stone (`darkroom-litho`, Dark Polarity)
![Darkroom Litho Stone Specimen](assets/specimen-darkroom-litho.png)

---

## Why It Looks Physically Printed (Not Digital)

1. **True Zero-Repetition Full-Sheet Paper (`background-repeat: no-repeat; background-size: cover`)**:
   - Synthesizes **one continuous, non-periodic full-viewport archival sheet** via domain-warped pixel-space GLSL 300 es fBm (`uAperiodic = 1.0`) — **NO tile grid, NO modulo wrap, NO repeating fibers or flecks anywhere on screen**.
   - Composites smooth sub-Nyquist Arches felt dimples, flatbed-scanner margin aging, faint press-bed handling impressions, and thousands of **100% unique curved anti-aliased cellulose fibers** with northwest-lit micro-shadows.
2. **Zero-Pixel-Shift Reaction-Diffusion Capillary Ink Shaders (ZERO `<feDisplacementMap>`, ZERO `<feMorphology>`)**:
   - Cast metal movable type is rigid solid lead — straight stems never warp or pixel-shift like a cartoon displacement filter! Instead, `@theesfeld/presswork` models true **Reaction-Diffusion Capillary Level-Set optics** (`blur(SourceAlpha) * (base + wick * cottonFiber) -> smooth floating-point ramp`) so edges carry microscopic optical ink-gain, natural rounded ink-traps, and cotton-fiber absorption with **zero Skia pixel shifting and zero 1px bitmap stairs**.
   - Adds Heidelberg **ink-squeeze perimeter beads** (continuous Difference-of-Gaussians squash ring), velvety sub-Nyquist paper tooth inside strokes, uneven brayer roller density, and photographic platen relief.
   - Includes **`body-press` (`.pw-ink-body`)** so even 12–17px body paragraphs, captions, and content copy look set in hot-metal Linotype movable type pressed into cotton rag rather than sterile digital LCD fonts.
3. **Per-Element Physical Ink Variables (`inkType`, `viscosity`, `bleed`, `pressure`, `tooth`, `rollerVariation`, `roughness`)**:
   - Control exact ink physics on ANY individual heading, paragraph, numeral, or graphic! Every unique parameter combination compiles & deduplicates cleanly into the global SVG shader plate.

| Variable | Range / Values | Physical Pressroom Effect |
| --- | --- | --- |
| `inkType` | `"carbon"` · `"vermilion"` · `"prussian"` · `"ochre"` · `"verdigris"` · `"sepia"` · `"chalk"` · `"custom"` | Pigment hue, warmth, bleed affinity & multiplicative paper absorption |
| `viscosity` | `0.0` (watery) .. `1.0` (stiff linseed) | Low = wide fluid capillary spread; High = crisp edge + dense perimeter ink-squeeze bead |
| `bleed` | `0.0` (dry proof) .. `1.0` (heavy wet) | Organic capillary wicking into cotton rag fibers |
| `pressure` | `0.0` (flat litho) .. `1.0` (40-ton platen) | Mechanical indentation: clipped inner cavity shadow + sunlit lower-right cotton rim |
| `tooth` | `0.0` (hot-press) .. `1.0` (heavy stone) | Velvety paper-valley show-through inside ink strokes |
| `rollerVariation` | `0.0` .. `1.0` | Authentic low-frequency uneven brayer / cylinder inking across lines of type |
| `roughness` | `0.0` .. `1.0` | Capillary wicking micro-character along cotton fibers |

---

## Quick Start

### Install
```bash
npm install --allow-git=all github:theesfeld/presswork#v0.4.0
```

### React 18 / React 19 / Next.js App Router (`"use client"`)
```tsx
import "@theesfeld/presswork/styles.css";
import {
  PressworkProvider,
  PressSurface,
  PressText,
  PressBlock,
  PressStamp,
  PressScanOverprint,
} from "@theesfeld/presswork/react";

export function Broadsheet() {
  return (
    <PressworkProvider stock="cotton-rag" polarity="light" paperIntensity={1.15} inkIntensity={1.05}>
      <PressScanOverprint />
      <PressSurface as="main" layer="canvas">
        {/* Per-element physical ink controls on any headline, numeral, or body paragraph */}
        <PressText as="h1" effect="ink-bleed" inkType="carbon" viscosity={0.28} bleed={0.78} pressure={0.9}>
          Weimar PRESSWORK
        </PressText>

        <PressBlock as="p" effect="body-press" inkType="carbon" viscosity={0.68} bleed={0.32} pressure={0.45}>
          Hot-metal body copy pressed gently into uncoated 300gsm cotton rag.
        </PressBlock>

        <PressText as="span" effect="colored-ink" inkType="vermilion" viscosity={0.45} bleed={0.55} pressure={0.7}>
          VERMILION PIGMENT
        </PressText>

        <PressText as="div" effect="lithograph" pressure={0} tooth={0.55}>
          $5.14M
        </PressText>

        <PressStamp>PLATE 01 · ARCHIVAL</PressStamp>
      </PressSurface>
    </PressworkProvider>
  );
}
```

### Vanilla HTML / CSS / JS / Vue / Svelte (Declarative Attributes OR Programmatic API)
```ts
import "@theesfeld/presswork/styles.css";
import { mountPresswork } from "@theesfeld/presswork";

const press = mountPresswork({
  stock: "cotton-rag",
  polarity: "light",
  paperIntensity: 1.15,
  inkIntensity: 1.05,
});

// Programmatic per-element shader compilation:
const wetSepia = press.compileInk({
  effect: "ink-bleed",
  inkType: "sepia",
  viscosity: 0.2,
  bleed: 0.85,
  pressure: 0.72,
});
```

```html
<body class="pw-paper-canvas">
  <div class="pw-scan-overprint" aria-hidden="true"></div>
  <article class="pw-paper-sheet">
    <h1 data-pw-ink="ink-bleed" data-pw-ink-type="carbon" data-pw-viscosity="0.25" data-pw-bleed="0.82" data-pw-pressure="0.9">
      STAATLICHES BAUHAUS · 1923
    </h1>
    <p class="pw-ink-body">Set in hot-metal movable type on a single continuous non-repeating cotton rag sheet.</p>
    <span data-pw-ink="colored-ink" data-pw-ink-type="vermilion" data-pw-viscosity="0.45" data-pw-bleed="0.55">
      VERMILION MINERAL INK
    </span>
  </article>
</body>
```

### Paper Stocks Included
| Stock ID | Material |
| --- | --- |
| `cotton-rag` | 300gsm uncoated 100% cotton rag broadsheet (Arches / Hahnemühle feel) |
| `laid-archival` | Mould-made European laid paper with organic brass-wire & vertical chain lines |
| `cold-press` | Deep-tooth 400gsm cold-press intaglio & letterpress stock |
| `newsprint-1923` | Aged Weimar 1923 wood-pulp broadsheet with warm mottling, foxing blooms & lignin shives |
| `darkroom-litho` | Warm obsidian charcoal cotton & Bavarian limestone grain for dark-mode letterpress |
| `linen-binding` | Tightly woven archival bookbinder's linen spine with smooth warp/weft cylinders & sheen |

---

## Performance, Accessibility & Safety
- **Zero repetition**: Full-sheet WebGL2 synthesis (`background-repeat: no-repeat; background-size: cover`) with reused offscreen WebGL2 pipeline and fast bicubic Canvas2D fallback.
- **Zero per-frame animation cost**: Synthesizes once on boot/stock change into compact Blob URLs; 60fps scrolling.
- **High-Contrast, Forced-Colors & Print Safe**: Automatically strips textures, overprint veils, shadows, and SVG ink filters under `[data-presswork="off"]`, `@media (forced-colors: active)`, and `@media print`.
- **Zero runtime dependencies & SSR-safe**.

## License
MIT © 2026 TJ Theesfeld
