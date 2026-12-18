# Version Banner

A reader who lands on an old page from a search result cannot tell that newer docs exist. The `VersionBanner`
component shows a full-width bar on every page outside the [`latest`](../config/configuration#latest) version, with a link to
the same page in the latest version.

## Adding the Banner

Place the component in the `layout-top` slot of the default layout:

```ts
// docs/.vitepress/theme/index.ts
import { h } from 'vue';
import DefaultTheme from 'vitepress/theme';
import VersionBanner from '@viteplus/versions/components/version-banner.component.vue'; // [!code focus]

export default {
    extends: DefaultTheme,
    Layout: () => h(DefaultTheme.Layout, null, {
        'layout-top': () => h(VersionBanner) // [!code focus]
    })
};
```

| On                  | The banner reads                                                                  |
|---------------------|-----------------------------------------------------------------------------------|
| `/v2.x/guide`       | Nothing, v2.x is the latest version                                               |
| `/v1.x/guide`       | You are reading the documentation of v1.x, which is no longer the latest version. |
| `/next/guide`       | You are reading the documentation of next, which is not released yet.             |

The link opens the same page in the latest version, or the home page of the latest version when it has no such page,
in the same way that the [`VersionSwitcher`](./switchers#advanced-component-method) picks its links.

## Changing the Text

Pass `text`, `prereleaseText`, and `linkText` as props to change or translate the texts. `{version}` stands for the
label of the page's version and `{latest}` for the label of the latest one:

```ts
h(VersionBanner, {
    text: 'Sie lesen die Dokumentation von {version}.', // [!code focus]
    prereleaseText: '{version} ist noch nicht erschienen.', // [!code focus]
    linkText: 'Zu {latest}' // [!code focus]
})
```

## Where the Banner Sits

On a wide screen the bar sits fixed directly under the navbar and spans the whole width, sidebar included.
On a narrow screen the navbar scrolls away, so the bar stays fixed at the top of the screen instead.
The banner sets `--vp-layout-top-height` to its own height while it shows,
and the default theme moves the content, the sidebar, and the outline down by that much, so nothing hides behind it.
On a page of the latest version the banner renders nothing and the layout stays as it is.

It takes its colors from the `warning` tokens of the default theme, so it follows the light and dark mode of your site.
A long text is cut off with an ellipsis on a narrow screen, and the link always stays visible.

## Building Your Own

The banner is built on `useVersion`, which any theme component can call from its setup function:

```ts
import { useVersion } from '@viteplus/versions/version';

const { version, latest, isLatest, isPrerelease, label, link } = useVersion();
```

| Binding         | Value on `/v1.x/guide`, with `latest: 'v2.x'`                     |
|-----------------|-------------------------------------------------------------------|
| `version`       | `'v1.x'`                                                          |
| `latest`        | `'v2.x'`                                                          |
| `isLatest`      | `false`                                                           |
| `isPrerelease`  | `false`, it is `true` for a newer version                         |
| `label('v1.x')` | The [`label`](../config/configuration#label) of v1.x, or `'v1.x'` |
| `link('v2.x')`  | `'/v2.x/guide.md'`, the same page in v2.x                         |

`version`, `latest`, `isLatest`, and `isPrerelease` are computed refs that follow the page as the reader navigates.

::: tip 🔎 Search engines
The banner helps readers. To also keep search engines from ranking old copies above the latest one, keep the default
[`canonical`](../config/configuration#canonical) option on.
:::

## See also

- [Version Switcher](./switchers)
- [Addresses Without a Version](./unversioned)
- [Configuration Options](../config/configuration)
