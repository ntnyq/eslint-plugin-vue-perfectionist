import { createRuleTester } from 'eslint-vitest-rule-tester'
import { expect, it } from 'vitest'
import { consistentComposableBindings } from '../../src/rules/consistent-composable-bindings.ts'
import { run } from '../helpers/rule-tester.ts'
import type {
  ComposableBindingTarget,
  ConsistentComposableBindingsMessageId,
  ConsistentComposableBindingsOptions,
} from '../../src/types/index.ts'

const name = 'consistent-composable-bindings'
const rule = consistentComposableBindings
const settings = { 'vue-perfectionist': { autoImport: true } }
const direct: ComposableBindingTarget = { mode: 'direct', name: 'derived' }
const store: ComposableBindingTarget = {
  ...direct,
  functionPattern: '^use[A-Z].*Store$',
}
const request: ComposableBindingTarget = {
  names: ['useRequest'],
  mode: 'destructure',
  destructure: {
    allowedKeys: ['data', 'loading', 'error', 'total'],
    allowRest: false,
    rename: 'never',
    properties: {
      data: { rename: 'always', pattern: '^[a-z][a-zA-Z0-9]*Data$' },
      loading: { rename: 'always', pattern: '^is[A-Z]' },
      error: { rename: 'allow' },
    },
  },
}
const options = { targets: [store, request] }
const imports = "import {useRequest} from './api'; "
const router = { ...direct, source: 'vue-router', names: ['useRouter'] }

await run<
  ConsistentComposableBindingsOptions,
  ConsistentComposableBindingsMessageId
>({
  name,
  rule,
  defaultFilenames: { js: 'test.ts' },
  onResult(testcase, result) {
    if (testcase.type === 'invalid') {
      expect(result.fixed).toBe(false)

      for (const message of result.messages) {
        expect(message.fix).toBeUndefined()
        expect(message.suggestions).toBeUndefined()
      }
    }
  },
  valid: [
    {
      description:
        'does not treat a type alias as a runtime function when auto-imports are off',
      code: 'type useRouter = () => void; const x = useRouter()',
      options: { targets: [direct] },
    },
    {
      description: 'ignores type-only setup bindings with auto-imports enabled',
      filename: 'Test.vue',
      code: '<script setup lang="ts">interface useRouter {} const x = useRouter()</script>',
      settings,
      options: { targets: [direct] },
    },
    {
      description: 'skips derived names that cannot be module bindings',
      filename: 'test.js',
      code: 'const toggle = useSwitch(); const value = useDefault(); const auth = use2FA(); const args = useArguments(); const task = useAwait()',
      settings,
      options: { targets: [{ ...direct, functionPattern: '^use' }] },
    },
    {
      description: 'allows necessary aliases even under a property-level ban',
      code: "const { 'foo-bar': fooBar, default: value, 0: first, ['a b']: space = 1 } = usePage()",
      settings,
      options: {
        targets: [
          {
            destructure: {
              rename: 'never',
              properties: { default: { rename: 'never', pattern: '^value$' } },
            },
          },
        ],
      },
    },
    ...['type useRouter = () => void', 'interface useRouter {}'].map(
      declaration => ({
        description: 'ignores a type-only local even with auto-imports enabled',
        code: `${declaration}; const x = useRouter()`,
        settings,
        options: { targets: [direct] },
      }),
    ),
    {
      code: "import {useUserStore} from './store'; const store = useUserStore()",
    },
    {
      code: 'const store = useUserStore()',
      settings,
      options: { targets: [] },
    },
    { code: 'const store = useUserStore()', options },
    {
      code: 'const store = useUserStore()',
      settings,
      options: { targets: [store, { ...store, autoImport: false }] },
    },
    {
      code: 'function useUserStore() {} const userStore = useUserStore()',
      options,
    },
    {
      code: 'const urlSearchParams = useURLSearchParams(); const i18n = useI18n(); const route = useRoute()',
      settings,
      options: { targets: [direct] },
    },
    {
      code: 'const {item} = useUserStore(); const x = useUserStore()',
      settings,
      options: { targets: [store, { names: ['useUserStore'] }] },
    },
    {
      code: "import { useRouter } from 'other'; const x = useRouter(); function f(useRouter) {const y = useRouter()}",
      settings,
      options: { targets: [router] },
    },
    {
      code: "import type {useUserStore} from './store'; const x = useUserStore()",
      options,
    },
    {
      code: "import { factory as useUserStore } from './store'; const x = useUserStore()",
      options,
    },
    {
      code: "import * as api from './store'; const x = api['useUserStore'](); const y = obj.useUserStore(); const z = useUserStore?.()",
      settings,
      options,
    },
    {
      code: 'useRequest(); const x = useRequest().data; const y = wrap(useRequest()); let z; z = useRequest()',
      settings,
      options,
    },
    {
      code: `${
        imports
      }const {data: userData, loading: isUserLoading, error: cause, total = 0} = useRequest()`,
      options,
    },
    {
      code: `${
        imports
      }const {data: {id}, [key]: dynamic, total: total} = useRequest()`,
      options,
    },
    {
      code: 'const [a] = useToggle(); const {data,...rest} = useRequest()',
      settings,
      options: {
        targets: [
          {
            mode: 'either',
            destructure: { properties: { data: { pattern: '^custom' } } },
          },
        ],
      },
    },
    {
      code: 'const isDark = useDark()',
      settings,
      options: { targets: [{ name: { pattern: '^isDark$' } }] },
    },
  ],
  invalid: [
    {
      description: 'still enforces direct mode for reserved names',
      code: 'const {state} = useSwitch()',
      settings,
      options: { targets: [direct] },
      errors: ['expectedDirect'],
      output: null,
    },
    {
      description: 'checks key access and alias patterns for necessary renames',
      code: "const {default: other, 'foo-bar': value} = usePage()",
      settings,
      options: {
        targets: [
          {
            destructure: {
              rename: 'never',
              allowedKeys: ['default'],
              properties: { default: { pattern: '^page$' } },
            },
          },
        ],
      },
      errors: ['expectedPattern', 'unexpectedKey'],
      output: null,
    },
    {
      description:
        'keeps valid Unicode and dollar-prefixed keys under a rename ban',
      code: 'const {标题: title, $state: state, undefined: missing} = usePage()',
      settings,
      options: { targets: [{ destructure: { rename: 'never' } }] },
      errors: ['unexpectedRename', 'unexpectedRename', 'unexpectedRename'],
      output: null,
    },
    {
      description: 'resolves the outer import through a local type declaration',
      code: "import { useRouter } from 'vue-router'; function f() { type useRouter = string; const x = useRouter() }",
      options: { targets: [router] },
      errors: ['expectedName'],
      output: null,
    },
    {
      description: 'keeps a runtime declaration merged with an interface',
      code: 'interface useRouter {} function useRouter() {} const x = useRouter()',
      options: { targets: [direct] },
      errors: ['expectedName'],
      output: null,
    },
    {
      filename: 'test.js',
      code: "import {useUserStore as create} from './store'; const store = create()",
      options,
      errors: [
        {
          messageId: 'expectedName',
          data: { name: 'useUserStore', expected: 'userStore' },
          line: 1,
          column: 55,
        },
      ],
      output: null,
    },
    {
      code: "import * as api from 'vue-router'; const x = (await (api.useRouter() as any))!",
      options: { targets: [router] },
      errors: ['expectedName'],
      output: null,
    },
    {
      code: "import useUserStore from './store'; const {user} = useUserStore()",
      options,
      errors: ['expectedDirect'],
      output: null,
    },
    {
      filename: 'Test.vue',
      languageOptions: { parserOptions: { parser: null } },
      code: '<script setup>const [store] = useUserStore()</script>',
      settings,
      options,
      errors: ['expectedDirect'],
      output: null,
    },
    {
      filename: 'Test.vue',
      code: '<script lang="ts">function useRequest() {} const a = useRequest()</script><script setup lang="ts">const [b] = useRequest() satisfies any</script>',
      options,
      errors: ['expectedDestructure', 'expectedDestructure'],
      output: null,
    },
    {
      code: 'const dark = useDark()',
      options: {
        targets: [
          {
            names: ['useDark'],
            autoImport: true,
            name: { pattern: '^isDark$' },
          },
        ],
      },
      errors: [
        {
          messageId: 'expectedPattern',
          data: { binding: 'dark', pattern: '^isDark$' },
        },
      ],
      output: null,
    },
    {
      code: 'const x = useRouter()',
      settings,
      options: { targets: [router] },
      errors: ['expectedName'],
      output: null,
    },
    {
      code: `${
        imports
      }const {data = [], loading: loading, total: count, messages, ...rest} = useRequest()`,
      options,
      errors: [
        'expectedRename',
        'expectedRename',
        'unexpectedRename',
        'unexpectedKey',
        'unexpectedRest',
      ],
      output: null,
    },
    {
      code: `${
        imports
      }const {['data']: result = [], loading: userLoading} = useRequest()`,
      options,
      errors: ['expectedPattern', 'expectedPattern'],
      output: null,
    },
    {
      code: 'const {data: result, nested: {id}, ...rest} = useRequest()',
      settings,
      options: {
        targets: [{ destructure: { allowedKeys: [], rename: 'never' } }],
      },
      errors: ['unexpectedKey', 'unexpectedRename', 'unexpectedKey'],
      output: null,
    },
    {
      code: 'const {t: translate} = useI18n()',
      settings,
      options: { targets: [{ destructure: { rename: 'never' } }] },
      errors: ['unexpectedRename'],
      output: null,
    },
  ],
})

const tester = createRuleTester<unknown>({ name, rule })

it.each([
  { unknown: true },
  { targets: null },
  ...[
    { names: ['usePage'], functionPattern: 'Page' },
    { names: [] },
    { names: ['a', 'a'] },
    { functionPattern: '[' },
    { name: 'fixed' },
    { name: {} },
    { name: { pattern: '(' } },
    { mode: 'array' },
    { autoImport: 1 },
    { source: false },
    { extra: true },
    { destructure: { rename: 'sometimes' } },
    { destructure: { allowRest: null } },
    { destructure: { allowedKeys: ['x', 'x'] } },
    { destructure: { extra: true } },
    { destructure: { properties: { x: { unknown: true } } } },
    { destructure: { properties: { x: { pattern: '[' } } } },
  ].map(target => ({
    targets: [target],
  })),
])('rejects %j', async invalid => {
  await expect(
    tester.valid({ code: 'const x = usePage()', options: invalid }),
  ).rejects.toThrow()
})
