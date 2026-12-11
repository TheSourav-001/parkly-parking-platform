<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\FacilityAvailability;
use App\Models\FacilityVehicleRate;
use App\Models\ParkingFacility;
use App\Models\Payment;
use App\Models\User;
use App\Models\VehicleType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OperatorDashboardApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_overview_reports_owned_facility_booking_and_verified_payment_metrics(): void
    {
        $operator = $this->createOperator();
        $otherOperator = $this->createOperator();
        $activeFacility = $this->createFacility($operator, 'active-facility', true);
        $inactiveFacility = $this->createFacility($operator, 'inactive-facility', false);
        $otherFacility = $this->createFacility($otherOperator, 'other-facility', true);

        $currentBooking = $this->createBooking($activeFacility, 'confirmed', now()->subMinutes(20), now()->addMinutes(40));
        $completedBooking = $this->createBooking($inactiveFacility, 'completed', now()->subDays(2), now()->subDays(1));
        $this->createBooking($otherFacility, 'confirmed', now()->subMinutes(20), now()->addMinutes(40));

        $this->createPayment($currentBooking, 'paid', now(), 125.50, 'BDT');
        $this->createPayment($completedBooking, 'initiated', null, 50, 'BDT');

        $this->actingAs($operator)
            ->getJson('/api/v1/operator/dashboard/overview')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.facilities.total', 2)
            ->assertJsonPath('data.facilities.active', 1)
            ->assertJsonPath('data.facilities.inactive', 1)
            ->assertJsonPath('data.bookings.total', 2)
            ->assertJsonPath('data.bookings.current', 1)
            ->assertJsonPath('data.bookings.completed', 1)
            ->assertJsonPath('data.verified_payments.0.currency', 'BDT')
            ->assertJsonPath('data.verified_payments.0.amount', '125.50')
            ->assertJsonMissingPath('data.pending_facilities');
    }

    public function test_facility_list_includes_rates_availability_and_only_owned_facilities(): void
    {
        $operator = $this->createOperator();
        $otherOperator = $this->createOperator();
        $facility = $this->createFacility($operator, 'owned-facility', false);
        $this->createFacility($otherOperator, 'other-facility', true);
        $vehicleType = $this->createVehicleType();

        FacilityVehicleRate::create([
            'parking_facility_id' => $facility->id,
            'vehicle_type_id' => $vehicleType->id,
            'rate_amount' => 80,
            'rate_unit' => 'hour',
            'min_charge_amount' => 0,
            'currency' => 'BDT',
            'is_active' => true,
        ]);
        FacilityAvailability::create([
            'parking_facility_id' => $facility->id,
            'vehicle_type_id' => $vehicleType->id,
            'total_slots' => 12,
            'available_slots' => 7,
            'last_updated_at' => now(),
        ]);

        $this->actingAs($operator)
            ->getJson('/api/v1/operator/facilities')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.status', 'inactive')
            ->assertJsonPath('data.0.vehicle_rates.0.rate_amount', '80.00')
            ->assertJsonPath('data.0.vehicle_rates.0.vehicle_type.slug', 'car')
            ->assertJsonPath('data.0.availability.0.available_slots', 7)
            ->assertJsonMissing(['slug' => 'other-facility'])
            ->assertJsonMissingPath('data.0.created_by');
    }

    public function test_booking_list_is_owner_scoped_paginated_and_filterable(): void
    {
        $operator = $this->createOperator();
        $otherOperator = $this->createOperator();
        $facility = $this->createFacility($operator, 'booking-facility');
        $otherFacility = $this->createFacility($otherOperator, 'foreign-booking-facility');
        $this->createBooking($facility, 'confirmed', now()->addDay(), now()->addDays(1), 'OWN-BOOKING-1');
        $this->createBooking($facility, 'completed', now()->subDays(2), now()->subDay(), 'OWN-BOOKING-2');
        $this->createBooking($otherFacility, 'confirmed', now()->addDay(), now()->addDays(1), 'FOREIGN-BOOKING');

        $this->actingAs($operator)
            ->getJson('/api/v1/operator/bookings?status=confirmed&facility_id='.$facility->id.'&per_page=1')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.booking_reference', 'OWN-BOOKING-1')
            ->assertJsonPath('data.0.facility.id', $facility->id)
            ->assertJsonPath('data.0.vehicle_type.slug', 'car')
            ->assertJsonPath('data.0.customer.name', 'Test Customer')
            ->assertJsonMissingPath('data.0.customer.email')
            ->assertJsonMissing(['booking_reference' => 'FOREIGN-BOOKING'])
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonPath('meta.total', 1);
    }

    public function test_booking_list_rejects_another_operators_facility_filter(): void
    {
        $operator = $this->createOperator();
        $otherFacility = $this->createFacility($this->createOperator(), 'foreign-filter-facility');

        $this->actingAs($operator)
            ->getJson('/api/v1/operator/bookings?facility_id='.$otherFacility->id)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('facility_id');
    }

    public function test_overview_and_bookings_reject_guests_drivers_and_inactive_operators(): void
    {
        foreach (['/api/v1/operator/dashboard/overview', '/api/v1/operator/bookings'] as $endpoint) {
            $this->app['auth']->forgetGuards();
            $this->getJson($endpoint)->assertUnauthorized();

            $driver = User::factory()->create([
                'role' => 'driver',
                'is_active' => true,
            ]);
            $this->actingAs($driver)->getJson($endpoint)->assertForbidden();

            $inactiveOperator = $this->createOperator(false);
            $this->actingAs($inactiveOperator)->getJson($endpoint)->assertForbidden();
        }
    }

    private function createOperator(bool $active = true): User
    {
        return User::factory()->create([
            'role' => 'operator',
            'is_active' => $active,
        ]);
    }

    private function createFacility(User $owner, string $slug, bool $active = true): ParkingFacility
    {
        return ParkingFacility::create([
            'name' => "Facility {$slug}",
            'slug' => $slug,
            'address_text' => 'Dhaka',
            'latitude' => 23.8103,
            'longitude' => 90.4125,
            'is_active' => $active,
            'created_by' => $owner->id,
        ]);
    }

    private function createVehicleType(): VehicleType
    {
        return VehicleType::firstOrCreate(
            ['slug' => 'car'],
            ['name' => 'Car', 'is_active' => true]
        );
    }

    private function createBooking(
        ParkingFacility $facility,
        string $status,
        $start,
        $end,
        ?string $reference = null
    ): Booking {
        return Booking::create([
            'booking_reference' => $reference ?? 'BOOKING-'.strtoupper(uniqid()),
            'parking_facility_id' => $facility->id,
            'vehicle_type_id' => $this->createVehicleType()->id,
            'vehicle_plate_number' => 'DHK-1234',
            'customer_name' => 'Test Customer',
            'customer_phone' => '01700000000',
            'customer_email' => 'customer@example.com',
            'planned_start_at' => $start,
            'duration_minutes' => 60,
            'planned_end_at' => $end,
            'unit_rate' => 80,
            'rate_unit' => 'hour',
            'base_amount' => 80,
            'total_amount' => 80,
            'currency' => 'BDT',
            'booking_status' => $status,
            'payment_status' => 'initiated',
        ]);
    }

    private function createPayment(Booking $booking, string $status, $verifiedAt, float $amount, string $currency): Payment
    {
        return Payment::create([
            'booking_id' => $booking->id,
            'transaction_reference' => 'TXN-'.strtoupper(uniqid()),
            'provider' => 'test',
            'amount' => $amount,
            'currency' => $currency,
            'payment_status' => $status,
            'initiated_at' => now(),
            'verified_at' => $verifiedAt,
        ]);
    }
}
