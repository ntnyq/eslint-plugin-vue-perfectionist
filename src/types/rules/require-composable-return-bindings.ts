/**
 * Require directly returned composable fields to expose local bindings.
 */
export interface RequireComposableReturnBindingsOptions {
  /**
   * Allow public keys to differ from binding names.
   * @default true
   */
  allowAliases?: boolean
  /**
   * Allow bindings from the current function's parameters.
   * @default false
   */
  allowParameters?: boolean
  /**
   * Regular expression matching function binding names.
   * @default '^use[A-Z]'
   */
  functionPattern?: string
  /**
   * Exact function binding names to exclude. Empty excludes nothing.
   */
  ignoreNames?: string[]
  /**
   * Runtime imports allowed to wrap a single binding in a return field.
   * Defaults to an empty list.
   */
  allowWrappers?: {
    /**
     * Original export names, or "default" for a default import.
     */
    names: string[]
    /**
     * Exact import module specifier.
     */
    source: string
  }[]
}

/**
 * Diagnostic message IDs for `require-composable-return-bindings`.
 */
export type RequireComposableReturnBindingsMessageId =
  | 'dynamicKey'
  | 'expectedBinding'
  | 'nonLocalBinding'
  | 'prototypeSetter'
  | 'unexpectedAlias'
  | 'unexpectedParameter'
  | 'unexpectedSpread'
