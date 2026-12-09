<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Location;
use App\Models\ParkingFacility;
use App\Models\Review;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminDashboardApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_admin_overview(): void
    {
        $this->getJson('/api/v1/admin/overview')->assertStatus(401);
    }

    public function test_non_admin_user_receives_403_on_admin_routes(): void
    {
        $driver = User::factory()->create(['role' => 'driver']);
        $this->actingAs($driver);

        $this->getJson('/api/v1/admin/overview')
            ->assertStatus(403)
            ->assertJsonPath('success', false);
    }

    public function test_admin_can_fetch_overview_and_verify_facility_with_cache_invalidation_and_audit_log(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin);

        $location = Location::create([
            'name' => 'Gulshan-2',
            'slug' => 'gulshan-2',
            'type' => 'area',
            'division' => 'Dhaka',
            'district' => 'Dhaka',
            'thana' => 'Gulshan',
            'area' => 'Gulshan-2',
        ]);

        $facility = ParkingFacility::create([
            'name' => 'Test Admin Garage',
            'slug' => 'test-admin-garage',
            'address_text' => 'Road 58, Gulshan 2',
            'location_id' => $location->id,
            'latitude' => 23.7925,
            'longitude' => 90.4078,
            'is_active' => false,
        ]);

        Cache::put("parkly_facility_details_{$facility->id}", ['cached' => true], 600);

        $this->getJson('/api/v1/admin/overview')
            ->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.kpis.facilities.total', 1);

        $this->postJson("/api/v1/admin/facilities/{$facility->id}/verify")
            ->assertStatus(200)
            ->assertJsonPath('data.is_active', true);

        $this->assertFalse(Cache::has("parkly_facility_details_{$facility->id}"));
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'facility.verify',
            'entity_type' => 'ParkingFacility',
            'entity_id' => $facility->id,
        ]);
    }

    public function test_admin_can_purge_demo_reviews_and_log_audit(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin);

        $location = Location::create([
            'name' => 'Banani',
            'slug' => 'banani',
            'type' => 'area',
            'division' => 'Dhaka',
            'district' => 'Dhaka',
            'thana' => 'Banani',
            'area' => 'Banani',
        ]);

        $facility = ParkingFacility::create([
            'name' => 'Banani Hub',
            'slug' => 'banani-hub',
            'address_text' => 'Road 11, Banani',
            'location_id' => $location->id,
            'latitude' => 23.7937,
            'longitude' => 90.4066,
            'is_active' => true,
        ]);

        Review::create([
            'parking_facility_id' => $facility->id,
            'user_id' => $admin->id,
            'rating' => 5,
            'body' => 'Demo review',
            'is_demo' => true,
            'status' => 'published',
        ]);

        $this->postJson('/api/v1/admin/reviews/purge-demo')
            ->assertStatus(200)
            ->assertJsonPath('deleted', 1);

        $this->assertSame(0, Review::where('is_demo', true)->count());
        $this->assertTrue(AuditLog::where('action', 'review.purge_demo')->exists());
    }
}
