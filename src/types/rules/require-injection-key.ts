/**
 * Injection key checks, string exceptions, and Vue API resolution.
 */
export interface RequireInjectionKeyOptions {
  /**
   * Exact string keys allowed for third-party contracts.
   * @default []
   */
  allowStrings?: string[]
  /**
   * Require Vue InjectionKey types using complete TypeScript parser services.
   * Defaults to false, preserving syntax-only string checks.
   */
  strict?: boolean
  /**
   * Unbound Vue API names. Overrides shared autoImport; [] disables globals.
   */
  vueGlobals?: string[]
  /**
   * Modules exposing Vue APIs. Replaces ['vue']; [] disables imports.
   */
  vueImportSources?: string[]
}

/**
 * Diagnostic message IDs for `require-injection-key`.
 */
export type RequireInjectionKeyMessageId =
  | 'expectedInjectionKey'
  | 'unexpectedStringKey'
