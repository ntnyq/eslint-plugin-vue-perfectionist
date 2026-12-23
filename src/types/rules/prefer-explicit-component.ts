/**
 * Dynamic component references that can be allowed in `:is`.
 */
export type PreferExplicitComponentReference =
  | 'computed-member'
  | 'identifier'
  | 'member'

/**
 * Allowed references when selecting a component dynamically.
 */
export interface PreferExplicitComponentOptions {
  /**
   * Allowed outer reference forms for :is. Defaults to all three forms.
   * The list replaces the defaults. An empty list rejects every reference.
   */
  allow?: PreferExplicitComponentReference[]
}

/**
 * Diagnostic message IDs for `prefer-explicit-component`.
 */
export type PreferExplicitComponentMessageId =
  | 'preferConditionalRendering'
  | 'preferStaticComponent'
  | 'unexpectedDynamicComponent'
