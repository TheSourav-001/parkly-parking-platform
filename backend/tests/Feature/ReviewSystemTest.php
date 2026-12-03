<?php

namespace Tests\Feature;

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
}

