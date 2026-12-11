<script setup lang="ts">

/**
 * Imports
 */

import { useVersion } from './version.component';
import VPLink from 'vitepress/dist/client/theme-default/components/VPLink.vue';

/**
 * The texts of the banner, where `{version}` stands for the version of the page and `{latest}` for the latest one.
 *
 * @since 3.2.0
 */

const props = withDefaults(defineProps<{ text?: string; prereleaseText?: string; linkText?: string }>(), {
    text: 'You are reading the documentation of {version}, which is no longer the latest version.',
    prereleaseText: 'You are reading the documentation of {version}, which is not released yet.',
    linkText: 'Go to {latest}'
});

/**
 * The version of the page and the link to the same page in the latest version.
 *
 * @see useVersion
 * @since 3.2.0
 */

const { version, latest, isLatest, isPrerelease, label, link } = useVersion();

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
    <div v-if="!isLatest" class="VPVersionBanner" role="note">
        <span class="text">{{ fill(isPrerelease ? props.prereleaseText : props.text) }}</span>
        <VPLink class="link" :href="link(latest)">{{ fill(props.linkText) }}</VPLink>
    </div>
</template>

<style src="./styles/version-banner.css"></style>
