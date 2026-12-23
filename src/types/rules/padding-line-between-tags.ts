/**
 * Required blank lines: an exact nonnegative safe integer, at least one, none, or
 * unchecked. Omitted policies default to exactly one blank line.
 */
export type PaddingLineBetweenTagsBlankLine =
  | 'always'
  | 'ignore'
  | 'never'
  | number

/**
 * Match one concrete tag on both sides, or an ordered pair of source tag names.
 * The full form accepts '*' on either side. The two forms are mutually exclusive.
 */
export type PaddingLineBetweenTagsEntry = {
  /**
   * Blank-line policy for this pair.
   * @default 1
   */
  blankLine?: PaddingLineBetweenTagsBlankLine
} & (
  | {
      /**
       * Concrete source tag name to match on both sides; '*' is not accepted.
       */
      tag: string
      /**
       * Only the ordered pair form accepts a separate next tag.
       */
      next?: never
      /**
       * Only the ordered pair form accepts a separate previous tag.
       */
      prev?: never
    }
  | {
      /**
       * Next source tag name, or '*' to match any tag.
       */
      next: string
      /**
       * Previous source tag name, or '*' to match any tag.
       */
      prev: string
      /**
       * The ordered pair already specifies both tag names.
       */
      tag?: never
    }
)

/**
 * Blank-line requirements for adjacent template tags.
 */
export interface PaddingLineBetweenTagsOptions {
  /**
   * Check tag pairs across HTML comments, counting only blank lines outside
   * comments.
   * @default false
   */
  ignoreComments?: boolean
  /**
   * Ordered matching entries; the last match wins. Defaults to a wildcard entry
   * requiring exactly one blank line. An explicit array replaces the default;
   * an empty array disables checks.
   */
  targets?: PaddingLineBetweenTagsEntry[]
}

/**
 * Diagnostic message IDs for `padding-line-between-tags`.
 */
export type PaddingLineBetweenTagsMessageId =
  | 'expectedAtLeastOneBlankLine'
  | 'expectedBlankLines'
