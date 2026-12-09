---
cairn: log
change: bucket-media-sync
landed: 2026-12-08
---

# Sync the site from the R2 bucket

Renaming a video in the bucket broke its link, since the site only knows the names in src/data/media.json. `npm run sync` (scripts/sync-media.sh, rclone added to the dev shell) now mirrors the bucket into .media-cache/ and runs scripts/encode-videos.sh on it, so the bucket is the list of videos. scripts/encode-videos.sh gained `SOURCES_ARE_REMOTE=1` (remote is the bucket name, unready files reported), removes assets of videos no longer in the source folder, and refuses an empty source folder. First step of cairn/changes/auto-media-sync, which keeps the CI version. New capability: media.
