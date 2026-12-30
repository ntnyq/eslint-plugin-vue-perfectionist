---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/no-restricted-components
description: Disallow specified components in Vue templates.
---

# vue-perfectionist/no-restricted-components

> Disallow specified components in Vue templates.

<!-- summary:start -->

::: info At a glance

| Concern          | Behavior                                         |
| ---------------- | ------------------------------------------------ |
| Scope            | Template                                         |
| Defaults         | No checks until a components list is configured. |
| Required options | `components`                                     |
| Automatic fixes  | —                                                |
| Type information | No TypeScript type services required.            |

:::

<!-- summary:end -->

## Usage

Use `components` to list disallowed components. Add a `message` to recommend
a replacement. This flat configuration supports JavaScript and TypeScript SFCs:

```js
import tsParser from '@typescript-eslint/parser'
import { defineConfig } from 'eslint/config'
import vuePerfectionist from 'eslint-plugin-vue-perfectionist'
import vueParser from 'vue-eslint-parser'

export default defineConfig([
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tsParser },
    },
    plugins: { 'vue-perfectionist': vuePerfectionist },
    rules: {
      'vue-perfectionist/no-restricted-components': [
        'error',
        {
          components: [
            'LegacyInput',
            { name: 'ElButton', message: 'Use <AppButton> instead.' },
          ],
        },
      ],
    },
  },
])
```

## :book: Rule Details

With the configuration above, each matching opening tag receives one diagnostic.
Both `ElButton` and `el-button` produce
`Component <ElButton> is not allowed. Use <AppButton> instead.`

::: incorrect

```vue
<template>
  <LegacyInput />
  <el-button disabled>Save</el-button>
  <component is="ElButton" />
</template>
```

:::

::: correct

```vue
<template>
  <AppInput />
  <AppButton>Save</AppButton>
  <ElButtonGroup />
</template>
```

:::

## :wrench: Options

```json
{
  "vue-perfectionist/no-restricted-components": ["error", { "components": [] }]
}
```

### `components`

- Type: `(string | RestrictedComponent)[]`
- Default: `[]`

```ts
interface RestrictedComponent {
  name: string
  message?: string
}
```

An omitted or empty list disables checks. Each entry is a component name or
an object with a name and an optional hint. Names must be nonempty and contain
no whitespace. The rule compares full names after converting them to kebab-case.
It does not interpret wildcards or regular expressions.

The last entry for an equivalent name determines the spelling in the diagnostic
and the hint. A string entry or an omitted or empty `message` clears any earlier
hint.

## Scope

- A static `is="vue:AppButton"` on a tag such as `<button>` selects
  `AppButton`. On `<component>` and `<Component>`, Vue uses the literal
  string as written, including any `vue:` prefix.
- Component selectors require lowercase `is` or a static `:is` argument.
  Modifiers such as `.camel` and `.prop` preserve the selector. An uppercase
  `IS` attribute or a computed argument such as `:['is']` is an ordinary prop.
- Checks Vue template tags and static strings such as `<component is="ElButton" />`
  and `<Component :is="'el-button'" />`. Runtime expressions such as `:is="active"`
  are skipped.
- Matches names as used in the template without resolving imports or aliases.
  Skips native tags, slot outlets, `v-pre` subtrees, JSX and render functions.
  For native HTML, use [no-restricted-html-elements](./no-restricted-html-elements).
- Replacing a component can change its props, events and slots. The rule provides
  diagnostic text only, with no automatic fixes or editor suggestions.

## :mag: Implementation

- [Rule source](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/no-restricted-components.ts)
- [Test source](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/no-restricted-components.test.ts)
