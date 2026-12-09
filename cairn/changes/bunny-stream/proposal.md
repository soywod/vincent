---
cairn: change
id: bunny-stream
status: active
created: 2026-12-09
---

# Serve the videos from Bunny Stream

## Why

Vincent created a Bunny Stream library (id 836794, pull zone vz-80112ad7-908.b-cdn.net) that encodes his uploads and serves thumbnails, previews and MP4 renditions. The local pipeline (scripts/encode-videos.sh with ffmpeg, scripts/sync-media.sh with rclone, posters and previews committed under public/media/, src/data/media.json, full videos on Cloudflare R2) only duplicated that work and needed a commit for every new video. It replaces cairn/changes/auto-media-sync.

## What

- The build lists the library through the Bunny API with the read-only key `BUNNY_STREAM_API_KEY` (.env locally, Actions secret on GitHub) and renders one card per finished video that has MP4 fallback files (src/bunny.ts, src/works.ts).
- Poster: the Bunny thumbnail. Preview: the smallest MP4 rendition from 360p up. Full video: the Bunny player (adaptive HLS, its own controls) in an iframe inside the existing dialog, tested on 2026-12-09; the largest MP4 rendition up to 1080p stays the link target without scripting. The player reports playback metrics and views to Bunny, which the legal page now states.
- Ordering by Bunny upload date; title is the Bunny title less a file extension.
- .github/workflows/pages.yml also runs every hour, so an upload shows within the hour without a commit, and refuses to run without the key.
- Removed: both scripts, public/media/, src/data/media.json, `PUBLIC_MEDIA_URL`, the R2 integration of astro.config.ts, ffmpeg and rclone from the dev shell.
- The legal page now says that videos are served by Bunny Stream, which receives the visitor's IP address.
