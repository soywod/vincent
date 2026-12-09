/**
 * Site-wide identity and copy.
 *
 * Values written in [brackets] are placeholders waiting for the
 * client's real data. The build prints the ones still left in the
 * pages, so none of them can ship unnoticed.
 */

export type ContactLink = {
  label: string
  value: string
  href: string
  /** Opens in a new tab (social profiles), unlike tel: and mailto:. */
  external?: boolean
}

/**
 * Photo of the hero, cropped to 4:5 and exported in public/ as
 * {name}-{width}.avif and {name}-{width}.jpg for each width (see the
 * README). Width and height give the ratio of the files.
 */
const portrait = {
  name: 'portrait',
  widths: [320, 480, 640, 960],
  width: 960,
  height: 1200,
}

const contact: ContactLink[] = [
  {
    label: 'Téléphone',
    value: '+33 7 60 69 78 14',
    href: 'tel:+33760697814',
  },
  {
    label: 'Email',
    value: 'vincent.douin@icloud.com',
    href: 'mailto:vincent.douin@icloud.com',
  },
  {
    label: 'Instagram',
    value: '@vince_files',
    href: 'https://www.instagram.com/vince_files/',
    external: true,
  },
]

export const site = {
  firstName: 'Vincent',
  lastName: 'Douin',
  job: 'Monteur vidéo & motion designer',
  title: 'Vincent Douin · Monteur vidéo & motion designer',
  /** Plain and emphasised parts in turn: odd indexes are emphasised. */
  tagline: [
    'Nous travaillerons vos ',
    'visuels',
    ' avec pour ',
    'objectif',
    ' de vous apporter les meilleurs ',
    'résultats',
    '.',
  ],
  portrait,
  contact,
  legal: {
    /** Shown in the footer and the legal page once set. */
    siret: null as string | null,
    host: 'GitHub Pages, service de GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.',
  },
}

/** Root of the site, with its trailing slash (Astro's `base`). */
export const homePath = import.meta.env.BASE_URL.replace(/\/*$/, '/')

/** URL of the legal notice page (src/pages/mentions-legales.astro). */
export const legalPath = `${homePath}mentions-legales/`

export const fullName = `${site.firstName} ${site.lastName}`

export const tagline = site.tagline.join('')

export const description = `${fullName}, monteur vidéo et motion designer freelance. ${tagline}`
