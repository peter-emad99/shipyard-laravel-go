import '@inertiajs/core';

import type { SharedProps } from './shipyard';

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: SharedProps;
        flashDataType: {
            toast?: string;
            api_token?: string;
            status?: string;
        };
    }
}
