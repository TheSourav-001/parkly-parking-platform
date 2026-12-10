<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

\Illuminate\Support\Facades\Schedule::call(function () {
    $windowStart = now()->addMinutes(25);
    $windowEnd = now()->addMinutes(35);
    \App\Models\Booking::whereIn('booking_status', ['confirmed', 'active'])
        ->whereBetween('planned_start_at', [$windowStart, $windowEnd])
        ->with('user')
        ->each(function ($booking) {
            if ($booking->user) {
                $booking->user->notify(new \App\Notifications\CheckInReminderNotification($booking));
            }
        });
})->everyTenMinutes()->name('parkly-checkin-reminders')->withoutOverlapping();
