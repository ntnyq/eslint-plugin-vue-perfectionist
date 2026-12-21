export interface NoRestrictedComponentPropsTarget {
  /**
   * Explicit component names; PascalCase and kebab-case are equivalent.
   */
  components: string[]
  /**
   * Props that each matching component usage must omit.
   */
  props: string[]
  /** Optional hint appended to each diagnostic for this target. */
  message?: string
}

export interface NoRestrictedComponentPropsOptions {
  /**
   * Component contracts. Defaults to []; an empty list disables checks.
   */
  targets?: NoRestrictedComponentPropsTarget[]
  /**
   * Handle bindings that may provide a restricted prop. Defaults to 'ignore'.
   */
  unknownBindings?: 'ignore' | 'report'
}

export type NoRestrictedComponentPropsMessageId =
  | 'restrictedProp'
  | 'unverifiableRestrictedProp'
