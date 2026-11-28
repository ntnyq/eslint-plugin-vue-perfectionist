export interface FlowPoint {
  next: Set<FlowPoint>
  finalizer: FinalizerFlow | undefined
  afterAwait?: FlowPoint
  jumps?: JumpEdge[]
}

export interface FinalizerFlow {
  parent: FinalizerFlow | undefined
  entries: FlowPoint[]
  exits: Set<FlowPoint>
}

interface JumpEdge {
  target: FlowPoint | undefined
  finalizers: FinalizerFlow[]
}

interface FlowResult {
  points: Set<FlowPoint>
  jumpsOut: Set<FlowPoint>
  canComplete: boolean
}

function isInsideFinalizer(point: FlowPoint, finalizer: FinalizerFlow) {
  let owner = point.finalizer

  while (owner && owner !== finalizer) {
    owner = owner.parent
  }

  return owner === finalizer
}

/**
 * Follow ESLint's flow graph with separate continuations for each execution of
 * a finalizer. An implicit exception can enter the finalizer but cannot take
 * its normal exit. A break or continue resumes its own jump on normal exit.
 */
export function getReachableWatcherPoints(
  initial: FlowPoint,
  allowSuspension: boolean,
) {
  const summaries = new Map<FinalizerFlow, FlowResult>()

  function getFinalizerFlow(finalizer: FinalizerFlow): FlowResult {
    const cached = summaries.get(finalizer)

    if (cached) {
      return cached
    }

    const result = walk(finalizer.entries, finalizer)

    summaries.set(finalizer, result)

    return result
  }

  function walk(entries: FlowPoint[], finalizer?: FinalizerFlow): FlowResult {
    const points = new Set(entries)
    const jumpsOut = new Set<FlowPoint>()
    let canComplete = false

    function follow(target: FlowPoint, isJump = false) {
      if (!finalizer || isInsideFinalizer(target, finalizer)) {
        points.add(target)
      } else if (isJump) {
        jumpsOut.add(target)
      }
    }

    function enterFinalizer(body: FinalizerFlow) {
      const result = getFinalizerFlow(body)

      for (const target of result.jumpsOut) {
        follow(target, true)
      }

      return result.canComplete
    }

    for (const point of points) {
      if (finalizer?.exits.has(point)) {
        canComplete = true
        continue
      }

      for (const target of point.next) {
        follow(target)
      }

      if (allowSuspension && point.afterAwait) {
        follow(point.afterAwait)
      }

      for (const jump of point.jumps ?? []) {
        if (jump.finalizers.every(enterFinalizer) && jump.target) {
          follow(jump.target, true)
        }
      }
    }

    return {
      points,
      jumpsOut,
      canComplete,
    }
  }

  const { points } = walk([initial])

  for (const summary of summaries.values()) {
    for (const point of summary.points) {
      points.add(point)
    }
  }

  return points
}
