---
cairn: change
id: font-fallbacks
status: landed
created: 2026-12-10
---

# Fallback fonts scaled to the web fonts

## Why

Once online, the legal page scored 96 on desktop: when Archivo arrived after the first paint, its title went from two lines (system font) to one and the section below moved up 87 px (CLS 0.126). The home page hero also grew 28 px on mobile in the system font.

## What

src/styles/fallbacks.css declares local fallback faces with `size-adjust` measured against Archivo at each width the site uses (62%, 75%, 100%) and against Instrument Serif italic: Arial and its metric clones, Roboto for Android, Times or Noto Serif for the italic. The font stacks of src/styles/base.css list them right after the web fonts. With either family, lines now wrap as with the web fonts: the remaining height differences are 1 to 6 px.
