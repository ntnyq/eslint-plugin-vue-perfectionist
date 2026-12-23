/**
 * VueUse integration for identifying candidates for `defineModel`.
 */
export interface PreferDefineModelOptions {
  /**
   * Recognize passive VueUse useVModel calls. Overrides shared vueuse; defaults
   * to false when neither is configured.
   */
  vueuse?: boolean
}

/**
 * Diagnostic message IDs for `prefer-define-model`.
 */
export type PreferDefineModelMessageId = 'preferDefineModel'
