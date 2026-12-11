/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { HeadConfig, TransformContext, UserConfig } from 'vitepress';

/**
 * The entries that VitePress writes to the sitemap, which it does not export by name.
 *
 * @since 3.2.0
 */

type SitemapItemsType = Parameters<NonNullable<NonNullable<UserConfig['sitemap']>['transformItems']>>[0];

/**
 * Imports
 */

import { inject } from '@remotex-labs/xinject';
import { StateModel } from '@models/state.model';

/**
 * Reads the version that a published path belongs to.
 *
 * @param path - A published route or URL path without the base, such as `de/v1.x/guide.md` or `v1.x/guide/`
 * @param versions - The names of every published version
 * @param locales - The URL prefixes of every locale other than the root one
 * @returns The name of the version, or `undefined` when the path names none
 *
 * @remarks
 * The version sits in the first segment of the path, or in the second one when a locale prefix leads it.
 * A leading slash is ignored, so a route, a sitemap entry, and a search result read the same.
 *
 * @example
 * ```ts
 * pathVersion('de/v1.x/guide.md', [ 'v2.x', 'v1.x' ], [ 'de' ]); // 'v1.x'
 * pathVersion('/v1.x/guide/', [ 'v2.x', 'v1.x' ], [ 'de' ]);     // 'v1.x'
 * pathVersion('index.md', [ 'v2.x', 'v1.x' ], [ 'de' ]);         // undefined
 * ```
 *
 * @since 3.2.0
 */

export function pathVersion(path: string, versions: Array<string>, locales: Array<string>): string | undefined {
    const segments = path.replace(/^\/+/, '').split('/');
    const candidate = segments[locales.includes(segments[0]) ? 1 : 0];

    return versions.includes(candidate) ? candidate : undefined;
}

/**
 * Finds the route of the same page in the latest version.
 *
 * @param relativePath - The published route of a page, such as `de/v1.x/guide.md`
 * @param latest - The name of the latest version
 * @param versions - The names of every published version
 * @param locales - The URL prefixes of every locale other than the root one
 * @param routes - The published routes of the latest version
 * @returns The route in the latest version, or `undefined` when the page belongs to the latest version,
 * names no version, or has no counterpart there
 *
 * @remarks
 * The locale stays as it is, so a translated page only points at the same translation in the latest version.
 *
 * @example
 * ```ts
 * canonicalRoute('de/v1.x/guide.md', 'v2.x', versions, [ 'de' ], routes); // 'de/v2.x/guide.md'
 * canonicalRoute('v2.x/guide.md', 'v2.x', versions, [ 'de' ], routes);    // undefined
 * ```
 *
 * @since 3.2.0
 */

export function canonicalRoute(
    relativePath: string, latest: string, versions: Array<string>, locales: Array<string>, routes: Array<string>
): string | undefined {
    const version = pathVersion(relativePath, versions, locales);
    if (!version || version === latest) return;

    const segments = relativePath.split('/');
    segments[segments.indexOf(version)] = latest;
    const route = segments.join('/');

    return routes.includes(route) ? route : undefined;
}

/**
 * Tells search engines which version to rank, through the head of every page and the sitemap.
 *
 * @remarks
 * It wraps `transformHead` of the VitePress configuration and keeps a hook that the site set before.
 * A page outside the latest version gets one of two tags:
 * - With `versionsConfig.noindex`, a `robots` meta set to `noindex`, and the sitemap leaves the page out.
 *   The page gets no canonical link then, since search engines read the pair as a contradiction.
 * - Otherwise, with `versionsConfig.canonical`, a canonical link to the same page in the latest version,
 *   when the latest version publishes it.
 *
 * The link follows `cleanUrls`, and it starts with `sitemap.hostname` when the site sets one,
 * since search engines prefer an absolute URL.
 * VitePress writes the sitemap entries as that hostname followed by the page path, without the site base,
 * so a site served below a base puts the base in the hostname, and the link follows the same rule.
 * Without a hostname the link starts with the site base.
 * The sitemap filter runs before a `sitemap.transformItems` hook that the site set.
 *
 * @example
 * ```ts
 * parseSeo();
 * // the head of /v1.x/guide.html now holds <link rel="canonical" href="/v2.x/guide.html">
 * ```
 *
 * @see canonicalRoute
 * @since 3.2.0
 */

export function parseSeo(): void {
    const { latest, versionsList, localeSegments, routesMap, versionsConfig, vitepressConfig } = inject(StateModel);
    const { canonical, noindex } = versionsConfig;
    if (!canonical && !noindex) return;

    const { transformHead, sitemap, base = '/', cleanUrls = false } = vitepressConfig;
    const trimmed = base.replace(/^\/+|\/+$/g, '');
    const root = sitemap?.hostname ? sitemap.hostname.replace(/\/*$/, '/') : `/${ trimmed ? `${ trimmed }/` : '' }`;
    const isOlder = (path: string): boolean => (pathVersion(path, versionsList, localeSegments) ?? latest) !== latest;

    if (noindex && sitemap) {
        vitepressConfig.sitemap = {
            ...sitemap,
            transformItems: async (items: SitemapItemsType): Promise<SitemapItemsType> => {
                const kept = items.filter(item => !isOlder(item.url));

                return await sitemap.transformItems?.(kept) ?? kept;
            }
        };
    }

    vitepressConfig.transformHead = async (context: TransformContext): Promise<Array<HeadConfig> | void> => {
        const head = await transformHead?.(context);
        const { relativePath } = context.pageData;
        if (!isOlder(relativePath)) return head;
        if (noindex) return [ ...head ?? [], [ 'meta', { name: 'robots', content: 'noindex' }]];

        const route = canonicalRoute(relativePath, latest, versionsList, localeSegments, routesMap[latest] ?? []);
        if (!route) return head;

        const path = route.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, cleanUrls ? '' : '.html');

        return [ ...head ?? [], [ 'link', { rel: 'canonical', href: `${ root }${ encodeURI(path) }` }]];
    };
}
