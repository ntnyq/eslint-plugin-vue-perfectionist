import {
  getStaticStringValue,
  unwrapExpression,
} from '../utils/ast/expressions.ts'
import { createRule } from '../utils/create-rule.ts'
import { hasTemplateVisitor } from '../utils/vue/parser-services.ts'
import { isInVPre } from '../utils/vue/v-pre.ts'
import type { TSESTree } from '@typescript-eslint/utils'
import type { AST } from 'vue-eslint-parser'
import type {
  PreferExplicitComponentMessageId,
  PreferExplicitComponentOptions,
  PreferExplicitComponentReference,
} from '../types/index.ts'

const REFERENCES: PreferExplicitComponentReference[] = [
  'identifier',
  'member',
  'computed-member',
]

// Only the outer access selects the option. Every receiver and key must
// still be simple, even when all reference forms are enabled.
function getReference(
  node: AST.Node | TSESTree.Node,
): PreferExplicitComponentReference | undefined {
  const expression = unwrapExpression(node)

  switch (expression.type) {
    case 'Identifier':
      return 'identifier'
    case 'ChainExpression':
      return getReference(expression.expression)
    case 'MemberExpression': {
      const object = unwrapExpression(expression.object)

      if (object.type !== 'ThisExpression' && !getReference(object)) {
        return
      }

      if (!expression.computed) {
        return 'member'
      }

      const key = unwrapExpression(expression.property)

      if (
        getReference(key) ||
        getStaticStringValue(key) !== undefined ||
        (key.type === 'Literal' && typeof key.value === 'number')
      ) {
        return 'computed-member'
      }
    }
  }

  return undefined
}

export const preferExplicitComponent = createRule<
  [PreferExplicitComponentOptions],
  PreferExplicitComponentMessageId
>({
  name: 'prefer-explicit-component',
  meta: {
    type: 'suggestion',
    docs: {
      recommended: false,
      description:
        'require explicit component tags for complex or static is values.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          allow: {
            type: 'array',
            description:
              'Replace the allowed reference forms. An empty list disallows all references.',
            items: { type: 'string', enum: REFERENCES },
            uniqueItems: true,
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{}],
    messages: {
      preferConditionalRendering:
        'Prefer explicit component tags with v-if and v-else.',
      preferStaticComponent:
        'Use the component tag directly instead of a static is attribute.',
      unexpectedDynamicComponent: 'Unexpected dynamic component expression.',
    },
  },
  defaultOptions: [{}],
  create(context, [{ allow = REFERENCES }]) {
    const services = context.sourceCode.parserServices

    if (!hasTemplateVisitor(services)) {
      return {}
    }

    return services.defineTemplateBodyVisitor({
      VAttribute(node) {
        const element = node.parent.parent

        if (
          element.rawName !== 'component' &&
          element.rawName !== 'Component'
        ) {
          return
        }

        if (!node.directive) {
          if (node.key.rawName === 'is' && node.value && !isInVPre(element)) {
            context.report({
              loc: node.loc,
              messageId: 'preferStaticComponent',
            })
          }

          return
        }

        const { name, argument } = node.key
        const value = node.value?.expression

        if (
          name.name !== 'bind' ||
          argument?.type !== 'VIdentifier' ||
          argument.rawName !== 'is' ||
          !value ||
          isInVPre(element)
        ) {
          return
        }

        const expression = unwrapExpression(value)
        const reference = getReference(expression)

        if (reference && allow.includes(reference)) {
          return
        }

        let messageId: PreferExplicitComponentMessageId =
          'unexpectedDynamicComponent'

        if (
          expression.type === 'ConditionalExpression' ||
          expression.type === 'LogicalExpression'
        ) {
          messageId = 'preferConditionalRendering'
        } else if (getStaticStringValue(expression) !== undefined) {
          messageId = 'preferStaticComponent'
        }

        context.report({ loc: value.loc, messageId })
      },
    })
  },
})
