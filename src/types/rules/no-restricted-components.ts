/**
 * A prohibited component with an optional diagnostic hint.
 */
export interface RestrictedComponent {
  /**
   * Component name in PascalCase or kebab-case.
   */
  name: string
  /**
   * Optional hint appended to the default diagnostic. Default: no hint.
   */
  message?: string
}

/**
 * Components to report in templates.
 */
export interface NoRestrictedComponentsOptions {
  /**
   * Components to disallow. Default: []; an empty array checks nothing.
   * For equivalent names, the last entry supplies the diagnostic hint.
   */
  components?: (string | RestrictedComponent)[]
}

/**
 * Diagnostic message IDs for `no-restricted-components`.
 */
export type NoRestrictedComponentsMessageId = 'restrictedComponent'
