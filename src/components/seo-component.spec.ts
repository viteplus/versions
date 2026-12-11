/**
 * Imports
 */

import { inject } from '@remotex-labs/xinject';
import { canonicalRoute, parseSeo, pathVersion } from '@components/seo.component';

/**
 * Tests
 */

const versions = [ 'next', 'v2.x', 'v1.x' ];
const routes = [ 'v2.x/index.md', 'v2.x/guide.md', 'v2.x/für.md', 'de/v2.x/guide.md' ];

describe('pathVersion', () => {
    test.each`
        path                     | version
        ${ 'de/v1.x/guide.md' }   | ${ 'v1.x' }
        ${ '/v1.x/guide/' }       | ${ 'v1.x' }
        ${ 'next/' }              | ${ 'next' }
        ${ 'de/index.md' }        | ${ undefined }
        ${ 'index.md' }           | ${ undefined }
    `('should read $version from $path', ({ path, version }: any) => {
        expect(pathVersion(path, versions, [ 'de' ])).toBe(version);
    });
});

describe('canonicalRoute', () => {
    test.each`
        path                   | route
        ${ 'v1.x/guide.md' }    | ${ 'v2.x/guide.md' }
        ${ 'next/index.md' }    | ${ 'v2.x/index.md' }
        ${ 'de/v1.x/guide.md' } | ${ 'de/v2.x/guide.md' }
        ${ 'v2.x/guide.md' }    | ${ undefined }
        ${ 'v1.x/hooks.md' }    | ${ undefined }
        ${ 'de/v1.x/index.md' } | ${ undefined }
        ${ 'index.md' }         | ${ undefined }
    `('should point $path at $route', ({ path, route }: any) => {
        expect(canonicalRoute(path, 'v2.x', versions, [ 'de' ], routes)).toBe(route);
    });
});

describe('parseSeo', () => {
    let state: any;
    const head = (relativePath: string): Promise<any> => state.vitepressConfig.transformHead({ pageData: { relativePath } });

    beforeEach(() => {
        xJet.restoreAllMocks();

        state = {
            latest: 'v2.x',
            versionsList: versions,
            localeSegments: [ 'de' ],
            routesMap: { 'v2.x': routes },
            versionsConfig: { canonical: true, noindex: false },
            vitepressConfig: { base: '/docs/' }
        };

        xJet.mock(inject).mockReturnValue(state);
    });

    test('should link the same page of the latest version below the site base', async () => {
        parseSeo();

        await expect(head('v1.x/guide.md')).resolves.toEqual([[ 'link', { rel: 'canonical', href: '/docs/v2.x/guide.html' }]]);
        await expect(head('next/index.md')).resolves.toEqual([[ 'link', { rel: 'canonical', href: '/docs/v2.x/' }]]);
    });

    test.each`
        base         | hostname                   | href
        ${ '/' }      | ${ 'https://a.com' }        | ${ 'https://a.com/v2.x/f%C3%BCr' }
        ${ '/docs/' } | ${ 'https://a.com/docs' }   | ${ 'https://a.com/docs/v2.x/f%C3%BCr' }
        ${ '/docs/' } | ${ 'https://a.com/docs/' }  | ${ 'https://a.com/docs/v2.x/f%C3%BCr' }
    `('should start the link with the sitemap hostname $hostname as the sitemap does, without adding the base', async ({ base, hostname, href }: any) => {
        Object.assign(state.vitepressConfig, { base, cleanUrls: true, sitemap: { hostname } });

        parseSeo();

        await expect(head('v1.x/für.md')).resolves.toEqual([[ 'link', { rel: 'canonical', href }]]);
    });

    test('should keep the head of the user hook and add nothing to a page of the latest version', async () => {
        const userHead = [[ 'meta', { name: 'a' }]];
        state.vitepressConfig.transformHead = xJet.fn(async () => userHead);

        parseSeo();

        await expect(head('v2.x/guide.md')).resolves.toBe(userHead);
        await expect(head('v1.x/guide.md')).resolves.toEqual([ ...userHead, [ 'link', { rel: 'canonical', href: '/docs/v2.x/guide.html' }]]);
    });

    test('should leave transformHead alone when canonical and noindex are both false', () => {
        state.versionsConfig.canonical = false;

        parseSeo();

        expect(state.vitepressConfig.transformHead).toBeUndefined();
    });

    describe('noindex', () => {
        beforeEach(() => {
            state.versionsConfig.noindex = true;
        });

        test('should mark every page outside the latest version as noindex, without a canonical link', async () => {
            parseSeo();

            await expect(head('v1.x/guide.md')).resolves.toEqual([[ 'meta', { name: 'robots', content: 'noindex' }]]);
            await expect(head('de/next/index.md')).resolves.toEqual([[ 'meta', { name: 'robots', content: 'noindex' }]]);
            await expect(head('v2.x/guide.md')).resolves.toBeUndefined();
        });

        test('should leave the pages outside the latest version out of the sitemap, then run the user hook', async () => {
            const userItems = xJet.fn(async (items: any) => items.map((item: any) => ({ ...item, priority: 1 })));
            state.vitepressConfig.sitemap = { hostname: 'https://a.com', transformItems: userItems };
            const items = [{ url: 'v2.x/guide' }, { url: 'v1.x/guide' }, { url: 'de/next/' }, { url: 'de/v2.x/' }, { url: '' }];

            parseSeo();

            const kept = [{ url: 'v2.x/guide', priority: 1 }, { url: 'de/v2.x/', priority: 1 }, { url: '', priority: 1 }];
            await expect(state.vitepressConfig.sitemap.transformItems(items)).resolves.toEqual(kept);
            expect(state.vitepressConfig.sitemap.hostname).toBe('https://a.com');
        });

        test('should leave a site without a sitemap without one', () => {
            parseSeo();

            expect(state.vitepressConfig.sitemap).toBeUndefined();
        });
    });
});
