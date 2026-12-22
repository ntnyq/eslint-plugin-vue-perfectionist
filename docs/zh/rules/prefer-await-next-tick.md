---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/prefer-await-next-tick
description: 优先使用 await nextTick() 等待 Vue 更新 DOM。
---

# vue-perfectionist/prefer-await-next-tick

> 优先使用 `await nextTick()` 等待 Vue 更新 DOM。

<!-- summary:start -->

::: info 规则速览

| 项目     | 说明                                                          |
| -------- | ------------------------------------------------------------- |
| 适用范围 | Vue 脚本及独立 JS/TS 文件                                     |
| 默认行为 | 报告传参调用、直接链式调用 .then() 和独立的 nextTick() 语句。 |
| 必需选项 | 无；启用后即使用默认选项。                                    |
| 自动修复 | —                                                             |
| 类型信息 | 不需要 TypeScript 类型服务。                                  |

:::

<!-- summary:end -->

## 用法 {#usage}

在现有解析器配置中启用此规则。Vue SFC 需要 `vue-eslint-parser`，TypeScript 脚本需要 `@typescript-eslint/parser`。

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

## :book: 规则详情 {#rule-details}

如果操作依赖更新后的 DOM，请将该操作放在 `await nextTick()` 之后。
单独调用 `nextTick()` 时，后续语句会立即执行。传入参数或直接链式调用
`.then()` 也会触发报告，即使整个表达式前已有 `await`。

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

可以返回或保存 Promise，也可以将其与其他 Promise 组合使用。规则只检查调用处，不追踪变量的后续用法。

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

## :wrench: 选项 {#options}

此规则没有选项。

## 适用范围 {#scope}

规则检查 Vue 脚本和独立的 JavaScript、TypeScript 文件，识别从 `vue` 导入的具名 API、导入别名和 `Vue.nextTick()` 等命名空间调用。启用共享的 [autoImport 设置](/zh/guide/configuration) 后，还会识别未绑定的 `nextTick` 和 `defineComponent`。局部绑定、仅类型导入和其他模块的导入优先。

对于 `this.$nextTick()`，组件选项对象须由 Vue 单文件组件直接默认导出，或直接传给 Vue 的 `defineComponent()`。规则检查生命周期钩子、`data`、`provide`、`render`、组件方法、计算属性的读取和写入函数，以及函数形式或带 `handler` 的对象形式的侦听器。嵌套箭头函数继承外层的 `this`。规则跳过嵌套普通函数和 `setup` 中的 `this`。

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

规则跳过模板表达式、可选调用、通过计算属性访问的 `nextTick` 或 `$nextTick`，以及任意其他对象上的调用。传入任何参数都会触发报告，包括展开参数。直接调用 `.then()` 的检查也涵盖静态的 `['then']()` 写法。每次调用最多报告一次。

## 自动修复 {#automatic-fixes}

此规则不提供自动修复或编辑器建议。将回调移到 `await` 之后可能推迟后续语句的执行，并改变异常传播方式。为同步函数添加 `async` 还会使函数返回 Promise。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/prefer-await-next-tick.ts)
- [测试源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/prefer-await-next-tick.test.ts)
