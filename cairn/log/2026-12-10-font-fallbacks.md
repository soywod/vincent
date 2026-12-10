---
cairn: log
change: font-fallbacks
landed: 2026-12-10
---

# Fallback fonts scaled to the web fonts

Text set before Archivo and Instrument Serif load now takes the same width as with them (src/styles/fallbacks.css, `size-adjust` per font width), so the swap no longer moves the page: the legal page lost a 0.126 CLS on desktop. No capability moved.
