<?php

namespace Tests\Feature;

use App\Models\ParkingFacility;
use App\Models\Review;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OperatorReviewsApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_operator_reviews_are_owner_scoped_and_demo_reviews_are_excluded_from_summary(): void
    {
        $operator = $this->createOperator();
        $facility = $this->createFacility($operator, 'owned-reviews');
        $otherFacility = $this->createFacility($this->createOperator(), 'foreign-reviews');
        $customer = User::factory()->create(['name' => 'Alex Customer']);

        $this->createReview($facility, 1, 'pending', false, null, 'Waiting for moderation.');
        $this->createReview($facility, 3, 'published', false, null, 'A little busy at peak time.');
        $this->createReview($facility, 5, 'published', false, $customer, 'Helpful staff and easy entry.');
        $this->createReview($facility, 5, 'published', true, null, 'Illustrative review.');
        $this->createReview($otherFacility, 4, 'published', false, null, 'Another operator review.');

        $this->actingAs($operator)
            ->getJson('/api/v1/operator/reviews')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('data.0.customer_name', 'Alex Customer')
            ->assertJsonPath('data.0.facility.name', 'Facility owned-reviews')
            ->assertJsonPath('data.0.status', 'published')
            ->assertJsonPath('data.0.comment', 'Helpful staff and easy entry.')
            ->assertJsonPath('summary.total_published', 2)
            ->assertJsonPath('summary.average', 4)
            ->assertJsonPath('summary.distribution.0.star', 5)
            ->assertJsonPath('summary.distribution.0.count', 1)
            ->assertJsonPath('summary.distribution.2.star', 3)
            ->assertJsonPath('summary.distribution.2.count', 1)
            ->assertJsonMissing(['comment' => 'Illustrative review.'])
            ->assertJsonMissing(['comment' => 'Another operator review.'])
            ->assertJsonMissingPath('data.0.user.email')
            ->assertJsonMissingPath('data.0.user.phone');
    }

    public function test_operator_reviews_filter_by_owned_facility_and_rating_sort_and_paginate(): void
    {
        $operator = $this->createOperator();
        $facility = $this->createFacility($operator, 'filtered-reviews');
        $otherFacility = $this->createFacility($operator, 'second-reviews');

        $this->createReview($facility, 4, 'published', false, null, 'Four stars.', now()->subDays(3));
        $oldestFiveStar = $this->createReview($facility, 5, 'published', false, null, 'Older five stars.', now()->subDays(2));
        $this->createReview($facility, 5, 'published', false, null, 'Newer five stars.', now()->subDay());
        $this->createReview($otherFacility, 5, 'published', false, null, 'Other facility.');

        $this->actingAs($operator)
            ->getJson('/api/v1/operator/reviews?facility_id='.$facility->id.'&rating=5&sort=oldest&per_page=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $oldestFiveStar->id)
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonPath('summary.total_published', 3)
            ->assertJsonPath('summary.average', 4.7);

        $this->getJson('/api/v1/operator/reviews?facility_id='.$facility->id.'&rating=5&sort=newest&page=2&per_page=1')
            ->assertOk()
            ->assertJsonPath('data.0.comment', 'Older five stars.')
            ->assertJsonPath('meta.current_page', 2);

        $this->getJson('/api/v1/operator/reviews?facility_id='.$this->createFacility($this->createOperator(), 'unowned-filter')->id)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('facility_id');
    }

    public function test_operator_reviews_require_an_active_operator(): void
    {
        $endpoint = '/api/v1/operator/reviews';

        $this->getJson($endpoint)->assertUnauthorized();

        $driver = User::factory()->create(['role' => 'driver', 'is_active' => true]);
        $this->actingAs($driver)->getJson($endpoint)->assertForbidden();

        $inactiveOperator = $this->createOperator(false);
        $this->actingAs($inactiveOperator)->getJson($endpoint)->assertForbidden();
    }

    private function createOperator(bool $active = true): User
    {
        return User::factory()->create([
            'role' => 'operator',
            'is_active' => $active,
        ]);
    }

    private function createFacility(User $owner, string $slug): ParkingFacility
    {
        return ParkingFacility::create([
            'name' => "Facility {$slug}",
            'slug' => $slug,
            'address_text' => 'Dhaka',
            'latitude' => 23.8103,
            'longitude' => 90.4125,
            'is_active' => true,
            'created_by' => $owner->id,
        ]);
    }

    private function createReview(
        ParkingFacility $facility,
        int $rating,
        string $status,
        bool $isDemo,
        ?User $customer = null,
        string $comment = 'A sample customer review.',
        mixed $createdAt = null
    ): Review {
        return Review::create([
            'parking_facility_id' => $facility->id,
            'user_id' => $customer?->id,
            'rating' => $rating,
            'body' => $comment,
            'reviewer_name' => $customer ? null : 'Customer',
            'status' => $status,
            'is_demo' => $isDemo,
            'created_at' => $createdAt ?? now(),
        ]);
    }
}
