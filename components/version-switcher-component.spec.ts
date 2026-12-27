/**
 * Imports
 */

import { computed, ref } from 'vue';
import { useVersion } from './version.component';
import { useVersionSwitcher } from './version-switcher.component';

/**
 * Tests
 */

const labels: Record<string, string> = { 'v1.x': 'v1.x (LTS)' };

describe('useVersionSwitcher', () => {
    let active: any;
    let versioning: any;

    beforeEach(() => {
        xJet.restoreAllMocks();

        active = ref('v1.x');
        versioning = ref({ versions: [ 'next', 'v2.x', 'v1.x' ], latestVersion: 'v2.x', hidden: [ 'next' ] });
        xJet.mock(useVersion).mockImplementation(() => <any> {
            versioning,
            version: computed(() => active.value),
            latest: computed(() => versioning.value.latestVersion),
            label: (name: string) => labels[name] ?? name,
            link: (name: string) => `/${ name }/guide.md`
        });
    });

    test('should hand its props to useVersion', () => {
        const props = { versioningPlugin: versioning.value, label: 'Version' };
        useVersionSwitcher(props);

        expect(useVersion).toHaveBeenCalledWith(props);
    });

    describe('the versions it lists', () => {
        test('should leave out the hidden versions', () => {
            expect(useVersionSwitcher({}).versions.value).toEqual([ 'v2.x', 'v1.x' ]);
        });

        test('should keep a hidden version while the reader is on it', () => {
            active.value = 'next';

            expect(useVersionSwitcher({}).versions.value).toEqual([ 'next', 'v2.x', 'v1.x' ]);
        });

        test('should list every version when none are hidden', () => {
            versioning.value = { ...versioning.value, hidden: undefined };

            expect(useVersionSwitcher({}).versions.value).toEqual([ 'next', 'v2.x', 'v1.x' ]);
        });

        test('should leave the active version out of the available ones', () => {
            expect(useVersionSwitcher({}).availableVersions.value).toEqual([ 'v2.x' ]);
        });

        test('should hand back the active version of the page', () => {
            expect(useVersionSwitcher({}).activeVersion.value).toBe('v1.x');
        });

        test.each(
            { case: 'two versions', versions: [ 'v2.x', 'v1.x' ], expected: true },
            { case: 'a single version', versions: [ 'v1.x' ], expected: false },
            { case: 'no versions', versions: [], expected: false }
        )('should report hasVersions as $expected for $case', ({ versions, expected }) => {
            versioning.value = { versions, latestVersion: 'v1.x' };

            expect(useVersionSwitcher({}).hasVersions.value).toBe(expected);
        });
    });

    describe('the text it shows', () => {
        test.each`
            version     | latestLabel     | expected
            ${ 'v2.x' }   | ${ undefined }    | ${ 'v2.x (latest)' }
            ${ 'v2.x' }   | ${ 'stable' }     | ${ 'v2.x (stable)' }
            ${ 'v2.x' }   | ${ '' }           | ${ 'v2.x' }
            ${ 'v1.x' }   | ${ undefined }    | ${ 'v1.x (LTS)' }
            ${ 'next' }   | ${ undefined }    | ${ 'next' }
        `('should show $expected for $version with the latest tag $latestLabel', ({ version, latestLabel, expected }: any) => {
            active.value = version;

            expect(useVersionSwitcher({ latestLabel }).activeVersionText.value).toBe(expected);
        });

        test('should not tag the latest version whose label already reads as the tag', () => {
            labels.Latest = 'Latest';
            versioning.value = { versions: [ 'Latest', 'v1.x' ], latestVersion: 'Latest' };
            active.value = 'Latest';

            try {
                expect(useVersionSwitcher({}).activeVersionText.value).toBe('Latest');
            } finally {
                delete labels.Latest;
            }
        });

        test('should follow the active version as it changes', () => {
            const { activeVersionText } = useVersionSwitcher({});
            active.value = 'v2.x';

            expect(activeVersionText.value).toBe('v2.x (latest)');
        });
    });

    describe('createVersionMenuItem', () => {
        test('should pair the text of a version with its link', () => {
            expect(useVersionSwitcher({}).createVersionMenuItem('v2.x')).toEqual({ text: 'v2.x (latest)', link: '/v2.x/guide.md' });
        });

        test('should use the label of a version without a latest tag', () => {
            expect(useVersionSwitcher({}).createVersionMenuItem('v1.x')).toEqual({ text: 'v1.x (LTS)', link: '/v1.x/guide.md' });
        });
    });

    describe('toggle', () => {
        test('should start closed', () => {
            expect(useVersionSwitcher({}).isOpen.value).toBe(false);
        });

        test('should open and close the dropdown in turn', () => {
            const { isOpen, toggle } = useVersionSwitcher({});
            toggle();
            const opened = isOpen.value;
            toggle();

            expect(opened).toBe(true);
            expect(isOpen.value).toBe(false);
        });
    });
});
