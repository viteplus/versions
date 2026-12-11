/**
 * Imports
 */

import { inject } from '@remotex-labs/xinject';
import { canonicalRoute, parseCanonical } from '@components/canonical.component';

/**
 * Tests
 */

const versions = [ 'next', 'v2.x', 'v1.x' ];
const routes = [ 'v2.x/index.md', 'v2.x/guide.md', 'v2.x/für.md', 'de/v2.x/guide.md' ];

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

describe('parseCanonical', () => {
    let state: any;
    const head = (relativePath: string): Promise<any> => state.vitepressConfig.transformHead({ pageData: { relativePath } });

    beforeEach(() => {
        xJet.restoreAllMocks();

        state = {
            latest: 'v2.x',
            versionsList: versions,
            localeSegments: [ 'de' ],
            routesMap: { 'v2.x': routes },
            versionsConfig: { canonical: true },
            vitepressConfig: { base: '/docs/' }
        };

        xJet.mock(inject).mockReturnValue(state);
    });

    test('should link the same page of the latest version below the site base', async () => {
        parseCanonical();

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

        parseCanonical();

        await expect(head('v1.x/für.md')).resolves.toEqual([[ 'link', { rel: 'canonical', href }]]);
    });

    test('should keep the head of the user hook and add nothing to a page of the latest version', async () => {
        const userHead = [[ 'meta', { name: 'a' }]];
        state.vitepressConfig.transformHead = xJet.fn(async () => userHead);

        parseCanonical();

        await expect(head('v2.x/guide.md')).resolves.toBe(userHead);
        await expect(head('v1.x/guide.md')).resolves.toEqual([ ...userHead, [ 'link', { rel: 'canonical', href: '/docs/v2.x/guide.html' }]]);
    });

    test('should leave transformHead alone when canonical is false', () => {
        state.versionsConfig.canonical = false;

        parseCanonical();

        expect(state.vitepressConfig.transformHead).toBeUndefined();
    });
});
