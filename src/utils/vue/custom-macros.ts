import type { JSONSchema4 } from '@typescript-eslint/utils/json-schema'

/** Reserve Vue compiler macro names for built-in rule options. */
export function customMacrosSchema(value: JSONSchema4): JSONSchema4 {
  return {
    description: 'Additional macros to check by name.',
    type: 'object',
    patternProperties: {
      '^(?!(?:defineProps|defineEmits|defineSlots|defineModel|defineExpose|defineOptions|withDefaults)$)[$A-Z_a-z][$0-9A-Z_a-z]*$':
        value,
    },
    additionalProperties: false,
  }
}
