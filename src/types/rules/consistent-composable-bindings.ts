export interface ConsistentComposableBindingsOptions {
  /** Last matching target wins. Defaults to an empty list. */
  targets?: ComposableBindingTarget[]
}

export interface ComposableBindingTarget {
  /** Override the shared autoImport setting (off by default). */
  autoImport?: boolean
  /** Restrictions on first-level object destructuring. */
  destructure?: ComposableDestructureOptions
  /** Defaults to ^use[A-Z] when names is omitted. */
  functionPattern?: string
  /** Allowed result binding form. Defaults to either. */
  mode?: 'destructure' | 'direct' | 'either'
  /** Check a pattern or derive a name only when it is a valid module binding. */
  name?: 'derived' | { pattern: string }
  /** Exact function names. Mutually exclusive with functionPattern. */
  names?: string[]
  /** Restrict resolved calls to this exact module specifier. */
  source?: string
}

export interface ComposableDestructureOptions {
  /** Allowed static keys. Omit for all keys or use [] for none. */
  allowedKeys?: string[]
  /** Allow object rest bindings. Defaults to true. */
  allowRest?: boolean
  /** Overrides indexed by original property key. Defaults to none. */
  properties?: Record<string, ComposablePropertyOptions>
  /** Defaults to allow. Even never permits aliases required by module syntax. */
  rename?: RenamePolicy
}

export interface ComposablePropertyOptions {
  /** Optional regular expression applied only to renamed bindings. */
  pattern?: string
  /** Override the destructuring rename policy for this key. */
  rename?: RenamePolicy
}

export type RenamePolicy = 'allow' | 'always' | 'never'

export type ConsistentComposableBindingsMessageId =
  | 'expectedDestructure'
  | 'expectedDirect'
  | 'expectedName'
  | 'expectedPattern'
  | 'expectedRename'
  | 'unexpectedKey'
  | 'unexpectedRename'
  | 'unexpectedRest'
