import { createRule } from '../utils/create-rule.ts'
import { getCallIdentity } from '../utils/vue/call-identity.ts'
import { customMacrosSchema } from '../utils/vue/custom-macros.ts'
import { getSetupRange } from '../utils/vue/script-scope.ts'
import type { TSESTree } from '@typescript-eslint/utils'
import type { JSONSchema4 } from '@typescript-eslint/utils/json-schema'
import type {
  DefineMacrosNewlineMacro,
  DefineMacrosNewlineMessageId,
  DefineMacrosNewlineOptions,
} from '../types/index.ts'

const defaults = {
  defineProps: true,
  defineEmits: true,
  defineSlots: true,
  defineExpose: true,
  defineOptions: false,
} satisfies Record<DefineMacrosNewlineMacro, boolean>

const newlineSchema = {
  anyOf: [
    { type: 'boolean' },
    {
      type: 'object',
      properties: { recursive: { type: 'boolean' } },
      additionalProperties: false,
    },
  ],
} satisfies JSONSchema4

export const defineMacrosNewline = createRule<
  [DefineMacrosNewlineOptions],
  DefineMacrosNewlineMessageId
>({
  name: 'define-macros-newline',
  meta: {
    type: 'layout',
    docs: {
      recommended: false,
      description: 'require multiline inline declarations in Vue macros.',
    },
    fixable: 'whitespace',
    schema: [
      {
        type: 'object',
        properties: {
          macros: {
            description:
              'Override built-in checks by name. Omitted keys retain their defaults.',
            type: 'object',
            properties: Object.fromEntries(
              Object.keys(defaults).map(name => [name, newlineSchema]),
            ),
            additionalProperties: false,
          },
          customMacros: customMacrosSchema(newlineSchema),
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{}],
    messages: {
      expectedNewlines:
        'Expected line breaks inside braces and between members of "{{name}}".',
    },
  },
  defaultOptions: [{}],
  create(context, [options]) {
    const sourceCode = context.sourceCode
    const setupRange = getSetupRange(sourceCode)
    const macros = new Map<string, boolean>()

    for (const [name, option] of Object.entries({
      ...defaults,
      ...options.macros,
      ...options.customMacros,
    })) {
      if (option) {
        macros.set(name, typeof option === 'object' && !!option.recursive)
      }
    }

    if (!context.filename.endsWith('.vue') || !setupRange || !macros.size) {
      return {}
    }

    const newline = sourceCode.text.includes('\r\n') ? '\r\n' : '\n'

    function collectBreaks(
      node: TSESTree.ObjectExpression | TSESTree.TSTypeLiteral,
      ranges: TSESTree.Range[],
      recursive: boolean,
    ) {
      const members =
        node.type === 'ObjectExpression' ? node.properties : node.members

      if (!members.length) {
        return
      }

      const open = sourceCode.getFirstToken(node)
      const close = sourceCode.getLastToken(node)

      if (!open || !close) {
        return
      }

      function breakBefore(target: TSESTree.Node | TSESTree.Token) {
        // Only replace whitespace. Commas, semicolons, and comments stay intact.
        const previous = sourceCode.getTokenBefore(target, {
          includeComments: true,
        })

        if (previous && previous.loc.end.line === target.loc.start.line) {
          ranges.push([previous.range[1], target.range[0]])
        }
      }

      const first = sourceCode.getTokenAfter(open, { includeComments: true })

      if (first) {
        breakBefore(first)
      }

      for (const [index, member] of members.entries()) {
        const previous = members[index - 1]

        if (previous?.loc.end.line === member.loc.start.line) {
          breakBefore(member)
        }

        if (
          recursive &&
          member.type === 'Property' &&
          member.value.type === 'ObjectExpression'
        ) {
          collectBreaks(member.value, ranges, true)
        }
      }

      breakBefore(close)
    }

    function checkDeclaration(
      node: TSESTree.ObjectExpression | TSESTree.TSTypeLiteral,
      name: string,
    ) {
      // A single fix avoids overlapping edits for parent and child objects.
      const ranges: TSESTree.Range[] = []

      collectBreaks(node, ranges, macros.get(name) === true)

      if (!ranges.length) {
        return
      }

      context.report({
        node,
        messageId: 'expectedNewlines',
        data: { name },
        fix(fixer) {
          return ranges.map(range => fixer.replaceTextRange(range, newline))
        },
      })
    }

    return {
      CallExpression(node) {
        if (
          node.range[0] < setupRange[0] ||
          node.range[1] > setupRange[1] ||
          node.callee.type !== 'Identifier' ||
          !macros.has(node.callee.name) ||
          !getCallIdentity(node, sourceCode)?.isUnbound
        ) {
          return
        }

        const name = node.callee.name
        const type = node.typeArguments?.params[0]

        if (
          ['defineProps', 'defineEmits', 'defineSlots'].includes(name) &&
          type?.type === 'TSTypeLiteral'
        ) {
          checkDeclaration(type, name)
        }

        const argument = node.arguments[0]

        if (name !== 'defineSlots' && argument?.type === 'ObjectExpression') {
          checkDeclaration(argument, name)
        }
      },
    }
  },
})
