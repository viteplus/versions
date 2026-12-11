# Command Line

[@viteplus/versions-cli](https://viteplus.github.io/versions-cli/v1.0.x/guide.html) is the command line companion
of this plugin. It freezes a release line, lists every version, and removes an archived one,
so archiving a version takes one command instead of copying folders by hand.

## Installation

::: code-group

```bash [pnpm]
pnpm add -D @viteplus/versions-cli
```

```bash [npm]
npm install -D @viteplus/versions-cli
```

:::

It needs Node.js 20 or later and `@viteplus/versions` 3.0 or later.
Run it from the folder that `vitepress build docs` runs from, or pass `--root`.

## Commands

| Command                            | What it does                                                          |
|------------------------------------|-----------------------------------------------------------------------|
| `viteplus-versions list`           | Lists every version with its label, its role, and its folder          |
| `viteplus-versions archive <name>` | Copies the sources as git last committed them into `archive/<name>`   |
| `viteplus-versions remove <name>`  | Reports the archive folder that would go, and deletes it with `--yes` |

```text
$ npx viteplus-versions list
v3.2.x              current, latest  src
v3.1.x                               archive/v3.1.x
v1.x    v1.x (LTS)                   archive/v1.x
v0.x                hidden           legacy/v0
```

The CLI loads your `defineVersionedConfig` through VitePress, so it sees the same versions,
[labels](../config/configuration#label), [hidden versions](../config/configuration#hidden),
and folders as your build, including a version with its own [`path`](../config/configuration#path).

## Archiving a release

Freezing the current line, such as `v3.2.x` before work on `v3.3.x` starts, takes these steps:

1. Commit the docs of the line, since `archive` copies what git last committed and leaves uncommitted edits out.
2. Run `npx viteplus-versions archive v3.2.x`. It copies `docs/src` into `docs/archive/v3.2.x`,
   and lists any relative link that would leave the frozen copy and point at another version.
3. Set [`current`](../config/configuration#current) to the next line, such as `v3.3.x`.
   The build fails until you do, since two versions would share the name `v3.2.x`.
4. If [`nav`](./navigation) or [`sidebar`](../config/sidebar) is keyed by version, add a `v3.2.x` key with the tree
   of the archived line.
5. Run `vitepress build` to check for dead links, then commit `docs/archive/v3.2.x`.

The CLI prints steps 3 to 5 after it archives, and it never rewrites your config.

::: tip 🗄️ Release branching
When [`current`](../config/configuration#current) is a name such as `next`, archive the stable line under its own
name, and point [`latest`](../config/configuration#latest) at it.
:::

## Removing a version

`npx viteplus-versions remove v1.0.x` only reports the folder that would go. Add `--yes` to delete it.
Only a folder directly inside [`archive`](../config/configuration#archive) goes:
the current version, the latest one, and a version with its own `path` are refused.
Links that still name `/v1.0.x/` fail the next build as dead links, so none of them go unnoticed.

To keep a version online but out of the switchers instead, mark it [`hidden`](../config/configuration#hidden).

## See also

- [versions-cli guide](https://viteplus.github.io/versions-cli/v1.0.x/guide.html) - every command and option
- [Configuration Options](../config/configuration) - `current`, `latest`, `archive`, and `versions`
- [Project Structure](../#project-structure) - where the sources and the archive live
