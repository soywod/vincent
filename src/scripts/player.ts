// Full video in the modal <dialog> of src/components/Works.astro, played
// by the Bunny Stream player (adaptive streaming, its own controls) in an
// iframe: focus trapping, Escape and the backdrop come from the platform.
// Without scripting, a card is a plain link to its MP4 file.

import { suspendPreviews } from './previews'

const dialog = document.querySelector<HTMLDialogElement>('dialog.player')
const frame = dialog?.querySelector<HTMLElement>('.player__video')
const title = dialog?.querySelector<HTMLElement>('.player__title')

if (dialog && frame && title) {
  for (const card of document.querySelectorAll<HTMLAnchorElement>('.work')) {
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

      const player = document.createElement('iframe')
      player.src = `${card.dataset.player}?autoplay=true&preload=true`
      player.title = card.dataset.title ?? ''
      player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
      player.allowFullscreen = true
      player.referrerPolicy = 'strict-origin-when-cross-origin'
      frame.replaceChildren(player)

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
    frame.replaceChildren()
    suspendPreviews(false)
  })
}
