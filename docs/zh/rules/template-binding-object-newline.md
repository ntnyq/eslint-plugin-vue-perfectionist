---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/template-binding-object-newline
description: 要求 Vue 模板绑定中的对象字面量使用多行格式。
---

# vue-perfectionist/template-binding-object-newline

> 要求 Vue 模板绑定中的对象字面量使用多行格式。

<!-- summary:start -->

::: info 规则速览

| 项目     | 说明                                               |
| -------- | -------------------------------------------------- |
| 适用范围 | 模板                                               |
| 默认行为 | 展开所有带静态参数的绑定中的非空对象及其外层数组。 |
| 必需选项 | 无；启用后即使用默认选项。                         |
| 自动修复 | 仅空白                                             |
| 类型信息 | 不需要 TypeScript 类型服务。                       |

:::

<!-- summary:end -->

:wrench: 自动修复仅调整空白，保留已有的尾随逗号。

## 用法 {#usage}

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

## :book: 规则详情 {#rule-details}

对象的左右花括号内侧都要换行，每个属性单独起一行。包含符合条件的对象时，各层数组也要在方括号内侧换行，每个元素单独起一行。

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

## :wrench: 选项 {#options}

默认配置省略 `attributes`。

```js
{
  'vue-perfectionist/template-binding-object-newline': [
    'error',
    { minProperties: 1, multilineArray: true },
  ],
}
```

- `attributes`（`string[]`）默认检查所有带静态参数的 `v-bind`。指定列表后仅匹配源码中的属性名，区分大小写。空数组关闭检查。
- `minProperties`（正整数，默认 `1`）指定触发检查的最少属性数。每个展开属性计为一项。
- `multilineArray`（`boolean`，默认 `true`）设为 `false` 后，仅检查数组中的对象，保留数组布局。

以下配置仅检查 `class` 和 `style` 中至少含两个属性的对象。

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

## 检查范围 {#scope}

检查 `v-bind:name` 和 `:name`，沿数组元素（包括展开元素）、条件表达式的两个结果分支和逻辑表达式的两侧查找对象。跳过空对象、无参数的 `v-bind`、动态参数、条件判断、函数参数、函数体和对象属性值。

## 自动修复与格式化 {#automatic-fixes-and-formatting}

相邻成员已分行时，允许逗号位于行首或行尾。修复保留原有换行符风格，新增成员行相对起始行缩进两个空格。缩进和尾随逗号可交给格式化工具处理。属性值未加引号，或需要换行的位置包含注释等非空白内容时，仅报告对应对象或数组。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/template-binding-object-newline.ts)
- [测试源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/template-binding-object-newline.test.ts)
