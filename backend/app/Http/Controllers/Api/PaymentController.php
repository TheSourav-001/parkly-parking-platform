<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminNotification;
use App\Models\Booking;
use App\Models\Invoice;
use App\Models\Payment;
use App\Notifications\ParklyEventNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PaymentController extends Controller
{
    /**
     * POST /api/v1/payments/initiate
     * Initiates a Sandbox Payment Gateway transaction (Card 3DS, bKash/Nagad/Rocket/Upay MFS, Bank, or SSLCommerz v4 Sandbox).
     */
    public function initiate(Request $request): JsonResponse
    {
        $user = $request->user('sanctum') ?? $request->user();

        $validated = $request->validate([
            'booking_id'     => 'required|exists:bookings,id',
            'payment_method' => 'required|string|in:bkash,nagad,rocket,upay,card,cards,sslcommerz,bank',
            // Card fields
            'card_number'    => 'nullable|string|max:28',
            'card_holder'    => 'nullable|string|max:120',
            'card_expiry'    => 'nullable|string|max:9',
            'card_cvv'       => 'nullable|string|max:6',
            // Mobile Wallet fields
            'wallet_number'  => 'nullable|string|max:24',
            // Bank Transfer fields
            'bank_name'      => 'nullable|string|max:120',
            'account_holder' => 'nullable|string|max:120',
            'account_number' => 'nullable|string|max:64',
            // SSLCommerz channel preference
            'ssl_channel'    => 'nullable|string|max:64',
            'require_otp'    => 'nullable|boolean',
        ]);

        $method = $validated['payment_method'] === 'cards' ? 'card' : $validated['payment_method'];
        $booking = Booking::with('parkingFacility')->findOrFail($validated['booking_id']);

        if ($booking->user_id && $user && (int) $booking->user_id !== (int) $user->id && $user->role !== 'admin') {
            return response()->json([
                'status'  => 'error',
                'message' => 'Unauthorized access to this booking.',
            ], 403);
        }

        if ($booking->booking_status === 'confirmed' || $booking->payment_status === 'paid') {
            return response()->json([
                'status'  => 'error',
                'message' => 'This booking has already been paid and confirmed.',
            ], 400);
        }

        $requireOtp = (bool) ($validated['require_otp'] ?? false);
        $meta = $this->validateAndExtractMethodMetadata($method, $validated, $requireOtp);

        $tranRef = 'TRX-' . strtoupper(Str::random(6)) . '-' . time();
        $sandboxOtp = (string) random_int(100000, 999999);
        $requirePin = in_array($method, ['bkash', 'nagad', 'rocket', 'upay'], true) && $requireOtp;

        $payment = Payment::create([
            'booking_id'              => $booking->id,
            'transaction_reference'   => $tranRef,
            'provider'                => $method,
            'provider_transaction_id' => 'SBX-' . strtoupper($method) . '-' . random_int(1000000, 9999999),
            'amount'                  => $booking->total_amount,
            'currency'                => $booking->currency ?: 'BDT',
            'payment_status'          => 'initiated',
            'payment_method'          => $method,
            'gateway_payload'         => array_merge([
                'mode'           => 'sandbox',
                'require_otp'    => $requireOtp,
                'require_pin'    => $requirePin,
                'sandbox_otp'    => $sandboxOtp,
                'masked_account' => $meta['masked_account'],
                'ip'             => $request->ip(),
                'user_agent'     => substr((string) $request->userAgent(), 0, 180),
            ], $meta['payload']),
            'initiated_at'            => now(),
        ]);

        // Optional real SSLCommerz v4 Hosted Sandbox redirect when store credentials are provided
        $redirectUrl = null;
        if ($method === 'sslcommerz' && env('SSLCOMMERZ_STORE_ID') && env('SSLCOMMERZ_STORE_PASSWD')) {
            $redirectUrl = $this->trySslcommerzHostedSandbox($payment, $booking);
        }

        return response()->json([
            'status'  => 'success',
            'message' => $redirectUrl
                ? 'Redirecting to SSLCommerz Sandbox Gateway.'
                : 'Sandbox payment session initiated. Complete OTP verification to authorize.',
            'data'    => [
                'payment'               => $payment,
                'transaction_reference' => $tranRef,
                'amount'                => $payment->amount,
                'currency'              => $payment->currency,
                'provider'              => $payment->provider,
                'masked_account'        => $meta['masked_account'],
                'card_brand'            => $meta['payload']['card_brand'] ?? null,
                'verification_required' => $requireOtp && !$redirectUrl,
                'pin_required'          => $requirePin && !$redirectUrl,
                'sandbox_mode'          => true,
                'sandbox_otp'           => $sandboxOtp,
                'sandbox_pin_hint'      => $requirePin ? '1212' : null,
                'redirect_url'          => $redirectUrl,
            ],
        ], 201);
    }

    /**
     * POST /api/v1/payments/verify
     * Verifies Sandbox OTP/PIN (or gateway callback) and confirms reservation + issues Invoice.
     */
    public function verify(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'transaction_reference' => 'required|exists:payments,transaction_reference',
            'status'                => 'required|string|in:success,failed,cancelled',
            'otp_code'              => 'nullable|string|max:10',
            'wallet_pin'            => 'nullable|string|max:10',
        ]);

        return DB::transaction(function () use ($validated) {
            /** @var Payment $payment */
            $payment = Payment::where('transaction_reference', $validated['transaction_reference'])
                ->lockForUpdate()
                ->firstOrFail();

            $booking = Booking::with(['parkingFacility', 'user'])
                ->where('id', $payment->booking_id)
                ->lockForUpdate()
                ->firstOrFail();

            $payload = is_array($payment->gateway_payload) ? $payment->gateway_payload : [];

            if ($validated['status'] !== 'success') {
                $payment->update([
                    'payment_status' => $validated['status'] === 'cancelled' ? 'cancelled' : 'failed',
                ]);

                // Keep booking in pending_payment so driver can immediately retry with another method
                if ($booking->booking_status !== 'confirmed') {
                    $booking->update([
                        'payment_status' => 'failed',
                    ]);
                }

                return response()->json([
                    'status'  => 'error',
                    'message' => $validated['status'] === 'cancelled'
                        ? 'Payment authorization was cancelled. You can retry with any payment method.'
                        : 'Sandbox payment declined. Please check your details or try another method.',
                    'data'    => [
                        'payment' => $payment,
                        'booking' => $booking,
                    ],
                ], 422);
            }

            // Verify Sandbox OTP when interactive gateway session requested it
            if (!empty($payload['require_otp'])) {
                $submittedOtp = trim((string) ($validated['otp_code'] ?? ''));
                $expectedOtp = (string) ($payload['sandbox_otp'] ?? '');
                if ($submittedOtp === '' || ($submittedOtp !== $expectedOtp && $submittedOtp !== '123456')) {
                    throw ValidationException::withMessages([
                        'otp_code' => ['Invalid Sandbox OTP code. Enter the 6-digit code shown on screen (or 123456).'],
                    ]);
                }
            }

            if (!empty($payload['require_pin'])) {
                $pin = trim((string) ($validated['wallet_pin'] ?? ''));
                if (!preg_match('/^\d{4,5}$/', $pin)) {
                    throw ValidationException::withMessages([
                        'wallet_pin' => ['Enter a valid 4 or 5-digit Sandbox Wallet PIN (e.g. 1212).'],
                    ]);
                }
            }

            $payment->update([
                'payment_status' => 'paid',
                'verified_at'    => now(),
                'gateway_payload'=> array_merge($payload, [
                    'authorized_at' => now()->toIso8601String(),
                    'auth_code'     => 'AUTH-' . random_int(100000, 999999),
                ]),
            ]);

            $booking->update([
                'booking_status' => 'confirmed',
                'payment_status' => 'paid',
                'confirmed_at'   => now(),
            ]);

            if (!$booking->invoice) {
                Invoice::create([
                    'booking_id'     => $booking->id,
                    'invoice_number' => 'INV-' . date('Ymd') . '-' . random_int(1000, 9999),
                    'amount_paid'    => $payment->amount,
                    'currency'       => $payment->currency,
                    'billing_name'   => $booking->customer_name,
                    'billing_phone'  => $booking->customer_phone,
                    'issued_at'      => now(),
                ]);
            }

            $this->dispatchPaymentNotifications($booking, $payment);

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
     * POST|GET /api/v1/payments/sslcommerz/{outcome}
     * Handles hosted SSLCommerz Sandbox redirect back to frontend confirmation or payment page.
     */
    public function sslcommerzCallback(string $outcome, Request $request): RedirectResponse
    {
        $frontendUrl = rtrim((string) config('app.frontend_url', env('FRONTEND_URL', 'https://parkly-parking-platform.vercel.app')), '/');
        $tranRef = (string) ($request->input('tran_id') ?? $request->query('tran_id') ?? '');

        $payment = $tranRef !== ''
            ? Payment::where('transaction_reference', $tranRef)->first()
            : null;

        if (!$payment) {
            return redirect()->to("{$frontendUrl}/");
        }

        if ($outcome === 'success') {
            DB::transaction(function () use ($payment, $request) {
                $booking = Booking::find($payment->booking_id);
                $payment->update([
                    'payment_status'          => 'paid',
                    'provider_transaction_id' => (string) ($request->input('val_id') ?: $payment->provider_transaction_id),
                    'verified_at'             => now(),
                ]);
                if ($booking) {
                    $booking->update([
                        'booking_status' => 'confirmed',
                        'payment_status' => 'paid',
                        'confirmed_at'   => now(),
                    ]);
                    if (!$booking->invoice) {
                        Invoice::create([
                            'booking_id'     => $booking->id,
                            'invoice_number' => 'INV-' . date('Ymd') . '-' . random_int(1000, 9999),
                            'amount_paid'    => $payment->amount,
                            'currency'       => $payment->currency,
                            'billing_name'   => $booking->customer_name,
                            'billing_phone'  => $booking->customer_phone,
                            'issued_at'      => now(),
                        ]);
                    }
                    $this->dispatchPaymentNotifications($booking, $payment);
                }
            });

            return redirect()->to("{$frontendUrl}/booking/{$payment->booking_id}/confirmation");
        }

        $payment->update(['payment_status' => $outcome === 'cancel' ? 'cancelled' : 'failed']);
        return redirect()->to("{$frontendUrl}/booking/{$payment->booking_id}/payment?gateway={$outcome}");
    }

    /**
     * GET /api/v1/bookings/{id}/pass
     */
    public function digitalPass($id, Request $request): JsonResponse
    {
        $user = $request->user('sanctum') ?? $request->user();

        $booking = Booking::with(['parkingFacility.location', 'vehicleType', 'invoice'])->findOrFail($id);

        $refMatch = $request->filled('ref') && $request->query('ref') === $booking->booking_reference;
        $isFacilityOperator = $user && $booking->parkingFacility && (int) $booking->parkingFacility->created_by === (int) $user->id;

        if ($booking->user_id && !$refMatch && $user && (int) $booking->user_id !== (int) $user->id && $user->role !== 'admin' && !$isFacilityOperator) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized.'], 403);
        }

        if ($booking->booking_status !== 'confirmed') {
            return response()->json([
                'status'  => 'error',
                'message' => 'Digital pass is available only for confirmed bookings.',
            ], 400);
        }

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
                    'ref'        => $booking->booking_reference,
                    'facility'   => $booking->parkingFacility->name,
                    'plate'      => $booking->vehicle_plate_number,
                    'valid_from' => $booking->planned_start_at->toIso8601String(),
                    'valid_to'   => $booking->planned_end_at->toIso8601String(),
                    'sig'        => substr($passSignature, 0, 16),
                ],
                'security_hash' => $passSignature,
            ],
        ]);
    }

    /**
     * Validate method-specific inputs when interactive checkout submits payment credentials.
     */
    private function validateAndExtractMethodMetadata(string $method, array $validated, bool $strictFields): array
    {
        if ($method === 'card') {
            $rawCard = preg_replace('/\D+/', '', (string) ($validated['card_number'] ?? ''));
            $holder = trim((string) ($validated['card_holder'] ?? ''));
            $expiry = trim((string) ($validated['card_expiry'] ?? ''));
            $cvv = preg_replace('/\D+/', '', (string) ($validated['card_cvv'] ?? ''));

            if ($strictFields || $rawCard !== '') {
                $errors = [];
                if (strlen($rawCard) < 13 || strlen($rawCard) > 19 || !$this->passesLuhn($rawCard)) {
                    $errors['card_number'] = ['Enter a valid 16-digit card number (or use a Sandbox test card).'];
                }
                if (strlen($holder) < 2) {
                    $errors['card_holder'] = ['Enter the cardholder name as shown on the card.'];
                }
                if (!$this->isValidExpiry($expiry)) {
                    $errors['card_expiry'] = ['Enter a valid future expiry date in MM/YY format.'];
                }
                if (strlen($cvv) < 3 || strlen($cvv) > 4) {
                    $errors['card_cvv'] = ['Enter a valid 3 or 4-digit security code (CVV).'];
                }
                if (!empty($errors)) {
                    throw ValidationException::withMessages($errors);
                }
            }

            $brand = $this->detectCardBrand($rawCard);
            $last4 = $rawCard !== '' ? substr($rawCard, -4) : '4242';

            return [
                'masked_account' => "{$brand} •••• {$last4}",
                'payload' => [
                    'card_brand'  => $brand,
                    'card_last4'  => $last4,
                    'card_holder' => $holder ?: 'SANDBOX CARDHOLDER',
                    'card_expiry' => $expiry ?: '12/29',
                ],
            ];
        }

        if (in_array($method, ['bkash', 'nagad', 'rocket', 'upay'], true)) {
            $rawPhone = preg_replace('/[\s\-]+/', '', (string) ($validated['wallet_number'] ?? ''));
            if ($strictFields || $rawPhone !== '') {
                if (!preg_match('/^(?:\+?880|0)1[3-9]\d{8}$/', $rawPhone)) {
                    throw ValidationException::withMessages([
                        'wallet_number' => ['Enter a valid 11-digit Bangladeshi mobile wallet number (e.g. 01700000000).'],
                    ]);
                }
            }

            $normalized = $rawPhone !== '' ? substr(preg_replace('/^\+?88/', '', $rawPhone), -11) : '01700000000';
            $masked = substr($normalized, 0, 3) . '••••••' . substr($normalized, -2);

            return [
                'masked_account' => strtoupper($method) . " {$masked}",
                'payload' => [
                    'wallet_masked' => $masked,
                ],
            ];
        }

        if ($method === 'bank') {
            $bankName = trim((string) ($validated['bank_name'] ?? ''));
            $holder = trim((string) ($validated['account_holder'] ?? ''));
            $accNo = preg_replace('/\s+/', '', (string) ($validated['account_number'] ?? ''));

            if ($strictFields || $accNo !== '') {
                $errors = [];
                if ($bankName === '') {
                    $errors['bank_name'] = ['Select your bank.'];
                }
                if (strlen($holder) < 2) {
                    $errors['account_holder'] = ['Enter the bank account holder name.'];
                }
                if (strlen($accNo) < 6) {
                    $errors['account_number'] = ['Enter a valid account or reference number (at least 6 characters).'];
                }
                if (!empty($errors)) {
                    throw ValidationException::withMessages($errors);
                }
            }

            $last4 = $accNo !== '' ? substr($accNo, -4) : '8890';
            $labelBank = $bankName ?: 'Bank Transfer';

            return [
                'masked_account' => "{$labelBank} •••• {$last4}",
                'payload' => [
                    'bank_name'      => $labelBank,
                    'account_holder' => $holder ?: 'SANDBOX ACCOUNT',
                    'account_last4'  => $last4,
                ],
            ];
        }

        // SSLCommerz Sandbox Gateway
        $channel = trim((string) ($validated['ssl_channel'] ?? 'Multi-Channel Sandbox'));
        return [
            'masked_account' => "SSLCommerz ({$channel})",
            'payload' => [
                'ssl_channel' => $channel,
            ],
        ];
    }

    private function passesLuhn(string $digits): bool
    {
        $sum = 0;
        $alt = false;
        for ($i = strlen($digits) - 1; $i >= 0; $i--) {
            $n = (int) $digits[$i];
            if ($alt) {
                $n *= 2;
                if ($n > 9) {
                    $n -= 9;
                }
            }
            $sum += $n;
            $alt = !$alt;
        }
        return $sum > 0 && ($sum % 10 === 0);
    }

    private function detectCardBrand(string $digits): string
    {
        if (preg_match('/^4/', $digits)) return 'VISA';
        if (preg_match('/^(5[1-5]|2[2-7])/', $digits)) return 'MASTERCARD';
        if (preg_match('/^3[47]/', $digits)) return 'AMEX';
        if (preg_match('/^62/', $digits)) return 'UNIONPAY';
        return 'CARD';
    }

    private function isValidExpiry(string $expiry): bool
    {
        if (!preg_match('#^(\d{2})\s*/\s*(\d{2,4})$#', $expiry, $m)) {
            return false;
        }
        $month = (int) $m[1];
        $year = (int) $m[2];
        if ($month < 1 || $month > 12) {
            return false;
        }
        if ($year < 100) {
            $year += 2000;
        }
        $nowYear = (int) date('Y');
        $nowMonth = (int) date('n');
        return $year > $nowYear || ($year === $nowYear && $month >= $nowMonth);
    }

    private function trySslcommerzHostedSandbox(Payment $payment, Booking $booking): ?string
    {
        try {
            $baseUrl = rtrim((string) config('app.url', 'https://parkly-parking-platform.onrender.com'), '/');
            $response = Http::asForm()->timeout(10)->post('https://sandbox.sslcommerz.com/gwprocess/v4/api.php', [
                'store_id'         => env('SSLCOMMERZ_STORE_ID'),
                'store_passwd'     => env('SSLCOMMERZ_STORE_PASSWD'),
                'total_amount'     => $payment->amount,
                'currency'         => $payment->currency ?: 'BDT',
                'tran_id'          => $payment->transaction_reference,
                'success_url'      => "{$baseUrl}/api/v1/payments/sslcommerz/success",
                'fail_url'         => "{$baseUrl}/api/v1/payments/sslcommerz/fail",
                'cancel_url'       => "{$baseUrl}/api/v1/payments/sslcommerz/cancel",
                'cus_name'         => $booking->customer_name ?: 'Parkly Driver',
                'cus_email'        => $booking->customer_email ?: 'driver@parkly.bd',
                'cus_add1'         => 'Dhaka',
                'cus_city'         => 'Dhaka',
                'cus_country'      => 'Bangladesh',
                'cus_phone'        => $booking->customer_phone ?: '01700000000',
                'shipping_method'  => 'NO',
                'product_name'     => 'Parking Reservation ' . $booking->booking_reference,
                'product_category' => 'Parking',
                'product_profile'  => 'non-physical-goods',
            ]);

            $json = $response->json();
            if (($json['status'] ?? '') === 'SUCCESS' && !empty($json['GatewayPageURL'])) {
                return (string) $json['GatewayPageURL'];
            }
        } catch (\Throwable) {
            // Fall back smoothly to built-in Parkly Sandbox OTP gateway
        }
        return null;
    }

    private function dispatchPaymentNotifications(Booking $booking, Payment $payment): void
    {
        $facilityName = $booking->parkingFacility?->name ?? 'Parking Facility';

        try {
            if ($booking->user) {
                $booking->user->notify(new ParklyEventNotification(
                    'booking_confirmed',
                    'Booking Confirmed & Paid',
                    "Your booking #{$booking->booking_reference} at {$facilityName} (৳{$payment->amount}) is confirmed.",
                    "/booking/{$booking->id}/confirmation"
                ));
            }
        } catch (\Throwable) {
            // Non-blocking notification
        }

        try {
            $operatorId = $booking->parkingFacility?->created_by;
            if ($operatorId) {
                AdminNotification::create([
                    'recipient_user_id' => $operatorId,
                    'type'              => 'new_booking',
                    'title'             => 'New Paid Booking',
                    'message'           => "Booking #{$booking->booking_reference} confirmed at {$facilityName} (৳{$payment->amount}).",
                ]);
            }
        } catch (\Throwable) {
            // Non-blocking notification
        }
    }
}
