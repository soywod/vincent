// Full video in the modal <dialog> of src/components/Works.astro, played
// by the Bunny Stream player (adaptive streaming, its own controls) in an
// iframe: focus trapping, Escape and the backdrop come from the platform.
// Without scripting, a card is a plain link to its MP4 file.
//
// The player loads hidden behind the card's poster and a spinner, and
// fades in once its video is actually playing, as its player.js messages
// tell, so neither its blank page nor its play button flash by.

import { suspendPreviews } from './previews'

const PLAYER_ORIGIN = 'https://player.mediadelivery.net'
/** Shows the player anyway when it never plays (autoplay refused). */
const FALLBACK = 3000

const dialog = document.querySelector<HTMLDialogElement>('dialog.player')
const frame = dialog?.querySelector<HTMLElement>('.player__video')
const title = dialog?.querySelector<HTMLElement>('.player__title')

/** Tear-down of the player being loaded or played. */
let stop = () => {}

/** Opens the connection to the player as soon as a video may be wanted. */
let warmed = false
function warm() {
  if (warmed) return
  warmed = true
  const link = document.createElement('link')
  link.rel = 'preconnect'
  link.href = PLAYER_ORIGIN
  document.head.append(link)
}

function load(frame: HTMLElement, card: HTMLAnchorElement) {
  const player = document.createElement('iframe')
  player.src = `${card.dataset.player}?autoplay=true&preload=true`
  player.title = card.dataset.title ?? ''
  player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
  player.allowFullscreen = true
  player.referrerPolicy = 'strict-origin-when-cross-origin'

  const show = () => {
    frame.dataset.playing = ''
    removeEventListener('message', listen)
    clearTimeout(fallback)
  }

  // player.js protocol: once the player is ready, it reports playback
  // progress on request; the first time past zero means frames flow.
  const listen = (event: MessageEvent) => {
    if (event.source !== player.contentWindow) return
    let data = event.data
    try {
      if (typeof data === 'string') data = JSON.parse(data)
    } catch {
      return
    }
    if (data?.context !== 'player.js') return

    if (data.event === 'ready') {
      const request = {
        context: 'player.js',
        version: '0.0.11',
        method: 'addEventListener',
        value: 'timeupdate',
        // Without a listener id, Bunny ignores the request silently.
        listener: 'timeupdate',
      }
      player.contentWindow?.postMessage(JSON.stringify(request), event.origin)
    } else if (data.event === 'timeupdate' && data.value?.seconds > 0) {
      show()
    }
  }

  const fallback = setTimeout(show, FALLBACK)
  addEventListener('message', listen)
  frame.style.setProperty('--poster', `url("${card.dataset.poster}")`)
  delete frame.dataset.playing
  frame.replaceChildren(player)

  stop = () => {
    removeEventListener('message', listen)
    clearTimeout(fallback)
    frame.replaceChildren()
    delete frame.dataset.playing
  }
}

if (dialog && frame && title) {
  for (const card of document.querySelectorAll<HTMLAnchorElement>('.work')) {
    card.addEventListener('pointerenter', warm)
    card.addEventListener('focus', warm)
    card.addEventListener('touchstart', warm, { passive: true })

    card.addEventListener('click', (event) => {
      // Modified clicks keep their meaning (new tab, download).
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return
      }

      event.preventDefault()
      suspendPreviews(true)

      title.textContent = card.dataset.title ?? ''
      // Sizes the dialog to the video (src/components/VideoDialog.css).
      dialog.style.setProperty('--ratio', card.dataset.ratio ?? '')
      load(frame, card)

      dialog.showModal()
    })
  }

  // The backdrop belongs to the dialog element itself; its content is
  // wrapped, so a direct hit means "outside".
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close()
  })

  // Dropping the player stops playback and the download of what was not
  // watched.
  dialog.addEventListener('close', () => {
    stop()
    suspendPreviews(false)
  })
}
