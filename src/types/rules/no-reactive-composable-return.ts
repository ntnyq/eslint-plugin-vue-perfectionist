/**
 * Select the composables whose return values are checked.
 */
export interface NoReactiveComposableReturnOptions {
  /**
   * Regular expression matching function binding names.
   * @default '^use[A-Z]'
   */
  functionPattern?: string
  /**
   * Exact function binding names to exclude. Empty excludes nothing.
   */
  ignoreNames?: string[]
}

/**
 * Diagnostic message IDs for `no-reactive-composable-return`.
 */
export type NoReactiveComposableReturnMessageId = 'unexpectedReactiveReturn'
