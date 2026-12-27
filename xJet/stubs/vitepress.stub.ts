/**
 * Exports
 */

/**
 * Stands in for the `useData` composable of VitePress inside the specs.
 *
 * @remarks
 * The client entry of VitePress imports the virtual modules that only a VitePress build serves, such as `@siteData`,
 * so the specs bundle this stub instead, through the `vitepress` alias of `xJet/config.xjet.ts`.
 * A spec gives it the data it needs with `xJet.mock(useData)`.
 *
 * @throws Error - Always, when a spec reads the site data without mocking it first
 *
 * @since 3.3.0
 */

export function useData(): never {
    throw new Error('useData is a test stub: mock it with xJet.mock(useData)');
}
