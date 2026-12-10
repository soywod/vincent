---
cairn: change
id: lighthouse-100
status: landed
created: 2026-12-10
---

# Lighthouse 100 on mobile and desktop

## Why

Lighthouse scored the home page 86 on mobile and 98 on desktop, every other category at 100 and the legal page at 100 everywhere. The only failing audit was Largest Contentful Paint (4.2 s on mobile), whose element is a reel poster: a full-size Bunny thumbnail (2160×3840, 90 to 300 kB, the pull zone does not resize) shown at 180 CSS pixels, held at opacity 0 by the scroll reveal of the carousel until src/scripts/reveal.ts runs, behind two render-blocking stylesheets.

## What

- Posters: the build downloads each Bunny thumbnail once and writes it as WebP at five widths under posters/ (src/posters.ts, src/pages/posters/[file].ts, `sharp` now a direct dependency), offered through `srcset` and `sizes`; the dialog backdrop uses the widest. A reel poster drops to 8 to 25 kB.
- The reels carousel loses its scroll reveal and gets no entrance animation: any animation, even a translate-only one, delays its first paint and costs the mobile score a point.
- Stylesheets are inlined in each page (`build.inlineStylesheets: 'always'`, about 7 kB).
- Measured with Lighthouse 13.8 against `astro preview`, three runs: 100 in every category on both pages, mobile and desktop; LCP 1.4 s on mobile, 0.4 s on desktop.
