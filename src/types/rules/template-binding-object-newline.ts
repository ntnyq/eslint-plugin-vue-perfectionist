/**
 * Line breaks for object literals and arrays in template bindings.
 */
export interface TemplateBindingObjectNewlineOptions {
  /**
   * Exact, case-sensitive binding names. An empty list disables checks.
   * @default All static v-bind arguments
   */
  attributes?: string[]
  /**
   * Minimum property count, including spreads.
   * @default 1
   */
  minProperties?: number
  /**
   * Expand arrays containing matching objects.
   * @default true
   */
  multilineArray?: boolean
}

/**
 * Diagnostic message IDs for `template-binding-object-newline`.
 */
export type TemplateBindingObjectNewlineMessageId =
  | 'expectedMultilineArray'
  | 'expectedMultilineObject'
  | 'expectedPropertyNewline'
