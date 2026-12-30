import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { parse } from 'yaml'
import pkg from '../../package.json' with { type: 'json' }

interface Job {
  permissions: Record<string, string>
  steps: { run?: string }[]
}

const workflow = parse(
  readFileSync(
    new URL('../../.github/workflows/release.yml', import.meta.url),
    'utf8',
  ),
) as { jobs: { release: Job; publish: Job } }

it('installs the locked changelog CLI before creating a GitHub release', () => {
  const { release } = workflow.jobs
  const commands = release.steps.map(step => step.run).filter(Boolean)

  expect(release.permissions).toEqual({ contents: 'write' })
  expect(pkg.devDependencies.changelogithub).toMatch(/^\d+\.\d+\.\d+$/u)
  expect(commands).toEqual([
    'pnpm install --frozen-lockfile',
    'pnpm exec changelogithub',
  ])
})

it('limits publishing permissions and pins npm before publishing', () => {
  const { publish } = workflow.jobs

  expect(publish.permissions).toEqual({ contents: 'read', 'id-token': 'write' })
  expect(publish.steps.map(step => step.run).filter(Boolean)).toEqual([
    'pnpm install --frozen-lockfile',
    expect.stringMatching(/^npm install -g npm@\d+\.\d+\.\d+$/u),
    'pnpm publish --no-git-checks',
  ])
})
