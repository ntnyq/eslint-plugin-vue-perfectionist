import type {
  SortComposableMessageId,
  SortComposableOptions,
} from './sort-composable.ts'

/**
 * Member ordering and import filtering for composable destructuring.
 */
export interface SortComposableDestructureOptions extends SortComposableOptions {
  /**
   * Regular expression source for resolved import sources. Omitted by default;
   * when present, local and unresolved calls do not match.
   */
  importSourcePattern?: string
}

/**
 * Diagnostic message IDs for `sort-composable-destructure`.
 */
export type SortComposableDestructureMessageId = SortComposableMessageId
