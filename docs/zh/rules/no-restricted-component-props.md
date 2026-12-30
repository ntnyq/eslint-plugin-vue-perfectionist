---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/no-restricted-component-props
description: 禁止向指定的 Vue 组件传入特定 prop。
---

# vue-perfectionist/no-restricted-component-props

> 禁止向指定的 Vue 组件传入特定 prop。

<!-- summary:start -->

::: info 规则速览

| 项目     | 说明                            |
| -------- | ------------------------------- |
| 适用范围 | 模板                            |
| 默认行为 | 配置组件 targets 后才执行检查。 |
| 必需选项 | `targets`                       |
| 自动修复 | —                               |
| 类型信息 | 不需要 TypeScript 类型服务。    |

:::

<!-- summary:end -->

## 用法 {#usage}

配置 Vue 解析器和需要禁用的 prop。对于 TypeScript 单文件组件，请将 `languageOptions.parserOptions.parser` 设为 `@typescript-eslint/parser`。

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
      'vue-perfectionist/no-restricted-component-props': [
        'error',
        {
          targets: [{ components: ['ElForm'], props: ['status-icon'] }],
          unknownBindings: 'ignore',
        },
      ],
    },
  },
])
```

## :book: 规则详情 {#rule-details}

上述配置禁止向 `ElForm` 传入 `status-icon`。只要能确定键存在，即使值为 `false` 或无法确定，规则也会报告。若只需限制特定值，可使用 [component-prop-values](./component-prop-values.md)。

::: correct

```vue
<template>
  <ElForm v-bind="{ label: true }" />
  <ElForm v-bind="attrs" />
  <Other status-icon />
</template>
```

:::

::: incorrect

```vue
<template>
  <ElForm status-icon />
  <el-form :status-icon="false" />
  <ElForm :statusIcon="enabled" />
  <ElForm v-bind="{ statusIcon: true }" />
  <ElForm v-bind="{ 'status-icon': true }" />
  <ElForm v-bind="{ statusIcon, ...attrs }" />
</template>
```

:::

## :wrench: 选项 {#options}

```json
{
  "targets": [],
  "unknownBindings": "ignore"
}
```

### `targets`

类型为 `{ components: string[], props: string[], message?: string }[]`，默认空数组，表示不检查任何组件。每项的组件列表和 prop 列表均须非空，列表内的名称须唯一。可选的 `message` 追加在诊断末尾。多个配置匹配时，每个元素上同一归一化 prop 只报告一次，名称拼写和提示取自首个匹配项。

```json
{
  "targets": [
    {
      "components": ["ElForm"],
      "props": ["status-icon"],
      "message": "禁止启用表单校验状态图标。"
    }
  ]
}
```

### `unknownBindings`

默认值 `"ignore"` 跳过 `v-bind="attrs"`、`:[key]="value"` 等无法确定键名的绑定。设为 `"report"` 时，每个可能传入的禁用 prop 都会触发 `unverifiableRestrictedProp`。后续展开未知对象可能覆盖已有的值，已知键仍然存在。

## 适用范围 {#scope}

规则检查 Vue 单文件组件的模板。组件名 `ElForm` 与 `el-form` 等价，prop 名 `statusIcon` 与 `status-icon` 等价。规则跳过原生元素、`v-pre` 子树和名称无法确定的动态组件，支持 `<div is="vue:ElForm">`、`<component is="ElForm">` 等静态选择器。

规则与 [require-component-props](./require-component-props.md#scope) 共用绑定分析逻辑和保留名称限制，识别静态属性、具名绑定、对象字面量、键名已知的嵌套展开以及 `v-model` 传入的 prop。使用 `.prop` 或 `.attr` 修饰符时，规则将该 prop 视为存在性未知。

`restrictedProp` 指向首次确认的键。删除绑定可能改变运行时行为，因此规则只报告问题，不提供自动修复或修复建议。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/no-restricted-component-props.ts)
- [测试源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/no-restricted-component-props.test.ts)
