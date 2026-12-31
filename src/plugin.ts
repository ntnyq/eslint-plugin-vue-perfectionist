import { meta } from './meta.ts'
import { callbackStyle } from './rules/callback-style.ts'
import { componentPropTypes } from './rules/component-prop-types.ts'
import { componentPropValues } from './rules/component-prop-values.ts'
import { consistentComposableBindings } from './rules/consistent-composable-bindings.ts'
import { consistentTemplateElementLayout } from './rules/consistent-template-element-layout.ts'
import { consistentTemplateRefName } from './rules/consistent-template-ref-name.ts'
import { defineMacrosNewline } from './rules/define-macros-newline.ts'
import { defineMacrosTypeStyle } from './rules/define-macros-type-style.ts'
import { defineModelNameCasing } from './rules/define-model-name-casing.ts'
import { maxLinesPerCallback } from './rules/max-lines-per-callback.ts'
import { noComplexTemplateExpression } from './rules/no-complex-template-expression.ts'
import { noComplexVForSource } from './rules/no-complex-v-for-source.ts'
import { noDuplicateVIfKeys } from './rules/no-duplicate-v-if-keys.ts'
import { noReactiveComposableReturn } from './rules/no-reactive-composable-return.ts'
import { noRestrictedComponentProps } from './rules/no-restricted-component-props.ts'
import { noRestrictedComponents } from './rules/no-restricted-components.ts'
import { noRestrictedHtmlElements } from './rules/no-restricted-html-elements.ts'
import { noTemplateTypeAssertion } from './rules/no-template-type-assertion.ts'
import { noWatcherCleanupAfterAwait } from './rules/no-watcher-cleanup-after-await.ts'
import { paddingLineBetweenTags } from './rules/padding-line-between-tags.ts'
import { preferAwaitNextTick } from './rules/prefer-await-next-tick.ts'
import { preferComposableOptions } from './rules/prefer-composable-options.ts'
import { preferDefineModel } from './rules/prefer-define-model.ts'
import { preferExplicitComponent } from './rules/prefer-explicit-component.ts'
import { preferFunctionDeclaration } from './rules/prefer-function-declaration.ts'
import { preferFunctionResultPattern } from './rules/prefer-function-result-pattern.ts'
import { preferOnScopeDispose } from './rules/prefer-on-scope-dispose.ts'
import { preferRefPattern } from './rules/prefer-ref-pattern.ts'
import { preferSimpleEventHandler } from './rules/prefer-simple-event-handler.ts'
import { preferTemplateLiteralInInterpolation } from './rules/prefer-template-literal-in-interpolation.ts'
import { preferUseTemplateRefInference } from './rules/prefer-use-template-ref-inference.ts'
import { preferWatchEffectAlias } from './rules/prefer-watch-effect-alias.ts'
import { requireComponentProps } from './rules/require-component-props.ts'
import { requireComponentSlots } from './rules/require-component-slots.ts'
import { requireComposableReturnBindings } from './rules/require-composable-return-bindings.ts'
import { requireInjectionKey } from './rules/require-injection-key.ts'
import { requireMacroTypeName } from './rules/require-macro-type-name.ts'
import { requirePropsPrefix } from './rules/require-props-prefix.ts'
import { requireVueGeneric } from './rules/require-vue-generic.ts'
import { sortComposableBody } from './rules/sort-composable-body.ts'
import { sortComposableDestructure } from './rules/sort-composable-destructure.ts'
import { sortComposableReturn } from './rules/sort-composable-return.ts'
import { sortScriptSetup } from './rules/sort-script-setup.ts'
import { templateBindingObjectNewline } from './rules/template-binding-object-newline.ts'
import type { ESLint } from 'eslint'
import type { VuePerfectionistPlugin } from './types/index.ts'

/**
 * Keep exact rule names and module types until the ESLint host boundary.
 */
export const rules = {
  'callback-style': callbackStyle,
  'component-prop-types': componentPropTypes,
  'component-prop-values': componentPropValues,
  'consistent-composable-bindings': consistentComposableBindings,
  'consistent-template-element-layout': consistentTemplateElementLayout,
  'consistent-template-ref-name': consistentTemplateRefName,
  'define-macros-newline': defineMacrosNewline,
  'define-macros-type-style': defineMacrosTypeStyle,
  'define-model-name-casing': defineModelNameCasing,
  'max-lines-per-callback': maxLinesPerCallback,
  'no-complex-template-expression': noComplexTemplateExpression,
  'no-complex-v-for-source': noComplexVForSource,
  'no-duplicate-v-if-keys': noDuplicateVIfKeys,
  'no-reactive-composable-return': noReactiveComposableReturn,
  'no-restricted-component-props': noRestrictedComponentProps,
  'no-restricted-components': noRestrictedComponents,
  'no-restricted-html-elements': noRestrictedHtmlElements,
  'no-template-type-assertion': noTemplateTypeAssertion,
  'no-watcher-cleanup-after-await': noWatcherCleanupAfterAwait,
  'padding-line-between-tags': paddingLineBetweenTags,
  'prefer-await-next-tick': preferAwaitNextTick,
  'prefer-composable-options': preferComposableOptions,
  'prefer-define-model': preferDefineModel,
  'prefer-explicit-component': preferExplicitComponent,
  'prefer-function-declaration': preferFunctionDeclaration,
  'prefer-function-result-pattern': preferFunctionResultPattern,
  'prefer-on-scope-dispose': preferOnScopeDispose,
  'prefer-ref-pattern': preferRefPattern,
  'prefer-simple-event-handler': preferSimpleEventHandler,
  'prefer-template-literal-in-interpolation':
    preferTemplateLiteralInInterpolation,
  'prefer-use-template-ref-inference': preferUseTemplateRefInference,
  'prefer-watch-effect-alias': preferWatchEffectAlias,
  'require-component-props': requireComponentProps,
  'require-component-slots': requireComponentSlots,
  'require-composable-return-bindings': requireComposableReturnBindings,
  'require-injection-key': requireInjectionKey,
  'require-macro-type-name': requireMacroTypeName,
  'require-props-prefix': requirePropsPrefix,
  'require-vue-generic': requireVueGeneric,
  'sort-composable-body': sortComposableBody,
  'sort-composable-destructure': sortComposableDestructure,
  'sort-composable-return': sortComposableReturn,
  'sort-script-setup': sortScriptSetup,
  'template-binding-object-newline': templateBindingObjectNewline,
}

export const plugin: VuePerfectionistPlugin = {
  meta,
  // typescript-eslint still exposes deprecated context methods in its types.
  // Our rules use only the shared sourceCode/report API, exercised with ESLint 10.
  rules: rules as unknown as NonNullable<ESLint.Plugin['rules']>,
}
