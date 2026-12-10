import { homePath } from './content'
import type { Work } from './works'

// Bunny thumbnails are full-size JPEGs (2160×3840 for a reel, 100 to
// 300 kB) and the pull zone does not resize: the build downloads each
// one and writes it as WebP at the widths below, so the first screen
// loads a few kilobytes per card (src/pages/posters/[file].ts).

/**
 * Widths of the poster files: reels are 180 to 240 CSS pixels wide in
 * the carousel, landscape cards 360 to about 760 in the grid (see
 * src/components/Works.css), and the player dialog shows the largest.
 */
export const posterWidths = (work: Work): number[] =>
  work.portrait ? [180, 270, 360, 480, 720] : [360, 540, 720, 1080, 1440]

/** Rendered width of a card, as the `sizes` of its poster. */
export const posterSizes = (work: Work): string =>
  work.portrait
    ? '(max-width: 1058px) 180px, (max-width: 1411px) 17vw, 240px'
    : '(max-width: 820px) 92vw, (max-width: 1225px) 46vw, 440px'

export const posterFile = (work: Work, width: number): string =>
  `${work.id}-${width}.webp`

export const posterUrl = (work: Work, width: number): string =>
  `${homePath}posters/${posterFile(work, width)}`

export const posterSrcset = (work: Work): string =>
  posterWidths(work)
    .map((width) => `${posterUrl(work, width)} ${width}w`)
    .join(', ')

const sources = new Map<string, Promise<Buffer>>()

/** The Bunny thumbnail, downloaded once per build. */
function source(work: Work): Promise<Buffer> {
  let pending = sources.get(work.id)
  if (!pending) {
    pending = (async () => {
      // The pull zone refuses requests without a Referer.
      const response = await fetch(work.poster, {
        headers: { referer: import.meta.env.SITE ?? 'http://localhost/' },
      })
      if (!response.ok) {
        throw new Error(
          `Bunny Stream: ${response.status} ${response.statusText} on ${work.poster}`,
        )
      }
      return Buffer.from(await response.arrayBuffer())
    })()
    sources.set(work.id, pending)
  }
  return pending
}

/** The poster of a card at the given width, as WebP. */
export async function poster(
  work: Work,
  width: number,
): Promise<Uint8Array<ArrayBuffer>> {
  // Loaded on first use: a build without videos never needs it.
  const { default: sharp } = await import('sharp')
  const image = await sharp(await source(work))
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 72 })
    .toBuffer()
  return new Uint8Array(image)
}
