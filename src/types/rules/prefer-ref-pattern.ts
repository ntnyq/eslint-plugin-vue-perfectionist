/**
 * Vue template reference usage sites checked by prefer-ref-pattern.
 */
export type RefPatternTarget = 'render' | 'template' | 'useTemplateRef'

/**
 * Naming pattern and usage sites for Vue template refs.
 */
export interface PreferRefPatternOptions {
  /**
   * JavaScript regular expression source, without delimiters or implicit anchors.
   * @default '.+Ref$'
   */
  pattern?: string
  /**
   * Usage sites to check. An empty array disables all checks.
   * @default ['template', 'useTemplateRef', 'render']
   */
  targets?: RefPatternTarget[]
}

/**
 * Diagnostic message IDs for `prefer-ref-pattern`.
 */
export type PreferRefPatternMessageId = 'unexpectedRefPattern'
