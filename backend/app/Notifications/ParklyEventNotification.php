<?php

namespace App\Notifications;

use App\Notifications\Channels\SmsChannel;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ParklyEventNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly string $eventType,
        public readonly string $title,
        public readonly string $message,
        public readonly ?string $actionUrl = null,
        public readonly ?string $actionLabel = null,
        public readonly ?string $smsText = null,
        public readonly bool $isCritical = false,
        public readonly array $meta = [],
    ) {
    }

    public function via(object $notifiable): array
    {
        $prefs = is_array($notifiable->notification_preferences ?? null)
            ? $notifiable->notification_preferences
            : ['in_app' => true, 'email' => true, 'sms' => true];

        $channels = [];

        if ($this->isCritical || ($prefs['in_app'] ?? true)) {
            $channels[] = 'database';
        }
        if (($this->isCritical || ($prefs['email'] ?? true)) && !empty($notifiable->email)) {
            $channels[] = 'mail';
        }
        if ($this->smsText && ($this->isCritical || ($prefs['sms'] ?? true)) && !empty($notifiable->phone)) {
            $channels[] = SmsChannel::class;
        }

        return $channels;
    }

    public function toMail(object $notifiable): MailMessage
    {
        $mail = (new MailMessage)
            ->subject("Parkly — {$this->title}")
            ->greeting("Hello " . ($notifiable->name ?? 'Driver') . ",")
            ->line($this->message);

        if ($this->actionUrl) {
            $mail->action($this->actionLabel ?? 'View Details', url($this->actionUrl));
        }

        return $mail->line('Thank you for using Parkly Smart Parking.');
    }

    public function toSms(object $notifiable): array
    {
        return [
            'event_type' => $this->eventType,
            'message' => $this->smsText ?? "Parkly: {$this->title} - {$this->message}",
        ];
    }

    public function toArray(object $notifiable): array
    {
        return [
            'event_type' => $this->eventType,
            'title' => $this->title,
            'message' => $this->message,
            'action_url' => $this->actionUrl,
            'action_label' => $this->actionLabel,
            'meta' => $this->meta,
        ];
    }
}

