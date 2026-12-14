# `@theesfeld/presswork`

> **Physically-based procedural archival paper substrates & mechanical printmaking shaders for the web.**
> Zero runtime dependencies. WebGL2 GLSL 300 es + Canvas2D fallback + calibrated SVG printmaking filter shaders. Works anywhere: vanilla HTML/CSS/JS, React 18/19, Next.js, Vue, Svelte.

## What It Does

Digital interfaces feel flat because vectors sit on uniform solid hex fills. **`presswork`** brings physical printmaking craft to live HTML typography and layouts at 60fps — with **zero external image files or CDN hotlinks**:

### 1. Seamless Procedural Paper Substrates (WebGL2 GLSL + Toroidal Fibers)
Every paper tile is synthesized once on boot (~4–12ms) using **strictly periodic toroidal multi-octave heightfields**, **finite-difference normal-mapped raking studio light**, **toroidally-wrapped curved cellulose cotton/linen fibers** (3×3 edge wrap = **0 seams**), **mould-made laid wire/chain ridges**, and **natural raw-linen flecks**:

| Stock ID | Physical Material |
| --- | --- |
| `cotton-rag` | 300gsm uncoated 100% cotton rag broadsheet (Arches / Hahnemühle feel) |
| `laid-archival` | Mould-made European laid paper with organic brass-wire & vertical chain lines |
| `cold-press` | Deep-tooth 400gsm cold-press intaglio & letterpress stock with heavy nap |
| `newsprint-1923` | Aged Weimar 1923 exhibition broadsheet wood-pulp stock with warm mottling & lignin shives |
| `darkroom-litho` | Warm obsidian charcoal cotton & Bavarian limestone grain for dark-mode letterpress |
| `linen-binding` | Tightly woven archival bookbinder's linen spine with warp/weft thread relief & sizing sheen |

### 2. Mechanical Printmaking & Ink-on-Paper Shaders (SVG Filter Pipeline)
Real ink never stops on an infinite-precision digital Bezier curve. `presswork` mounts a zero-footprint global `<svg>` shader plate with 7 physically calibrated filters:

| Class / Effect | Printmaking Physics |
| --- | --- |
| `.pw-ink-letterpress` | Movable lead type bite: top micro-deboss shadow + sunlit lower cotton-rim highlight + sub-pixel fiber wicking + pressed ink tooth |
| `.pw-ink-bleed` | Heavy wet press ink wicking organically into uncoated rag fibers (feathered capillary halo under a crisp pressed core) |
| `.pw-ink-lithograph` | Grained Bavarian limestone micro-tooth showing subtly inside heavy ink strokes & monumental numerals |
| `.pw-ink-woodblock` | Carved Constructivist woodblock / linocut with anisotropic horizontal woodgrain striations |
| `.pw-ink-stamp` | Porous archival pressroom rubber/metal stamp with ink voids & compressed edge rim |
| `.pw-ink-risograph` | Dual-drum soy-ink misregistration offset with subtle vermilion ghosting & halftone grain |
| `.pw-ink-etch` | Fine copperplate / drypoint organic hairline micro-wobble for rules & charts |

---

## Quick Start

### Install from GitHub
```bash
npm install github:theesfeld/presswork
```

### Vanilla TypeScript / JavaScript / Vue / Svelte / Plain HTML
```ts
import "@theesfeld/presswork/styles.css";
import { mountPresswork } from "@theesfeld/presswork";

const press = mountPresswork({
  stock: "cotton-rag",
  polarity: "light",
  paperIntensity: 1.0,
  inkIntensity: 1.0,
  bgColor: "#EDE7D9",
  surfaceColor: "#F5F1E6",
});

// Later: live-switch stock or polarity
press.update({ stock: "laid-archival" });
press.update({ polarity: "dark", stock: "darkroom-litho", bgColor: "#141311" });
```

```html
<body class="pw-paper-canvas">
  <article class="pw-paper-sheet">
    <h1 class="pw-ink-bleed">STAATLICHES BAUHAUS · 1923</h1>
    <p class="pw-ink-letterpress">Mechanical Typepress Headline</p>
    <span class="pw-ink-stamp">VERIFIED PRESS PROOF</span>
  </article>
</body>
```

### React 18 / React 19
```tsx
import "@theesfeld/presswork/styles.css";
import { PressworkProvider, PressSurface, PressText, PressStamp } from "@theesfeld/presswork/react";

export function App() {
  return (
    <PressworkProvider stock="cotton-rag" polarity="light" paperIntensity={1.0} inkIntensity={1.0}>
      <PressSurface layer="canvas">
        <PressText as="h1" effect="ink-bleed">Executive Broadsheet</PressText>
        <PressText as="div" effect="lithograph">$5.14M</PressText>
        <PressStamp>PLATE 01 · ARCHIVAL</PressStamp>
      </PressSurface>
    </PressworkProvider>
  );
}
```

### Direct Procedural Tile Synthesis (Custom Canvases / CSS)
```ts
import { synthesizePaperTile } from "@theesfeld/presswork";

const tile = synthesizePaperTile({
  stock: "cold-press",
  size: 512,
  seed: 1923,
  baseColor: "#EDE7D9",
  intensity: 1.15,
});

document.body.style.backgroundImage = `url("${tile.url}")`;
document.body.style.backgroundSize = `${tile.tileCssSize}px ${tile.tileCssSize}px`;
```

## Accessibility & Performance Guarantees
- **Zero-seam toroidal math** (`u=0 === u=1`, `v=0 === v=1` verified in automated unit tests).
- **Zero per-frame animation cost**: Paper tiles synthesize once (~4–12ms) and are cached in memory; scrolling stays locked at 60fps.
- **High-Contrast, Forced-Colors & Print Safe**: Automatically strips textures & filters under `@media (forced-colors: active)`, `@media print`, and `[data-presswork="off"]`.
- **Zero runtime dependencies & SSR-safe**.

## License
MIT © 2026 TJ Theesfeld
