import * as tsParser from '@typescript-eslint/parser'
import { createRuleTester } from 'eslint-vitest-rule-tester'
import { format } from 'oxfmt'
import { describe, expect, it } from 'vitest'
import * as vueParser from 'vue-eslint-parser'
import { defineMacrosNewline } from '../../src/rules/define-macros-newline.ts'
import { createVueSFC } from '../helpers/create-vue-sfc.ts'
import { run, vueLanguageOptions } from '../helpers/rule-tester.ts'
import type { Linter } from 'eslint'
import type {
  DefineMacrosNewlineMessageId,
  DefineMacrosNewlineOptions,
} from '../../src/types/index.ts'

const pageOptions = {
  customMacros: { definePage: { recursive: true } },
}

const declarations = [
  'defineProps<{ name: string }>()',
  'defineProps<{ name: string; age?: number }>()',
  'defineEmits<{ change: [value: string] }>()',
  'defineEmits<{ (event: "change", value: string): void; (event: "close"): void }>()',
  'defineSlots<{ default(props: { name: string }): unknown }>()',
  'defineProps({ name: String, options: { type: Object, required: true } })',
  'defineEmits({ change: (value: string) => !!value, close: null })',
  'defineExpose({ open, close })',
  'withDefaults(defineProps<{ name?: string }>(), { name: "test" })',
]

const tester = createRuleTester<unknown>({
  name: 'define-macros-newline',
  rule: defineMacrosNewline,
  languageOptions: vueLanguageOptions,
  defaultFilenames: { js: 'Test.vue' },
})

await run<DefineMacrosNewlineOptions, DefineMacrosNewlineMessageId>({
  name: 'define-macros-newline',
  rule: defineMacrosNewline,
  onResult(testcase, result) {
    if (testcase.type !== 'invalid') {
      return
    }

    expect(result.fixed).toBe(true)
    const original = vueParser.parseForESLint(testcase.code, {
      parser: tsParser,
    }).ast
    const fixed = vueParser.parseForESLint(result.output, {
      parser: tsParser,
    }).ast

    expect(original.tokens?.length).toBeGreaterThan(0)
    const tokens = (ast: typeof original) =>
      ast.tokens?.map(token => [token.type, token.value])
    const comments = (ast: typeof original) =>
      ast.comments?.map(comment => [comment.type, comment.value])

    expect(tokens(fixed)).toEqual(tokens(original))
    expect(comments(fixed)).toEqual(comments(original))
  },
  valid: [
    {
      description: 'custom macros are opt-in',
      code: '<script setup>definePage({ style: { title } })</script>',
    },
    {
      description: 'custom macros default to shallow checks',
      code: '<script setup>definePage({\nstyle: { title }\n})</script>',
      options: { customMacros: { definePage: true } },
    },
    ...[
      'defineOptions({ title: String })',
      'definePage({\nempty: {},\nitems: [{ title }],\nget: () => ({ title }),\n...{ title }\n})',
      'definePage<{ title: string }>(page, { title })',
      'definePage?.({ title }); api.definePage({ title })',
      'import { definePage } from "other"; definePage({ title })',
      'function local(definePage) { definePage({ title }) }',
    ].map(script => ({
      description: `skips unrelated objects and bindings: ${script}`,
      code: `<script setup lang="ts">${script}</script>`,
      options: pageOptions,
    })),
    ...[
      'defineProps<{\n  name: string\n}>()',
      'defineProps<{\n  nested: { name: string; age: number }\n}>()',
      'defineEmits<{\n  change: [value: { name: string; age: number }]\n}>()',
      'defineSlots<{\n  default(props: { name: string }): unknown\n}>()',
      'defineExpose({\n  open,\n  close,\n})',
      'defineProps({\n  name: {\n    type: String,\n    required: true,\n  },\n  age: Number,\n})',
      'defineProps<{\n  name: string\n\n  age: number\n}>()',
      'defineProps<{}>(); defineEmits<{}>(); defineSlots<{}>()',
      'defineProps({}); defineEmits({}); defineExpose({})',
      'defineProps({ /* empty */ }); defineEmits<{ /* empty */ }>()',
      'defineProps(); defineEmits(); defineSlots(); defineExpose()',
      'defineProps(["name"]); defineEmits(["change"])',
      'type Props = { name: string }; defineProps<Props>()',
      'const exposed = { open, close }; defineExpose(exposed)',
      'defineProps<Props & { name: string }>()',
      'defineProps<{ name: string } | { age: number }>()',
      'defineProps<Partial<{ name: string }>>()',
      'defineProps<{ [K in Keys]: string }>()',
      'defineExpose({ open } as Exposed)',
      'defineProps({ name: String } satisfies Props)',
      'withDefaults(defineProps<Props>(), { name: "test" })',
      'defineOptions({ name: "Test" })',
      'defineModel<{ name: string }>("user", { required: true })',
      'const ordinary = { name: "test" }; otherMacro({ open })',
      'obj.defineProps({ name: String }); obj["defineExpose"]({ open })',
      'defineExpose?.({ open })',
      'function defineExpose(value) {}; defineExpose({ open })',
      'const defineProps = value => value; defineProps({ name: String })',
      'function local(defineExpose) { defineExpose({ open }) }',
      'import { defineProps } from "other"; defineProps({ name: String })',
      'import { defineProps } from "vue"; defineProps({ name: String })',
      'import { defineProps as props } from "vue"; props({ name: String })',
      'import * as Vue from "vue"; Vue.defineProps({ name: String })',
    ].map(script => ({
      description: `accepts or skips: ${script}`,
      code: createVueSFC({
        script: `<script setup lang="ts">
${script}
</script>`,
      }),
    })),
    ...['test.js', 'test.ts', 'test.tsx'].map(filename => ({
      description: `skips ${filename}`,
      filename,
      code: 'defineProps({ name: String })',
    })),
    ...[
      '<script>defineProps({ name: String })</script>',
      '<template>{{ defineExpose({ open }) }}</template>',
      '<template><div /></template>',
      '<script setup src="./setup.ts"></script>',
      '<script>defineExpose({ open })</script><script setup>const value = 1</script>',
      '<script setup>const value = 1</script><script>defineExpose({ open })</script>',
    ].map(code => ({
      description: 'skips content outside the setup script',
      code,
    })),
    {
      description:
        'skips disabled macros and leaves defineOptions off by default',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          defineProps({ name: String }); defineExpose({ open }); defineOptions({ name: "Test" })
          </script>
        `,
      }),
      options: { macros: { defineProps: false, defineExpose: false } },
    },
    {
      description:
        'preserves a valid declaration with a trailing comma comment',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          defineExpose({
          open, // keep trailing comma
          })
          </script>
        `,
      }),
    },
  ],
  invalid: [
    {
      description:
        'overrides individual built-ins and custom macros independently',
      code: '<script setup>defineProps({ a }); defineOptions({ a: { b } }); definePage({ c }); defineMeta({ d: { e } })</script>',
      options: {
        macros: { defineProps: false, defineOptions: { recursive: true } },
        customMacros: { definePage: false, defineMeta: true },
      },
      errors: ['expectedNewlines', 'expectedNewlines'],
      output:
        '<script setup>defineProps({ a }); defineOptions({\na: {\nb\n}\n}); definePage({ c }); defineMeta({\nd: { e }\n})</script>',
    },
    {
      description: 'disabling a built-in preserves custom checks',
      code: '<script setup>defineProps({ a }); definePage({ b })</script>',
      options: {
        macros: { defineProps: false },
        customMacros: { definePage: {} },
      },
      errors: ['expectedNewlines'],
      output: '<script setup>defineProps({ a }); definePage({\nb\n})</script>',
    },
    {
      description:
        'fixes the page and style objects together and preserves layout after Oxfmt',
      code: `<script setup lang="ts">
definePage({ style: { navigationBarTitleText: '消息' } })
</script>`,
      options: pageOptions,
      errors: [{ messageId: 'expectedNewlines', data: { name: 'definePage' } }],
      output: `<script setup lang="ts">
definePage({
style: {
navigationBarTitleText: '消息'
}
})
</script>`,
      async after(result: Linter.FixReport) {
        const formatted = await format('Test.vue', result.output, {
          objectWrap: 'preserve',
          singleQuote: true,
          semi: false,
        })

        expect(formatted.errors).toEqual([])
        await tester.valid({ code: formatted.code, options: pageOptions })
      },
    },
    {
      description:
        'checks nested properties inside an already multiline object',
      code: '<script setup>definePage({\nstyle: { /* keep */ a, b: { c } },\nmeta: { d }\n})</script>',
      languageOptions: { parserOptions: { parser: null } },
      options: pageOptions,
      errors: ['expectedNewlines'],
      output:
        '<script setup>definePage({\nstyle: {\n/* keep */ a,\nb: {\nc\n}\n},\nmeta: {\nd\n}\n})</script>',
    },
    {
      description: 'applies recursion only to the configured macro',
      code: '<script setup>defineExpose({ api: { open } }); definePage({ style: { title } })</script>',
      options: pageOptions,
      errors: ['expectedNewlines', 'expectedNewlines'],
      output:
        '<script setup>defineExpose({\napi: { open }\n}); definePage({\nstyle: {\ntitle\n}\n})</script>',
    },
    ...declarations.map(script => ({
      description: `reports an inline declaration and remains valid after Oxfmt: ${script}`,
      code: createVueSFC({
        script: `<script setup lang="ts">
${script}
</script>`,
      }),
      errors: [
        {
          messageId: 'expectedNewlines' as const,
          severity: 2 as const,
          fix: expect.any(Object),
        },
      ],
      async after(result: Linter.FixReport) {
        const formatted = await format('Test.vue', result.output, {
          objectWrap: 'preserve',
          semi: false,
          singleQuote: true,
        })

        expect(formatted.errors).toEqual([])
        await tester.valid({ code: formatted.code })
      },
    })),
    {
      description:
        'checks only setup declarations when both scripts are present',
      code: '<script>defineExpose({ open })</script>\n<script setup>defineProps({ name: String })</script>',
      errors: ['expectedNewlines'],
      output:
        '<script>defineExpose({ open })</script>\n<script setup>defineProps({\nname: String\n})</script>',
    },
    {
      description: 'uses the JavaScript parser for JavaScript SFCs',
      code: '<script setup>defineExpose({ open })</script>',
      languageOptions: { parserOptions: { parser: null } },
      errors: ['expectedNewlines'],
      output: '<script setup>defineExpose({\nopen\n})</script>',
    },
    {
      description: 'checks globals supplied by an existing Vue ESLint config',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          defineProps({ name: String })
          </script>
        `,
      }),
      languageOptions: { globals: { defineProps: 'readonly' } },
      errors: ['expectedNewlines'],
      output: createVueSFC({
        script: `
          <script setup lang="ts">
          defineProps({
          name: String
          })
          </script>
        `,
      }),
    },
    {
      description:
        'enables defineOptions and disables defineProps and defineExpose',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          defineProps({ name: String }); defineExpose({ open }); defineOptions({ name: "Test" })
          </script>
        `,
      }),
      options: {
        macros: {
          defineProps: false,
          defineExpose: false,
          defineOptions: true,
        },
      },
      errors: [
        { messageId: 'expectedNewlines', data: { name: 'defineOptions' } },
      ],
      output: createVueSFC({
        script: `
          <script setup lang="ts">
          defineProps({ name: String }); defineExpose({ open }); defineOptions({
          name: "Test"
          })
          </script>
        `,
      }),
    },
    {
      description:
        'retains the default defineProps check when overriding other macros',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          defineProps({ name: String }); defineExpose({ open }); defineOptions({ name: "Test" })
          </script>
        `,
      }),
      options: { macros: { defineExpose: false, defineOptions: true } },
      errors: [
        { messageId: 'expectedNewlines', data: { name: 'defineProps' } },
        { messageId: 'expectedNewlines', data: { name: 'defineOptions' } },
      ],
      output: createVueSFC({
        script: `
          <script setup lang="ts">
          defineProps({
          name: String
          }); defineExpose({ open }); defineOptions({
          name: "Test"
          })
          </script>
        `,
      }),
    },
    ...(
      [
        [
          'defineProps<{ name: string }>()',
          'defineProps<{\nname: string\n}>()',
        ],
        [
          'defineProps<{\n  name: string; age: number\n}>()',
          'defineProps<{\n  name: string;\nage: number\n}>()',
        ],
        [
          'defineProps<{ name: string\n}>()',
          'defineProps<{\nname: string\n}>()',
        ],
        [
          'defineProps<{\n  name: string }>()',
          'defineProps<{\n  name: string\n}>()',
        ],
        ['defineExpose({open,close,})', 'defineExpose({\nopen,\nclose,\n})'],
        [
          'defineProps<{name: string,age: number,}>()',
          'defineProps<{\nname: string,\nage: number,\n}>()',
        ],
        [
          'defineExpose({ open, /* keep */ close /* end */ })',
          'defineExpose({\nopen, /* keep */\nclose /* end */\n})',
        ],
        [
          'defineProps<{ /* docs */ name: string }>()',
          'defineProps<{\n/* docs */ name: string\n}>()',
        ],
        [
          'withDefaults(defineProps<{ name?: string }>(), { name: "test" })',
          'withDefaults(defineProps<{\nname?: string\n}>(), { name: "test" })',
        ],
        ['defineExpose(({ open }))', 'defineExpose(({\nopen\n}))'],
      ] as const
    ).map(([input, output]) => ({
      description: `only inserts required line breaks in ${input}`,
      code: createVueSFC({
        script: `<script setup lang="ts">
${input}
</script>`,
      }),
      errors: ['expectedNewlines' as const],
      output: createVueSFC({
        script: `<script setup lang="ts">
${output}
</script>`,
      }),
    })),
    ...[
      'defineExpose({ ...api, [key]: value, get name() { return "test" }, open() {} })',
      'defineProps<{ readonly name?: string; [key: string]: unknown }>()',
      'defineProps<{ name: { value: string }; fn(): void }>()',
      'defineProps<{ /* before */ name: string; /* between */ age: number /* after */ }>()',
      'defineProps<{ // leading\nname: string; // trailing\nage: number }>()',
      'defineProps<{ name: string /* before comma */, age: number, }>()',
      'defineProps<{\nname: string; /* multi\nline */ age: number }>()',
      'defineExpose({ open, // trailing\nclose /* multi\nline */ })',
      'defineExpose({ /* multi\nline */ open, close })',
    ].map(script => ({
      description: `preserves tokens, comments and fix idempotence: ${script}`,
      code: createVueSFC({
        script: `<script setup lang="ts">
${script}
</script>`,
      }),
      errors: ['expectedNewlines' as const],
    })),
    {
      description: 'preserves CRLF line endings',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          defineExpose({ open, close })
          </script>
        `,
      }).replaceAll('\n', '\r\n'),
      errors: ['expectedNewlines'],
      output: createVueSFC({
        script: `
          <script setup lang="ts">
          defineExpose({
          open,
          close
          })
          </script>
        `,
      }).replaceAll('\n', '\r\n'),
    },
    {
      description: 'fixes explicitly enabled defineOptions',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          defineOptions({ name: "Test" })
          </script>
        `,
      }),
      options: { macros: { defineOptions: true } },
      errors: ['expectedNewlines'],
      output: createVueSFC({
        script: `
          <script setup lang="ts">
          defineOptions({
          name: "Test"
          })
          </script>
        `,
      }),
    },
  ],
})

describe('define-macros-newline configuration', () => {
  it.each([
    { macros: { defineModel: true } },
    { macros: [] },
    { macros: ['defineProps'] },
    { macros: [{ name: 'definePage', recursive: true }] },
    { macros: { definePage: true } },
    { macros: { defineOptions: { deep: true } } },
    { customMacros: { defineProps: true } },
    { customMacros: { defineOptions: true } },
    { customMacros: { defineModel: true } },
    { customMacros: { '': true } },
    { customMacros: { 'api.definePage': true } },
    { customMacros: { definePage: { recursive: 1 } } },
    { customMacros: { definePage: { deep: true } } },
    { customMacros: { definePage: 'recursive' } },
    { customMacros: [] },
    { macros: 'defineProps' },
    { macros: null },
    { deep: true },
  ])('rejects invalid options: %j', async options => {
    await expect(
      tester.valid({
        code: createVueSFC({
          script: `
        <script setup lang="ts">

        </script>
      `,
        }),
        options,
      }),
    ).rejects.toThrow()
  })
})
