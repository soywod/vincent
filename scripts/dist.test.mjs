// Checks the built site (run `npm run build` first): what crawlers and
// visitors without scripting receive must already be complete.

import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')

// Path of the site under its domain (SITE_URL=https://user.github.io/repo
// serves it under /repo/): links carry it, dist/ does not.
const base = new URL(
  process.env.SITE_URL ?? 'http://localhost/',
).pathname.replace(/\/*$/, '/')
const inDist = (href) => join(dist, href.slice(base.length))

// A file of a Bunny Stream video: pull zone, then the video id.
const bunnyFile = /^https:\/\/[\w-]+\.b-cdn\.net\/([0-9a-f-]{36})\//

/** The video cards of a page, as rendered (before the carousel clones). */
const cardsOf = (html) =>
  [...html.matchAll(/<a [^>]*class="work\b.*?<\/a>/gs)].map(([card]) => {
    const attribute = (pattern) => card.match(pattern)?.[1] ?? ''
    return {
      title: attribute(/data-title="([^"]*)"/),
      href: attribute(/href="([^"]*)"/),
      ratio: Number(attribute(/data-ratio="([^"]*)"/)),
      poster: attribute(/<img[^>]*\ssrc="([^"]*)"/),
      srcset: attribute(/<img[^>]*\ssrcset="([^"]*)"/),
      dialogPoster: attribute(/data-poster="([^"]*)"/),
      preview: attribute(/data-src="([^"]*)"/),
    }
  })

const read = (path) => readFile(join(dist, path), 'utf8')

test('home page is rendered with its content', async () => {
  const html = await read('index.html')

  assert.match(html, /<html lang="fr">/)
  assert.match(html, /<h1[^>]*>.*Vincent.*Douin.*<\/h1>/s)
  assert.match(html, /vos <strong[^>]*>visuels<\/strong> avec pour/)
  assert.match(html, /Me contacter/)
})

test('home page head describes the page', async () => {
  const html = await read('index.html')

  assert.match(html, /<title>Vincent Douin · [^<]+<\/title>/)
  assert.match(html, /<meta name="description" content="[^"]{50,}"/)
  assert.match(html, /<link rel="preload"[^>]+as="font"/)

  const [, json] = html.match(
    /<script type="application\/ld\+json">(.+?)<\/script>/s,
  )
  const data = JSON.parse(json)
  assert.equal(data['@type'], 'Person')
  assert.equal(data.name, 'Vincent Douin')
})

test('link previews get a title, a description and an image', async () => {
  const html = await read('index.html')
  const meta = (property) =>
    html.match(new RegExp(`<meta (?:property|name)="${property}" content="([^"]*)"`))?.[1]

  assert.ok(meta('og:title'))
  assert.ok(meta('og:description'))
  assert.ok(meta('twitter:card'))
  for (const icon of ['favicon.svg', 'favicon-32.png', 'apple-touch-icon.png']) {
    await access(join(dist, icon))
  }

  // Previews need absolute addresses, so only with SITE_URL.
  if (process.env.SITE_URL) {
    const image = meta('og:image')
    assert.ok(image?.startsWith(process.env.SITE_URL), `og:image is ${image}`)
    await access(inDist(new URL(image).pathname))
    assert.equal(meta('twitter:card'), 'summary_large_image')
  }
})

test('preloaded fonts exist', async () => {
  const html = await read('index.html')
  const preloads = [
    ...html.matchAll(/<link rel="preload" href="([^"]+)" as="font"/g),
  ]

  assert.equal(preloads.length, 2)
  for (const [, href] of preloads) await access(inDist(href))
})

test('contact details are in the markup, not behind scripting', async () => {
  const html = await read('index.html')

  assert.match(html, /<details[^>]*>.*href="tel:[^"]+".*<\/details>/s)
  assert.match(html, /href="mailto:[^"]+"/)
})

test('every video is served by Bunny Stream', async () => {
  const cards = cardsOf(await read('index.html'))

  // Without the key the site is built without videos (src/works.ts).
  if (process.env.BUNNY_STREAM_API_KEY) {
    assert.ok(cards.length > 0, 'no video on the home page')
  }

  for (const { title, href, preview } of cards) {
    const [, video] = href.match(bunnyFile) ?? []
    assert.ok(video, `${title} links to ${href}`)
    assert.match(href, /\/play_\d+p\.mp4$/, `${title} links to ${href}`)
    assert.match(preview, /\/play_\d+p\.mp4$/, `${title} previews ${preview}`)
    assert.equal(preview.match(bunnyFile)?.[1], video, `${title} uses ${preview}`)
  }
})

test('posters are resized copies served by the site', async () => {
  const cards = cardsOf(await read('index.html'))

  for (const { title, href, poster, srcset, dialogPoster } of cards) {
    const [, video] = href.match(bunnyFile)
    const candidates = srcset.split(', ').map((candidate) => {
      const [url, width] = candidate.split(' ')
      return { url, width: Number.parseInt(width, 10) }
    })
    const widths = candidates.map((candidate) => candidate.width)

    assert.ok(candidates.length > 1, `${title} has srcset "${srcset}"`)
    assert.deepEqual(widths, widths.toSorted((a, b) => a - b))
    for (const { url, width } of candidates) {
      assert.equal(url, `${base}posters/${video}-${width}.webp`)
      await access(inDist(url))
    }
    const urls = candidates.map((candidate) => candidate.url)
    assert.ok(urls.includes(poster), `${title} shows ${poster}`)
    assert.equal(dialogPoster, urls.at(-1), `${title} dialog shows ${dialogPoster}`)
  }
})

test('reels are listed before landscape videos', async () => {
  const ratios = cardsOf(await read('index.html')).map((card) => card.ratio)
  const reels = ratios.filter((ratio) => ratio < 1)

  assert.deepEqual(ratios.slice(0, reels.length), reels)
})

test('no video is requested before interaction', async () => {
  const html = await read('index.html')

  // <video> elements are in the page, but without a source to fetch.
  assert.doesNotMatch(html, /<video\b[^>]*\ssrc=/)
  assert.doesNotMatch(html, /<video\b[^>]*\sautoplay/)
})

test('the page ships a few kilobytes of script, no framework runtime', async () => {
  const html = await read('index.html')
  let bytes = 0

  // Scripts are either inlined in the page or referenced from it.
  for (const [, attributes, body] of html.matchAll(
    /<script\b([^>]*)>(.*?)<\/script>/gs,
  )) {
    if (attributes.includes('application/ld+json')) continue
    const [, src] = attributes.match(/\ssrc="([^"]+)"/) ?? []
    bytes += src ? (await readFile(inDist(src), 'utf8')).length : body.length
  }

  assert.ok(bytes > 0, 'no script found: previews and reveals are missing')
  assert.ok(bytes < 10_000, `${bytes} bytes of script`)
})

test('legal page is rendered with its own title', async () => {
  const html = await read('mentions-legales/index.html')

  assert.match(html, /<title>Mentions légales · Vincent Douin<\/title>/)
  assert.match(html, /<h1[^>]*>.*Mentions.*légales.*<\/h1>/s)
  assert.match(html, /GitHub Pages/)
  assert.doesNotMatch(html, /application\/ld\+json/)
})

test('crawler files are written', async () => {
  assert.match(await read('robots.txt'), /User-agent: \*\nAllow: \//)
  assert.match(await read('llms.txt'), /^# Vincent Douin\n/)
})
