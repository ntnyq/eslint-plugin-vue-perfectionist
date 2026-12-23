/**
 * Fix policy for template references to props without a prefix.
 */
export interface RequirePropsPrefixOptions {
  /**
   * Allow safe template reference fixes using the existing props object binding.
   * @default false
   */
  autofix?: boolean
}

/**
 * Diagnostic message IDs for `require-props-prefix`.
 */
export type RequirePropsPrefixMessageId = 'requirePropsPrefix'
