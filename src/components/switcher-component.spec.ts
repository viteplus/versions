/**
 * Imports
 */

import { writeFileSync } from 'fs';
import { inject } from '@remotex-labs/xinject';
import { parseVersioningData, versionSwitcher } from '@components/switcher.component';

/**
 * Tests
 */

describe('versionSwitcher', () => {
    test('should return undefined if versionSwitcher is false', () => {
        const themeConfig: any = { versionSwitcher: false };
        const result = versionSwitcher(themeConfig, [ 'v1.0.0' ], 'v1.0.0');
        expect(result).toBeUndefined();
    });

    test('should not tag a stable version whose label already reads latest', () => {
        const themeConfig: any = {
            versionSwitcher: { text: 'Versions', includeCurrentVersion: true }
        };

        const result = versionSwitcher(themeConfig, [ 'latest', 'v1.0.0' ], 'latest');
        expect(result?.items[0]).toEqual({ link: '/latest/', text: 'latest', skipVersioning: true });
    });

    test('should list the latest version first and only once', () => {
        const themeConfig: any = {
            versionSwitcher: { text: 'Versions', includeCurrentVersion: true }
        };

        const result = versionSwitcher(themeConfig, [ 'v2.0.0', 'v1.5.0' ], 'v2.0.0');
        expect(result).toEqual({
            text: 'Versions',
            items: [
                { link: '/v2.0.0/', text: 'v2.0.0 (latest)', skipVersioning: true },
                { text: 'v1.5.0', link: '/v1.5.0/', skipVersioning: true }
            ]
        });
    });

    test('should tag an archived stable version and list the current version after it', () => {
        const themeConfig: any = {
            versionSwitcher: { text: 'Versions', includeCurrentVersion: true }
        };

        const result = versionSwitcher(themeConfig, [ 'next', 'v2.0.0', 'v1.5.0' ], 'v2.0.0');
        expect(result?.items).toEqual([
            { link: '/v2.0.0/', text: 'v2.0.0 (latest)', skipVersioning: true },
            { text: 'next', link: '/next/', skipVersioning: true },
            { text: 'v1.5.0', link: '/v1.5.0/', skipVersioning: true }
        ]);
    });

    test('should show the label of a version and keep its name in the link', () => {
        const themeConfig: any = {
            versionSwitcher: { text: 'Versions', includeCurrentVersion: true }
        };

        const labels = { 'v2.0.0': 'Two', 'v1.5.0': 'v1.5.0 (LTS)' };
        const result = versionSwitcher(themeConfig, [ 'v2.0.0', 'v1.5.0' ], 'v2.0.0', labels);
        expect(result?.items).toEqual([
            { link: '/v2.0.0/', text: 'Two (latest)', skipVersioning: true },
            { text: 'v1.5.0 (LTS)', link: '/v1.5.0/', skipVersioning: true }
        ]);
    });

    test('should leave the current version out when includeCurrentVersion is false', () => {
        const themeConfig: any = {
            versionSwitcher: { text: 'Versions', includeCurrentVersion: false }
        };

        const result = versionSwitcher(themeConfig, [ 'v2.0.0', 'v1.5.0' ], 'v2.0.0');
        expect(result).toEqual({
            text: 'Versions',
            items: [{ text: 'v1.5.0', link: '/v1.5.0/', skipVersioning: true }]
        });
    });
});

describe('parseVersioningData', () => {
    let state: any;

    beforeEach(() => {
        xJet.restoreAllMocks();

        state = {
            latest: 'v2.x',
            versionsList: [ 'v2.x', 'v1.x', 'v0.x' ],
            listedVersions: [ 'v2.x', 'v1.x' ],
            hidden: [ 'v0.x' ],
            labels: { 'v2.x': 'v2.x', 'v1.x': 'v1.x (LTS)' },
            routesMap: { 'v2.x': [ 'v2.x/index.md' ] },
            localeSegments: [ 'de' ],
            vitepressConfig: { themeConfig: { logo: '/logo.png' } }
        };

        xJet.mock(inject).mockReturnValue(state);
        xJet.mock(writeFileSync).mockImplementation(() => undefined);
    });

    test('should publish the versioning data once in the site theme and keep the theme of the user', () => {
        parseVersioningData();

        expect(state.vitepressConfig.themeConfig).toEqual({
            logo: '/logo.png',
            versioning: {
                routes: { 'v2.x': [ 'v2.x/index.md' ] },
                labels: { 'v2.x': 'v2.x', 'v1.x': 'v1.x (LTS)' },
                versions: [ 'v2.x', 'v1.x', 'v0.x' ],
                latestVersion: 'v2.x',
                hidden: [ 'v0.x' ],
                locales: [ 'de' ]
            }
        });
    });

    test('should write the listed versions to versions.json, then run the user hook', async () => {
        const userBuildEnd = xJet.fn();
        state.vitepressConfig.buildEnd = userBuildEnd;

        parseVersioningData();
        await state.vitepressConfig.buildEnd({ outDir: '/out' });

        expect(writeFileSync).toHaveBeenCalledWith('/out/versions.json', JSON.stringify({
            latest: 'v2.x',
            versions: [{ name: 'v2.x', label: 'v2.x' }, { name: 'v1.x', label: 'v1.x (LTS)' }]
        }));
        expect(userBuildEnd).toHaveBeenCalledWith({ outDir: '/out' });
    });
});
