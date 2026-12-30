---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/no-restricted-components
description: 禁止在 Vue 模板中使用指定的组件。
---

# vue-perfectionist/no-restricted-components

> 禁止在 Vue 模板中使用指定的组件。

<!-- summary:start -->

::: info 规则速览

| 项目     | 说明                               |
| -------- | ---------------------------------- |
| 适用范围 | 模板                               |
| 默认行为 | 配置 components 列表后才执行检查。 |
| 必需选项 | `components`                       |
| 自动修复 | —                                  |
| 类型信息 | 不需要 TypeScript 类型服务。       |

:::

<!-- summary:end -->

## 使用方式

在 `components` 中列出禁用的组件，通过 `message` 推荐替代组件。以下扁平配置适用于 JavaScript 和 TypeScript 单文件组件。

```js
import tsParser from '@typescript-eslint/parser'
import { defineConfig } from 'eslint/config'
import vuePerfectionist from 'eslint-plugin-vue-perfectionist'
import vueParser from 'vue-eslint-parser'

export default defineConfig([
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tsParser },
    },
    plugins: { 'vue-perfectionist': vuePerfectionist },
    rules: {
      'vue-perfectionist/no-restricted-components': [
        'error',
        {
          components: [
            'LegacyInput',
            { name: 'ElButton', message: 'Use <AppButton> instead.' },
          ],
        },
      ],
    },
  },
])
```

## :book: 规则详情

使用上述配置时，规则在每个匹配的开始标签名称上报告一次。`ElButton` 和 `el-button` 都会触发提示 `Component <ElButton> is not allowed. Use <AppButton> instead.`

::: incorrect

```vue
<template>
  <LegacyInput />
  <el-button disabled>Save</el-button>
  <component is="ElButton" />
</template>
```

:::

::: correct

```vue
<template>
  <AppInput />
  <AppButton>Save</AppButton>
  <ElButtonGroup />
</template>
```

:::

## :wrench: 选项

```json
{
  "vue-perfectionist/no-restricted-components": ["error", { "components": [] }]
}
```

### `components`

- 类型： `(string | RestrictedComponent)[]`
- 默认值： `[]`

```ts
interface RestrictedComponent {
  name: string
  message?: string
}
```

未配置列表或列表为空时，规则不执行检查。每项可以是组件名，也可以是包含 `name` 和可选提示 `message` 的对象。名称不能为空或包含空白字符。规则将名称转换为 kebab-case 后完整匹配，不解析通配符或正则表达式。

同一组件配置多次时，诊断中的组件名和提示取自最后一项。最后一项为字符串、未提供 `message` 或提示为空字符串时，只显示默认诊断。

## 适用范围

- 在 `<button>` 等标签上，静态属性 `is="vue:AppButton"` 指定组件 `AppButton`。在 `<component>` 和 `<Component>` 上，Vue 使用完整字符串，保留 `vue:` 前缀。
- 组件选择器要求小写的 `is` 或静态参数 `:is`。`.camel`、`.prop` 等修饰符不影响组件识别。大写属性 `IS` 和计算参数 `:['is']` 按普通 prop 处理。
- 检查 Vue 模板中的组件标签，以及 `<component is="ElButton" />` 和 `<Component :is="'el-button'" />` 等静态字符串。跳过 `:is="active"` 等运行时表达式。
- 按模板中的名称匹配，不追踪导入来源和别名。跳过原生标签、插槽出口、`v-pre` 子树、JSX 和渲染函数。禁用原生 HTML 元素请使用 [no-restricted-html-elements](./no-restricted-html-elements)。
- 替换组件可能改变属性、事件和插槽的行为。规则仅提供诊断文本，不提供自动修复或编辑器快速修复建议。

## :mag: 实现

- [规则源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/no-restricted-components.ts)
- [测试源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/no-restricted-components.test.ts)
