import type { CallbackTargetOptions } from '../callback.ts'

/**
 * Required function syntax and body style for inline callbacks.
 */
export interface CallbackStyleOptions extends CallbackTargetOptions {
  /**
   * Whether arrow callbacks may have expression bodies.
   * @default 'block'
   */
  bodyStyle?: 'any' | 'block'
  /**
   * Whether inline ordinary functions are accepted.
   * @default 'arrow'
   */
  functionStyle?: 'any' | 'arrow'
}

/**
 * Diagnostic message IDs for `callback-style`.
 */
export type CallbackStyleMessageId =
  | 'expectedArrowCallback'
  | 'expectedBlockBody'
  | 'expectedInlineCallback'
