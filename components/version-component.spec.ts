/**
 * Imports
 */

import { ref } from 'vue';
import { useData } from 'vitepress';
import { useVersion } from './version.component';

/**
 * Tests
 */

const hooks: Record<string, Array<() => unknown>> = { mounted: [], unmounted: [] };

xJet.mock('vue', (actual: any) => ({
    ...actual,
    onMounted: (hook: () => unknown) => hooks.mounted.push(hook),
    onUnmounted: (hook: () => unknown) => hooks.unmounted.push(hook)
}));

const versioning = {
    versions: [ 'next', 'v2.x', 'v1.x' ],
    latestVersion: 'v2.x',
    labels: { 'v1.x': 'v1.x (LTS)' },
    locales: [ 'de' ],
    routes: {
        next: [ 'next/index.md', 'next/guide.md' ],
        'v2.x': [ 'v2.x/index.md', 'v2.x/guide.md', 'de/v2.x/index.md', 'de/v2.x/guide.md' ],
        'v1.x': [ 'v1.x/index.md', 'v1.x/guide.md', 'de/v1.x/index.md' ]
    }
};

describe('useVersion', () => {
    let page: any;
    let site: any;
    let theme: any;

    beforeEach(() => {
        hooks.mounted.length = 0;
        hooks.unmounted.length = 0;
        page = ref({ relativePath: 'v1.x/guide.md' });
        site = ref({ locales: { root: { link: '/' }, de: { link: '/de/' } }, localeIndex: 'root' });
        theme = ref({ versioning });
        xJet.mock(useData).mockReturnValue(<any> { site, theme, page });
    });

    afterEach(() => {
        xJet.unstubAll();
    });

    describe('the versioning data it reads', () => {
        test('should read the versioning of the theme when no props name one', () => {
            expect(useVersion().versioning.value).toEqual(versioning);
        });

        test('should prefer the versioningPlugin prop over the theme', () => {
            const own = { versions: [ 'a' ], latestVersion: 'a' };

            expect(useVersion({ versioningPlugin: own }).versioning.value).toBe(own);
        });

        test('should fall back to no versions when neither the props nor the theme carry any', () => {
            theme.value = {};

            expect(useVersion().versioning.value).toEqual({ versions: [], latestVersion: '' });
        });
    });

    describe('the version of the page', () => {
        test.each`
            path                  | localeIndex  | version     | isLatest  | isPrerelease
            ${ 'v1.x/guide.md' }    | ${ 'root' }    | ${ 'v1.x' }   | ${ false }  | ${ false }
            ${ 'v2.x/guide.md' }    | ${ 'root' }    | ${ 'v2.x' }   | ${ true }   | ${ false }
            ${ 'next/guide.md' }    | ${ 'root' }    | ${ 'next' }   | ${ false }  | ${ true }
            ${ 'index.md' }         | ${ 'root' }    | ${ 'v2.x' }   | ${ true }   | ${ false }
            ${ 'de/v1.x/index.md' } | ${ 'de' }      | ${ 'v1.x' }   | ${ false }  | ${ false }
        `('should read $version from $path', ({ path, localeIndex, version, isLatest, isPrerelease }: any) => {
            page.value.relativePath = path;
            site.value.localeIndex = localeIndex;
            const result = useVersion();

            expect(result.version.value).toBe(version);
            expect(result.latest.value).toBe('v2.x');
            expect(result.isLatest.value).toBe(isLatest);
            expect(result.isPrerelease.value).toBe(isPrerelease);
        });

        test('should read the root locale when the site names no locale index', () => {
            site.value = { locales: { root: { link: '/' } } };

            expect(useVersion().version.value).toBe('v1.x');
        });

        test('should read no locale when the locale index names a missing locale', () => {
            site.value.localeIndex = 'fr';

            expect(useVersion().link('v2.x')).toBe('/v2.x/guide.md');
        });

        test('should follow the page as it changes', () => {
            const { version } = useVersion();
            page.value = { relativePath: 'next/guide.md' };

            expect(version.value).toBe('next');
        });
    });

    describe('label', () => {
        test('should report the label that the versioning gives a version', () => {
            expect(useVersion().label('v1.x')).toBe('v1.x (LTS)');
        });

        test('should report the bare name of a version without a label', () => {
            expect(useVersion().label('v2.x')).toBe('v2.x');
        });

        test('should report the bare name when the versioning has no labels at all', () => {
            theme.value = { versioning: { ...versioning, labels: undefined } };

            expect(useVersion().label('v1.x')).toBe('v1.x');
        });
    });

    describe('link', () => {
        test('should keep the page of the reader in another version', () => {
            expect(useVersion().link('v2.x')).toBe('/v2.x/guide.md');
        });

        test('should keep the locale of the reader', () => {
            page.value.relativePath = 'de/v1.x/index.md';
            site.value.localeIndex = 'de';

            expect(useVersion().link('v2.x')).toBe('/de/v2.x/index.md');
        });

        test('should fall back to the home page of a version that lacks the page', () => {
            page.value.relativePath = 'de/v2.x/guide.md';
            site.value.localeIndex = 'de';

            expect(useVersion().link('v1.x')).toBe('/de/v1.x/index.md');
        });
    });

    describe('the query and hash of the address', () => {
        beforeEach(() => {
            xJet.stubGlobal('location', { search: '?q=1', hash: '#setup' });
            xJet.stubGlobal('window', { addEventListener: xJet.fn(), removeEventListener: xJet.fn() });
        });

        test('should leave the query and hash off the links before the page mounts', () => {
            expect(useVersion().link('v2.x')).toBe('/v2.x/guide.md');
        });

        test('should join the query and hash to the links once the page mounts', () => {
            const { link } = useVersion();
            hooks.mounted.forEach(hook => hook());

            expect(link('v2.x')).toBe('/v2.x/guide.md?q=1#setup');
        });

        test('should listen for hash changes while mounted and stop once unmounted', () => {
            useVersion();
            hooks.mounted.forEach(hook => hook());
            const [ , listener ] = (<any> window.addEventListener).mock.calls[0];
            hooks.unmounted.forEach(hook => hook());

            expect(window.addEventListener).toHaveBeenCalledWith('hashchange', expect.any(Function));
            expect(window.removeEventListener).toHaveBeenCalledWith('hashchange', listener);
        });

        test('should pick up a new hash when the hash changes', () => {
            const { link } = useVersion();
            hooks.mounted.forEach(hook => hook());
            const [ , listener ] = (<any> window.addEventListener).mock.calls[0];
            (<any> location).hash = '#api';
            listener();

            expect(link('v2.x')).toBe('/v2.x/guide.md?q=1#api');
        });

        test('should pick up the new query and hash when the page changes', async () => {
            const { link } = useVersion();
            (<any> location).hash = '#top';
            page.value = { relativePath: 'v1.x/index.md' };
            await xJet.flushPromises();

            expect(link('v2.x')).toBe('/v2.x/index.md?q=1#top');
        });
    });

    test('should leave the links alone when the page changes outside the browser', async () => {
        const { link } = useVersion();
        page.value = { relativePath: 'v1.x/index.md' };
        await xJet.flushPromises();

        expect(link('v2.x')).toBe('/v2.x/index.md');
    });
});
