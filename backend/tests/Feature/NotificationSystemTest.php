<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\Channels\SmsChannel;
use App\Notifications\ParklyEventNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NotificationSystemTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_notifications(): void
    {
        $this->getJson('/api/v1/notifications')->assertStatus(401);
    }

    public function test_notification_respects_user_channel_preferences(): void
    {
        $user = new User([
            'name' => 'Test Driver',
            'email' => 'driver@example.com',
            'phone' => '+8801700000000',
            'notification_preferences' => [
                'in_app' => true,
                'email' => false,
                'sms' => false,
            ],
        ]);

        $notif = new ParklyEventNotification(
            eventType: 'booking_created',
            title: 'Booking Created',
            message: 'Your bay is reserved.',
            smsText: 'Parkly: Reserved.'
        );

        $channels = $notif->via($user);
        $this->assertContains('database', $channels);
        $this->assertNotContains('mail', $channels);
        $this->assertNotContains(SmsChannel::class, $channels);
    }

    public function test_critical_notification_overrides_disabled_preferences(): void
    {
        $user = new User([
            'name' => 'Test Driver',
            'email' => 'driver@example.com',
            'phone' => '+8801700000000',
            'notification_preferences' => [
                'in_app' => false,
                'email' => false,
                'sms' => false,
            ],
        ]);

        $notif = new ParklyEventNotification(
            eventType: 'payment_succeeded',
            title: 'Payment Confirmed',
            message: 'Payment received.',
            smsText: 'Parkly: Paid.',
            isCritical: true
        );

        $channels = $notif->via($user);
        $this->assertContains('database', $channels);
        $this->assertContains('mail', $channels);
        $this->assertContains(SmsChannel::class, $channels);
    }
}

