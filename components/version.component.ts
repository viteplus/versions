/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { ComputedRef } from 'vue';
import type { PropsInterface, VersioningPluginInterface } from './version-switcher.component';

/**
 * Imports
 */

import { useData } from 'vitepress';
import { pageVersion, versionLink } from './fallback.component';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';

/**
 * The version of the current page and the links between versions, as {@link useVersion} exposes them.
 *
 * @remarks
 * Every binding follows the page, so a theme component that reads them updates on navigation.
 *
 * @example
 * ```ts
 * // on /v1.x/guide.md of a site whose latest version is v2.x
 * const { version, latest, isLatest, link } = useVersion();
 * version.value;  // 'v1.x'
 * latest.value;   // 'v2.x'
 * isLatest.value; // false
 * link('v2.x');   // '/v2.x/guide.md'
 * ```
 *
 * @since 3.2.0
 */

export interface VersionInterface {
    /**
     * The versioning data of the site.
     *
     * @example
     * ```ts
     * versioning.value.versions; // [ 'next', 'v2.x', 'v1.x' ]
     * ```
     *
     * @since 3.2.0
     */

    versioning: ComputedRef<VersioningPluginInterface>;

    /**
     * The version that the current page belongs to.
     *
     * @remarks
     * A page with no version segment, such as the home page at the root, belongs to the latest version.
     *
     * @example
     * ```ts
     * // on /de/v1.x/guide.md
     * version.value; // 'v1.x'
     * ```
     *
     * @since 3.2.0
     */

    version: ComputedRef<string>;

    /**
     * The name of the latest version.
     *
     * @example
     * ```ts
     * latest.value; // 'v2.x'
     * ```
     *
     * @since 3.2.0
     */

    latest: ComputedRef<string>;

    /**
     * Whether the current page belongs to the latest version.
     *
     * @example
     * ```ts
     * // on /v2.x/guide.md of a site whose latest version is v2.x
     * isLatest.value; // true
     * ```
     *
     * @since 3.2.0
     */

    isLatest: ComputedRef<boolean>;

    /**
     * Whether the current page belongs to a version newer than the latest one.
     *
     * @remarks
     * It is `true` on the pages of an unreleased version, such as `current: 'next'` beside `latest: 'v2.x'`.
     * Versions are listed newest first, so a version that comes before the latest one is newer.
     *
     * @example
     * ```ts
     * // on /next/guide.md of a site whose latest version is v2.x
     * isPrerelease.value; // true
     * ```
     *
     * @since 3.2.0
     */

    isPrerelease: ComputedRef<boolean>;

    /**
     * Returns the label of a version.
     *
     * @param version - The name of the version
     * @returns The `label` of the version, or else its name
     *
     * @example
     * ```ts
     * label('v1.x'); // 'v1.x (LTS)'
     * ```
     *
     * @since 3.2.0
     */

    label(version: string): string;

    /**
     * Returns the link to the current page in another version.
     *
     * @param version - The name of the version that the link points at
     * @returns The route of the page, see {@link versionLink}
     *
     * @remarks
     * The link keeps the query and the hash of the address, so the reader lands on the same section,
     * unless the version lacks the page and the link falls back to a home page.
     * Both join the link once the page runs in the browser, so the server render never differs from the first client one.
     *
     * @example
     * ```ts
     * // on /de/v2.x/guide.md#setup
     * link('v1.x'); // '/de/v1.x/guide.md#setup'
     * ```
     *
     * @since 3.2.0
     */

    link(version: string): string;
}

/**
 * Reads the version of the current page and builds links to the other versions.
 *
 * @param props - Optional props whose `versioningPlugin` replaces the versioning data of the site
 * @returns The bindings described by {@link VersionInterface}
 *
 * @remarks
 * Call it from the setup function of a theme component, since it reads the site data of VitePress.
 * The versions come from `props.versioningPlugin`, or else from `themeConfig.versioning` of the site.
 * Use it to build a component of your own, such as a badge or a notice that only some versions show.
 *
 * @example
 * ```ts
 * const { isLatest, latest, link } = useVersion();
 * const href = computed(() => (isLatest.value ? '' : link(latest.value)));
 * ```
 *
 * @see VersionInterface
 * @since 3.2.0
 */

export function useVersion(props: Pick<PropsInterface, 'versioningPlugin'> = {}): VersionInterface {
    const { site, theme, page } = useData();

    const versioning = computed<VersioningPluginInterface>(
        () => props.versioningPlugin ?? theme.value.versioning ?? { versions: [], latestVersion: '' }
    );

    const locale = computed(() => site.value.locales[site.value.localeIndex ?? '']?.link?.replace(/\//g, '') || '');
    const version = computed(() => pageVersion(page.value.relativePath, locale.value, versioning.value));
    const latest = computed(() => versioning.value.latestVersion);
    const order = (name: string): number => versioning.value.versions.indexOf(name);

    // the query and hash only exist in the browser, so they join the links after hydration
    const suffix = ref('');
    const sync = (): string => (suffix.value = `${ location.search }${ location.hash }`);
    onMounted(() => (sync(), window.addEventListener('hashchange', sync)));
    onUnmounted(() => window.removeEventListener('hashchange', sync));
    watch(() => page.value.relativePath, () => typeof location !== 'undefined' && sync());

    return {
        versioning,
        version,
        latest,
        isLatest: computed(() => version.value === latest.value),
        isPrerelease: computed(() => order(version.value) < order(latest.value)),
        label: (name: string): string => versioning.value.labels?.[name] ?? name,
        link: (name: string): string => versionLink(page.value.relativePath, locale.value, name, versioning.value, suffix.value)
    };
}
