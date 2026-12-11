<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\FacilityAvailability;
use App\Models\FacilityVehicleRate;
use App\Models\Invoice;
use App\Models\ParkingFacility;
use App\Models\Payment;
use App\Models\VehicleType;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class BookingController extends Controller
{
    /**
     * GET /api/v1/bookings
     * List bookings for the authenticated user (ordered newest first).
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $bookings = Booking::with(['parkingFacility.location', 'vehicleType', 'invoice', 'payments'])
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id);
                if ($user->email) {
                    $q->orWhere(function ($q2) use ($user) {
                        $q2->whereNull('user_id')->where('customer_email', $user->email);
                    });
                }
            })
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'status' => 'success',
            'data'   => $bookings,
        ]);
    }

    /**
     * POST /api/v1/bookings/calculate
     * Validate and calculate pricing and availability before creating a booking.
     */
    public function calculate(Request $request): JsonResponse
    {
        $this->ensureSeededData();

        $validated = $request->validate([
            'parking_facility_id'   => 'nullable|integer',
            'parking_facility_name' => 'nullable|string|max:255',
            'vehicle_type_id'       => 'nullable|integer',
            'vehicle_type_slug'     => 'nullable|string|max:64',
            'planned_start_at'    => 'required|date|after_or_equal:today',
            'duration_minutes'    => 'required|integer|min:30|max:1440',
        ]);

        $validated = $this->resolveBookingReferences($validated);

        $calculation = $this->calculateBookingValues(
            $validated['parking_facility_id'],
            $validated['vehicle_type_id'],
            $validated['planned_start_at'],
            $validated['duration_minutes']
        );

        if (!$calculation['success']) {
            return response()->json([
                'status'  => 'error',
                'message' => $calculation['message'],
            ], 422);
        }

        return response()->json([
            'status' => 'success',
            'data'   => $calculation['data'],
        ]);
    }

    /**
     * POST /api/v1/bookings
     * Create a new booking with temporary hold.
     */
    public function store(Request $request): JsonResponse
    {
        $this->ensureSeededData();

        $user = $request->user('sanctum') ?? $request->user();

        $validated = $request->validate([
            'parking_facility_id'   => 'nullable|integer',
            'parking_facility_name' => 'nullable|string|max:255',
            'vehicle_type_id'       => 'nullable|integer',
            'vehicle_type_slug'     => 'nullable|string|max:64',
            'vehicle_plate_number'  => 'nullable|string|max:32',
            'customer_name'         => 'required|string|max:128',
            'customer_phone'        => 'required|string|max:32',
            'customer_email'        => 'nullable|email|max:128',
            'planned_start_at'      => 'required|date|after_or_equal:today',
            'duration_minutes'      => 'required|integer|min:30|max:1440',
        ]);

        $validated = $this->resolveBookingReferences($validated);

        return DB::transaction(function () use ($validated, $user) {
            // Lock availability row for concurrency protection
            $availability = FacilityAvailability::where('parking_facility_id', $validated['parking_facility_id'])
                ->where('vehicle_type_id', $validated['vehicle_type_id'])
                ->lockForUpdate()
                ->first();

            if ($availability && $availability->available_slots <= 0) {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'No parking slots currently available for this vehicle type at this facility.',
                ], 422);
            }

            $calc = $this->calculateBookingValues(
                $validated['parking_facility_id'],
                $validated['vehicle_type_id'],
                $validated['planned_start_at'],
                $validated['duration_minutes']
            );

            if (!$calc['success']) {
                return response()->json([
                    'status'  => 'error',
                    'message' => $calc['message'],
                ], 422);
            }

            $details = $calc['data'];

            // Overlap check for same driver + vehicle plate in active bookings
            $plate = trim((string) ($validated['vehicle_plate_number'] ?? ''));
            if ($plate !== '') {
                $overlap = Booking::where('vehicle_plate_number', $plate)
                    ->whereIn('booking_status', ['pending_payment', 'confirmed', 'active', 'checked_in'])
                    ->where(function ($q) use ($user, $validated) {
                        if ($user) {
                            $q->where('user_id', $user->id);
                        } else {
                            $q->where('customer_phone', $validated['customer_phone']);
                        }
                    })
                    ->where('planned_start_at', '<', $details['planned_end_at'])
                    ->where('planned_end_at', '>', $details['planned_start_at'])
                    ->exists();

                if ($overlap) {
                    return response()->json([
                        'status'  => 'error',
                        'message' => 'এই গাড়ির নম্বরপ্লেটের জন্য নির্বাচিত সময়ে ইতিমধ্যেই একটি সক্রিয় বুকিং রয়েছে।',
                    ], 422);
                }
            }

            $bookingReference = 'PK-' . strtoupper(Str::random(4)) . '-' . rand(1000, 9999);

            $booking = Booking::create([
                'booking_reference'    => $bookingReference,
                'user_id'              => $user?->id,
                'parking_facility_id'  => $validated['parking_facility_id'],
                'vehicle_type_id'      => $validated['vehicle_type_id'],
                'vehicle_plate_number' => $validated['vehicle_plate_number'] ?? null,
                'customer_name'        => $validated['customer_name'],
                'customer_phone'       => $validated['customer_phone'],
                'customer_email'       => $validated['customer_email'] ?? $user?->email,
                'planned_start_at'     => $details['planned_start_at'],
                'duration_minutes'     => $validated['duration_minutes'],
                'planned_end_at'       => $details['planned_end_at'],
                'unit_rate'            => $details['unit_rate'],
                'rate_unit'            => $details['rate_unit'],
                'base_amount'          => $details['base_amount'],
                'total_amount'         => $details['total_amount'],
                'currency'             => 'BDT',
                'booking_status'       => 'pending_payment',
                'payment_status'       => 'initiated',
                'capacity_held'        => true,
                'hold_expires_at'      => now()->addMinutes(15),
            ]);

            // Decrement available slots temporarily
            if ($availability && $availability->available_slots > 0) {
                $availability->decrement('available_slots');
            }

            $booking->load(['parkingFacility.location', 'vehicleType']);

            return response()->json([
                'status'  => 'success',
                'message' => 'Booking created. Proceed to payment.',
                'data'    => $booking,
            ], 201);
        });
    }

    /**
     * GET /api/v1/bookings/{id}
     */
    public function show($id, Request $request): JsonResponse
    {
        $user = $request->user('sanctum') ?? $request->user();

        $booking = Booking::with([
            'parkingFacility.location',
            'parkingFacility.vehicleRates.vehicleType',
            'vehicleType',
            'payments',
            'invoice',
        ])->findOrFail($id);

        $refMatch = $request->filled('ref') && $request->query('ref') === $booking->booking_reference;
        $isFacilityOperator = $user && $booking->parkingFacility && (int) $booking->parkingFacility->created_by === (int) $user->id;

        if ($booking->user_id && !$refMatch && (!$user || ((int) $booking->user_id !== (int) $user->id && $user->role !== 'admin' && !$isFacilityOperator))) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Unauthorized access to this booking.',
            ], 403);
        }

        return response()->json([
            'status' => 'success',
            'data'   => $booking,
        ]);
    }

    /**
     * Helper to compute prices server-side.
     */
    protected function calculateBookingValues(int $facilityId, int $vehicleTypeId, string $startAt, int $durationMinutes): array
    {
        $rate = FacilityVehicleRate::where('parking_facility_id', $facilityId)
            ->where('vehicle_type_id', $vehicleTypeId)
            ->where('is_active', true)
            ->orderByRaw("CASE WHEN rate_unit IN ('hourly', 'hour') THEN 0 ELSE 1 END")
            ->first();

        if (!$rate) {
            return [
                'success' => false,
                'message' => 'No active parking rate found for this vehicle type.',
            ];
        }

        $startDate = Carbon::parse($startAt);
        $endDate = $startDate->copy()->addMinutes($durationMinutes);

        // Duration in hours (rounded up to nearest hour or fractional)
        $hours = ceil($durationMinutes / 60);
        $baseAmount = round($hours * (float) $rate->rate_amount, 2);

        if ($rate->min_charge_amount && $baseAmount < (float) $rate->min_charge_amount) {
            $baseAmount = (float) $rate->min_charge_amount;
        }

        $serviceFee = 0.00;
        $totalAmount = $baseAmount + $serviceFee;

        return [
            'success' => true,
            'data'    => [
                'planned_start_at' => $startDate->toDateTimeString(),
                'planned_end_at'   => $endDate->toDateTimeString(),
                'duration_hours'   => $hours,
                'duration_minutes' => $durationMinutes,
                'unit_rate'        => (float) $rate->rate_amount,
                'rate_unit'        => $rate->rate_unit ?: 'hour',
                'base_amount'      => $baseAmount,
                'service_fee'      => $serviceFee,
                'total_amount'     => $totalAmount,
                'currency'         => 'BDT',
            ],
        ];
    }

    /**
     * Map stable client identifiers to database IDs. This keeps bookings correct
     * when a development database has different auto-increment values.
     */
    protected function resolveBookingReferences(array $validated): array
    {
        $facility = !empty($validated['parking_facility_name'])
            ? ParkingFacility::where('name', $validated['parking_facility_name'])->first()
            : ParkingFacility::find($validated['parking_facility_id'] ?? null);

        $vehicleType = !empty($validated['vehicle_type_slug'])
            ? VehicleType::where('slug', $validated['vehicle_type_slug'])->first()
            : VehicleType::find($validated['vehicle_type_id'] ?? null);

        $errors = [];
        if (!$facility) {
            $errors['parking_facility_id'] = ['The selected parking facility is invalid.'];
        }
        if (!$vehicleType) {
            $errors['vehicle_type_id'] = ['The selected vehicle type is invalid.'];
        }
        if ($errors) {
            throw ValidationException::withMessages($errors);
        }

        $validated['parking_facility_id'] = $facility->id;
        $validated['vehicle_type_id'] = $vehicleType->id;

        return $validated;
    }

    /**
     * Ensure vehicle types and parking facilities are seeded if a teammate's DB is empty.
     */
    protected function ensureSeededData(): void
    {
        if (VehicleType::count() === 0 || ParkingFacility::count() === 0) {
            (new \Database\Seeders\ParkingFacilitySeeder())->run();
        }
    }
}
