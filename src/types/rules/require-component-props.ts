/**
 * Props that every listed component must receive.
 */
export interface RequireComponentPropsTarget {
  /**
   * Explicit component names; PascalCase and kebab-case are equivalent.
   */
  components: string[]
  /**
   * Props that each matching component usage must provide.
   */
  props: string[]
}

/**
 * Required props and handling of unresolved bindings.
 */
export interface RequireComponentPropsOptions {
  /**
   * Component contracts. Defaults to []; an empty list disables checks.
   */
  targets?: RequireComponentPropsTarget[]
  /**
   * Handle bindings that may provide a required prop.
   * @default 'report'
   */
  unknownBindings?: 'ignore' | 'report'
}

/**
 * Diagnostic message IDs for `require-component-props`.
 */
export type RequireComponentPropsMessageId =
  | 'missingProp'
  | 'unverifiableRequiredProp'
