export type DefineMacrosTypeStyleMacro =
  | 'defineEmits'
  | 'defineProps'
  | 'defineSlots'

export type DefineMacrosTypeStyle = 'imported' | 'inline' | 'local'

type MacroStyleOption = false | DefineMacrosTypeStyle | DefineMacrosTypeStyle[]

export interface DefineMacrosTypeStyleOptions {
  /** Allowed styles for explicitly configured custom macros. */
  customMacros?: Record<string, MacroStyleOption>
  /**
   * Allowed declaration styles per macro. Omitted keys default to local.
   * Arrays replace the macro default; false disables that macro.
   */
  macros?: Partial<Record<DefineMacrosTypeStyleMacro, MacroStyleOption>>
}

export type DefineMacrosTypeStyleMessageId =
  | 'unexpectedTypeStyle'
  | 'unknownTypeSource'
  | 'unsupportedTypeForm'
