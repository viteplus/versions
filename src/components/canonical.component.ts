/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { HeadConfig, TransformContext } from 'vitepress';

/**
 * Imports
 */

import { inject } from '@remotex-labs/xinject';
import { StateModel } from '@models/state.model';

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
    const segments = relativePath.split('/');
    const index = locales.includes(segments[0]) ? 1 : 0;
    if (!versions.includes(segments[index]) || segments[index] === latest) return;

    segments[index] = latest;
    const route = segments.join('/');

    return routes.includes(route) ? route : undefined;
}

/**
 * Adds a canonical link to the head of every page that the latest version also publishes.
 *
 * @remarks
 * It wraps `transformHead` of the VitePress configuration and keeps a hook that the site set before.
 * The link follows `cleanUrls`, and it starts with `sitemap.hostname` when the site sets one,
 * since search engines prefer an absolute URL.
 * VitePress writes the sitemap entries as that hostname followed by the page path, without the site base,
 * so a site served below a base puts the base in the hostname, and the link follows the same rule.
 * Without a hostname the link starts with the site base.
 * It does nothing when `versionsConfig.canonical` is `false`.
 *
 * @example
 * ```ts
 * parseCanonical();
 * // the head of /v1.x/guide.html now holds <link rel="canonical" href="/v2.x/guide.html">
 * ```
 *
 * @see canonicalRoute
 * @since 3.2.0
 */

export function parseCanonical(): void {
    const { latest, versionsList, localeSegments, routesMap, versionsConfig, vitepressConfig } = inject(StateModel);
    if (!versionsConfig.canonical) return;

    const { transformHead, sitemap, base = '/', cleanUrls = false } = vitepressConfig;
    const trimmed = base.replace(/^\/+|\/+$/g, '');
    const root = sitemap?.hostname ? sitemap.hostname.replace(/\/*$/, '/') : `/${ trimmed ? `${ trimmed }/` : '' }`;

    vitepressConfig.transformHead = async (context: TransformContext): Promise<Array<HeadConfig> | void> => {
        const head = await transformHead?.(context);
        const route = canonicalRoute(context.pageData.relativePath, latest, versionsList, localeSegments, routesMap[latest] ?? []);
        if (!route) return head;

        const path = route.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, cleanUrls ? '' : '.html');

        return [ ...head ?? [], [ 'link', { rel: 'canonical', href: `${ root }${ encodeURI(path) }` }]];
    };
}
