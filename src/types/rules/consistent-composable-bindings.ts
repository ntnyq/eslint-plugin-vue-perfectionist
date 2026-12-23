/**
 * Ordered rules for binding composable call results.
 */
export interface ConsistentComposableBindingsOptions {
  /**
   * Last matching target wins.
   * @default []
   */
  targets?: ComposableBindingTarget[]
}

/**
 * Call selection and binding requirements for a set of composables.
 */
export interface ComposableBindingTarget {
  /**
   * Override the shared autoImport setting (off by default).
   */
  autoImport?: boolean
  /**
   * Restrictions on first-level object destructuring.
   */
  destructure?: ComposableDestructureOptions
  /**
   * Match function names when `names` is omitted.
   * @default '^use[A-Z]'
   */
  functionPattern?: string
  /**
   * Allowed result binding form.
   * @default 'either'
   */
  mode?: 'destructure' | 'direct' | 'either'
  /**
   * Exact function names. Mutually exclusive with functionPattern.
   */
  names?: string[]
  /**
   * Restrict resolved calls to this exact module specifier.
   */
  source?: string
  /**
   * Check a pattern or derive a name only when it is a valid module binding.
   */
  name?:
    | 'derived'
    | {
        /**
         * Regular expression source for the direct binding name.
         */
        pattern: string
      }
}

/**
 * Restrictions on keys, aliases, and rest bindings in object patterns.
 */
export interface ComposableDestructureOptions {
  /**
   * Allowed static keys. Omit for all keys or use [] for none.
   */
  allowedKeys?: string[]
  /**
   * Allow object rest bindings.
   * @default true
   */
  allowRest?: boolean
  /**
   * Overrides indexed by original property key. Defaults to none.
   */
  properties?: Record<string, ComposablePropertyOptions>
  /**
   * Even `never` permits aliases required by module syntax.
   * @default 'allow'
   */
  rename?: RenamePolicy
}

/**
 * Naming requirements for one destructured property.
 */
export interface ComposablePropertyOptions {
  /**
   * Optional regular expression applied only to renamed bindings.
   */
  pattern?: string
  /**
   * Override the destructuring rename policy for this key.
   */
  rename?: RenamePolicy
}

/**
 * Whether a destructured property may or must use a local alias.
 */
export type RenamePolicy = 'allow' | 'always' | 'never'

/**
 * Diagnostic message IDs for `consistent-composable-bindings`.
 */
export type ConsistentComposableBindingsMessageId =
  | 'expectedDestructure'
  | 'expectedDirect'
  | 'expectedName'
  | 'expectedPattern'
  | 'expectedRename'
  | 'unexpectedKey'
  | 'unexpectedRename'
  | 'unexpectedRest'
