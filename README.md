<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/public/logo-dark.svg">
    <img src="./docs/public/logo-light.svg" alt="Vue Perfectionist" width="144" height="144">
  </picture>
</p>

<h1 align="center">eslint-plugin-vue-perfectionist</h1>

<p align="center">
  <a href="https://github.com/ntnyq/eslint-plugin-vue-perfectionist/actions"><img src="https://github.com/ntnyq/eslint-plugin-vue-perfectionist/workflows/CI/badge.svg" alt="CI"></a>
  <a href="https://www.npmjs.com/package/eslint-plugin-vue-perfectionist"><img src="https://img.shields.io/npm/v/eslint-plugin-vue-perfectionist.svg" alt="NPM version"></a>
  <a href="https://www.npmjs.com/package/eslint-plugin-vue-perfectionist"><img src="https://img.shields.io/npm/dy/eslint-plugin-vue-perfectionist.svg" alt="NPM downloads"></a>
  <a href="https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/eslint-plugin-vue-perfectionist.svg" alt="License"></a>
</p>

<p align="center">
  English | <a href="./README.zh-CN.md">简体中文</a>
</p>

ESLint rules for consistent, readable, and maintainable Vue 3 code.

Define conventions for composables, macros, naming, component usage,
templates, and statement ordering.

The plugin provides **rules only**, with no built-in configurations. Choose
rules explicitly and configure their options for your project.

> [!WARNING]
> This project is under active development. The API is unstable and may introduce breaking changes before the first stable release.

## Documentation

- [Documentation](https://vue-perfectionist.ntnyq.dev/) — Explore the plugin’s rule categories and how they apply to Vue projects.
- [Getting Started](https://vue-perfectionist.ntnyq.dev/guide/) — Install the plugin and enable your first rules in ESLint’s flat config.
- [Rules](https://vue-perfectionist.ntnyq.dev/rules/) — Browse rules by purpose, file scope, and autofix support.
- [File scopes and parsers](https://vue-perfectionist.ntnyq.dev/guide/configuration) — Configure Vue SFCs and standalone JS/TS files.
- [Auto-imported APIs](https://vue-perfectionist.ntnyq.dev/guide/configuration#auto-imported-vue-apis) — Recognize Vue APIs supplied by auto-import tools.
- [Rule composition](https://vue-perfectionist.ntnyq.dev/guide/rule-composition) — Combine related checks and avoid overlapping sorting or padding rules.
- [Public types](https://vue-perfectionist.ntnyq.dev/guide/configuration#public-typescript-api) — Type your rule options and shared settings.
- [Troubleshooting](https://vue-perfectionist.ntnyq.dev/guide/troubleshooting) — Diagnose inactive rules, missing fixes, and type-service configuration issues.

## Setup

This ESM package requires ESLint `^10.0.0` and `vue-eslint-parser` `^10.0.0`.

This plugin targets Vue `>=3.5.42 <4`, including the matching SFC compiler and
SSR renderer. Older Vue versions are outside the supported range. Vue is an
optional peer dependency: linting does not load the Vue runtime.

```shell
pnpm add -D eslint eslint-plugin-vue-perfectionist vue-eslint-parser
```

For TypeScript SFCs, also install the TypeScript parser:

```shell
pnpm add -D @typescript-eslint/parser typescript
```

Register the plugin and enable the rules you want in `eslint.config.mjs`:

```js
import tsParser from '@typescript-eslint/parser'
import vuePerfectionist from 'eslint-plugin-vue-perfectionist'
import { defineConfig } from 'eslint/config'
import vueParser from 'vue-eslint-parser'

export default defineConfig([
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tsParser },
    },
    plugins: {
      'vue-perfectionist': vuePerfectionist,
    },
    rules: {
      'vue-perfectionist/callback-style': 'error',
      'vue-perfectionist/define-macros-newline': 'error',
      'vue-perfectionist/no-complex-template-expression': 'error',
    },
  },
])
```

For JavaScript-only SFCs, omit the TypeScript parser import and `parserOptions.parser`.
If your Vue configuration already supplies the parsers, add the plugin and your chosen rules.

Run the checks and apply supported automatic fixes when needed:

```shell
pnpm exec eslint .
pnpm exec eslint . --fix
```

Some diagnostics need manual changes, including naming changes and statement
moves whose safety cannot be established. `--fix` does not resolve every report;
see each rule's documented boundaries.

See the [setup guide](https://vue-perfectionist.ntnyq.dev/guide/) for more configuration options.

## Rules

Browse rules by purpose below. See the
[rules overview](https://vue-perfectionist.ntnyq.dev/rules/) for file scopes
and automatic fix support, and individual rule pages for options and defaults.

✅ Available by default for eligible cases · 🟡 Whitespace only or opt-in · — Unavailable

<!-- rules:start -->

### Callbacks and Composables

| Rule                                                                                                               | Description                                                                    | Autofix |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ | ------- |
| [callback-style](https://vue-perfectionist.ntnyq.dev/rules/callback-style)                                         | Enforce callback styles for Vue APIs.                                          | ✅      |
| [consistent-composable-bindings](https://vue-perfectionist.ntnyq.dev/rules/consistent-composable-bindings)         | Enforce binding forms and names for composable results.                        | —       |
| [max-lines-per-callback](https://vue-perfectionist.ntnyq.dev/rules/max-lines-per-callback)                         | Limit the length of inline callbacks for Vue APIs.                             | —       |
| [no-reactive-composable-return](https://vue-perfectionist.ntnyq.dev/rules/no-reactive-composable-return)           | Disallow returning Vue reactive proxies directly from composables.             | —       |
| [no-watcher-cleanup-after-await](https://vue-perfectionist.ntnyq.dev/rules/no-watcher-cleanup-after-await)         | Disallow calling onWatcherCleanup after await in inline Vue watcher callbacks. | —       |
| [prefer-await-next-tick](https://vue-perfectionist.ntnyq.dev/rules/prefer-await-next-tick)                         | Prefer await nextTick() for Vue DOM updates.                                   | —       |
| [prefer-composable-options](https://vue-perfectionist.ntnyq.dev/rules/prefer-composable-options)                   | Prefer a final options object for composable parameters.                       | —       |
| [prefer-function-declaration](https://vue-perfectionist.ntnyq.dev/rules/prefer-function-declaration)               | Require function declarations in SFCs and composables.                         | —       |
| [prefer-on-scope-dispose](https://vue-perfectionist.ntnyq.dev/rules/prefer-on-scope-dispose)                       | Prefer scope-based cleanup in named Vue composables.                           | —       |
| [prefer-watch-effect-alias](https://vue-perfectionist.ntnyq.dev/rules/prefer-watch-effect-alias)                   | Prefer dedicated aliases for post and sync watch effects.                      | ✅      |
| [require-composable-return-bindings](https://vue-perfectionist.ntnyq.dev/rules/require-composable-return-bindings) | Require composable return fields to expose local bindings.                     | —       |
| [require-injection-key](https://vue-perfectionist.ntnyq.dev/rules/require-injection-key)                           | Disallow string keys in Vue provide and inject calls.                          | —       |

### Macros and Component Models

| Rule                                                                                           | Description                                                          | Autofix |
| ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------- |
| [define-macros-newline](https://vue-perfectionist.ntnyq.dev/rules/define-macros-newline)       | Require multiline inline Vue macro declarations.                     | ✅      |
| [define-macros-type-style](https://vue-perfectionist.ntnyq.dev/rules/define-macros-type-style) | Enforce declaration styles for Vue macro types.                      | —       |
| [define-model-name-casing](https://vue-perfectionist.ntnyq.dev/rules/define-model-name-casing) | Enforce casing for explicit defineModel names.                       | 🟡      |
| [prefer-define-model](https://vue-perfectionist.ntnyq.dev/rules/prefer-define-model)           | Prefer defineModel over matching prop and update event declarations. | —       |
| [require-macro-type-name](https://vue-perfectionist.ntnyq.dev/rules/require-macro-type-name)   | Require exact call-site names for Vue macro types.                   | —       |

### Refs and Result Names

| Rule                                                                                                             | Description                                              | Autofix |
| ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------- |
| [consistent-template-ref-name](https://vue-perfectionist.ntnyq.dev/rules/consistent-template-ref-name)           | Require template ref variable names to match their keys. | —       |
| [prefer-function-result-pattern](https://vue-perfectionist.ntnyq.dev/rules/prefer-function-result-pattern)       | Enforce naming patterns for function result bindings.    | —       |
| [prefer-ref-pattern](https://vue-perfectionist.ntnyq.dev/rules/prefer-ref-pattern)                               | Enforce naming patterns for template refs.               | —       |
| [prefer-use-template-ref-inference](https://vue-perfectionist.ntnyq.dev/rules/prefer-use-template-ref-inference) | Prefer inferred types for static Vue template refs.      | —       |

### Component Usage Contracts

| Rule                                                                                                     | Description                                                 | Autofix |
| -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------- |
| [component-prop-types](https://vue-perfectionist.ntnyq.dev/rules/component-prop-types)                   | Enforce configured component prop value types.              | —       |
| [component-prop-values](https://vue-perfectionist.ntnyq.dev/rules/component-prop-values)                 | Enforce configured component prop value constraints.        | —       |
| [no-restricted-component-props](https://vue-perfectionist.ntnyq.dev/rules/no-restricted-component-props) | Disallow configured props at component usage sites.         | —       |
| [require-component-props](https://vue-perfectionist.ntnyq.dev/rules/require-component-props)             | Require configured props at component usage sites.          | —       |
| [require-component-slots](https://vue-perfectionist.ntnyq.dev/rules/require-component-slots)             | Require configured slots at component usage sites.          | —       |
| [require-vue-generic](https://vue-perfectionist.ntnyq.dev/rules/require-vue-generic)                     | Require explicit generic comments on configured components. | —       |

### Template Conventions

| Rule                                                                                                                           | Description                                                          | Autofix |
| ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- | ------- |
| [consistent-template-element-layout](https://vue-perfectionist.ntnyq.dev/rules/consistent-template-element-layout)             | Enforce consistent template element layouts.                         | 🟡      |
| [no-complex-template-expression](https://vue-perfectionist.ntnyq.dev/rules/no-complex-template-expression)                     | Limit logical operators and conditional nesting in Vue templates.    | —       |
| [no-complex-v-for-source](https://vue-perfectionist.ntnyq.dev/rules/no-complex-v-for-source)                                   | Disallow complex expressions in Vue v-for sources.                   | —       |
| [no-duplicate-v-if-keys](https://vue-perfectionist.ntnyq.dev/rules/no-duplicate-v-if-keys)                                     | Disallow duplicate keys across v-if, v-else-if and v-else branches.  | —       |
| [no-restricted-components](https://vue-perfectionist.ntnyq.dev/rules/no-restricted-components)                                 | Disallow specified components in Vue templates.                      | —       |
| [no-restricted-html-elements](https://vue-perfectionist.ntnyq.dev/rules/no-restricted-html-elements)                           | Disallow specified native HTML elements in Vue templates.            | —       |
| [no-template-type-assertion](https://vue-perfectionist.ntnyq.dev/rules/no-template-type-assertion)                             | Disallow as type assertions in Vue templates.                        | —       |
| [padding-line-between-tags](https://vue-perfectionist.ntnyq.dev/rules/padding-line-between-tags)                               | Enforce blank-line counts between consecutive template tags.         | ✅      |
| [prefer-explicit-component](https://vue-perfectionist.ntnyq.dev/rules/prefer-explicit-component)                               | Prefer explicit component tags over complex or static is values.     | —       |
| [prefer-simple-event-handler](https://vue-perfectionist.ntnyq.dev/rules/prefer-simple-event-handler)                           | Require simple expressions in named template event handlers.         | —       |
| [prefer-template-literal-in-interpolation](https://vue-perfectionist.ntnyq.dev/rules/prefer-template-literal-in-interpolation) | Prefer a single template literal for mixed text and interpolation.   | ✅      |
| [require-props-prefix](https://vue-perfectionist.ntnyq.dev/rules/require-props-prefix)                                         | Require explicit props object prefixes in Vue templates.             | 🟡      |
| [template-binding-object-newline](https://vue-perfectionist.ntnyq.dev/rules/template-binding-object-newline)                   | Require line breaks in object literals within Vue template bindings. | 🟡      |

### Statement Ordering

| Rule                                                                                                 | Description                                                      | Autofix |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------- |
| [sort-composable-body](https://vue-perfectionist.ntnyq.dev/rules/sort-composable-body)               | Group and order direct statements in named composable functions. | ✅      |
| [sort-composable-destructure](https://vue-perfectionist.ntnyq.dev/rules/sort-composable-destructure) | Group destructured composable members by state and method.       | 🟡      |
| [sort-composable-return](https://vue-perfectionist.ntnyq.dev/rules/sort-composable-return)           | Group composable return members by state and method.             | 🟡      |
| [sort-script-setup](https://vue-perfectionist.ntnyq.dev/rules/sort-script-setup)                     | Group and order top-level statements in `<script setup>`.        | ✅      |

<!-- rules:end -->

## Development

See [Contributing](https://vue-perfectionist.ntnyq.dev/guide/contributing) for
local setup, testing, and documentation workflows.

## Credits

- [eslint-plugin-perfectionist](https://github.com/azat-io/eslint-plugin-perfectionist) for inspiring the sorting rule names, grouping model, and configuration API.
- [eslint-plugin-vue](https://github.com/vuejs/eslint-plugin-vue) and [vue-eslint-parser](https://github.com/vuejs/vue-eslint-parser) for their work on Vue linting and single-file component parsing.

This is an independent project and is not an official extension of `eslint-plugin-perfectionist` or `eslint-plugin-vue`.

## License

[MIT](./LICENSE) License © 2026-PRESENT [ntnyq](https://github.com/ntnyq)
