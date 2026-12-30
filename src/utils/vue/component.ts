import { COMPONENT_NATIVE_TAGS } from '../../constants/component-native-tags.ts'
import { getStaticStringValue } from '../ast/expressions.ts'
import { hyphenateName } from './names.ts'
import { isInVPre } from './v-pre.ts'
import type { AST } from 'vue-eslint-parser'

/**
 * Resolve a component identity while excluding native tags, slot outlets, and
 * v-pre content.
 *
 * @param element - The template element to inspect.
 * @returns The hyphenated component name, or undefined when the identity is
 * unsupported or ambiguous.
 */
export function resolveComponentName(
  element: AST.VElement,
): string | undefined {
  // Only the lowercase spelling is a slot outlet; Slot remains a component.
  if (element.rawName === 'slot' || isInVPre(element)) {
    return undefined
  }

  // Vue's findProp matches the exact spelling and only static arguments.
  // A computed argument such as :['is'] remains an ordinary binding.
  const identities = element.startTag.attributes.filter(attribute =>
    attribute.directive
      ? attribute.key.name.name === 'bind' &&
        attribute.key.argument?.type === 'VIdentifier' &&
        attribute.key.argument.rawName === 'is'
      : attribute.key.rawName === 'is',
  )
  const identity = identities[0]

  if (element.rawName !== 'component' && element.rawName !== 'Component') {
    const value = identity?.directive ? undefined : identity?.value?.value

    if (value?.startsWith('vue:')) {
      const name = value.slice('vue:'.length)

      return identities.length === 1 && name ? hyphenateName(name) : undefined
    }

    return COMPONENT_NATIVE_TAGS.has(element.rawName)
      ? undefined
      : hyphenateName(element.rawName)
  }

  if (identities.length !== 1 || !identity) {
    return undefined
  }

  const name = identity.directive
    ? identity.value?.expression
      ? getStaticStringValue(identity.value.expression)
      : undefined
    : identity.value?.value

  return name && !COMPONENT_NATIVE_TAGS.has(name)
    ? hyphenateName(name)
    : undefined
}
