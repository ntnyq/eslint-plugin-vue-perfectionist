/**
 * Exceptions to type inference checks for `useTemplateRef`.
 */
export interface PreferUseTemplateRefInferenceOptions {
  /**
   * Template ref keys allowed to retain explicit type arguments.
   * Exact, case-sensitive matches.
   * @default []
   */
  ignoreRefs?: string[]
}

/**
 * Diagnostic message IDs for `prefer-use-template-ref-inference`.
 */
export type PreferUseTemplateRefInferenceMessageId = 'unexpectedTypeArguments'
