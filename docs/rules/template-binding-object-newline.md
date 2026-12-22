---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/template-binding-object-newline
description: Require line breaks in object literals within Vue template bindings.
---

# vue-perfectionist/template-binding-object-newline

> Require line breaks in object literals within Vue template bindings.

<!-- summary:start -->

::: info At a glance

| Concern          | Behavior                                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------- |
| Scope            | Template                                                                                  |
| Defaults         | Expand nonempty objects and their enclosing arrays in all bindings with static arguments. |
| Required options | None; enabling the rule uses its defaults.                                                |
| Automatic fixes  | Whitespace only                                                                           |
| Type information | No TypeScript type services required.                                                     |

:::

<!-- summary:end -->

:wrench: Automatic fixes change only whitespace and preserve trailing commas.

## Usage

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
      'vue-perfectionist/template-binding-object-newline': 'error',
    },
  },
])
```

## :book: Rule Details

Break after the opening brace and before the closing brace. Start each property on a separate line. Apply the same layout to the brackets and elements of every array enclosing a matching object.

::: correct

```vue
<template>
  <Tab
    :class="[
      base,
      {
        selected: active === tab.key,
      },
    ]"
    :style="{
      color: textColor,
    }"
  />
</template>
```

:::

::: incorrect

```vue
<template>
  <Tab
    :class="[base, { selected: active === tab.key }]"
    :style="{ color: textColor }"
  />
</template>
```

:::

## :wrench: Options

The default configuration omits `attributes`.

```js
{
  'vue-perfectionist/template-binding-object-newline': [
    'error',
    { minProperties: 1, multilineArray: true },
  ],
}
```

- `attributes` (`string[]`) checks all static `v-bind` arguments by default. A list selects exact, case-sensitive names as written in the template. An empty list disables checks.
- `minProperties` (positive integer, default `1`) sets the minimum property count. Each spread counts as one property.
- `multilineArray` (`boolean`, default `true`) preserves array layout when set to `false`. Objects inside arrays are still checked.

The following configuration checks only objects with at least two properties in `class` and `style`.

```js
{
  attributes: ['class', 'style'],
  minProperties: 2,
  multilineArray: false,
}
```

::: correct class-style-bindings

<!-- prettier-ignore -->
```vue
<template>
  <Tab :class="[base, {
    active,
    disabled,
  }]" :style="{ color }" :options="{ x, y }" />
</template>
```

:::

::: incorrect class-style-bindings

```vue
<template>
  <Tab :class="[base, { active, disabled }]" />
</template>
```

:::

## Scope

The rule checks `v-bind:name` and `:name`. It follows array elements (including spreads), both result branches of conditional expressions and both operands of logical expressions. It skips empty objects, argumentless bindings, dynamic arguments, condition tests, call arguments, function bodies and object property values.

## Automatic fixes and formatting

Commas may start or end a line when adjacent members are already on separate lines. Fixes preserve the line ending style and indent new member lines two spaces beyond the opening line. A formatter can handle indentation and trailing commas. The rule reports the affected object or array without fixing it when the attribute is unquoted or a required break would replace a comment or other non-whitespace text.

## :mag: Implementation

- [Rule source](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/template-binding-object-newline.ts)
- [Test source](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/template-binding-object-newline.test.ts)
