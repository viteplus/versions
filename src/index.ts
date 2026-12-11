/**
 * Type-only imports erased during TypeScript compilation.
 */

import type { UserConfig } from 'vitepress';
import type { PartialConfigurationType } from '@interfaces/configuration.interface';

/**
 * Imports
 */

import { StateModel } from '@models/state.model';
import { forceInject } from '@remotex-labs/xinject';
import { parseSeo } from '@components/seo.component';
import { parseNavs } from '@components/nav.component';
import { deepMerge } from '@components/object.component';
import { parseLocale } from '@components/locale.component';
import { parseAlgolia } from '@components/search.component';
import { parseSidebars } from '@components/sidebar.component';
import { parseLatestEntry } from '@components/latest.component';
import { parseVersionLinks } from '@components/links.component';
import { parseVersioningData } from '@components/switcher.component';
import { parseRoutesComponent } from '@components/rewrites.component';
import { defaultConfiguration } from '@constants/configuration.constant';

/**
 * Export interfaces
 */

export type * from 'vitepress';
export type * from '@interfaces/nav.interface';
export type * from '@interfaces/theme.interface';
export type * from '@interfaces/locale.interface';
export type * from '@interfaces/sidebar.interface';
export type * from '@interfaces/configuration.interface';

export function defineVersionedConfig(userConfiguration: PartialConfigurationType): UserConfig {
    const config = deepMerge(defaultConfiguration, userConfiguration);
    const state = forceInject(StateModel, config).init();
    parseLocale();

    /**
     * Parse components
     */

    parseRoutesComponent();
    parseVersioningData();
    parseVersionLinks();
    parseLatestEntry();
    parseSeo();
    parseAlgolia();
    parseNavs();
    parseSidebars();

    return <UserConfig> state.vitepressConfig;
}
