/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { xJetConfig } from '@remotex-labs/xjet';

/**
 * Config
 */

export default {
    parallel: 5,
    logLevel: 'debug',
    coverageAll: true,
    coverageInclude: [ 'src/**', 'components/**' ],
    build: {
        platform: 'node',
        external: [ 'vue' ],
        alias: { vitepress: './xJet/stubs/vitepress.stub.ts' }
    }
} satisfies xJetConfig;
