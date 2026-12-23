import type { TSESLint } from '@typescript-eslint/utils'

/**
 * Comparison strategy for statements within a group.
 */
export type SortType =
  | 'alphabetical'
  | 'custom'
  | 'line-length'
  | 'natural'
  | 'unsorted'

/**
 * Direction of statement comparisons.
 */
export type SortOrder = 'asc' | 'desc'

/**
 * Exact number of blank lines, or `ignore` to leave spacing unchecked.
 */
export type Newlines = 'ignore' | number

/**
 * Regular expression source with optional flags.
 */
export type RegexPattern =
  | string
  | {
      /**
       * Regular expression source without delimiters.
       */
      pattern: string
      /**
       * Flags passed to the regular expression constructor.
       */
      flags?: string
    }

/**
 * A single pattern or alternatives, any of which may match.
 */
export type RegexOption = RegexPattern | RegexPattern[]

/**
 * Comments that separate independently sorted statement ranges.
 */
export type CommentPartition =
  | boolean
  | RegexOption
  | {
      /**
       * Block comments that start a new partition.
       */
      block?: boolean | RegexOption
      /**
       * Line comments that start a new partition.
       */
      line?: boolean | RegexOption
    }

/**
 * Secondary comparison for statements tied by the primary sort.
 */
export interface FallbackSort {
  /**
   * Tie-breaker strategy, including the order of merged subgroups.
   */
  type: 'subgroup-order' | SortType
  /**
   * Direction of the secondary comparison.
   * @default The primary sort order
   */
  order?: SortOrder
}

/**
 * Group-specific overrides for statement comparison and spacing.
 */
export interface GroupOverrides {
  /**
   * Secondary comparison for this group.
   */
  fallbackSort?: FallbackSort
  /**
   * Required blank lines between statements in this group.
   */
  newlinesInside?: Newlines
  /**
   * Comparison direction within this group.
   */
  order?: SortOrder
  /**
   * Comparison strategy within this group.
   */
  type?: SortType
}

/**
 * A group, equal-priority groups, or a spacing override between groups.
 */
export type GroupEntry =
  | string
  | string[]
  | (GroupOverrides & {
      /**
       * Group names sharing this priority and its overrides.
       */
      group: string | string[]
    })
  | {
      /**
       * Blank lines between the groups on either side of this entry.
       */
      newlinesBetween: Newlines
    }

/**
 * Statement category used to match built-in and custom groups.
 */
export type Selector =
  | 'call'
  | 'class'
  | 'composable'
  | 'computed'
  | 'constant'
  | 'define-emits'
  | 'define-expose'
  | 'define-model'
  | 'define-options'
  | 'define-props'
  | 'define-slots'
  | 'enum'
  | 'function'
  | 'inject'
  | 'interface'
  | 'lifecycle-hook'
  | 'provide'
  | 'reactive'
  | 'ref'
  | 'template-ref'
  | 'type'
  | 'variable'
  | 'watch'

/**
 * Declaration or binding characteristics used to refine a selector.
 */
export type Modifier =
  | 'async'
  | 'const'
  | 'declare'
  | 'destructured'
  | 'let'
  | 'var'

/**
 * Filters that must all match the same statement.
 */
export interface MatchCondition {
  /**
   * Match the name of the called function.
   */
  callNamePattern?: RegexOption
  /**
   * Match the statement name used for sorting.
   */
  elementNamePattern?: RegexOption
  /**
   * Match the module specifier of the resolved import.
   */
  importSourcePattern?: RegexOption
  /**
   * Require every listed modifier on the statement.
   */
  modifiers?: Modifier[]
  /**
   * Restrict the match to one statement category.
   */
  selector?: Selector
}

/**
 * A named statement group matching one condition or any listed alternative.
 */
export type CustomGroup = GroupOverrides & {
  /**
   * Name used to reference this custom group in `groups`.
   */
  groupName: string
} & (
    | (MatchCondition & {
        /**
         * Direct filters exclude the list of alternative conditions.
         */
        anyOf?: never
      })
    | {
        /**
         * At least one of these conditions must match.
         */
        anyOf: MatchCondition[]
      }
  )

/**
 * Common sorting and partitioning preferences for rule options.
 */
export interface CommonSortOptions {
  /**
   * Unique characters in comparison order for custom sorting.
   * @default ''
   */
  alphabet?: string
  /**
   * Secondary comparison when the primary comparison yields a tie.
   * @default { type: 'unsorted' }
   */
  fallbackSort?: FallbackSort
  /**
   * Lowercase names before comparison.
   * @default true
   */
  ignoreCase?: boolean
  /**
   * Locale preferences for alphabetical and natural comparisons.
   * @default 'en-US'
   */
  locales?: string | string[]
  /**
   * Required blank lines between different groups.
   * @default 'ignore'
   */
  newlinesBetween?: Newlines
  /**
   * Blank lines within groups. The `newlinesBetween` setting resolves to
   * `ignore` when spacing between groups is ignored and zero otherwise.
   * @default 'ignore'
   */
  newlinesInside?: 'newlinesBetween' | Newlines
  /**
   * Direction of the primary comparison.
   * @default 'asc'
   */
  order?: SortOrder
  /**
   * Start a new sorting partition at matching comments.
   * @default false
   */
  partitionByComment?: CommentPartition
  /**
   * Sort blank-line-separated ranges independently.
   * @default false
   */
  partitionByNewLine?: boolean
  /**
   * Keep special characters, trim leading ones, or remove them throughout.
   * @default 'keep'
   */
  specialCharacters?: 'keep' | 'remove' | 'trim'
  /**
   * Comparison within groups. `unsorted` preserves relative order.
   * @default 'unsorted'
   */
  type?: SortType
}

/**
 * Options for ordering top-level Vue 3 script setup statements.
 */
export interface SortScriptSetupOptions extends CommonSortOptions {
  /**
   * Custom groups take priority over built-ins. The first match wins.
   * @default []
   */
  customGroups?: CustomGroup[]
  /**
   * Apply safe reordering and spacing fixes or only report violations.
   * @default 'safe'
   */
  fix?: 'none' | 'safe'
  /**
   * Replace the built-in group order. An empty list disables checks.
   */
  groups?: GroupEntry[]
  /**
   * Unbound Vue API names overriding the shared auto-import setting.
   */
  vueGlobals?: string[]
  /**
   * Exact module specifiers exposing Vue runtime APIs.
   * @default ['vue']
   */
  vueImportSources?: string[]
}

/**
 * ESLint options tuple for sorting top-level script setup statements.
 */
export type SortScriptSetupRuleOptions = [SortScriptSetupOptions]

/**
 * Diagnostic message IDs for `sort-script-setup`.
 */
export type SortScriptSetupMessageId =
  | 'unexpectedGroupOrder'
  | 'unexpectedNewlinesBetween'
  | 'unexpectedNewlinesInside'
  | 'unexpectedOrder'
  | 'unsafeReorder'

/**
 * ESLint context for reporting script setup ordering and spacing issues.
 */
export type SortScriptSetupRuleContext = TSESLint.RuleContext<
  SortScriptSetupMessageId,
  SortScriptSetupRuleOptions
>
