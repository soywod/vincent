// Checks how the Bunny Stream library becomes the list of videos
// (src/bunny.ts), without network: Node strips the types itself.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { listVideos, toWorks } from '../src/bunny.ts'

const library = { id: '42', cdn: 'https://vz-test.b-cdn.net' }

/** A finished video with MP4 fallback, as the list endpoint returns it. */
const video = (fields) => ({
  guid: 'a',
  title: 'A',
  dateUploaded: '2026-01-01T10:00:00',
  length: 30,
  width: 1920,
  height: 1080,
  status: 4,
  availableResolutions: '240p,360p,720p,1080p,1440p',
  thumbnailFileName: 'thumbnail.jpg',
  hasMP4Fallback: true,
  ...fields,
})

test('a video links its poster and its MP4 renditions on the pull zone', () => {
  const [work] = toWorks([video({ thumbnailFileName: 'thumbnail_2.jpg' })], library)

  assert.equal(work.poster, 'https://vz-test.b-cdn.net/a/thumbnail_2.jpg')
  assert.equal(work.preview, 'https://vz-test.b-cdn.net/a/play_360p.mp4')
  assert.equal(work.full, 'https://vz-test.b-cdn.net/a/play_1080p.mp4')
})

test('a video encoded in one resolution uses it for both renditions', () => {
  const [work] = toWorks([video({ availableResolutions: '240p' })], library)

  assert.equal(work.preview, 'https://vz-test.b-cdn.net/a/play_240p.mp4')
  assert.equal(work.full, 'https://vz-test.b-cdn.net/a/play_240p.mp4')
})

test('unplayable videos are left out', () => {
  const works = toWorks(
    [
      video({ guid: 'encoding', status: 3 }),
      video({ guid: 'no-mp4', hasMP4Fallback: false }),
      video({ guid: 'no-resolution', availableResolutions: null }),
      video({ guid: 'ok' }),
    ],
    library,
  )

  assert.deepEqual(
    works.map((work) => work.id),
    ['ok'],
  )
})

test('videos are listed most recent first, then by title', () => {
  const works = toWorks(
    [
      video({ guid: 'old', dateUploaded: '2025-06-01T08:00:00' }),
      video({ guid: 'b', title: 'B', dateUploaded: '2026-03-01T08:00:00.5' }),
      video({ guid: 'a', title: 'A', dateUploaded: '2026-03-01T08:00:00.5' }),
      video({ guid: 'new', dateUploaded: '2026-11-30T23:59:59' }),
    ],
    library,
  )

  assert.deepEqual(
    works.map((work) => work.id),
    ['new', 'a', 'b', 'old'],
  )
  assert.equal(works[0].date, '2026-11-30T23:59:59Z')
})

test('titles lose the extension an upload may leave', () => {
  const [work] = toWorks([video({ title: 'Trailer podcast.MOV' })], library)

  assert.equal(work.title, 'Trailer podcast')
})

test('portrait videos are told apart', () => {
  const [work] = toWorks([video({ width: 1080, height: 1920 })], library)

  assert.equal(work.portrait, true)
})

test('the list is read page after page with the key', async () => {
  const requests = []
  const pages = [
    Array.from({ length: 1000 }, (_, i) => video({ guid: `p1-${i}` })),
    [video({ guid: 'p2' })],
  ]
  const fetchStub = async (url, init) => {
    requests.push({ url, key: init.headers.AccessKey })
    const items = pages[requests.length - 1]
    return Response.json({ items, totalItems: 1001 })
  }

  const videos = await listVideos(library, 'secret', fetchStub)

  assert.equal(videos.length, 1001)
  assert.deepEqual(
    requests.map(({ url }) => new URL(url).searchParams.get('page')),
    ['1', '2'],
  )
  assert.ok(requests.every(({ key }) => key === 'secret'))
  assert.match(requests[0].url, /^https:\/\/video\.bunnycdn\.com\/library\/42\/videos\?/)
})

test('a refused key fails the build instead of emptying the site', async () => {
  const fetchStub = async () =>
    new Response('', { status: 401, statusText: 'Unauthorized' })

  await assert.rejects(listVideos(library, 'wrong', fetchStub), /401/)
})
