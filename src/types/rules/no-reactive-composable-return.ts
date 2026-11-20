/**
 * Select the composables whose return values are checked.
 */
export interface NoReactiveComposableReturnOptions {
  /**
   * Regular expression matching function binding names. Defaults to ^use[A-Z].
   */
  functionPattern?: string
  /**
   * Exact function binding names to exclude. Empty excludes nothing.
   */
  ignoreNames?: string[]
}

export type NoReactiveComposableReturnMessageId = 'unexpectedReactiveReturn'
