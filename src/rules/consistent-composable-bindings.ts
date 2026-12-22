import reservedIdentifiers from 'reserved-identifiers'
import { camelCase } from 'uncase'
import { getMemberName } from '../utils/ast/object-members.ts'
import { createRule } from '../utils/create-rule.ts'
import { getComposableCall } from '../utils/vue/composable-call.ts'
import { getSharedBooleanSetting } from '../utils/vue/globals.ts'
import type { TSESTree } from '@typescript-eslint/utils'
import type {
  ComposableBindingTarget,
  ConsistentComposableBindingsMessageId,
  ConsistentComposableBindingsOptions,
} from '../types/index.ts'
import type { CallIdentity } from '../utils/vue/call-identity.ts'

const reserved = reservedIdentifiers()

function isBindingName(value: string) {
  return (
    /^[$_\p{ID_Start}][$\u{200C}\u{200D}\p{ID_Continue}]*$/u.test(value) &&
    !reserved.has(value)
  )
}

const pattern = {
  type: 'string',
  format: 'regex',
  description: 'Regular expression for the local binding name.',
} as const
const rename = {
  type: 'string' as const,
  enum: ['always', 'never', 'allow'],
  description: 'Whether a property must, must not, or may be renamed.',
}
const strings = {
  type: 'array',
  uniqueItems: true,
  items: { type: 'string' },
} as const

function compileTarget(target: ComposableBindingTarget) {
  const names = target.names
    ? new Set(target.names)
    : new RegExp(target.functionPattern ?? '^use[A-Z]')
  const { destructure, name } = target
  const properties = new Map(
    Object.entries(destructure?.properties ?? {}).map(([key, property]) => [
      key,
      {
        rename: property.rename,
        pattern:
          property.pattern === undefined
            ? undefined
            : new RegExp(property.pattern),
      },
    ]),
  )

  return {
    ...target,
    matches(value: string) {
      return names instanceof Set ? names.has(value) : names.test(value)
    },
    name: name && name !== 'derived' ? new RegExp(name.pattern) : name,
    allowedKeys: destructure?.allowedKeys && new Set(destructure.allowedKeys),
    properties,
  }
}

type Target = ReturnType<typeof compileTarget>

export const consistentComposableBindings = createRule<
  [ConsistentComposableBindingsOptions],
  ConsistentComposableBindingsMessageId
>({
  name: 'consistent-composable-bindings',
  meta: {
    type: 'suggestion',
    docs: {
      recommended: false,
      description: 'enforce binding forms and names for composable results.',
    },
    schema: [
      {
        type: 'object',
        additionalProperties: false,
        properties: {
          targets: {
            type: 'array',
            description: 'Composable targets in increasing priority order.',
            items: {
              type: 'object',
              additionalProperties: false,
              not: { type: 'object', required: ['names', 'functionPattern'] },
              properties: {
                source: {
                  type: 'string',
                  minLength: 1,
                  description: 'Exact import source.',
                },
                names: {
                  ...strings,
                  minItems: 1,
                  items: { type: 'string' as const, minLength: 1 },
                  description: 'Exact function names.',
                },
                functionPattern: {
                  ...pattern,
                  description: 'Regular expression for function names.',
                },
                autoImport: {
                  type: 'boolean',
                  description: 'Override shared auto-import recognition.',
                },
                mode: {
                  type: 'string',
                  enum: ['direct', 'destructure', 'either'],
                  description: 'Allowed binding form.',
                },
                name: {
                  description: 'Naming convention for direct bindings.',
                  oneOf: [
                    { type: 'string', enum: ['derived'] },
                    {
                      type: 'object',
                      required: ['pattern'],
                      additionalProperties: false,
                      properties: { pattern },
                    },
                  ],
                },
                destructure: {
                  type: 'object',
                  description: 'Restrictions on first-level object bindings.',
                  additionalProperties: false,
                  properties: {
                    allowedKeys: {
                      ...strings,
                      description: 'Permitted static property keys.',
                    },
                    allowRest: {
                      type: 'boolean',
                      description: 'Allow object rest bindings.',
                    },
                    rename,
                    properties: {
                      description: 'Overrides keyed by original property name.',
                      type: 'object',
                      additionalProperties: {
                        type: 'object',
                        additionalProperties: false,
                        properties: { rename, pattern },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    ],
    defaultOptions: [{ targets: [] }],
    messages: {
      expectedDirect: 'Bind the result of "{{name}}" to a single variable.',
      expectedDestructure:
        'Use object destructuring for the result of "{{name}}".',
      expectedName:
        'Expected the result of "{{name}}" to be named "{{expected}}".',
      expectedPattern: 'Expected binding "{{binding}}" to match "{{pattern}}".',
      unexpectedKey:
        'Property "{{key}}" cannot be destructured from "{{name}}".',
      unexpectedRest: 'Rest bindings are not allowed for "{{name}}".',
      expectedRename:
        'Rename property "{{key}}" when destructuring "{{name}}".',
      unexpectedRename:
        'Keep the original name of property "{{key}}" when destructuring "{{name}}".',
    },
  },
  defaultOptions: [{ targets: [] }],
  create(context, [options]) {
    if (!options.targets?.length) {
      return {}
    }

    const autoImport = getSharedBooleanSetting(context.settings, 'autoImport')
    const targets = options.targets.map(compileTarget).reverse()

    function resolveTarget(name: string, identity: CallIdentity) {
      const target = targets.find(
        item =>
          item.matches(name) &&
          (identity.isUnbound ||
            item.source === undefined ||
            item.source === identity.source),
      )

      // An explicit opt-out on the winning target must not fall back to an earlier one.
      if (identity.isUnbound && !(target?.autoImport ?? autoImport)) {
        return
      }

      return target
    }

    function checkDirectBinding(
      id: TSESTree.Identifier,
      name: string,
      target: Target,
    ) {
      if (target.name === 'derived') {
        const expected = camelCase(name.replace(/^use/u, ''))

        if (id.name !== expected && isBindingName(expected)) {
          context.report({
            node: id,
            messageId: 'expectedName',
            data: { name, expected },
          })
        }
      } else if (target.name && !target.name.test(id.name)) {
        context.report({
          node: id,
          messageId: 'expectedPattern',
          data: { binding: id.name, pattern: target.name.source },
        })
      }
    }

    function checkPropertyBinding(
      property: TSESTree.Property,
      name: string,
      target: Target,
    ) {
      const key = getMemberName(property)

      if (key === undefined) {
        return
      }

      if (target.allowedKeys && !target.allowedKeys.has(key)) {
        context.report({
          node: property.key,
          messageId: 'unexpectedKey',
          data: { name, key },
        })
      }

      const binding =
        property.value.type === 'AssignmentPattern'
          ? property.value.left
          : property.value

      if (binding.type !== 'Identifier') {
        return
      }

      const override = target.properties.get(key)
      const policy = override?.rename ?? target.destructure?.rename

      if (binding.name === key) {
        if (policy === 'always') {
          context.report({
            node: binding,
            messageId: 'expectedRename',
            data: { name, key },
          })
        }

        return
      }

      if (policy === 'never' && isBindingName(key)) {
        context.report({
          node: binding,
          messageId: 'unexpectedRename',
          data: { name, key },
        })
      } else if (override?.pattern && !override.pattern.test(binding.name)) {
        context.report({
          node: binding,
          messageId: 'expectedPattern',
          data: { binding: binding.name, pattern: override.pattern.source },
        })
      }
    }

    function checkDestructure(
      id: TSESTree.ObjectPattern,
      name: string,
      target: Target,
    ) {
      if (!target.destructure) {
        return
      }

      for (const property of id.properties) {
        if (property.type === 'Property') {
          checkPropertyBinding(property, name, target)
        } else if (target.destructure.allowRest === false) {
          context.report({
            node: property,
            messageId: 'unexpectedRest',
            data: { name },
          })
        }
      }
    }

    return {
      VariableDeclarator({ id, init }) {
        if (!init) {
          return
        }

        const resolved = getComposableCall(init, context.sourceCode)

        if (!resolved) {
          return
        }

        const { name, identity } = resolved
        const target = resolveTarget(name, identity)

        if (!target) {
          return
        }

        if (target.mode === 'direct' && id.type !== 'Identifier') {
          context.report({
            node: id,
            messageId: 'expectedDirect',
            data: { name },
          })
        } else if (
          target.mode === 'destructure' &&
          id.type !== 'ObjectPattern'
        ) {
          context.report({
            node: id,
            messageId: 'expectedDestructure',
            data: { name },
          })
        } else if (id.type === 'Identifier') {
          checkDirectBinding(id, name, target)
        } else if (id.type === 'ObjectPattern') {
          checkDestructure(id, name, target)
        }
      },
    }
  },
})
