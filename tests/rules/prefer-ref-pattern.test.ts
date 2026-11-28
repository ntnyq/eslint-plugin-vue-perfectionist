import * as tsParser from '@typescript-eslint/parser'
import { Linter } from 'eslint'
import { createRuleTester } from 'eslint-vitest-rule-tester'
import { describe, expect, it } from 'vitest'
import * as vueParser from 'vue-eslint-parser'
import plugin from '../../src/index.ts'
import { preferRefPattern } from '../../src/rules/prefer-ref-pattern.ts'
import { createVueSFC } from '../helpers/create-vue-sfc.ts'
import { run, vueLanguageOptions } from '../helpers/rule-tester.ts'
import type {
  PreferRefPatternMessageId,
  PreferRefPatternOptions,
} from '../../src/types/index.ts'

await run<PreferRefPatternOptions, PreferRefPatternMessageId>({
  name: 'prefer-ref-pattern',
  rule: preferRefPattern,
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
    ...['type panel = string', 'interface panel {}'].map(declaration => ({
      description: `retains reassignment checks alongside ${declaration}`,
      code: `<script setup lang="ts">
import { ref, h } from 'vue'
${declaration}
let panel = ref(null)
panel = () => {}
h('div', { ref: panel })
</script><template><div :ref="panel" /></template>`,
    })),
    ...[
      'panel = () => {}',
      'function replace() { panel = () => {} }',
      'type panel = string; panel = () => {}',
      'function replace() { interface panel {}; panel = () => {} }',
    ].flatMap(write =>
      [false, true].map(setupFirst => {
        const ordinary = `<script lang="ts">
import { ref, h } from 'vue'
let panel = ref(null)
export function renderPanel() { return h('div', { ref: panel }) }
</script>`
        const setup = `<script setup lang="ts">${write}</script>`

        return {
          description: `recognizes setup writes to an ordinary ref (${write}, setup first: ${setupFirst})`,
          code: setupFirst ? setup + ordinary : ordinary + setup,
        }
      }),
    ),
    {
      description:
        'keeps runtime parameter shadowing alongside a type declaration',
      filename: 'Test.ts',
      code: `import { ref, h } from 'vue'
const panel = ref(null)
function renderPanel(panel) {
  type panel = string
  return h('div', { ref: panel })
}`,
    },
    ...[
      '<slot ref="invoice" />',
      '<slot :ref="\'invoice\'" />',
      '<slot :ref="`invoice`" />',
      '<slot :ref="invoice" />',
      '<template v-if="ok" ref="invoice"><div /></template>',
      '<template v-if="ok" :ref="invoice"><div /></template>',
      '<div v-if="ok" /><template v-else-if="other" ref="invoice"><div /></template>',
      '<div v-if="ok" /><template v-else ref="invoice"><div /></template>',
      '<template v-for="item in items" ref="invoice"><div /></template>',
      '<Widget><template #default ref="invoice"><div /></template></Widget>',
    ].map(template => ({
      description: `ignores attributes that do not create template refs: ${template}`,
      code: createVueSFC({
        script:
          '<script setup>import { ref } from "vue"; const invoice = ref(null)</script>',
        template: `<template>${template}</template>`,
      }),
    })),
    {
      description: 'skips auto-imported APIs when disabled',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          const panel = ref(null); useTemplateRef("bad"); h("div", { ref: "bad" })
          </script>
        `,
        template: '<template><div :ref="panel" /></template>',
      }),
      settings: { 'vue-perfectionist': { autoImport: false } },
    },
    ...[
      'function ref() {}; const panel = ref(null)',
      'import { ref } from "other"; const panel = ref(null)',
      'import type { ref } from "vue"; const panel = ref(null)',
      'let panel = ref(null); panel = () => {}',
    ].map(script => ({
      description: `preserves ref identity with auto-imports: ${script}`,
      code: createVueSFC({
        script: `<script setup lang="ts">
${script}
</script>`,
        template: '<template><div :ref="panel" /></template>',
      }),
      settings: { 'vue-perfectionist': { autoImport: true } },
    })),
    {
      description: 'respects template-local shadowing with auto-imports',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          const panel = ref(null)
          </script>
        `,
        template:
          '<template><div v-for="panel in panels" :ref="panel" /></template>',
      }),
      settings: { 'vue-perfectionist': { autoImport: true } },
    },
    {
      description: 'respects shadowed render and template-ref APIs',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          function render(h, useTemplateRef) { h("div", { ref: "bad" }); useTemplateRef("bad") }
          </script>
        `,
        template: `<template></template>`,
      }),
      settings: { 'vue-perfectionist': { autoImport: true } },
    },
    {
      description:
        'ignores ref bindings forced to ordinary DOM properties or attributes',
      code: '<template><div :ref.prop="\'bad\'" /><Widget :ref.attr="\'bad\'" /></template>',
    },
    {
      description:
        'ignores unrelated attributes and missing or non-string arguments',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import { h, useTemplateRef } from "vue"; useTemplateRef(); useTemplateRef(42); h("div"); h("div", props); h("div", { ref: null })
          </script>
        `,
        template:
          '<template><div ref :ref="null" @ref="capture" :id="\'bad\'" /></template>',
      }),
    },
    {
      code: '<template><div ref="tableRef" /><div :ref="\'tableRef\'" /><div :ref="`tableRef`" /></template>',
    },
    {
      description: 'does not require the variable name to match the key',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import { useTemplateRef } from "vue"; const element = useTemplateRef("tableRef")
          </script>
        `,
        template: '<template><div ref="tableRef" /></template>',
      }),
    },
    {
      description: 'ignores reactive state that is not used as a template ref',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import { ref, shallowRef } from "vue"; const count = ref(0); const visible = shallowRef(false)
          </script>
        `,
        template: `<template></template>`,
      }),
    },
    {
      description: 'accepts confirmed ref variables with matching names',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import { ref, h } from "vue"; const tableRef = ref(null); h("div", { ref: tableRef })
          </script>
        `,
        template: '<template><div :ref="tableRef" /></template>',
      }),
    },
    {
      description: 'skips function refs and dynamic expressions',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import { h, useTemplateRef } from "vue"; const capture = el => {}; useTemplateRef(key); h("div", { ref: capture }); h("div", { ref: el => {} })
          </script>
        `,
        template:
          // This interpolation belongs to the Vue fixture, not the test itself.
          // eslint-disable-next-line no-template-curly-in-string
          '<template><div :ref="capture" /><div :ref="el => {}" /><div :ref="condition ? a : b" /><div :ref="`item${index}`" /><div :[key]="\'bad\'" /></template>',
      }),
    },
    {
      description: 'skips globals, other modules, and default imports',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import h from "vue"; import { useTemplateRef, ref } from "other"; const panel = ref(null); useTemplateRef("bad"); h("div", { ref: "bad" })
          </script>
        `,
        template: '<template><div :ref="panel" /></template>',
      }),
    },
    {
      code: createVueSFC({
        script: `
        <script setup lang="ts">
        useTemplateRef("bad"); h("div", { ref: "bad" })
        </script>
      `,
        template: `<template></template>`,
      }),
    },
    {
      description: 'skips type-only Vue imports',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import type { h, useTemplateRef, ref } from "vue"; const panel = ref(null); h("div", { ref: "bad" }); useTemplateRef("bad")
          </script>
        `,
        template: '<template><div :ref="panel" /></template>',
      }),
    },
    {
      description: 'respects shadowed API and ref bindings',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import { h, ref, useTemplateRef } from "vue"; const panel = ref(null); function render(h, useTemplateRef) { h("div", { ref: "bad" }); useTemplateRef("bad") }; function another(panel) { return h("div", { ref: panel }) }; function local(ref) { const element = ref(null); return h("div", { ref: element }) }
          </script>
        `,
        template: `<template></template>`,
      }),
    },
    {
      description: 'respects shadowed namespace bindings',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import * as Vue from "vue"; function render(Vue) { Vue.h("div", { ref: "bad" }); Vue.useTemplateRef("bad") }
          </script>
        `,
        template: `<template></template>`,
      }),
    },
    {
      description:
        'respects v-for and slot scope, including same-element bindings',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import { ref } from "vue"; const panel = ref(null)
          </script>
        `,
        template:
          '<template><div v-for="panel in panels" :ref="panel" /><Widget v-slot="{ panel }"><div :ref="panel" /></Widget></template>',
      }),
    },
    {
      description: 'does not infer Options API exposure from a module variable',
      code: '<script>import { ref } from "vue"; const panel = ref(null); export default {}</script><template><div :ref="panel" /></template>',
    },
    ...[
      'const panel = el => {}',
      'let panel = ref(null); panel = el => {}',
      'let panel = ref(null); function replace() { panel = el => {} }',
    ].map(script => ({
      description: `respects setup shadowing and reassignment: ${script}`,
      code: `<script lang="ts">import { h, ref } from "vue"; const panel = ref(null)</script>${createVueSFC(
        {
          script: `<script setup lang="ts">
${script}; h("div", { ref: panel })
</script>`,
          template: '<template><div :ref="panel" /></template>',
        },
      )}`,
    })),
    {
      description:
        'does not expose an ordinary script ref through an unrelated setup block',
      code: `<script lang="ts">import { ref } from "vue"; const panel = ref(null)</script>${createVueSFC(
        {
          script: `
          <script setup lang="ts">
          const other = 1
          </script>
        `,
          template: '<template><div :ref="panel" /></template>',
        },
      )}`,
    },
    {
      description:
        'skips reassigned variables and destructured ref initializers',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import { ref, h } from "vue"; let panel = ref(null); panel = el => {}; const { value: element } = ref(null); h("div", { ref: panel }); h("div", { ref: element })
          </script>
        `,
        template:
          '<template><div :ref="panel" /><div :ref="element" /></template>',
      }),
    },
    {
      description: 'checks only the effective known render ref property',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import { h } from "vue"; h("div", { ref: "bad", ref: "goodRef" }); h("div", { ref: "bad", ...props }); h("div", { ref: "bad", [key]: value }); h("div", { ref() {} }); h("div", { get ref() { return "bad" } }); h(...args, { ref: "bad" })
          </script>
        `,
        template: `<template></template>`,
      }),
    },
    {
      description: 'an empty target list disables all checks',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import { useTemplateRef, h } from "vue"; useTemplateRef("bad"); h("div", { ref: "bad" })
          </script>
        `,
        template: '<template><div ref="bad" /></template>',
      }),
      options: { targets: [] },
    },
    {
      code: '<template><div ref="search-input-ref" /></template>',
      options: { pattern: '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*-ref$' },
    },
    {
      code: '<template><div ref="prefixRefTrailing" /></template>',
      options: { pattern: 'Ref' },
    },
    {
      code: '<template><div ref="anything" /></template>',
      options: { pattern: '' },
    },
  ],
  invalid: [
    ...['type panel = HTMLElement | null', 'interface panel {}'].flatMap(
      declaration =>
        ['ref', 'shallowRef', 'useTemplateRef'].flatMap(api =>
          [false, true].map(typeFirst => {
            const value = `const panel = ${api}(${api === 'useTemplateRef' ? "'panelRef'" : 'null'})`

            return {
              description: `recognizes ${api} alongside ${declaration} (type first: ${typeFirst})`,
              code: `<script setup lang="ts">
import { ${api}, h } from 'vue'
${typeFirst ? `${declaration}\n${value}` : `${value}\n${declaration}`}
h('div', { ref: panel })
</script><template><div :ref="panel" /></template>`,
              errors: [
                'unexpectedRefPattern' as const,
                'unexpectedRefPattern' as const,
              ],
              output: null,
            }
          }),
        ),
    ),
    ...['type panel = string', 'interface panel {}'].map(declaration => ({
      description: `resolves outer render refs through ${declaration}`,
      filename: 'Test.ts',
      code: `import { ref, h } from 'vue'
const panel = ref(null)
function renderPanel() {
  ${declaration}
  return h('div', { ref: panel })
}`,
      errors: ['unexpectedRefPattern' as const],
      output: null,
    })),
    ...['', ' lang="ts"'].flatMap(language =>
      [false, true].flatMap(setupFirst =>
        ['const panel = 1', 'let panel = ref(null); panel = () => {}'].map(
          local => {
            const ordinary = `<script${language}>
import { ref, h } from 'vue'
const panel = ref(null)
export function renderPanel() { return h('div', { ref: panel }) }
</script>`
            const setup = `<script setup${language}>${local}; h('div', { ref: panel })</script>`

            return {
              description: `isolates ordinary refs from setup locals (${language || 'JavaScript'}, setup first: ${setupFirst}, ${local})`,
              code: `${setupFirst ? setup + ordinary : ordinary + setup}<template><div :ref="panel" /></template>`,
              languageOptions: language
                ? vueLanguageOptions
                : { parserOptions: { parser: null } },
              errors: ['unexpectedRefPattern' as const],
              output: null,
            }
          },
        ),
      ),
    ),
    ...[
      '<Slot ref="invoice" />',
      '<Slot :ref="\'invoice\'" />',
      '<Slot :ref="invoice" />',
      '<Template v-if="ok" ref="invoice" />',
      '<template ref="invoice"><div /></template>',
      '<template :ref="invoice"><div /></template>',
      '<slot><div ref="invoice" /></slot>',
      '<template v-if="ok"><div ref="invoice" /></template>',
      '<div v-pre ref="invoice" />',
      '<slot v-pre ref="invoice" />',
      '<div v-pre><slot ref="invoice" /></div>',
      '<template v-pre v-if="ok" ref="invoice"><div /></template>',
      '<div v-pre><template v-if="ok" ref="invoice"><div /></template></div>',
    ].map(template => ({
      description: `checks real template refs: ${template}`,
      code: createVueSFC({
        script:
          '<script setup>import { ref } from "vue"; const invoice = ref(null)</script>',
        template: `<template>${template}</template>`,
      }),
      errors: [
        {
          messageId: 'unexpectedRefPattern' as const,
          data: { name: 'invoice', pattern: '.+Ref$' },
        },
      ],
      output: null,
    })),
    ...['ref', 'shallowRef', 'useTemplateRef'].flatMap(api =>
      [false, true].map(withGlobals => ({
        description: `recognizes auto-imported ${api} in template bindings, globals: ${withGlobals}`,
        code: createVueSFC({
          script: `<script setup lang="ts">
const panel = ${api}(null)
</script>`,
          template: '<template><div :ref="panel" /></template>',
        }),
        settings: { 'vue-perfectionist': { autoImport: true } },
        languageOptions: withGlobals
          ? { globals: { [api]: 'readonly' as const } }
          : {},
        errors: ['unexpectedRefPattern' as const],
        output: null,
      })),
    ),
    {
      description: 'checks auto-imported template-ref keys and render refs',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          const panel = ref(null); useTemplateRef("bad"); h("div", { ref: panel }); h("div", { ref: "bad" })
          </script>
        `,
        template: `<template></template>`,
      }),
      settings: { 'vue-perfectionist': { autoImport: true } },
      errors: [
        'unexpectedRefPattern',
        'unexpectedRefPattern',
        'unexpectedRefPattern',
      ],
      output: null,
    },
    ...['', ' lang="ts"'].flatMap(language =>
      [false, true].map(setupFirst => {
        const ordinary = `<script${language}>let panel = 1; panel = 2</script>`
        const setup = `<script setup${language}>import { ref, h } from "vue"; const panel = ref(null); h("div", { ref: panel })</script>`

        return {
          description: `resolves same-name setup refs (${language || 'JavaScript'}, setup first: ${setupFirst})`,
          code: `${setupFirst ? setup + ordinary : ordinary + setup}<template><div :ref="panel" /></template>`,
          languageOptions: language
            ? vueLanguageOptions
            : { parserOptions: { parser: null } },
          errors: [
            'unexpectedRefPattern' as const,
            'unexpectedRefPattern' as const,
          ],
          output: null,
        }
      }),
    ),
    {
      description: 'keeps ordinary script refs available to setup render calls',
      code: `<script lang="ts">import { h, ref } from "vue"; const panel = ref(null)</script>${createVueSFC(
        {
          script: `
          <script setup lang="ts">
          h("div", { ref: panel })
          </script>
        `,
          template: `<template></template>`,
        },
      )}`,
      errors: ['unexpectedRefPattern'],
      output: null,
    },
    ...['0', '[1]', '1n', '[-1]', '["ref" as const]'].map(key => ({
      description: `checks render refs with a static trailing key: ${key}`,
      code: createVueSFC({
        script: `<script setup lang="ts">
import { h } from "vue"; h("div", { ref: "bad", ${key}: "bad" })
</script>`,
        template: `<template></template>`,
      }),
      errors: ['unexpectedRefPattern' as const],
      output: null,
    })),
    {
      description:
        'resolves setup refs after the template and outside a shadowing loop',
      code: '<template><div v-for="panel in panels" :ref="panel" /><div :ref="panel" /></template><script setup>import { shallowRef } from "vue"; const panel = shallowRef(null)</script>',
      errors: ['unexpectedRefPattern'],
      output: null,
    },
    {
      description: 'supports the same-name v-bind shorthand',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import { ref as makeRef } from "vue"; const ref = makeRef(null)
          </script>
        `,
        template: '<template><div :ref /></template>',
      }),
      errors: ['unexpectedRefPattern'],
      output: null,
    },
    ...[
      '<div ref="panel" />',
      '<Widget ref="panel" />',
      '<div :ref="\'panel\'" />',
      '<div :ref="`panel`" />',
    ].map(template => ({
      code: `<template>${template}</template>`,
      errors: [
        {
          messageId: 'unexpectedRefPattern' as const,
          data: { name: 'panel', pattern: '.+Ref$' },
        },
      ],
      output: null,
    })),
    {
      code: '<template><div ref="" /><div ref="Ref" /></template>',
      errors: ['unexpectedRefPattern', 'unexpectedRefPattern'],
      output: null,
    },
    {
      description: 'reports the exact attribute value location',
      code: '<template><div ref="panel" /></template>',
      errors: [
        {
          messageId: 'unexpectedRefPattern',
          line: 1,
          column: 20,
          endLine: 1,
          endColumn: 27,
        },
      ],
      output: null,
    },
    ...['ref', 'shallowRef', 'useTemplateRef'].map(api => ({
      description: `checks a template variable initialized with ${api}`,
      code: createVueSFC({
        script: `<script setup lang="ts">
import { ${api} } from "vue"; const panel = ${api}("panelRef")
</script>`,
        template: '<template><div :ref="panel" /></template>',
      }),
      errors: ['unexpectedRefPattern' as const],
      output: null,
    })),
    {
      description: 'handles Vue import aliases and TypeScript wrappers',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import { ref as makeRef, h as createElement, useTemplateRef as templateRef } from "vue"; const panel = (makeRef<HTMLElement | null>(null) as unknown); templateRef("bad" as string); createElement("div", { ref: panel! } satisfies object)
          </script>
        `,
        template: '<template><div :ref="panel as unknown" /></template>',
      }),
      errors: [
        'unexpectedRefPattern',
        'unexpectedRefPattern',
        'unexpectedRefPattern',
      ],
      output: null,
    },
    {
      description: 'handles namespace imports and static computed API names',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import * as Vue from "vue"; const panel = Vue.shallowRef(null); Vue.useTemplateRef(\`bad\`); Vue["h"]("div", { ["ref"]: panel }); Vue.h("div", { "ref": "bad" })
          </script>
        `,
        template: '<template><div :ref="panel" /></template>',
      }),
      errors: [
        'unexpectedRefPattern',
        'unexpectedRefPattern',
        'unexpectedRefPattern',
        'unexpectedRefPattern',
      ],
      output: null,
    },
    {
      description: 'checks refs inside ordinary setup functions',
      code: '<script lang="ts">import { h, ref } from "vue"; export default { setup() { const panel = ref<HTMLElement>(); return () => h("div", { ref: panel }) } }</script>',
      errors: ['unexpectedRefPattern'],
      output: null,
    },
    {
      description: 'checks shorthand render props and properties after spreads',
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import { h, ref as makeRef } from "vue"; const ref = makeRef(null); h("div", { ref }); h("div", { ...props, ref: "bad" }); h("div", { ref: \`bad\` }, "text")
          </script>
        `,
        template: `<template></template>`,
      }),
      errors: [
        'unexpectedRefPattern',
        'unexpectedRefPattern',
        'unexpectedRefPattern',
      ],
      output: null,
    },
    ...(['template', 'useTemplateRef', 'render'] as const).map(target => ({
      description: `enables only the ${target} target`,
      code: createVueSFC({
        script: `
          <script setup lang="ts">
          import { useTemplateRef, h } from "vue"; useTemplateRef("bad"); h("div", { ref: "bad" })
          </script>
        `,
        template: '<template><div ref="bad" /></template>',
      }),
      options: { targets: [target] },
      errors: ['unexpectedRefPattern' as const],
      output: null,
    })),
    {
      code: '<template><div ref="tableRef" /></template>',
      options: { pattern: '^ref[A-Z]' },
      errors: ['unexpectedRefPattern'],
      output: null,
    },
  ],
})

const tester = createRuleTester<unknown>({
  name: 'prefer-ref-pattern',
  rule: preferRefPattern,
  languageOptions: vueLanguageOptions,
  defaultFilenames: { js: 'Test.vue' },
})

describe('prefer-ref-pattern configuration', () => {
  it.each([
    { pattern: '[' },
    { pattern: '(' },
    { pattern: 42 },
    { targets: ['unknown'] },
    { targets: ['template', 'template'] },
    { targets: 'render' },
    { suffix: 'Ref' },
  ])('rejects invalid options: %j', async options => {
    await expect(
      tester.valid({ code: '<template />', options }),
    ).rejects.toThrow()
  })

  it.each([
    {
      filename: 'Test.vue',
      code: '<template><div ref="bad" /></template>',
      languageOptions: { parser: vueParser },
    },
    {
      filename: 'render.js',
      code: 'import { h } from "vue"; h("div", { ref: "bad" })',
      languageOptions: {},
    },
    {
      filename: 'render.ts',
      code: 'import { useTemplateRef } from "vue"; useTemplateRef<HTMLElement>("bad")',
      languageOptions: { parser: tsParser },
    },
  ])(
    'works through the public plugin in $filename without changing source',
    ({ filename, code, languageOptions }) => {
      const linter = new Linter()
      const config: Linter.Config = {
        files: ['**/*.{vue,js,ts}'],
        languageOptions,
        plugins: { 'vue-perfectionist': plugin },
        rules: { 'vue-perfectionist/prefer-ref-pattern': 'error' },
      }
      const result = linter.verifyAndFix(code, config, filename)

      expect(result.messages).toHaveLength(1)
      expect(result.messages[0]?.messageId).toBe('unexpectedRefPattern')
      expect(result.output).toBe(code)
      expect(result.fixed).toBe(false)
      expect(linter.verifyAndFix(result.output, config, filename)).toEqual(
        result,
      )
    },
  )
})
