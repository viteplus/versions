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

| On            | The banner reads                                                                                   |
|---------------|----------------------------------------------------------------------------------------------------|
| `/v2.x/guide` | Nothing, v2.x is the latest version                                                                |
| `/v1.x/guide` | You are reading the documentation of v1.x, which is no longer the latest version.                  |
| `/next/guide` | You are reading the documentation of next, which is newer than the latest stable version.          |

A version is newer than the latest one when it comes before [`latest`](../config/configuration#latest) in the list of
versions, such as `next` while `latest` points at an archived release.

The link opens the same page in the latest version, or the home page of the latest version when it has no such page,
in the same way that the [`VersionSwitcher`](./switchers#advanced-component-method) picks its links.

## Changing the Text

Pass `text`, `prereleaseText`, and `linkText` as props to change or translate the texts. `{version}` stands for the
label of the page's version and `{latest}` for the label of the latest one:

```ts
h(VersionBanner, {
    text: 'Sie lesen die Dokumentation von {version}.', // [!code focus]
    prereleaseText: '{version} ist neuer als die stabile Version.', // [!code focus]
    linkText: 'Zu {latest}' // [!code focus]
})
```

## A Banner for One Version

`text` and `prereleaseText` speak for every older and every newer version. When one version needs words of its own,
such as a nightly build, a beta that is already out, or a line with long-term support, key it in `versions`. Each
entry takes `text`, `linkText`, `type`, and `color`, and whatever it leaves out comes from the props above.
`false` shows no banner on that version at all:

```ts
h(VersionBanner, {
    versions: { // [!code focus]
        next: { text: '{version} follows the main branch and changes with every commit.', type: 'caution' }, // [!code focus]
        'v4.0-beta': { text: '{version} is a beta release, so its API may still change.', type: 'tip' }, // [!code focus]
        'v1.x': { text: '{version} is in long-term support. New features land in {latest}.', type: 'success' }, // [!code focus]
        'v0.x': false // [!code focus]
    } // [!code focus]
})
```

| Version     | What the banner tells readers                                           |
|-------------|-------------------------------------------------------------------------|
| `next`      | A development build: it follows the main branch                         |
| `v4.0-beta` | A release that is out but not yet stable                                |
| `v1.x`      | A supported release with long-term support, not an outdated one         |
| `v0.x`      | No banner                                                               |

The keys are version names, the same as in [`versions`](../config/configuration#versions), not their labels.

## Colors

The banner takes its colors from a tone: a background, a link color, and a link hover color. There are four ways to
set it, from the quickest to the most precise. They work together: `color` wins over `type`, and the single color
variables win over both.

### A Built-in Tone

`type` sets the tone on a version older than the latest, and `prereleaseType` on a version newer than it:

```ts
h(VersionBanner, {
    type: 'error', // [!code focus]
    prereleaseType: 'info' // [!code focus]
})
```

| Tone                | Colors from the default theme                  |
|---------------------|------------------------------------------------|
| `info`              | Gray, like the `::: info` container            |
| `note`              | The brand color                                |
| `tip`               | The brand color, like the `::: tip` container  |
| `success`           | Green                                          |
| `important`         | Purple                                         |
| `warning` (default) | Yellow                                         |
| `caution`           | Red                                            |
| `danger`, `error`   | Red, like the `::: danger` container           |

The tones read the default theme's color variables, such as `--vp-c-warning-1` and `--vp-c-brand-soft`. A theme
that changes those, for example to its own brand color, changes the banner with them, in light and dark mode alike.

### One Color

`color` and `prereleaseColor` take any CSS color and build the whole tone from it: the link takes the color, its hover
mixes in the text color, and the background is a faint wash of the color. A CSS variable keeps it in step with your
theme:

```ts
h(VersionBanner, {
    color: '#e8590c', // [!code focus]
    prereleaseColor: 'var(--vp-c-brand-1)' // [!code focus]
})
```

### A Tone of Your Own

Any `type` that is not a built-in tone becomes a class on the banner. Give the class the three tone variables in your
theme's CSS, with a `.dark` rule when dark mode needs other colors:

```ts
h(VersionBanner, { type: 'brand' }) // [!code focus]
```

```css
/* docs/.vitepress/theme/style.css */
.VPVersionBanner.brand {
    --vp-version-banner-tone-1: #4f46e5;                 /* link */
    --vp-version-banner-tone-2: #4338ca;                 /* link hover */
    --vp-version-banner-tone-soft: rgba(79, 70, 229, .12); /* background */
}

.dark .VPVersionBanner.brand {
    --vp-version-banner-tone-1: #a5b4fc;
    --vp-version-banner-tone-2: #c7d2fe;
    --vp-version-banner-tone-soft: rgba(165, 180, 252, .16);
}
```

### Single Colors

To set one color whatever the tone, set any of these variables. Each one you leave out keeps the tone's color:

```css
:root {
    --vp-version-banner-bg: rgba(100, 108, 255, 0.14);
    --vp-version-banner-text: var(--vp-c-text-1);
    --vp-version-banner-link: var(--vp-c-brand-1);
    --vp-version-banner-link-hover: var(--vp-c-brand-2);
    --vp-version-banner-border: var(--vp-c-divider);
}
```

The background is drawn over `--vp-c-bg`, so a see-through color such as `rgba(…, 0.14)` reads as a tint of the page,
and the content that scrolls under the banner never shows through it.

## Dismissing the Banner

With `dismissible`, the banner shows a close button. Once closed, it stays hidden on every page of that version until
the browser tab closes. `dismissLabel` sets the button's accessible name:

```ts
h(VersionBanner, {
    dismissible: true, // [!code focus]
    dismissLabel: 'Schließen' // [!code focus]
})
```

## Where the Banner Sits

On a wide screen the bar sits fixed directly under the navbar and spans the content column. The sidebar keeps its
full height, so the logo and the sidebar's scroll area are never covered by the bar.
On a narrow screen the navbar scrolls away, so the bar stays fixed at the top of the screen instead.
The banner sets `--vp-layout-top-height` to its own height while it shows,
and the default theme moves the content and the outline down by that much, so nothing hides behind it.
On a page of the latest version, or once it is dismissed, the banner renders nothing and the layout stays as it is.

A long text is cut off with an ellipsis, shows in full on hover, and the link always stays visible.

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
