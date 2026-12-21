---
pageClass: rule-details
sidebarDepth: 0
title: vue-perfectionist/prefer-function-result-pattern
description: Enforce naming patterns for function result bindings.
---

# vue-perfectionist/prefer-function-result-pattern

> Enforce naming patterns for function result bindings.

<!-- summary:start -->

::: info At a glance

| Concern          | Behavior                                                                    |
| ---------------- | --------------------------------------------------------------------------- |
| Scope            | Vue scripts and standalone JS/TS files                                      |
| Defaults         | Boolean Vue refs/computed use is/has/should/can prefixes; VueUse is opt-in. |
| Required options | None; enabling the rule uses its defaults.                                  |
| Automatic fixes  | —                                                                           |
| Type information | No TypeScript type services required.                                       |

:::

<!-- summary:end -->

## Usage

Add the rule to your flat config. Configure the usual parsers for TypeScript
and Vue SFCs separately; JavaScript uses ESLint's default parser.

```js
import { defineConfig } from 'eslint/config'
import vuePerfectionist from 'eslint-plugin-vue-perfectionist'

export default defineConfig([
  {
    files: ['**/*.{vue,js,jsx,ts,tsx}'],
    plugins: { 'vue-perfectionist': vuePerfectionist },
    rules: {
      'vue-perfectionist/prefer-function-result-pattern': 'error',
    },
  },
])
```

## :book: Rule Details

Each target identifies functions by import source and original export names,
selects a result binding, and checks its name against a regular expression.
Methods in the same target share its options. Split them into separate targets
when they need different patterns or result positions.

By default, boolean state names must match `^(is|has|should|can)[A-Z]`.
`isOpen` and `hasPermission` pass; `is`, `island`, `is_open`, and `IsOpen` do not.
The default pattern does not constrain the rest of the identifier.

| Source | Exports             | Checked binding                                                                       |
| ------ | ------------------- | ------------------------------------------------------------------------------------- |
| `vue`  | `ref`, `shallowRef` | Direct variable, for a boolean literal or explicit boolean type argument.             |
| `vue`  | `computed`          | Direct variable, for an explicit boolean type argument or a supported boolean getter. |

::: correct

```ts
import { ref, shallowRef } from 'vue'

const isLoading = ref(false)
const hasPermission = shallowRef<boolean>()
const count = ref(0)
```

:::

::: incorrect

```ts
import { ref, shallowRef } from 'vue'

const loading = ref(false)
const permission = shallowRef<boolean>()
```

:::

Named import aliases and namespace imports are supported, including TypeScript
wrappers around namespace receivers such as `(Vue as typeof Vue).ref(false)`.
These declarations are reported without automatic renaming:

::: incorrect

```ts
import { ref as makeRef } from 'vue'
import * as Vue from 'vue'

const ready = makeRef(false)
const open = Vue.shallowRef(false)
```

:::

## :wrench: Options

Omitting `targets` uses this Vue target. Enabling `vueuse` also adds the
`useToggle` target described below:

```json
{
  "targets": [
    {
      "source": "vue",
      "names": ["ref", "shallowRef", "computed"],
      "pattern": "^(is|has|should|can)[A-Z]",
      "booleanOnly": true
    }
  ]
}
```

### VueUse

- Option: `vueuse`
- Type: `boolean`
- Default: `settings['vue-perfectionist'].vueuse`, otherwise `false`

The rule-level `vueuse` option overrides the shared setting:
`options.vueuse ?? settings['vue-perfectionist'].vueuse ?? false`.
It controls only the built-in `useToggle` target. Vue's built-in targets and
explicit `targets` are independent of this switch.

```json
{
  "settings": {
    "vue-perfectionist": {
      "vueuse": true,
      "autoImport": true
    }
  },
  "rules": {
    "vue-perfectionist/prefer-function-result-pattern": "error"
  }
}
```

This enables the following built-in target from `@vueuse/core`:

```json
{
  "source": "@vueuse/core",
  "names": ["useToggle"],
  "pattern": "^(is|has|should|can)[A-Z]",
  "returnIndex": 0,
  "booleanOnly": true
}
```

The prefix check applies to the first array binding when the call has no
arguments or one boolean literal. Explicit imports need only `vueuse: true`.
Unbound `useToggle` calls also require `autoImport: true`. Aliases, namespace
calls, TypeScript wrappers, and shadowing follow the same identity checks as
Vue APIs.

With the configuration above:

::: correct vueuse-function-results

```ts
import { useToggle } from '@vueuse/core'

const [isOpen, toggle] = useToggle(false)
const [hasPermission] = useToggle()
const flip = useToggle(isOpen)
```

:::

::: incorrect vueuse-function-results

```ts
import { useToggle as createToggle } from '@vueuse/core'
import * as VueUse from '@vueuse/core'

const [open] = createToggle()
const [ready] = VueUse.useToggle(false)
```

:::

Set the rule's `vueuse: false` to override a shared opt-in. With VueUse
integration disabled, this declaration is accepted:

::: correct

```ts
import { useToggle } from '@vueuse/core'

const [open] = useToggle()
```

:::

An explicit `targets` array replaces all built-ins, even with `vueuse: true`.
Conversely, a custom target for `useToggle` or any other VueUse API remains
active with `vueuse: false`, using its own pattern, return position, boolean
filter, and auto-import policy.

### `useToggleSetter`

This boolean option defaults to `false`. Enable it with the built-in VueUse
target to check the second array binding. Its name must match `set` followed
by the full first binding name with only its first character uppercased.
For example, `hasURL` requires `setHasURL`.

```js
const rules = {
  'vue-perfectionist/prefer-function-result-pattern': [
    'error',
    { vueuse: true, useToggleSetter: true },
  ],
}
```

::: correct vueuse-toggle-setter

```ts
import { useToggle } from '@vueuse/core'

const [isOpen, setIsOpen] = useToggle()
const [isExpanded, setIsExpanded] = useToggle(props.isInitiallyExpanded)
```

:::

::: incorrect vueuse-toggle-setter

```ts
import { useToggle } from '@vueuse/core'

const [isOpen, setOpen] = useToggle()
const [isExpanded, setExpanded] = useToggle(props.isInitiallyExpanded)
```

:::

The rule reports the setter and shows the expected name without renaming it.
The prefix check runs independently. For `[open, setOpen] = useToggle()`,
only `open` is reported.

Pairing accepts no arguments or one initial value, including a dynamic value
such as a prop. It skips calls with explicit type arguments, a second argument,
a spread, or a non-boolean literal. Both bindings must be identifiers, optionally
with defaults. Missing elements, rest elements, nested patterns and direct
assignments such as `const toggle = useToggle(isOpen)` are skipped.

The same import and `autoImport` settings apply to both checks. Providing
`targets` disables pairing even if a custom target includes `useToggle`.

### `targets`

- Type: `PreferFunctionResultPatternTarget[]`
- Default: the Vue target above, plus the built-in `useToggle` target when `vueuse` is enabled

An explicit array **replaces** all defaults. `targets: []` disables checks.
To keep default behavior while adding custom methods, include the default
targets in your array.

| Property      | Type       | Meaning                                                                                                                                                                             |
| ------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`      | `string`   | Required, nonempty, exact import module specifier.                                                                                                                                  |
| `names`       | `string[]` | Required, nonempty array of unique, nonempty original export names. Use `default` for default imports.                                                                              |
| `pattern`     | `string`   | Required JavaScript regular expression source, without delimiters or flags. No implicit anchors. An empty pattern accepts every name. Invalid expressions are configuration errors. |
| `returnIndex` | `number`   | Optional nonnegative integer selecting an array destructuring element. Omit to check a direct variable.                                                                             |
| `booleanOnly` | `boolean`  | Defaults to `false`. Enable syntactic boolean filtering described below.                                                                                                            |
| `autoImport`  | `boolean`  | Defaults to the shared `settings['vue-perfectionist'].autoImport` setting, which defaults to `false`.                                                                               |

Patterns are compiled as `new RegExp(pattern)`. Include `^` and `$` explicitly
when needed. For example, `Ready` also matches `wasReadyBefore`.

### Grouping methods and overriding targets

This configuration gives Vue methods a shared pattern and overrides only `ref`:

```json
{
  "targets": [
    {
      "source": "vue",
      "names": ["ref", "shallowRef"],
      "pattern": "^is[A-Z]"
    },
    {
      "source": "vue",
      "names": ["ref"],
      "pattern": "^has[A-Z]"
    }
  ]
}
```

With the configuration above:

::: correct overridden-targets

```ts
import { ref, shallowRef } from 'vue'

const hasAccess = ref(false)
const isOpen = shallowRef(false)
```

:::

::: incorrect overridden-targets

```ts
import { ref, shallowRef } from 'vue'

const isReady = ref(false)
const hasAccess = shallowRef(false)
```

:::

For the same method and binding position, the **last matching target wins**.
The entire target is replaced, including `booleanOnly` and `autoImport`;
fields are not merged. Selection happens before boolean filtering or the
auto-import opt-in. If the winning target skips a call, an earlier target is
not used as a fallback. Different `returnIndex` values remain independent.
A direct binding and array element zero are different positions.

### Custom functions and tuple results

Custom functions use the same target format. They need no boolean evidence
unless `booleanOnly: true` is configured, and remain active regardless of
`vueuse`:

```json
{
  "targets": [
    {
      "source": "@vueuse/core",
      "names": ["useDark", "useOnline"],
      "pattern": "^is[A-Z]"
    },
    {
      "source": "./state",
      "names": ["useFlag"],
      "pattern": "^(is|has|should|can)[A-Z]",
      "returnIndex": 1
    },
    {
      "source": "./default",
      "names": ["default"],
      "pattern": "^(is|has|should|can)[A-Z]"
    }
  ]
}
```

With the configuration above:

::: correct custom-functions

```ts
import { useDark, useOnline } from '@vueuse/core'
import makeFlag from './default'
import { useFlag } from './state'

const isDark = useDark()
const isOnline = useOnline()
const [toggle, hasAccess = false] = useFlag()
const isReady = makeFlag()
```

:::

::: incorrect custom-functions

```ts
import { useDark, useOnline } from '@vueuse/core'
import makeFlag from './default'
import { useFlag } from './state'

const dark = useDark()
const online = useOnline()
const [toggle, access = false] = useFlag()
const ready = makeFlag()
```

:::

Only the selected tuple position is checked. Holes, rest elements, object
patterns, and nested patterns are skipped. A default value such as
`[toggle, access = false]` still checks the identifier `access`.

### Boolean filtering

`booleanOnly: true` uses syntax, not TypeScript type services or general type
inference. For Vue `ref` / `shallowRef` and custom methods:

- An explicit first type argument takes precedence. It must be `boolean`,
  a boolean literal type, or a union containing only boolean types.
- Otherwise, the first argument must be `true` or `false`, including
  parenthesized or TypeScript-wrapped forms.
- Unknown initial values, comparisons, negation, aliases, and mixed types
  such as `boolean | string` are skipped. Later arguments and type arguments
  are not used as evidence.

For `useToggle` from `@vueuse/core`, boolean filtering instead requires no
arguments or one boolean literal argument, and no type arguments. Calls with
options, custom truthy/falsy values, or unknown initial values are skipped.
This filter applies to the state name. The optional `useToggleSetter` check
also accepts dynamic initial values.
Setting `booleanOnly: false` removes this filter, including for `useToggle`.
A custom export named `useToggle` from another source uses the generic filter.

#### Boolean computed values

Vue `computed` is included in the default targets. With `booleanOnly: true`,
its first type argument takes precedence and must be a boolean type as
described above. Otherwise, the rule checks an inline getter:

- An explicit getter return type must be `boolean`, a boolean literal type,
  or a union containing only boolean types. It takes precedence over the body.
- Without a return annotation, an expression body or a block containing only
  one `return` statement must return a syntactically boolean expression:
  `true` / `false`, negation (`!`), equality or relational comparisons,
  `in`, `instanceof`, or a conditional/logical expression whose two result
  operands are both recognized as boolean.
- Writable computed options support `get: () => ...` and `get() { ... }`.
  Objects with spreads, dynamic keys, or duplicate `get` properties are skipped.
- Async and generator getters are skipped unless an explicit boolean type
  argument is provided.

::: correct

```ts
import { computed } from 'vue'

const isReady = computed(() => count.value > 0)
const hasPermission = computed<boolean>(() => flag.value)
const canEdit = computed((): boolean => checkPermission())
const shouldRender = computed({
  get: () => !hidden.value,
  set(value) {
    hidden.value = !value
  },
})
```

:::

::: incorrect

```ts
import { computed } from 'vue'

const ready = computed(() => count.value > 0)
const permission = computed<boolean>(() => flag.value)
const editable = computed((): boolean => checkPermission())
const visible = computed({
  get: () => !hidden.value,
  set(value) {
    hidden.value = !value
  },
})
```

:::

Unannotated getters returning identifiers, member access such as `flag.value`,
or function calls are skipped, even when TypeScript could infer a boolean.
Blocks with multiple statements or control flow are also skipped without a
return annotation. Add `computed<boolean>(...)` or a `(): boolean` getter
annotation to make the intended type explicit. Mixed types such as
`boolean | undefined` are skipped. A custom export named `computed` from
another source keeps the generic filter rather than inspecting its getter.

### Auto-imports

For `unplugin-auto-import`, enable the shared setting:

```json
{
  "settings": {
    "vue-perfectionist": {
      "autoImport": true
    }
  },
  "rules": {
    "vue-perfectionist/prefer-function-result-pattern": "error"
  }
}
```

This enables unbound names from **all configured targets**, including custom
methods and names declared in ESLint's `languageOptions.globals`. Each target
can override the setting independently:

```json
{
  "targets": [
    {
      "source": "vue",
      "names": ["ref", "shallowRef"],
      "pattern": "^is[A-Z]",
      "autoImport": false
    },
    {
      "source": "@vueuse/core",
      "names": ["useDark", "useOnline"],
      "pattern": "^is[A-Z]",
      "autoImport": true
    }
  ]
}
```

The built-in `useToggle` target additionally requires `vueuse: true`.
Explicit targets for VueUse APIs do not require this switch.

`autoImport: false` affects unbound calls only; explicit imports still match.
Local declarations, parameters, imports from other sources, and type-only
imports are never treated as auto-imports. Custom auto-import aliases are not
inferred. The rule does not read Vite configuration, generated declarations,
or auto-import manifests.

An unbound name has no source information. The target declares its identity;
if multiple sources configure the same unbound name and result position,
the last target wins. Use explicit imports to disambiguate those sources.
ESLint globals alone do not opt into matching or configure `no-undef`; load
your generated globals separately when using that rule.

## Scope

Checks variable declarations in ordinary and setup Vue scripts, and standalone
JavaScript/TypeScript files, including nested functions and exported bindings.
The initializer must be a direct call, optionally wrapped in parentheses or
TypeScript syntax. Diagnostics point to the selected binding identifier.

Imports match the exact module specifier and original export name, supporting
named aliases, namespaces, and explicitly configured `default` exports.
The default targets do not include default exports.

Assignments after declaration, awaited or indirect results, indirect function
aliases, optional calls, computed member calls, `require()` imports, and
Vue template expressions are skipped.

## Automatic fixes and formatting

This rule reports without automatic fixes or suggestions. Choosing a meaningful
name requires context, and renaming a binding can affect script references,
template usage, and public exports.

## :mag: Implementation

- [Rule source](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/src/rules/prefer-function-result-pattern.ts)
- [Test source](https://github.com/ntnyq/eslint-plugin-vue-perfectionist/blob/main/tests/rules/prefer-function-result-pattern.test.ts)
