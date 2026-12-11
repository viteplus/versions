# Release Notes

What changed in each release of `@viteplus/versions`. The current line is `v3.2.x`; for
the previous lines see [Earlier releases](#earlier-releases).

## v3.2.0

- **Added**: [`VersionBanner`](guide/features/banner) shows a bar under the navbar on every page outside the latest
  version, with a link to the same page in the latest version. Its texts take props, so each locale can translate them.

- **Added**: [`useVersion`](guide/features/banner#building-your-own), exported as `@viteplus/versions/version`, gives a
  theme component the version of the page, the latest version, and links to the same page in any version.

- **Added**: [`canonical`](guide/config/configuration#canonical), on by default, adds a canonical link from every page
  outside the latest version to the same page in the latest version, so search engines rank the latest docs first.

- **Added**: [`hidden`](guide/config/configuration#hidden) on a version keeps it built and reachable by its URL,
  and leaves it out of the version switchers.

- **Added**: The build writes [`versions.json`](guide/config/configuration#version-manifest) with the latest version and
  the listed versions with their labels, for tools outside the site.

- **Changed**: `vue` is listed as an optional peer dependency, since the components import it.

## Earlier releases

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
