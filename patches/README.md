# Dependency compatibility and security

## KaTeX renderer options

The Markdown linting toolchain reaches KaTeX through `micromark-extension-math`.
The workspace override uses 0.18.2 or newer for
[GHSA-238p-pmpm-9mq7](https://github.com/advisories/GHSA-238p-pmpm-9mq7),
which rejects inherited renderer settings that could otherwise bypass trust
restrictions after prototype pollution elsewhere. Remove this override once
the upstream toolchain requires a patched version.
