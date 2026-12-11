/**
 * Imports
 */

import { inject } from '@remotex-labs/xinject';
import { parseAlgolia } from '@components/search.component';

/**
 * Tests
 */

describe('parseAlgolia', () => {
    let state: any;
    const algolia = (options: object): object => ({ provider: 'algolia', options: { appId: 'a', apiKey: 'k', indexName: 'i', ...options } });
    const locales = (): any => state.vitepressConfig.themeConfig.search.options.locales;

    beforeEach(() => {
        xJet.restoreAllMocks();

        state = {
            latest: 'v2.x',
            versionsList: [ 'next', 'v2.x', 'v1.x' ],
            localeSegments: [ 'de' ],
            localePrefixes: { root: '', 'de-DE': 'de' },
            vitepressConfig: {
                locales: { root: {}, de: {}, next: {}, 'v2.x': {}, 'v1.x': {}, 'de/v2.x': {}, 'de/v1.x': {} },
                themeConfig: { logo: '/a.png' }
            }
        };

        xJet.mock(inject).mockReturnValue(state);
    });

    test('should filter every locale entry on its version, and the entries without one on the latest', () => {
        state.vitepressConfig.themeConfig.search = algolia({});

        parseAlgolia();

        expect(locales().root.searchParameters.facetFilters).toEqual([ 'version:v2.x' ]);
        expect(locales().de.searchParameters.facetFilters).toEqual([ 'version:v2.x' ]);
        expect(locales().next.searchParameters.facetFilters).toEqual([ 'version:next' ]);
        expect(locales()['de/v1.x'].searchParameters.facetFilters).toEqual([ 'version:v1.x' ]);
        expect(state.vitepressConfig.themeConfig.logo).toBe('/a.png');
        expect(state.vitepressConfig.themeConfig.search.options.indexName).toBe('i');
    });

    test('should start from the settings of the user locale, or else the shared ones, and keep their filters', () => {
        state.vitepressConfig.themeConfig.search = algolia({
            searchParameters: { hitsPerPage: 5, facetFilters: 'tag:docs' },
            locales: { 'de-DE': { placeholder: 'Suche', searchParameters: { facetFilters: [[ 'a', 'b' ]] } } }
        });

        parseAlgolia();

        expect(locales()['v1.x'].searchParameters).toEqual({ hitsPerPage: 5, facetFilters: [ 'tag:docs', 'version:v1.x' ] });
        expect(locales()['de/v1.x']).toEqual({ placeholder: 'Suche', searchParameters: { facetFilters: [[ 'a', 'b' ], 'version:v1.x' ] } });
        expect(locales()['de-DE'].placeholder).toBe('Suche');
    });

    test('should name the version of every page in the head, after the user hook', async () => {
        state.vitepressConfig.themeConfig.search = algolia({});
        state.vitepressConfig.transformHead = xJet.fn(async () => [[ 'meta', { name: 'a' }]]);
        const head = (relativePath: string): Promise<any> => state.vitepressConfig.transformHead({ pageData: { relativePath } });

        parseAlgolia();

        await expect(head('de/v1.x/guide.md')).resolves.toEqual([[ 'meta', { name: 'a' }], [ 'meta', { name: 'docsearch:version', content: 'v1.x' }]]);
        await expect(head('index.md')).resolves.toContainEqual([ 'meta', { name: 'docsearch:version', content: 'v2.x' }]);
    });

    test.each(
        { case: 'a site without search', search: undefined },
        { case: 'the local provider', search: { provider: 'local' } }
    )('should leave $case untouched', ({ search }: any) => {
        state.vitepressConfig.themeConfig.search = search;

        parseAlgolia();

        expect(state.vitepressConfig.themeConfig.search).toBe(search);
        expect(state.vitepressConfig.transformHead).toBeUndefined();
    });
});
