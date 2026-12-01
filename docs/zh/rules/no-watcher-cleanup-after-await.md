---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/no-watcher-cleanup-after-await
description: 禁止在 Vue 内联侦听回调的 await 之后调用 onWatcherCleanup。
---

# vue-perfectionist/no-watcher-cleanup-after-await

> 禁止在 Vue 内联侦听回调的 `await` 之后调用 `onWatcherCleanup()`。

<!-- summary:start -->

::: info 规则速览

| 项目     | 说明                                          |
| -------- | --------------------------------------------- |
| 适用范围 | Vue 脚本及独立 JS/TS 文件                     |
| 默认行为 | 到达清理注册的每条路径均已执行 await 时报告。 |
| 必需选项 | 无；启用后即使用默认选项。                    |
| 自动修复 | —                                             |
| 类型信息 | 不需要 TypeScript 类型服务。                  |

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
      'vue-perfectionist/no-watcher-cleanup-after-await': 'error',
    },
  },
])
```

## :book: 规则详情 {#rule-details}

Vue 的 `onWatcherCleanup()` 依赖当前活跃的侦听器来注册清理函数。回调在 `await` 处挂起后，Vue 已恢复先前活跃的侦听器。请在挂起前注册清理函数，让 Vue 在侦听器重新运行时能取消过时的操作。回调参数 `onCleanup` 已绑定到该侦听器，可以在 `await` 后调用。侦听器重新运行或停止时，Vue 只会执行当时已注册的清理函数。详见 [Vue 侦听器清理指南](https://cn.vuejs.org/guide/essentials/watchers.html#side-effect-cleanup)。

::: correct

```vue
<script setup lang="ts">
import { onWatcherCleanup, ref, watch } from 'vue'

const userId = ref(1)

watch(userId, async id => {
  const controller = new AbortController()

  onWatcherCleanup(() => controller.abort())
  await fetch(`/api/users/${id}`, { signal: controller.signal })
})
</script>
```

:::

::: incorrect

```vue
<script setup lang="ts">
import { onWatcherCleanup, ref, watch } from 'vue'

const userId = ref(1)

watch(userId, async id => {
  const controller = new AbortController()

  await fetch(`/api/users/${id}`, { signal: controller.signal })
  onWatcherCleanup(() => controller.abort())
})
</script>
```

:::

只有到达清理调用的每条可达路径都经过 `await` 时，规则才会在被调用的函数上报告。下面两个分支都会在注册清理前挂起。

::: incorrect

```js
import { onWatcherCleanup, watchEffect } from 'vue'

watchEffect(async () => {
  if (useCache()) {
    await readCache()
  } else {
    await loadData()
  }

  onWatcherCleanup(dispose)
})
```

:::

异步打开资源时，请在 `await` 前注册清理函数。如果侦听器在资源就绪前重新运行或停止，就在拿到资源时立即释放。

::: correct

```js
import { watchEffect } from 'vue'

watchEffect(async onCleanup => {
  let invalidated = false
  let dispose

  onCleanup(() => {
    invalidated = true
    dispose?.()
  })

  const release = await openResource()
  if (invalidated) {
    release()
    return
  }

  dispose = release
})
```

:::

## :wrench: 选项 {#options}

此规则没有选项，只报告诊断，无自动修复或修复建议。

## 适用范围 {#scope}

规则检查普通 SFC 脚本、`<script setup>` 和独立 JavaScript、TypeScript 中传给 `watch`、`watchEffect`、`watchPostEffect` 或 `watchSyncEffect` 的内联异步箭头函数及函数表达式。支持来自 `vue` 的具名导入、导入别名以及非计算属性的命名空间调用。启用共享的[自动导入设置](/zh/guide/configuration#auto-imported-vue-apis)后，规则也识别未绑定的 Vue API 名称。局部绑定优先。

函数引用、侦听源、模板表达式、可选 API 调用以及因展开参数而无法确定回调位置的调用均在检查范围之外。嵌套函数有独立的控制流，其中的 Vue 内联侦听回调会单独检查。
类静态块和静态字段初始化器在类的计算属性名求值后执行，沿用所在侦听回调的挂起状态。实例字段初始化器在创建实例时执行。

规则根据 ESLint 控制流分析显式的 `await` 表达式，并根据语法近似判断分支可达性和异常。对于解构声明和赋值，先分析右侧值，再分析解构模式。规则跳过解构模式内部的 `await` 以及 `for await...of` 的隐式挂起。

规则会考虑 `break` 和 `continue` 跳转前经过的 `finally` 块。规则从可能抛错的操作处跟踪异常，异常经过中间的 `finally` 块后才进入外层 `catch`。如果对 `await` 操作数求值时发生同步异常，控制流可在挂起前进入 `catch` 或 `finally`。如果被等待的 Promise 拒绝，则在挂起后进入相应的处理逻辑。对于 `finally` 之后的调用，规则检查实际能够继续到达该调用的路径。

### 条件 await {#conditional-awaits}

下面的条件分支可以跳过 `await`，因此规则不会报告这次调用。如果 `useCache()` 返回 `true`，调用会在挂起后执行，Vue 无法为本次运行注册清理函数。

```js
import { onWatcherCleanup, watchEffect } from 'vue'

watchEffect(async () => {
  if (useCache()) {
    await readCache()
  }

  onWatcherCleanup(dispose)
})
```

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/no-watcher-cleanup-after-await.ts)
- [测试源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/no-watcher-cleanup-after-await.test.ts)
