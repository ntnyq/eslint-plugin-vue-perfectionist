---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/prefer-await-next-tick
description: Prefer await nextTick() for Vue DOM updates.
---

# vue-perfectionist/prefer-await-next-tick

> Prefer `await nextTick()` for Vue DOM updates.

<!-- summary:start -->

::: info At a glance

| Concern          | Behavior                                                               |
| ---------------- | ---------------------------------------------------------------------- |
| Scope            | Vue scripts and standalone JS/TS files                                 |
| Defaults         | Report arguments, .then() calls, and standalone nextTick() statements. |
| Required options | None; enabling the rule uses its defaults.                             |
| Automatic fixes  | —                                                                      |
| Type information | No TypeScript type services required.                                  |

:::

<!-- summary:end -->

## Usage

Enable this rule alongside your existing parser configuration. Vue SFCs need
`vue-eslint-parser`, and TypeScript scripts need `@typescript-eslint/parser`.

```js
import { defineConfig } from 'eslint/config'
import vuePerfectionist from 'eslint-plugin-vue-perfectionist'

export default defineConfig([
  // Your existing Vue and TypeScript parser configurations go here.
  {
    files: ['**/*.{vue,js,ts}'],
    plugins: { 'vue-perfectionist': vuePerfectionist },
    rules: {
      'vue-perfectionist/prefer-await-next-tick': 'error',
    },
  },
])
```

## :book: Rule Details

When an operation needs the updated DOM, put it after `await nextTick()`.
A standalone `nextTick()` leaves the following statements running immediately.
The rule also reports calls with arguments and direct `.then()` chains, even
when the whole expression is awaited.

::: correct

```vue
<script setup>
import { nextTick, ref } from 'vue'

const visible = ref(false)

async function open() {
  visible.value = true
  await nextTick()
  document.querySelector('#search')?.focus()
}
</script>

<template>
  <input
    v-if="visible"
    id="search"
  />
  <button @click="open">Search</button>
</template>
```

:::

::: incorrect

```js
import { nextTick } from 'vue'

async function update() {
  nextTick(() => focusInput())
  nextTick(focusInput)
  nextTick().then(focusInput)
  await nextTick(focusInput)
  await nextTick().then(focusInput)
  nextTick()
}
```

:::

You can return the promise, store it, or combine it with other promises.
The rule checks the call site and does not track later uses of a variable.

::: correct

```ts
import { nextTick as tick } from 'vue'

function waitForUpdate() {
  return tick()
}

async function refresh() {
  await Promise.all([tick(), loadData()])
}
```

:::

## :wrench: Options

This rule has no options.

## Scope

The rule checks Vue scripts and standalone JavaScript and TypeScript files.
It recognizes named imports from `vue`, aliases, and namespace calls such as
`Vue.nextTick()`. Enable the shared [autoImport setting](/guide/configuration)
to recognize unbound `nextTick` and `defineComponent`. Local bindings, type-only
imports, and imports from other modules take precedence.

For `this.$nextTick()`, the component must be an object exported as the default
from a Vue SFC or passed directly to Vue's `defineComponent()`. The rule checks
lifecycle hooks, `data`, `provide`, `render`, methods, computed getters and
setters, and watchers declared as functions or objects with a `handler`.
Nested arrows inherit the receiver. Nested ordinary functions and `setup` do not.

::: incorrect

```vue
<script>
export default {
  mounted() {
    this.$nextTick(this.focusInput)
  },
}
</script>
```

:::

Template expressions, optional or computed calls to `nextTick` or `$nextTick`,
and calls on arbitrary objects are skipped. Any argument, including a spread,
triggers a report. A direct `.then()` call also matches a static `['then']()`
access. Each tick call produces at most one diagnostic.

## Automatic fixes

The rule offers no automatic fixes or editor suggestions. Moving a callback
after `await` can delay later statements and change error propagation. Adding
`async` also changes a synchronous function's return value to a promise.

## :mag: Implementation

- [Rule source](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/prefer-await-next-tick.ts)
- [Test source](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/prefer-await-next-tick.test.ts)
