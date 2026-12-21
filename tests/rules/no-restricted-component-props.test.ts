import { createRuleTester } from 'eslint-vitest-rule-tester'
import { describe, expect, it } from 'vitest'
import { noRestrictedComponentProps } from '../../src/rules/no-restricted-component-props.ts'
import { run, vueLanguageOptions } from '../helpers/rule-tester.ts'
import type {
  NoRestrictedComponentPropsMessageId,
  NoRestrictedComponentPropsOptions,
} from '../../src/types/index.ts'

const options: NoRestrictedComponentPropsOptions = {
  targets: [{ components: ['ElForm'], props: ['status-icon'] }],
}

await run<
  NoRestrictedComponentPropsOptions,
  NoRestrictedComponentPropsMessageId
>({
  name: 'no-restricted-component-props',
  rule: noRestrictedComponentProps,
  onResult(testcase, result) {
    if (testcase.type !== 'invalid') {
      return
    }

    expect(result.fixed).toBe(false)
    expect(result.output).toBe(testcase.code)

    for (const message of result.messages) {
      expect(message.fix).toBeUndefined()
      expect(message.suggestions).toBeUndefined()
    }
  },
  valid: [
    { code: '<template><ElForm status-icon /></template>' },
    {
      code: '<template><ElForm status-icon /></template>',
      options: { targets: [] },
    },
    ...[
      '<Other status-icon />',
      '<ElForm statusicon />',
      '<ElForm v-bind="{ label: true }" />',
      '<ElForm v-bind="attrs" />',
      '<ElForm :[key]="value" />',
      '<ElForm v-pre status-icon />',
      '<component :is="current" status-icon />',
    ].map(tag => ({
      code: `<template>${tag}</template>`,
      options,
    })),
    {
      code: '<template><ElForm v-bind="attrs" /></template>',
      options: { ...options, unknownBindings: 'ignore' },
    },
    {
      code: '<template><ElForm v-bind="null" /></template>',
      options: { ...options, unknownBindings: 'report' },
    },
    { code: 'const statusIcon = true', filename: 'test.js', options },
    { code: 'const statusIcon: boolean = true', filename: 'test.ts', options },
  ],
  invalid: [
    {
      description: 'points at the known key even after an unknown spread',
      code: '<template><ElForm status-icon v-bind="attrs" /></template>',
      options,
      errors: [
        {
          messageId: 'restrictedProp',
          line: 1,
          column: 19,
          endColumn: 30,
          data: { component: 'ElForm', prop: 'status-icon', message: '' },
        },
      ],
      output: null,
    },
    ...[
      '<ElForm status-icon />',
      '<el-form :status-icon="false" />',
      '<ElForm :statusIcon="enabled" />',
      '<ElForm :statusIcon />',
      '<ElForm v-bind="{ statusIcon: true }" />',
      `<ElForm v-bind="{ 'status-icon': true }" />`,
      `<ElForm v-bind="{ ...{ ['statusIcon']: undefined } }" />`,
      '<ElForm v-bind="{ statusIcon, ...attrs }" />',
      '<ElForm v-model:status-icon="value" />',
      '<component is="ElForm" status-icon />',
    ].map(tag => ({
      code: `<template>${tag}</template>`,
      options,
      errors: ['restrictedProp' as const],
      output: null,
    })),
    {
      description: 'merges aliases and retains the first hint for each prop',
      code: '<template><ElForm v-bind="{ statusIcon: false }" label /></template>',
      options: {
        targets: [
          {
            components: ['el-form', 'Other'],
            props: ['statusIcon'],
            message: 'Remove the icon.',
          },
          { components: ['ElForm'], props: ['status-icon', 'label'] },
        ],
      },
      errors: [
        {
          messageId: 'restrictedProp',
          column: 29,
          endColumn: 39,
          data: {
            component: 'ElForm',
            prop: 'statusIcon',
            message: ' Remove the icon.',
          },
        },
        {
          messageId: 'restrictedProp',
          data: { component: 'ElForm', prop: 'label', message: '' },
        },
      ],
      output: null,
    },
    ...[
      'v-bind="attrs"',
      ':[key]="value"',
      'v-bind="{ ...attrs }"',
      ':status-icon.prop="true"',
    ].map(binding => ({
      code: `<template><ElForm ${binding} /></template>`,
      options: { ...options, unknownBindings: 'report' as const },
      errors: ['unverifiableRestrictedProp' as const],
      output: null,
    })),
    ...[true, false].map(typescript => ({
      code: `<script setup${typescript ? ' lang="ts"' : ''}>const enabled = false</script><template><ElForm :status-icon="enabled" /></template>`,
      languageOptions: typescript
        ? vueLanguageOptions
        : { parserOptions: { parser: null } },
      options,
      errors: ['restrictedProp' as const],
      output: null,
    })),
  ],
})

const tester = createRuleTester<unknown>({
  name: 'no-restricted-component-props',
  rule: noRestrictedComponentProps,
  languageOptions: vueLanguageOptions,
  defaultFilenames: { js: 'Test.vue' },
})

describe('no-restricted-component-props configuration', () => {
  it.each([
    { unknownBindings: 'allow' },
    { unknownValues: 'ignore' },
    { targets: null },
    { targets: [{}] },
    ...[
      { components: [], props: ['status-icon'] },
      { components: ['ElForm'], props: [] },
      { components: [''], props: ['status-icon'] },
      { components: ['ElForm'], props: [''] },
      { components: ['ElForm', 'ElForm'], props: ['status-icon'] },
      { components: ['ElForm'], props: ['status-icon', 'status-icon'] },
      { components: ['ElForm'], props: ['status-icon'], extra: true },
      { components: ['ElForm'], props: ['status-icon'], message: 1 },
      ...['class', 'style', 'key', 'ref', 'onClick', 'on-click', 'is'].map(
        prop => ({
          components: ['ElForm'],
          props: [prop],
        }),
      ),
    ].map(target => ({
      targets: [target],
    })),
  ])('rejects invalid options: %j', async invalidOptions => {
    await expect(
      tester.valid({ code: '<template />', options: invalidOptions }),
    ).rejects.toThrow()
  })
})
