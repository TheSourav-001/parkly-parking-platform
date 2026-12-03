<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ParkingFacilityDetailsTest extends TestCase
{
    use RefreshDatabase;

    public function test_returns_404_for_unknown_parking_facility(): void
    {
        $response = $this->getJson('/api/v1/parking-facilities/999999');
        $response->assertStatus(404);
    }

    public function test_returns_404_for_unknown_facility_photo(): void
    {
        $response = $this->getJson('/api/v1/parking-facilities/999999/photos/1');
        $response->assertStatus(404);
    }
}

