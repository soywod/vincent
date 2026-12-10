import type { APIRoute, GetStaticPaths } from 'astro'
import { poster, posterFile, posterWidths } from '../../posters'
import { type Work, works } from '../../works'

// Card posters at every width of their srcset (src/posters.ts).

export const getStaticPaths = (() =>
  works.flatMap((work) =>
    posterWidths(work).map((width) => ({
      params: { file: posterFile(work, width) },
      props: { work, width },
    })),
  )) satisfies GetStaticPaths

export const GET: APIRoute<{ work: Work; width: number }> = async ({
  props,
}) =>
  new Response(await poster(props.work, props.width), {
    headers: { 'content-type': 'image/webp' },
  })
