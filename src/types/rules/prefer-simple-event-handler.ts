/**
 * Expression forms allowed in inline template event handlers.
 */
export interface PreferSimpleEventHandlerOptions {
  /**
   * Allow ternary expressions throughout the handler.
   * @default false
   */
  allowConditional?: boolean
  /**
   * Allow inline arrow and function expressions with simple bodies.
   * @default true
   */
  allowInlineFunctions?: boolean
  /**
   * Allow logical expressions and logical assignments.
   * @default false
   */
  allowLogical?: boolean
}

/**
 * Diagnostic message IDs for `prefer-simple-event-handler`.
 */
export type PreferSimpleEventHandlerMessageId =
  | 'expectedSingleOperation'
  | 'unexpectedConditional'
  | 'unexpectedInlineFunction'
  | 'unexpectedLogical'
  | 'unexpectedSequence'
  | 'unexpectedStatement'
