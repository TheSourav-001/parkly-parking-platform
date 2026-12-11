<?php

namespace Tests\Feature;

use App\Models\ParkingFacility;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OperatorFacilityAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_active_operator_can_access_owned_facilities(): void
    {
        $operator = User::factory()->create([
            'role' => 'operator',
            'is_active' => true,
        ]);
        $facility = $this->createFacility($operator);

        $response = $this->actingAs($operator)
            ->getJson('/api/v1/operator/facilities');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $facility->id);

        $this->actingAs($operator)
            ->getJson("/api/v1/operator/facilities/{$facility->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $facility->id);
    }

    public function test_inactive_operator_is_rejected(): void
    {
        $operator = User::factory()->create([
            'role' => 'operator',
            'is_active' => false,
        ]);

        $this->actingAs($operator)
            ->getJson('/api/v1/operator/facilities')
            ->assertForbidden();
    }

    public function test_driver_is_rejected(): void
    {
        $driver = User::factory()->create([
            'role' => 'driver',
            'is_active' => true,
        ]);

        $this->actingAs($driver)
            ->getJson('/api/v1/operator/facilities')
            ->assertForbidden();
    }

    public function test_unauthenticated_user_is_rejected(): void
    {
        $this->getJson('/api/v1/operator/facilities')
            ->assertUnauthorized();
    }

    public function test_operator_cannot_view_another_operators_facility(): void
    {
        $operator = User::factory()->create([
            'role' => 'operator',
            'is_active' => true,
        ]);
        $otherOperator = User::factory()->create([
            'role' => 'operator',
            'is_active' => true,
        ]);
        $facility = $this->createFacility($otherOperator);

        $this->actingAs($operator)
            ->getJson("/api/v1/operator/facilities/{$facility->id}")
            ->assertForbidden();
    }

    public function test_facility_list_is_scoped_to_the_authenticated_operator(): void
    {
        $operator = User::factory()->create([
            'role' => 'operator',
            'is_active' => true,
        ]);
        $otherOperator = User::factory()->create([
            'role' => 'operator',
            'is_active' => true,
        ]);
        $ownedFacility = $this->createFacility($operator, 'owned-facility');
        $this->createFacility($otherOperator, 'other-facility');

        $this->actingAs($operator)
            ->getJson('/api/v1/operator/facilities')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $ownedFacility->id)
            ->assertJsonMissing(['slug' => 'other-facility']);
    }

    public function test_operator_cannot_change_facility_owner_or_activation_status(): void
    {
        $operator = User::factory()->create([
            'role' => 'operator',
            'is_active' => true,
        ]);
        $otherOperator = User::factory()->create([
            'role' => 'operator',
            'is_active' => true,
        ]);
        $facility = $this->createFacility($operator);

        $this->actingAs($operator)
            ->patchJson("/api/v1/operator/facilities/{$facility->id}", [
                'created_by' => $otherOperator->id,
                'is_active' => true,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['created_by', 'is_active']);

        $this->assertDatabaseHas('parking_facilities', [
            'id' => $facility->id,
            'created_by' => $operator->id,
            'is_active' => false,
        ]);
    }

    private function createFacility(User $owner, string $suffix = 'test-facility'): ParkingFacility
    {
        return ParkingFacility::create([
            'name' => "Facility {$suffix}",
            'slug' => $suffix,
            'address_text' => 'Dhaka',
            'latitude' => 23.8103,
            'longitude' => 90.4125,
            'is_active' => false,
            'created_by' => $owner->id,
        ]);
    }
}
