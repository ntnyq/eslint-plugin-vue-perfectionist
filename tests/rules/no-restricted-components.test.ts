import { createRuleTester } from 'eslint-vitest-rule-tester'
import { expect, it } from 'vitest'
import { compileTemplate } from 'vue/compiler-sfc'
import { noRestrictedComponents } from '../../src/rules/no-restricted-components.ts'
import { run, vueLanguageOptions } from '../helpers/rule-tester.ts'
import type {
  NoRestrictedComponentsMessageId,
  NoRestrictedComponentsOptions,
} from '../../src/types/index.ts'

await run<NoRestrictedComponentsOptions, NoRestrictedComponentsMessageId>({
  name: 'no-restricted-components',
  rule: noRestrictedComponents,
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
    {
      code: `<template>
        <component IS="ElButton" />
        <component :['is']="'ElButton'" />
        <div is="ElButton" />
        <div :is="'vue:ElButton'" />
        <div v-pre is="vue:ElButton" />
        <component is="vue:ElButton" />
      </template>`,
      options: { components: ['ElButton'] },
    },
    { code: '<template><ElButton /></template>' },
    { code: '<template><ElButton /></template>', options: { components: [] } },
    {
      description: 'skips native tags, slot outlets and unlisted components',
      code: '<template><button /><svg><circle /></svg><slot /><ElButtonGroup /><AppButton /></template>',
      options: { components: ['Button', 'Circle', 'Slot', 'ElButton'] },
    },
    {
      description: 'skips v-pre subtrees and unknown dynamic names',
      code: `<template>
        <ElButton v-pre />
        <div v-pre><el-button /></div>
        <component :is="ElButton" />
        <component :is="active" />
        <component is="ElButton" :is="active" />
      </template>`,
      options: { components: ['ElButton'] },
    },
    ...['js', 'ts'].map(extension => ({
      filename: `test.${extension}`,
      code: 'h(ElButton)',
      options: { components: ['ElButton'] },
    })),
  ],
  invalid: [
    ...[
      '<div is="vue:ElButton" />',
      '<tr is="vue:el-button" />',
      '<Widget is="vue:ElButton" />',
      `<Component :is.camel="'ElButton'" />`,
      `<component :is.prop="'ElButton'" />`,
      `<component :is.attr="'ElButton'" />`,
    ].map(tag => ({
      code: `<template>${tag}</template>`,
      options: { components: ['ElButton'] },
      errors: ['restrictedComponent' as const],
      output: null,
      after() {
        const { code, errors } = compileTemplate({
          source: tag,
          filename: 'Test.vue',
          id: 'component-identity',
        })

        expect(errors).toEqual([])
        expect(code).toMatch(
          /_resolve(?:Dynamic)?Component\(["'](?:ElButton|el-button)["']\)/u,
        )
      },
    })),
    {
      description:
        'reports each opening name once and appends the configured hint',
      code: `<template>
  <LegacyInput />
  <el-button disabled>Save</el-button>
</template>`,
      options: {
        components: [
          'LegacyInput',
          { name: 'ElButton', message: 'Use <AppButton> instead.' },
        ],
      },
      errors: [
        {
          messageId: 'restrictedComponent',
          data: { name: 'LegacyInput', message: '' },
          line: 2,
          column: 4,
          endColumn: 15,
        },
        {
          messageId: 'restrictedComponent',
          data: { name: 'ElButton', message: ' Use <AppButton> instead.' },
          line: 3,
          column: 4,
          endColumn: 13,
        },
      ],
      output: null,
    },
    {
      description: 'uses the last equivalent entry in a JavaScript SFC',
      languageOptions: { parserOptions: { parser: null } },
      code: '<script setup>import ElButton from "./button"</script><template><ElButton /></template>',
      options: {
        components: ['ElButton', { name: 'el-button', message: 'Last hint.' }],
      },
      errors: [
        {
          messageId: 'restrictedComponent',
          data: { name: 'el-button', message: ' Last hint.' },
        },
      ],
      output: null,
    },
    {
      description:
        'checks static is strings in TypeScript and clears earlier hints',
      code: `<script setup lang="ts">const active: string = 'ElButton'</script>
<template>
  <component is="ElButton" />
  <Component :is="'el-button'" />
  <component :is="active" />
</template>`,
      options: {
        components: [{ name: 'ElButton', message: 'Old hint.' }, 'ElButton'],
      },
      errors: [
        {
          messageId: 'restrictedComponent',
          data: { name: 'ElButton', message: '' },
          line: 3,
          column: 4,
          endColumn: 13,
        },
        {
          messageId: 'restrictedComponent',
          data: { name: 'ElButton', message: '' },
          line: 4,
        },
      ],
      output: null,
    },
    {
      description: 'distinguishes capitalized components from native elements',
      code: '<template><button /><Button /></template>',
      options: { components: [{ name: 'Button', message: '' }] },
      errors: [
        {
          messageId: 'restrictedComponent',
          data: { name: 'Button', message: '' },
          column: 22,
        },
      ],
      output: null,
    },
  ],
})

const tester = createRuleTester<unknown>({
  name: 'no-restricted-components',
  rule: noRestrictedComponents,
  languageOptions: vueLanguageOptions,
})

it.each([
  ...['', ' ElButton', 'El Button', 'ElButton '].flatMap(name => [
    { components: [name] },
    { components: [{ name }] },
  ]),
  { elements: ['ElButton'] },
  { components: 'ElButton' },
  { components: null },
  { components: [null] },
  { components: [{}] },
  { components: [{ name: 1 }] },
  { components: [{ name: 'ElButton', unknown: true }] },
  { components: [{ name: 'ElButton', message: 42 }] },
  null,
])('rejects invalid options: %j', async options => {
  await expect(tester.valid({ code: '', options })).rejects.toThrow()
})
