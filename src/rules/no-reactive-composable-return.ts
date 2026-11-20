import {
  getFunctionBindingName,
  getReturnOwner,
  unwrapExpression,
} from '../utils/ast/expressions.ts'
import { findScopeReference } from '../utils/ast/scope.ts'
import { createRule } from '../utils/create-rule.ts'
import { getCallIdentity } from '../utils/vue/call-identity.ts'
import { resolveVueGlobals } from '../utils/vue/globals.ts'
import type { TSESTree } from '@typescript-eslint/utils'
import type { SourceCode } from '../types/eslint.ts'
import type {
  NoReactiveComposableReturnMessageId,
  NoReactiveComposableReturnOptions,
} from '../types/index.ts'
import type { FunctionNode } from '../utils/ast/expressions.ts'

const REACTIVE_APIS = new Set(['reactive', 'shallowReactive'])

/**
 * Resolve an unchanged local variable to its initializer at the return site.
 *
 * @param node - The returned identifier.
 * @param owner - The composable owning the return.
 * @param sourceCode - The source code supplying lexical scope information.
 * @returns The initializer when the binding has a single local definition and
 * no other writes.
 */
function getLocalInitializer(
  node: TSESTree.Identifier,
  owner: FunctionNode,
  sourceCode: SourceCode,
): TSESTree.Expression | undefined {
  const variable = findScopeReference(node, sourceCode)?.resolved
  const definitions = variable?.defs.filter(
    definition => definition.isVariableDefinition !== false,
  )
  const definition = definitions?.[0]

  if (
    !variable ||
    definitions?.length !== 1 ||
    definition?.type !== 'Variable' ||
    definition.node.id.type !== 'Identifier' ||
    !definition.node.init ||
    definition.node.range[1] > node.range[0] ||
    sourceCode.getScope(definition.node).variableScope.block !== owner ||
    variable.references.some(
      reference => reference.isWrite() && !reference.init,
    )
  ) {
    return undefined
  }

  if (definition.parent.kind === 'var') {
    // A hoisted binding can be read even if its declaration never executed.
    // Require a preceding declaration in a block enclosing the return.
    const block = definition.parent.parent

    if (block?.type !== 'BlockStatement') {
      return undefined
    }

    let ancestor: TSESTree.Node | undefined = node.parent

    while (ancestor && ancestor !== block && ancestor !== owner) {
      ancestor = ancestor.parent
    }

    if (ancestor !== block) {
      return undefined
    }
  }

  return definition.node.init
}

export const noReactiveComposableReturn = createRule<
  [NoReactiveComposableReturnOptions],
  NoReactiveComposableReturnMessageId
>({
  name: 'no-reactive-composable-return',
  meta: {
    type: 'suggestion',
    docs: {
      recommended: false,
      description:
        'disallow returning Vue reactive proxies directly from composables.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          functionPattern: {
            description: 'Function binding pattern; defaults to ^use[A-Z].',
            type: 'string',
            format: 'regex',
          },
          ignoreNames: {
            description:
              'Exact function names to exclude; empty excludes nothing.',
            type: 'array',
            items: { type: 'string', minLength: 1 },
            uniqueItems: true,
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{}],
    messages: {
      unexpectedReactiveReturn:
        'Avoid returning the result of {{api}}() directly from "{{name}}". Return a plain object with refs to preserve reactivity when destructured.',
    },
  },
  defaultOptions: [{}],
  create(context, [options]) {
    const sourceCode = context.sourceCode
    const pattern = new RegExp(options.functionPattern ?? '^use[A-Z]')
    const ignored = new Set(options.ignoreNames)
    const globals = new Set(resolveVueGlobals(context.settings, REACTIVE_APIS))

    /**
     * Check the outermost value returned by a selected composable.
     *
     * @param owner - The function owning the return.
     * @param value - The returned value or concise arrow body.
     */
    function check(
      owner: FunctionNode | undefined,
      value: TSESTree.Node | null,
    ) {
      if (!owner || owner.generator || !value) {
        return
      }

      const name = getFunctionBindingName(owner)

      if (!name || !pattern.test(name) || ignored.has(name)) {
        return
      }

      const returned = unwrapExpression(value)
      const initializer =
        returned.type === 'Identifier'
          ? getLocalInitializer(returned, owner, sourceCode)
          : returned
      const call = initializer && unwrapExpression(initializer)

      if (call?.type !== 'CallExpression') {
        return
      }

      const identity = getCallIdentity(call, sourceCode)

      if (!identity) {
        return
      }

      const api = identity.exportedName ?? identity.classificationName

      if (
        (identity.source === 'vue' && REACTIVE_APIS.has(api)) ||
        (identity.isUnbound && globals.has(api))
      ) {
        context.report({
          node: returned,
          messageId: 'unexpectedReactiveReturn',
          data: { api, name },
        })
      }
    }

    return {
      ReturnStatement(node) {
        check(getReturnOwner(node), node.argument)
      },
      ArrowFunctionExpression(node) {
        check(node, node.body)
      },
    }
  },
})
