/**
 * Vue compiler macros supported by define-macros-newline.
 */
export type DefineMacrosNewlineMacro =
  | 'defineEmits'
  | 'defineExpose'
  | 'defineOptions'
  | 'defineProps'
  | 'defineSlots'

/**
 * Enable or disable a macro check, optionally including nested objects.
 */
type MacroNewlineOption =
  | boolean
  | {
      /**
       * Check nested object literals in property values.
       * @default false
       */
      recursive?: boolean
    }

/**
 * Line break requirements for built-in and custom macros.
 */
export interface DefineMacrosNewlineOptions {
  /**
   * Additional object argument checks keyed by custom macro name.
   */
  customMacros?: Record<string, MacroNewlineOption>
  /**
   * Override individual built-in checks. Omitted keys retain their defaults.
   */
  macros?: Partial<Record<DefineMacrosNewlineMacro, MacroNewlineOption>>
}

/**
 * Diagnostic message IDs for `define-macros-newline`.
 */
export type DefineMacrosNewlineMessageId = 'expectedNewlines'
