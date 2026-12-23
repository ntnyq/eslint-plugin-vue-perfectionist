/**
 * Shallow value categories; arrays and null are distinct from objects.
 */
export type ComponentPropType =
  | 'array'
  | 'bigint'
  | 'boolean'
  | 'function'
  | 'null'
  | 'number'
  | 'object'
  | 'string'
  | 'symbol'
  | 'undefined'

/**
 * Allowed prop types and the component's Boolean casting behavior.
 */
export interface ComponentPropTypeDescriptor {
  /**
   * Allowed categories. Union order has no meaning.
   */
  type: ComponentPropType | ComponentPropType[]
  /**
   * Model Vue's empty-string / hyphenated-name Boolean casting.
   * Defaults to false; must match the actual component declaration.
   */
  booleanCasting?: boolean
}

/**
 * A single type, a union of types, or a descriptor with casting options.
 */
export type ComponentPropTypeConstraint =
  | ComponentPropType
  | ComponentPropType[]
  | ComponentPropTypeDescriptor

/**
 * Prop type constraints shared by the listed components.
 */
export interface ComponentPropTypesTarget {
  /**
   * Explicit component names; PascalCase and kebab-case are equivalent.
   */
  components: string[]
  /**
   * Allowed types for supplied props, keyed by camelCase or kebab-case name.
   */
  props: Record<string, ComponentPropTypeConstraint>
}

/**
 * Component prop type checks and handling of unknown types.
 */
export interface ComponentPropTypesOptions {
  /**
   * Component contracts. Defaults to []; an empty list disables checks.
   */
  targets?: ComponentPropTypesTarget[]
  /**
   * Handle values with unknown types.
   * @default 'ignore'
   */
  unknownValues?: 'ignore' | 'report'
}

/**
 * Diagnostic message IDs for `component-prop-types`.
 */
export type ComponentPropTypesMessageId =
  | 'invalidPropType'
  | 'possiblyInvalidPropType'
  | 'unverifiablePropType'
