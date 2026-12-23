import type { CallbackTargetOptions } from '../callback.ts'

/**
 * Line limit and counting rules for selected callbacks.
 */
export interface MaxLinesPerCallbackOptions extends CallbackTargetOptions {
  /**
   * Maximum physical lines per inline callback, including its signature and
   * braces.
   * @default 20
   */
  max?: number
  /**
   * Exclude whitespace-only lines.
   * @default false
   */
  skipBlankLines?: boolean
  /**
   * Exclude lines containing only comments and whitespace.
   * @default false
   */
  skipComments?: boolean
}

/**
 * Diagnostic message IDs for `max-lines-per-callback`.
 */
export type MaxLinesPerCallbackMessageId = 'exceededMaxLines'
