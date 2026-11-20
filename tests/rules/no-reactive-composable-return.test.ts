import { createRuleTester } from 'eslint-vitest-rule-tester'
import { expect, it } from 'vitest'
import { noReactiveComposableReturn } from '../../src/rules/no-reactive-composable-return.ts'
import { $, run } from '../helpers/rule-tester.ts'
import type {
  NoReactiveComposableReturnMessageId,
  NoReactiveComposableReturnOptions,
} from '../../src/types/index.ts'

const vueImport =
  "import { computed, reactive, readonly, ref, shallowReactive, toRefs } from 'vue'\n"
const autoImport = { 'vue-perfectionist': { autoImport: true } }
const messageId: NoReactiveComposableReturnMessageId =
  'unexpectedReactiveReturn'

await run<
  NoReactiveComposableReturnOptions,
  NoReactiveComposableReturnMessageId
>({
  name: 'no-reactive-composable-return',
  rule: noReactiveComposableReturn,
  defaultFilenames: { js: 'test.ts' },
  onResult(testcase, result) {
    if (testcase.type === 'invalid') {
      expect(result.fixed).toBe(false)
      expect(result.output).toBe(testcase.code)

      for (const message of result.messages) {
        expect(message.fix).toBeUndefined()
        expect(message.suggestions).toBeUndefined()
      }
    }
  },
  valid: [
    ...[
      'function usePage() { const count = ref(0); return { count } }',
      'const usePage = () => ref(0)',
      'const usePage = () => computed(() => 1)',
      'const usePage = () => readonly({})',
      'const usePage = () => ({ state: reactive({}) })',
      'const usePage = () => toRefs(reactive({ count: 0 }))',
      'const usePage = () => condition ? reactive({}) : {}',
      'const usePage = () => Promise.resolve(reactive({}))',
      'const usePage = () => reactive?.({})',
      'const usePage = () => reactive({}).count',
      'function usePage(state) { return state }',
      'function usePage() { return }',
      'const state = reactive({}); const usePage = () => state',
      'function outer() { const state = reactive({}); const usePage = () => state }',
      'function usePage() { const state = reactive({}); const alias = state; return alias }',
      'function usePage() { const { state } = reactive({ state: 0 }); return state }',
      'function usePage() { const state = reactive({}); { const state = {}; return state } }',
      'function usePage() { let state = reactive({}); state = {}; return state }',
      'function usePage() { let state = reactive({}); ({ state } = other); return state }',
      'function usePage() { let state = reactive({}); reset(() => { state = {} }); return state }',
      'function usePage() { if (ready) { var state = reactive({}) } return state }',
      'function usePage() { if (ready) var state = reactive({}); return state }',
      'function usePage() { if (ready) return state; var state = reactive({}); return {} }',
      'function usePage() { var state = reactive({}); var state = {}; return state }',
      'function usePage(reactive) { return reactive({}) }',
      'function ordinary() { return reactive({}) }',
      'const usepage = () => reactive({})',
      'const ordinary = function usePage() { return reactive({}) }',
      'const usePage = wrap(() => reactive({}))',
      'function* usePage() { return reactive({}) }',
      'export default () => reactive({})',
      'export default function () { return reactive({}) }',
      'const page = { usePage() { return reactive({}) } }',
      'class Page { usePage() { return reactive({}) } }',
      'function usePage() { return items.map(() => { return reactive({}) }) }',
      'function usePage() { function inner() { return reactive({}) } }',
    ].map(code => ({
      code: vueImport + code,
    })),
    { code: 'function usePage() { return reactive({}) }' },
    {
      code: 'function usePage() { return reactive({}) }',
      languageOptions: { globals: { reactive: 'readonly' } },
    },
    {
      code: 'const reactive = createState; const usePage = () => reactive({})',
      settings: autoImport,
    },
    {
      code: "import { type reactive } from 'vue'; const usePage = () => reactive({})",
      settings: autoImport,
    },
    {
      code: "import type { shallowReactive } from 'vue'; const usePage = () => shallowReactive({})",
      settings: autoImport,
    },
    {
      code: "import { reactive } from 'state-kit'; const usePage = () => reactive({})",
      settings: autoImport,
    },
    {
      code: "import reactive from 'vue'; const usePage = () => reactive({})",
    },
    {
      code: "import * as Vue from 'vue'; const usePage = () => Vue['reactive']({})",
    },
    {
      code: "import * as Vue from 'vue'; const usePage = () => Vue?.reactive({})",
    },
    {
      code: "import * as Vue from 'vue'; const usePage = Vue => Vue.reactive({})",
    },
    {
      code: `${vueImport}const useLegacy = () => reactive({})`,
      options: { ignoreNames: ['useLegacy'] },
    },
    {
      code: `${vueImport}const usePage = () => reactive({})`,
      options: { functionPattern: '^create[A-Z]' },
    },
    {
      filename: 'test.vue',
      settings: autoImport,
      code: '<template>{{ items.map(function useRow() { return reactive({}) }) }}</template>',
    },
    {
      description: 'setup bindings shadow Vue imports inside setup',
      filename: 'test.vue',
      code: $`
        <script>
        import { reactive } from 'vue'
        </script>
        <script setup>
        const reactive = createState
        const usePage = () => reactive({})
        </script>
      `,
    },
  ],
  invalid: [
    {
      description: 'reports the returned call in standalone JavaScript',
      filename: 'test.js',
      code: $`
        import { reactive } from 'vue'
        export function useCounter() {
          return reactive({ count: 0 })
        }
      `,
      errors: [
        {
          messageId,
          data: { api: 'reactive', name: 'useCounter' },
          line: 3,
          column: 10,
          endLine: 3,
          endColumn: 32,
        },
      ],
      output: null,
    },
    {
      description: 'reports the identifier with the unaliased API name',
      filename: 'test.vue',
      code: $`
        <script setup lang="ts">
        import { shallowReactive as createState } from 'vue'
        function usePage() {
          const state = (createState({ count: 0 }) satisfies { count: number })!
          state.count++
          return state as { count: number }
        }
        </script>
      `,
      errors: [
        {
          messageId,
          data: { api: 'shallowReactive', name: 'usePage' },
          line: 6,
          column: 10,
          endLine: 6,
          endColumn: 15,
        },
      ],
      output: null,
    },
    ...[
      'const usePage = (() => (reactive({}) as object)!) satisfies () => object',
      'const usePage = function internal() { return reactive({}) }',
      'export default async function usePage() { return reactive({}) }',
      'function outer() { function usePage() { return reactive({}) } }',
      'function usePage() { if (ready) { let state = reactive({}); return state } }',
      'function usePage() { var state = reactive({}); if (ready) return state }',
      'function usePage() { const state = reactive({}); (() => { let state = {}; state = other })(); return state }',
    ].map(code => ({
      code: vueImport + code,
      errors: [{ messageId, data: { api: 'reactive', name: 'usePage' } }],
      output: null,
    })),
    {
      description: 'reports each direct return in the composable',
      code: $`
        import * as Vue from 'vue'
        function usePage(ready: boolean) {
          if (ready) return Vue.reactive({})
          const state = Vue.shallowReactive({})
          return state
        }
      `,
      errors: [
        { messageId, data: { api: 'reactive', name: 'usePage' } },
        { messageId, data: { api: 'shallowReactive', name: 'usePage' } },
      ],
      output: null,
    },
    {
      description: 'supports a custom pattern with an exact exclusion',
      code:
        vueImport +
        $`
          const createLegacy = () => reactive({})
          const createPage = () => reactive({})
          const usePage = () => reactive({})
        `,
      options: {
        functionPattern: '^create[A-Z]',
        ignoreNames: ['createLegacy'],
      },
      errors: [{ messageId, data: { api: 'reactive', name: 'createPage' } }],
      output: null,
    },
    {
      description: 'supports shared auto-import settings and declared globals',
      code: 'const usePage = () => shallowReactive({})',
      settings: autoImport,
      languageOptions: { globals: { shallowReactive: 'readonly' } },
      errors: [
        { messageId, data: { api: 'shallowReactive', name: 'usePage' } },
      ],
      output: null,
    },
    {
      description: 'matches any named definition with an empty pattern',
      code: `${vueImport}const build = () => reactive({})`,
      options: { functionPattern: '' },
      errors: [{ messageId, data: { api: 'reactive', name: 'build' } }],
      output: null,
    },
    {
      description: 'ordinary script references still see the hoisted import',
      filename: 'test.vue',
      languageOptions: { parserOptions: { parser: null } },
      code: $`
        <script>
        import { reactive } from 'vue'
        export function usePage() { return reactive({}) }
        </script>
        <script setup>
        const reactive = createState
        const useLocal = () => reactive({})
        </script>
      `,
      errors: [{ messageId, data: { api: 'reactive', name: 'usePage' } }],
      output: null,
    },
  ],
})

const tester = createRuleTester<unknown>({
  name: 'no-reactive-composable-return',
  rule: noReactiveComposableReturn,
})

it.each([
  { functionPattern: 0 },
  { functionPattern: '[' },
  { ignoreNames: [''] },
  { ignoreNames: 'useLegacy' },
  { ignoreNames: ['useLegacy', 'useLegacy'] },
  { unknown: true },
])('rejects invalid options: %j', async options => {
  await expect(tester.valid({ code: '', options })).rejects.toThrow()
})
