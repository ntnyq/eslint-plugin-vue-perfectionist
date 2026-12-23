import type { JSONSchema } from '@typescript-eslint/utils'

/**
 * Schema for a single supported prop type name, including `null` and `undefined`.
 */
export const PROP_TYPE_SCHEMA: JSONSchema.JSONSchema4 = {
  type: 'string',
  enum: [
    'string',
    'number',
    'boolean',
    'array',
    'object',
    'function',
    'bigint',
    'symbol',
    'null',
    'undefined',
  ],
}

/**
 * Schema for one prop type or a nonempty union of distinct prop types.
 */
export const PROP_TYPES_SCHEMA: JSONSchema.JSONSchema4 = {
  anyOf: [
    PROP_TYPE_SCHEMA,
    { items: PROP_TYPE_SCHEMA, minItems: 1, type: 'array', uniqueItems: true },
  ],
}
