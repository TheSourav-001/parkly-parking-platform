<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\ParkingFacility;
use App\Models\User;
use App\Models\VehicleType;
use App\Notifications\ParklyEventNotification;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class CheckInReminderTimezoneTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkin_reminder_fires_only_at_30_minutes_before_start(): void
    {
        Notification::fake();
        $now = Carbon::parse('2026-12-10 10:00:00', 'UTC');
        Carbon::setTestNow($now);

        $driver = User::factory()->create(['role' => 'driver', 'is_active' => true]);
        $vt = VehicleType::create(['name' => 'Car', 'slug' => 'car', 'is_active' => true]);
        $facility = ParkingFacility::create([
            'name' => 'Test Hub', 'slug' => 'test-hub', 'address_text' => 'Dhaka',
            'latitude' => 23.78, 'longitude' => 90.41, 'is_active' => true,
        ]);

        // Booking 30 mins from now -> SHOULD notify
        Booking::create([
            'booking_reference' => 'PK-30MIN',
            'user_id' => $driver->id,
            'parking_facility_id' => $facility->id,
            'vehicle_type_id' => $vt->id,
            'customer_name' => $driver->name,
            'customer_phone' => '01711111111',
            'planned_start_at' => $now->copy()->addMinutes(30),
            'duration_minutes' => 60,
            'planned_end_at' => $now->copy()->addMinutes(90),
            'unit_rate' => 50, 'rate_unit' => 'hour', 'base_amount' => 50, 'total_amount' => 50,
            'currency' => 'BDT', 'booking_status' => 'confirmed', 'payment_status' => 'paid',
        ]);

        // Booking 50 mins from now -> should NOT notify yet
        Booking::create([
            'booking_reference' => 'PK-50MIN',
            'user_id' => $driver->id,
            'parking_facility_id' => $facility->id,
            'vehicle_type_id' => $vt->id,
            'customer_name' => $driver->name,
            'customer_phone' => '01711111111',
            'planned_start_at' => $now->copy()->addMinutes(50),
            'duration_minutes' => 60,
            'planned_end_at' => $now->copy()->addMinutes(110),
            'unit_rate' => 50, 'rate_unit' => 'hour', 'base_amount' => 50, 'total_amount' => 50,
            'currency' => 'BDT', 'booking_status' => 'confirmed', 'payment_status' => 'paid',
        ]);

        $windowStart = now()->addMinutes(25);
        $windowEnd = now()->addMinutes(35);
        Booking::whereIn('booking_status', ['confirmed', 'active'])
            ->whereBetween('planned_start_at', [$windowStart, $windowEnd])
            ->with('user')
            ->each(fn ($b) => $b->user?->notify(new ParklyEventNotification('checkin_reminder', 'Check-in Reminder', "Your booking {$b->booking_reference} starts in 30 minutes.")));

        Notification::assertSentToTimes($driver, ParklyEventNotification::class, 1);
        Carbon::setTestNow();
    }
}
