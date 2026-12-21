export type PreferExplicitComponentReference =
  | 'computed-member'
  | 'identifier'
  | 'member'

export interface PreferExplicitComponentOptions {
  /**
   * Allowed outer reference forms for :is. Defaults to all three forms.
   * The list replaces the defaults. An empty list rejects every reference.
   */
  allow?: PreferExplicitComponentReference[]
}

export type PreferExplicitComponentMessageId =
  | 'preferConditionalRendering'
  | 'preferStaticComponent'
  | 'unexpectedDynamicComponent'
