/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { ConfigurationInterface } from '@interfaces/configuration.interface';
import type { VersionsConfigInterface, VitepressConfigInterface } from '@interfaces/configuration.interface';

/**
 * Imports
 */

import { xterm } from '@remotex-labs/xansi';
import { Injectable } from '@remotex-labs/xinject';
import { getLanguageOnly } from '@components/locale.component';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'fs';
import { isAbsolute, join, posix, relative, resolve, sep } from 'path';
import { defaultConfiguration } from '@constants/configuration.constant';

/**
 * Manages the state of a versioned VitePress documentation project.
 *
 * @remarks
 * The `StateModel` class is responsible for:
 * - Managing source and archive directories for versioned documentation.
 * - Initializing the VitePress configuration (`VitepressConfigInterface`) from
 *   a provided {@link ConfigurationInterface}.
 * - Maintaining a list of documentation versions and the routes each version publishes.
 * - Ensuring the necessary directories exist and are initialized.
 *
 * This service is designed as a singleton, making it safe to inject across
 * your application using `@Injectable({ scope: 'singleton' })`.
 *
 * @example
 * ```ts
 * import { StateModel } from "@models/state.model";
 *
 * const state = new StateModel(config).init();
 * console.log(state.versionsList);
 * ```
 *
 * @since 2.0.0
 */

@Injectable({
    scope: 'singleton'
})
export class StateModel {
    /**
     * The root path of the documentation project,
     * based on the current working directory and optional srcDir.
     *
     * @since 2.0.0
     */

    readonly root: string;

    /**
     * The name of the sources directory from which current content.
     *
     * @default `src`
     * @since 2.0.0
     */

    readonly sources: string;

    /**
     * The name of the archive directory where old versions are stored.
     *
     * @default `archive`
     * @since 2.0.0
     */

    readonly archive: string;

    /**
     * Full path to the `sources` directory.
     *
     * @since 2.0.0
     */

    readonly sourcesPath: string;

    /**
     * Full path to the `archive` directory.
     *
     * @since 2.0.0
     */

    readonly archivePath: string;

    /**
     * The `versions` configuration object for the plugin.
     *
     * @remarks
     * This property holds the currently active versions configuration
     * as defined in {@link VersionsConfigInterface}. It includes settings
     * like the current version, sources, archive, hooks, and version switcher.
     *
     * @see VersionsConfigInterface
     * @since 2.0.0
     */

    readonly versionsConfig: VersionsConfigInterface;

    /**
     * The VitePress configuration object crafted from the user-provided configuration,
     * with versioning support added.
     *
     * @remarks
     * This object is based on the user configuration and extended to include
     * locales, rewrites, and versioning-aware settings. It is typed as
     * {@link VitepressConfigInterface}.
     *
     * @see VitepressConfigInterface
     * @since 2.0.0
     */

    readonly vitepressConfig: VitepressConfigInterface;

    /**
     * The names of every published version.
     *
     * @remarks
     * These are the names of {@link versionDirs} in the order that `init()` adds them:
     * the current version first, then every folder under {@link archivePath}
     * and every version that `versionsConfig.versions` gives its own `path`, newest first.
     * Numbers in a name compare by value, so `v2.10.x` comes before `v2.9.x`.
     *
     * @example
     * ```ts
     * state.versionsList; // [ 'next', 'v2.x', 'v1.x' ]
     * ```
     *
     * @since 2.0.0
     */

    get versionsList(): Array<string> {
        return Object.keys(this.versionDirs);
    }

    /**
     * Maps each version name to its folder, relative to {@link root} and in POSIX form.
     *
     * @remarks
     * The rewrites read every page of a version from this folder and publish it under the version name.
     *
     * @example
     * ```ts
     * state.versionDirs; // { next: 'src', 'v2.x': 'archive/v2.x', 'v0.x': 'legacy/v0' }
     * ```
     *
     * @see https://github.com/viteplus/versions/issues/55
     * @since 3.0.0
     */

    readonly versionDirs: Record<string, string> = {};

    /**
     * The name of the stable version.
     *
     * @remarks
     * It is `versionsConfig.latest`, or `versionsConfig.current` when that is empty.
     * Its pages are served under its name like every version, its home page is also published at the root,
     * and an address that names no version moves to it. The switchers tag this version as the latest one.
     *
     * @example
     * ```ts
     * state.latest; // 'v2.x'
     * ```
     *
     * @see https://github.com/viteplus/versions/issues/55
     * @since 3.0.0
     */

    latest: string = '';

    /**
     * Maps each version name to the text that the switchers show for it.
     *
     * @remarks
     * The text is the `label` of `versionsConfig.versions`, falling back to the version name.
     *
     * @example
     * ```ts
     * state.labels; // { 'v2.x': 'v2.x', 'v1.x': 'v1.x (LTS)' }
     * ```
     *
     * @see https://github.com/viteplus/versions/issues/55
     * @since 3.0.0
     */

    readonly labels: Record<string, string> = {};

    /**
     * The names of the versions that the switchers leave out.
     *
     * @remarks
     * These are the versions whose `versionsConfig.versions` entry sets `hidden`, without the latest version,
     * which the switchers always list.
     *
     * @example
     * ```ts
     * state.hidden; // [ 'v0.x' ]
     * ```
     *
     * @since 3.2.0
     */

    readonly hidden: Array<string> = [];

    /**
     * The names of the versions that the switchers list, in the order of {@link versionsList}.
     *
     * @example
     * ```ts
     * state.listedVersions; // [ 'next', 'v2.x', 'v1.x' ]
     * ```
     *
     * @see hidden
     * @since 3.2.0
     */

    get listedVersions(): Array<string> {
        return this.versionsList.filter(version => !this.hidden.includes(version));
    }

    /**
     * Maps the URL prefix of each locale to its key in the user configuration.
     *
     * @remarks
     * - Keys are the URL prefixes: the `link` of the locale without its slashes,
     *   or else the language of its `lang` (or of its key), such as `de` for `de-DE`.
     *   A source folder with that name holds the pages of the locale.
     * - Values are the keys of `configuration.locales`, and `"root"` for the root locale.
     *
     * @example
     * ```ts
     * localesMap = {
     *   en: "root",
     *   de: "de"
     * };
     * ```
     *
     * @since 2.0.0
     */

    readonly localesMap: Record<string, string> = {};

    /**
     * Maps each key of `configuration.locales` to the URL prefix of that locale.
     *
     * @remarks
     * The prefix of the root locale is an empty string, since its pages carry no locale segment.
     * Every other prefix is the key of that locale in {@link localesMap}.
     *
     * @example
     * ```ts
     * localePrefixes = { root: '', de: 'de', '/fr/': 'fr' };
     * ```
     *
     * @since 3.0.0
     */

    readonly localePrefixes: Record<string, string> = {};

    /**
     * The URL prefixes of every locale other than the root one.
     *
     * @example
     * ```ts
     * state.localeSegments; // [ 'de', 'fr' ]
     * ```
     *
     * @see localePrefixes
     * @since 3.0.0
     */

    get localeSegments(): Array<string> {
        return Object.values(this.localePrefixes).filter(Boolean);
    }

    /**
     * Maps each version label to the routes that version publishes.
     *
     * @remarks
     * Keys are the names of {@link versionsList}.
     * Values are the published routes of that version, the same strings VitePress
     * receives back from `vitepressConfig.rewrites`.
     *
     * The version switcher reads this record to tell whether the page a reader is on
     * also exists in the version they picked, so it can fall back to that version's
     * home page instead of linking at a route that returns a 404.
     *
     * The record stays empty until `parseRoutesComponent` fills it.
     *
     * @example
     * ```ts
     * routesMap = {
     *   'v2.0.x': [ 'v2.0.x/index.md', 'v2.0.x/guide/index.md' ],
     *   'v1.0.x': [ 'v1.0.x/index.md', 'v1.0.x/release.md' ]
     * };
     * ```
     *
     * @since 2.1.0
     */

    readonly routesMap: Record<string, Array<string>> = {};

    /**
     * Creates an instance of `StateModel`.
     *
     * @param configuration - Optional configuration object; defaults to {@link defaultConfiguration}.
     *
     * @throws Will throw an error if the sources directory does not exist.
     *
     * @remarks
     * Initializes the state of the documentation project by:
     * - Extracting `sources` and `archive` from the provided configuration.
     * - Constructing full paths for `root`, `sourcesPath`, and `archivePath`.
     * - Validating that the sources directory exists.
     * - Ensuring the archive directory exists and creating a `.gitkeep` file if necessary.
     * - Creating a VitePress configuration object with versioning support.
     *
     * @since 2.0.0
     */

    constructor(readonly configuration: ConfigurationInterface = defaultConfiguration) {
        const { sources, archive } = configuration.versionsConfig;

        this.root = join(process.cwd(), process.argv[3] ?? '', configuration.srcDir ?? '');
        this.sources = relative(this.root, resolve(this.root, sources)).split(sep).join('/');
        this.archive = archive;
        this.versionsConfig = configuration.versionsConfig;

        this.sourcesPath = join(this.root, this.sources);
        this.archivePath = join(this.root, this.archive);

        if (!existsSync(this.sourcesPath)) this.fail(`Source directory ${ this.sourcesPath } does not exist`);

        this.makeArchiveDirectory(this.archivePath);
        this.vitepressConfig = this.createVitepressConfig();
    }

    /**
     * Initializes the state model by collecting the published versions and resolving the locale prefixes.
     *
     * @returns The current instance for method chaining
     *
     * @throws Error - When two versions share a name or overlapping folders, when a `path` is no folder inside {@link root},
     * or when `versionsConfig.latest` or a key of `versionsConfig.versions` names no version
     *
     * @remarks
     * Every version is a name and a folder in {@link versionDirs}:
     * the current version reads from `sources`, an archived version from its folder under {@link archivePath},
     * and a version with its own `path` from that folder.
     * A misspelled name fails the build instead of leaving a version unpublished.
     *
     * @example
     * ```ts
     * // archive/ holds v1.0.x, and versionsConfig.current is 'v2.0.x'
     * const state = new StateModel(config).init();
     *
     * state.versionsList; // [ 'v2.0.x', 'v1.0.x' ]
     * state.latest;       // 'v2.0.x'
     * ```
     *
     * @see versionDirs
     * @see initializeLocalesMap
     *
     * @since 2.0.0
     */

    init(): this {
        const { current, latest, versions } = this.versionsConfig;

        const others: Array<[ string, string ]> = [];
        for (const entry of readdirSync(this.archivePath, { withFileTypes: true })) {
            if (entry.isDirectory()) others.push([ entry.name, posix.join(this.archive, entry.name) ]);
        }

        for (const [ name, { path }] of Object.entries(versions)) {
            if (path) others.push([ name, this.versionFolder(name, path) ]);
        }

        // newest first, comparing the numbers in a name by value, so v2.10.x comes before v2.9.x
        others.sort(([ a ], [ b ]) => b.localeCompare(a, 'en', { numeric: true }));

        this.addVersion(current, this.sources);
        for (const [ name, folder ] of others) this.addVersion(name, folder);

        for (const name of [ latest, ...Object.keys(versions) ]) {
            if (name && !this.versionDirs[name]) this.fail(`Version ${ name } is neither the current version nor an archive folder`);
        }

        this.latest = latest || current;
        for (const version of this.versionsList) {
            this.labels[version] = versions[version]?.label ?? version;
            if (versions[version]?.hidden && version !== this.latest) this.hidden.push(version);
        }
        this.initializeLocalesMap();

        return this;
    }

    /**
     * Reports a configuration error and stops loading the configuration.
     *
     * @param message - The description of the error
     *
     * @throws Error - Always, carrying the given message
     *
     * @remarks
     * The message goes to the console in red first,
     * so it stays visible above the stack trace that VitePress prints for the thrown error.
     * The components report their own configuration errors through it as well.
     *
     * @since 3.0.0
     */

    fail(message: string): never {
        console.error(xterm.red('[ viteplus ]'), `${ message }\n`);
        throw new Error(message);
    }

    /**
     * Resolves the URL prefix of every configured locale.
     *
     * @remarks
     * The root locale is the `root` key, or else the first key of `configuration.locales`.
     * A `link` such as `/de/` gives the prefix `de`, so the slashes of a VitePress style link never reach a URL.
     * Two locales with one prefix, a prefix of more than one segment, or a prefix that names a version stop the build,
     * since the locale and the version of a page are read from its first two segments.
     * The locale entries of the VitePress configuration are built from these maps by `parseLocale`.
     *
     * @see localesMap
     * @see localePrefixes
     *
     * @since 2.0.0
     */

    private initializeLocalesMap(): void {
        const userLocales = this.configuration.locales;
        const keys = Object.keys(userLocales);
        const rootKey = 'root' in userLocales ? 'root' : keys[0];

        for (const key of keys) {
            const { lang, link } = userLocales[key];
            const prefix = link ? link.replace(/^\/+|\/+$/g, '') : getLanguageOnly(lang ?? key);
            const taken = Object.keys(this.localePrefixes).find(other => this.localePrefixes[other] === prefix);

            if (key !== rootKey && taken) this.fail(`Locales ${ taken } and ${ key } share the prefix ${ prefix }, give one a link of its own`);
            if (key !== rootKey && prefix.includes('/')) this.fail(`Locale ${ key } has the prefix ${ prefix }, a prefix has to be one segment`);
            if (key !== rootKey && this.versionDirs[prefix]) this.fail(`Locale ${ key } and a version share the name ${ prefix }, rename one of them`);

            this.localesMap[prefix] = key === rootKey ? 'root' : key;
            this.localePrefixes[key] = key === rootKey ? '' : prefix;
        }
    }

    /**
     * Publishes a version from a folder.
     *
     * @param name - The name of the version, which becomes its URL segment
     * @param folder - The folder of the version, relative to {@link root}
     *
     * @throws Error - When another version already carries the name,
     * or when its folder holds or sits inside the folder of another version
     *
     * @remarks
     * Two versions with one name would publish over each other's pages,
     * such as an archive folder named after the current version.
     * A folder inside another one, such as a `path` of `src/legacy`, would hand its pages to both versions.
     *
     * @since 3.0.0
     */

    private addVersion(name: string, folder: string): void {
        const taken = this.versionDirs[name];
        if (taken) this.fail(`Version ${ name } is published from both ${ taken } and ${ folder }, rename one of them`);

        for (const [ other, otherFolder ] of Object.entries(this.versionDirs)) {
            if (`${ folder }/`.startsWith(`${ otherFolder }/`) || `${ otherFolder }/`.startsWith(`${ folder }/`)) {
                this.fail(`Version ${ name } in ${ folder } overlaps version ${ other } in ${ otherFolder }, move it to a folder of its own`);
            }
        }

        this.versionDirs[name] = folder;
    }

    /**
     * Resolves the `path` of a version to its folder relative to {@link root}.
     *
     * @param name - The name of the version, for the error message
     * @param path - The `path` setting of the version
     * @returns The folder in POSIX form
     *
     * @throws Error - When the path is no existing folder inside {@link root}
     *
     * @remarks
     * VitePress builds only the files under its source directory, so a folder outside {@link root} is rejected.
     *
     * @since 3.0.0
     */

    private versionFolder(name: string, path: string): string {
        const folder = relative(this.root, resolve(this.root, path)).split(sep).join('/');
        if (!folder || folder.startsWith('..') || isAbsolute(folder) || !existsSync(join(this.root, folder))) {
            this.fail(`Path ${ path } of version ${ name } has to be an existing folder inside ${ this.root }`);
        }

        return folder;
    }

    /**
     * Ensures that the archive directory exists.
     *
     * @param path - The path to the archive directory.
     *
     * @remarks
     * - If the directory does not exist, it is created.
     * - A `.gitkeep` file is also added to ensure the directory is tracked by Git.
     *
     * @since 2.0.0
     */

    private makeArchiveDirectory(path: string): void {
        if (!path) return;

        if (!existsSync(path)) {
            mkdirSync(path);
            writeFileSync(join(path, '.gitkeep'), '');
        }
    }

    /**
     * Creates a VitePress configuration object from the user-provided configuration.
     *
     * @returns A `VitepressConfigInterface` object with versioning support added.
     *
     * @remarks
     * - Copies all configuration properties except for `locales`, `rewrites`, `themeConfig`, and `versionsConfig`.
     * - Initializes excluded properties (except `versionsConfig`) with empty objects.
     * - Returns a configuration object typed as {@link VitepressConfigInterface}, ready for VitePress usage.
     *
     * @see VitepressConfigInterface
     * @since 2.0.0
     */

    private createVitepressConfig(): VitepressConfigInterface {
        const result: Record<string, unknown> = {};
        const exclude: Array<keyof ConfigurationInterface> = [
            'locales',
            'rewrites',
            'themeConfig',
            'versionsConfig'
        ];

        for (const key of Object.keys(this.configuration) as Array<keyof ConfigurationInterface>) {
            if (!exclude.includes(key)) {
                result[key] = this.configuration[key];
            } else if (key === 'themeConfig') {
                const themeConfig = this.configuration.themeConfig ?? {};
                result.themeConfig = Object.fromEntries(
                    Object.entries(themeConfig).filter(
                        ([ prop ]) => prop !== 'nav' && prop !== 'sidebar'
                    )
                );
            } else if (key !== 'versionsConfig') {
                result[key] = {};
            }
        }

        return <VitepressConfigInterface><unknown>result;
    }
}
