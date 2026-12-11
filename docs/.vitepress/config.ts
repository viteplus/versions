/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { DefaultTheme, PageData } from 'vitepress';

/**
 * Imports
 */

import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync, readdirSync } from 'node:fs';
import { defineVersionedConfig } from '@viteplus/versions';

/**
 * The docs folder, which holds the current version in `src` and the older ones in `archive`.
 */

const docs = fileURLToPath(new URL('..', import.meta.url));

/**
 * Every page of the newest version, in sidebar order.
 */

const pages: Array<DefaultTheme.SidebarItem> = [
    { text: 'Getting Started', link: '/guide/' },
    { text: 'Release Notes', link: '/release' },
    {
        text: 'Features',
        collapsed: false,
        items: [
            { text: 'Locales', link: '/guide/features/locales' },
            { text: 'Navigation', link: '/guide/features/navigation' },
            { text: 'Version Switchers', link: '/guide/features/switchers' },
            { text: 'Addresses Without a Version', link: '/guide/features/unversioned' },
            { text: 'Version Banner', link: '/guide/features/banner' },
            { text: 'Command Line', link: '/guide/features/cli' }
        ]
    },
    {
        text: 'Configuration',
        collapsed: false,
        items: [
            { text: 'Configuration', link: '/guide/config/configuration' },
            { text: 'Sidebar', link: '/guide/config/sidebar' },
            { text: 'Rewrites', link: '/guide/config/rewrites' }
        ]
    }
];

/**
 * The sidebar of one version, keeping only the pages its folder holds and dropping empty groups.
 *
 * @param dir - The folder of the version, relative to the docs folder
 * @returns The sidebar of the version
 */

function sidebar(dir: string): Array<DefaultTheme.SidebarItem> {
    const has = (link = ''): boolean => existsSync(join(docs, dir, link.endsWith('/') ? `${ link }index.md` : `${ link }.md`));

    return pages.flatMap(item => {
        if (!item.items) return has(item.link) ? [ item ] : [];
        const items = item.items.filter(child => has(child.link));

        return items.length ? [{ ...item, items }] : [];
    });
}

/**
 * The sidebar of the current version and of every archived one.
 */

const sidebars = Object.fromEntries([
    [ 'root', sidebar('src') ],
    ...readdirSync(join(docs, 'archive'))
        .filter(version => !version.startsWith('.'))
        .map(version => [ version, sidebar(join('archive', version)) ])
]);

/**
 * Doc config
 */

export default defineVersionedConfig({
    title: 'versions',
    base: '/versions/',
    description: 'A versioning plugin for VitePress',
    sitemap: {
        hostname: 'https://viteplus.github.io/versions/'
    },
    head: [
        [ 'link', { rel: 'icon', type: 'image/png', href: '/versions/logo.png' }],
        [ 'meta', { name: 'theme-color', content: '#ff7e17' }],
        [
            'script', {
                async: '',
                src: 'https://cloud.umami.is/script.js',
                'data-website-id': 'fe8ff4ea-17b8-4c20-b35f-81dd1311dce0'
            }
        ],
        [
            'script', {
                async: '', src: 'https://www.googletagmanager.com/gtag/js?id=G-ZSH55Z9478'
            }
        ],
        [
            'script', {},
            'window.dataLayer = window.dataLayer || [];function gtag(){ dataLayer.push(arguments); }gtag(\'js\', new Date());gtag(\'config\', \'G-ZSH55Z9478\');'
        ]
    ],
    versionsConfig: {
        current: 'v3.2.x',
        versionSwitcher: false
    },
    themeConfig: {
        logo: '/logo.png',

        search: {
            provider: 'local'
        },

        nav: [
            { text: 'Home', link: '/' },
            { text: 'Guide', link: '/guide/' },
            { component: 'VersionSwitcher' }
        ],

        sidebar: sidebars,

        socialLinks: [
            { icon: 'github', link: 'https://github.com/viteplus/versions' },
            { icon: 'npm', link: 'https://www.npmjs.com/package/@viteplus/versions' }
        ],

        docFooter: {
            prev: true,
            next: true
        },
        footer: {
            message: 'Released under the Mozilla Public License 2.0',
            copyright: `Copyright © ${ new Date().getFullYear() } @viteplus/versions Contributors`
        },
        editLink: {
            pattern: ({ filePath, relativePath }: PageData) => {
                const owner = 'viteplus';
                const repo = 'versions';
                const branch = 'master';

                // GitHub blob link to the specific file
                const fileUrl = `https://github.com/${ owner }/${ repo }/blob/${ branch }/docs/${ filePath }`;

                // Pre-filled issue parameters
                const title = encodeURIComponent(`Suggestion for: ${ relativePath }`);
                const body = encodeURIComponent(
                    '### Suggested changes\n\n' +
                    `File: [${ relativePath }](${ fileUrl })\n\n` +
                    '---\n\n' +
                    '**Describe your suggestion:**\n\n'
                );
                const labels = encodeURIComponent('enhancement,documentation');

                return `https://github.com/${ owner }/${ repo }/issues/new?title=${ title }&body=${ body }&labels=${ labels }`;
            },

            text: 'Suggest changes to this page'
        }
    }
});
