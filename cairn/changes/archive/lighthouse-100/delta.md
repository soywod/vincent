---
cairn: delta
change: lighthouse-100
---

## MODIFIED Requirements

### Requirement: Files of a card
Poster from the resized copies of the Bunny thumbnail (see Poster files) instead of the thumbnail itself.

## ADDED Requirements

### Requirement: Poster files
The build downloads each thumbnail and writes it as WebP at five widths, offered through `srcset`; a failed download fails the build.
