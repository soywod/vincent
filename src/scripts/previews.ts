// Muted previews of the video cards (src/components/WorkCard.astro).
//
// With a mouse, a preview plays while its card is hovered or focused
// from the keyboard. Without a pointer to hover with, the grid card
// crossing the middle of the screen plays, and so do the reels entirely
// inside the viewport. A preview file is only requested the first time
// its card plays.

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const touchOnly = matchMedia('(hover: none)')

/** How often the reels entirely on screen are re-picked, in ms. */
const REPICK = 250

const cards = [...document.querySelectorAll<HTMLAnchorElement>('.work')]
const reels = document.querySelector<HTMLElement>('.reels')
// The carousel sits across the middle line all at once and keeps
// moving: on touch screens its reels follow their own rule, below.
const gridCards = cards.filter((card) => !card.closest('.reels'))
const videoOf = (card: HTMLElement) =>
  card.querySelector<HTMLVideoElement>('.work__video')
const barOf = (card: HTMLElement) =>
  card.querySelector<HTMLElement>('.work__progress span')

/** The one card previewed by hover, focus or the middle line. */
let active: HTMLAnchorElement | null = null
/** The reels entirely on screen, previewed on touch screens. */
const wholeReels = new Set<HTMLAnchorElement>()
let suspended = false
/** Re-evaluates what plays on touch devices, after a suspension. */
const rechecks: (() => void)[] = []

function play(card: HTMLAnchorElement) {
  card.dataset.active = ''

  const video = videoOf(card)
  if (!video) return
  if (!video.hasAttribute('src')) video.src = video.dataset.src ?? ''
  // Rejected when the card is left before playback starts.
  video.play().catch(() => {})
}

function halt(card: HTMLAnchorElement) {
  const video = videoOf(card)
  const bar = barOf(card)

  delete card.dataset.active
  if (video) {
    video.pause()
    if (video.hasAttribute('src')) video.currentTime = 0
    delete video.dataset.playing
  }
  if (bar) bar.style.scale = '0 1'
}

function stop(card: HTMLAnchorElement) {
  halt(card)
  if (active === card) active = null
}

function start(card: HTMLAnchorElement) {
  if (suspended || reducedMotion.matches || active === card) return
  if (active) stop(active)

  active = card
  play(card)
}

/** Stops previews while the full video plays, then lets them resume. */
export function suspendPreviews(value: boolean) {
  suspended = value
  if (value) {
    if (active) stop(active)
    for (const card of wholeReels) halt(card)
    wholeReels.clear()
  } else {
    for (const recheck of rechecks) recheck()
  }
}

for (const card of cards) {
  const video = videoOf(card)
  const bar = barOf(card)

  card.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') start(card)
  })
  card.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') stop(card)
  })
  card.addEventListener('focus', () => {
    if (card.matches(':focus-visible')) start(card)
  })
  card.addEventListener('blur', () => stop(card))

  // The preview fades in over the poster once frames are flowing.
  video?.addEventListener('playing', () => {
    if (card.hasAttribute('data-active')) video.dataset.playing = ''
  })
  video?.addEventListener('timeupdate', () => {
    if (bar && video.duration > 0) {
      bar.style.scale = `${video.currentTime / video.duration} 1`
    }
  })
}

const touchPreviews =
  touchOnly.matches &&
  !reducedMotion.matches &&
  'IntersectionObserver' in window

if (touchPreviews) {
  // The observer's root is squeezed into a horizontal line at
  // mid-viewport: a card intersects it while it crosses the middle.
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const card = entry.target as HTMLAnchorElement
        if (entry.isIntersecting) start(card)
        else if (active === card) stop(card)
      }
    },
    { rootMargin: '-50% 0px -50% 0px' },
  )

  // Observing again makes the observer report the current state.
  const recheck = () => {
    for (const card of gridCards) {
      observer.unobserve(card)
      observer.observe(card)
    }
  }
  rechecks.push(recheck)
  recheck()
}

if (touchPreviews && reels) {
  let onScreen = false
  let timer: ReturnType<typeof setInterval> | undefined

  // The reels (copies included) entirely inside the viewport play; the
  // others stop.
  const pick = () => {
    const width = document.documentElement.clientWidth
    const height = window.innerHeight
    const whole = new Set(
      onScreen && !suspended
        ? [...reels.querySelectorAll<HTMLAnchorElement>('.work')].filter(
            (card) => {
              const { top, right, bottom, left } = card.getBoundingClientRect()
              return left >= 0 && right <= width && top >= 0 && bottom <= height
            },
          )
        : [],
    )

    for (const card of wholeReels) {
      if (!whole.has(card)) {
        halt(card)
        wholeReels.delete(card)
      }
    }
    for (const card of whole) {
      if (!wholeReels.has(card)) {
        wholeReels.add(card)
        play(card)
      }
    }
  }

  // The carousel keeps moving and the page scrolls: re-pick while the
  // carousel is on screen only.
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    clearInterval(timer)
    if (onScreen) timer = setInterval(pick, REPICK)
    pick()
  }).observe(reels)

  rechecks.push(pick)
}
