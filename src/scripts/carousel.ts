// Reels carousel (src/components/Works.astro): endless scrolling, arrows
// and swipes.
//
// Without this script the carousel is a plain row that scrolls sideways.
// Here, when the cards overflow the row, they are repeated until one
// copy can slide out while the next fills the row, and the track slides
// from right to left in a loop, paused while the carousel or its arrows
// are hovered, while a card is focused and while the player is open.
// The arrows move it by one card, and it follows a finger (or a mouse)
// dragged across it, then glides on and slows down once released. The
// copies are hidden from assistive technologies and from keyboard
// navigation.
//
// With reduced motion nothing moves by itself: the arrows scroll the
// plain row by one card, and swipes are the browser's own.
//
// It runs before src/scripts/previews.ts and src/scripts/player.ts, so
// the copies get the same previews and the same player as the cards.

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const wrap = document.querySelector<HTMLElement>('.reels-wrap')
const carousel = wrap?.querySelector<HTMLElement>('.reels')
const track = carousel?.querySelector<HTMLElement>('.reels__track')
const arrows = [
  ...(wrap?.querySelectorAll<HTMLButtonElement>('.reels__arrow') ?? []),
]

/** About 40 px per second, whatever the number of reels. */
const SPEED = 40
/** Auto-scroll waits this long after an arrow or a swipe. */
const IDLE = 3000
/**
 * How long a swipe glides on after release: the time constant of its
 * slowdown, in ms. Lower stops sooner.
 */
const GLIDE = 250

if (carousel && track) {
  const cards = [...track.children] as HTMLElement[]
  // The track is as wide as its cards, trailing margins included.
  const setWidth = track.offsetWidth
  const step = () => setWidth / cards.length

  // A few reels that fit the row stay still, without arrows.
  if (cards.length > 0 && setWidth > carousel.clientWidth) {
    for (const arrow of arrows) arrow.hidden = false

    if (reducedMotion.matches) {
      for (const arrow of arrows) {
        arrow.addEventListener('click', () => {
          const sign = arrow.dataset.direction === 'next' ? 1 : -1
          carousel.scrollBy({ left: sign * step() })
        })
      }
    } else {
      loop(carousel, track, cards, setWidth, step)
    }
  }
}

function loop(
  carousel: HTMLElement,
  track: HTMLElement,
  cards: HTMLElement[],
  setWidth: number,
  step: () => number,
) {
  // Enough copies for the widest window this screen can show.
  const widest = Math.max(screen.width, innerWidth)
  const copies = Math.min(Math.ceil(widest / setWidth) + 1, 12)

  for (let copy = 1; copy < copies; copy++) {
    for (const card of cards) {
      const clone = card.cloneNode(true) as HTMLElement
      clone.setAttribute('aria-hidden', 'true')
      clone.tabIndex = -1
      track.append(clone)
    }
  }
  carousel.dataset.loop = ''

  // Position of the track, positive to the right, never wrapped: the
  // track shows it modulo one copy, starting one copy to the left.
  let offset = 0
  let hovered = false
  let focused = false
  let idleUntil = 0
  let glide: { from: number; to: number; start: number } | null = null
  let drag: { x: number; offset: number; moved: boolean } | null = null
  // Recent pointer positions of a drag, to measure its speed on release.
  let samples: { time: number; offset: number }[] = []
  /** Speed left by a swipe, in px per ms, fading out. */
  let momentum = 0
  let visible = false
  let last = 0

  const render = () => {
    const shift = ((offset % setWidth) + setWidth) % setWidth
    track.style.translate = `${shift - setWidth}px 0`
  }
  render()

  const frame = (now: number) => {
    const elapsed = Math.min(now - (last || now), 100)
    last = now

    if (glide) {
      const progress = Math.min((now - glide.start) / 450, 1)
      const eased = 1 - (1 - progress) ** 3
      offset = glide.from + (glide.to - glide.from) * eased
      if (progress === 1) glide = null
    } else if (momentum) {
      offset += momentum * elapsed
      momentum *= Math.exp(-elapsed / GLIDE)
      if (Math.abs(momentum) < 0.02) {
        momentum = 0
        idleUntil = now + IDLE
      }
    } else if (
      !drag &&
      !hovered &&
      !focused &&
      now > idleUntil &&
      !document.querySelector('dialog[open]')
    ) {
      offset -= (SPEED * elapsed) / 1000
    }

    render()
    if (visible) requestAnimationFrame(frame)
  }

  // Only runs while the carousel is on screen.
  new IntersectionObserver(([entry]) => {
    const wasVisible = visible
    visible = entry.isIntersecting
    if (visible && !wasVisible) {
      last = 0
      requestAnimationFrame(frame)
    }
  }).observe(carousel)

  for (const arrow of arrows) {
    arrow.addEventListener('click', () => {
      // "Next" brings in the cards on the right: the track moves left.
      const sign = arrow.dataset.direction === 'next' ? -1 : 1
      const from = offset
      const to = (glide?.to ?? offset) + sign * step()
      glide = { from, to, start: performance.now() }
      idleUntil = performance.now() + IDLE
    })
  }

  // The arrows count as part of the carousel.
  const hoverZone = carousel.closest<HTMLElement>('.reels-wrap') ?? carousel
  hoverZone.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') hovered = true
  })
  hoverZone.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') hovered = false
  })
  carousel.addEventListener('focusin', () => (focused = true))
  carousel.addEventListener('focusout', () => (focused = false))

  // Swipes: horizontal moves drag the track, vertical ones scroll the
  // page (touch-action in src/components/Works.css).
  carousel.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return
    glide = null
    momentum = 0
    drag = { x: event.clientX, offset, moved: false }
    samples = []
  })
  carousel.addEventListener('pointermove', (event) => {
    if (!drag) return
    const dx = event.clientX - drag.x
    if (!drag.moved && Math.abs(dx) > 6) {
      drag.moved = true
      carousel.setPointerCapture(event.pointerId)
      carousel.dataset.dragging = ''
    }
    if (!drag.moved) return
    offset = drag.offset + dx
    const time = performance.now()
    samples = [
      ...samples.filter((sample) => time - sample.time < 100),
      { time, offset },
    ]
  })
  const release = () => {
    if (drag?.moved) {
      idleUntil = performance.now() + IDLE
      // Carries on at the speed of the last 100 ms, then slows down.
      const [first] = samples
      const time = performance.now()
      if (first && time - first.time > 0 && time - first.time < 150) {
        const speed = (offset - first.offset) / (time - first.time)
        if (Math.abs(speed) > 0.1) {
          momentum = Math.max(-4, Math.min(4, speed))
        }
      }
    }
    delete carousel.dataset.dragging
    // Kept until the click that ends a drag has been swallowed.
    setTimeout(() => (drag = null))
  }
  carousel.addEventListener('pointerup', release)
  carousel.addEventListener('pointercancel', release)

  // A drag is not a click: the card under the pointer stays closed.
  carousel.addEventListener(
    'click',
    (event) => {
      if (!drag?.moved) return
      event.preventDefault()
      event.stopPropagation()
    },
    true,
  )
  // Links and images would otherwise start the browser's drag and drop.
  carousel.addEventListener('dragstart', (event) => event.preventDefault())
}
