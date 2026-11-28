import { readFileSync } from 'node:fs'
import { Linter } from 'eslint'
import { describe, expect, it } from 'vitest'
import { compile, createRenderer, defineComponent } from 'vue'
import plugin from '../../src/index.ts'
import { vueLanguageOptions } from '../helpers/rule-tester.ts'

/**
 * Mount the compiler's output with Vue's prop resolution, without a browser.
 */
function resolveRuntimeProps(
  template: string,
  state: Record<string, unknown> = {},
) {
  let received: Partial<
    Record<
      | 'count'
      | 'countModifiers'
      | 'modelModifiers'
      | 'disabled'
      | 'isReady'
      | 'fieldName'
      | 'count1'
      | 'value_',
      unknown
    >
  > = {}
  const AppCounter = defineComponent({
    props: {
      count: null,
      countModifiers: null,
      modelModifiers: null,
      disabled: Boolean,
      isReady: Boolean,
      fieldName: null,
      count1: null,
      value_: null,
    },
    setup(props) {
      received = { ...props }

      return () => null
    },
  })
  const renderer = createRenderer<object, object>({
    patchProp() {},
    insert() {},
    remove() {},
    createElement: () => ({}),
    createText: () => ({}),
    createComment: () => ({}),
    setText() {},
    setElementText() {},
    parentNode: () => null,
    nextSibling: () => null,
  })
  const app = renderer.createApp({
    components: { AppCounter },
    setup: () => state,
    render: compile(template),
  })

  app.mount({})
  app.unmount()

  return received
}

describe('component prop contracts with Vue compilation and runtime', () => {
  it.each(
    [
      'require-component-props',
      'component-prop-types',
      'component-prop-values',
    ].flatMap(name =>
      ['LF', 'CRLF'].map(lineEnding => ({
        name,
        lineEnding,
      })),
    ),
  )(
    'keeps $name documentation examples consistent with rendered diagnostics ($lineEnding)',
    ({ name, lineEnding }) => {
      const markdown = readFileSync(
        new URL(`../../docs/rules/${name}.md`, import.meta.url),
        'utf8',
      ).replace(/\r?\n/gu, () => (lineEnding === 'LF' ? '\n' : '\r\n'))
      const examples = [
        ...markdown.matchAll(
          /::: (correct|incorrect)\s+(?:<!-- eslint-skip -->\s+)?```vue(?: [^\r\n]*)?\r?\n([\s\S]*?)\r?\n```\s+:::/gu,
        ),
      ]

      expect(examples.length).toBeGreaterThan(0)
      const linter = new Linter()

      for (const example of examples) {
        const messages = linter.verify(
          example[2] ?? '',
          {
            files: ['**/*.vue'],
            languageOptions: vueLanguageOptions,
            plugins: { 'vue-perfectionist': plugin },
            rules: {
              'vue-perfectionist/component-prop-values': [
                'error',
                {
                  targets: [
                    {
                      components: ['AppStepCounter'],
                      props: { count: { multipleOf: 10 } },
                    },
                  ],
                  unknownValues: 'report',
                },
              ],
              'vue-perfectionist/require-component-props': [
                'error',
                { targets: [{ components: ['AppCounter'], props: ['count'] }] },
              ],
              'vue-perfectionist/component-prop-types': [
                'error',
                {
                  targets: [
                    { components: ['AppStepper'], props: { count: 'number' } },
                    {
                      components: ['AppButton'],
                      props: {
                        disabled: { type: 'boolean', booleanCasting: true },
                      },
                    },
                  ],
                },
              ],
            },
          },
          'Test.vue',
        )

        expect(messages.some(message => message.fatal)).toBe(false)
        expect(messages.length === 0).toBe(example[1] === 'correct')
      }
    },
  )
  it.each<[string, number | string, boolean?]>([
    ['count="wrong" v-bind="{ count: 1 }"', 1],
    ['v-bind="{ count: 1 }" count="wrong"', 'wrong'],
    ['v-bind="{ ...extra, count: 1 }"', 1],
    ['v-bind="{ count: 1, ...extra }"', 'wrong', true],
    [':count="1" v-bind="extra"', 'wrong', true],
    ['v-bind="extra" :count="1"', 1],
    ['count="wrong" :count="1"', 'wrong'],
    [':count="1" count="wrong"', 1],
    [':count="1" v-bind:count="\'wrong\'"', 1],
    [':count="1" title="counter" count="wrong"', 1],
    ['count="wrong" :[\'count\']="1"', 1],
    [':[\'count\']="1" count="wrong"', 'wrong'],
    [':count="1" :[key]="\'wrong\'" count="ignored"', 'wrong', true],
    ['count="wrong" v-bind="{ count: 1 }" :count="1"', 1],
    ['v-bind="{ count: 1 }" count="wrong" :count="1"', 'wrong'],
    [':count="1" v-bind="{}" count="wrong"', 'wrong'],
    ['count="wrong" v-bind="{}" :count="1"', 1],
    [':count="1" v-on="{}" count="wrong"', 'wrong'],
    ['count="wrong" v-on="{}" :count="1"', 1],
    [':count="1" @[event]="handler" count="wrong"', 'wrong'],
    ['count="wrong" @[event]="handler" :count="1"', 1],
    [':count="1" @click="handler" count="wrong"', 1],
    [':count="1" v-model:count="model"', 1],
    ['v-model:count="model" :count="1"', 'wrong', true],
  ])(
    'uses Vue merge order for %s',
    (attributes, expected, isUnknown = false) => {
      expect(
        resolveRuntimeProps(`<AppCounter ${attributes} />`, {
          extra: { count: 'wrong' },
          key: 'count',
          event: 'click',
          handler() {},
          model: 'wrong',
        }).count,
      ).toBe(expected)
      const linter = new Linter()
      const code = `<template><AppCounter ${attributes} /></template>`
      const result = linter.verifyAndFix(
        code,
        {
          files: ['**/*.vue'],
          languageOptions: vueLanguageOptions,
          plugins: { 'vue-perfectionist': plugin },
          rules: {
            'vue-perfectionist/component-prop-types': [
              'error',
              {
                targets: [
                  { components: ['AppCounter'], props: { count: 'number' } },
                ],
                unknownValues: 'report',
              },
            ],
            'vue-perfectionist/component-prop-values': [
              'error',
              {
                targets: [
                  {
                    components: ['AppCounter'],
                    props: { count: { enum: [1] } },
                  },
                ],
                unknownValues: 'report',
              },
            ],
          },
        },
        'Test.vue',
      )

      expect(result.messages.map(message => message.messageId)).toEqual(
        isUnknown
          ? ['unverifiablePropType', 'unverifiablePropValue']
          : expected === 1
            ? []
            : ['invalidPropType', 'invalidPropValue'],
      )
      expect(result.fixed).toBe(false)
      expect(result.output).toBe(code)
    },
  )

  it.each([
    {
      attributes:
        'v-bind="{ get before() { this.count = \'wrong\'; return 0 }, count: 1 }" title="counter"',
      expected: 'wrong',
      uncertainPresence: true,
      uncertainValue: true,
    },
    {
      attributes:
        'v-bind="{ get before() { delete this.count; return 0 }, count: 1 }" title="counter"',
      expected: undefined,
      uncertainPresence: true,
      uncertainValue: true,
    },
    {
      attributes:
        'v-bind="{ get before() { this.count = 1; return 0 }, count: \'wrong\' }" title="counter"',
      expected: 1,
      uncertainPresence: true,
      uncertainValue: true,
    },
    {
      attributes:
        'v-bind="{ count: 1, get 0() { this.count = \'wrong\'; return 0 } }" title="counter"',
      expected: 'wrong',
      uncertainPresence: true,
      uncertainValue: true,
    },
    {
      attributes:
        'v-bind="{ ...{ get before() { this.count = \'wrong\'; return 0 }, count: 1 } }"',
      expected: 'wrong',
      uncertainPresence: true,
      uncertainValue: true,
    },
    {
      attributes:
        ':count="1" v-bind="{ get before() { this.count = \'wrong\'; return 0 }, count: 1 }"',
      expected: 'wrong',
      uncertainPresence: false,
      uncertainValue: true,
    },
    {
      attributes:
        ':count="1" v-bind="{ get before() { delete this.count; return 0 }, count: 2 }"',
      expected: 1,
      uncertainPresence: false,
      uncertainValue: true,
    },
    {
      attributes:
        'v-bind="{ get before() { this.count = \'wrong\'; return 0 }, count: 2 }" :count="1"',
      expected: 1,
      uncertainPresence: false,
      uncertainValue: false,
    },
    {
      attributes:
        'v-bind="{ ...{ get before() { this.count = \'wrong\'; return 0 }, count: 2 }, count: 1 }"',
      expected: 1,
      uncertainPresence: false,
      uncertainValue: false,
    },
    {
      attributes: 'v-bind="{ get count() { return 1 } }"',
      expected: 1,
      uncertainPresence: false,
      uncertainValue: true,
    },
    {
      attributes: 'v-bind="{ set before(value) {}, count: 1 }"',
      expected: 1,
      uncertainPresence: false,
      uncertainValue: false,
    },
    {
      attributes: 'v-bind="{ before: { get value() { return 0 } }, count: 1 }"',
      expected: 1,
      uncertainPresence: false,
      uncertainValue: false,
    },
  ])(
    'keeps getter side effects conservative for $attributes',
    ({ attributes, expected, uncertainPresence, uncertainValue }) => {
      const template = `<AppCounter ${attributes} />`

      expect(resolveRuntimeProps(template).count).toBe(expected)
      const code = `<template>${template}</template>`
      const config: Linter.Config = {
        files: ['**/*.vue'],
        languageOptions: vueLanguageOptions,
        plugins: { vp: plugin },
        rules: {
          'vp/require-component-props': [
            'error',
            { targets: [{ components: ['AppCounter'], props: ['count'] }] },
          ],
          'vp/component-prop-types': [
            'error',
            {
              targets: [
                { components: ['AppCounter'], props: { count: 'number' } },
              ],
              unknownValues: 'report',
            },
          ],
          'vp/component-prop-values': [
            'error',
            {
              targets: [
                { components: ['AppCounter'], props: { count: { enum: [1] } } },
              ],
              unknownValues: 'report',
            },
          ],
          'vp/require-vue-generic': [
            'error',
            {
              targets: [
                {
                  components: ['AppCounter'],
                  ignoreWhen: [{ props: { count: { enum: [1] } } }],
                },
              ],
            },
          ],
        },
      }
      const linter = new Linter()
      const result = linter.verifyAndFix(code, config, 'Test.vue')

      expect(result.messages.map(message => message.messageId).sort()).toEqual(
        uncertainPresence
          ? ['missingVueGeneric', 'unverifiableRequiredProp']
          : uncertainValue
            ? [
                'missingVueGeneric',
                'unverifiablePropType',
                'unverifiablePropValue',
              ]
            : [],
      )
      expect(result.fixed).toBe(false)
      expect(result.output).toBe(code)
      expect(
        result.messages.every(message => !message.fix && !message.suggestions),
      ).toBe(true)
      expect(linter.verifyAndFix(result.output, config, 'Test.vue')).toEqual(
        result,
      )
    },
  )

  it.each([
    ['fieldName', 'field-name'],
    ['count1', 'count-1'],
    ['value_', 'value-_'],
  ] as const)(
    'keeps hidden aliases of %s uncertain after unknown writes',
    (prop, rawName) => {
      const attributes = [
        `${rawName}="old" v-bind="extra" :${rawName}="2"`,
        `v-bind="extra" :${rawName}="2"`,
        `v-bind="{ '${rawName}': 1, ...extra, '${rawName}': 2 }"`,
        `${rawName}="old" :[key]="'wrong'" v-on="{}" :${rawName}="2"`,
        `:[firstKey]="1" :[key]="'wrong'" :${rawName}="2"`,
      ]

      for (const bindings of attributes) {
        const template = `<AppCounter ${bindings} />`

        expect(
          resolveRuntimeProps(template, {
            extra: { [rawName]: 1, [prop]: 'wrong' },
            firstKey: rawName,
            key: prop,
          })[prop],
        ).toBe('wrong')
        const code = `<template>${template}</template>`
        const result = new Linter().verifyAndFix(
          code,
          {
            files: ['**/*.vue'],
            languageOptions: vueLanguageOptions,
            plugins: { vp: plugin },
            rules: {
              'vp/require-component-props': [
                'error',
                { targets: [{ components: ['AppCounter'], props: [prop] }] },
              ],
              'vp/component-prop-types': [
                'error',
                {
                  targets: [
                    { components: ['AppCounter'], props: { [prop]: 'number' } },
                  ],
                  unknownValues: 'report',
                },
              ],
              'vp/component-prop-values': [
                'error',
                {
                  targets: [
                    {
                      components: ['AppCounter'],
                      props: { [prop]: { enum: [2] } },
                    },
                  ],
                  unknownValues: 'report',
                },
              ],
              'vp/require-vue-generic': [
                'error',
                {
                  targets: [
                    {
                      components: ['AppCounter'],
                      ignoreWhen: [{ props: { [prop]: { enum: [2] } } }],
                    },
                  ],
                },
              ],
            },
          },
          'Test.vue',
        )

        expect(
          result.messages.map(message => message.messageId).sort(),
        ).toEqual([
          'missingVueGeneric',
          'unverifiablePropType',
          'unverifiablePropValue',
        ])
        expect(result.fixed).toBe(false)
        expect(result.output).toBe(code)
      }
    },
  )

  it.each([
    [
      'v-model.trim="model" modelModifiers="index"',
      'modelModifiers',
      { trim: true },
    ],
    ['modelModifiers="index" v-model.trim="model"', 'modelModifiers', 'index'],
    [
      'v-model:count.trim="model" countModifiers="index"',
      'countModifiers',
      { trim: true },
    ],
    [
      'countModifiers="index" v-model:count.trim="model"',
      'countModifiers',
      'index',
    ],
    [
      'v-bind="{ countModifiers: \'index\' }" v-model:count.trim="model"',
      'countModifiers',
      { trim: true },
    ],
    [
      'v-model:count.trim="model" v-bind="{ countModifiers: \'index\' }"',
      'countModifiers',
      'index',
    ],
    [
      'countModifiers="index" v-model:[\'count\'].trim="model"',
      'countModifiers',
      { trim: true },
    ],
    [
      'v-model:[\'count\'].trim="model" countModifiers="index"',
      'countModifiers',
      'index',
    ],
    [
      'v-model:count.prop.attr.camel="model" countModifiers="index"',
      'countModifiers',
      { prop: true, attr: true, camel: true },
    ],
    ['v-model:count="model" countModifiers="index"', 'countModifiers', 'index'],
  ] as const)(
    'matches generated modifier props and generic exemptions for %s',
    (attributes, prop, expected) => {
      expect(
        resolveRuntimeProps(`<AppCounter ${attributes} />`, { model: 1 })[prop],
      ).toEqual(expected)
      const code = `<template><AppCounter ${attributes} /></template>`
      const result = new Linter().verifyAndFix(
        code,
        {
          files: ['**/*.vue'],
          languageOptions: vueLanguageOptions,
          plugins: { vp: plugin },
          rules: {
            'vp/require-component-props': [
              'error',
              { targets: [{ components: ['AppCounter'], props: [prop] }] },
            ],
            'vp/component-prop-types': [
              'error',
              {
                targets: [
                  { components: ['AppCounter'], props: { [prop]: 'string' } },
                ],
              },
            ],
            'vp/component-prop-values': [
              'error',
              {
                targets: [
                  {
                    components: ['AppCounter'],
                    props: { [prop]: { enum: ['index'] } },
                  },
                ],
              },
            ],
            'vp/require-vue-generic': [
              'error',
              {
                targets: [
                  {
                    components: ['AppCounter'],
                    ignoreWhen: [{ props: { [prop]: { enum: ['index'] } } }],
                  },
                ],
                unknownValues: 'ignore',
              },
            ],
          },
        },
        'Test.vue',
      )

      expect(result.messages.map(message => message.messageId).sort()).toEqual(
        expected === 'index'
          ? []
          : ['invalidPropType', 'invalidPropValue', 'missingVueGeneric'],
      )
      expect(result.fixed).toBe(false)
      expect(result.output).toBe(code)
      expect(
        result.messages.every(message => !message.fix && !message.suggestions),
      ).toBe(true)
    },
  )

  it.each([
    ['disabled', 'disabled', true],
    ['disabled=""', 'disabled', true],
    ['disabled="disabled"', 'disabled', true],
    [':disabled="\'\'"', 'disabled', true],
    ['v-bind="{ disabled: \'disabled\' }"', 'disabled', true],
    [':disabled="false"', 'disabled', false],
    ['is-ready="is-ready"', 'isReady', true],
    ['disabled="wrong"', 'disabled', 'wrong'],
    ['is-ready="wrong"', 'isReady', 'wrong'],
  ] as const)(
    'matches Vue Boolean casting and plugin diagnostics for %s',
    (attributes, prop, expected) => {
      expect(resolveRuntimeProps(`<AppCounter ${attributes} />`)[prop]).toBe(
        expected,
      )
      const code = `<template><AppCounter ${attributes} /></template>`
      const result = new Linter().verifyAndFix(
        code,
        {
          files: ['**/*.vue'],
          languageOptions: vueLanguageOptions,
          plugins: { vp: plugin },
          rules: {
            'vp/component-prop-types': [
              'error',
              {
                targets: [
                  {
                    components: ['AppCounter'],
                    props: {
                      [prop]: { type: 'boolean', booleanCasting: true },
                    },
                  },
                ],
              },
            ],
          },
        },
        'Test.vue',
      )

      expect(result.messages.map(message => message.messageId)).toEqual(
        typeof expected === 'boolean' ? [] : ['invalidPropType'],
      )
      expect(result.fixed).toBe(false)
      expect(result.output).toBe(code)
    },
  )

  it('combines both rules under the public namespace without fixes', () => {
    const linter = new Linter()
    const config: Linter.Config = {
      files: ['**/*.vue'],
      languageOptions: vueLanguageOptions,
      plugins: { 'vue-perfectionist': plugin },
      rules: {
        'vue-perfectionist/require-component-props': [
          'error',
          {
            targets: [
              { components: ['AppCounter'], props: ['count', 'label'] },
            ],
          },
        ],
        'vue-perfectionist/component-prop-types': [
          'error',
          {
            targets: [
              {
                components: ['AppCounter'],
                props: { count: 'number', label: 'string' },
              },
            ],
          },
        ],
      },
    }
    const code = '<template><AppCounter count="20" /></template>'
    const result = linter.verifyAndFix(code, config, 'Test.vue')

    expect(
      result.messages.map(message => [message.ruleId, message.messageId]),
    ).toEqual([
      ['vue-perfectionist/require-component-props', 'missingProp'],
      ['vue-perfectionist/component-prop-types', 'invalidPropType'],
    ])
    expect(result.fixed).toBe(false)
    expect(result.output).toBe(code)
    expect(
      result.messages.every(message => !message.fix && !message.suggestions),
    ).toBe(true)
    expect(linter.verifyAndFix(result.output, config, 'Test.vue')).toEqual(
      result,
    )
  })
})
