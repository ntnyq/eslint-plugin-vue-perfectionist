import { createRuleTester } from 'eslint-vitest-rule-tester'
import { expect, it } from 'vitest'
import { templateBindingObjectNewline } from '../../src/rules/template-binding-object-newline.ts'
import { run, vueLanguageOptions } from '../helpers/rule-tester.ts'
import type {
  TemplateBindingObjectNewlineMessageId,
  TemplateBindingObjectNewlineOptions,
} from '../../src/types/index.ts'

const sfc = (value: string, key = ':class') =>
  `<template><X ${key}="${value}" /></template>`
const object = 'expectedMultilineObject' as const
const array = 'expectedMultilineArray' as const
const name = 'template-binding-object-newline'
const rule = templateBindingObjectNewline

await run<
  TemplateBindingObjectNewlineOptions,
  TemplateBindingObjectNewlineMessageId
>({
  name,
  rule,
  onResult(testcase, result) {
    if (testcase.type === 'invalid' && testcase.output === null) {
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
      '{}',
      '{\n  active\n  , disabled\n}',
      '[\n  (base)\n  , ({\n    active\n  })\n]',
      '[...getClasses({ active })]',
      '{\n  ...{ active }\n}',
      'classes',
      "['foo', 'bar']",
      'getClass({ active })',
      '() => ({ active })',
      '{ active } ? a : b',
      '{\n  options: { x },\n}',
      '[\nbase,\n{\nx\n},\n]',
    ].map(value => ({
      code: sfc(value),
    })),
    ...['class', 'v-bind', ':[key]', '@click', 'v-if'].map(key => ({
      code: sfc('{ x }', key),
    })),
    {
      code: '<template>{{ { x } }}</template><script setup>const a = { x }</script>',
    },
    ...['test.js', 'test.ts'].map(filename => ({
      filename,
      code: 'const a = { x }',
    })),
    {
      code: sfc('{ x }', ':options'),
      options: { attributes: ['class', 'style'] },
    },
    { code: sfc('{ x }'), options: { attributes: [] } },
    { code: sfc('[...[{ x }]]'), options: { minProperties: 2 } },
    { code: sfc('[{ x }]'), options: { minProperties: 2 } },
    { code: sfc('[base, {\n  x\n}]'), options: { multilineArray: false } },
  ],
  invalid: [
    {
      description: 'expands only matching arrays in a conditional spread',
      code: sfc('[...(ok ? [{ x }] : [])]'),
      errors: [array, array, object],
      output: sfc('[\n  ...(ok ? [\n    {\n      x\n    }\n  ] : [])\n]'),
    },
    {
      description: 'expands a spread array and its containing array',
      code: sfc('[...[{ active }]]'),
      errors: [array, array, object],
      output: sfc('[\n  ...[\n    {\n      active\n    }\n  ]\n]'),
    },
    {
      description:
        'follows conditional array spreads without forcing array layout',
      code: sfc('[...(ok ? [{ x }] : [{ y }])]'),
      options: { multilineArray: false },
      errors: [object, object],
      output: sfc('[...(ok ? [{\n  x\n}] : [{\n  y\n}])]'),
    },
    {
      description:
        'keeps existing indentation when expanding a partially wrapped array',
      code: sfc('[\n    { x }, { y }\n]'),
      errors: [array, object, object],
      output: sfc('[\n    {\n      x\n    },\n  {\n    y\n  }\n]'),
    },
    {
      code: sfc('{ selected: active === tab.key }'),
      languageOptions: { parserOptions: { parser: null } },
      errors: [
        { messageId: object, data: { binding: 'class' }, line: 1, column: 22 },
      ],
      output: sfc('{\n  selected: active === tab.key\n}'),
    },
    {
      code: sfc('{ ...styles, [key]: value, }', 'v-bind:style'),
      options: { attributes: ['class', 'style'], minProperties: 2 },
      errors: [object],
      output: sfc('{\n  ...styles,\n  [key]: value,\n}', 'v-bind:style'),
    },
    {
      code: sfc('{\n  x, y\n}', ':options'),
      errors: ['expectedPropertyNewline'],
      output: sfc('{\n  x,\n  y\n}', ':options'),
    },
    {
      code: sfc('[base, [({ x }), other],]'),
      errors: [array, array, object],
      output: sfc(
        '[\n  base,\n  [\n    ({\n      x\n    }),\n    other\n  ],\n]',
      ),
    },
    {
      code: sfc('[base, {\nx\n}]'),
      errors: [array],
      output: sfc('[\n  base,\n  {\nx\n}\n]'),
    },
    {
      code: sfc('[ok && { x }, enabled ? { y } : { z }]'),
      options: { multilineArray: false },
      errors: [object, object, object],
      output: sfc('[ok && {\n  x\n}, enabled ? {\n  y\n} : {\n  z\n}]'),
    },
    {
      code: sfc('({ x } as const)', ':myProp'),
      options: { attributes: ['myProp'] },
      errors: [object],
      output: sfc('({\n  x\n} as const)', ':myProp'),
    },
    {
      code: '<template>\r\n  <X :style="{ color, // keep\r\n    size }" />\r\n</template>',
      errors: [object],
      output:
        '<template>\r\n  <X :style="{\r\n    color, // keep\r\n    size\r\n  }" />\r\n</template>',
    },
    ...[
      sfc('{ /* keep */ x }'),
      sfc('{ x, /* keep */ y }'),
      '<template><X :class={x} /></template>',
    ].map(code => ({
      code,
      errors: [object],
      output: null,
    })),
  ],
})

const tester = createRuleTester<unknown>({
  name,
  rule,
  languageOptions: vueLanguageOptions,
})

it.each([
  null,
  { unknown: true },
  { attributes: 'class' },
  { attributes: [''] },
  { attributes: ['class', 'class'] },
  { attributes: [1] },
  { minProperties: 0 },
  { minProperties: 1.5 },
  { multilineArray: 1 },
])('rejects invalid options: %j', async options => {
  await expect(tester.valid({ code: '', options })).rejects.toThrow()
})
