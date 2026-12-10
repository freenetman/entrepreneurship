# Entrepreneurship and hope: website logo assets

The website uses the approved teal mark with an open, rising passage and a golden sun. The displayed Persian name remains **دانشی برای ساختن** and the subtitle remains **دوره جامع کارآفرینی**.

## Source and treatment

- `public/brand/logo.svg` is the canonical editable vector. Its two paths and sun are real vector geometry, with no embedded bitmap, external fonts, scripts, or network resources. Use this file in the interface.
- `design/brand/approved-concept.png` preserves the owner's approved image outside the public directory. SHA-256: `996231585abe88d51c0cb405745e771f8b46c8416fd8f23799bd68de80a55664`.
- The vector follows that image's silhouette. Small generated edge artifacts and uneven fills were normalized for reliable small-size export. The source colors were sampled as teal **#106A64** and gold **#F0A537**.
- The master has approximately 7% clear space on each side. Do not mirror the artwork in RTL layouts, distort it, recolor it with a CSS filter, or crop off the sun. The site uses a pale backing in dark mode to preserve the same approved colors.

## Files and intended use

All public paths below are relative to the website root.

| Files | Dimensions | Purpose |
| --- | --- | --- |
| `/brand/logo.svg` | Scalable; square viewBox | Header, footer, and other interface branding; transparent background |
| `/brand/logo-{64,128,256,512,1024}.png` | Five corresponding square sizes | Transparent lossless raster exports |
| `/brand/logo-{64,128,256,512,1024}.webp` | Five corresponding square sizes | Smaller lossless transparent raster exports |
| `/favicon.svg` | Scalable | Modern browser tab icon with pale backing, visible on light and dark browser chrome |
| `/favicon.ico` | 16, 32, and 48 px frames | Browser compatibility icon |
| `/icons/favicon-16.png`, `/icons/favicon-32.png` | 16 × 16, 32 × 32 | Explicit PNG favicon fallbacks |
| `/apple-touch-icon.png` | 180 × 180 | Opaque iOS/iPadOS home-screen icon; the OS applies its corner treatment |
| `/icons/hope-192.png`, `/icons/hope-512.png` | 192 × 192, 512 × 512 | Opaque standard PWA icons with purpose `any` |
| `/icons/hope-maskable-192.png`, `/icons/hope-maskable-512.png` | 192 × 192, 512 × 512 | Opaque PWA icons with purpose `maskable`; additional clear space protects every part of the mark inside the centered 80%-diameter safe circle |
| `/icons/icon-192.png`, `/icons/icon-512.png` | 192 × 192, 512 × 512 | Updated compatibility assets for older installed manifests; the former remains standard and the latter remains maskable, matching their original declared purposes |
| `/brand/social-card.png` | 1200 × 630 | Open Graph and Twitter/X link preview, with correctly shaped Persian Vazirmatn text |

The manifest uses the new `hope-*` URLs so an installed client can distinguish the new icons from previously cached ones. The old icon paths remain useful for older manifests. Ordinary and maskable images are separate files because their visible artwork requires different padding. Updating an installed home-screen icon is ultimately controlled by the browser/operating system.

## Regeneration

With the project's normal dependencies installed:

```bash
node scripts/generate-brand-assets.mjs
```

The script reads the canonical SVG and exports all derived formats. It uses `sharp`, installed with the project's Next.js image dependencies, and the project's locally hosted Ganjnameh WOFF2. Sharp's Pango renderer handles Persian shaping for the social card; it does not need a browser, a network font, or an image-generation service. `--skip-social` can be used to export only the logo and icon variants.

The existing approved social image remains unchanged until deliberately regenerated and visually reviewed. Review the regenerated social image if wording or font dependencies change. After changing the source vector, also inspect its small favicon sizes and check the colored bounds of both maskable icons against the central safe circle. The compatibility 512 px icon must remain the maskable export.
