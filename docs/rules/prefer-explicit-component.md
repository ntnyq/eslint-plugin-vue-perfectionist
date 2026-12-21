---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/prefer-explicit-component
description: Prefer explicit component tags over complex or static is values.
---

# vue-perfectionist/prefer-explicit-component

> Prefer explicit component tags over complex or static `is` values.

<!-- summary:start -->

::: info At a glance

| Concern          | Behavior                                                      |
| ---------------- | ------------------------------------------------------------- |
| Scope            | Template                                                      |
| Defaults         | Allow identifiers, member access, and computed member access. |
| Required options | None; enabling the rule uses its defaults.                    |
| Automatic fixes  | —                                                             |
| Type information | No TypeScript type services required.                         |

:::

<!-- summary:end -->

## Usage

This complete flat configuration supports JavaScript and TypeScript Vue SFCs:

```js
import tsParser from '@typescript-eslint/parser'
import vueParser from 'vue-eslint-parser'
import { defineConfig } from 'eslint/config'
import vuePerfectionist from 'eslint-plugin-vue-perfectionist'

export default defineConfig([
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tsParser },
    },
    plugins: { 'vue-perfectionist': vuePerfectionist },
    rules: {
      'vue-perfectionist/prefer-explicit-component': 'error',
    },
  },
])
```

## :book: Rule Details

Use the component tag directly for a fixed name. For a choice between two
components, put the condition on the tags with `v-if` and `v-else`. Keep
`<component>` for simple references to a view selected elsewhere.

::: correct

```vue
<template>
  <EditForm v-if="isEdit" />
  <AddForm v-else />
  <component :is="currentComponent" />
  <component :is="item?.component" />
  <component :is="components[item.type]" />
</template>
```

:::

::: incorrect

```vue
<template>
  <component is="EditForm" />
  <component :is="'EditForm'" />
  <component :is="isEdit ? EditForm : AddForm" />
  <component :is="customForm ?? DefaultForm" />
  <component :is="getConfig().component" />
  <component :is="components[isEdit ? 'edit' : 'add']" />
</template>
```

:::

## :wrench: Options

```js
const rules = {
  'vue-perfectionist/prefer-explicit-component': [
    'error',
    { allow: ['identifier', 'member', 'computed-member'] },
  ],
}
```

### `allow`

The array replaces the defaults. All three forms are enabled by default.
The outermost access determines the form. For example, `allow: ['computed-member']`
accepts `components[item.type]` even though its key uses dot access.

| Value             | Example                                  |
| ----------------- | ---------------------------------------- |
| `identifier`      | `currentComponent`                       |
| `member`          | `props.config.component`                 |
| `computed-member` | `components[type]`, `components['edit']` |

With `allow: []`, the rule reports all three forms.

::: incorrect explicit-components-only

```vue
<template>
  <component :is="currentComponent" />
  <component :is="item.component" />
  <component :is="components[type]" />
</template>
```

:::

## Scope

The rule checks `is`, `:is`, and `v-bind:is` on `<component>` and `<Component>`
only. It skips dynamic arguments, object bindings such as `v-bind="attrs"`,
and `v-pre` subtrees.

The rule checks receivers and keys recursively. Optional chaining and
TypeScript wrappers are transparent. Keys may also be static strings or
numbers. Calls, conditions, and logical expressions are reported even inside
a reference. The rule does not inspect variable initializers.

## Automatic fixes

The rule provides no automatic fixes or suggestions. Splitting a dynamic
component into branches can affect slot bindings and component instance reuse.

## :mag: Implementation

- [Rule source](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/prefer-explicit-component.ts)
- [Test source](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/prefer-explicit-component.test.ts)
