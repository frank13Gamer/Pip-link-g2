# Glyph animation and rendering lab

**Target branch:** `feat/glyph-animation-lab`  
**Upstream:** [gabrielevierti/glyph](https://github.com/gabrielevierti/glyph)  
**Package:** [`@gabrielevierti/glyph`](https://www.npmjs.com/package/@gabrielevierti/glyph)  
**Status:** integration plan and repeatable setup instructions. Glyph has not yet been added as a dependency and no production renderer has been replaced.

This guide is deliberately incremental. PIP-Link already has an Even Hub SDK renderer and a latest-frame-wins image queue. Do not run a second image transport beside it or replace the working renderer before a real G2 test.

## 1. What Glyph provides

Glyph is a TypeScript graphics/UI framework for the Even Realities G2. It draws a complete 576 × 288 monochrome framebuffer, converts it to 16 gray levels, splits it into image tiles, detects changed tiles and can send them through its optional Even Hub runtime.

Useful capabilities include:

- Vector-like drawing primitives: lines, arcs, circles, paths, clipping, transforms and gradients.
- Text measurement, wrapping, truncation and layout helpers.
- Reusable UI components, progress bars, gauges, charts and navigation instruments.
- Animated screens and screen transitions.
- Tile diffing so unchanged parts of a frame do not need to be sent again.
- A browser preview, visual regression tests and a hardware transport benchmark.

Glyph is MIT-licensed. The package's core renderer can be used without the Even SDK; its separate `@gabrielevierti/glyph/runtime` entry point is the transport integration. Review the upstream README and release notes before upgrading because APIs and transport behavior can change.

## 2. Install Glyph in this repository

Run these commands from the **Pip-Link G2 repository root** on the animation branch:

```bash
git switch feat/glyph-animation-lab
npm install
npm install @gabrielevierti/glyph
npm run build
```

The install command adds Glyph to `dependencies` and updates the npm lockfile if the repository has one. Commit both the package manifest and lockfile together. Do not install a floating GitHub checkout or copy Glyph source files into `src/`; use the published package so the dependency is versioned and reproducible.

To remove the experiment cleanly if it proves incompatible:

```bash
npm uninstall @gabrielevierti/glyph
npm run build
```

### Optional upstream source checkout

For studying Glyph's demo, tests and benchmark without changing the PIP-Link dependency:

```bash
git clone https://github.com/gabrielevierti/glyph.git
cd glyph
npm install
npm run font
npm run dev
```

The upstream project documents Node.js 20 or newer. Its demo lets you inspect screens, tile layouts, ink/contrast and animation transport. Run its own `npm run font` only in the Glyph checkout; that script builds Glyph's bitmap font atlas and is not currently a PIP-Link script.

## 3. PIP-Link integration rules

The current PIP-Link app is not a blank Glyph starter project:

- `src/main.ts` owns the app, Even Hub bridge, screen state and current display updates.
- `src/frameQueue.ts` exports `latestFrame()`, which serializes image sends and replaces stale pending frames with the newest request.
- The app already uses `@evenrealities/even_hub_sdk` directly.
- Existing text-container updates and image-container updates are separate paths.

Keep those responsibilities intact during the first experiment.

**Do not:**

1. Start a second `GlyphRuntime` that sends images independently of PIP-Link's existing queue.
2. create an unbounded animation timer or enqueue every animation frame.
3. mark every screen animated; static screens should repaint only when state changes.
4. assume a browser preview proves the G2 transport works.
5. change all six tabs at once or remove the current fallback renderer.
6. assume Glyph's example tile layout is valid for every SDK/firmware combination without checking the four-image-container device limit.

The first goal is to use Glyph as a drawing/rasterization layer while keeping one owner for actual Even Hub image transport. Only adopt GlyphRuntime if a focused compatibility test proves it can safely replace the existing image-send path and queue.

## 4. Suggested folder layout

Keep the experiment isolated until it is proven:

```text
src/
  glyphLab/
    frame.ts          # Glyph framebuffer creation and drawing helpers
    screens/
      boot.ts         # first animation experiment
      status.ts       # later HP/RAD/XP experiment
    adapter.ts        # boundary between Glyph output and PIP-Link transport
```

Do not move the existing production screen code yet. The lab should be possible to disable without affecting the current app.

## 5. First smoke test: draw a frame without sending it to the glasses

Create `src/glyphLab/frame.ts` after installing the package:

```ts
import { GlyphFrame } from '@gabrielevierti/glyph'

/**
 * Produces one local Glyph frame.
 * This smoke test intentionally does not connect to the G2 or send images.
 */
export function makeGlyphSmokeFrame(progress = 0.6) {
  const frame = new GlyphFrame({ supersample: 2, surface: 'outline' })

  frame.draw((g) => {
    g.text('PIP-OS', 18, 30, { size: 22, weight: 800 }, 15)
    g.text('ANIMATION LAB', 18, 52, { size: 11, weight: 600 }, 10)
    g.roundRect(
      { x: 18, y: 76, width: 210, height: 18 },
      4,
      { stroke: 8, width: 1 },
    )
    g.roundRect(
      { x: 20, y: 78, width: 206 * Math.max(0, Math.min(1, progress)), height: 14 },
      3,
      { fill: 12 },
    )
    g.text('FRAME RENDER TEST', 18, 126, { size: 12, weight: 600 }, 15)
  })

  return frame.toFrame()
}
```

This follows the upstream README's `GlyphFrame` and `frame.draw()` pattern. It is a starting smoke test, not a claim that the snippet has been compiled against this repository yet. Confirm exact exported types and method signatures against the installed package's TypeScript declarations before wiring it into production.

Acceptance for this step:
- `npm run build` passes.
- The smoke frame can be rendered in a local preview/test harness.
- No call to the Even Hub bridge is made from this module.
- The existing app still builds and runs with the lab unused.

## 6. Connect the rendered output to the existing image pipeline

After the local smoke test passes, inspect the installed Glyph types and upstream runtime source. Implement `src/glyphLab/adapter.ts` as the only conversion boundary.

The adapter must answer these questions from actual types/source, not assumptions:

1. What exact object does `GlyphFrame.toFrame()` return?
2. Does the current published package expose a supported way to obtain tile images/bytes without starting `GlyphRuntime`?
3. What image encoding and dimensions does the current PIP-Link SDK update call accept?
4. Can the Glyph tile layout be represented by the current Even Hub page/container setup?
5. Does GlyphRuntime create its own send queue, and can it be injected with the existing bridge/queue instead?

If Glyph only supports transport through `GlyphRuntime`, do not bolt it on beside `latestFrame()`. Instead, make a separate adapter branch/prototype that replaces the existing image-send implementation behind one interface. Keep one active sender, one queue, and one source of truth for page/container configuration.

The adapter should expose a small PIP-Link-owned interface, for example:

```ts
export interface HudFrameRenderer {
  renderStatus(input: StatusRenderInput): Promise<void>
  dispose(): Promise<void>
}
```

The names and return types are illustrative. Match the real SDK and Glyph APIs before implementing them.

## 7. Migrate animations in this order

### A. Boot sequence

- Start with a short, optional boot animation.
- Use a fixed sequence or bounded timeline; never an endless full-screen repaint.
- Any user input should skip the sequence immediately, matching current PIP-Link behavior.
- Cancel pending animation work when the app hides, disconnects or changes screens.

### B. Screen transitions

- Prototype a short slide/fade between STAT, INV, DATA, MAP and RADIO.
- Keep text and interaction responsive; the animation must never block navigation.
- If the G2 image transport cannot sustain the desired frame rate, use fewer keyframes or a simple static transition rather than queueing stale frames.

### C. Character meters

- Animate HP, RAD and XP changes only when their values change.
- Clamp values to their valid range and keep the final displayed value exact.
- Do not animate physical phone/G2 battery as fictional character condition.

### D. RADIO visualizer and decorative effects

- Prefer a low-frequency, bounded visualizer driven by real playback state.
- CRT scanlines, glow and noise should be subtle and optional; avoid filling the transparent waveguide with dense pixels.
- Pause decorative animation when RADIO is not visible.

## 8. Performance and device validation

Glyph's upstream README describes a `npm run bench` workflow for measuring per-tile round-trip latency on paired hardware. Use it in the upstream checkout or adapt its methodology; do not assume the benchmark is already part of PIP-Link.

Record measurements on the actual G2:
- frame render time;
- per-tile update latency (p50 and p95 if available);
- tiles sent per update;
- dropped/superseded frames;
- perceived transition smoothness;
- battery/thermal impact during a sustained test;
- whether text remains legible over the real environment.

Test worst-case full-screen changes as well as a small changing meter. Keep the latest-frame-wins behavior: if a new state arrives while a frame is in flight, discard obsolete pending animation frames rather than displaying an old backlog.

## 9. Definition of done for this branch

- [ ] Glyph installed from npm with a pinned lockfile version.
- [ ] TypeScript build passes with the dependency installed.
- [ ] Local frame smoke test renders without G2 hardware.
- [ ] A single adapter owns the Glyph-to-Even display boundary.
- [ ] No competing runtime or unbounded image queue exists.
- [ ] Boot animation can be skipped and is cancelled on lifecycle changes.
- [ ] At least one screen transition and one HP/RAD/XP meter are tested.
- [ ] Existing non-Glyph renderer remains available as a fallback.
- [ ] G2 hardware measurements and visual checks are recorded.
- [ ] Only after the above pass should Glyph become the default renderer.

## References

- [Glyph source repository and README](https://github.com/gabrielevierti/glyph)
- [Glyph npm package](https://www.npmjs.com/package/@gabrielevierti/glyph)
- [PIP-Link image queue](../src/frameQueue.ts)
- [PIP-Link main app](../src/main.ts)
