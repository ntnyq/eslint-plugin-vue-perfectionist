import { createRuleTester } from 'eslint-vitest-rule-tester'
import { expect, it } from 'vitest'
import { noDuplicateVIfKeys } from '../../src/rules/no-duplicate-v-if-keys.ts'
import { run, vueLanguageOptions } from '../helpers/rule-tester.ts'
import type { NoDuplicateVIfKeysMessageId } from '../../src/types/index.ts'

function branches(first: string, last: string, between = '') {
  return `<template><Foo v-if="a" ${first} />${between}<Bar v-else ${last} /></template>`
}

const duplicate = { messageId: 'duplicateKey', data: { line: 1 } } as const

await run<never, NoDuplicateVIfKeysMessageId>({
  name: 'no-duplicate-v-if-keys',
  rule: noDuplicateVIfKeys,
  onResult(testcase, result) {
    expect(result.fixed).toBe(false)
    expect(result.output).toBe(testcase.code)

    for (const message of result.messages) {
      expect(message.fix).toBeUndefined()
      expect(message.suggestions).toBeUndefined()
    }
  },
  valid: [
    ...[
      branches('', ''),
      branches('Key="x"', 'key="x"'),
      branches('KEY="x"', 'key="x"'),
      ...[':Key', 'v-bind:Key', ':key.prop', 'v-bind:key.attr', '.key'].map(
        name => branches(`${name}="id"`, ':key="id"'),
      ),
      branches(':key.attr="id" :key="other"', ':key="id"'),
      branches(':key="-1n"', ':key="-1"'),
      branches(':key="+id"', ':key="id"'),
      branches(':key="id as string"', ':key="id"'),
      branches('key="1"', ':key="1"'),
      branches('key="true"', ':key="true"'),
      branches(':key="1n"', ':key="1"'),
      branches(':key="item.id"', ':key="item?.id"'),
      branches(':key="item.id"', ':key="item[\'id\']"'),
      branches(':key="(a + b) * c"', ':key="a + b * c"'),
      branches(
        `:key="\`share-template-\${scannedBundle.code}\`"`,
        `:key="\`template-\${scannedBundle.code}\`"`,
      ),
      branches('v-bind="props"', 'v-bind="props"'),
      branches(':[name]="id"', ':[name]="id"'),
      branches(':key=""', ':key=""'),
      '<template><A v-if="a" :key="id" /><B v-if="b" :key="id" /></template>',
      '<template><A v-if="a" key="x" /><B v-else /><C v-else key="x" /></template>',
      '<template><A v-if="a" key="x"><B v-if="b" key="x" /></A><C v-else /></template>',
      '<template><template v-if="a"><Foo key="x" /></template><template v-else><Foo key="x" /></template></template>',
      ...[
        'text',
        '{{ value }}',
        '<hr />',
        '&nbsp;',
        '\u{A0}',
        '\u{2003}',
        '\u{3000}',
        '\u{FEFF}',
        '\v',
        ' \n&nbsp;\t',
      ].map(separator => branches('key="x"', 'key="x"', separator)),
    ].map(code => ({
      code,
    })),
    ...['test.js', 'test.ts'].map(filename => ({
      filename,
      code: 'const key = "x"',
    })),
  ],
  invalid: [
    ...[' ', '\t', '\n', '\f', '\r', '\r\n', '&#32;', '&#9;'].map(
      separator => ({
        description: `keeps branches adjacent across ${JSON.stringify(separator)}`,
        code: branches('key="x"', 'key="x"', separator),
        errors: [duplicate],
        output: null,
      }),
    ),
    {
      description: 'tracks two distinct keys after an unkeyed first branch',
      code: `<template>
  <A v-if="a" />
  <B v-else-if="b" key="x" />
  <C v-else-if="c" key="y" />
  <D v-else-if="d" key="x" />
  <E v-else key="y" />
</template>`,
      errors: [
        { messageId: 'duplicateKey', data: { line: 3 }, line: 5 },
        { messageId: 'duplicateKey', data: { line: 4 }, line: 6 },
      ],
      output: null,
    },
    {
      description:
        'points every duplicate to the first attribute across comments and whitespace',
      code: `<template>
  <A v-if="a" key="x" />
  <!-- next -->
  <B v-else-if="b" key="x" />
  <C v-else key="x" />
</template>`,
      errors: [
        {
          messageId: 'duplicateKey',
          data: { line: 2 },
          line: 4,
          column: 20,
          endColumn: 27,
        },
        {
          messageId: 'duplicateKey',
          data: { line: 2 },
          line: 5,
          column: 13,
          endColumn: 20,
        },
      ],
      output: null,
    },
    ...[
      branches('key="foo"', ':key="\'foo\'"'),
      branches('key="foo"', ':key="`foo`"'),
      branches('key=""', 'key=""'),
      branches(':key="1"', ':key="0x1"'),
      branches(':key="-0"', ':key="0"'),
      branches(':key="+1"', ':key="1"'),
      branches(':key="-0x1"', ':key="-1"'),
      branches(':key="-0x1n"', ':key="-1n"'),
      branches(':key="1 as const"', ':key="1"'),
      branches(':key="true satisfies boolean"', ':key="true"'),
      branches(':key="-(1 as number)"', ':key="-1 as const"'),
      branches('Key="other" key="x"', 'key="x"'),
      ...[':Key', ':key.attr', ':key.prop', '.key'].map(name =>
        branches(`${name}="other" :key="id"`, ':key="id"'),
      ),
      branches(':key="true"', ':key="true"'),
      branches(':key="null"', ':key="null"'),
      branches(':key="1n"', ':key="1n"'),
      branches(':key', ':key="key"'),
      branches(
        ':key="item.id"',
        'v-bind:key="(item /* id */ . id)"',
        '<Baz v-else-if="b" />',
      ),
      branches(':key="getKey()"', ':key="getKey()"'),
      branches(
        `:key="\`template-\${scannedBundle.code}\`"`,
        `:key="\`template-\${scannedBundle.code}\`"`,
      ),
      '<template><template v-if="a" :key="id"><Foo /></template><template v-else :key="id"><Bar /></template></template>',
      '<script setup lang="ts"></script><template><A v-if="a" :key="id as string" /><B v-else :key="id as string" /></template>',
    ].map(code => ({
      code,
      errors: [duplicate],
      output: null,
    })),
    {
      description:
        'tracks nested and outer chains independently with the JavaScript parser',
      languageOptions: { parserOptions: { parser: null } },
      code: `<template><A v-if="a" :key="id">
<B v-if="b" :key="id" /><C v-else :key="id" />
</A><D v-else :key="id" /></template>`,
      errors: [
        { messageId: 'duplicateKey', data: { line: 2 }, line: 2 },
        { ...duplicate, line: 3 },
      ],
      output: null,
    },
  ],
})

const tester = createRuleTester<unknown>({
  name: 'no-duplicate-v-if-keys',
  rule: noDuplicateVIfKeys,
  languageOptions: vueLanguageOptions,
})

it.each([{}, { checkDynamic: false }, true])(
  'rejects options: %j',
  async options => {
    await expect(tester.valid({ code: '', options })).rejects.toThrow()
  },
)
