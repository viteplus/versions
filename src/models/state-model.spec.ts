/**
 * Imports
 */

import { StateModel } from '@models/state.model';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'fs';
import { defaultConfiguration } from '@constants/configuration.constant';
import { getAllMarkdownFilesRelative } from '@components/object.component';

/**
 * Tests
 */

describe('StateModel', () => {
    const mockMkdirSync = xJet.mock(mkdirSync);
    const mockExistsSync = xJet.mock(existsSync);
    const mockWriteFileSync = xJet.mock(writeFileSync);

    beforeEach(() => {
        xJet.resetAllMocks();

        // resetting drops the implementations, so stub them again to keep the real ones off the disk
        mockMkdirSync.mockImplementation(<any> (() => {}));
        mockWriteFileSync.mockImplementation(<any> (() => {}));
    });

    test('should throw if sourcesPath does not exist', () => {
        mockExistsSync.mockReturnValueOnce(false);
        xJet.spyOn(console, 'error').mockImplementation(() => undefined);

        expect(() => new StateModel()).toThrow(/Source directory/);
        expect(console.error).toHaveBeenCalledWith(expect.anything(), expect.stringContaining('Source directory'));
    });

    test('should create archive directory if it does not exist', () => {
        mockExistsSync.mockReturnValueOnce(true);
        mockExistsSync.mockReturnValueOnce(false);

        new StateModel();

        expect(mockMkdirSync).toHaveBeenCalled();
        expect(mockWriteFileSync).toHaveBeenCalledWith(expect.stringContaining('.gitkeep'), '');
    });

    test('init should populate versionsList', () => {
        const mockReaddirSync = xJet.mock(readdirSync);
        const mockGetAllMarkdownFilesRelative = xJet.mock(getAllMarkdownFilesRelative);

        mockExistsSync.mockReturnValue(true);
        mockGetAllMarkdownFilesRelative.mockReturnValue([ 'file1.md', 'file2.md' ]);
        mockReaddirSync.mockReturnValue([
            { parentPath: '', name: 'v1.0', isDirectory: () => true },
            { parentPath: '', name: 'v2.0', isDirectory: () => true }
        ] as any);

        const state = new StateModel().init();
        expect(state.versionsList).toEqual([ 'latest', 'v2.0', 'v1.0' ]);
    });

    test('should list the archived versions newest first, comparing the numbers in a name by value', () => {
        mockExistsSync.mockReturnValue(true);
        xJet.mock(readdirSync).mockReturnValue(<any> [ 'v1.0.x', 'v2.10.x', 'v2.2.x', 'v2.9.x' ].map(name => ({
            parentPath: '', name, isDirectory: () => true
        })));

        expect(new StateModel().init().versionsList).toEqual([ 'latest', 'v2.10.x', 'v2.9.x', 'v2.2.x', 'v1.0.x' ]);
    });

    describe('the stable version and labels that init resolves', () => {
        const folders = [
            { parentPath: '', name: 'v1.x', isDirectory: () => true },
            { parentPath: '', name: 'v2.x', isDirectory: () => true }
        ];

        function init(versionsConfig: Record<string, unknown>): StateModel {
            const configuration: any = { ...defaultConfiguration };
            configuration.versionsConfig = { ...defaultConfiguration.versionsConfig, current: 'next', ...versionsConfig };

            return new StateModel(configuration).init();
        }

        beforeEach(() => {
            mockExistsSync.mockReturnValue(true);
            xJet.mock(readdirSync).mockReturnValue(<any> folders);
            xJet.spyOn(console, 'error').mockImplementation(() => undefined);
        });

        test('should take the current version as the stable one when latest is empty', () => {
            expect(init({}).latest).toBe('next');
        });

        test('should take an archived version as the stable one when latest names it', () => {
            expect(init({ latest: 'v2.x' }).latest).toBe('v2.x');
        });

        test('should reject a latest that names no version', () => {
            expect(() => init({ latest: 'v3.x' })).toThrow(/Version v3.x is neither/);
        });

        test('should label every version with its configured label or its name', () => {
            const state = init({ versions: { 'v1.x': { label: 'v1.x (LTS)' } } });

            expect(state.labels).toEqual({ next: 'next', 'v1.x': 'v1.x (LTS)', 'v2.x': 'v2.x' });
        });

        test('should hide a version from the listed ones, but never the latest version', () => {
            const state = init({ latest: 'v2.x', versions: { 'v1.x': { hidden: true }, 'v2.x': { hidden: true } } });

            expect(state.hidden).toEqual([ 'v1.x' ]);
            expect(state.versionsList).toEqual([ 'next', 'v2.x', 'v1.x' ]);
            expect(state.listedVersions).toEqual([ 'next', 'v2.x' ]);
        });

        test('should reject version settings for a name that is no version', () => {
            expect(() => init({ versions: { 'v1.y': { label: 'typo' } } })).toThrow(/Version v1.y is neither/);
        });
    });

    describe('the versions that carry their own path', () => {
        function init(versions: Record<string, unknown>): StateModel {
            const configuration: any = { ...defaultConfiguration };
            configuration.versionsConfig = { ...defaultConfiguration.versionsConfig, current: 'next', versions };

            return new StateModel(configuration).init();
        }

        beforeEach(() => {
            mockExistsSync.mockReturnValue(true);
            xJet.mock(readdirSync).mockReturnValue(<any> [{ parentPath: '', name: 'v1.x', isDirectory: () => true }]);
            xJet.spyOn(console, 'error').mockImplementation(() => undefined);
        });

        test('should publish the version from its folder, in order among the archived ones', () => {
            const state = init({ 'v0.x': { path: './legacy/v0/', label: 'v0.x (EOL)' } });

            expect(state.versionsList).toEqual([ 'next', 'v1.x', 'v0.x' ]);
            expect(state.versionDirs).toEqual({ next: 'src', 'v1.x': 'archive/v1.x', 'v0.x': 'legacy/v0' });
            expect(state.labels['v0.x']).toBe('v0.x (EOL)');
        });

        test('should accept a version with its own path as the stable one', () => {
            const configuration: any = { ...defaultConfiguration };
            configuration.versionsConfig = {
                ...defaultConfiguration.versionsConfig,
                current: 'next',
                latest: 'v0.x',
                versions: { 'v0.x': { path: 'legacy/v0' } }
            };

            expect(new StateModel(configuration).init().latest).toBe('v0.x');
        });

        test.each`
            case                                         | versions                                  | message
            ${ 'the current version' }                   | ${ { next: { path: 'legacy/next' } } }     | ${ /Version next is published from both src and legacy\/next/ }
            ${ 'a name that an archive folder carries' } | ${ { 'v1.x': { path: 'legacy/v1' } } }     | ${ /Version v1.x is published from both archive\/v1.x and legacy\/v1/ }
            ${ 'a folder outside the root' }             | ${ { 'v0.x': { path: '../legacy/v0' } } }  | ${ /has to be an existing folder inside/ }
            ${ 'the root itself' }                       | ${ { 'v0.x': { path: '.' } } }             | ${ /has to be an existing folder inside/ }
            ${ 'a folder inside the sources' }           | ${ { 'v0.x': { path: 'src/legacy' } } }    | ${ /Version v0.x in src\/legacy overlaps version next in src/ }
            ${ 'an archive folder' }                     | ${ { 'v0.x': { path: 'archive/v1.x' } } }  | ${ /Version v0.x in archive\/v1.x overlaps version v1.x in archive\/v1.x/ }
            ${ 'a folder that holds an archive folder' } | ${ { 'v0.x': { path: 'archive' } } }       | ${ /Version v0.x in archive overlaps version v1.x in archive\/v1.x/ }
        `('should reject a path on $case', ({ versions, message }: any) => {
            expect(() => init(versions)).toThrow(message);
        });

        test('should reject a folder that does not exist', () => {
            mockExistsSync.mockImplementation((path: any) => !String(path).endsWith('missing'));

            expect(() => init({ 'v0.x': { path: 'missing' } })).toThrow(/has to be an existing folder inside/);
        });
    });

    test('init should reject an archive folder that has the name of the current version', () => {
        const mockReaddirSync = xJet.mock(readdirSync);
        xJet.spyOn(console, 'error').mockImplementation(() => undefined);

        mockExistsSync.mockReturnValue(true);
        mockReaddirSync.mockReturnValue([{ parentPath: '', name: 'latest', isDirectory: () => true }] as any);

        expect(() => new StateModel().init()).toThrow(/Version latest is published from both src and archive\/latest/);
    });

    test('vitepressConfig should include non-excluded properties from configuration', () => {
        mockExistsSync.mockReturnValue(true);
        const customConfig = {
            customKey: 'customValue',
            versionsConfig: {
                current: 'latest',
                sources: 'src',
                archive: 'archive',
                hooks: {
                    rewritesHook: () => ''
                },
                versionSwitcher: {
                    text: 'Switch Version',
                    includeCurrentVersion: true
                }
            }
        };

        const state = new StateModel(customConfig as any);
        expect(state.vitepressConfig).toEqual({ customKey: 'customValue' });
    });

    test('vitepressConfig should keep the themeConfig without its nav and sidebar', () => {
        mockExistsSync.mockReturnValue(true);
        const configuration: any = {
            themeConfig: { logo: '/logo.svg', nav: [{ text: 'Guide' }], sidebar: [{ text: 'Intro' }] },
            locales: { root: { lang: 'en' } },
            rewrites: { 'a.md': 'b.md' },
            versionsConfig: defaultConfiguration.versionsConfig
        };

        expect(new StateModel(configuration).vitepressConfig).toEqual({
            themeConfig: { logo: '/logo.svg' },
            locales: {},
            rewrites: {}
        });
    });

    test('vitepressConfig should read an unset themeConfig as an empty one', () => {
        mockExistsSync.mockReturnValue(true);

        expect(new StateModel(<any> { themeConfig: undefined, versionsConfig: defaultConfiguration.versionsConfig }).vitepressConfig).toEqual({ themeConfig: {} });
    });

    describe('the locale prefixes that init resolves', () => {
        function init(locales: Record<string, unknown>): StateModel {
            const configuration: any = { ...defaultConfiguration, locales };

            return new StateModel(configuration).init();
        }

        beforeEach(() => {
            mockExistsSync.mockReturnValue(true);
            xJet.mock(readdirSync).mockReturnValue(<any> []);
        });

        test('should take the language of a locale as its prefix and the root key as the root locale', () => {
            const state = init({ de: { lang: 'de-DE' }, root: { lang: 'en-US' } });

            expect(state.localesMap).toEqual({ de: 'de', en: 'root' });
            expect(state.localePrefixes).toEqual({ de: 'de', root: '' });
            expect(state.localeSegments).toEqual([ 'de' ]);
        });

        test('should take the first locale as the root one when there is no root key', () => {
            const state = init({ en: { lang: 'en' }, fr: { lang: 'fr-CA' } });

            expect(state.localePrefixes).toEqual({ en: '', fr: 'fr' });
        });

        test('should take the prefix from a link without its slashes', () => {
            const state = init({ root: { lang: 'en' }, german: { lang: 'de-DE', link: '/deutsch/' } });

            expect(state.localesMap).toEqual({ en: 'root', deutsch: 'german' });
            expect(state.localeSegments).toEqual([ 'deutsch' ]);
        });

        test.each`
            case                                 | locales                                                           | message
            ${ 'two locales with one language' } | ${ { root: { lang: 'en' }, zh: { lang: 'zh-CN' }, tw: { lang: 'zh-TW' } } } | ${ /Locales zh and tw share the prefix zh/ }
            ${ 'a link of two segments' }        | ${ { root: { lang: 'en' }, cn: { lang: 'zh', link: '/zh/cn/' } } }        | ${ /Locale cn has the prefix zh\/cn/ }
            ${ 'a prefix that names a version' }  | ${ { root: { lang: 'en' }, x: { lang: 'x', link: '/latest/' } } }        | ${ /Locale x and a version share the name latest/ }
        `('should reject $case', ({ locales, message }: any) => {
            xJet.spyOn(console, 'error').mockImplementation(() => undefined);

            expect(() => init(locales)).toThrow(message);
        });

        test('should leave the locale entries to parseLocale', () => {
            expect(init({ root: { lang: 'en' }, de: { lang: 'de' } }).vitepressConfig.locales).toEqual({});
        });
    });

    test.each`
        sources
        ${ './src' }
        ${ 'src/' }
        ${ './src/' }
    `('should read the sources $sources as src', ({ sources }: any) => {
        mockExistsSync.mockReturnValue(true);
        xJet.mock(readdirSync).mockReturnValue(<any> []);
        const configuration: any = { ...defaultConfiguration };
        configuration.versionsConfig = { ...defaultConfiguration.versionsConfig, sources };

        expect(new StateModel(configuration).init().versionDirs).toEqual({ latest: 'src' });
    });
});
