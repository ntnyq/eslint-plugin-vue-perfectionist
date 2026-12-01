---
description: Upstream coverage and boundaries for potential Vue-specific rules.
---

# Vue Rule Coverage Research

Reviewed on November 20, 2026, against eslint-plugin-vue 10.12.1 and the
repository's Vue 3.5.42 minimum. See the
[eslint-plugin-vue rule catalog](https://eslint.vuejs.org/rules/).

## Recommended candidates

### 1. `no-watcher-cleanup-after-await`

Implemented as [`no-watcher-cleanup-after-await`](../rules/no-watcher-cleanup-after-await.md).

`onWatcherCleanup()` registers cleanup on the active watcher during its
synchronous execution. Calling it after suspension can leave stale work running.
The callback argument `onCleanup` is bound to the watcher and has a different
timing contract. See [watcher cleanup in the Vue guide](https://vuejs.org/guide/essentials/watchers.html#side-effect-cleanup)
and the [documentation discussion](https://github.com/vuejs/docs/issues/3222).

Report a resolved Vue `onWatcherCleanup` call after an `await` in the same
identified `watch`, `watchEffect`, `watchPostEffect`, or `watchSyncEffect`
callback. Start with inline callbacks and paths where suspension is certain.
Support Vue import aliases and distinguish the callback's `onCleanup` binding.
Report without a fix because moving the call can change which resources are
available and when they are disposed.

```ts
watch(source, async () => {
  const resource = await openResource()

  onWatcherCleanup(() => resource.close())
})
```

Upstream `no-watch-after-await` and `no-restricted-call-after-await` check
registration or configured calls in component `setup()`. In 10.12.1,
configuring the latter to restrict `onWatcherCleanup` reports a call after
`await` in `setup()` itself and accepts the watcher callback above. See
[`no-watch-after-await`](https://eslint.vuejs.org/rules/no-watch-after-await.html)
and [`no-restricted-call-after-await` source](https://github.com/vuejs/eslint-plugin-vue/blob/v10.12.1/lib/rules/no-restricted-call-after-await.ts).

### 2. `no-unstable-v-for-key`

Vue uses keys to track node identity across renders. A key that includes a fresh
random value can replace a row and discard its local component or DOM state on
re-render. See [list identity in the Vue guide](https://vuejs.org/guide/essentials/list.html#maintaining-state-with-key)
and [the `key` API](https://vuejs.org/api/built-in-special-attributes.html#key).

Check the `:key` on the element or `<template>` that owns the `v-for`. Start
with direct calls to the unshadowed template globals `Math.random()` and
`Date.now()` evaluated as part of the key, including interpolations and
concatenation. A fresh `Symbol(item.id)` is another candidate. Leave item IDs
assigned when data is created and deliberate resets outside the loop alone.
Keep index keys out of scope and report without a fix because the rule cannot
choose a domain ID. See [Vue 3.5.42's template globals](https://github.com/vuejs/core/blob/v3.5.42/packages/shared/src/globalsAllowList.ts).

```vue
<template>
  <Row
    v-for="item in items"
    :key="`${item.id}-${Math.random()}`"
    :item
  />
</template>
```

`require-v-for-key` checks key presence. `valid-v-for` requires the key to use a
loop variable, so it already catches a bare `:key="Math.random()"` on that
basis. The composite key above uses `item.id` and still changes identity. It
passes those two checks and `no-v-for-template-key-on-child` in eslint-plugin-vue
10.12.1. Index keys have a separate proposal. See
[`require-v-for-key`](https://eslint.vuejs.org/rules/require-v-for-key.html),
[`valid-v-for`](https://eslint.vuejs.org/rules/valid-v-for.html),
[`no-v-for-template-key-on-child`](https://eslint.vuejs.org/rules/no-v-for-template-key-on-child.html),
and the [index key proposal](https://github.com/vuejs/eslint-plugin-vue/issues/3031).

### 3. `no-reactive-composable-return`

Implemented as [`no-reactive-composable-return`](../rules/no-reactive-composable-return.md).

Vue recommends returning a plain object with ref-valued state so callers can
destructure the public API and retain reactivity. Returning a reactive proxy can
be intentional when callers keep the object intact, so this is an opt-in
convention. See [Vue's composable return guidance](https://vuejs.org/guide/reusability/composables.html#return-values)
and [VueUse's authoring guidelines](https://vueuse.org/guidelines#general).

```ts
function useCounter() {
  return reactive({ count: 0 })
}
```

Reuse the existing composable selection policy. Start with direct returns of
Vue's `reactive()` or `shallowReactive()`, plus unchanged local bindings whose
initializers establish that origin. Allow return objects that contain refs,
including a field that deliberately exposes a reactive object. Report without a
fix because migrating an existing return can change consumer access patterns.
The local `require-composable-return-bindings` rule checks fields in returned
object literals. Upstream `no-ref-object-reactivity-loss` checks reads of known
refs. See [`require-composable-return-bindings`](../rules/require-composable-return-bindings.md)
and [`no-ref-object-reactivity-loss`](https://eslint.vuejs.org/rules/no-ref-object-reactivity-loss.html).

### 4. `no-eager-composable-input-normalization`

Vue's adaptable composable example calls `toValue()` during an effect so that a
ref or getter input can be tracked. Normalizing the input before the effect and
closing over a scalar result captures a single value. See
[Vue's composable input guidance](https://vuejs.org/guide/reusability/composables.html#input-arguments)
and [the `toValue()` API](https://vuejs.org/api/reactivity-utilities.html#tovalue).

```ts
function useRequest(source: MaybeRefOrGetter<string>) {
  const url = toValue(source)

  watchEffect(() => fetch(url))
}
```

Start with a selected composable, an explicitly annotated Vue
`MaybeRefOrGetter` scalar parameter, and an unchanged local binding initialized
by Vue's `toValue()` outside a known effect. Require evidence that an identified
effect closes over the binding. For `watch()`, inspect its source getter since
its callback reads do not establish dependencies. Allow intentional one-shot
normalization outside effects. Report without a fix because moving
normalization changes evaluation timing and may re-evaluate a getter.
The example passes the upstream prop and ref reactivity loss checks in
eslint-plugin-vue 10.12.1. See [`no-setup-props-reactivity-loss`](https://eslint.vuejs.org/rules/no-setup-props-reactivity-loss.html)
and [`no-ref-object-reactivity-loss`](https://eslint.vuejs.org/rules/no-ref-object-reactivity-loss.html).

## Existing coverage and deferred ideas

- The repository already covers composable return and destructuring order,
  child-side `defineModel` migrations and model name casing, template expression
  complexity, composable cleanup scope, typed injection keys, and
  `watchEffect` alias style. See the [plugin rule catalog](../rules/).
- Passing a destructured prop directly to a composable from the root of
  `<script setup>` already overlaps
  [`no-setup-props-reactivity-loss`](https://eslint.vuejs.org/rules/no-setup-props-reactivity-loss.html).
  Vue also diagnoses direct use of a destructured prop as a `watch()` source.
  A broader argument rule would need evidence that the specific parameter is
  intended to stay reactive. See
  [passing destructured props to functions](https://vuejs.org/guide/components/props.html#passing-destructured-props-into-functions).
- `no-define-model-default` and `require-explicit-slots` already have dedicated
  [upstream rules](https://eslint.vuejs.org/rules/). The local
  [`require-component-slots`](../rules/require-component-slots.md) checks
  configured slots at component usage sites.
- An array of independent `watch()` sources and a getter returning an array can
  differ in callback frequency and the initial old value. Treat a preference as
  opt-in style guidance and avoid automatic conversion. See
  [the watcher implementation](https://github.com/vuejs/core/blob/main/packages/reactivity/src/watch.ts).
- A configurable naming convention for local template event handlers could
  complement [`v-on-handler-style`](https://eslint.vuejs.org/rules/v-on-handler-style.html).
  Limit it to resolved local declarations so imported, member, and slot-provided
  handlers can retain their existing names.
- Upstream [`no-mutating-props`](https://eslint.vuejs.org/rules/no-mutating-props.html)
  covers deep prop mutation, including nested `v-model` targets. A same-scope
  `defineExpose({ count: count.value })` read of a known ref overlaps
  [`no-ref-object-reactivity-loss`](https://eslint.vuejs.org/rules/no-ref-object-reactivity-loss.html).
