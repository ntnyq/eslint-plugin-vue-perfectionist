---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/consistent-composable-bindings
description: 约束组合式函数返回值的接收方式和变量命名。
---

# vue-perfectionist/consistent-composable-bindings

> 约束组合式函数返回值的接收方式和变量命名。

<!-- summary:start -->

::: info 规则速览

| 项目     | 说明                                      |
| -------- | ----------------------------------------- |
| 适用范围 | Vue 脚本及独立 JS/TS 文件                 |
| 默认行为 | 默认 targets 为空，配置目标后才执行检查。 |
| 必需选项 | `targets`                                 |
| 自动修复 | —                                         |
| 类型信息 | 不需要 TypeScript 类型服务。              |

:::

<!-- summary:end -->

## 用法

请另行配置 TypeScript 和 Vue 文件的解析器。以下示例配置两个目标。

```js
import vuePerfectionist from 'eslint-plugin-vue-perfectionist'

export default [
  {
    files: ['**/*.{js,ts,vue}'],
    plugins: { 'vue-perfectionist': vuePerfectionist },
    rules: {
      'vue-perfectionist/consistent-composable-bindings': [
        'error',
        {
          targets: [
            {
              functionPattern: '^use[A-Z].*Store$',
              mode: 'direct',
              name: 'derived',
            },
            {
              names: ['useRequest'],
              mode: 'destructure',
              destructure: {
                allowedKeys: ['data', 'loading', 'error', 'total'],
                allowRest: false,
                rename: 'never',
                properties: {
                  data: {
                    rename: 'always',
                    pattern: '^[a-z][a-zA-Z0-9]*Data$',
                  },
                  loading: { rename: 'always', pattern: '^is[A-Z]' },
                  error: { rename: 'allow' },
                },
              },
            },
          ],
        },
      ],
    },
  },
]
```

## :book: 规则详情

按上述配置，Store 必须由单个变量接收。即使导入时使用别名，规则仍按原始导出名推导变量名。

::: correct composable-bindings

```ts
import { useUserStore as create } from './store'

const userStore = create()
```

:::

::: incorrect composable-bindings

```ts
import { useUserStore } from './store'

const store = useUserStore()
const { user } = useUserStore()
```

:::

对 `useRequest()` 使用对象解构。取出 `data` 和 `loading` 时必须按指定模式重命名。`error` 可以重命名，`total` 必须保留原名。

::: correct composable-bindings

```ts
import { useRequest } from './api'

const {
  data: userData,
  loading: isUserLoading,
  error: cause,
  total = 0,
} = useRequest()
```

:::

::: incorrect composable-bindings

```ts
import { useRequest } from './api'

const { data, loading: busy, total: count, messages, ...rest } = useRequest()
```

:::

## :wrench: 选项

默认配置为 `{ targets: [] }`，配置目标后才执行检查。多个目标匹配时，最后一项完整覆盖前面的配置。

- `names` 为精确匹配函数名的非空数组，与正则表达式 `functionPattern` 互斥。两者均省略时使用 `^use[A-Z]`。
- `source` 精确匹配导入模块路径。省略时也匹配本地函数。
- `autoImport` 覆盖共享设置 `settings['vue-perfectionist'].autoImport`，默认关闭。未绑定的调用没有模块来源，规则只按名称选择目标，再使用该目标的开关。
- `mode` 可取 `direct`（单个标识符）、`destructure`（对象解构）或 `either`（默认值，跳过数组解构）。
- 省略 `name` 时不限制直接接收的变量名。`'derived'` 移除开头的 `use` 并转为小驼峰命名，例如 `useURLSearchParams` → `urlSearchParams`。也可以用 `{ pattern: '^isDark$' }` 指定名称。

规则按 ECMAScript 模块的标识符规则校验推导结果。例如，`useSwitch()` 会推导出保留字 `switch`。此时跳过变量名检查，仍按 `mode` 检查接收方式。

### `destructure`

- `allowedKeys` 列出允许解构的属性，省略时全部允许，空数组禁止所有静态属性。列出的属性均可省略。`allowRest` 单独控制 `...rest`，默认为 `true`。
- `rename` 默认为 `'allow'`，允许重命名。`'always'` 要求变量名与属性名不同，`'never'` 要求保留原名。若属性名无法用作模块中的变量名（如 `default` 或 `foo-bar`），则允许使用别名，仍检查 `allowedKeys` 和属性级 `pattern`。
- `properties` 默认为 `{}`。以原始属性名为键，可以覆盖 `rename`，也可以指定正则表达式 `pattern`，仅检查重命名后的标识符。属性级配置不改变 `allowedKeys` 的限制。

## 适用范围

检查 Vue 脚本和独立 JavaScript、TypeScript 文件中的变量声明，支持 `await` 和 TypeScript 类型包装。具名导入使用原始导出名，默认导入使用本地名称，命名空间导入支持点号访问。
仅有类型声明或类型导入的名称会被跳过。内层类型别名和接口不遮蔽外层运行时绑定。
跳过可选调用、链式访问、赋值表达式和参数中的调用。只检查第一层静态属性，支持默认值。嵌套解构仅检查外层属性是否允许。无需类型服务。

规则仅报告问题。重命名可能影响模板引用和对象简写，改变解构方式可能影响响应性。

## :mag: 实现

- [规则源码](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/consistent-composable-bindings.ts)
- [测试](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/consistent-composable-bindings.test.ts)
