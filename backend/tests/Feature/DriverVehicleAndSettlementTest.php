<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\VehicleType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DriverVehicleAndSettlementTest extends TestCase
{
    use RefreshDatabase;

    public function test_driver_can_crud_vehicles_and_duplicate_plate_is_blocked(): void
    {
        $driver = User::factory()->create(['role' => 'driver', 'is_active' => true]);
        $vt = VehicleType::create(['name' => 'Car / Sedan', 'slug' => 'car-sedan', 'is_active' => true]);

        $create = $this->actingAs($driver)->postJson('/api/v1/driver/vehicles', [
            'vehicle_type_id' => $vt->id,
            'plate_number' => 'DHA-11-2233',
            'nickname' => 'My Sedan',
        ]);
        $create->assertStatus(201);
        $id = $create->json('data.id');

        // Duplicate plate blocked
        $dup = $this->actingAs($driver)->postJson('/api/v1/driver/vehicles', [
            'vehicle_type_id' => $vt->id,
            'plate_number' => 'DHA-11-2233',
        ]);
        $dup->assertStatus(422);

        // Update
        $this->actingAs($driver)->putJson("/api/v1/driver/vehicles/{$id}", [
            'vehicle_type_id' => $vt->id,
            'plate_number' => 'DHA-11-9999',
            'nickname' => 'Updated Sedan',
        ])->assertOk();

        // Delete
        $this->actingAs($driver)->deleteJson("/api/v1/driver/vehicles/{$id}")->assertOk();
    }

    public function test_operator_overview_exposes_configured_commission_rate(): void
    {
        $operator = User::factory()->create(['role' => 'operator', 'is_active' => true]);
        $res = $this->actingAs($operator)->getJson('/api/v1/operator/dashboard/overview');
        $res->assertOk();
        $this->assertEquals(config('parkly.operator_commission_rate'), $res->json('data.commission_rate'));
    }

    public function test_settlement_endpoint_counts_only_paid_non_refunded_bookings(): void
    {
        $operator = User::factory()->create(['role' => 'operator', 'is_active' => true]);
        $driver = User::factory()->create(['role' => 'driver', 'is_active' => true]);
        $vt = VehicleType::create(['name' => 'Car', 'slug' => 'car', 'is_active' => true]);
        $facility = \App\Models\ParkingFacility::create([
            'name' => 'Op Hub', 'slug' => 'op-hub', 'address_text' => 'Dhaka',
            'latitude' => 23.78, 'longitude' => 90.41, 'is_active' => true, 'created_by' => $operator->id,
        ]);

        $base = [
            'user_id' => $driver->id, 'parking_facility_id' => $facility->id, 'vehicle_type_id' => $vt->id,
            'customer_name' => $driver->name, 'customer_phone' => '01711111111',
            'planned_start_at' => now()->addHour(), 'duration_minutes' => 60, 'planned_end_at' => now()->addHours(2),
            'unit_rate' => 100, 'rate_unit' => 'hour', 'base_amount' => 100, 'total_amount' => 100, 'currency' => 'BDT',
        ];

        \App\Models\Booking::create([...$base, 'booking_reference' => 'PK-PAID', 'booking_status' => 'confirmed', 'payment_status' => 'paid']);
        \App\Models\Booking::create([...$base, 'booking_reference' => 'PK-REF', 'booking_status' => 'refunded', 'payment_status' => 'paid']);
        \App\Models\Booking::create([...$base, 'booking_reference' => 'PK-CAN', 'booking_status' => 'cancelled', 'payment_status' => 'paid']);

        $res = $this->actingAs($operator)->getJson('/api/v1/operator/dashboard/settlements?period=all');
        $res->assertOk();
        $this->assertEquals(1, $res->json('data.count'));
        $this->assertEquals(100, $res->json('data.gross'));
        $this->assertEquals(10, $res->json('data.commission'));
        $this->assertEquals(90, $res->json('data.net_payable'));
    }
}

