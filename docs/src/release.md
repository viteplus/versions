# Release Notes

What changed in each release of `@viteplus/versions`. The current line is `v3.3.x`; for
the previous lines see [Earlier releases](#earlier-releases).

## v3.3.0

- **Fixed**: On a wide screen the [`VersionBanner`](guide/features/banner#where-the-banner-sits) spans the content
  column instead of the whole width. The sidebar keeps its own place, so its scroll area no longer runs under the bar
  and the sidebar no longer shows through under the logo while it scrolls.

- **Added**: [`type` and `prereleaseType`](guide/features/banner#a-built-in-tone) color the banner on an older and on a
  newer version with a tone of the default theme: `info`, `note`, `tip`, `success`, `important`, `warning` (the
  default), `caution`, `danger`, or `error`. Any other name becomes a class, so a theme can add
  [a tone of its own](guide/features/banner#a-tone-of-your-own).

- **Added**: [`color` and `prereleaseColor`](guide/features/banner#one-color) build the tone from any CSS color, and
  [`--vp-version-banner-*` variables](guide/features/banner#single-colors) set the background, text, link, link hover,
  and border colors one by one.

- **Added**: [`versions`](guide/features/banner#a-banner-for-one-version) gives one version its own banner text, link
  text, tone, or color, for a nightly build, a beta that is already out, or a line with long-term support, and `false`
  hides the banner on that version.

- **Added**: [`dismissible`](guide/features/banner#dismissing-the-banner) adds a close button that hides the banner for
  that version until the browser tab closes, with `dismissLabel` as its accessible name.

- **Changed**: The default `prereleaseText` reads "…which is newer than the latest stable version." instead of
  "…which is not released yet.", since a newer version can be a release that is out, such as a beta.

- **Changed**: A banner text cut off by an ellipsis shows in full on hover.

## Earlier releases

- [v3.2.x](/v3.2.x/release) - the 3.2 line (archived docs).
- [v3.1.x](/v3.1.x/release) - the 3.1 line (archived docs).
- [v3.0.x](/v3.0.x/release) - the 3.0 line (archived docs).
- [v2.3.x](/v2.3.x/release) - the 2.3 line (archived docs).
- [v2.2.x](/v2.2.x/release) - the 2.2 line (archived docs).
- [v2.1.x](/v2.1.x/release) - the 2.1 line (archived docs).
- [v2.0.x](/v2.0.x/release) - the 2.0 line (archived docs).
- [v1.0.0](/v1.0.x/release) - initial release (archived docs).

## See also

- [Getting Started](guide/)
- [Configuration](guide/config/configuration)
