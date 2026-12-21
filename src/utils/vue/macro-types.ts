import { customMacrosSchema } from './custom-macros.ts'
import { getSetupRange } from './script-scope.ts'
import { getSetupMacroCandidates } from './setup-macros.ts'
import type { TSESTree } from '@typescript-eslint/utils'
import type { JSONSchema4 } from '@typescript-eslint/utils/json-schema'
import type { SourceCode } from '../../types/eslint.ts'

/** Keep Vue compiler macros separate from user-defined calls. */
export function macroTypeProperties(
  value: JSONSchema4,
  description: string,
): Record<string, JSONSchema4> {
  return {
    macros: {
      description,
      type: 'object',
      properties: {
        defineProps: value,
        defineEmits: value,
        defineSlots: value,
      },
      additionalProperties: false,
    },
    customMacros: customMacrosSchema(value),
  }
}

/**
 * Visits only compiler macro positions supported by the macro type rules.
 *
 * @param sourceCode - The source code providing the script setup range and
 * lexical scopes.
 * @param filename - The filename used to restrict analysis to Vue SFCs.
 * @param macros - Built-in defaults merged with configured overrides and custom macros.
 * @param check - The handler invoked with the macro name and its sole type
 * argument.
 * @returns A program visitor, or an empty visitor outside a Vue script setup
 * block.
 */
export function createMacroTypeVisitor<T extends string | string[]>(
  sourceCode: SourceCode,
  filename: string,
  macros: Record<string, T | false>,
  check: (macro: string, type: TSESTree.TypeNode, value: T) => void,
) {
  const setupRange = getSetupRange(sourceCode)

  if (!filename.endsWith('.vue') || !setupRange) {
    return {}
  }

  return {
    Program(program: TSESTree.Program) {
      for (const call of getSetupMacroCandidates(
        program,
        sourceCode,
        setupRange,
        'any-arity',
      )) {
        const macro = call.callee.name
        const value = macros[macro]

        if (
          !Object.hasOwn(macros, macro) ||
          value === undefined ||
          value === false
        ) {
          continue
        }

        const types = call.typeArguments?.params

        if (call.arguments.length === 0 && types?.length === 1 && types[0]) {
          check(macro, types[0], value)
        }
      }
    },
  }
}
