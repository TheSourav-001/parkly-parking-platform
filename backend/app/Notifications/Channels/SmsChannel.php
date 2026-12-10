<?php

namespace App\Notifications\Channels;

use App\Services\Sms\SmsManager;
use Illuminate\Notifications\Notification;

class SmsChannel
{
    public function __construct(private readonly SmsManager $sms)
    {
    }

    public function send(object $notifiable, Notification $notification): void
    {
        if (!method_exists($notification, 'toSms')) {
            return;
        }

        $phone = $notifiable->phone ?? $notifiable->phone_number ?? null;
        if (!$phone) {
            return;
        }

        $payload = $notification->toSms($notifiable);
        if (!$payload || empty($payload['message'])) {
            return;
        }

        $this->sms->send(
            (string) $phone,
            (string) $payload['message'],
            $notifiable->id ?? null,
            (string) ($payload['event_type'] ?? 'general')
        );
    }
}

