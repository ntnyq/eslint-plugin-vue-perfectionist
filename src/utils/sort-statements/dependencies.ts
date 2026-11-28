import { isNil } from '@ntnyq/utils'
import { ASTUtils } from '@typescript-eslint/utils'
import { isFunctionNode, unwrapExpression } from '../ast/expressions.ts'
import { getChildren } from '../ast/traversal.ts'
import { getCallIdentity } from '../vue/call-identity.ts'
import type { TSESLint, TSESTree } from '@typescript-eslint/utils'
import type { SourceCode } from '../../types/eslint.ts'
import type { ResolvedOptions, Statement } from './types.ts'

/**
 * Find a function node directly or through a variable initializer.
 *
 * @param node - The function or variable declarator to inspect.
 * @returns The function node, or undefined when the node does not initialize a
 * function.
 */
function resolveFunctionNode(node: TSESTree.Node): TSESTree.Node | undefined {
  if (isFunctionNode(node)) {
    return node
  }

  if (node.type === 'VariableDeclarator' && node.init) {
    return resolveFunctionNode(unwrapExpression(node.init))
  }

  return undefined
}

/**
 * Missing options are known defaults; unresolved options may enable immediate
 * execution, so callers must conservatively keep their callback dependencies.
 *
 * @param node - The options argument, or undefined when omitted.
 * @param sourceCode - The source code providing scope information for static
 * evaluation.
 * @returns The static options object, an empty object for absent or nullish
 * options, or undefined when unresolved.
 */
function getCallOptions(
  node: TSESTree.Node | undefined,
  sourceCode: SourceCode,
): object | undefined {
  if (!node) {
    return {}
  }

  const result = ASTUtils.getStaticValue(
    unwrapExpression(node),
    sourceCode.getScope(node),
  )

  if (!result) {
    return undefined
  }

  if (isNil(result.value)) {
    return {}
  }

  return typeof result.value === 'object' ? result.value : undefined
}

/**
 * Index immutable lexical references once per file, then build each partition's
 * runtime dependencies without scanning unrelated declarations again.
 *
 * @param sourceCode - The source providing references, scopes, and visitor keys.
 * @param options - The Vue import and global recognition options.
 * @returns An analyzer that keeps dependencies local to each supplied partition.
 */
export function createDependencyAnalyzer(
  sourceCode: SourceCode,
  options: ResolvedOptions,
): (statements: Statement[]) => Map<Statement, Set<Statement>> {
  const references = new Map<TSESTree.Node, TSESLint.Scope.Reference>()
  const variablesByDeclaration = new Map<
    TSESTree.Node,
    Set<TSESLint.Scope.Variable>
  >()

  for (const scope of sourceCode.scopeManager?.scopes ?? []) {
    for (const reference of scope.references) {
      references.set(reference.identifier, reference)
    }

    for (const variable of scope.variables) {
      for (const definition of variable.defs) {
        if (definition.type === 'Parameter') {
          continue
        }

        const declaration =
          definition.type === 'Variable'
            ? definition.node.parent
            : definition.node

        if (!declaration) {
          continue
        }

        const variables = variablesByDeclaration.get(declaration) ?? new Set()

        variables.add(variable)
        variablesByDeclaration.set(declaration, variables)
      }
    }
  }

  return function buildDependencies(statements) {
    const declarations = new Map<TSESLint.Scope.Variable, Statement>()

    for (const statement of statements) {
      for (const variable of variablesByDeclaration.get(statement.node) ?? []) {
        if (!declarations.has(variable)) {
          declarations.set(variable, statement)
        }
      }
    }

    const dependencies = new Map<Statement, Set<Statement>>()

    for (const statement of statements) {
      const required = new Set<Statement>()

      dependencies.set(statement, required)

      if (statement.selector === 'type' || statement.selector === 'interface') {
        continue
      }

      const visitedFunctions = new Set<TSESTree.Node>()
      /**
       * Visit a called function directly or through its resolved local
       * definitions.
       *
       * @param node - The callee or callback expression, or undefined when
       * absent.
       */
      const visitFunction = (node: TSESTree.Node | undefined) => {
        if (!node) {
          return
        }

        const expression = unwrapExpression(node)

        if (isFunctionNode(expression)) {
          visit(expression, true)

          return
        }

        const variable = references.get(expression)?.resolved

        for (const definition of variable?.defs ?? []) {
          if (!['FunctionName', 'Variable'].includes(definition.type)) {
            continue
          }

          const fn = resolveFunctionNode(definition.node)

          if (fn) {
            visit(fn, true)
          }
        }
      }

      /**
       * Collect immediate runtime reads while avoiding deferred and recursive
       * functions.
       *
       * @param node - The AST node to visit.
       * @param executeFunction - Whether this function node executes immediately;
       * defaults to false.
       */
      function visit(node: TSESTree.Node, executeFunction = false) {
        if (isFunctionNode(node) && !executeFunction) {
          return
        }

        if (isFunctionNode(node)) {
          if (visitedFunctions.has(node)) {
            return
          }

          visitedFunctions.add(node)
        }

        const reference = references.get(node)

        if (
          reference?.resolved &&
          reference.isRead() &&
          reference.isValueReference !== false
        ) {
          const dependency = declarations.get(reference.resolved)

          if (
            dependency &&
            dependency !== statement &&
            dependency.node.type !== 'FunctionDeclaration'
          ) {
            required.add(dependency)
          }
        }

        if (node.type === 'CallExpression') {
          visitFunction(node.callee)

          const identity = getCallIdentity(node, sourceCode)
          const isVueCall =
            identity &&
            ((identity.source &&
              options.vueImportSources.includes(identity.source)) ||
              (identity.isUnbound &&
                options.vueGlobals.includes(identity.classificationName)))

          if (isVueCall) {
            const first = node.arguments[0]

            if (identity.classificationName === 'watch') {
              const source = first ? unwrapExpression(first) : undefined

              if (source?.type === 'ArrayExpression') {
                source.elements.forEach(
                  /**
                   * Visit a watch source array element as an immediately evaluated
                   * getter.
                   *
                   * @param element - The source element, or null for an array hole.
                   */
                  element => visitFunction(element ?? undefined),
                )
              } else {
                visitFunction(source)
              }

              const callOptions = getCallOptions(node.arguments[2], sourceCode)

              if (
                !callOptions ||
                ('immediate' in callOptions && callOptions.immediate)
              ) {
                visitFunction(node.arguments[1])
              }
            } else if (identity.classificationName === 'watchEffect') {
              const callOptions = getCallOptions(node.arguments[1], sourceCode)

              if (
                !callOptions ||
                !('flush' in callOptions) ||
                callOptions.flush !== 'post'
              ) {
                visitFunction(first)
              }
            } else if (
              ['watchSyncEffect', 'customRef'].includes(
                identity.classificationName,
              )
            ) {
              visitFunction(first)
            }
          }
        }

        for (const child of getChildren(node, sourceCode)) {
          visit(child)
        }
      }

      visit(statement.node)
    }

    return dependencies
  }
}

/**
 * Stable topological selection prefers style order only among ready statements.
 * A cyclic remainder is kept verbatim instead of forcing an invalid move.
 *
 * @param statements - The statements in original order.
 * @param dependencies - The prerequisite statements required by each statement.
 * @param compare - The style comparator used to choose among ready statements.
 * @returns The dependency-respecting order, preserving original order for a
 * cyclic remainder.
 */
export function sortByDependencies(
  statements: Statement[],
  dependencies: Map<Statement, Set<Statement>>,
  compare: (left: Statement, right: Statement) => number,
): Statement[] {
  interface RankedStatement {
    statement: Statement
    rank: number
    remaining: number
    dependents: RankedStatement[]
  }
  const ordered = statements.toSorted(compare)
  const entries = new Map<Statement, RankedStatement>(
    ordered.map((statement, rank) => [
      statement,
      { statement, rank, remaining: 0, dependents: [] },
    ]),
  )
  let edgeCount = 0

  for (const entry of entries.values()) {
    for (const dependency of dependencies.get(entry.statement) ?? []) {
      const prerequisite = entries.get(dependency)

      // Dependencies outside this partition are already satisfied.
      if (prerequisite) {
        entry.remaining++
        prerequisite.dependents.push(entry)
        edgeCount++
      }
    }
  }

  if (!edgeCount) {
    return ordered
  }

  // Numeric ranks encode the stable style order. The heap only contains ready
  // statements, including newly unblocked ones before the next selection.
  const ready: RankedStatement[] = []

  function push(entry: RankedStatement) {
    let position = ready.length

    ready.push(entry)

    while (position > 0) {
      const parent = Math.floor((position - 1) / 2)
      const previous = ready[parent]

      if (!previous || previous.rank <= entry.rank) {
        break
      }

      ready[position] = previous
      position = parent
    }

    ready[position] = entry
  }

  function pop(): RankedStatement | undefined {
    const first = ready[0]
    const last = ready.pop()

    if (ready.length && last) {
      let position = 0

      while (position * 2 + 1 < ready.length) {
        const leftIndex = position * 2 + 1
        const left = ready[leftIndex]
        const right = ready[leftIndex + 1]

        if (!left) {
          break
        }

        const useRight = right && right.rank < left.rank
        const child = useRight ? right : left

        if (last.rank <= child.rank) {
          break
        }

        ready[position] = child
        position = useRight ? leftIndex + 1 : leftIndex
      }

      ready[position] = last
    }

    return first
  }

  for (const entry of entries.values()) {
    if (entry.remaining === 0) {
      push(entry)
    }
  }

  const pending = new Set(statements)
  const sorted: Statement[] = []

  while (ready.length) {
    const entry = pop()

    if (!entry) {
      break
    }

    sorted.push(entry.statement)
    pending.delete(entry.statement)

    for (const dependent of entry.dependents) {
      dependent.remaining--

      if (dependent.remaining === 0) {
        push(dependent)
      }
    }
  }

  return [...sorted, ...statements.filter(statement => pending.has(statement))]
}
