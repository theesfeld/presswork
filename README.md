# `@theesfeld/presswork`

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](https://github.com/the-shop/mitnc/blob/main/LICENSE)

> **True zero-repetition photorealistic scanned-paper substrates & zero-displacement capillary printmaking shaders for the web.**
> Zero runtime dependencies. Hardware WebGL2 GLSL 300 es + fast bicubic Canvas2D fallback + zero-pixel-shift Reaction-Diffusion Capillary Level-Set SVG shaders (headlines, body paragraphs, mineral pigments, letterpress, stone lithography, woodblock, risograph, copperplate). Works anywhere: vanilla HTML/CSS/JS, React 18/19, Next.js App Router, Vue, Svelte.

---

## Live Specimens (100% Procedural HTML/CSS/SVG/WebGL2 — Zero Stock Photos, Zero Tiling)

### 300gsm Uncoated Cotton Rag — Full Type Specimen (Headlines + Hot-Metal Body Copy)
*Single continuous non-repeating 1600×1050 cotton rag sheet + per-element `viscosity` / `bleed` / `pressure` / `inkType` shaders + `.pw-ink-body` Linotype body text + full-sheet scan overprint veil:*

![300gsm Uncoated Cotton Rag Specimen](assets/specimen-cotton-rag.png)

### Macro Close-Up — Zero-Displacement Capillary Ink-Gain, Platen Bite & Hot-Metal Body Copy
![Macro Close-Up of Capillary Ink Bleed and Hot-Metal Body Text](assets/macro-ink-bleed.png)

### Archival Paper Stocks & Polarity Gallery

| Mould-Made European Laid Archival (`laid-archival`) | Aged Wood-Pulp Newsprint (`aged-newsprint`) |
| :---: | :---: |
| ![Laid Archival Paper Specimen](assets/specimen-laid-archival.png) | ![Aged Wood-Pulp Newsprint Specimen](assets/specimen-aged-newsprint.png) |

### Darkroom Bavarian Lithograph Stone (`darkroom-litho`, Dark Polarity)
![Darkroom Litho Stone Specimen](assets/specimen-darkroom-litho.png)

---

## Why It Looks Physically Printed (Not Digital)

1. **True 1:1 Full-Resolution Photographic Archival Paper (ZERO Fake Crinkling, ZERO Drawn Strands, ZERO Tiling)**:
   - Synthesizes **one continuous, non-repeating full-viewport sheet** using fast 1:1 Kajanto cotton-flocculation micro-relief (`1–4px` dry velvety felt nap with northwest studio micro-shading, gentle single-sheet daylight falloff, crisp 1:1 brass-wire laid lines, and sparse microscopic cotton-hull pinpricks) — **NO puffy Perlin bumps, NO cartoon drawn hair strands, NO repeating tile grid**.
2. **Paper-Coupled `<feImage>` Ink Shaders (ZERO `<feDisplacementMap>`, ZERO `<feMorphology>`)**:
   - Feeds the active paper stock's **exact 1:1 heightfield & cotton capillary map directly into every SVG ink filter via `<feImage>`** so **every printed letter, numeral, stamp, and brass border rule physically carries the real paper texture inside its ink**!
   - Cast-metal stems stay architecturally straight (zero Skia pixel-shifting), framed by the unmistakable **letterpress ink-squeeze perimeter ring ("squash halo")**, paper-grained stroke interiors, **visible wet capillary fiber bleed**, uneven cylinder brayer variation, and **physical 3D platen indentation** (clipped top-left inner cavity shadow + sunlit lower-right cotton ridge + soft compression dip).
   - Includes **`body-press` (`.pw-ink-body`)** so even 12–19px body paragraphs carry warm hot-metal Linotype impression and paper texture rather than sterile LCD vector text.
3. **Per-Element Physical Ink Variables (`inkType`, `viscosity`, `bleed`, `pressure`, `tooth`, `rollerVariation`, `roughness`)**:
   - Control exact ink physics on ANY individual heading, paragraph, numeral, border, or graphic. Every unique parameter combination compiles and deduplicates cleanly into the global SVG shader plate.

| Variable | Range / Values | Physical Pressroom Effect |
| --- | --- | --- |
| `inkType` | `"carbon"` · `"vermilion"` · `"prussian"` · `"ochre"` · `"verdigris"` · `"sepia"` · `"chalk"` · `"custom"` | Pigment hue, warmth, bleed affinity & multiplicative paper absorption |
| `viscosity` | `0.0` (watery) .. `1.0` (stiff linseed) | Low = fluid capillary spread; High = crisp edge + dense perimeter ink-squeeze ring |
| `bleed` | `0.0` (dry proof) .. `1.0` (heavy wet) | Organic capillary wicking into 1:1 cotton rag fibers |
| `pressure` | `0.0` (flat litho) .. `1.0` (heavy platen) | Physical 3D indentation: inner cavity shadow + sunlit cotton ridge + compression dip |
| `tooth` | `0.0` (hot-press) .. `1.0` (heavy stone) | Paper-valley contact coupling inside ink strokes |
| `distress` | `0.0` (fresh museum proof) .. `1.0` (antique grunge) | Controls ink saturation vs dry-brayer breakup (default `~0.15` = rich freshly pulled proof) |
| `movable` | `boolean` or `0.5`..`2.0` (`data-pw-movable`) | Hand-set lead sort baseline bounce (`±0.4px`), micro-tilt (`±0.34°`) & per-sort ink weight |
| `lines` | `boolean` or `0.5`..`2.0` (`data-pw-lines`) | Cast Linotype line-by-line paragraph variation: per-line slug tilt (`±0.09°`), quad drift (`±0.48px`), leading breathing & brayer ink wave (`0.89..1.00`) |
| `rollerVariation` | `0.0` .. `1.0` | Authentic low-frequency uneven brayer / cylinder inking across lines of type |
| `roughness` | `0.0` .. `1.0` | Fibrous capillary edge micro-absorption along cotton paper grain |

---

## Quick Start

### Install
```bash
npm install --allow-git=all github:theesfeld/presswork#v0.7.0
```

### React 18 / React 19 / Next.js App Router (`"use client"`)
```tsx
import "@theesfeld/presswork/styles.css";
import {
  PressworkProvider,
  PressSurface,
  PressText,
  PressBlock,
  PressScanOverprint,
} from "@theesfeld/presswork/react";

export function EditorialPage() {
  return (
    <PressworkProvider stock="cotton-rag" polarity="light" paperIntensity={1.1} inkIntensity={1.0}>
      <PressScanOverprint />
      <PressSurface as="article" variant="sheet" style={{ padding: 40 }}>
        {/* Per-element custom ink physics on headlines */}
        <PressText
          as="h1"
          effect="ink-bleed"
          inkType="carbon"
          viscosity={0.32}
          bleed={0.72}
          pressure={0.88}
        >
          Presswork Type Specimen
        </PressText>

        {/* Hot-metal movable-type impression on body copy & paragraphs */}
        <PressBlock as="p" effect="body-press" inkType="carbon" viscosity={0.68} bleed={0.28}>
          Every paragraph receives delicate Linotype kiss-impression relief and subtle brayer
          density modulation—zero sterile LCD edges, zero pixelation.
        </PressBlock>

        {/* Wet translucent mineral pigment */}
        <PressText
          as="span"
          effect="colored-ink"
          inkType="prussian"
          viscosity={0.42}
          bleed={0.54}
          pressure={0.68}
          tooth={0.34}
        >
          INDIGO EDITION № 042
        </PressText>
      </PressSurface>
    </PressworkProvider>
  );
}
```

### Vanilla HTML / CSS / JS (Framework-Agnostic — Works in Vue, Svelte, Astro, Static Sites)
```html
<link rel="stylesheet" href="node_modules/@theesfeld/presswork/dist/styles.css" />

<body class="pw-paper-canvas">
  <div class="pw-scan-overprint" aria-hidden="true"></div>
  <main class="pw-paper-sheet">
    <!-- Declarative per-element physical ink controls via data-pw-* -->
    <h1
      data-pw-ink="ink-bleed"
      data-pw-ink-type="sepia"
      data-pw-viscosity="0.20"
      data-pw-bleed="0.85"
      data-pw-pressure="0.72"
    >
      WALNUT IRON GALL
    </h1>
    <p class="pw-ink-body">
      Body text printed cleanly on a single continuous non-repeating cotton rag sheet.
    </p>
  </main>

  <script type="module">
    import { mountPresswork } from "@theesfeld/presswork";
    const press = mountPresswork({ stock: "cotton-rag", polarity: "light" });
    // Dynamically compile a custom shader for any element on demand:
    const custom = press.compileInk({ inkType: "prussian", viscosity: 0.35, bleed: 0.72, pressure: 0.65 });
  </script>
</body>
```

---

## Built-In Paper Stocks (`PaperStock`)

| Stock ID | Description |
| --- | --- |
| `cotton-rag` | 300gsm uncoated 100% cotton rag with smooth felt dimples, unique curved fibers & mineral flecks |
| `laid-archival` | Mould-made European laid paper with organic brass-wire ribs & vertical chain lines |
| `cold-press` | Heavy 400gsm cold-press intaglio stock with deep raking-light valleys & cotton nap |
| `aged-newsprint` | Vintage wood-pulp press stock with warm mottling, archival foxing blooms & lignin shives |
| `darkroom-litho` | Deep slate-charcoal Bavarian limestone grain calibrated for dark-mode printmaking |
| `linen-binding` | Tightly woven archival bookbinder's linen cloth with warp/weft cylinders & slub threads |

## Accessibility & Print Safety
- Automatically disables all paper textures, overprint veils, and SVG filters under `@media (forced-colors: active)` and `@media print`.
- 100% SSR-safe (zero top-level `window` / `document` access); React adapter ships with `"use client";`.
- Hardware WebGL2 with `failIfMajorPerformanceCaveat: true` + automatic fast bicubic Canvas2D fallback + WebP encoding.

## License
Source-Available under the [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE) (`SPDX-License-Identifier: LicenseRef-MITNC-1.0`, upstream spec: [the-shop/mitnc](https://github.com/the-shop/mitnc)).
`Copyright (c) 2026 TJ Theesfeld <william@theesfeld.net>`
