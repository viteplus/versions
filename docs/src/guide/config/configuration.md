# Configuration Options

`versionsConfig` is the block `defineVersionedConfig` adds on top of a normal VitePress
configuration. It controls where your versioned content lives, which version is the stable one,
and how versions are labelled and switched.

```ts
// .vitepress/config.ts
import { defineVersionedConfig } from '@viteplus/versions';

export default defineVersionedConfig({
    title: 'My Documentation',
    versionsConfig: { // [!code focus]
        current: 'next', // [!code focus]
        latest: 'v2.x', // [!code focus]
        versions: { // [!code focus]
            'v1.x': { label: 'v1.x (LTS)' } // [!code focus]
        } // [!code focus]
    } // [!code focus]
});
```

## Options

| Option               | Type                                  | Purpose                                                   |
|----------------------|---------------------------------------|-----------------------------------------------------------|
| `current`            | `string`                              | Label of the version in `sources`                         |
| `latest`             | `string`                              | The stable version, the one readers open at the root URL  |
| `versions`           | `object`                              | Per-version settings: `label`, `path`, `hidden`           |
| `sources`            | `string`                              | Directory holding the current version's content           |
| `archive`            | `string`                              | Directory whose subfolders are archived versions          |
| `versionSwitcher`    | `object` or `false`                   | The version dropdown, `false` disables it                 |
| `hooks.rewritesHook` | `(source, version, locale) => string` | Maps a content file to its final URL                      |
| `canonical`          | `boolean`                             | Canonical links from other versions to the latest         |
| `noindex`            | `boolean`                             | Keeps every version but the latest out of search engines  |

Every option has a default, listed under [Defaults](#defaults).

## How versions map to URLs

Every version is a name and a folder, and every version is served under its name, the latest one included:

| Content                       | URL with `current: 'next'` and `latest: 'v2.x'` |
|-------------------------------|-------------------------------------------------|
| `archive/v2.x/guide.md`       | `/v2.x/guide`                                   |
| `src/guide.md`                | `/next/guide`                                   |
| `archive/v1.x/guide.md`       | `/v1.x/guide`                                   |
| (the root)                    | `/`, showing `/v2.x/` in the address bar        |

So a link to a page always names its version, and stays valid when a newer version becomes the latest one.
The root shows the latest version's home page, see [`latest`](#latest).

## Moving from v2

In v2 the current version was served at the root, so `/guide` showed the current guide. That breaks once the sources
hold a release that is not out yet: the unreleased docs would own `/guide`, and readers coming from search engines
and old links would land on them. Since v3 every version, the latest one included, is served under its name, and
[`latest`](#latest) says which one is stable.

An address that names no version, such as `/guide`, `/guide.html` or `/de/guide`, opens the same page of the latest
version, and the address bar moves to `/v2.x/guide`. The root, `/` and `/<locale>/`, opens the latest home page the same
way. An address whose page the latest version lacks still shows the not-found page.

VitePress publishes every page at exactly one path, so serving `/guide` as well as `/v2.x/guide` would build each page of
the latest version twice, and show it twice in the local search. Instead, the host serves `404.html` for `/guide`, as it
does for any address with no page, and a small script in that page opens the versioned page before the app starts.
Nothing is built twice. The host still answers `/guide` with status 404, so search
engines index only the versioned address.
See [Addresses Without a Version](../features/unversioned) for how it works and what the host needs.

What moves for you:

| Link                                          | In v3                                                                                                                    |
|-----------------------------------------------|--------------------------------------------------------------------------------------------------------------------------|
| Absolute links in markdown, such as `/guide/` | Rewritten to the version of the page, nothing to do                                                                      |
| Frontmatter links, such as `hero.actions`     | Rewritten to the version of the page, nothing to do                                                                      |
| Nav and sidebar links, such as `/guide/`      | Rewritten to the version of the page, nothing to do                                                                      |
| Links from outside the site, and bookmarks    | Open the latest version, the address moves to `/<latest>/guide/`                                                         |
| Links in your own Vue components              | Open the latest version with [`installVersionFallback`](../features/switchers#step-1b-catch-switches-onto-missing-pages) |
| A nav `activeMatch` such as `^/guide/`        | No longer matches, write `^/[^/]+/guide/`                                                                                |

## `current`

The label of the version that `sources` holds.

```ts
current: 'v2.0.x'  // or 'next', 'latest', ...
```

The pages of the sources are served under the label, so with `current: 'next'` the guide lives at `/next/guide`.
It is also the stable version unless [`latest`](#latest) names another one.
The label is a URL segment and a switcher entry, not a directory name, so nothing on disk has to match it.

## `latest`

The name of the stable version: the current label, or the name of an archive folder.
It is the version readers open at the root, and the switcher tags it `(latest)`.

```ts
versionsConfig: {
    current: 'next',  // src holds the docs of the coming release
    latest: 'v2.x'    // archive/v2.x is what readers get at /
}
```

Leave it out, or set it to `''`, to keep the current version as the stable one.
Set it to an archive folder while `sources` holds documentation for a release that is not out yet,
the way release branching works: the coming version is reviewed at `/next/`, and readers keep landing on the stable one.

### The root URL

The root of the site and of every locale opens the latest version's home page,
and the address changes to `/v2.x/` before the page starts, without a redirect or a reload.
This works on `vitepress dev` and on any static host, since the build copies that home page to the root `index.html`.
A page that the site already publishes at the root is kept.

## `versions`

Settings for individual versions, keyed by version name.

```ts
versions: {
    'v1.x': { label: 'v1.x (LTS)' },
    'v0.x': { path: 'legacy/v0', label: 'v0.x (EOL)' }
}
```

### `label`

The text the version switchers show for the version. The URL keeps the version name,
so changing a label never moves a page.

### `path`

The folder that holds the version's pages, relative to the docs root. Use it for a version that lives outside `archive`,
for example a worktree of a release branch checked out inside `docs/`.

```text
docs/
├── src/          → /next/
├── archive/
│   └── v1.x/     → /v1.x/
└── legacy/
    └── v0/       → /v0.x/   (versions: { 'v0.x': { path: 'legacy/v0' } })
```

VitePress builds only the files inside the docs root, so the folder has to exist inside it.
It also has to be a folder of its own: a `path` inside `sources` or an archive folder would hand its pages to both versions.
A `path` on the current version is rejected, since [`sources`](#sources) already places it.

### `hidden`

Leaves the version out of both version switchers and out of [`versions.json`](#version-manifest).
The version is still built and served at `/<name>/`, so links and bookmarks to it keep working.

```ts
versions: {
    'v0.x': { hidden: true } // [!code focus]
}
```

On a page of a hidden version, the switcher still shows it as the active version.
The [`latest`](#latest) version is always listed, so `hidden` has no effect on it.

### Version manifest

The build writes `versions.json` at the root of the output, so a tool outside the site,
such as a version badge or another site, can read the versions without parsing pages:

```json
{ "latest": "v2.x", "versions": [ { "name": "v2.x", "label": "v2.x" }, { "name": "v1.x", "label": "v1.x (LTS)" } ] }
```

It lists the versions in switcher order, newest first, and leaves out the hidden ones.

## Errors that stop the build

A version setup that would publish the wrong pages fails while the configuration loads, with a message that names the problem:

| Message                                                    | Cause                                                                          |
|------------------------------------------------------------|--------------------------------------------------------------------------------|
| `Version v2.x is published from both src and archive/v2.x` | Two versions share a name, such as an archive folder named after `current`     |
| `Version v3.x is neither the current version nor ...`      | `latest`, or a key of `versions`, names no version                             |
| `Path ../v0 of version v0.x has to be an existing folder`  | A `path` is missing, or lies outside the docs root                             |
| `Version v0.x in src/legacy overlaps version next in src`  | A `path` lies inside the folder of another version, or holds one               |
| `rewritesHook has to keep de/v2.x/ at the front of ...`    | The [`rewritesHook`](./rewrites#the-hook) moves or drops the locale or version |

## `sources`

The directory holding the current version's content, relative to the docs root.

```ts
sources: 'src'  // or 'latest', 'content', ...
```

```text
docs/
└── src/          ← sources
    ├── index.md
    └── guide/
```

## `archive`

The directory whose subfolders are treated as archived versions. Each subfolder name becomes
that version's name: its URL prefix and its key in the per-version [`nav`](../features/navigation) and
[`sidebar`](./sidebar) maps.

```ts
archive: 'archive'  // or 'versions', 'old', ...
```

```text
docs/
└── archive/      ← archive
    ├── v1.0.x/   → /v1.0.x/
    └── v1.5.x/   → /v1.5.x/
```

The directory is created for you, with a `.gitkeep`, if it does not exist.

::: info 🧊 Archive from the command line
`npx viteplus-versions archive <name>` from [versions-cli](https://viteplus.github.io/versions-cli/v1.0.x/guide.html)
copies the sources into a new subfolder of this directory. Pass `--archive` when you renamed it.
See [Command Line](../features/cli).
:::

::: tip Directory names never reach the URL
`sources` and `archive` are filesystem locations only. With `sources: 'content'` the current version
is still served under its `current` label.
:::

The version switcher builds its list from `current`, the `archive` subfolders, and the versions with a `path`,
so adding a version needs no further configuration.

## `hooks`

See [URL Path Rewrites](./rewrites) for customizing how content files map to URLs.

## `versionSwitcher`

See [Version Switcher](../features/switchers) for the dropdown and the `VersionSwitcher`
component.

## `canonical`

Every version publishes its own copy of most pages, so search engines see the same page many times and may rank an
old copy above the latest one. With `canonical: true`, the default, the build adds a canonical link to every page
outside the latest version that the latest version also publishes:

```html
<!-- in the head of /v1.x/guide.html, with latest: 'v2.x' -->
<link rel="canonical" href="https://example.com/v2.x/guide.html">
```

- The link starts with `sitemap.hostname` when the site sets one, and with the site base otherwise.
  As in the sitemap of VitePress, a site served below a base puts the base in the hostname,
  such as `https://example.github.io/docs/`, and the link adds nothing to it.
- A page that the latest version does not publish gets no link, so it stays indexed on its own.
- The pages of the latest version get no link either.

Set `canonical: false` when the site writes canonical links of its own.

## `noindex`

Some sites want only the latest version in search results. With `noindex: true`, every page outside the latest
version gets a robots meta, and the sitemap leaves it out:

```html
<!-- in the head of /v1.x/guide.html, with latest: 'v2.x' -->
<meta name="robots" content="noindex">
```

Those pages get no canonical link then, since search engines read a canonical link on a page they must not index as
a contradiction. Readers still open every version, and the switchers still list it.
The sitemap filter runs before a `sitemap.transformItems` hook of your own. `noindex` is `false` by default.

## Search

Local search already stays inside the version of the page: every version is a VitePress locale,
and VitePress builds one search index per locale.

Algolia keeps one index for the whole site, so the plugin passes the version on to it:

- Every page carries `<meta name="docsearch:version" content="v1.x">`.
- Every version gets a `search.options.locales` entry whose `facetFilters` add `version:<name>`, on top of the
  `searchParameters` and the per-locale settings you configured.

Configure the DocSearch crawler to read that meta into a `version` attribute and to declare `version` as a facet,
or the filtered searches return nothing.

## Defaults

Anything you omit falls back to:

```ts
const defaultConfiguration = {
    versionsConfig: {
        current: 'latest',
        latest: '',
        sources: 'src',
        archive: 'archive',
        versions: {},
        hooks: {
            rewritesHook: rewritesHook
        },
        versionSwitcher: {
            text: 'Switch Version',
            includeCurrentVersion: true
        },
        canonical: true,
        noindex: false
    }
};
```

## See also

- [Getting Started](../)
- [URL Path Rewrites](./rewrites)
- [Sidebar](./sidebar)
- [Version Switcher](../features/switchers)
- [Version Banner](../features/banner)
- [Release Notes](../../release)
