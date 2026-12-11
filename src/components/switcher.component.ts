/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { DefaultTheme, SiteConfig } from 'vitepress';
import type { VersionsConfigInterface } from '@interfaces/configuration.interface';
import type { NavItemWithChildrenType, NavItemWithLinkType } from '@interfaces/nav.interface';

/**
 * Imports
 */

import { join } from 'path';
import { writeFileSync } from 'fs';
import { inject } from '@remotex-labs/xinject';
import { StateModel } from '@models/state.model';

/**
 * Builds a version switcher navigation item for the documentation site.
 *
 * @param themeConfig - The {@link VersionsConfigInterface} configuration object
 * @param versions - The names of every published version
 * @param latest - The name of the stable version
 * @param labels - The text to show for each version name, falling back to the name itself
 * @returns A {@link NavItemWithChildrenType} representing the version switcher,
 * or `undefined` if the switcher is disabled in the configuration
 *
 * @remarks
 * - If `themeConfig.versionSwitcher === false`, no switcher is created.
 * - The returned navigation item contains child links for each version in `versions` other than `latest`.
 * - If `includeCurrentVersion` is enabled, a link to the home page of `latest` comes first,
 *   tagged `(latest)` unless its label already reads `latest`.
 * - All version links have `skipVersioning: true` to prevent further prefixing.
 *
 * Each link keeps the version name in its URL and shows the text from `labels`,
 * so a label never moves a page.
 *
 * @example
 * ```ts
 * const themeConfig: VersionsConfigInterface = {
 *   versionSwitcher: { text: "Versions", includeCurrentVersion: true }
 * };
 *
 * const versions = ["next", "v2.0.0", "v1.5.0"];
 * const navItem = versionSwitcher(themeConfig, versions, "v2.0.0", { "v1.5.0": "v1.5.0 (LTS)" });
 *
 * // → {
 * //   text: "Versions",
 * //   items: [
 * //     { link: "/v2.0.0/", text: "v2.0.0 (latest)", skipVersioning: true },
 * //     { link: "/next/", text: "next", skipVersioning: true },
 * //     { link: "/v1.5.0/", text: "v1.5.0 (LTS)", skipVersioning: true }
 * //   ]
 * // }
 * ```
 *
 * @see https://github.com/viteplus/versions/issues/55
 * @since 3.0.0
 */

export function versionSwitcher(
    themeConfig: VersionsConfigInterface, versions: Array<string>, latest: string, labels: Record<string, string> = {}
): undefined | NavItemWithChildrenType {
    if (themeConfig.versionSwitcher === false) return;

    const { text, includeCurrentVersion } = themeConfig.versionSwitcher;
    const item = (version: string, label = labels[version] ?? version): NavItemWithLinkType =>
        ({ text: label, link: `/${ version }/`, skipVersioning: true });

    const items = versions.filter(version => version !== latest).map(version => item(version));
    if (includeCurrentVersion) {
        const label = labels[latest] ?? latest;
        items.unshift(item(latest, label.toLowerCase() === 'latest' ? label : `${ label } (latest)`));
    }

    return { text, items };
}

/**
 * Publishes the data that the `VersionSwitcher` component reads, once for the whole site.
 *
 * @remarks
 * The data lands in `themeConfig.versioning` of the site, which VitePress merges into the theme of every locale,
 * so `useData().theme` hands it to the component on every page,
 * and `installVersionFallback` reads it from the site data to send a missing address to the nearest page.
 * It used to ride in the props of every switcher nav item, which repeated the routes of every version
 * in each of the locale entries and grew the site data with locales × versions × routes.
 *
 * The build also writes `versions.json` at the root of the output,
 * so a tool outside the site can read the latest version and the listed versions with their labels.
 * It runs before a `buildEnd` hook that the site set, and leaves out the hidden versions.
 *
 * @example
 * ```ts
 * parseVersioningData();
 * vitepressConfig.themeConfig.versioning;
 * // { versions: [ 'v2.x', 'v1.x' ], latestVersion: 'v2.x', hidden: [], labels: { ... }, routes: { ... }, locales: [ 'de' ] }
 * // versions.json: { "latest": "v2.x", "versions": [ { "name": "v2.x", "label": "v2.x" }, ... ] }
 * ```
 *
 * @see https://github.com/viteplus/versions/issues/55
 * @since 3.0.0
 */

export function parseVersioningData(): void {
    const { vitepressConfig, routesMap, labels, versionsList, listedVersions, hidden, latest, localeSegments } = inject(StateModel);
    const versioning = { routes: routesMap, labels, versions: versionsList, latestVersion: latest, hidden, locales: localeSegments };
    const { buildEnd } = vitepressConfig;

    vitepressConfig.themeConfig = <DefaultTheme.Config> { ...vitepressConfig.themeConfig, versioning };
    vitepressConfig.buildEnd = async (siteConfig: SiteConfig): Promise<void> => {
        const versions = listedVersions.map(name => ({ name, label: labels[name] ?? name }));
        writeFileSync(join(siteConfig.outDir, 'versions.json'), JSON.stringify({ latest, versions }));

        await buildEnd?.(siteConfig);
    };
}
