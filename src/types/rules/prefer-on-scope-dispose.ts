/**
 * Component lifecycle hooks eligible for scope cleanup checks.
 */
export type PreferOnScopeDisposeHook = 'onBeforeUnmount' | 'onUnmounted'

/**
 * Composables and cleanup hooks to check for `onScopeDispose` usage.
 */
export interface PreferOnScopeDisposeOptions {
  /**
   * Regular expression source matching composable binding names.
   * @default '^use[A-Z]'
   */
  functionPattern?: string
  /**
   * Lifecycle APIs to report. Replaces ['onUnmounted']; [] disables checks.
   */
  hooks?: PreferOnScopeDisposeHook[]
  /**
   * Exact composable binding names to exempt.
   * @default []
   */
  ignoreNames?: string[]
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
 * Diagnostic message IDs for `prefer-on-scope-dispose`.
 */
export type PreferOnScopeDisposeMessageId = 'preferScopeDispose'
