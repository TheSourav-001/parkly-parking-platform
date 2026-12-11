<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\ParkingFacility;
use App\Models\User;
use App\Models\VehicleType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SandboxPaymentFlowTest extends TestCase
{
    use RefreshDatabase;

    private function makePendingBooking(User $driver): Booking
    {
        $vt = VehicleType::create(['name' => 'Car / Sedan', 'slug' => 'car-sedan', 'is_active' => true]);
        $facility = ParkingFacility::create([
            'name' => 'Gulshan Sandbox Hub',
            'slug' => 'gulshan-sandbox-hub',
            'address_text' => 'Gulshan-1, Dhaka',
            'latitude' => 23.7808,
            'longitude' => 90.4161,
            'is_active' => true,
        ]);

        return Booking::create([
            'booking_reference' => 'PK-SBX-' . random_int(1000, 9999),
            'user_id' => $driver->id,
            'parking_facility_id' => $facility->id,
            'vehicle_type_id' => $vt->id,
            'vehicle_plate_number' => 'DHA-11-4242',
            'customer_name' => $driver->name,
            'customer_phone' => '01712345678',
            'customer_email' => $driver->email,
            'planned_start_at' => now()->addHour(),
            'duration_minutes' => 120,
            'planned_end_at' => now()->addHours(3),
            'unit_rate' => 60,
            'rate_unit' => 'hour',
            'base_amount' => 120,
            'total_amount' => 120,
            'currency' => 'BDT',
            'booking_status' => 'pending_payment',
            'payment_status' => 'initiated',
        ]);
    }

    public function test_card_sandbox_validates_luhn_and_verifies_3ds_otp(): void
    {
        $driver = User::factory()->create(['role' => 'driver', 'is_active' => true]);
        $booking = $this->makePendingBooking($driver);

        // 1. Invalid card number is rejected
        $badCard = $this->actingAs($driver)->postJson('/api/v1/payments/initiate', [
            'booking_id' => $booking->id,
            'payment_method' => 'card',
            'card_number' => '4242 4242 4242 4241',
            'card_holder' => 'TANVIR HOSSAIN',
            'card_expiry' => '12/29',
            'card_cvv' => '424',
            'require_otp' => true,
        ]);
        $badCard->assertStatus(422)->assertJsonValidationErrors(['card_number']);

        // 2. Valid Sandbox Visa card initiates 3DS OTP session
        $init = $this->actingAs($driver)->postJson('/api/v1/payments/initiate', [
            'booking_id' => $booking->id,
            'payment_method' => 'card',
            'card_number' => '4242 4242 4242 4242',
            'card_holder' => 'TANVIR HOSSAIN',
            'card_expiry' => '12/29',
            'card_cvv' => '424',
            'require_otp' => true,
        ]);
        $init->assertStatus(201)
            ->assertJsonPath('data.masked_account', 'VISA •••• 4242')
            ->assertJsonPath('data.verification_required', true);

        $trxRef = $init->json('data.transaction_reference');
        $otp = $init->json('data.sandbox_otp');

        // 3. Wrong OTP fails verification
        $wrongOtp = $this->actingAs($driver)->postJson('/api/v1/payments/verify', [
            'transaction_reference' => $trxRef,
            'status' => 'success',
            'otp_code' => '000000',
        ]);
        $wrongOtp->assertStatus(422)->assertJsonValidationErrors(['otp_code']);

        // 4. Correct Sandbox OTP confirms booking & creates invoice
        $ok = $this->actingAs($driver)->postJson('/api/v1/payments/verify', [
            'transaction_reference' => $trxRef,
            'status' => 'success',
            'otp_code' => $otp,
        ]);
        $ok->assertOk()
            ->assertJsonPath('data.booking.booking_status', 'confirmed')
            ->assertJsonPath('data.booking.payment_status', 'paid');

        $this->assertNotNull($booking->fresh()->invoice);
    }

    public function test_bkash_sandbox_requires_valid_bd_wallet_otp_and_pin(): void
    {
        $driver = User::factory()->create(['role' => 'driver', 'is_active' => true]);
        $booking = $this->makePendingBooking($driver);

        $init = $this->actingAs($driver)->postJson('/api/v1/payments/initiate', [
            'booking_id' => $booking->id,
            'payment_method' => 'bkash',
            'wallet_number' => '01700000000',
            'require_otp' => true,
        ]);
        $init->assertStatus(201)->assertJsonPath('data.pin_required', true);

        $trxRef = $init->json('data.transaction_reference');
        $otp = $init->json('data.sandbox_otp');

        // Missing PIN rejected
        $this->actingAs($driver)->postJson('/api/v1/payments/verify', [
            'transaction_reference' => $trxRef,
            'status' => 'success',
            'otp_code' => $otp,
        ])->assertStatus(422)->assertJsonValidationErrors(['wallet_pin']);

        // Valid OTP + PIN succeeds
        $this->actingAs($driver)->postJson('/api/v1/payments/verify', [
            'transaction_reference' => $trxRef,
            'status' => 'success',
            'otp_code' => $otp,
            'wallet_pin' => '1212',
        ])->assertOk()->assertJsonPath('data.booking.booking_status', 'confirmed');
    }
}

