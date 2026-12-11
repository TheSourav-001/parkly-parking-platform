<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Configured for Parkly Vue 3 SPA first-party cookie-based authentication.
    | When supports_credentials is true, allowed_origins cannot be wildcard (*).
    | Local development uses http://localhost:5173 consistently.
    |
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_unique(array_filter(array_merge(
        array_map('trim', explode(',', env('CORS_ALLOWED_ORIGINS', ''))),
        [
            'http://localhost:5173',
            'http://localhost:5174',
            'http://127.0.0.1:5173',
            'http://127.0.0.1:5174',
            'https://parkly-parking-platform.vercel.app',
        ]
    )))),

    'allowed_origins_patterns' => [
        '#^https://parkly-parking-platform(-[a-z0-9-]+)?\.vercel\.app$#i',
    ],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => true,

];
