<?php

namespace Tests\Feature;

use App\Models\FacilityAvailability;
use App\Models\ParkingFacility;
use App\Models\FacilityVehicleRate;
use App\Models\User;
use App\Models\VehicleType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BookingConcurrencyTest extends TestCase
{
    use RefreshDatabase;

    public function test_last_slot_allows_only_one_booking_and_rejects_second(): void
    {
        $driver1 = User::factory()->create(['role' => 'driver', 'is_active' => true]);
        $driver2 = User::factory()->create(['role' => 'driver', 'is_active' => true]);
        $vt = VehicleType::create(['name' => 'Car / Sedan', 'slug' => 'car-sedan', 'is_active' => true]);

        $facility = ParkingFacility::create([
            'name' => 'Test Hub',
            'slug' => 'test-hub',
            'address_text' => 'Gulshan 1, Dhaka',
            'latitude' => 23.7808,
            'longitude' => 90.4161,
            'is_active' => true,
        ]);

        FacilityVehicleRate::create([
            'parking_facility_id' => $facility->id,
            'vehicle_type_id' => $vt->id,
            'rate_unit' => 'hour',
            'rate_amount' => 50,
            'is_active' => true,
        ]);

        $availability = FacilityAvailability::create([
            'parking_facility_id' => $facility->id,
            'vehicle_type_id' => $vt->id,
            'total_slots' => 1,
            'available_slots' => 1,
            'last_updated_at' => now(),
        ]);

        $start = now()->addHours(2)->toIso8601String();

        $res1 = $this->actingAs($driver1)->postJson('/api/v1/bookings', [
            'parking_facility_id' => $facility->id,
            'vehicle_type_id' => $vt->id,
            'vehicle_plate_number' => 'DHA-11-2233',
            'customer_name' => $driver1->name,
            'customer_phone' => '01711111111',
            'planned_start_at' => $start,
            'duration_minutes' => 60,
        ]);
        $res1->assertStatus(201);

        $res2 = $this->actingAs($driver2)->postJson('/api/v1/bookings', [
            'parking_facility_id' => $facility->id,
            'vehicle_type_id' => $vt->id,
            'vehicle_plate_number' => 'DHA-11-4455',
            'customer_name' => $driver2->name,
            'customer_phone' => '01722222222',
            'planned_start_at' => $start,
            'duration_minutes' => 60,
        ]);
        $res2->assertStatus(422);

        $this->assertEquals(0, $availability->fresh()->available_slots);
    }
}
