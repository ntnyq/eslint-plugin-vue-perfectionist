/**
 * Vue compiler macros supported by define-macros-newline.
 */
export type DefineMacrosNewlineMacro =
  | 'defineEmits'
  | 'defineExpose'
  | 'defineOptions'
  | 'defineProps'
  | 'defineSlots'

type MacroNewlineOption =
  | boolean
  | {
      /** Check nested object literals in property values. Defaults to false. */
      recursive?: boolean
    }

export interface DefineMacrosNewlineOptions {
  /** Additional object argument checks keyed by custom macro name. */
  customMacros?: Record<string, MacroNewlineOption>
  /** Override individual built-in checks. Omitted keys retain their defaults. */
  macros?: Partial<Record<DefineMacrosNewlineMacro, MacroNewlineOption>>
}

export type DefineMacrosNewlineMessageId = 'expectedNewlines'
