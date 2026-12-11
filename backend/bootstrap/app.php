<?php

use App\Http\Middleware\EnsureActiveOperator;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->trustProxies(at: '*');
        // Guest auth endpoints are throttled and credential-protected. Exempting them from CSRF
        // prevents "CSRF token mismatch" caused by stale/raced session cookies on first login.
        $middleware->validateCsrfTokens(except: [
            'api/v1/auth/login',
            'api/v1/auth/register',
            'api/v1/auth/forgot-password',
            'api/v1/auth/reset-password',
        ]);
        // Enable Sanctum's cookie-based SPA authentication for API routes
        $middleware->statefulApi();
        $middleware->alias([
            'active.operator' => EnsureActiveOperator::class,
            'admin' => \App\Http\Middleware\AdminMiddleware::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })->create();
