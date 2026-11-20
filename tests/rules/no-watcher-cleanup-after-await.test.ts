import { expect } from 'vitest'
import { noWatcherCleanupAfterAwait } from '../../src/rules/no-watcher-cleanup-after-await.ts'
import { run } from '../helpers/rule-tester.ts'
import type { NoWatcherCleanupAfterAwaitMessageId } from '../../src/types/index.ts'

const name = 'no-watcher-cleanup-after-await'
const imports = "import { onWatcherCleanup, watch, watchEffect } from 'vue'"
const cleanup = 'onWatcherCleanup(dispose)'
const late = `await load(); ${cleanup}`
const autoImportSettings = { 'vue-perfectionist': { autoImport: true } }
const sfc = (code: string) => `<script setup lang="ts">\n${code}\n</script>`
const effect = (body: string) =>
  `${imports}\nwatchEffect(async () => { ${body} })`

await run<never, NoWatcherCleanupAfterAwaitMessageId>({
  name,
  rule: noWatcherCleanupAfterAwait,
  defaultFilenames: { js: 'test.js' },
  onResult(testcase, result) {
    if (testcase.output === null) {
      expect(result.fixed).toBe(false)
      expect(result.output).toBe(testcase.code)
    }

    for (const message of result.messages) {
      expect(message.fix).toBeUndefined()
      expect(message.suggestions).toBeUndefined()
    }
  },
  valid: [
    ...(
      [
        ['registration before an await', `${cleanup}; await load()`],
        ['registration while evaluating the await operand', `await ${cleanup}`],
        [
          'a branch that can skip the await',
          `if (ready) await load(); ${cleanup}`,
        ],
        [
          'await in a separate branch',
          `if (ready) await load(); else ${cleanup}`,
        ],
        ['short-circuited await', `ready && await load(); ${cleanup}`],
        ['short-circuited assignment', `value ??= await load(); ${cleanup}`],
        [
          'short-circuited optional chain',
          `target?.update(await load()); ${cleanup}`,
        ],
        [
          'returning after the only await',
          `if (ready) { await load(); return }; ${cleanup}`,
        ],
        ['unreachable registration', `await load(); return; ${cleanup}`],
        [
          'await only in an inner function',
          `run(async () => { await load() }); ${cleanup}`,
        ],
        [
          'registration in a nested callback',
          `await load(); items.forEach(() => ${cleanup})`,
        ],
        [
          'registration in an instance field initializer',
          `await 0; class Resource { dispose = ${cleanup} }`,
        ],
        [
          'registration in a function declared in a static block',
          `await 0; class Resource { static { const register = () => ${cleanup} } }`,
        ],
        [
          'a static initializer can run before a conditional await',
          `if (ready) await 0; class Resource { static dispose = ${cleanup} }`,
        ],
        [
          'an unreachable registration in a static block',
          `await 0; class Resource { static { throw 0; ${cleanup} } }`,
        ],
        [
          'a throwing static block prevents later static initializers',
          `await 0; class Resource { static { throw 0 } static dispose = ${cleanup} }`,
        ],
        [
          'a failed heritage check can reach finally before computed class keys',
          `try { class Resource extends (0) { [await key()]() {} } } finally { ${cleanup} }`,
        ],
        [
          'registration before the loop update',
          `for (; ready; await load()) ${cleanup}`,
        ],
        [
          'possibly zero loop iterations',
          `while (ready) await load(); ${cleanup}`,
        ],
        [
          'continue skips the await',
          `do { if (ready) continue; await load() } while (${cleanup})`,
        ],
        [
          'continue to an outer loop label can skip the await',
          `outer: inner: do { if (ready) continue outer; await load() } while (${cleanup})`,
        ],
        [
          'break skips the await',
          `do { if (ready) break; await load() } while (again); ${cleanup}`,
        ],
        [
          'implicit await of for-await is outside the analysis',
          `for await (const item of items) onWatcherCleanup(item.dispose)`,
        ],
        [
          'the awaited destructuring key is evaluated after the initializer',
          `const { [await key()]: value } = ${cleanup}`,
        ],
        [
          'a catch block can resume after a synchronous exception',
          `try { await load() } catch {}; ${cleanup}`,
        ],
        [
          'a catch block can follow an exception while evaluating an await operand',
          `try { await (1n / 0n) } catch {}; ${cleanup}`,
        ],
        [
          'a different branch can throw synchronously after the first modeled throw site',
          `try { if (this) { await 0; load() } else { recover(); return } } catch { ${cleanup} }`,
        ],
        [
          'a bare return cannot enter an otherwise unreachable catch',
          `try { return } catch { ${late} }`,
        ],
        [
          'a non-throwing return cannot make the statement after catch reachable',
          `try { return 0 } catch { await 0 }; ${cleanup}`,
        ],
        [
          'non-throwing statements before a return cannot reach the catch',
          `try { const value = 0; if (true) return; } catch { ${late} }`,
        ],
        [
          'initializing a literal with plain values cannot reach catch',
          `await 0; try { const value = [{ count: 0, dispose: () => {} }] } catch { ${cleanup} }`,
        ],
        [
          'a nested catch in finally cannot turn a return into normal completion',
          `await 0; try { return } finally { try { throw 0 } catch {} }; ${cleanup}`,
        ],
        [
          'a finally block can follow an exception while evaluating an await operand',
          `try { await (1n / 0n) } finally { ${cleanup} }`,
        ],
        [
          'a finally block can follow a call that throws before suspension',
          `try { await load() } finally { ${cleanup} }`,
        ],
        [
          'a finally block can follow a throw while binding the catch parameter',
          `try { throw null } catch ({}) { await 0 } finally { ${cleanup} }`,
        ],
        [
          'a template substitution can throw before evaluating a later await',
          `try { \`\${{ toString() { throw 0 } }}\${await 0}\` } finally { ${
            cleanup
          } }`,
        ],
        [
          'an iterator can throw before a later await',
          `try { for (const value of 0) {}; await 0 } finally { ${cleanup} }`,
        ],
        [
          'enumerating a captured receiver can throw before a later await',
          `try { for (const key in this) {}; await 0 } finally { ${cleanup} }`,
        ],
        [
          'an outer catch can follow a synchronous throw through finally',
          `try { try { throw 0 } finally { if (ready) await 0 } } catch { ${cleanup} }`,
        ],
        [
          'an outer catch can catch the synchronous exception after finally',
          `try { try { await load() } finally {} } catch {}; ${cleanup}`,
        ],
        [
          'a break in finally can swallow a synchronous exception',
          `while (true) { try { await (1n / 0n) } finally { break } }; ${cleanup}`,
        ],
        [
          'a break can run finally without entering its conditional await',
          `while (true) { try { break } finally { if (ready) await load() } }; ${cleanup}`,
        ],
        [
          'a break can be overridden before finally reaches its await',
          `while (true) { try { break } finally { if (ready) break; await load() } }; ${cleanup}`,
        ],
        [
          'a break within finally can reach a synchronous registration there',
          `outer: { try { break outer } finally { if (ready) { while (true) { break } } else { await load() }; ${cleanup} } }`,
        ],
        [
          'a continue within finally can reach a synchronous registration there',
          `outer: { try { break outer } finally { if (ready) { do { continue } while (false) } else { await load() }; ${cleanup} } }`,
        ],
        [
          'a destructuring default can follow a value that bypasses the await',
          `let value; ([value = ${cleanup}] = (ready ? await load() : []))`,
        ],
        [
          'a nested binding computes its key after evaluating its default',
          `const [{ [await key()]: value } = ${cleanup}] = values`,
        ],
      ] as const
    ).map(([description, body]) => ({
      description,
      code: effect(body),
    })),
    {
      description:
        'allows the watcher-bound cleanup callback in both signatures',
      code: `${imports}
        watch(source, async (value, previous, onCleanup) => { await load(); onCleanup(dispose) })
        watchEffect(async onWatcherCleanup => { ${late} })`,
    },
    {
      description: 'keeps awaits outside the watcher from affecting it',
      code: `${imports}\nawait load(); watchEffect(async () => { ${cleanup}; await load() })`,
    },
    {
      description:
        'does not follow function references, watch sources, or debugging hooks',
      code: `${imports}
        const effect = async () => { ${late} }
        watchEffect(effect)
        watch(async () => { ${late} }, update)
        watchEffect(update, { onTrack: async () => { ${late} } })`,
    },
    {
      description: 'does not analyze arbitrary async code in setup',
      filename: 'setup.vue',
      code: sfc(`${imports}\n${late}`),
    },
    {
      description: 'does not treat local watcher shadows as Vue APIs',
      code: `${imports}\nfunction run(watchEffect) { watchEffect(async () => { ${late} }) }`,
    },
    {
      description: 'does not treat anything from another module as a Vue API',
      code: `import { watchEffect } from 'vue'
        import { onWatcherCleanup } from './custom.js'
        watchEffect(async () => { ${late} })`,
    },
    {
      description: 'does not promote type-only bindings to auto imports',
      filename: 'test.ts',
      settings: autoImportSettings,
      code: `import { type onWatcherCleanup, watchEffect } from 'vue'
        watchEffect(async () => { ${late} })`,
    },
    {
      description: 'requires opt-in for auto imports',
      code: `watchEffect(async () => { ${late} })`,
    },
    {
      description: 'does not guess call positions after a spread',
      code: `${imports}\nwatch(...sources, async () => { ${late} })`,
    },
    {
      description: 'skips optional calls and computed namespace members',
      code: `import * as Vue from 'vue'
        Vue.watchEffect?.(async () => { await load(); Vue.onWatcherCleanup(dispose) })
        Vue['watchEffect'](async () => { await load(); Vue.onWatcherCleanup(dispose) })
        Vue.watchEffect(async () => {
          await load()
          Vue.onWatcherCleanup?.(dispose)
          Vue['onWatcherCleanup'](dispose)
        })`,
    },
  ],
  invalid: [
    {
      description: 'reports the callee in a setup script',
      filename: 'setup.vue',
      code: sfc(
        `${imports}\n\nwatch(source, async id => {\n  await load(id)\n  ${cleanup}\n})`,
      ),
      errors: [
        { messageId: 'cleanupAfterAwait', line: 6, column: 3, endColumn: 19 },
      ],
      output: null,
    },
    {
      description: 'checks ordinary JavaScript SFC scripts with Espree',
      filename: 'ordinary.vue',
      languageOptions: { parserOptions: { parser: null } },
      code: `<script>\n${effect(late)}\n</script>`,
      errors: ['cleanupAfterAwait'],
      output: null,
    },
    {
      description:
        'recognizes aliased imports and type-wrapped inline function expressions',
      filename: 'test.ts',
      code: `import { onWatcherCleanup as register, watch as observe } from 'vue'
        observe(source, (async function () { await load(); register(dispose) }) as () => Promise<void>)`,
      errors: ['cleanupAfterAwait'],
      output: null,
    },
    ...['watchPostEffect', 'watchSyncEffect'].map(api => ({
      description: `recognizes the Vue namespace's ${api} callback`,
      code: `import * as Vue from 'vue'
        Vue.${api}(async () => { await load(); Vue.onWatcherCleanup(dispose) })`,
      errors: ['cleanupAfterAwait' as const],
      output: null,
    })),
    {
      description: 'recognizes explicitly enabled auto imports',
      code: `watchEffect(async () => { ${late} })`,
      settings: autoImportSettings,
      errors: ['cleanupAfterAwait'],
      output: null,
    },
    {
      description: 'reports expression-bodied callbacks in evaluation order',
      code: `${imports}\nwatchEffect(async () => (await load(), ${cleanup}))`,
      errors: ['cleanupAfterAwait'],
      output: null,
    },
    {
      description:
        'checks nested watchers independently and resumes the outer watcher',
      code: effect(`
        await load()
        watchEffect(async () => {
          ${cleanup}
          ${late}
        })
        ${cleanup}
      `),
      errors: ['cleanupAfterAwait', 'cleanupAfterAwait'],
      output: null,
    },
    ...(
      [
        [
          'both branches await',
          `if (ready) await load(); else await recover(); ${cleanup}`,
        ],
        [
          'only the branch containing the await reaches this registration',
          `if (ready) { ${late} }`,
        ],
        [
          'an early return removes the path that did not await',
          `if (!ready) return; ${late}`,
        ],
        ['await in a condition', `if (await ready()) ${cleanup}`],
        [
          'await in an argument before invoking cleanup',
          'onWatcherCleanup(await prepareCleanup())',
        ],
        [
          'a for-loop update follows the body',
          `for (; ready; ${cleanup}) await load()`,
        ],
        [
          'destructuring of the loop value follows the iterable expression',
          `for (const item of await load()) ${cleanup}`,
        ],
        [
          'a do-while body runs at least once',
          `do { await load() } while (ready); ${cleanup}`,
        ],
        [
          'every switch branch awaits',
          `switch (kind) { case 'first': await load(); break; default: await recover() }; ${cleanup}`,
        ],
        [
          'await before a try block cannot be skipped by the handler',
          `await load(); try { update() } finally { ${cleanup} }`,
        ],
        [
          'a non-throwing await in try must suspend before finally',
          `try { await 0 } finally { ${cleanup} }`,
        ],
        [
          'a non-throwing await in catch must suspend before finally',
          `try { throw 0 } catch { await 0 } finally { ${cleanup} }`,
        ],
        [
          'an outer catch runs after the inner finally suspends',
          `try { try { throw 0 } finally { await 0 } } catch { ${cleanup} }`,
        ],
        [
          'an implicit exception passes through the inner finally before reaching catch',
          `try { try { await (1n / 0n) } finally { await 0 } } catch { ${cleanup} }`,
        ],
        [
          'a nested catch rethrows after the protected code suspends',
          `try { try { await 0; throw 0 } catch { throw 1 } } catch { ${cleanup} }`,
        ],
        [
          'a static block executes at class definition time',
          `await 0; class Resource { static { ${cleanup} } }`,
        ],
        [
          'a static field initializer executes at class definition time',
          `await 0; class Resource { static dispose = ${cleanup} }`,
        ],
        [
          'a static field initializer follows later computed class keys',
          `class Resource { static dispose = ${cleanup}; [await key()]() {} }`,
        ],
        [
          'a static block follows later computed class keys',
          `class Resource { static { ${cleanup} } [await key()]() {} }`,
        ],
        [
          'computed class keys run before a static block throws',
          `class Resource { static { throw 0 } [(await 0, ${cleanup})]() {} }`,
        ],
        [
          'a static block throws after evaluating computed class keys',
          `try { class Resource { static { throw 0 } [await 0]() {} } } catch { ${cleanup} }`,
        ],
        [
          'a throw from static initialization reaches the enclosing catch',
          `await 0; try { class Resource { static { throw 0 } } } catch { ${cleanup} }`,
        ],
        [
          'an exception through finally cannot reach the next statement',
          `try { await load() } finally {}; ${cleanup}`,
        ],
        [
          'normal completion of try or catch still awaits before finally exits',
          `try { await load() } catch { await recover() } finally {}; ${cleanup}`,
        ],
        [
          'a nested catch preserves the normal path that awaited before finally',
          `try { if (ready) return; await 0 } finally { try { throw 0 } catch {} }; ${cleanup}`,
        ],
        [
          'an unmodeled exception cannot skip a preceding non-throwing await',
          `try { const value = await 0; 1n / 0n } catch {}; ${cleanup}`,
        ],
        [
          'a non-throwing await in try reaches cleanup only by normal completion',
          `try { await 0 } catch {}; ${cleanup}`,
        ],
        [
          'a nested catch for an unmodeled exception also preserves completion paths',
          `try { if (ready) return; await 0 } finally { try { await (1n / 0n) } catch {} }; ${cleanup}`,
        ],
        [
          'a break must run the finally block before leaving the loop',
          `while (true) { try { break } finally { await load() } }; ${cleanup}`,
        ],
        [
          'a continue must run finally before testing the loop condition',
          `do { try { continue } finally { await load() } } while (${cleanup})`,
        ],
        [
          'a continue to an outer loop label runs finally before testing the condition',
          `outer: inner: do { try { continue outer } finally { await load() } } while (${cleanup})`,
        ],
        [
          'a labeled break runs all intervening finalizers',
          `outer: { try { try { break outer } finally { update() } } finally { await load() } }; ${cleanup}`,
        ],
        [
          'finally can suspend before overriding the pending break',
          `while (true) { try { break } finally { await load(); break } }; ${cleanup}`,
        ],
        [
          'a break inside finally can still reach an await before the outer jump',
          `outer: { try { break outer } finally { while (true) { break }; await load() } }; ${cleanup}`,
        ],
        [
          'a break reaches cleanup inside finally only after suspension',
          `while (true) { try { break } finally { await load(); ${cleanup} } }`,
        ],
        [
          'a destructuring default runs after the awaited initializer',
          `const [value = ${cleanup}] = await load()`,
        ],
        [
          'a computed key in a destructuring assignment follows the awaited value',
          `let value; ({ [${cleanup}]: value } = await load())`,
        ],
        [
          'normal and handled exits both await',
          `try { await load() } catch { await recover() }; ${cleanup}`,
        ],
        [
          'a finally block with its own await',
          `try { update() } finally { ${late} }`,
        ],
      ] as const
    ).map(([description, body]) => ({
      description,
      code: effect(body),
      errors: ['cleanupAfterAwait' as const],
      output: null,
    })),
  ],
})
