/**
 * Props prohibited on the listed components and an optional hint.
 */
export interface NoRestrictedComponentPropsTarget {
  /**
   * Explicit component names; PascalCase and kebab-case are equivalent.
   */
  components: string[]
  /**
   * Props that each matching component usage must omit.
   */
  props: string[]
  /**
   * Optional hint appended to each diagnostic for this target.
   */
  message?: string
}

/**
 * Restricted props and handling of unresolved bindings.
 */
export interface NoRestrictedComponentPropsOptions {
  /**
   * Component contracts. Defaults to []; an empty list disables checks.
   */
  targets?: NoRestrictedComponentPropsTarget[]
  /**
   * Handle bindings that may provide a restricted prop.
   * @default 'ignore'
   */
  unknownBindings?: 'ignore' | 'report'
}

/**
 * Diagnostic message IDs for `no-restricted-component-props`.
 */
export type NoRestrictedComponentPropsMessageId =
  | 'restrictedProp'
  | 'unverifiableRestrictedProp'
