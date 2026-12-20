# `@theesfeld/presswork`

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](package.json)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-2ea44f)](package.json)
[![WebGL2 + SVG](https://img.shields.io/badge/render-WebGL2%20%2B%20Canvas2D%20%2B%20SVG-555555)](src)
[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](https://github.com/the-shop/mitnc/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-theesfeld-FFDD00?logo=buymeacoffee&logoColor=111111)](https://buymeacoffee.com/theesfeld)
[![GitHub Sponsors](https://img.shields.io/badge/Sponsor-theesfeld-ea4aaa?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/theesfeld)

i wanted paper textures and letterpress/printmaking ink shaders for the web that actually look printed instead of tiled stock PNGs or blurry CSS shadows. zero runtime dependencies — generates one continuous non-repeating paper sheet via WebGL2 (with a Canvas2D fallback) and couples SVG ink filters directly to the paper grain. works in plain HTML/CSS/JS, React 18/19, Next.js, Vue, or Svelte.

---

## specimens

### 300gsm uncoated cotton rag (`cotton-rag`)
*single continuous 1600×1050 cotton rag sheet with per-element `viscosity`, `bleed`, `pressure`, and `inkType` shaders plus `.pw-ink-body` body text:*

![300gsm Uncoated Cotton Rag Specimen](assets/specimen-cotton-rag.png)

### macro close-up (ink bleed, platen bite & body copy)
![Macro Close-Up of Capillary Ink Bleed and Hot-Metal Body Text](assets/macro-ink-bleed.png)

### more paper stocks

| European laid archival (`laid-archival`) | aged newsprint (`aged-newsprint`) |
| :---: | :---: |
| ![Laid Archival Paper Specimen](assets/specimen-laid-archival.png) | ![Aged Wood-Pulp Newsprint Specimen](assets/specimen-aged-newsprint.png) |

### darkroom lithograph stone (`darkroom-litho`, dark mode)
![Darkroom Litho Stone Specimen](assets/specimen-darkroom-litho.png)

---

## how it works

1. **one continuous non-repeating paper sheet**: synthesizes a full-viewport sheet at 1:1 resolution (cotton flocculation, subtle daylight falloff, brass-wire laid lines, tiny flecks) instead of tiling a repeating square texture.
2. **paper-coupled `<feImage>` ink shaders**: feeds the active paper heightfield and fiber map straight into each SVG ink filter so headlines, body text (`.pw-ink-body`), stamps, and rules pick up the actual paper grain underneath them without pixel-shifting letterforms.
3. **per-element ink controls**: set `inkType`, `viscosity`, `bleed`, `pressure`, `tooth`, `distress`, `movable`, `lines`, `rollerVariation`, and `roughness` on any element — identical parameter sets share a compiled filter automatically.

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
