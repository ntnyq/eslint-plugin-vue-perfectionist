import { ASTUtils } from '@typescript-eslint/utils'
import {
  getOuterExpression,
  unwrapExpression,
} from '../utils/ast/expressions.ts'
import { createRule } from '../utils/create-rule.ts'
import { getCallIdentity } from '../utils/vue/call-identity.ts'
import { resolveVueGlobals } from '../utils/vue/globals.ts'
import { hasVueServices } from '../utils/vue/parser-services.ts'
import type { TSESTree } from '@typescript-eslint/utils'
import type { PreferAwaitNextTickMessageId } from '../types/index.ts'

const instanceOptions = new Set([
  'data',
  'provide',
  'render',
  'beforeCreate',
  'created',
  'beforeMount',
  'mounted',
  'beforeUpdate',
  'updated',
  'beforeUnmount',
  'unmounted',
  'activated',
  'deactivated',
  'errorCaptured',
  'renderTracked',
  'renderTriggered',
  'serverPrefetch',
])

// Only ordinary functions bind their own this. Arrows inherit the enclosing
// method's receiver, including arrows inside callbacks.
function getInstanceProperty(node: TSESTree.ThisExpression) {
  let current: TSESTree.Node | undefined = node.parent

  while (current) {
    switch (current.type) {
      case 'FunctionDeclaration':
      case 'ClassBody':
        return undefined
      case 'FunctionExpression': {
        const fn = getOuterExpression(current)
        const property = fn.parent

        return property?.type === 'Property' &&
          property.kind === 'init' &&
          property.value === fn
          ? property
          : undefined
      }
    }

    current = current.parent
  }

  return undefined
}

function callsThen(expression: TSESTree.Node) {
  const member = expression.parent

  if (
    member?.type !== 'MemberExpression' ||
    member.object !== expression ||
    ASTUtils.getPropertyName(member) !== 'then'
  ) {
    return false
  }

  const callee = getOuterExpression(member)

  return (
    callee.parent?.type === 'CallExpression' && callee.parent.callee === callee
  )
}

export const preferAwaitNextTick = createRule<[], PreferAwaitNextTickMessageId>(
  {
    name: 'prefer-await-next-tick',
    meta: {
      type: 'suggestion',
      docs: {
        recommended: false,
        description: 'require await nextTick() for sequential Vue DOM updates.',
      },
      schema: [],
      messages: {
        unexpectedCallback:
          'Use await {{name}}() without arguments. Run any callback logic afterwards.',
        unexpectedThen: 'Use await {{name}}() instead of chaining .then().',
        unusedNextTick: 'Await {{name}}() or use the returned promise.',
      },
    },
    defaultOptions: [],
    create(context) {
      const sourceCode = context.sourceCode
      const globals = resolveVueGlobals(context.settings, [
        'nextTick',
        'defineComponent',
      ])

      function isVueCall(call: TSESTree.CallExpression, name: string) {
        const identity = getCallIdentity(call, sourceCode)

        return (
          identity &&
          (identity.source === 'vue'
            ? identity.exportedName === name
            : identity.isUnbound &&
              identity.localName === name &&
              globals.includes(name))
        )
      }

      function isComponent(object: TSESTree.ObjectExpression) {
        const outer = getOuterExpression(object)
        const parent = outer.parent

        if (parent?.type === 'ExportDefaultDeclaration') {
          return (
            hasVueServices(sourceCode.parserServices) &&
            !!sourceCode.parserServices.getDocumentFragment()
          )
        }

        return (
          parent?.type === 'CallExpression' &&
          parent.arguments[0] === outer &&
          isVueCall(parent, 'defineComponent')
        )
      }

      function isInstance(receiver: TSESTree.Node) {
        if (receiver.type !== 'ThisExpression') {
          return false
        }

        const property = getInstanceProperty(receiver)

        if (!property || property.parent.type !== 'ObjectExpression') {
          return false
        }

        const key = ASTUtils.getPropertyName(property)
        const object = property.parent

        if (key && instanceOptions.has(key) && isComponent(object)) {
          return true
        }

        const group = getOuterExpression(object).parent

        if (
          group?.type !== 'Property' ||
          group.parent.type !== 'ObjectExpression'
        ) {
          return false
        }

        const name = ASTUtils.getPropertyName(group)

        if (
          name &&
          ['methods', 'computed', 'watch'].includes(name) &&
          isComponent(group.parent)
        ) {
          return true
        }

        const option = getOuterExpression(group.parent).parent

        if (
          option?.type !== 'Property' ||
          option.parent.type !== 'ObjectExpression'
        ) {
          return false
        }

        const optionName = ASTUtils.getPropertyName(option)

        return (
          ((optionName === 'computed' && (key === 'get' || key === 'set')) ||
            (optionName === 'watch' && key === 'handler')) &&
          isComponent(option.parent)
        )
      }

      return {
        CallExpression(node) {
          const callee = unwrapExpression(node.callee)

          const instanceCall =
            callee.type === 'MemberExpression' &&
            !callee.optional &&
            !callee.computed &&
            callee.property.type === 'Identifier' &&
            callee.property.name === '$nextTick' &&
            isInstance(unwrapExpression(callee.object))

          if (
            node.optional ||
            (!instanceCall && !isVueCall(node, 'nextTick'))
          ) {
            return
          }

          const expression = getOuterExpression(node)
          const data = { name: sourceCode.getText(callee) }

          if (node.arguments.length > 0) {
            context.report({
              node: callee,
              messageId: 'unexpectedCallback',
              data,
            })
          } else if (callsThen(expression)) {
            context.report({ node: callee, messageId: 'unexpectedThen', data })
          } else if (expression.parent?.type === 'ExpressionStatement') {
            context.report({ node: callee, messageId: 'unusedNextTick', data })
          }
        },
      }
    },
  },
)
