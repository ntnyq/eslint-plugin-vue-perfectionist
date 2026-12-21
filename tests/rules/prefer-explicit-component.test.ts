import { createRuleTester } from 'eslint-vitest-rule-tester'
import { expect, it } from 'vitest'
import { preferExplicitComponent } from '../../src/rules/prefer-explicit-component.ts'
import { run, vueLanguageOptions } from '../helpers/rule-tester.ts'
import type {
  PreferExplicitComponentMessageId,
  PreferExplicitComponentOptions,
  PreferExplicitComponentReference,
} from '../../src/types/index.ts'

function template(value: string) {
  return `<template><component :is="${value}" /></template>`
}

const references: Record<PreferExplicitComponentReference, string[]> = {
  identifier: ['currentComponent', '(EditForm)'],
  member: [
    'item.component',
    'props.config.component',
    'item?.component',
    'this.view',
  ],
  'computed-member': [
    'components[type]',
    'components[item.type]',
    "components['edit']",
    'views?.[0]',
    'views[`edit`]',
  ],
}

await run<PreferExplicitComponentOptions, PreferExplicitComponentMessageId>({
  name: 'prefer-explicit-component',
  rule: preferExplicitComponent,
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
    ...Object.values(references)
      .flat()
      .map(value => ({
        code: template(value),
      })),
    { code: template('currentComponent'), options: { allow: ['identifier'] } },
    {
      code: template('props.config.component'),
      options: { allow: ['member'] },
    },
    {
      code: template('components[item.type]'),
      options: { allow: ['computed-member'] },
    },
    {
      code: `<script setup lang="ts">const views = {}</script>${template(
        '(views as Views)[item!.type]',
      )}`,
    },
    {
      code: '<template><Component :is /><EditForm v-if="isEdit" /><AddForm v-else /></template>',
    },
    {
      code: '<template><div is="vue:Foo" /><Widget :is="getView()" /><COMPONENT is="Foo" /><component :[key]="getView()" v-bind="attrs" @is="run()" /><div v-pre><component is="Foo" /></div></template>',
      options: { allow: [] },
    },
    { code: '<template><component /><component :is="" /></template>' },
    { code: 'const view = ok ? A : B', filename: 'test.js' },
    { code: 'const view: string = getView()', filename: 'test.ts' },
  ],
  invalid: [
    ...[
      'isEdit ? EditForm : AddForm',
      'isEdit && EditForm',
      'customForm || DefaultForm',
      'customForm ?? DefaultForm',
    ].map(value => ({
      code: template(value),
      errors: ['preferConditionalRendering' as const],
      output: null,
    })),
    ...[
      'getComponent()',
      'getConfig().component',
      "components[isEdit ? 'edit' : 'add']",
      'views?.[getKey()]',
      'views[key || fallback]',
      'views[map[getKey()]]',
      '(ok ? a : b).component',
      'views[index + 1]',
      'null',
    ].map(value => ({
      code: template(value),
      errors: ['unexpectedDynamicComponent' as const],
      output: null,
    })),
    ...Object.values(references)
      .flat()
      .map(value => ({
        code: template(value),
        options: { allow: [] },
        errors: ['unexpectedDynamicComponent' as const],
        output: null,
      })),
    ...[...references.member, ...references['computed-member']].map(value => ({
      code: template(value),
      options: { allow: ['identifier' as const] },
      errors: ['unexpectedDynamicComponent' as const],
      output: null,
    })),
    {
      code: template('view'),
      options: { allow: ['member', 'computed-member'] },
      errors: ['unexpectedDynamicComponent'],
      output: null,
    },
    {
      code: '<template><Component :is /></template>',
      options: { allow: [] },
      errors: ['unexpectedDynamicComponent'],
      output: null,
    },
    {
      code: '<template><component is="EditForm" /><Component v-bind:is="\'AddForm\'" /></template>',
      errors: ['preferStaticComponent', 'preferStaticComponent'],
      output: null,
    },
    {
      code: template('`EditForm`'),
      errors: ['preferStaticComponent'],
      output: null,
    },
    {
      code: template('getView()'),
      languageOptions: { parserOptions: { parser: null } },
      errors: [
        {
          messageId: 'unexpectedDynamicComponent',
          line: 1,
          column: 27,
          endLine: 1,
          endColumn: 36,
        },
      ],
      output: null,
    },
    {
      code: `<script lang="ts">export default {}</script><script setup lang="ts">const ok = true</script>${template(
        '(ok ? A : B) as View',
      )}`,
      errors: ['preferConditionalRendering'],
      output: null,
    },
  ],
})

const tester = createRuleTester<unknown>({
  name: 'prefer-explicit-component',
  rule: preferExplicitComponent,
  languageOptions: vueLanguageOptions,
})

it.each([
  null,
  { unknown: true },
  { allow: null },
  { allow: 'member' },
  { allow: ['call'] },
  { allow: ['member', 'member'] },
])('rejects invalid options: %j', async options => {
  await expect(tester.valid({ code: '', options })).rejects.toThrow()
})
