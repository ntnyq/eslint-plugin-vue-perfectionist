import type { JSONSchema } from '@typescript-eslint/utils'

export const COMPONENT_NAME_SCHEMA: JSONSchema.JSONSchema4 = {
  description: 'Component name in PascalCase or kebab-case.',
  minLength: 1,
  pattern: '^\\S+$',
  type: 'string',
}

/**
 * Schema for a nonempty list of distinct component names without whitespace.
 * Component matching accepts both PascalCase and kebab-case.
 */
export const COMPONENT_NAMES_SCHEMA: JSONSchema.JSONSchema4 = {
  description: 'Explicit component names, with PascalCase/kebab-case matching.',
  items: COMPONENT_NAME_SCHEMA,
  minItems: 1,
  type: 'array',
  uniqueItems: true,
}
