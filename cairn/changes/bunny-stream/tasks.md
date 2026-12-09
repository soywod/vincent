---
cairn: tasks
change: bunny-stream
---

- [x] List the library at build time, filter and order the videos (src/bunny.ts, src/works.ts)
- [x] Cards and player on Bunny files, llms.txt links, legal page
- [x] Remove the encode and sync pipeline, R2 settings and media files
- [x] Workflow: key secret, hourly schedule, guard against a missing key
- [x] Unit tests without network (scripts/bunny.test.mjs), dist tests, README
- [x] Put the read-only key in .env and check a real build against the library (13 videos, all with MP4 fallback)
- [x] Bunny player in the dialog, checked in headless Chromium (HLS 360p then 1080p, autoplay with sound, no cookie)
- [x] Library settings: MP4 fallback enabled, no direct-access blocking
- [ ] Add the `BUNNY_STREAM_API_KEY` Actions secret
- [ ] Remove the R2 bucket once the site runs on Bunny
