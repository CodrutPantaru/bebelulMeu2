# Zoom Migration Notes (Sleeping & Feeding)

## Completed
- Sleeping component: zoom/pan implemented, period navigation removed, fullscreen modal removed, chart is line type with projection; reset zoom button added; translations include `zoomHint` and `projection`.
- Feeding component TypeScript: already refactored to mirror sleeping (zoom plugin registered, `allFeedingSummary`, `chartLabels`/`chartDatasets` for full history + projection, `resetChartZoom`, no chartPeriod/offset/fullscreen).
- Feeding component HTML: period selector and navigation removed, fullscreen modal removed, header shows daily target, chart uses `chartLabels`/`chartDatasets`, reset zoom button added, list uses `allFeedingSummary`.
- Build passes (`npm run build`).

## Key patterns to replicate in remaining components
- Single summary over full history: replace period-based state with `all<Component>Summary` computed covering birth→today plus ~30 days projection if needed.
- Chart: line type, datasets include actual with fill, min/max recommended dashed, projection dashed; register zoom plugin in component TS (`chartjs-plugin-zoom` with wheel/pinch/pan).
- Zoom options: `zoom: {wheel: {enabled: true}, pinch: {enabled: true}, mode: 'x', limits: {x: {min: 0}}}`, `pan: {enabled: true, mode: 'x'}`; add `resetChartZoom()` calling `chart?.resetZoom()`.
- UI: remove period pickers/navigation and fullscreen modals; add a small `Reset Zoom` button near chart title; ensure chart uses `*ngIf="chartLabels().length > 0"`.
- Translations: ensure `zoomHint` and `projection` exist in all locales; add chart hint text below chart if desired.

## Files already updated
- [src/app/components/sleeping/sleeping.component.ts](src/app/components/sleeping/sleeping.component.ts)
- [src/app/components/sleeping/sleeping.component.html](src/app/components/sleeping/sleeping.component.html)
- [src/app/components/feeding/feeding.component.ts](src/app/components/feeding/feeding.component.ts)
- [src/app/components/feeding/feeding.component.html](src/app/components/feeding/feeding.component.html)
- Translations: all locale JSON files have `zoomHint` and `projection` keys.

## Next targets (apply same pattern)
- Measurement component charts
- Temperature component charts
- Diaper history charts

## Quick verification steps
1) `npm run build`
2) In app, check chart: scroll/pinch to zoom, drag to pan, `Reset Zoom` works, projection line visible.
