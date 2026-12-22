import { pluginVue } from '@ntnyq/eslint-config'
import { Linter } from 'eslint'
import { format } from 'oxfmt'
import { assert, expect, it } from 'vitest'
import plugin from '../../src/index.ts'
import { vueLanguageOptions } from '../helpers/rule-tester.ts'
import type { TemplateBindingObjectNewlineOptions } from '../../src/index.ts'

const linter = new Linter()

it('keeps expanded bindings stable before and after Oxfmt', async () => {
  const options: TemplateBindingObjectNewlineOptions = {
    attributes: ['class', 'style'],
  }
  const config: Linter.Config = {
    files: ['**/*.vue'],
    languageOptions: vueLanguageOptions,
    plugins: { vp: plugin },
    rules: { 'vp/template-binding-object-newline': ['error', options] },
  }
  const fix = (code: string) => linter.verifyAndFix(code, config, 'Test.vue')
  const fixed = fix(
    '<template><X :class="[base, { active }]" :options="{ x }" /></template>',
  )

  expect(fixed.fixed).toBe(true)
  expect(fixed.output).toContain(':options="{ x }"')
  expect(fixed.messages).toEqual([])
  const formatted = await format('Test.vue', fixed.output)

  expect(formatted.errors).toEqual([])

  for (const output of [fixed.output, formatted.code]) {
    expect(fix(output)).toEqual({ fixed: false, output, messages: [] })
  }
})

it('converges with vue/comma-style in comma-first mode', () => {
  const config: Linter.Config = {
    files: ['**/*.vue'],
    languageOptions: vueLanguageOptions,
    plugins: { vp: plugin, vue: pluginVue },
    rules: {
      'vp/template-binding-object-newline': 'error',
      'vue/comma-style': ['error', 'first'],
    },
  }
  const fix = (code: string) => linter.verifyAndFix(code, config, 'Test.vue')
  const fixed = fix(
    '<template><X :class="[base, { active, disabled }]" /></template>',
  )

  expect(fixed.messages).toEqual([])
  expect(fixed.output).toMatch(/\n +, *\{/u)
  expect(fixed.output).toMatch(/\n +, *disabled/u)
  expect(fix(fixed.output)).toEqual({ ...fixed, fixed: false })
})

const defaultConfig: Linter.Config = {
  files: ['**/*.vue'],
  languageOptions: vueLanguageOptions,
  plugins: { vp: plugin },
  rules: { 'vp/template-binding-object-newline': 'error' },
}

it('expands deeply nested arrays in one ESLint fix pass', () => {
  const depth = 12
  const code = `<template><X :class="${'['.repeat(depth)}{x}${']'.repeat(
    depth,
  )}" /></template>`
  const fixes = linter
    .verify(code, defaultConfig, 'Test.vue')
    .flatMap(message => message.fix ?? [])

  expect(fixes).toHaveLength(1)
  const [fix] = fixes

  assert.isDefined(fix)
  const output =
    code.slice(0, fix.range[0]) + fix.text + code.slice(fix.range[1])

  expect(output).toContain(`\n${'  '.repeat(depth + 1)}x\n`)
  expect(linter.verifyAndFix(output, defaultConfig, 'Test.vue')).toEqual({
    fixed: false,
    messages: [],
    output,
  })
})

it('preserves report-only comments when fixing other gaps in the binding', () => {
  const fixed = linter.verifyAndFix(
    '<template><X :class="[{ /* keep */ a }, { b }]" /></template>',
    defaultConfig,
    'Test.vue',
  )

  expect(fixed.output).toBe(
    '<template><X :class="[\n  { /* keep */ a },\n  {\n    b\n  }\n]" /></template>',
  )
  expect(fixed.messages).toHaveLength(1)
  expect(fixed.messages[0]?.messageId).toBe('expectedMultilineObject')
  expect(fixed.messages[0]?.fix).toBeUndefined()
  expect(linter.verifyAndFix(fixed.output, defaultConfig, 'Test.vue')).toEqual({
    ...fixed,
    fixed: false,
  })
})
