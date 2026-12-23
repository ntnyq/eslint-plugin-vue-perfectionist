import type { ComponentPropValueConstraint } from './component-prop-values.ts'

/**
 * Prop constraints that must all match to exempt a component usage.
 */
export interface RequireVueGenericIgnoreCondition {
  /**
   * All listed props must be present and satisfy all their value constraints.
   */
  props: Record<string, ComponentPropValueConstraint>
}

/**
 * Components requiring an `@vue-generic` comment and their exemptions.
 */
export interface RequireVueGenericTarget {
  /**
   * Explicit component names; PascalCase and kebab-case are equivalent.
   * A normalized name may occur only once across all targets.
   */
  components: string[]
  /**
   * Any definitely matching condition exempts the usage.
   * @default []
   */
  ignoreWhen?: RequireVueGenericIgnoreCondition[]
}

/**
 * Generic comment requirements and handling of uncertain exemptions.
 */
export interface RequireVueGenericOptions {
  /**
   * Components requiring explicit generic comments. Defaults to [] (no checks).
   */
  targets?: RequireVueGenericTarget[]
  /**
   * Handle uncertain exemption conditions.
   * @default 'report'
   * 'ignore' skips usages that might satisfy an exemption.
   */
  unknownValues?: 'ignore' | 'report'
}

/**
 * Diagnostic message IDs for `require-vue-generic`.
 */
export type RequireVueGenericMessageId = 'missingVueGeneric'
