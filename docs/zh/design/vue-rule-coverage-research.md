---
description: 潜在 Vue 专用规则的上游覆盖情况及边界。
---

# Vue 规则覆盖调研 {#vue-rule-coverage-research}

2026 年 11 月 20 日，对照了 eslint-plugin-vue 10.12.1 和仓库支持的最低 Vue 版本 3.5.42。参阅 [eslint-plugin-vue 规则目录](https://eslint.vuejs.org/rules/)。

## 推荐候选 {#recommended-candidates}

### 1. `no-watcher-cleanup-after-await` {#no-watcher-cleanup-after-await}

已实现为 [`no-watcher-cleanup-after-await`](../rules/no-watcher-cleanup-after-await.md)。

`onWatcherCleanup()` 在侦听器同步执行时，将清理函数注册到当前侦听器。异步暂停后再调用，可能使已经失效的任务继续运行。回调参数 `onCleanup` 已绑定到对应的侦听器实例，具有不同的时序约束。参阅 [Vue 侦听器清理指南](https://vuejs.org/guide/essentials/watchers.html#side-effect-cleanup)和[文档讨论](https://github.com/vuejs/docs/issues/3222)。

检查同一个 Vue `watch`、`watchEffect`、`watchPostEffect` 或 `watchSyncEffect` 回调中，在 `await` 之后调用 Vue 的 `onWatcherCleanup` 的情况。首版支持内联回调、导入别名，以及能确定已经执行过 `await` 的路径。回调参数 `onCleanup` 可以正常使用。仅报告，因为移动调用可能改变清理时机，也可能引用尚未创建的资源。

```ts
watch(source, async () => {
  const resource = await openResource()

  onWatcherCleanup(() => resource.close())
})
```

上游 `no-watch-after-await` 和 `no-restricted-call-after-await` 检查组件 `setup()` 中的侦听器注册或配置指定的调用。在 10.12.1 中，将 `onWatcherCleanup` 加入后者的限制后，`setup()` 自身在 `await` 后调用它会收到诊断，上例中的侦听器回调仍能通过。参阅 [`no-watch-after-await`](https://eslint.vuejs.org/rules/no-watch-after-await.html) 和 [`no-restricted-call-after-await` 源码](https://github.com/vuejs/eslint-plugin-vue/blob/v10.12.1/lib/rules/no-restricted-call-after-await.ts)。

### 2. `no-unstable-v-for-key` {#no-unstable-v-for-key}

Vue 用 `key` 跨渲染识别节点。把新生成的随机数拼进 `key`，可能导致重新渲染时替换该行，丢失子组件或 DOM 的本地状态。参阅 [Vue 列表渲染指南](https://vuejs.org/guide/essentials/list.html#maintaining-state-with-key)和 [`key` API](https://vuejs.org/api/built-in-special-attributes.html#key)。

检查带 `v-for` 的元素或 `<template>` 自身的 `:key`。首版识别求值时直接调用且未被遮蔽的模板全局 API，包括 `Math.random()` 和 `Date.now()`，也覆盖字符串插值和拼接。每次创建新符号的 `Symbol(item.id)` 也可以纳入。允许数据创建时分配的稳定 ID，以及循环外有意用变化的 `key` 重置组件的写法。索引作为 `key` 有单独的[上游提案](https://github.com/vuejs/eslint-plugin-vue/issues/3031)。仅报告，因为规则无法选择合适的业务 ID。参阅 [Vue 3.5.42 的模板全局变量白名单](https://github.com/vuejs/core/blob/v3.5.42/packages/shared/src/globalsAllowList.ts)。

```vue
<template>
  <Row
    v-for="item in items"
    :key="`${item.id}-${Math.random()}`"
    :item
  />
</template>
```

`require-v-for-key` 检查是否提供了 `key`，`valid-v-for` 检查 `key` 是否引用循环变量，因此可以捕获单独使用的 `:key="Math.random()"`。上例引用了 `item.id`，其节点身份仍会变化。用 eslint-plugin-vue 10.12.1 实测，上例通过了这两条规则以及 `no-v-for-template-key-on-child`。参阅 [`require-v-for-key`](https://eslint.vuejs.org/rules/require-v-for-key.html)、[`valid-v-for`](https://eslint.vuejs.org/rules/valid-v-for.html) 和 [`no-v-for-template-key-on-child`](https://eslint.vuejs.org/rules/no-v-for-template-key-on-child.html)。

### 3. `no-reactive-composable-return` {#no-reactive-composable-return}

已实现为 [`no-reactive-composable-return`](../rules/no-reactive-composable-return.md)。

Vue 推荐组合式函数返回包含 ref 状态的普通对象，这样调用方可以解构 API 并保留响应性。有些 API 有意返回完整的响应式代理供调用方使用，因此适合作为按需启用的约定。参阅 [Vue 的组合式函数返回值指南](https://vuejs.org/guide/reusability/composables.html#return-values)和 [VueUse 编写指南](https://vueuse.org/guidelines#general)。

```ts
function useCounter() {
  return reactive({ count: 0 })
}
```

沿用仓库的组合式函数选择方式。首版检查直接返回 Vue 的 `reactive()` 或 `shallowReactive()`，以及能从初始化表达式确认来源且未重新赋值的局部绑定。允许普通对象的某个字段显式暴露响应式对象。仅报告，因为迁移会影响调用方访问状态的方式。本仓库的 [`require-composable-return-bindings`](../rules/require-composable-return-bindings.md) 检查返回的对象字面量字段。上游 [`no-ref-object-reactivity-loss`](https://eslint.vuejs.org/rules/no-ref-object-reactivity-loss.html) 检查已知 ref 的读取。

### 4. `no-eager-composable-input-normalization` {#no-eager-composable-input-normalization}

Vue 的示例在副作用内调用 `toValue()`，以便追踪 ref 或 getter 输入。在副作用外解析成标量，再从副作用中读取这个值，会捕获当时的快照。参阅 [Vue 的组合式函数参数指南](https://vuejs.org/guide/reusability/composables.html#input-arguments)和 [`toValue()` API](https://vuejs.org/api/reactivity-utilities.html#tovalue)。

```ts
function useRequest(source: MaybeRefOrGetter<string>) {
  const url = toValue(source)

  watchEffect(() => fetch(url))
}
```

首版针对选定的组合式函数。要求参数显式标注为 Vue 的 `MaybeRefOrGetter` 标量类型，通过 Vue 的 `toValue()` 在副作用外初始化未重新赋值的局部绑定，而且能确认该绑定被后续副作用读取。对 `watch()` 检查它的来源 getter，因为回调中的读取不会收集依赖。允许在副作用外有意读取一次的场景。仅报告，因为移动调用会改变求值时机，getter 也可能被重复执行。上例通过了 eslint-plugin-vue 10.12.1 的 prop 和 ref 响应性丢失检查。参阅 [`no-setup-props-reactivity-loss`](https://eslint.vuejs.org/rules/no-setup-props-reactivity-loss.html) 和 [`no-ref-object-reactivity-loss`](https://eslint.vuejs.org/rules/no-ref-object-reactivity-loss.html)。

## 已有覆盖和暂缓方向 {#existing-coverage-and-deferred-ideas}

- 本仓库已经覆盖组合式函数的返回和解构顺序、子组件迁移到 `defineModel`、model 命名、模板表达式复杂度、组合式函数清理作用域、类型化注入键以及 `watchEffect` 别名风格。参阅[插件规则目录](../rules/)。
- 在 `<script setup>` 顶层将解构的 prop 直接传给组合式函数，与上游 [`no-setup-props-reactivity-loss`](https://eslint.vuejs.org/rules/no-setup-props-reactivity-loss.html) 重叠。Vue 编译器也会诊断直接将解构 prop 作为 `watch()` 来源的写法。更广泛的参数规则需要确认目标参数确实要保留响应性。参阅[将解构的 prop 传入函数](https://vuejs.org/guide/components/props.html#passing-destructured-props-into-functions)。
- `no-define-model-default` 和 `require-explicit-slots` 已有[上游专用规则](https://eslint.vuejs.org/rules/)。本仓库的 [`require-component-slots`](../rules/require-component-slots.md) 检查组件使用处是否提供配置指定的插槽。
- 独立来源数组与返回数组的 getter 可能有不同的 `watch()` 回调频率，首次回调收到的旧值也可能不同。可作为显式启用的风格约定，仅报告。参阅 [Vue 的侦听器实现](https://github.com/vuejs/core/blob/main/packages/reactivity/src/watch.ts)。
- 可配置的本地模板事件处理器命名约定可以补充 [`v-on-handler-style`](https://eslint.vuejs.org/rules/v-on-handler-style.html)。将范围限制到能解析到本地声明的处理器，允许导入、对象成员和插槽提供的处理器保留原名。
- 上游 [`no-mutating-props`](https://eslint.vuejs.org/rules/no-mutating-props.html) 覆盖 prop 深层修改，包括以嵌套 prop 为目标的 `v-model`。同一作用域内的 `defineExpose({ count: count.value })` 若引用已知 ref，也与 [`no-ref-object-reactivity-loss`](https://eslint.vuejs.org/rules/no-ref-object-reactivity-loss.html) 重叠。
