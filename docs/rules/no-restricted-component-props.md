---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/no-restricted-component-props
description: Disallow specified props on Vue components.
---

# vue-perfectionist/no-restricted-component-props

> Disallow specified props on Vue components.

<!-- summary:start -->

::: info At a glance

| Concern          | Behavior                                          |
| ---------------- | ------------------------------------------------- |
| Scope            | Template                                          |
| Defaults         | No checks until component targets are configured. |
| Required options | `targets`                                         |
| Automatic fixes  | —                                                 |
| Type information | No TypeScript type services required.             |

:::

<!-- summary:end -->

## Usage

Configure the Vue parser and list the props to disallow. For TypeScript SFCs, set `languageOptions.parserOptions.parser` to `@typescript-eslint/parser`.

```js
import { defineConfig } from 'eslint/config'
import vuePerfectionist from 'eslint-plugin-vue-perfectionist'
import vueParser from 'vue-eslint-parser'

export default defineConfig([
  {
    files: ['**/*.vue'],
    languageOptions: { parser: vueParser },
    plugins: { 'vue-perfectionist': vuePerfectionist },
    rules: {
      'vue-perfectionist/no-restricted-component-props': [
        'error',
        {
          targets: [{ components: ['ElForm'], props: ['status-icon'] }],
          unknownBindings: 'ignore',
        },
      ],
    },
  },
])
```

## :book: Rule Details

The configuration above disallows passing `status-icon` to `ElForm`. The rule checks for the key even when its value is `false` or unknown. To restrict only certain values, use [component-prop-values](./component-prop-values.md).

::: correct

```vue
<template>
  <ElForm v-bind="{ label: true }" />
  <ElForm v-bind="attrs" />
  <Other status-icon />
</template>
```

:::

::: incorrect

```vue
<template>
  <ElForm status-icon />
  <el-form :status-icon="false" />
  <ElForm :statusIcon="enabled" />
  <ElForm v-bind="{ statusIcon: true }" />
  <ElForm v-bind="{ 'status-icon': true }" />
  <ElForm v-bind="{ statusIcon, ...attrs }" />
</template>
```

:::

## :wrench: Options

```json
{
  "targets": [],
  "unknownBindings": "ignore"
}
```

### `targets`

An array of `{ components: string[], props: string[], message?: string }` objects. The default empty array disables checks. Each list must be nonempty and contain unique names. The optional `message` is appended to the diagnostic. Overlapping targets produce one report per normalized prop per element. The first match determines the spelling and message.

```json
{
  "targets": [
    {
      "components": ["ElForm"],
      "props": ["status-icon"],
      "message": "Omit validation status icons."
    }
  ]
}
```

### `unknownBindings`

The default `"ignore"` skips uncertain keys such as `v-bind="attrs"` and `:[key]="value"`. Set `"report"` to emit `unverifiableRestrictedProp` for each restricted prop that might be supplied. A later unknown spread can change a known value but leaves the key present.

## Scope

The rule checks Vue SFC templates. It matches `ElForm` and `el-form`, as well as `statusIcon` and `status-icon`. It skips native elements, `v-pre` subtrees and unresolved dynamic components. Static selectors such as `<div is="vue:ElForm">` and `<component is="ElForm">` are supported.

The rule shares [require-component-props](./require-component-props.md#scope) binding analysis and reserved-name restrictions. It recognizes static attributes, named bindings, object literals, nested spreads with known keys and `v-model` props. The `.prop` and `.attr` modifiers make presence uncertain.

`restrictedProp` points to the first known key. The rule offers no fixes or suggestions because removing a binding can change runtime behavior.

## :mag: Implementation

- [Rule source](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/no-restricted-component-props.ts)
- [Test source](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/no-restricted-component-props.test.ts)
