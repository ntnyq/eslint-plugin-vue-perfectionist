/**
 * Naming conventions for explicit `defineModel` names.
 */
export type DefineModelNameCasing =
  | 'camelCase'
  | 'kebab-case'
  | 'PascalCase'
  | 'snake_case'

/**
 * Name casing and automatic fixes for `defineModel` calls.
 */
export interface DefineModelNameCasingOptions {
  /**
   * Casing used for explicit defineModel names, as normalized by uncase.
   * @default 'camelCase'
   */
  casing?: DefineModelNameCasing

  /**
   * Automatically rename explicit model names, changing the component's prop,
   * update event, and modifiers contract. Consumers must be reviewed separately.
   * @default false
   */
  fix?: boolean
}

/**
 * Diagnostic message IDs for `define-model-name-casing`.
 */
export type DefineModelNameCasingMessageId = 'unexpectedNameCasing'
