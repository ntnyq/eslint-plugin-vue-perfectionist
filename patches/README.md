# Dependency compatibility and security

## KaTeX renderer options

The Markdown linting toolchain reaches KaTeX through `micromark-extension-math`.
The workspace override uses 0.18.2 or newer for
[GHSA-238p-pmpm-9mq7](https://github.com/advisories/GHSA-238p-pmpm-9mq7),
which rejects inherited renderer settings that could otherwise bypass trust
restrictions after prototype pollution elsewhere. Remove this override once
the upstream toolchain requires a patched version.

## FloatingVue compatibility

`@shikijs/vitepress-twoslash@4.6.1` patches the mounted `VMenu` instance through
its `popper` ref instead of accessing `VMenu.components.Popper.extends.methods`.
This supports FloatingVue 5.4, so the previous 5.2.2 override is no longer needed.
Verify both a clean console and working hover tooltips when upgrading.
