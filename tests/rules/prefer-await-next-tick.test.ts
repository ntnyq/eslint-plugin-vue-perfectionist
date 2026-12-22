import { expect } from 'vitest'
import { preferAwaitNextTick } from '../../src/rules/prefer-await-next-tick.ts'
import { run } from '../helpers/rule-tester.ts'
import type { PreferAwaitNextTickMessageId } from '../../src/types/index.ts'

const settings = { 'vue-perfectionist': { autoImport: true } }
const imported = "import { nextTick } from 'vue'\n"
const filename = 'Test.vue'

await run<never, PreferAwaitNextTickMessageId>({
  name: 'prefer-await-next-tick',
  rule: preferAwaitNextTick,
  defaultFilenames: { js: 'test.js' },
  onResult(testcase, result) {
    if (testcase.output === null) {
      expect(result.fixed).toBe(false)
      expect(result.output).toBe(testcase.code)
    }

    for (const message of result.messages) {
      expect(message.fix).toBeUndefined()
      expect(message.suggestions).toBeUndefined()
    }
  },
  valid: [
    ...[
      'await nextTick()',
      'function wait() { return nextTick() }',
      'const wait = () => nextTick()',
      'await Promise.all([nextTick(), loadData()])',
      'const pending = nextTick(); await pending',
      'nextTick().catch(handleError)',
      'const then = nextTick().then',
      'nextTick()?.[method](update)',
      'nextTick?.(update)',
      'function run(nextTick) { nextTick(update) }',
    ].map(code => ({
      code: imported + code,
    })),
    { code: 'nextTick(update)' },
    ...[
      'function nextTick() {} nextTick(update)',
      'defineComponent({ methods: { [function key() { this.$nextTick() }]() {} } })',
      'defineComponent({ mounted() { this.$nextTick?.(); other.$nextTick() } })',
      "import { nextTick } from 'other'; nextTick()",
      "import nextTick from 'vue'; nextTick()",
      "import { ref as nextTick } from 'vue'; nextTick(update)",
      "import type { nextTick } from 'vue'; nextTick()",
      "import { type nextTick } from 'vue'; nextTick()",
      "import * as Vue from 'vue'; Vue['nextTick'](); Vue?.nextTick(); function run(Vue) { Vue.nextTick() }",
      'export default { mounted() { this.$nextTick() } }',
      'function defineComponent() {} defineComponent({ mounted() { this.$nextTick() } })',
      'defineComponent({ setup() { this.$nextTick() }, methods: { run: () => this.$nextTick() } })',
      'defineComponent({ mounted() { function nested() { this.$nextTick() } } })',
      'defineComponent({ mounted() { class Child { field = this.$nextTick() } } })',
      'defineComponent({ custom: { mounted() { this.$nextTick() } } })',
      'defineComponent({ async mounted() { await this.$nextTick() } })',
    ].map(code => ({
      code,
      filename: 'test.ts',
      settings,
    })),
    {
      filename,
      settings,
      code: '<template><button @click="nextTick(update)" /></template>',
    },
  ],
  invalid: [
    {
      code: `${imported}nextTick(() => focus())`,
      errors: [
        {
          messageId: 'unexpectedCallback',
          data: { name: 'nextTick' },
          line: 2,
          column: 1,
          endColumn: 9,
        },
      ],
      output: null,
    },
    ...[
      'nextTick(update)',
      'await nextTick(update)',
      'nextTick(update).then(done)',
      'nextTick(...args)',
      'nextTick(undefined)',
    ].map(code => ({
      code: imported + code,
      errors: ['unexpectedCallback' as const],
      output: null,
    })),
    ...[
      'nextTick().then(update)',
      'await nextTick().then(update)',
      "nextTick()['then'](update)",
      'return nextTick().then(update).then(done)',
    ].map(code => ({
      code: `${imported}async function run() { ${code} }`,
      errors: ['unexpectedThen' as const],
      output: null,
    })),
    {
      code: "import { nextTick as tick } from 'vue'; tick()",
      errors: [{ messageId: 'unusedNextTick', data: { name: 'tick' } }],
      output: null,
    },
    {
      filename: 'test.ts',
      code: "import * as Vue from 'vue'; (Vue.nextTick() as Promise<void>)!.then(update); Vue.nextTick()!",
      errors: [
        { messageId: 'unexpectedThen', data: { name: 'Vue.nextTick' } },
        'unusedNextTick',
      ],
      output: null,
    },
    {
      filename,
      settings,
      code: '<script setup lang="ts">nextTick(); await nextTick(update)</script>',
      errors: ['unusedNextTick', 'unexpectedCallback'],
      output: null,
    },
    {
      filename,
      languageOptions: { parserOptions: { parser: null } },
      code: `<script>${imported}export default { mounted() { this.$nextTick(update) } }</script><script setup>nextTick()</script>`,
      errors: [
        { messageId: 'unexpectedCallback', data: { name: 'this.$nextTick' } },
        'unusedNextTick',
      ],
      output: null,
    },
    {
      code: "import { defineComponent as component } from 'vue'; component({ methods: { run() { queueMicrotask(() => this.$nextTick().then(update)) } } })",
      errors: ['unexpectedThen'],
      output: null,
    },
    ...[
      'mounted() { this.$nextTick() }',
      'watch: { value() { this.$nextTick() } }',
      'watch: { value: { handler() { this.$nextTick() } } }',
      'computed: { value() { this.$nextTick() } }',
      'computed: { value: { set(v) { this.$nextTick() } } }',
    ].map(option => ({
      code: `defineComponent({ ${option} })`,
      settings,
      errors: ['unusedNextTick' as const],
      output: null,
    })),
  ],
})
