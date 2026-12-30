import { COMPONENT_NAME_SCHEMA } from '../constants/component-schema.ts'
import { createRule } from '../utils/create-rule.ts'
import { resolveComponentName } from '../utils/vue/component.ts'
import { hyphenateName } from '../utils/vue/names.ts'
import { hasTemplateVisitor } from '../utils/vue/parser-services.ts'
import type {
  NoRestrictedComponentsMessageId,
  NoRestrictedComponentsOptions,
  RestrictedComponent,
} from '../types/index.ts'

export const noRestrictedComponents = createRule<
  [NoRestrictedComponentsOptions],
  NoRestrictedComponentsMessageId
>({
  name: 'no-restricted-components',
  meta: {
    type: 'suggestion',
    docs: {
      recommended: false,
      description: 'disallow specified components in Vue templates.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          components: {
            type: 'array',
            description:
              'Component names to disallow, with optional hints. Defaults to an empty list; the last entry for a name wins.',
            items: {
              anyOf: [
                COMPONENT_NAME_SCHEMA,
                {
                  type: 'object',
                  properties: {
                    name: COMPONENT_NAME_SCHEMA,
                    message: {
                      type: 'string',
                      description: 'Hint appended to the default diagnostic.',
                    },
                  },
                  required: ['name'],
                  additionalProperties: false,
                },
              ],
            },
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{}],
    messages: {
      restrictedComponent: 'Component <{{name}}> is not allowed.{{message}}',
    },
  },
  defaultOptions: [{}],
  create(context, [options]) {
    const sourceCode = context.sourceCode
    const services = sourceCode.parserServices

    if (!hasTemplateVisitor(services) || !options.components?.length) {
      return {}
    }

    const components = new Map<string, RestrictedComponent>()

    for (const entry of options.components) {
      const component = typeof entry === 'string' ? { name: entry } : entry

      components.set(hyphenateName(component.name), component)
    }

    return services.defineTemplateBodyVisitor({
      VElement(node) {
        const name = resolveComponentName(node)
        const restriction = name && components.get(name)

        if (!restriction) {
          return
        }

        const { message } = restriction
        const start = node.startTag.range[0] + 1

        context.report({
          loc: {
            start: sourceCode.getLocFromIndex(start),
            end: sourceCode.getLocFromIndex(start + node.rawName.length),
          },
          messageId: 'restrictedComponent',
          data: {
            name: restriction.name,
            message: message ? ` ${message}` : '',
          },
        })
      },
    })
  },
})
