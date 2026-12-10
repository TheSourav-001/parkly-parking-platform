<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Invoice;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PaymentController extends Controller
{
    /**
     * POST /api/v1/payments/initiate
     */
    public function initiate(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'booking_id'     => 'required|exists:bookings,id',
            'payment_method' => 'required|string|in:bkash,nagad,rocket,upay,card,cards,sslcommerz,bank',
        ]);

        $booking = Booking::with('parkingFacility')->findOrFail($validated['booking_id']);

        if ($booking->user_id && $user && $booking->user_id !== $user->id) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Unauthorized.',
            ], 403);
        }

        if ($booking->booking_status === 'confirmed' || $booking->payment_status === 'paid') {
            return response()->json([
                'status'  => 'error',
                'message' => 'This booking has already been paid and confirmed.',
            ], 400);
        }

        $tranRef = 'TRX-' . strtoupper(Str::random(6)) . '-' . time();

        $payment = Payment::create([
            'booking_id'              => $booking->id,
            'transaction_reference'   => $tranRef,
            'provider'                => $validated['payment_method'],
            'provider_transaction_id' => 'SANDBOX-' . rand(1000000, 9999999),
            'amount'                  => $booking->total_amount,
            'currency'                => $booking->currency ?: 'BDT',
            'payment_status'          => 'initiated',
            'payment_method'          => $validated['payment_method'],
            'gateway_payload'         => [
                'mode'       => 'sandbox',
                'ip'         => $request->ip(),
                'user_agent' => $request->userAgent(),
            ],
            'initiated_at'            => now(),
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Payment initiated.',
            'data'    => [
                'payment'               => $payment,
                'transaction_reference' => $tranRef,
                'amount'                => $payment->amount,
                'currency'              => $payment->currency,
                'provider'              => $payment->provider,
            ],
        ], 201);
    }

    /**
     * POST /api/v1/payments/verify
     * Handles gateway callback/verification (including Sandbox verification).
     */
    public function verify(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'transaction_reference' => 'required|exists:payments,transaction_reference',
            'status'                => 'required|string|in:success,failed,cancelled',
        ]);

        return DB::transaction(function () use ($validated) {
            /** @var Payment $payment */
            $payment = Payment::where('transaction_reference', $validated['transaction_reference'])
                ->lockForUpdate()
                ->firstOrFail();

            $booking = Booking::where('id', $payment->booking_id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($validated['status'] !== 'success') {
                $payment->update([
                    'payment_status' => $validated['status'] === 'cancelled' ? 'cancelled' : 'failed',
                ]);
                $booking->update([
                    'payment_status' => 'failed',
                ]);

                return response()->json([
                    'status'  => 'error',
                    'message' => 'Payment was not successful.',
                    'data'    => [
                        'payment' => $payment,
                        'booking' => $booking,
                    ],
                ], 422);
            }

            // Mark payment successful
            $payment->update([
                'payment_status' => 'paid',
                'verified_at'    => now(),
            ]);

            // Confirm Booking
            $booking->update([
                'booking_status' => 'confirmed',
                'payment_status' => 'paid',
                'confirmed_at'   => now(),
            ]);

            // Issue Invoice if not already created
            if (!$booking->invoice) {
                Invoice::create([
                    'booking_id'     => $booking->id,
                    'invoice_number' => 'INV-' . date('Ymd') . '-' . rand(1000, 9999),
                    'amount_paid'    => $payment->amount,
                    'currency'       => $payment->currency,
                    'billing_name'   => $booking->customer_name,
                    'billing_phone'  => $booking->customer_phone,
                    'issued_at'      => now(),
                ]);
            }

            $booking->load(['parkingFacility.location', 'vehicleType', 'invoice', 'payments']);

            return response()->json([
                'status'  => 'success',
                'message' => 'Payment verified and reservation confirmed.',
                'data'    => [
                    'booking' => $booking,
                    'payment' => $payment,
                ],
            ]);
        });
    }

    /**
     * GET /api/v1/bookings/{id}/pass
     * Returns secure digital pass verification payload with anti-tamper token.
     */
    public function digitalPass($id, Request $request): JsonResponse
    {
        $user = $request->user();

        $booking = Booking::with(['parkingFacility.location', 'vehicleType', 'invoice'])->findOrFail($id);

        if ($booking->user_id && $user && $booking->user_id !== $user->id) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized.'], 403);
        }

        if ($booking->booking_status !== 'confirmed') {
            return response()->json([
                'status'  => 'error',
                'message' => 'Digital pass is available only for confirmed bookings.',
            ], 400);
        }

        // Generate HMAC signature to verify authenticity at gate
        $passSignature = hash_hmac(
            'sha256',
            "{$booking->booking_reference}|{$booking->id}|{$booking->vehicle_plate_number}|{$booking->planned_start_at}",
            config('app.key')
        );

        return response()->json([
            'status' => 'success',
            'data'   => [
                'booking'       => $booking,
                'qr_payload'    => [
                    'ref'       => $booking->booking_reference,
                    'facility'  => $booking->parkingFacility->name,
                    'plate'     => $booking->vehicle_plate_number,
                    'valid_from'=> $booking->planned_start_at->toIso8601String(),
                    'valid_to'  => $booking->planned_end_at->toIso8601String(),
                    'sig'       => substr($passSignature, 0, 16),
                ],
                'security_hash' => $passSignature,
            ],
        ]);
    }
}
