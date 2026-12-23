/**
 * Permitted expression forms in the source of a `v-for` loop.
 */
export interface NoComplexVForSourceOptions {
  /**
   * Allow calls in the source, member receivers, and computed keys.
   * @default true
   * Call arguments and callback bodies are not checked.
   */
  allowCallExpression?: boolean
  /**
   * Allow primitive literals directly as the source.
   * @default true
   * Does not restrict literals in member receivers, keys, or call arguments.
   */
  allowLiteral?: boolean
}

/**
 * Diagnostic message IDs for `no-complex-v-for-source`.
 */
export type NoComplexVForSourceMessageId = 'unexpectedComplexSource'
