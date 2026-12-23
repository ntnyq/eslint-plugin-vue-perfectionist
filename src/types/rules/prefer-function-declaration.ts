/**
 * Containers whose direct function bindings require declarations.
 */
export type PreferFunctionDeclarationScope = 'composables' | 'sfc'

/**
 * Function bindings subject to declaration style checks.
 */
export interface PreferFunctionDeclarationOptions {
  /**
   * Allow function bindings with a variable type annotation.
   * @default false
   */
  allowTypeAnnotation?: boolean
  /**
   * Regular expression source for composable binding names.
   * @default '^use[A-Z]'
   */
  functionPattern?: string
  /**
   * Exact composable container names to exclude.
   * @default []
   */
  ignoreNames?: string[]
  /**
   * Replaces the default ['sfc', 'composables']; an empty array disables checks.
   */
  scopes?: PreferFunctionDeclarationScope[]
}

/**
 * Diagnostic message IDs for `prefer-function-declaration`.
 */
export type PreferFunctionDeclarationMessageId = 'expectedFunctionDeclaration'
