// Videos of the Bunny Stream library, read at build time. Kept free of
// imports so that scripts/bunny.test.mjs can load it with plain Node.

/** The fields of a Bunny Stream video object the site reads. */
export type BunnyVideo = {
  guid: string
  title: string
  /** ISO 8601, without a time zone: UTC. */
  dateUploaded: string
  /** Seconds. */
  length: number
  width: number
  height: number
  /** 4 once encoding has finished. */
  status: number
  /** Comma-separated, e.g. "360p,720p,1080p". */
  availableResolutions?: string | null
  thumbnailFileName?: string | null
  hasMP4Fallback: boolean
}

export type Library = {
  id: string
  /** Pull zone of the library, e.g. https://vz-xxxx.b-cdn.net. */
  cdn: string
}

export type Work = {
  id: string
  /** Bunny title, without the file extension uploads may leave. */
  title: string
  /** ISO 8601 upload date, orders the list: most recent first. */
  date: string
  width: number
  height: number
  /** Seconds. */
  duration: number
  /** Portrait video (reel, short), shown in the carousel. */
  portrait: boolean
  poster: string
  /** Lowest MP4 rendition, from 360p up: muted card preview. */
  preview: string
  /** Highest MP4 rendition, Bunny caps them at 1080p. */
  full: string
  /** Bunny player page (adaptive streaming), opened in the dialog. */
  player: string
}

const FINISHED = 4
const PAGE_SIZE = 1000

/** Every video of the library, page after page. */
export async function listVideos(
  library: Library,
  key: string,
  fetchImpl: typeof fetch = fetch,
): Promise<BunnyVideo[]> {
  const videos: BunnyVideo[] = []

  for (let page = 1; ; page++) {
    const url = `https://video.bunnycdn.com/library/${library.id}/videos?page=${page}&itemsPerPage=${PAGE_SIZE}&orderBy=date`
    const response = await fetchImpl(url, {
      headers: { AccessKey: key, accept: 'application/json' },
    })
    if (!response.ok) {
      throw new Error(
        `Bunny Stream: ${response.status} ${response.statusText} on ${url}`,
      )
    }

    const body = (await response.json()) as {
      items: BunnyVideo[] | null
      totalItems: number
    }
    const items = body.items ?? []
    videos.push(...items)
    if (items.length < PAGE_SIZE || videos.length >= body.totalItems) {
      return videos
    }
  }
}

/** Heights of the encoded renditions, smallest first. */
function resolutions(video: BunnyVideo): number[] {
  return (video.availableResolutions ?? '')
    .split(',')
    .map((resolution) => Number.parseInt(resolution, 10))
    .filter((height) => height > 0)
    .toSorted((a, b) => a - b)
}

/**
 * Why a video cannot be shown yet, or undefined when it can: the site
 * plays the MP4 renditions, which only exist once encoding is over and
 * with "MP4 fallback" enabled in the library.
 */
export function unplayable(video: BunnyVideo): string | undefined {
  if (video.status !== FINISHED) return 'still encoding'
  if (!video.hasMP4Fallback || resolutions(video).length === 0) {
    return 'no MP4 fallback'
  }
  return undefined
}

/** Playable videos as cards, most recent first. */
export function toWorks(videos: BunnyVideo[], library: Library): Work[] {
  return videos
    .filter((video) => !unplayable(video))
    .map((video) => {
      const base = `${library.cdn}/${video.guid}`
      const heights = resolutions(video)
      const upTo1080 = heights.filter((height) => height <= 1080)
      const full = upTo1080.at(-1) ?? heights[0]
      const preview = heights.find((height) => height >= 360) ?? heights[0]

      return {
        id: video.guid,
        title: video.title.replace(/\.(mp4|mov|m4v|mkv|webm|avi)$/i, ''),
        // Bunny leaves out the zone of what is UTC.
        date: /(Z|[+-]\d\d:?\d\d)$/.test(video.dateUploaded)
          ? video.dateUploaded
          : `${video.dateUploaded}Z`,
        width: video.width,
        height: video.height,
        duration: video.length,
        portrait: video.height > video.width,
        poster: `${base}/${video.thumbnailFileName || 'thumbnail.jpg'}`,
        preview: `${base}/play_${preview}p.mp4`,
        full: `${base}/play_${full}p.mp4`,
        player: `https://player.mediadelivery.net/embed/${library.id}/${video.guid}`,
      }
    })
    .toSorted(
      (a, b) =>
        Date.parse(b.date) - Date.parse(a.date) ||
        a.title.localeCompare(b.title, 'fr'),
    )
}
