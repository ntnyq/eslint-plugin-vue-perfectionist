import { CALLBACK_APIS } from '../constants/callback-apis.ts'
import {
  getOuterExpression,
  isFunctionNode,
  isPrimitiveConstant,
  unwrapExpression,
} from '../utils/ast/expressions.ts'
import { findScopeReference } from '../utils/ast/scope.ts'
import { createRule } from '../utils/create-rule.ts'
import { getCallIdentity } from '../utils/vue/call-identity.ts'
import { resolveVueGlobals } from '../utils/vue/globals.ts'
import { getReachableWatcherPoints } from '../utils/watcher-cleanup-flow.ts'
import type { TSESLint, TSESTree } from '@typescript-eslint/utils'
import type { NoWatcherCleanupAfterAwaitMessageId } from '../types/index.ts'
import type { FinalizerFlow, FlowPoint } from '../utils/watcher-cleanup-flow.ts'

interface CodePath extends TSESLint.CodePath {
  origin?:
    | 'program'
    | 'function'
    | 'class-field-initializer'
    | 'class-static-block'
}

interface CodePathSegment extends TSESLint.CodePathSegment {
  allNextSegments?: CodePathSegment[]
  allPrevSegments?: CodePathSegment[]
}

interface SegmentFlow {
  entry: FlowPoint
  current: FlowPoint
  jumpFinalizers?: FinalizerFlow[]
}

interface FlowBoundary {
  segment: CodePathSegment
  before: FlowPoint
  after: FlowPoint
}

type Destructuring = TSESTree.AssignmentExpression | TSESTree.VariableDeclarator

interface DestructuringFlow {
  patternEntry: FlowBoundary[]
  valueEntry?: FlowBoundary[]
}

interface WatcherCodePath {
  activeSegments: Map<CodePathSegment, SegmentFlow>
  segments: Map<CodePathSegment, SegmentFlow>
  activeFinalizer: FinalizerFlow | undefined
  cleanupCalls: Map<TSESTree.CallExpression, FlowPoint[]>
  unmodeledJumps: UnmodeledJump[]
  exceptions: ExceptionFlow[]
  staticInitialization?: {
    root: TSESTree.Node
    exceptionExit: FlowPoint
  }
  hasAwait: boolean
}

interface StaticInitializationResult {
  root: TSESTree.Node
  cleanupCalls: TSESTree.CallExpression[]
  canThrow: boolean
  canComplete: boolean
}

interface ExceptionRoute {
  handler?: TSESTree.CatchClause
  finalizers: TSESTree.BlockStatement[]
}

interface ExceptionFlow extends ExceptionRoute {
  segment: CodePathSegment
  point: FlowPoint
}

function createWatcherCodePath(): WatcherCodePath {
  return {
    activeSegments: new Map(),
    segments: new Map(),
    activeFinalizer: undefined,
    cleanupCalls: new Map(),
    unmodeledJumps: [],
    exceptions: [],
    hasAwait: false,
  }
}

/**
 * Link ESLint's completed segment graph, including loop back edges.
 * Unreachable segments within a finalizer can run via a corrected jump.
 */
function linkSegments(watcher: WatcherCodePath) {
  for (const [segment, flow] of watcher.segments) {
    for (const next of segment.allNextSegments ?? segment.nextSegments) {
      if (segment.reachable && !next.reachable) {
        continue
      }

      const successor = watcher.segments.get(next)?.entry

      if (successor && flow.jumpFinalizers) {
        flow.current.jumps ??= []
        flow.current.jumps.push({
          target: successor,
          finalizers: flow.jumpFinalizers,
        })
      } else if (successor) {
        flow.current.next.add(successor)
      }
    }
  }
}

function getCurrentPoints(watcher: WatcherCodePath) {
  return [...watcher.activeSegments.values()].map(flow => flow.current)
}

/**
 * Mark an evaluation boundary even if ESLint keeps it inside one segment.
 */
function splitCurrentPoints(watcher: WatcherCodePath): FlowBoundary[] {
  return [...watcher.activeSegments].map(([segment, flow]) => {
    const before = flow.current
    const after: FlowPoint = {
      next: new Set(),
      finalizer: watcher.activeFinalizer,
    }

    before.next.add(after)
    flow.current = after

    return {
      segment,
      before,
      after,
    }
  })
}

/**
 * Rule out trivially non-throwing syntax. Expressions and statements with
 * uncertain evaluation stay eligible for the synthetic exception path.
 */
function mayThrowOnEvaluation(node: TSESTree.Node): boolean {
  const expression = unwrapExpression(node)

  switch (expression.type) {
    case 'ArrayExpression':
      return expression.elements.some(
        element => element !== null && mayThrowOnEvaluation(element),
      )
    case 'AwaitExpression':
      return !isPrimitiveConstant(expression.argument)
    case 'BlockStatement':
      return expression.body.some(mayThrowOnEvaluation)
    case 'ExpressionStatement':
      return mayThrowOnEvaluation(expression.expression)
    case 'IfStatement':
      return (
        mayThrowOnEvaluation(expression.test) ||
        mayThrowOnEvaluation(expression.consequent) ||
        (expression.alternate !== null &&
          mayThrowOnEvaluation(expression.alternate))
      )
    case 'LabeledStatement':
      return mayThrowOnEvaluation(expression.body)
    case 'ObjectExpression':
      return expression.properties.some(
        property =>
          property.type === 'SpreadElement' ||
          (property.computed && !isPrimitiveConstant(property.key)) ||
          mayThrowOnEvaluation(property.value),
      )
    case 'ReturnStatement':
      return (
        expression.argument !== null &&
        mayThrowOnEvaluation(expression.argument)
      )
    case 'SequenceExpression':
      return expression.expressions.some(mayThrowOnEvaluation)
    case 'VariableDeclaration':
      return (
        expression.kind === 'using' ||
        expression.kind === 'await using' ||
        expression.declarations.some(
          declaration =>
            declaration.id.type !== 'Identifier' ||
            (declaration.init !== null &&
              mayThrowOnEvaluation(declaration.init)),
        )
      )
    case 'VariableDeclarator':
      return (
        expression.parent.kind === 'using' ||
        expression.parent.kind === 'await using' ||
        (expression.id.type !== 'Identifier' &&
          (expression.init !== null ||
            expression.parent.parent.type === 'ForInStatement' ||
            expression.parent.parent.type === 'ForOfStatement'))
      )
    case 'ArrowFunctionExpression':
    case 'BreakStatement':
    case 'ContinueStatement':
    case 'DebuggerStatement':
    case 'EmptyStatement':
    case 'FunctionDeclaration':
    case 'FunctionExpression':
      return false
    default:
      return !isPrimitiveConstant(expression)
  }
}

/**
 * Follow ESLint's predecessors back to the source in the same completion
 * path. The normal and abrupt executions of a finalizer are parallel.
 */
function findPredecessor(
  segment: CodePathSegment,
  sources: ReadonlySet<CodePathSegment>,
) {
  const visited = new Set([segment])

  for (const current of visited) {
    if (sources.has(current)) {
      return current
    }

    for (const previous of current.allPrevSegments ?? current.prevSegments) {
      visited.add(previous)
    }
  }

  return undefined
}

/**
 * Find the handler and any finalizers that run while propagating an exception.
 */
function getExceptionRoute(
  node: TSESTree.Node,
  boundary?: TSESTree.Node,
): ExceptionRoute {
  const finalizers: TSESTree.BlockStatement[] = []
  let child = node

  for (let parent = child.parent; parent; parent = child.parent) {
    if (child === boundary || isFunctionNode(parent)) {
      break
    }

    if (parent.type === 'TryStatement' && child !== parent.finalizer) {
      if (child === parent.block && parent.handler) {
        return {
          handler: parent.handler,
          finalizers,
        }
      }

      if (parent.finalizer) {
        finalizers.push(parent.finalizer)
      }
    }

    child = parent
  }

  return {
    finalizers,
  }
}

function isStaticInitialization(codePath: CodePath, node: TSESTree.Node) {
  return (
    codePath.origin === 'class-static-block' ||
    (codePath.origin === 'class-field-initializer' &&
      node.parent?.type === 'PropertyDefinition' &&
      node.parent.static)
  )
}

function getDestructuring(
  node: TSESTree.ArrayPattern | TSESTree.ObjectPattern,
) {
  const pattern = getOuterExpression(node)
  const parent = pattern.parent

  if (
    (parent?.type === 'AssignmentExpression' && parent.left === pattern) ||
    (parent?.type === 'VariableDeclarator' &&
      parent.id === pattern &&
      parent.init)
  ) {
    return parent
  }

  return undefined
}

/**
 * Nested defaults have their own evaluation order within a binding pattern.
 * Keep awaits within those patterns outside the analysis.
 */
function isInDestructuringPattern(node: TSESTree.AwaitExpression) {
  for (
    let parent: TSESTree.Node | undefined = node.parent;
    parent;
    parent = parent.parent
  ) {
    if (parent.type === 'ArrayPattern' || parent.type === 'ObjectPattern') {
      return true
    }

    if (isFunctionNode(parent)) {
      break
    }
  }

  return false
}

type Jump = TSESTree.BreakStatement | TSESTree.ContinueStatement

interface UnmodeledJump {
  source: FlowPoint
  finalizers: FinalizerFlow[]
  exit?: TSESTree.Node
  resume?: TSESTree.Node
}

function getJumpRoute(node: Jump) {
  const finalizers: TSESTree.BlockStatement[] = []
  let child: TSESTree.Node = node

  for (
    let parent: TSESTree.Node | undefined = child.parent;
    parent;
    parent = child.parent
  ) {
    if (
      node.label
        ? parent.type === 'LabeledStatement' &&
          parent.label.name === node.label.name
        : parent.type === 'ForStatement' ||
          parent.type === 'ForOfStatement' ||
          parent.type === 'ForInStatement' ||
          parent.type === 'WhileStatement' ||
          parent.type === 'DoWhileStatement' ||
          (node.type === 'BreakStatement' && parent.type === 'SwitchStatement')
    ) {
      return {
        destination: parent,
        finalizers,
      }
    }

    if (
      parent.type === 'TryStatement' &&
      parent.finalizer &&
      parent.finalizer !== child
    ) {
      finalizers.push(parent.finalizer)
    }

    child = parent
  }

  return undefined
}

function getContinueTarget(destination: TSESTree.Node) {
  while (destination.type === 'LabeledStatement') {
    destination = destination.body
  }

  switch (destination.type) {
    case 'DoWhileStatement':
    case 'WhileStatement':
      return {
        resume: destination.test,
      }
    case 'ForStatement':
      return {
        resume: destination.update ?? destination.test ?? destination.body,
      }
    case 'ForInStatement':
    case 'ForOfStatement':
      // Taking another iteration and finishing iteration are both possible.
      return {
        resume: destination.left,
        exit: destination,
      }
    default:
      return {}
  }
}

export const noWatcherCleanupAfterAwait = createRule<
  [],
  NoWatcherCleanupAfterAwaitMessageId
>({
  name: 'no-watcher-cleanup-after-await',
  meta: {
    type: 'problem',
    docs: {
      recommended: false,
      description:
        'disallow calling onWatcherCleanup after await in inline Vue watcher callbacks.',
    },
    schema: [],
    messages: {
      cleanupAfterAwait:
        "Call onWatcherCleanup() before awaiting or use the watcher callback's onCleanup parameter.",
    },
  },
  defaultOptions: [],
  create(context) {
    const watcherIndices = new Map(Object.entries(CALLBACK_APIS.watch))
    const vueGlobals = new Set(
      resolveVueGlobals(context.settings, [
        ...watcherIndices.keys(),
        'onWatcherCleanup',
      ]),
    )
    const watchers = new Map<TSESLint.CodePath, WatcherCodePath>()
    const tryEntries = new WeakMap<TSESTree.CatchClause, Set<CodePathSegment>>()
    const catchEntries = new WeakMap<TSESTree.CatchClause, FlowBoundary[]>()
    const finalizers = new WeakMap<TSESTree.BlockStatement, FinalizerFlow>()
    const destructuring = new WeakMap<Destructuring, DestructuringFlow>()
    const jumpResumes = new WeakMap<TSESTree.Node, FlowPoint[]>()
    const jumpExits = new WeakMap<TSESTree.Node, FlowPoint[]>()
    const pendingJumpExits = new WeakSet<TSESTree.Node>()
    const staticInitializations = new WeakMap<
      TSESTree.ClassBody,
      StaticInitializationResult[]
    >()
    let activeWatcher: WatcherCodePath | undefined

    function getVueApi(node: TSESTree.CallExpression) {
      const identity = getCallIdentity(node, context.sourceCode)

      if (identity?.source === 'vue') {
        return identity.exportedName
      }

      if (identity?.isUnbound && vueGlobals.has(identity.localName)) {
        return identity.localName
      }

      return undefined
    }

    function isInlineWatcher(node: TSESTree.Node) {
      if (
        (node.type !== 'ArrowFunctionExpression' &&
          node.type !== 'FunctionExpression') ||
        !node.async ||
        node.generator
      ) {
        return false
      }

      const argument = getOuterExpression(node)
      const call = argument.parent

      if (call?.type !== 'CallExpression') {
        return false
      }

      const api = getVueApi(call)
      const index = api === undefined ? undefined : watcherIndices.get(api)

      return (
        index !== undefined &&
        call.arguments[index] === argument &&
        call.arguments
          .slice(0, index)
          .every(arg => arg.type !== 'SpreadElement')
      )
    }

    function getFinalizer(block: TSESTree.BlockStatement) {
      let finalizer = finalizers.get(block)

      if (!finalizer) {
        finalizer = {
          parent: undefined,
          entries: [],
          exits: new Set(),
        }
        finalizers.set(block, finalizer)
      }

      return finalizer
    }

    function startSegment(segment: CodePathSegment) {
      if (activeWatcher) {
        const entry: FlowPoint = {
          next: new Set(),
          finalizer: activeWatcher.activeFinalizer,
        }
        const flow = { entry, current: entry }

        activeWatcher.segments.set(segment, flow)
        activeWatcher.activeSegments.set(segment, flow)
      }
    }

    function endSegment(segment: CodePathSegment) {
      activeWatcher?.activeSegments.delete(segment)
    }

    function recordException(node: TSESTree.Node, allowCoercion = false) {
      const watcher = activeWatcher

      if (
        !watcher?.activeSegments.size ||
        !(allowCoercion
          ? !isPrimitiveConstant(node)
          : mayThrowOnEvaluation(node))
      ) {
        return
      }

      const initialization = watcher.staticInitialization
      const route = getExceptionRoute(node, initialization?.root)

      if (!route.handler && !route.finalizers.length && !initialization) {
        return
      }

      if (node.type === 'Identifier') {
        const reference = findScopeReference(node, context.sourceCode)

        if (!reference?.isRead() || reference.isValueReference === false) {
          return
        }
      }

      for (const [segment, flow] of watcher.activeSegments) {
        watcher.exceptions.push({ ...route, segment, point: flow.current })
      }
    }

    function recordCoercion(node: TSESTree.Node) {
      recordException(node, true)
    }

    function recordCatchEntry(clause: TSESTree.CatchClause) {
      const watcher = activeWatcher

      if (!watcher) {
        return
      }

      const boundaries = splitCurrentPoints(watcher)

      catchEntries.set(clause, boundaries)

      if (!mayThrowOnEvaluation(clause.parent.block)) {
        // ESLint can create a catch segment from normal try completion even
        // when nothing in the protected block can throw.
        for (const { before, after } of boundaries) {
          before.next.delete(after)
        }
      } else if (clause.param && clause.param.type !== 'Identifier') {
        // Destructuring the exception can itself throw before the handler body.
        recordException(clause)
      }
    }

    function linkExceptions(watcher: WatcherCodePath) {
      for (const exception of watcher.exceptions) {
        const { handler, finalizers: blocks, point, segment } = exception
        const finalizers = blocks.map(getFinalizer)

        if (!handler) {
          point.jumps ??= []
          point.jumps.push({
            target: watcher.staticInitialization?.exceptionExit,
            finalizers,
          })
          continue
        }

        const entries = catchEntries.get(handler) ?? []
        const starts = tryEntries.get(handler)
        const origin = starts && findPredecessor(segment, starts)

        for (const entry of entries) {
          // Keep parallel normal and abrupt executions of enclosing finalizers
          // separate. Both ends of an exception share the same try entry.
          if (
            starts &&
            origin &&
            findPredecessor(entry.segment, starts) === origin
          ) {
            point.jumps ??= []
            point.jumps.push({ target: entry.after, finalizers })
          }
        }
      }
    }

    function enterBlock(node: TSESTree.BlockStatement) {
      const watcher = activeWatcher
      const statement = node.parent

      if (
        !watcher ||
        statement.type !== 'TryStatement' ||
        statement.finalizer !== node
      ) {
        return
      }

      const finalizer = getFinalizer(node)

      finalizer.parent = watcher.activeFinalizer
      watcher.activeFinalizer = finalizer
      const entries = splitCurrentPoints(watcher)

      finalizer.entries = entries.map(boundary => boundary.after)
    }

    function leaveBlock(node: TSESTree.BlockStatement) {
      const watcher = activeWatcher
      const finalizer = finalizers.get(node)

      if (watcher && finalizer) {
        watcher.activeFinalizer = finalizer.parent
        finalizer.exits = new Set(
          splitCurrentPoints(watcher).map(boundary => boundary.before),
        )
      }
    }

    function cutUnmodeledExit(watcher: WatcherCodePath, flow: SegmentFlow) {
      const source = flow.current

      flow.current = { next: new Set(), finalizer: watcher.activeFinalizer }

      return source
    }

    function recordTerminalExit() {
      const watcher = activeWatcher

      if (watcher) {
        for (const [segment, flow] of watcher.activeSegments) {
          if (!segment.reachable) {
            cutUnmodeledExit(watcher, flow)
          }
        }
      }
    }

    function recordJump(node: Jump) {
      const watcher = activeWatcher
      const route = watcher && getJumpRoute(node)

      if (!watcher || !route) {
        return
      }

      const bodies = route.finalizers.map(getFinalizer)
      const needsContinueTarget =
        node.type === 'ContinueStatement' &&
        route.destination.type === 'LabeledStatement' &&
        route.destination.body.type === 'LabeledStatement'

      for (const [segment, flow] of watcher.activeSegments) {
        if (segment.reachable && !needsContinueTarget) {
          flow.jumpFinalizers = bodies
          continue
        }

        // ESLint omits targets in unreachable segments and recognizes only
        // the innermost label of a loop for continue.
        const destination =
          node.type === 'BreakStatement'
            ? { exit: route.destination }
            : getContinueTarget(route.destination)

        if (destination.exit) {
          pendingJumpExits.add(destination.exit)
        }

        watcher.unmodeledJumps.push({
          ...destination,
          source: cutUnmodeledExit(watcher, flow),
          finalizers: bodies,
        })
      }
    }

    function recordLoopResume(node: TSESTree.Node) {
      if (
        activeWatcher &&
        node.parent &&
        getContinueTarget(node.parent).resume === node
      ) {
        jumpResumes.set(
          node,
          splitCurrentPoints(activeWatcher).map(boundary => boundary.after),
        )
      }
    }

    function recordJumpExit(node: TSESTree.Node) {
      if (activeWatcher && pendingJumpExits.has(node)) {
        jumpExits.set(
          node,
          splitCurrentPoints(activeWatcher).map(boundary => boundary.after),
        )
      }
    }

    function linkUnmodeledJumps(watcher: WatcherCodePath) {
      for (const jump of watcher.unmodeledJumps) {
        const resumes = jump.resume ? jumpResumes.get(jump.resume) : undefined
        const exits = jump.exit ? jumpExits.get(jump.exit) : undefined

        for (const target of [...(resumes ?? []), ...(exits ?? [])]) {
          jump.source.jumps ??= []
          jump.source.jumps.push({ target, finalizers: jump.finalizers })
        }
      }
    }

    function finishStaticInitialization(
      watcher: WatcherCodePath,
      codePath: TSESLint.CodePath,
      initial: FlowPoint,
    ) {
      const initialization = watcher.staticInitialization
      const root = initialization?.root
      const owner = root?.type === 'StaticBlock' ? root : root?.parent
      const body = owner?.parent

      if (!initialization || !root || body?.type !== 'ClassBody') {
        return
      }

      const reachable = getReachableWatcherPoints(initial, false)
      const results = staticInitializations.get(body) ?? []

      results.push({
        root,
        cleanupCalls: [...watcher.cleanupCalls]
          .filter(([, points]) => points.some(point => reachable.has(point)))
          .map(([call]) => call),
        canThrow: reachable.has(initialization.exceptionExit),
        canComplete: codePath.returnedSegments.some(segment => {
          const flow = watcher.segments.get(segment)

          return flow && reachable.has(flow.current)
        }),
      })
      staticInitializations.set(body, results)
    }

    function applyStaticInitializations(body: TSESTree.ClassBody) {
      const watcher = activeWatcher

      if (!watcher) {
        return
      }

      // Class evaluation computes all member keys before running static
      // blocks and field initializers in declaration order.
      for (const initialization of staticInitializations.get(body) ?? []) {
        const points = getCurrentPoints(watcher)

        for (const call of initialization.cleanupCalls) {
          watcher.cleanupCalls.set(call, points)
        }

        if (initialization.canThrow) {
          recordException(initialization.root)
        }

        if (!initialization.canComplete) {
          for (const flow of watcher.activeSegments.values()) {
            cutUnmodeledExit(watcher, flow)
          }

          break
        }
      }
    }

    function enterPattern(
      node: TSESTree.ArrayPattern | TSESTree.ObjectPattern,
    ) {
      const owner = activeWatcher && getDestructuring(node)

      if (activeWatcher && owner) {
        destructuring.set(owner, {
          patternEntry: splitCurrentPoints(activeWatcher),
        })
      }
    }

    function leavePattern(
      node: TSESTree.ArrayPattern | TSESTree.ObjectPattern,
    ) {
      const owner = activeWatcher && getDestructuring(node)
      const flow = owner && destructuring.get(owner)

      if (activeWatcher && flow) {
        flow.valueEntry = splitCurrentPoints(activeWatcher)
      }
    }

    function leaveDestructuring(node: Destructuring) {
      const flow = activeWatcher && destructuring.get(node)

      if (!activeWatcher || !flow?.valueEntry) {
        return
      }

      const valueExit = splitCurrentPoints(activeWatcher)

      if (
        flow.patternEntry.length !== flow.valueEntry.length ||
        flow.patternEntry.length !== valueExit.length
      ) {
        return
      }

      // ESLint visits the pattern first. Route each parallel path through the
      // value before entering the pattern and continuing past the assignment.
      for (const [index, pattern] of flow.patternEntry.entries()) {
        const value = flow.valueEntry[index]
        const exit = valueExit[index]

        if (!value || !exit) {
          continue
        }

        pattern.before.next.delete(pattern.after)
        pattern.before.next.add(value.after)
        value.before.next.delete(value.after)
        value.before.next.add(exit.after)
        exit.before.next.delete(exit.after)
        exit.before.next.add(pattern.after)
      }
    }

    return {
      onCodePathStart(codePath: CodePath, node?: TSESTree.Node) {
        const parent = activeWatcher

        activeWatcher = undefined

        if (node && parent && isStaticInitialization(codePath, node)) {
          activeWatcher = createWatcherCodePath()
          activeWatcher.staticInitialization = {
            root: node,
            exceptionExit: { next: new Set(), finalizer: undefined },
          }
        } else if (
          node &&
          codePath.origin === 'function' &&
          isInlineWatcher(node)
        ) {
          activeWatcher = createWatcherCodePath()
        }

        if (activeWatcher) {
          watchers.set(codePath, activeWatcher)
        }
      },

      onCodePathEnd(codePath: TSESLint.CodePath) {
        const watcher = activeWatcher

        watchers.delete(codePath)
        activeWatcher = codePath.upper
          ? watchers.get(codePath.upper)
          : undefined

        if (!watcher) {
          return
        }

        if (
          !watcher.staticInitialization &&
          (!watcher.hasAwait || !watcher.cleanupCalls.size)
        ) {
          return
        }

        const initial = watcher.segments.get(codePath.initialSegment)?.entry

        if (!initial) {
          return
        }

        linkSegments(watcher)
        linkUnmodeledJumps(watcher)
        linkExceptions(watcher)

        if (watcher.staticInitialization) {
          finishStaticInitialization(watcher, codePath, initial)

          return
        }

        const reachable = getReachableWatcherPoints(initial, true)
        const reachableBeforeAwait = getReachableWatcherPoints(initial, false)

        for (const [call, points] of watcher.cleanupCalls) {
          if (
            points.some(point => reachable.has(point)) &&
            points.every(point => !reachableBeforeAwait.has(point))
          ) {
            context.report({
              node: call.callee,
              messageId: 'cleanupAfterAwait',
            })
          }
        }
      },

      onCodePathSegmentStart: startSegment,
      onCodePathSegmentEnd: endSegment,
      onUnreachableCodePathSegmentStart: startSegment,
      onUnreachableCodePathSegmentEnd: endSegment,

      TryStatement(node) {
        const watcher = activeWatcher

        if (watcher && node.handler) {
          tryEntries.set(node.handler, new Set(watcher.activeSegments.keys()))
        }
      },

      CatchClause: recordCatchEntry,
      'ClassBody:exit': applyStaticInitializations,
      BlockStatement: enterBlock,
      'BlockStatement:exit': leaveBlock,
      BreakStatement: recordJump,
      ContinueStatement: recordJump,
      'ReturnStatement:exit': recordTerminalExit,
      'ThrowStatement:exit': function (node) {
        recordException(node)
        recordTerminalExit()
      },
      'DoWhileStatement > *.test, WhileStatement > *.test, ForStatement > :matches(*.test, *.update, *.body), :matches(ForInStatement, ForOfStatement) > *.left':
        recordLoopResume,
      ':matches(DoWhileStatement, WhileStatement, ForStatement, ForInStatement, ForOfStatement, SwitchStatement, LabeledStatement):exit':
        recordJumpExit,

      ArrayPattern: enterPattern,
      'ArrayPattern:exit': leavePattern,
      ObjectPattern: enterPattern,
      'ObjectPattern:exit': leavePattern,
      'AssignmentExpression:exit': function (node) {
        leaveDestructuring(node)
        recordException(node)
      },
      'VariableDeclarator:exit': function (node) {
        leaveDestructuring(node)
        recordException(node)
      },

      // ESLint models the first potentially throwing operation in each try
      // path. Record later operations and coercions at their evaluation sites.
      ':matches(BinaryExpression, Identifier, ImportExpression, MemberExpression, NewExpression, SpreadElement, TaggedTemplateExpression, UnaryExpression, UpdateExpression):exit':
        recordException,
      ':matches(:matches(Property, PropertyDefinition, MethodDefinition)[computed=true] > *.key, TemplateLiteral:not(TaggedTemplateExpression > *.quasi) > *.expressions):exit':
        recordCoercion,
      ':matches(:matches(ClassDeclaration, ClassExpression) > *.superClass, :matches(ForInStatement, ForOfStatement) > *.right):exit':
        function (node: TSESTree.Node) {
          if (node.parent) {
            recordException(node.parent)
          }
        },
      'AwaitExpression:exit': function (node) {
        if (activeWatcher && !isInDestructuringPattern(node)) {
          activeWatcher.hasAwait = true

          for (const flow of activeWatcher.activeSegments.values()) {
            const resumed: FlowPoint = {
              next: new Set(),
              finalizer: activeWatcher.activeFinalizer,
            }

            flow.current.afterAwait = resumed
            flow.current = resumed
          }

          recordException(node)
        }
      },

      'CallExpression:exit': function (node) {
        const watcher = activeWatcher

        recordException(node)

        if (
          !watcher?.activeSegments.size ||
          getVueApi(node) !== 'onWatcherCleanup'
        ) {
          return
        }

        watcher.cleanupCalls.set(node, getCurrentPoints(watcher))
      },
    }
  },
})
