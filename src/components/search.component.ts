/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { DefaultTheme, HeadConfig, TransformContext } from 'vitepress';

/**
 * Imports
 */

import { inject } from '@remotex-labs/xinject';
import { StateModel } from '@models/state.model';
import { pathVersion } from '@components/seo.component';

/**
 * The Algolia options of the site, as `themeConfig.search.options` holds them.
 *
 * @since 3.2.0
 */

type AlgoliaOptionsType = DefaultTheme.AlgoliaSearchOptions;

/**
 * Keeps the results of the Algolia search inside the version of the page.
 *
 * @remarks
 * Local search needs nothing, since every version is a VitePress locale with its own index.
 * Algolia keeps one index for the whole site, so the version has to reach it as a facet:
 * - Every page gets `<meta name="docsearch:version">` with the name of its version,
 *   which the DocSearch crawler stores as the `version` attribute of each record.
 * - Every locale entry of the site gets a `search.options.locales` override
 *   whose `facetFilters` add `version:<name>`, so VitePress asks Algolia for that version only.
 *
 * The override starts from the Algolia settings of the user locale that the entry serves, or else from the shared ones,
 * and keeps their facet filters, since VitePress replaces `searchParameters` as a whole.
 * The crawler of the site has to read the meta into a `version` attribute and declare it as a facet.
 * Other providers stay untouched.
 *
 * @example
 * ```ts
 * parseAlgolia();
 * themeConfig.search.options.locales['de/v1.x'].searchParameters.facetFilters; // [ 'version:v1.x' ]
 * ```
 *
 * @see pathVersion
 * @since 3.2.0
 */

export function parseAlgolia(): void {
    const { latest, versionsList, localeSegments, localePrefixes, vitepressConfig } = inject(StateModel);
    const themeConfig = vitepressConfig.themeConfig ?? {};
    const search = <DefaultTheme.Config['search']> themeConfig.search;
    if (search?.provider !== 'algolia') return;

    const { locales: own = {}, ...options } = <AlgoliaOptionsType> search.options;
    const userKey = (prefix: string): string => Object.keys(localePrefixes).find(key => localePrefixes[key] === prefix) ?? prefix;
    const locales: Record<string, Partial<AlgoliaOptionsType>> = { ...own };

    for (const key of Object.keys(vitepressConfig.locales ?? {})) {
        const segments = key === 'root' ? [] : key.split('/');
        const version = versionsList.includes(segments.at(-1)!) ? segments.at(-1)! : latest;
        const prefix = segments.length && !versionsList.includes(segments[0]) ? segments[0] : '';
        const settings = own[userKey(prefix)] ?? {};
        const parameters = settings.searchParameters ?? options.searchParameters ?? {};
        const facetFilters = [ ...[ parameters.facetFilters ?? [] ].flat(), `version:${ version }` ];

        locales[key] = { ...settings, searchParameters: { ...parameters, facetFilters } };
    }

    const { transformHead } = vitepressConfig;
    vitepressConfig.themeConfig = <DefaultTheme.Config> { ...themeConfig, search: { ...search, options: { ...options, locales } } };
    vitepressConfig.transformHead = async (context: TransformContext): Promise<Array<HeadConfig>> => {
        const version = pathVersion(context.pageData.relativePath, versionsList, localeSegments) ?? latest;

        return [ ...await transformHead?.(context) ?? [], [ 'meta', { name: 'docsearch:version', content: version }]];
    };
}
