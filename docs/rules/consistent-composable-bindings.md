---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/consistent-composable-bindings
description: Enforce binding forms and names for composable results.
---

# vue-perfectionist/consistent-composable-bindings

> Enforce binding forms and names for composable results.

<!-- summary:start -->

::: info At a glance

| Concern          | Behavior                                |
| ---------------- | --------------------------------------- |
| Scope            | Vue scripts and standalone JS/TS files  |
| Defaults         | No checks until targets are configured. |
| Required options | `targets`                               |
| Automatic fixes  | —                                       |
| Type information | No TypeScript type services required.   |

:::

<!-- summary:end -->

## Usage

Configure parsers for TypeScript and Vue files separately. This example defines two targets.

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

## :book: Rule Details

With these targets, bind each Store directly. The original export determines the variable name, even when imported under an alias.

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

Destructure `useRequest()`. Rename `data` and `loading` when present. You may rename `error`, but keep `total` unchanged.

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

## :wrench: Options

The default is `{ targets: [] }`. No calls are checked until you add targets.
The last matching target replaces the entire earlier target.

- Use either `names` (a nonempty array of exact names) or `functionPattern` (a regular expression). Omitting both selects `^use[A-Z]`.
- `source` restricts resolved calls to an exact module specifier. Without it, local functions also match.
- `autoImport` overrides `settings['vue-perfectionist'].autoImport` (default `false`). For unbound calls, select by name alone and apply the winning target's flag. No module source is available.
- `mode` accepts `direct` (one identifier), `destructure` (object pattern), or `either` (default, skips arrays).
- Omit `name` for unrestricted direct bindings. Use `'derived'` to strip the leading `use` and convert to camelCase, as in `useURLSearchParams` → `urlSearchParams`. Use `{ pattern: '^isDark$' }` to require a specific name.

Derived names must be valid ECMAScript module bindings. For example, `useSwitch()` produces the reserved word `switch`. The rule skips that name check and still enforces `mode`.

### `destructure`

- `allowedKeys` lists permitted keys. Omit it to allow all or use `[]` to allow none. Keys are optional. `allowRest` independently controls `...rest` and defaults to `true`.
- `rename` defaults to `'allow'`. Use `'always'` to require a different local name or `'never'` to keep the original key. Keys such as `default` and `foo-bar` require aliases in modules. These aliases are allowed even under `'never'`, and `allowedKeys` and property-level `pattern` still apply.
- `properties` defaults to `{}`. Each original key can override `rename` and set a regular expression in `pattern` for renamed identifiers only. These overrides do not grant access to excluded keys.

## Scope

Checks variable declarations in Vue scripts and standalone JavaScript and TypeScript, including `await` and TypeScript wrappers. Named imports use the exported name, default imports use the local name, and namespace calls support dot notation.
Names with only type declarations or type-only imports are skipped. Inner type aliases and interfaces do not hide outer runtime bindings.
Skips optional calls, chained access, assignments, and calls inside arguments. Checks only first-level static keys, including defaults. Nested patterns count for key selection only. No type services are needed.

The rule only reports. Renaming can affect template references and shorthand properties. Changing destructuring can affect reactivity.

## :mag: Implementation

- [Rule source](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/consistent-composable-bindings.ts)
- [Tests](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/consistent-composable-bindings.test.ts)
