import '../css/app.css';
import { createInertiaApp, router } from '@inertiajs/react';
import { echo } from '@inertiajs/react/echo';
import { configureEcho } from '@laravel/echo-react';
import Pusher from 'pusher-js';

if (typeof window !== 'undefined') {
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

    router.on('networkError', () => {
        router.flash('offline', 'You appear to be offline. Check your connection and try again.');
    });
}

void createInertiaApp({
    serverHead: true,
    live: typeof window !== 'undefined' ? echo() : undefined,
    progress: {
        color: '#0f172a',
    },
});
