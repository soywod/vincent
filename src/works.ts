import { type Library, listVideos, toWorks, unplayable } from './bunny'

export type { Work } from './bunny'

/**
 * Bunny Stream library holding the videos: it encodes them and serves
 * posters, previews and full videos from its pull zone. The site lists
 * it once per build, so a new upload shows after the next deployment.
 */
const library: Library = {
  id: '836794',
  cdn: 'https://vz-80112ad7-908.b-cdn.net',
}

/**
 * Read-only API key of the library, from the environment or a .env
 * file. Without it the site is built without videos, which suits work
 * on the rest of the page; the deployment refuses to run without it.
 */
const key = process.env.BUNNY_STREAM_API_KEY || import.meta.env.BUNNY_STREAM_API_KEY

async function load() {
  if (!key) {
    console.warn('BUNNY_STREAM_API_KEY is not set: the site has no videos.')
    return []
  }

  const videos = await listVideos(library, key)
  for (const video of videos) {
    const reason = unplayable(video)
    if (reason) console.warn(`Video left out (${reason}): ${video.title}`)
  }
  return toWorks(videos, library)
}

export const works = await load()

/** Reels and shorts, shown first in a scrolling carousel. */
export const reels = works.filter((work) => work.portrait)

/** 16:9 videos, shown in the grid below the carousel. */
export const landscapes = works.filter((work) => !work.portrait)
