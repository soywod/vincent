---
cairn: spec
capability: media
status: current
---

# Media

The videos shown on the site are those of the Bunny Stream library 836794, listed once per build by src/works.ts through the Bunny API (`GET https://video.bunnycdn.com/library/836794/videos`, header `AccessKey`) with the read-only key in `BUNNY_STREAM_API_KEY`, from the environment or a .env file. Previews and full videos are served by Bunny, from the library's pull zone https://vz-80112ad7-908.b-cdn.net and its player; posters are copies of its thumbnails made at build time: the repository holds no media.

### Requirement: Playable videos only
The site SHALL show a library video only once its encoding has finished (`status` 4) and it has MP4 fallback files (`hasMP4Fallback` and at least one entry in `availableResolutions`), and the build SHALL print each video it leaves out with the reason.

#### Scenario: Video still encoding
- GIVEN a video uploaded a minute before the build, at `status` 3
- WHEN the site is built
- THEN it has no card, and the build prints `Video left out (still encoding)` with its title

### Requirement: Files of a card
Each card SHALL use the poster files of its video (see Poster files), the smallest MP4 rendition from 360p up (else the smallest) as muted preview, and the largest MP4 rendition up to 1080p (else the smallest) as the link target, each named `play_{height}p.mp4`. Opening a card SHALL load the Bunny player `https://player.mediadelivery.net/embed/836794/{guid}?autoplay=true&preload=true` in an iframe inside the dialog, and closing the dialog SHALL remove the iframe.

### Requirement: Poster files
The build SHALL download each thumbnail `{cdn}/{guid}/{thumbnailFileName}` (`thumbnail.jpg` when empty), with a Referer since the pull zone refuses requests without one, and write it as WebP to `posters/{guid}-{width}.webp` at widths 180, 270, 360, 480 and 720 for a portrait video, 360, 540, 720, 1080 and 1440 otherwise. The card image SHALL offer them all through `srcset` and `sizes`, the dialog SHALL use the widest as backdrop, and a failed download SHALL fail the build.

### Requirement: Title and order
A card SHALL be titled with the Bunny title less a trailing video extension (`.mp4`, `.mov`, `.m4v`, `.mkv`, `.webm`, `.avi`, any case), and cards SHALL be ordered by upload date, most recent first, then by title. Portrait videos (taller than wide) SHALL go to the reels carousel, the others to the grid.

### Requirement: Key and failures
Without `BUNNY_STREAM_API_KEY`, the build SHALL print a warning and render the site without videos. With a key, any API error SHALL fail the build. The deployment workflow SHALL refuse to build when the key secret is empty.

#### Scenario: Key revoked
- GIVEN a revoked key in the `BUNNY_STREAM_API_KEY` secret
- WHEN the hourly deployment runs
- THEN the build fails on the 401 and the site already online stays as it is

### Requirement: Refresh
.github/workflows/pages.yml SHALL build and deploy on every push to `master`, every hour and on demand (`workflow_dispatch`), so that a library change shows within the hour without a commit.
