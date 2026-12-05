---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/no-reactive-composable-return
description: 禁止组合式函数直接返回 Vue 响应式代理。
---

# vue-perfectionist/no-reactive-composable-return

> 禁止组合式函数直接返回 Vue 响应式代理。

<!-- summary:start -->

::: info 规则速览

| 项目     | 说明                                                                            |
| -------- | ------------------------------------------------------------------------------- |
| 适用范围 | Vue 脚本及独立 JS/TS 文件                                                       |
| 默认行为 | 报告具名 useXxx 组合式函数直接返回 reactive() 或 shallowReactive() 结果的写法。 |
| 必需选项 | 无；启用后即使用默认选项。                                                      |
| 自动修复 | —                                                                               |
| 类型信息 | 不需要 TypeScript 类型服务。                                                    |

:::

<!-- summary:end -->

解构响应式代理时会读取一次属性值。像 `count` 这样的原始值解构出来后，
就无法继续跟踪 `state.count` 的更新。返回包含 ref 的普通对象，调用方解构后
仍能跟踪状态变化。参阅 [Vue 组合式函数返回值约定](https://cn.vuejs.org/guide/reusability/composables.html#return-values)。

## 用法 {#usage}

配置插件和解析器后，在 ESLint flat config 中启用此规则。参阅[配置指南](/zh/guide/configuration)。

```json
{
  "rules": {
    "vue-perfectionist/no-reactive-composable-return": "error"
  }
}
```

## :book: 规则详情 {#rule-details}

此规则报告直接返回 Vue `reactive()` 或 `shallowReactive()` 结果的写法。
如果返回的局部变量由上述调用初始化，且绑定没有被重新赋值，也会报告。
修改代理的属性不会重新赋值该绑定。

::: incorrect

```ts
import { reactive, shallowReactive } from 'vue'

export const usePage = () => reactive({ current: 1 })

export function useCounter() {
  const state = shallowReactive({ count: 0 })
  return state
}
```

:::

规则允许返回单个 ref 或普通对象。普通对象也可以用具名字段暴露整个代理，
调用方可以解构出该字段，再继续访问代理上的属性。

::: correct

```ts
import { reactive, ref } from 'vue'

export function useCounter() {
  const count = ref(0)
  return { count }
}

export function usePage() {
  const state = reactive({ current: 1 })
  return { state }
}
```

:::

## :wrench: 选项 {#options}

| 选项              | 类型       | 默认值        | 说明                                                     |
| ----------------- | ---------- | ------------- | -------------------------------------------------------- |
| `functionPattern` | `string`   | `'^use[A-Z]'` | 匹配函数绑定名称的正则表达式。空字符串匹配所有具名定义。 |
| `ignoreNames`     | `string[]` | `[]`          | 按绑定名称精确排除，优先于正则表达式。                   |

对于有意将代理作为公开 API 的组合式函数，可以用 `ignoreNames` 排除。

## 适用范围 {#scope}

基于语法和词法作用域检查独立 JS/TS 文件及两种 Vue 脚本块。规则检查名称匹配的函数声明、
用作变量初始化器的箭头函数和函数表达式，包括异步函数和表达式体箭头函数。每条显式
`return` 都在所属函数内检查。匿名回调、对象和类方法、生成器及模板表达式不在检查范围内。

规则识别从 `vue` 导入的具名 API（含别名）以及命名空间导入上的点号调用。启用
[共享自动导入识别](/zh/guide/configuration#auto-imported-vue-apis)后，也会检查未绑定的
`reactive` 和 `shallowReactive` 调用。`as`、`satisfies` 等 TypeScript 表达式包装不影响识别。
计算属性调用及可选链调用不在检查范围内。

当返回值是标识符时，规则会查找同一组合式函数中该变量唯一的初始化器。`var` 初始化器
需要位于包含 `return` 的块中，并且出现在 `return` 之前。模块级绑定、参数、重新赋值过的变量、
其他变量的别名，以及条件表达式或包装调用内部的结果不在检查范围内。

## 诊断与修复 {#diagnostics-and-fixes}

诊断指向返回的调用或标识符。将代理改为包含 ref 的普通对象可能改变调用方读写状态的方式，
因此规则仅报告，无自动修复或建议。

可以用 [require-composable-return-bindings](/zh/rules/require-composable-return-bindings)
检查返回的对象字面量如何声明字段。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/no-reactive-composable-return.ts)
- [测试源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/no-reactive-composable-return.test.ts)
