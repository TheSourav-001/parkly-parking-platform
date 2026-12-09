<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AiSearchIntentTest extends TestCase
{
    use RefreshDatabase;

    public function test_greeting_returns_conversational_reply_with_no_facilities(): void
    {
        Http::fake();

        $res = $this->postJson('/api/ai/search', ['query' => 'hi']);

        $res->assertStatus(200)
            ->assertJson([
                'intent' => 'greeting',
                'facilities' => [],
            ]);
        $this->assertNotEmpty($res->json('reply'));
    }

    public function test_smalltalk_how_are_you_and_thanks_return_no_facilities(): void
    {
        Http::fake();

        $res1 = $this->postJson('/api/ai/search', ['query' => 'how are you?']);
        $res1->assertStatus(200)
            ->assertJson(['intent' => 'smalltalk', 'facilities' => []]);

        $res2 = $this->postJson('/api/ai/search', ['query' => 'thanks']);
        $res2->assertStatus(200)
            ->assertJson(['intent' => 'smalltalk', 'facilities' => []]);
    }

    public function test_about_parkly_booking_question_returns_explanation_without_search(): void
    {
        Http::fake();

        $res = $this->postJson('/api/ai/search', ['query' => 'How does booking work?']);
        $res->assertStatus(200)
            ->assertJson(['intent' => 'about_parkly', 'facilities' => []]);
    }

    public function test_incomplete_parking_request_asks_clarifying_question_without_search(): void
    {
        Http::fake();

        $res = $this->postJson('/api/ai/search', ['query' => 'I need parking']);
        $res->assertStatus(200)
            ->assertJson(['intent' => 'parking_search_incomplete', 'facilities' => []]);
    }

    public function test_complete_parking_request_runs_search_and_returns_db_records(): void
    {
        Http::fake();

        $res = $this->postJson('/api/ai/search', [
            'query' => 'Parking in Mirpur for an SUV for 2 hours under 100 taka',
        ]);

        $res->assertStatus(200)
            ->assertJson(['intent' => 'parking_search']);
        $this->assertSame('Mirpur', $res->json('understood.location'));
        $this->assertSame('suv', $res->json('understood.vehicle_type'));
        $this->assertSame(100, $res->json('understood.budget'));
        $this->assertSame(2, $res->json('understood.duration'));
    }

    public function test_out_of_scope_query_steers_back_to_parking_with_no_search(): void
    {
        Http::fake();

        $res = $this->postJson('/api/ai/search', ['query' => 'Tell me a joke']);
        $res->assertStatus(200)
            ->assertJson(['intent' => 'out_of_scope', 'facilities' => []]);
    }
}

