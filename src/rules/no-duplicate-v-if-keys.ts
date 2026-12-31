import {
  getStaticStringValue,
  unwrapExpression,
} from '../utils/ast/expressions.ts'
import { createRule } from '../utils/create-rule.ts'
import {
  hasTemplateTokenStore,
  hasTemplateVisitor,
} from '../utils/vue/parser-services.ts'
import type { AST } from 'vue-eslint-parser'
import type { NoDuplicateVIfKeysMessageId } from '../types/index.ts'

function getBranchKind(element: AST.VElement) {
  for (const attribute of element.startTag.attributes) {
    if (!attribute.directive) {
      continue
    }

    const name = attribute.key.name.rawName

    switch (name) {
      case 'if':
      case 'else-if':
      case 'else':
        return name
    }
  }

  return undefined
}

function isKeyAttribute(attribute: AST.VAttribute | AST.VDirective) {
  if (!attribute.directive) {
    return attribute.key.rawName === 'key'
  }

  const { name, argument, modifiers } = attribute.key

  // Vue prefixes forced DOM properties and attributes with "." and "^".
  return (
    (name.rawName === 'bind' || name.rawName === ':') &&
    argument?.type === 'VIdentifier' &&
    argument.rawName === 'key' &&
    !modifiers.some(
      modifier => modifier.rawName === 'prop' || modifier.rawName === 'attr',
    )
  )
}

function getStaticKey(
  expression: NonNullable<AST.VExpressionContainer['expression']>,
) {
  const node = unwrapExpression(expression)

  if (node.type === 'Literal' && !('regex' in node)) {
    return node.value
  }

  if (
    node.type === 'UnaryExpression' &&
    (node.operator === '-' || node.operator === '+')
  ) {
    const argument = unwrapExpression(node.argument)

    if (argument.type === 'Literal') {
      if (typeof argument.value === 'number') {
        return node.operator === '-' ? -argument.value : argument.value
      }

      if (typeof argument.value === 'bigint' && node.operator === '-') {
        return -argument.value
      }
    }
  }

  return node.type === 'TemplateLiteral'
    ? getStaticStringValue(node)
    : undefined
}

export const noDuplicateVIfKeys = createRule<[], NoDuplicateVIfKeysMessageId>({
  name: 'no-duplicate-v-if-keys',
  meta: {
    type: 'problem',
    docs: {
      recommended: false,
      description:
        'disallow duplicate keys across v-if, v-else-if and v-else branches.',
    },
    schema: [],
    messages: {
      duplicateKey:
        'Duplicate key in conditional branches. The same key was first used on line {{line}}.',
    },
  },
  defaultOptions: [],
  create(context) {
    const services = context.sourceCode.parserServices

    if (!hasTemplateVisitor(services) || !hasTemplateTokenStore(services)) {
      return {}
    }

    const tokens = services.getTemplateBodyTokenStore()

    function getKeyIdentity(attribute: AST.VAttribute | AST.VDirective) {
      if (!attribute.directive) {
        return `string:${attribute.value?.value ?? ''}`
      }

      const expression = attribute.value?.expression

      if (!expression) {
        return
      }

      const value = getStaticKey(expression)

      if (value !== undefined) {
        return `${typeof value}:${String(value)}`
      }

      if (expression.type === 'Identifier') {
        // Also matches the same-name shorthand :key.
        return `identifier:${expression.name}`
      }

      // The expression range excludes outer parentheses. Preserve token
      // boundaries and inner grouping while ignoring comments and spacing.
      return JSON.stringify(
        tokens.getTokens(expression).map(token => token.value),
      )
    }

    function checkBranch(element: AST.VElement, keys: Map<string, number>) {
      const key = element.startTag.attributes.find(isKeyAttribute)

      if (!key) {
        return
      }

      const identity = getKeyIdentity(key)

      if (identity === undefined) {
        return
      }

      const line = keys.get(identity)

      if (line === undefined) {
        keys.set(identity, key.loc.start.line)

        return
      }

      context.report({
        loc: key.loc,
        messageId: 'duplicateKey',
        data: { line },
      })
    }

    return services.defineTemplateBodyVisitor({
      VElement(parent) {
        let keys: Map<string, number> | undefined

        for (const child of parent.children) {
          // Vue ignores only HTML whitespace between conditional branches.
          if (child.type === 'VText' && /^[\t\n\f\r ]*$/u.test(child.value)) {
            continue
          }

          const branch = child.type === 'VElement' && getBranchKind(child)

          if (!branch) {
            keys = undefined
            continue
          }

          if (branch === 'if') {
            keys = new Map()
          }

          if (!keys) {
            continue
          }

          checkBranch(child, keys)

          if (branch === 'else') {
            keys = undefined
          }
        }
      },
    })
  },
})
