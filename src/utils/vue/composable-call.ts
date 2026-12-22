import { unwrapExpression } from '../ast/expressions.ts'
import { getCallIdentity } from './call-identity.ts'
import { getScriptVariableDefinitions } from './script-scope.ts'
import type { TSESTree } from '@typescript-eslint/utils'
import type { SourceCode } from '../../types/eslint.ts'

/** Resolve a direct or awaited composable call, excluding type-only bindings. */
export function getComposableCall(
  init: TSESTree.Expression,
  sourceCode: SourceCode,
) {
  const initializer = unwrapExpression(init)
  const awaited = initializer.type === 'AwaitExpression'
  const call = awaited ? unwrapExpression(initializer.argument) : initializer

  if (call.type !== 'CallExpression') {
    return
  }

  const callee = unwrapExpression(call.callee)
  const identity = getCallIdentity(call, sourceCode)

  if (!identity || (callee.type !== 'Identifier' && !identity.source)) {
    return
  }

  if (callee.type === 'Identifier' && !identity.source && !identity.isUnbound) {
    const definitions = getScriptVariableDefinitions(callee, sourceCode)

    if (
      !definitions.some(
        definition =>
          definition.type !== 'ImportBinding' &&
          definition.isVariableDefinition !== false,
      )
    ) {
      return
    }
  }

  const name =
    callee.type === 'Identifier' && identity.exportedName === 'default'
      ? identity.localName
      : identity.classificationName

  return {
    call,
    awaited,
    identity,
    name,
  }
}
