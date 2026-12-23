/**
 * Reporting policy for interpolation fragments without a safe fix.
 */
export interface PreferTemplateLiteralInInterpolationOptions {
  /**
   * Also report fragments that cannot be safely fixed.
   * @default false
   */
  reportUnfixable?: boolean
}

/**
 * Diagnostic message IDs for `prefer-template-literal-in-interpolation`.
 */
export type PreferTemplateLiteralInInterpolationMessageId =
  'expectedTemplateLiteral'
