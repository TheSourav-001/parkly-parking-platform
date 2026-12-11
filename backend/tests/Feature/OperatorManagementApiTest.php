<?php

namespace Tests\Feature;

use App\Models\ParkingFacility;
use App\Models\Location;
use App\Models\User;
use App\Models\VehicleType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OperatorManagementApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_operator_can_create_facility_but_cannot_choose_owner_or_activation(): void
    {
        $operator = $this->createOperator();
        $division = Location::create(['name' => 'Dhaka', 'type' => 'division', 'slug' => 'dhaka']);
        $district = Location::create(['parent_id' => $division->id, 'name' => 'Dhaka', 'type' => 'district', 'slug' => 'dhaka']);
        $thana = Location::create(['parent_id' => $district->id, 'name' => 'Gulshan', 'type' => 'thana', 'slug' => 'gulshan']);
        $area = Location::create(['parent_id' => $thana->id, 'name' => 'Gulshan 2', 'type' => 'area', 'slug' => 'gulshan-2']);

        $response = $this->actingAs($operator)
            ->postJson('/api/v1/operator/facilities', [
                ...$this->facilityPayload(),
                'location_id' => $area->id,
                'division_id' => $division->id,
                'district_id' => $district->id,
                'thana_id' => $thana->id,
                'area_id' => $area->id,
            ]);

        $response->assertCreated()
            ->assertJsonPath('data.is_active', false)
            ->assertJsonPath('data.status', 'inactive')
            ->assertJsonPath('data.location_id', $area->id)
            ->assertJsonPath('data.division_id', $division->id)
            ->assertJsonPath('data.district_id', $district->id)
            ->assertJsonPath('data.thana_id', $thana->id)
            ->assertJsonPath('data.area_id', $area->id);

        $this->assertDatabaseHas('parking_facilities', [
            'id' => $response->json('data.id'),
            'created_by' => $operator->id,
            'updated_by' => null,
            'is_active' => false,
        ]);

        $this->getJson('/api/v1/facilities')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $otherOperator = $this->createOperator();
        $this->actingAs($operator)
            ->postJson('/api/v1/operator/facilities', [
                ...$this->facilityPayload('Injected Facility'),
                'created_by' => $otherOperator->id,
                'is_active' => true,
                'approval_status' => 'approved',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['created_by', 'is_active', 'approval_status']);
    }

    public function test_operator_can_update_owned_facility_details_and_updated_by_is_server_managed(): void
    {
        $operator = $this->createOperator();
        $facility = $this->createFacility($operator, 'update-facility', false);

        $this->actingAs($operator)
            ->patchJson("/api/v1/operator/facilities/{$facility->id}", [
                'name' => 'Updated Facility',
                'description' => 'Updated description',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Updated Facility')
            ->assertJsonPath('data.is_active', false);

        $this->assertDatabaseHas('parking_facilities', [
            'id' => $facility->id,
            'created_by' => $operator->id,
            'updated_by' => $operator->id,
            'is_active' => false,
        ]);

        $otherOperator = $this->createOperator();
        $this->actingAs($operator)
            ->patchJson("/api/v1/operator/facilities/{$facility->id}", [
                'created_by' => $otherOperator->id,
                'updated_by' => $otherOperator->id,
                'is_active' => true,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['created_by', 'updated_by', 'is_active']);
    }

    public function test_operator_cannot_update_another_operators_facility(): void
    {
        $operator = $this->createOperator();
        $facility = $this->createFacility($this->createOperator(), 'foreign-facility', true);

        $this->actingAs($operator)
            ->patchJson("/api/v1/operator/facilities/{$facility->id}", ['name' => 'Intrusion'])
            ->assertForbidden();
    }

    public function test_operator_can_save_rates_for_active_vehicle_types_without_approving_them(): void
    {
        $operator = $this->createOperator();
        $facility = $this->createFacility($operator, 'rate-facility');
        $vehicleType = $this->createVehicleType();
        $url = "/api/v1/operator/facilities/{$facility->id}/rates";

        $this->actingAs($operator)
            ->putJson($url, [
                'vehicle_type_id' => $vehicleType->id,
                'rate_amount' => 80,
                'rate_unit' => 'hour',
                'min_charge_amount' => 20,
            ])
            ->assertOk()
            ->assertJsonPath('data.rate_amount', '80.00')
            ->assertJsonPath('data.is_active', false)
            ->assertJsonPath('data.verification_status', 'pending_verification');

        $this->assertDatabaseHas('facility_vehicle_rates', [
            'parking_facility_id' => $facility->id,
            'vehicle_type_id' => $vehicleType->id,
            'rate_amount' => 80,
            'is_active' => false,
            'verification_status' => 'pending_verification',
        ]);

        $this->actingAs($operator)
            ->putJson($url, [
                'vehicle_type_id' => $vehicleType->id,
                'rate_amount' => -1,
                'rate_unit' => 'hour',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('rate_amount');

        $this->actingAs($operator)
            ->putJson($url, [
                'vehicle_type_id' => 99999,
                'rate_amount' => 80,
                'rate_unit' => 'hour',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('vehicle_type_id');

        $this->actingAs($operator)
            ->getJson($url)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.vehicle_type.slug', 'car');
    }

    public function test_operator_can_update_availability_with_capacity_validation_and_history(): void
    {
        $operator = $this->createOperator();
        $facility = $this->createFacility($operator, 'availability-facility');
        $vehicleType = $this->createVehicleType();
        $url = "/api/v1/operator/facilities/{$facility->id}/availability/{$vehicleType->id}";

        $this->actingAs($operator)
            ->putJson($url, [
                'total_slots' => 10,
                'available_slots' => 5,
                'change_reason' => 'Initial count',
            ])
            ->assertOk()
            ->assertJsonPath('data.total_slots', 10)
            ->assertJsonPath('data.available_slots', 5)
            ->assertJsonPath('changed', true);

        $this->actingAs($operator)
            ->putJson($url, ['total_slots' => 12])
            ->assertOk()
            ->assertJsonPath('data.total_slots', 12)
            ->assertJsonPath('data.available_slots', 7);

        $this->actingAs($operator)
            ->putJson($url, ['available_slots' => 13])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('available_slots');

        $this->actingAs($operator)
            ->putJson($url, [
                'available_slots' => -1,
                'last_updated_by' => 99999,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['available_slots', 'last_updated_by']);

        $this->assertDatabaseHas('facility_availabilities', [
            'parking_facility_id' => $facility->id,
            'vehicle_type_id' => $vehicleType->id,
            'total_slots' => 12,
            'available_slots' => 7,
            'last_updated_by' => $operator->id,
        ]);
        $this->assertDatabaseHas('availability_updates', [
            'parking_facility_id' => $facility->id,
            'vehicle_type_id' => $vehicleType->id,
            'old_available_slots' => 5,
            'new_available_slots' => 7,
            'updated_by' => $operator->id,
        ]);

        $this->actingAs($operator)
            ->getJson("/api/v1/operator/facilities/{$facility->id}/availability")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.available_slots', 7);

        $this->actingAs($operator)
            ->getJson("/api/v1/operator/facilities/{$facility->id}/availability/history")
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 2);
    }

    public function test_operator_cannot_manage_rates_or_availability_for_another_operators_facility(): void
    {
        $operator = $this->createOperator();
        $facility = $this->createFacility($this->createOperator(), 'foreign-management-facility');
        $vehicleType = $this->createVehicleType();

        $this->actingAs($operator)
            ->getJson("/api/v1/operator/facilities/{$facility->id}/rates")
            ->assertForbidden();

        $this->actingAs($operator)
            ->putJson("/api/v1/operator/facilities/{$facility->id}/availability/{$vehicleType->id}", [
                'total_slots' => 5,
                'available_slots' => 5,
            ])
            ->assertForbidden();

        $this->assertDatabaseCount('facility_availabilities', 0);
    }

    public function test_management_writes_require_an_active_operator(): void
    {
        $operator = $this->createOperator();
        $facility = $this->createFacility($operator, 'guarded-facility');
        $vehicleType = $this->createVehicleType();

        $this->postJson('/api/v1/operator/facilities', $this->facilityPayload())
            ->assertUnauthorized();

        $driver = User::factory()->create(['role' => 'driver', 'is_active' => true]);
        $this->actingAs($driver)
            ->postJson('/api/v1/operator/facilities', $this->facilityPayload())
            ->assertForbidden();

        $inactiveOperator = $this->createOperator(false);
        $this->actingAs($inactiveOperator)
            ->putJson("/api/v1/operator/facilities/{$facility->id}/availability/{$vehicleType->id}", [
                'total_slots' => 5,
                'available_slots' => 5,
            ])
            ->assertForbidden();
    }

    private function createOperator(bool $active = true): User
    {
        return User::factory()->create([
            'role' => 'operator',
            'is_active' => $active,
        ]);
    }

    private function createFacility(User $owner, string $slug, bool $active = false): ParkingFacility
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

    private function facilityPayload(string $name = 'New Operator Facility'): array
    {
        return [
            'name' => $name,
            'address_text' => 'Dhaka',
            'contact_number' => '01700000000',
            'latitude' => 23.8103,
            'longitude' => 90.4125,
            'description' => 'Operator-managed parking',
        ];
    }
}
