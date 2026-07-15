# Looksmaxxing Analyzer

A client-side facial proportion measurement tool. Upload a frontal photo and
get an annotated image, category charts, per-metric measurements against
published anthropometric norm ranges, and tiered, measurement-driven
suggestions.

**This is a geometric measurement tool, not a judgment of attractiveness or
worth.** Scores like these correlate weakly with real-world perception, which
is subjective and culturally variable. The app states this prominently and
links to body-dysmorphia resources.

## Run

```sh
npm install
npm run dev
```

Then open the printed local URL. `npm run build` produces a static bundle in
`dist/`.

## Privacy

All processing happens in the browser via MediaPipe Face Landmarker (478
landmarks). The photo is never uploaded anywhere. The detection model itself
(~3 MB wasm + weights) is fetched once from a CDN, so first analysis needs a
network connection.

## Tech

- React 18 + TypeScript + Vite
- TailwindCSS (dark, clinical theme)
- `@mediapipe/tasks-vision` face landmark detection (client-side)
- Canvas 2D for overlay rendering and the composited PNG report
- Recharts for the category radar chart

## Structure

- `src/lib/detector.ts` — MediaPipe setup + input validation (single face, frontal, ≥512px)
- `src/lib/metrics.ts` — all measurements, norm ranges, scoring, composite weights
- `src/lib/overlay.ts` — canvas overlay layers (landmarks, thirds/fifths, midline ghost, angle arcs)
- `src/lib/export.ts` — single-PNG report compositor
- `src/lib/recommendations.ts` — tiered suggestion catalog, triggered only by weak metrics
- `src/components/` — UI (disclaimer gate, upload, results, charts, table)

## Measurement caveats (also surfaced in the UI)

- The hairline (trichion) is estimated — the landmark mesh ends below it.
- Nasofrontal/nasolabial angles are recovered from the mesh's depth estimates
  on a frontal photo and are rough; they are excluded from consult triggers.
- The gonial angle is a frontal 2D approximation, not a cephalometric value.
