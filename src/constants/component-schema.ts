import type { JSONSchema } from '@typescript-eslint/utils'

/**
 * Schema for a nonempty list of distinct component names without whitespace.
 * Component matching accepts both PascalCase and kebab-case.
 */
export const COMPONENT_NAMES_SCHEMA: JSONSchema.JSONSchema4 = {
  description: 'Explicit component names, with PascalCase/kebab-case matching.',
  minItems: 1,
  type: 'array',
  uniqueItems: true,
  items: {
    minLength: 1,
    pattern: '^\\S+$',
    type: 'string',
  },
}
