---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/prefer-explicit-component
description: 当 is 为复杂表达式或静态名称时，优先使用显式组件标签。
---

# vue-perfectionist/prefer-explicit-component

> 当 `is` 为复杂表达式或静态名称时，优先使用显式组件标签。

<!-- summary:start -->

::: info 规则速览

| 项目     | 说明                               |
| -------- | ---------------------------------- |
| 适用范围 | 模板                               |
| 默认行为 | 允许标识符、点号访问和方括号访问。 |
| 必需选项 | 无；启用后即使用默认选项。         |
| 自动修复 | —                                  |
| 类型信息 | 不需要 TypeScript 类型服务。       |

:::

<!-- summary:end -->

## 用法 {#usage}

以下完整扁平化配置支持 JavaScript 和 TypeScript Vue 单文件组件：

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

## :book: 规则详情 {#rule-details}

组件名称固定时，直接使用组件标签。在两个组件之间选择时，使用 `v-if` 和 `v-else` 控制渲染。组件由其他代码选定时，可以在 `<component>` 上直接引用。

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

## :wrench: 选项 {#options}

```js
const rules = {
  'vue-perfectionist/prefer-explicit-component': [
    'error',
    { allow: ['identifier', 'member', 'computed-member'] },
  ],
}
```

### `allow`

数组整体替换默认值，默认允许以下三种引用。规则根据最外层的访问方式分类。例如，配置 `allow: ['computed-member']` 时，仍允许 `components[item.type]`，其中下标使用了点号访问。

| 取值              | 示例                                     |
| ----------------- | ---------------------------------------- |
| `identifier`      | `currentComponent`                       |
| `member`          | `props.config.component`                 |
| `computed-member` | `components[type]`、`components['edit']` |

配置 `allow: []` 时，规则报告全部三种引用。

::: incorrect explicit-components-only

```vue
<template>
  <component :is="currentComponent" />
  <component :is="item.component" />
  <component :is="components[type]" />
</template>
```

:::

## 适用范围 {#scope}

仅检查 `<component>` 和 `<Component>` 上的 `is`、`:is` 和 `v-bind:is`。跳过动态指令参数、`v-bind="attrs"` 等对象绑定以及 `v-pre` 子树。

规则递归检查访问的对象和下标，忽略可选链和 TypeScript 类型包装。下标还可以是静态字符串或数字。引用中嵌套的调用、条件表达式和逻辑表达式也会触发报告。规则不追踪变量的初始值。

## 自动修复 {#automatic-fixes}

规则不提供自动修复或修复建议。将动态组件拆成多个条件分支可能影响插槽绑定和组件实例复用。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/prefer-explicit-component.ts)
- [测试源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/prefer-explicit-component.test.ts)
