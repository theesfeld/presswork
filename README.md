# `@theesfeld/presswork`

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

1. **True Zero-Repetition Full-Sheet Paper (`background-repeat: no-repeat; background-size: cover`)**:
   - Synthesizes **one continuous, non-periodic full-viewport archival sheet** via domain-warped pixel-space GLSL 300 es fBm (`uAperiodic = 1.0`, `failIfMajorPerformanceCaveat: true`) + fast bicubic Canvas2D fallback + WebP sheet encoding — **NO tile grid, NO modulo wrap, NO repeating fibers or flecks anywhere on screen**.
   - Composites smooth felt undulations, flatbed-scanner margin aging, faint press-bed handling impressions, and thousands of **100% unique curved anti-aliased cellulose fibers** with northwest-lit micro-shadows.
2. **Zero-Pixel-Shift Reaction-Diffusion Capillary Ink Shaders (ZERO `<feDisplacementMap>`, ZERO `<feMorphology>`)**:
   - Cast metal movable type is rigid solid lead — straight stems never warp or pixel-shift like a cartoon displacement filter. Instead, `@theesfeld/presswork` models **Reaction-Diffusion Capillary Level-Set optics** (`blur(SourceAlpha) * (base + wick * cottonFiber) -> smooth floating-point ramp`) so edges carry microscopic optical ink-gain, natural rounded ink-traps, and cotton-fiber absorption with **zero Skia pixel shifting and zero 1px bitmap stairs**.
   - Adds **ink-squeeze perimeter beads** (continuous Difference-of-Gaussians squash ring), velvety sub-Nyquist paper tooth inside strokes, uneven brayer roller density, and photographic platen relief.
   - Includes **`body-press` (`.pw-ink-body`)** so even 12–18px body paragraphs, captions, and content copy look set in hot-metal Linotype movable type pressed into cotton rag rather than sterile LCD vector text.
3. **Per-Element Physical Ink Variables (`inkType`, `viscosity`, `bleed`, `pressure`, `tooth`, `rollerVariation`, `roughness`)**:
   - Control exact ink physics on ANY individual heading, paragraph, numeral, or graphic. Every unique parameter combination compiles and deduplicates cleanly into the global SVG shader plate.

| Variable | Range / Values | Physical Pressroom Effect |
| --- | --- | --- |
| `inkType` | `"carbon"` · `"vermilion"` · `"prussian"` · `"ochre"` · `"verdigris"` · `"sepia"` · `"chalk"` · `"custom"` | Pigment hue, warmth, bleed affinity & multiplicative paper absorption |
| `viscosity` | `0.0` (watery) .. `1.0` (stiff linseed) | Low = wide fluid capillary spread; High = crisp edge + dense perimeter ink-squeeze bead |
| `bleed` | `0.0` (dry proof) .. `1.0` (heavy wet) | Organic capillary wicking into cotton rag fibers |
| `pressure` | `0.0` (flat litho) .. `1.0` (heavy platen) | Mechanical indentation: clipped inner cavity shadow + sunlit lower-right cotton rim |
| `tooth` | `0.0` (hot-press) .. `1.0` (heavy stone) | Velvety paper-valley show-through inside ink strokes |
| `rollerVariation` | `0.0` .. `1.0` | Authentic low-frequency uneven brayer / cylinder inking across lines of type |
| `roughness` | `0.0` .. `1.0` | Capillary wicking micro-character along cotton fibers |

---

## Quick Start

### Install
```bash
npm install --allow-git=all github:theesfeld/presswork#v0.4.1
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
MIT © TJ Theesfeld
