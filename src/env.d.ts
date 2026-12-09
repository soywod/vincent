interface ImportMetaEnv {
  /**
   * Read-only API key of the Bunny Stream library, read at build time
   * only. See src/works.ts.
   */
  readonly BUNNY_STREAM_API_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
