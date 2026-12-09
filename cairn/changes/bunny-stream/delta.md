---
cairn: delta
change: bunny-stream
---

## ADDED Requirements

### Requirement: Playable videos only
Only finished videos with MP4 fallback files are shown; the build prints the others.

### Requirement: Files of a card
Poster from the Bunny thumbnail, preview from the smallest MP4 rendition from 360p up, largest up to 1080p as link target; the dialog plays the video in the Bunny player iframe.

### Requirement: Title and order
Bunny title less its extension, most recent upload first, portrait videos in the carousel.

### Requirement: Key and failures
No key: no videos and a warning. API error: failed build. Deployment refuses an empty key.

### Requirement: Refresh
Deployment on push, every hour and on demand.

## REMOVED Requirements

### Requirement: Source folder is the whole list

### Requirement: Empty source folder changes nothing

### Requirement: Bucket sync

### Requirement: Remote name in bucket mode
