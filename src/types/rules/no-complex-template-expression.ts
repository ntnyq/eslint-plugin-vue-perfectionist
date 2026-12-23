/**
 * Directive names without the `v-` prefix eligible for complexity checks.
 */
export type NoComplexTemplateExpressionDirective =
  | 'bind'
  | 'else-if'
  | 'html'
  | 'if'
  | 'memo'
  | 'model'
  | 'show'
  | 'text'

/**
 * Expression selection and complexity limits in Vue templates.
 */
export interface NoComplexTemplateExpressionOptions {
  /**
   * Check mustache interpolation expressions.
   * @default true
   */
  checkInterpolations?: boolean
  /**
   * Directive values to check. Replaces ['if', 'else-if', 'show', 'bind']; [] disables directive checks.
   */
  directives?: NoComplexTemplateExpressionDirective[]
  /**
   * Skip expressions referencing v-for or slot variables.
   * @default false
   */
  ignoreScopeReferences?: boolean
  /**
   * Maximum nested conditional expressions, including their tests.
   * @default 1
   */
  maxConditionalDepth?: number
  /**
   * Maximum total &&, ||, and ?? operators per expression.
   * @default 2
   */
  maxLogicalExpressions?: number
}

/**
 * Diagnostic message IDs for `no-complex-template-expression`.
 */
export type NoComplexTemplateExpressionMessageId =
  | 'tooDeepConditional'
  | 'tooManyLogicalExpressions'
