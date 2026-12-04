import '@inertiajs/core';

import type { SharedProps } from './shipyard';

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: SharedProps;
        layoutProps: {
            project?: string;
            wide?: boolean;
        };
        flashDataType: {
            toast?: string;
            api_token?: string;
            status?: string;
        };
    }
}
