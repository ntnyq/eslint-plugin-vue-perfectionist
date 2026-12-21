import { COMPONENT_NAMES_SCHEMA } from '../constants/component-schema.ts'
import { analyzeComponentBindings } from '../utils/component-props/bindings.ts'
import { compilePropTargets } from '../utils/component-props/config.ts'
import { createRule } from '../utils/create-rule.ts'
import { resolveComponentName } from '../utils/vue/component.ts'
import { hasTemplateVisitor } from '../utils/vue/parser-services.ts'
import type {
  NoRestrictedComponentPropsMessageId,
  NoRestrictedComponentPropsOptions,
} from '../types/index.ts'

export const noRestrictedComponentProps = createRule<
  [NoRestrictedComponentPropsOptions],
  NoRestrictedComponentPropsMessageId
>({
  name: 'no-restricted-component-props',
  meta: {
    type: 'suggestion',
    docs: {
      recommended: false,
      description: 'disallow configured props at Vue component usage sites.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          targets: {
            type: 'array',
            description: 'Component contracts; an empty array disables checks.',
            items: {
              type: 'object',
              properties: {
                components: COMPONENT_NAMES_SCHEMA,
                message: {
                  type: 'string',
                  description: 'Hint appended to the default diagnostic.',
                },
                props: {
                  ...COMPONENT_NAMES_SCHEMA,
                  description: 'Restricted prop names.',
                },
              },
              required: ['components', 'props'],
              additionalProperties: false,
            },
          },
          unknownBindings: {
            type: 'string',
            enum: ['report', 'ignore'],
            description:
              'How to handle bindings that may provide a restricted prop.',
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{}],
    messages: {
      restrictedProp:
        'Component <{{component}}> does not allow prop "{{prop}}".{{message}}',
      unverifiableRestrictedProp:
        'Cannot verify that restricted prop "{{prop}}" is absent from <{{component}}>.{{message}}',
    },
  },
  defaultOptions: [{}],
  create(context, [options]) {
    const targets = compilePropTargets(options.targets ?? [])
    const services = context.sourceCode.parserServices

    if (!targets.size || !hasTemplateVisitor(services)) {
      return {}
    }

    return services.defineTemplateBodyVisitor({
      VElement(node) {
        const component = resolveComponentName(node)
        const props = component && targets.get(component)

        if (!props) {
          return
        }

        const bindings = analyzeComponentBindings(
          node,
          props.keys(),
          context.sourceCode,
        )

        for (const [name, prop] of props) {
          const binding = bindings.get(name)

          if (
            !binding ||
            binding.presence === 'absent' ||
            (binding.presence === 'unknown' &&
              options.unknownBindings !== 'report')
          ) {
            continue
          }

          context.report({
            loc: binding.presenceLoc ?? binding.value.node.loc,
            messageId:
              binding.presence === 'present'
                ? 'restrictedProp'
                : 'unverifiableRestrictedProp',
            data: {
              component: node.rawName,
              prop: prop.name,
              message: prop.message ? ` ${prop.message}` : '',
            },
          })
        }
      },
    })
  },
})
