---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/no-duplicate-v-if-keys
description: 禁止在同一条件链的 v-if、v-else-if 和 v-else 分支中重复使用 key。
---

# vue-perfectionist/no-duplicate-v-if-keys

> 禁止在同一条件链的 v-if、v-else-if 和 v-else 分支中重复使用 key。

<!-- summary:start -->

::: info 规则速览

| 项目     | 说明                                   |
| -------- | -------------------------------------- |
| 适用范围 | 模板                                   |
| 默认行为 | 在每条条件链内比较静态值和动态表达式。 |
| 必需选项 | 无；启用后即使用默认选项。             |
| 自动修复 | —                                      |
| 类型信息 | 不需要 TypeScript 类型服务。           |

:::

<!-- summary:end -->

## 用法 {#usage}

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

## :book: 规则详情 {#rule-details}

各分支可以省略 `key`。多个分支显式指定 `key` 时，键值应互不相同。例如，两个视图使用同一条记录的 ID 时，可以为每个视图添加不同的前缀。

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

静态键按值和类型比较。`key="1"` 是字符串，`:key="1"` 是数字，两者可以同时使用。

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

比较静态值时，规则会忽略 TypeScript 类型断言和 `satisfies`，并按数值比较带正负号的数字字面量。下例中的两个键都等于 `-1`。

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

属性名区分大小写。Vue 将 `Key` 和 `:Key` 作为普通属性处理。`:key.prop`、`.key` 和 `:key.attr` 分别指定 DOM 属性或 HTML 特性，规则会跳过这些绑定，继续查找同一标签上的 `key`。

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

## :wrench: 选项 {#options}

本规则没有选项。

## 适用范围 {#scope}

规则检查同级元素、组件和 `<template>` 条件分支上显式声明的 `key`、`:key` 和 `v-bind:key`。嵌套条件链独立检查。规则跳过对象绑定和动态参数名。

Vue 在分支间忽略注释和五种 HTML 空白字符（空格、水平制表符、换行符、换页符和回车符）。规则按字符引用解码后的值判断分支是否相邻。例如，`&#32;` 会保留条件链，不换行空格（`&nbsp;`）和全角空格（`U+3000`）会中断条件链。新的 `v-if`、普通元素、插值或其他文本也会结束上一条条件链。

动态表达式按词法单元序列比较，忽略空白、注释和外层括号。`(item . id)` 与 `item.id` 视为相同表达式。`item?.id` 和 `item['id']` 分别处理。规则不推断表达式的运行时值。

规则在每个重复属性处报告首次使用该键的行号。修改键值可能影响组件状态和过渡动画，因此规则不提供自动修复或编辑器修复建议。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/no-duplicate-v-if-keys.ts)
- [测试源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/no-duplicate-v-if-keys.test.ts)
