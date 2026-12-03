import '../css/app.css';
import { createInertiaApp, router } from '@inertiajs/react';
import { echo } from '@inertiajs/react/echo';
import { configureEcho } from '@laravel/echo-react';
import Pusher from 'pusher-js';
import { toast } from 'sonner';

import AppLayout from './layouts/AppLayout';
import GuestLayout from './layouts/GuestLayout';

const realtime = Boolean(import.meta.env.VITE_REVERB_APP_KEY);

if (realtime && typeof window !== 'undefined') {
    (window as unknown as { Pusher?: typeof Pusher }).Pusher = Pusher;

    configureEcho({
        broadcaster: 'reverb',
        key: import.meta.env.VITE_REVERB_APP_KEY,
        wsHost: import.meta.env.VITE_REVERB_HOST || window.location.hostname,
        wsPort: Number(import.meta.env.VITE_REVERB_PORT || 8080),
        wssPort: Number(import.meta.env.VITE_REVERB_PORT || 8080),
        forceTLS: (import.meta.env.VITE_REVERB_SCHEME || 'http') === 'https',
        enabledTransports: ['ws', 'wss'],
        namespace: false,
    });
}

void createInertiaApp({
    serverHead: true,
    progress: {
        color: '#7c3aed',
    },
    layout: (name) => {
        if (name === 'Welcome' || name === 'Error') return undefined;
        if (name.startsWith('auth/')) return GuestLayout;
        return AppLayout;
    },
    defaults: {
        prefetch: { cacheFor: '30s', hoverDelay: 75 },
        visitOptions: (_href, options) => ({
            ...options,
            viewTransition: options.viewTransition ?? isPageNavigation(options),
        }),
    },
    ...(realtime ? { live: echo() } : {}),
});

type VisitOptions = NonNullable<Parameters<typeof router.visit>[1]>;

function isPageNavigation(options: VisitOptions): boolean {
    return (
        (options.method ?? 'get') === 'get' &&
        !options.async &&
        !options.preserveState &&
        !options.only?.length &&
        !options.except?.length
    );
}

if (typeof document !== 'undefined') {
    router.on('finish', ({ detail: { visit } }) => {
        if (visit.method !== 'get' && visit.invalidateCacheTags.length === 0) router.flushAll();
    });
}

if (typeof document !== 'undefined') {
    router.on('networkError', () => {
        toast.error('Can’t reach the server. Check your connection and try again.', { id: 'offline' });
        return false;
    });
}

if (import.meta.env.DEV && typeof document !== 'undefined') {
    document.addEventListener('laravel:restarted', (event) => {
        event.preventDefault();
        router.reload();
    });
}
