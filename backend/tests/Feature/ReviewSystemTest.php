<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\ParkingFacility;
use App\Models\Review;
use App\Models\User;
use App\Models\VehicleType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReviewSystemTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_post_review(): void
    {
        $response = $this->postJson('/api/v1/parking-facilities/1/reviews', [
            'rating' => 5,
            'body' => 'Great parking spot in Dhaka!',
        ]);
        $response->assertStatus(401);
    }

    public function test_summary_returns_404_for_unknown_facility(): void
    {
        $response = $this->getJson('/api/v1/parking-facilities/999999/reviews/summary');
        $response->assertStatus(404);
    }

    public function test_driver_with_completed_booking_status_can_submit_a_review(): void
    {
        $driver = User::factory()->create(['role' => 'driver', 'is_active' => true]);
        $facility = ParkingFacility::create([
            'name' => 'Review Test Facility',
            'slug' => 'review-test-facility',
            'address_text' => 'Dhaka',
            'latitude' => 23.8103,
            'longitude' => 90.4125,
            'is_active' => true,
        ]);
        $vehicleType = VehicleType::firstOrCreate(
            ['slug' => 'review-test-car'],
            ['name' => 'Review Test Car', 'is_active' => true]
        );
        $booking = Booking::create([
            'booking_reference' => 'REVIEW-BOOKING-1',
            'user_id' => $driver->id,
            'parking_facility_id' => $facility->id,
            'vehicle_type_id' => $vehicleType->id,
            'customer_name' => $driver->name,
            'customer_phone' => '01700000000',
            'planned_start_at' => now()->subDays(2),
            'duration_minutes' => 60,
            'planned_end_at' => now()->subDays(2)->addHour(),
            'unit_rate' => 80,
            'base_amount' => 80,
            'total_amount' => 80,
            'currency' => 'BDT',
            'booking_status' => 'completed',
            'payment_status' => 'paid',
        ]);

        $this->actingAs($driver)
            ->postJson("/api/v1/parking-facilities/{$facility->id}/reviews", [
                'rating' => 5,
                'body' => 'A completed booking review for this facility.',
            ])
            ->assertCreated()
            ->assertJsonPath('data.booking_id', $booking->id)
            ->assertJsonPath('data.status', 'published');

        $this->assertDatabaseHas('reviews', [
            'booking_id' => $booking->id,
            'parking_facility_id' => $facility->id,
            'user_id' => $driver->id,
        ]);
    }

    public function test_review_updates_and_deletes_remain_limited_to_the_review_owner(): void
    {
        $owner = User::factory()->create(['role' => 'driver', 'is_active' => true]);
        $otherDriver = User::factory()->create(['role' => 'driver', 'is_active' => true]);
        $facility = ParkingFacility::create([
            'name' => 'Review Owner Test Facility',
            'slug' => 'review-owner-test-facility',
            'address_text' => 'Dhaka',
            'latitude' => 23.8103,
            'longitude' => 90.4125,
            'is_active' => true,
        ]);
        $review = Review::create([
            'parking_facility_id' => $facility->id,
            'user_id' => $owner->id,
            'rating' => 4,
            'body' => 'Original review body with enough detail.',
            'reviewer_name' => $owner->name,
            'status' => 'published',
            'is_demo' => false,
        ]);

        $this->actingAs($otherDriver)
            ->putJson("/api/v1/reviews/{$review->id}", [
                'body' => 'Another driver cannot modify this review.',
            ])
            ->assertForbidden();

        $this->actingAs($otherDriver)
            ->deleteJson("/api/v1/reviews/{$review->id}")
            ->assertForbidden();

        $this->actingAs($owner)
            ->putJson("/api/v1/reviews/{$review->id}", [
                'body' => 'The review owner can update this review.',
            ])
            ->assertOk()
            ->assertJsonPath('data.body', 'The review owner can update this review.');

        $this->actingAs($owner)
            ->deleteJson("/api/v1/reviews/{$review->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Review deleted');
    }
}

