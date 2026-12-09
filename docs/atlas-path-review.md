# Atlas learning path — design review

Prepared 2026-12-09 from `dev` at `ce7263b731b6b4caabce5cd90f79e11386b17d72`.

## Design intent

The selected direction is **اطلس مسیر**. The site should feel like an open learning journey, with an identity derived from its existing path-and-sun logo. The implementation uses the existing Vazirmatn font, brand teal and gold, a small inline SVG landscape, and a shared four-station route. It adds no dependency, raster illustration, font, animation framework, or progress requirement.

- The homepage introduces the course, links directly to the first chapter, presents all four stations, and previews an actual first-chapter worksheet.
- The course overview uses the same station data and keeps all sixteen chapters directly accessible. The desktop route becomes a vertical rail on narrow screens.
- Chapter pages show their station and the four local chapters, with the current chapter marked using `aria-current`. Reading surfaces use simpler borders and spacing.
- The explicit and system dark themes, browser theme colors, and PWA manifest use the same palette.
- New chapter links disable automatic prefetch to avoid fetching multiple lessons merely because their links are visible.

Course text, worksheets, memorial copy, reader behavior, stored progress, explicit completion, and offline preparation logic are unchanged. Existing metadata, structured data, search submission, chapter slugs, and station anchors are retained.

## Build and size comparison

Both builds use the same dependencies and environment, with `NEXT_PUBLIC_SITE_URL=http://localhost:3000`. Offline estimates use the existing manifest's gzip estimate. They describe the complete optional offline package, not the initial page load or a measured network transfer. PDF downloads are outside this offline package. JavaScript and CSS totals cover all generated static bundles.

| Measure | Baseline | Atlas | Difference |
| --- | ---: | ---: | ---: |
| Offline pages | 304 | 304 | 0 |
| Offline resources | 700 | 703 | 3 CSS files |
| Estimated offline transfer, bytes | 7,040,920 | 7,065,572 | +24,652 (+0.35%) |
| JavaScript, gzip bytes | 374,634 | 372,551 | -2,083 |
| CSS, gzip bytes | 21,662 | 26,087 | +4,425 |
| Font files / bytes | 3 / 102,692 | 3 / 102,692 | 0 |
| Homepage HTML, gzip bytes | 8,600 | 10,471 | +1,871 |
| Course overview HTML, gzip bytes | 10,875 | 12,281 | +1,406 |
| Chapter 1 HTML, gzip bytes | 47,998 | 48,638 | +640 |

No raster image was added. The new landscape and route are inline SVG rendered on the server.

## Completed validation

- `npm run typecheck`
- `npm run test:content`
- `npm run test:presentation`
- `npm run test:seo` (including analytics checks)
- Production build, including offline-manifest generation
- `git diff --check`
- Independent static review of chapter links, station ranges, preserved course semantics, theme variables and scoped CSS
- Visual review of actual built HTML/CSS on desktop, with light and dark themes; narrow iframe layout fixtures at 320, 360 and 390 CSS pixels for course, chapter and homepage respectively

The visual fixtures used actual built pages with scripts removed. They verify layout only, not hydration, menus, theme switching, reader interactions or offline behavior.

## Local environment limitation

The full interactive browser regression could not run locally. The existing browser test could not launch because the Playwright Chromium binary was unavailable. The system Chromium wrapper also lacked its executable. Installation from Playwright's official download endpoint returned HTTP 403. No test assertion ran, and this result must not be reported as a passing browser suite.

The managed preview launcher also passed Vite-only arguments to Next's development command. Application scripts were not changed to accommodate that infrastructure issue. The static visual fixture was used only for the limited layout review described above.

## GitHub CI verification

The existing complete validation workflow, including **Browser regressions**, subsequently passed in GitHub Actions for implementation commit `d67ecffbd135607c9e85b4f1e4241ef4f9774619`:

https://github.com/freenetman/entrepreneurship/actions/runs/48301926682

The workflow also passed content, presentation, SEO, type checks, hosting configuration compatibility and the production build, and saved its visual review screenshots. This resolves the automated browser-verification gate despite the local environment limitation. The follow-up change records this result without modifying application code.

Keep the pull request in draft for review of the selected visual direction. This change does not merge or deploy the design.
