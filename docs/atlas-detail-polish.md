# Atlas visual detail refinement

Review date: 2026-12-09. Baseline DEV commit: `c354b74b93e44ae2766e90e56f4af755685d01c2`.

## Reason for the refinement

The first implementation simplified the chosen visual concept too far. The illustration became a detached rectangle, the route lost its visual weight, station labels sat on a flat baseline, and the large exercise block interrupted the composition. These were implementation choices rather than an unavoidable performance constraint.

## Changes

- Replace the landscape with a small inline SVG: the sun sits behind the ridge, the road widens continuously toward the foreground, and simple gradients/masks fade the landscape into the current light/dark background.
- Bring the headline, supporting sentence, action links and route closer together. Use a tighter two-line headline and consistent directional arrows.
- Position each station's label above its actual point on the curved route. Keep all chapter links directly accessible and their targets at 44 CSS pixels.
- Give the route a stronger line and larger markers. Connect the first station to a compact first-chapter exercise link with a gold branch.
- Show a short, server-rendered excerpt of the actual first lesson beneath the route. Its definition and section labels come from `content/chapters/chapter-01.json`; the links use existing section IDs.
- Preserve the vertical mobile route and explicit/system dark themes. Constrain the decorative art to the available viewport space. Decorative route markers do not receive pointer events.

No dependency, raster asset, font, animation framework, client-side state or new data model is added. Course source content, progress, reader logic and offline preparation remain unchanged.

## Size comparison

Both builds use the same dependencies and `NEXT_PUBLIC_SITE_URL=http://localhost:3000`. These are build artifacts and the existing offline manifest's gzip estimate, not measured initial-load or network traffic. PDF downloads are outside the optional offline package.

| Measure | Before | Refined | Difference |
| --- | ---: | ---: | ---: |
| Estimated complete offline transfer, bytes | 7,065,572 | 7,069,417 | +3,845 / +0.054% |
| All static CSS, gzip bytes | 26,087 | 27,381 | +1,294 |
| All static JS, gzip bytes | 372,551 | 372,572 | +21 |
| Homepage HTML, gzip bytes | 10,471 | 12,559 | +2,088 |
| Offline pages / resources | 304 / 703 | 304 / 703 | unchanged |
| Fonts / font bytes | 3 / 102,692 | 3 / 102,692 | unchanged |

Baseline build: `8hTLO-i5SUH-WIKSPZI5u`. Refined build: `_hStfZ2Gu2OlzreYLsGwp`.

## Validation and visual review

Local TypeScript, presentation/content-reference and SEO/analytics checks passed, as did the production build and whitespace check. Source review verified the excerpt/outline anchors and disabled prefetch on the new links.

The actual built HTML/CSS was inspected in a browser on desktop and in 320/360/390px layout fixtures, including dark mode. The middle station's chapter-5 link was activated successfully after removing pointer interception from its decorative marker layer. The review also corrected a pinched section of the illustration's road and constrained the art offset at intermediate desktop widths.

The temporary visual fixtures remove scripts and therefore verify layout and native links only. The repository's existing Quality workflow provides the complete interactive/browser/offline regression gate for the PR. Its results are available in the PR checks; no workflow or test requirement is changed.
