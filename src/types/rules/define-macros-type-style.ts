/**
 * Built-in macros whose type argument style can be checked.
 */
export type DefineMacrosTypeStyleMacro =
  | 'defineEmits'
  | 'defineProps'
  | 'defineSlots'

/**
 * Where a macro's type argument is defined.
 */
export type DefineMacrosTypeStyle = 'imported' | 'inline' | 'local'

/**
 * Allowed type styles for one macro, or `false` to skip it.
 */
type MacroStyleOption = false | DefineMacrosTypeStyle | DefineMacrosTypeStyle[]

/**
 * Allowed type argument styles by macro name.
 */
export interface DefineMacrosTypeStyleOptions {
  /**
   * Allowed styles for explicitly configured custom macros.
   */
  customMacros?: Record<string, MacroStyleOption>
  /**
   * Allowed declaration styles per macro. Omitted keys default to local.
   * Arrays replace the macro default; false disables that macro.
   */
  macros?: Partial<Record<DefineMacrosTypeStyleMacro, MacroStyleOption>>
}

/**
 * Diagnostic message IDs for `define-macros-type-style`.
 */
export type DefineMacrosTypeStyleMessageId =
  | 'unexpectedTypeStyle'
  | 'unknownTypeSource'
  | 'unsupportedTypeForm'
