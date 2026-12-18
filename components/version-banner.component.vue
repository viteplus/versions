<script setup lang="ts">

/**
 * Imports
 */

import { computed, onMounted, ref, watch } from 'vue';
import { useVersion } from './version.component';
import VPLink from 'vitepress/dist/client/theme-default/components/VPLink.vue';

/**
 * A color tone of the banner.
 *
 * @remarks
 * The built-in tones follow the default theme's colors: `info`, `note`, `tip`, `success`, `important`, `warning`,
 * `caution`, `danger`, and `error`, the same as `danger`. Any other name becomes a class on the banner, so a theme
 * can style a tone of its own.
 *
 * @since 3.3.0
 */

export type VersionBannerTypeType =
    | 'info' | 'note' | 'tip' | 'success' | 'important' | 'warning' | 'caution' | 'danger' | 'error'
    | (string & Record<never, never>);

/**
 * The banner of one version, set apart from the defaults through the `versions` prop.
 *
 * @remarks
 * Every field is optional and falls back to the banner's own prop: `text` to `text` or `prereleaseText`, `type`
 * to `type` or `prereleaseType`, and `color` to `color` or `prereleaseColor`, whichever the version's place calls for.
 *
 * @example
 * ```ts
 * { text: '{version} is a beta release, things may still change.', type: 'tip' }
 * ```
 *
 * @since 3.3.0
 */

export interface VersionBannerVersionInterface {
    text?: string;
    linkText?: string;
    type?: VersionBannerTypeType;
    color?: string;
}

/**
 * The props of the banner.
 *
 * @remarks
 * In the texts, `{version}` stands for the version of the page and `{latest}` for the latest one.
 * `text`, `type`, and `color` apply on a version older than the latest, and the `prerelease` ones on a version newer
 * than it. `color` and `prereleaseColor` take any CSS color and build the tone from it.
 * `versions` gives a single version its own banner, keyed by version name, or hides it with `false`.
 * `dismissible` adds a close button; the choice holds for that version until the browser tab closes.
 *
 * @since 3.2.0
 */

const props = withDefaults(defineProps<{
    text?: string;
    prereleaseText?: string;
    linkText?: string;
    type?: VersionBannerTypeType;
    prereleaseType?: VersionBannerTypeType;
    color?: string;
    prereleaseColor?: string;
    versions?: Record<string, VersionBannerVersionInterface | false>;
    dismissible?: boolean;
    dismissLabel?: string;
}>(), {
    text: 'You are reading the documentation of {version}, which is no longer the latest version.',
    prereleaseText: 'You are reading the documentation of {version}, which is newer than the latest stable version.',
    linkText: 'Go to {latest}',
    type: 'warning',
    prereleaseType: 'warning',
    color: undefined,
    prereleaseColor: undefined,
    versions: () => ({}),
    dismissible: false,
    dismissLabel: 'Dismiss'
});

/**
 * The version of the page and the link to the same page in the latest version.
 *
 * @see useVersion
 * @since 3.2.0
 */

const { version, latest, isLatest, isPrerelease, label, link } = useVersion();

/**
 * Whether the reader closed the banner for the version of the page.
 *
 * @remarks
 * It is read after mount, since the session storage does not exist while the page renders on the server.
 *
 * @since 3.3.0
 */

const dismissed = ref(false);

/**
 * The session storage key that remembers a closed banner for a version.
 *
 * @param name - The name of the version
 * @returns The key for that version
 *
 * @since 3.3.0
 */

function storageKey(name: string): string {
    return `vp-version-banner:${ name }`;
}

/**
 * Reads whether the banner of the page's version was closed in this browser tab.
 *
 * @since 3.3.0
 */

function restore(): void {
    try {
        dismissed.value = props.dismissible && sessionStorage.getItem(storageKey(version.value)) === '1';
    } catch {
        dismissed.value = false;
    }
}

/**
 * Hides the banner and remembers it for the page's version.
 *
 * @since 3.3.0
 */

function dismiss(): void {
    dismissed.value = true;

    try {
        sessionStorage.setItem(storageKey(version.value), '1');
    } catch {
        // storage can be blocked; the banner then stays hidden until the next navigation
    }
}

onMounted(restore);
watch(version, restore);

/**
 * The text, link text, tone, and color of the banner on the page's version, or `undefined` when it shows none.
 *
 * @remarks
 * The defaults follow the version's place, older or newer than the latest, and an entry of `versions` for the version
 * replaces any of them. The latest version, and a version whose entry is `false`, show no banner.
 *
 * @since 3.3.0
 */

const banner = computed((): Required<VersionBannerVersionInterface> | undefined => {
    const own = props.versions[version.value];
    if (isLatest.value || own === false) return undefined;

    const newer = isPrerelease.value;

    return {
        text: own?.text ?? (newer ? props.prereleaseText : props.text),
        linkText: own?.linkText ?? props.linkText,
        type: own?.type ?? (newer ? props.prereleaseType : props.type),
        color: own?.color ?? (newer ? props.prereleaseColor : props.color) ?? ''
    };
});

/**
 * The tone variables built from `color` or `prereleaseColor`, whichever applies to the page.
 *
 * @remarks
 * The link takes the color itself, its hover mixes in the text color, and the background is a faint wash of it,
 * so a single color reads well on both the light and the dark background.
 *
 * @since 3.3.0
 */

const toneStyle = computed((): Record<string, string> | undefined => {
    const color = banner.value?.color;
    if (!color) return undefined;

    return {
        '--vp-version-banner-tone-1': color,
        '--vp-version-banner-tone-2': `color-mix(in srgb, ${ color } 75%, var(--vp-c-text-1))`,
        '--vp-version-banner-tone-soft': `color-mix(in srgb, ${ color } 16%, transparent)`
    };
});

/**
 * Puts the version labels into a text.
 *
 * @param text - A text that may hold `{version}` and `{latest}`
 * @returns The text with both placeholders replaced by the labels of the versions
 *
 * @remarks
 * The labels follow the `label` of `versionsConfig.versions`, so a renamed version reads the same as in the switcher.
 *
 * @since 3.2.0
 */

function fill(text: string): string {
    return text.replaceAll('{version}', label(version.value)).replaceAll('{latest}', label(latest.value));
}
</script>

<template>
    <div
        v-if="banner && !dismissed"
        class="VPVersionBanner"
        :class="[banner.type, { dismissible: props.dismissible }]"
        :style="toneStyle"
        role="note"
    >
        <span class="text" :title="fill(banner.text)">{{ fill(banner.text) }}</span>
        <VPLink class="link" :href="link(latest)">{{ fill(banner.linkText) }}</VPLink>
        <button
            v-if="props.dismissible"
            class="dismiss"
            type="button"
            :aria-label="props.dismissLabel"
            :title="props.dismissLabel"
            @click="dismiss"
        >
            ×
        </button>
    </div>
</template>

<style src="./styles/version-banner.css"></style>
