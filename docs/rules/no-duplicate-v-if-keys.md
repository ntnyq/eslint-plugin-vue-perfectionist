---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/no-duplicate-v-if-keys
description: Disallow duplicate keys across v-if, v-else-if and v-else branches.
---

# vue-perfectionist/no-duplicate-v-if-keys

> Disallow duplicate keys across v-if, v-else-if and v-else branches.

<!-- summary:start -->

::: info At a glance

| Concern          | Behavior                                                                     |
| ---------------- | ---------------------------------------------------------------------------- |
| Scope            | Template                                                                     |
| Defaults         | Compare static values and dynamic expressions within each conditional chain. |
| Required options | None; enabling the rule uses its defaults.                                   |
| Automatic fixes  | —                                                                            |
| Type information | No TypeScript type services required.                                        |

:::

<!-- summary:end -->

## Usage

```js
import tsParser from '@typescript-eslint/parser'
import vuePerfectionist from 'eslint-plugin-vue-perfectionist'
import vueParser from 'vue-eslint-parser'

export default [
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tsParser },
    },
    plugins: { 'vue-perfectionist': vuePerfectionist },
    rules: { 'vue-perfectionist/no-duplicate-v-if-keys': 'error' },
  },
]
```

## :book: Rule Details

Each branch can omit its key. When multiple branches provide keys, give each
one a distinct value. For example, include the view name when both views use
the same record ID.

::: correct

```vue
<template>
  <Preview
    v-if="preview"
    :key="`preview-${item.id}`"
  />
  <Editor
    v-else
    :key="`editor-${item.id}`"
  />
</template>
```

:::

::: incorrect

```vue
<template>
  <Preview
    v-if="preview"
    :key="item.id"
  />
  <Loading v-else-if="loading" />
  <Editor
    v-else
    :key="item.id"
  />
</template>
```

:::

Static keys are compared by value and type. `key="1"` and `:key="1"` differ
because the first is a string and the second is a number.

::: incorrect

```vue
<template>
  <Foo
    v-if="active"
    key="card"
  />
  <Bar
    v-else
    :key="'card'"
  />
</template>
```

:::

When comparing static values, the rule ignores TypeScript assertions and
`satisfies` and compares signed numeric literals by value. Both keys below
evaluate to `-1`.

::: incorrect

```vue
<script setup lang="ts">
defineProps<{ active: boolean }>()
</script>

<template>
  <Foo
    v-if="active"
    :key="-0x1"
  />
  <Bar
    v-else
    :key="-1 as const"
  />
</template>
```

:::

Attribute names are case-sensitive. Vue treats `Key` and `:Key` as ordinary
attributes. The rule skips forced DOM property bindings (`:key.prop` and
`.key`) and HTML attribute bindings (`:key.attr`) and continues looking for
a `key` on the same tag.

::: correct

```vue
<template>
  <div
    v-if="active"
    :key.attr="id"
    :key="other"
  />
  <div
    v-else
    :key="id"
  />
</template>
```

:::

## :wrench: Options

This rule has no options.

## Scope

The rule checks explicit `key`, `:key` and `v-bind:key` attributes on sibling
elements, components and `<template>` branches. Nested chains are independent.
The rule skips object bindings and dynamic argument names.

Between branches, Vue ignores comments and five HTML whitespace characters
(space, tab, line feed, form feed and carriage return). Character references
are decoded before comparison. For example, `&#32;` preserves the chain,
while a non-breaking space (`&nbsp;`) or an ideographic space (`U+3000`)
breaks it. A new `v-if`, an unrelated element, an interpolation or any other
text also ends the chain.

Dynamic expressions are compared by token sequence, ignoring spacing,
comments and outer parentheses. `(item . id)` matches `item.id`.
`item?.id` and `item['id']` are distinct. The rule does not evaluate expressions.

Each repeated attribute is reported with the line number of its first use.
Changing a key can affect component state and transitions, so the rule
offers no automatic fixes or suggestions.

## :mag: Implementation

- [Rule source](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/no-duplicate-v-if-keys.ts)
- [Test source](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/no-duplicate-v-if-keys.test.ts)
