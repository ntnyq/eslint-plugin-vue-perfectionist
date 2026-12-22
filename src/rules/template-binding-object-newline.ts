import { unwrapExpression } from '../utils/ast/expressions.ts'
import { createRule } from '../utils/create-rule.ts'
import {
  hasTemplateTokenStore,
  hasTemplateVisitor,
} from '../utils/vue/parser-services.ts'
import type { TSESTree } from '@typescript-eslint/utils'
import type { AST } from 'vue-eslint-parser'
import type {
  TemplateBindingObjectNewlineMessageId,
  TemplateBindingObjectNewlineOptions,
} from '../types/index.ts'

interface Gap {
  range: [number, number]
  line: number
  closing: boolean
}

interface Problem {
  node: Literal
  messageId: TemplateBindingObjectNewlineMessageId
  gaps: Gap[]
}

type ExpressionNode = AST.Node | TSESTree.Node
type Literal = Extract<
  ExpressionNode,
  { type: 'ObjectExpression' | 'ArrayExpression' }
>

export const templateBindingObjectNewline = createRule<
  [TemplateBindingObjectNewlineOptions],
  TemplateBindingObjectNewlineMessageId
>({
  name: 'template-binding-object-newline',
  meta: {
    type: 'layout',
    docs: {
      recommended: false,
      description:
        'require line breaks in object literals within Vue template bindings.',
    },
    fixable: 'whitespace',
    schema: [
      {
        type: 'object',
        properties: {
          attributes: {
            type: 'array',
            items: { type: 'string', minLength: 1 },
            uniqueItems: true,
            description: 'Check only these exact static binding names.',
          },
          minProperties: {
            type: 'integer',
            minimum: 1,
            description: 'Minimum number of properties including spreads.',
          },
          multilineArray: {
            type: 'boolean',
            description: 'Expand arrays containing matching objects.',
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{}],
    messages: {
      expectedMultilineObject:
        "Expected a multiline object in this '{{binding}}' binding.",
      expectedMultilineArray:
        'Expected a multiline array containing object literals.',
      expectedPropertyNewline:
        'Expected each object property to start on a new line.',
    },
  },
  defaultOptions: [{}],
  create(context, [{ attributes, minProperties = 1, multilineArray = true }]) {
    const source = context.sourceCode
    const services = source.parserServices

    if (!hasTemplateVisitor(services) || !hasTemplateTokenStore(services)) {
      return {}
    }

    const tokens = services.getTemplateBodyTokenStore()
    const newline = source.text.includes('\r\n') ? '\r\n' : '\n'

    function check(node: Literal, problems: Problem[]) {
      const open = tokens.getFirstToken(node)
      const close = tokens.getLastToken(node)

      if (!open || !close) {
        return
      }

      const gaps: Gap[] = []

      function requireBreak(
        left: AST.Token | null,
        right: AST.Token | null,
        closing = false,
      ) {
        if (left && right && left.loc.end.line === right.loc.start.line) {
          gaps.push({
            range: [left.range[1], right.range[0]],
            line: left.loc.end.line,
            closing,
          })
        }
      }

      requireBreak(open, tokens.getTokenAfter(open))
      requireBreak(tokens.getTokenBefore(close), close, true)
      const missingBoundary = gaps.length > 0
      const items =
        node.type === 'ObjectExpression' ? node.properties : node.elements

      for (const item of items.slice(1)) {
        if (!item) {
          continue
        }

        // Parentheses around array elements are outside their AST ranges.
        let before = tokens.getTokenBefore(item)

        while (before?.value === '(') {
          before = tokens.getTokenBefore(before)
        }

        // A leading comma already separates the two members across lines.
        if (
          before?.value === ',' &&
          tokens.getTokenBefore(before)?.loc.end.line === before.loc.start.line
        ) {
          requireBreak(before, tokens.getTokenAfter(before))
        }
      }

      if (!gaps.length) {
        return
      }

      problems.push({
        node,
        gaps,
        messageId:
          node.type === 'ArrayExpression'
            ? 'expectedMultilineArray'
            : missingBoundary
              ? 'expectedMultilineObject'
              : 'expectedPropertyNewline',
      })
    }

    // A new line in a parent array changes the base indent of nested literals.
    // Process openings and edits in source order, resetting at existing lines.
    function createEdits(problems: Problem[]) {
      const events = problems.flatMap(({ node, gaps }) => [
        { offset: node.range[0], line: node.loc.start.line, node, gap: null },
        ...gaps.map(gap => ({
          offset: gap.range[0],
          line: gap.line,
          node,
          gap,
        })),
      ])
      const indents = new Map<Literal, string>()
      const edits: { range: [number, number]; text: string }[] = []
      let line = 0
      let indent = ''

      // In "[{x}]", insert the break before recording the object's indent.
      events.sort(
        (a, b) => a.offset - b.offset || Number(!a.gap) - Number(!b.gap),
      )

      for (const event of events) {
        if (event.line !== line) {
          line = event.line
          indent = source.lines[line - 1]?.match(/^[ \t]*/u)?.[0] ?? ''
        }

        if (!event.gap) {
          indents.set(event.node, indent)
          continue
        }

        indent =
          (indents.get(event.node) ?? '') + (event.gap.closing ? '' : '  ')
        edits.push({ range: event.gap.range, text: newline + indent })
      }

      return edits
    }

    // Visit both branches even when the first already contains a match.
    function visit(value: ExpressionNode, problems: Problem[]): boolean {
      const node = unwrapExpression(value)

      switch (node.type) {
        case 'ObjectExpression':
          if (node.properties.length < minProperties) {
            return false
          }

          check(node, problems)

          return true
        case 'ArrayExpression': {
          let matched = false

          for (const element of node.elements) {
            if (
              element &&
              visit(
                element.type === 'SpreadElement' ? element.argument : element,
                problems,
              )
            ) {
              matched = true
            }
          }

          if (matched && multilineArray) {
            check(node, problems)
          }

          return matched
        }
        case 'ConditionalExpression':
        case 'LogicalExpression': {
          const conditional = node.type === 'ConditionalExpression'
          const left = visit(
            conditional ? node.consequent : node.left,
            problems,
          )
          const right = visit(
            conditional ? node.alternate : node.right,
            problems,
          )

          return left || right
        }
        default:
          return false
      }
    }

    return services.defineTemplateBodyVisitor({
      VAttribute(node) {
        if (
          !node.directive ||
          node.key.name.name !== 'bind' ||
          node.key.argument?.type !== 'VIdentifier' ||
          !node.value?.expression
        ) {
          return
        }

        const binding = node.key.argument.rawName

        if (attributes && !attributes.includes(binding)) {
          return
        }

        const problems: Problem[] = []

        visit(node.value.expression, problems)

        if (!problems.length) {
          return
        }

        const quote = source.text[node.value.range[0]]
        const safe =
          quote === '"' || quote === "'"
            ? problems.filter(problem =>
                problem.gaps.every(({ range }) =>
                  /^[ \t]*$/u.test(source.text.slice(...range)),
                ),
              )
            : []

        // ESLint merges a diagnostic's fixes into one range. A single fix per
        // binding prevents overlapping parent and child ranges across passes.
        for (const problem of problems) {
          context.report({
            loc: problem.node.loc,
            messageId: problem.messageId,
            data: { binding },
            fix:
              problem === safe.at(-1)
                ? fixer =>
                    createEdits(safe).map(edit =>
                      fixer.replaceTextRange(edit.range, edit.text),
                    )
                : null,
          })
        }
      },
    })
  },
})
