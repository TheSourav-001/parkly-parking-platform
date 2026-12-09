<?php

namespace Tests\Feature;

use App\Models\AdminNotification;
use App\Models\OperatorEnquiry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EnquiryNotificationFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_enquiry_submission_notifies_admin_and_approval_notifies_operator(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);

        // (a) Submit operator enquiry
        $res = $this->postJson('/api/v1/operators/enquiry', [
            'facility_name' => 'Dhaka Central Garage',
            'contact_name' => 'Rahim Operator',
            'email' => 'rahim.op@example.com',
            'phone' => '01712345678',
            'city' => 'Dhaka',
            'location_zone' => 'Gulshan-1',
            'address' => 'Road 12, Gulshan',
            'capacity' => 50,
            'message' => 'Want to list 50 slots.',
        ]);
        $res->assertStatus(201);

        // (b) Admin unread count is 1
        $unread = AdminNotification::where('recipient_user_id', $admin->id)->whereNull('read_at')->count();
        $this->assertEquals(1, $unread);

        // (c) Mark as read -> unread count becomes 0
        $notif = AdminNotification::where('recipient_user_id', $admin->id)->first();
        $this->actingAs($admin)->postJson("/api/v1/admin/notifications/{$notif->id}/read")->assertOk();
        $this->assertEquals(0, AdminNotification::where('recipient_user_id', $admin->id)->whereNull('read_at')->count());

        // (d) Admin approves enquiry -> Operator user created + notified
        $enquiry = OperatorEnquiry::first();
        $this->actingAs($admin)->patchJson("/api/v1/admin/enquiries/{$enquiry->id}", [
            'status' => 'approved',
        ])->assertOk();

        $operator = User::where('email', 'rahim.op@example.com')->first();
        $this->assertNotNull($operator);
        $this->assertEquals('operator', $operator->role);
        $this->assertEquals(1, AdminNotification::where('recipient_user_id', $operator->id)->where('type', 'operator_approved')->count());
    }
}
