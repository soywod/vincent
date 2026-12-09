// Smooth unfolding of the contact details (src/components/Contact.astro).
//
// A <details> opens and closes at once, and CSS can only animate its
// height in some browsers. Here the list grows from nothing to its
// height (and back) while fading, so what follows is pushed down
// smoothly. Without scripting, or with reduced motion, it just toggles.

// A module, so its names stay its own.
export {}

const DURATION = 450
const EASING = 'cubic-bezier(0.2, 0.7, 0.2, 1)'

const details = document.querySelector<HTMLDetailsElement>('.contact__details')
const summary = details?.querySelector<HTMLElement>('summary')
const list = details?.querySelector<HTMLElement>('.contact__list')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

if (details && summary && list) {
  let animation: Animation | null = null

  summary.addEventListener('click', (event) => {
    if (reducedMotion.matches) return
    event.preventDefault()

    const closed = { height: '0px', marginTop: '0px', opacity: '0' }
    const wasOpen = details.open
    const closing = details.dataset.closing !== undefined
    // An interrupted animation resumes from where it is.
    const style = getComputedStyle(list)
    const start = wasOpen
      ? {
          height: `${list.offsetHeight}px`,
          marginTop: style.marginTop,
          opacity: style.opacity,
        }
      : closed
    animation?.cancel()
    delete details.dataset.closing
    details.open = true

    if (!wasOpen || closing) {
      // The open state, measured with no animation applied.
      const end = {
        height: `${list.offsetHeight}px`,
        marginTop: getComputedStyle(list).marginTop,
        opacity: '1',
      }
      animation = list.animate([start, end], {
        duration: DURATION,
        easing: EASING,
      })
    } else {
      details.dataset.closing = ''
      animation = list.animate([start, closed], {
        duration: DURATION,
        easing: EASING,
        fill: 'forwards',
      })
      animation.onfinish = () => {
        details.open = false
        delete details.dataset.closing
        animation?.cancel()
        animation = null
      }
    }
    list.style.overflow = 'hidden'
    animation.addEventListener('finish', () => {
      list.style.overflow = ''
    })
  })
}
