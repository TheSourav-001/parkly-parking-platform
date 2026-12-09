<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OperatorBookingResource;
use App\Models\Booking;
use App\Models\ParkingFacility;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class OperatorDashboardController extends Controller
{
    public function overview(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', ParkingFacility::class);

        $operator = $request->user();
        $facilityQuery = $operator->createdFacilities();

        $bookingMetrics = Booking::query()
            ->whereHas('parkingFacility', fn ($query) => $query->where('created_by', $operator->id))
            ->selectRaw('COUNT(*) as total')
            ->selectRaw(
                'SUM(CASE WHEN booking_status IN (?, ?) AND planned_start_at <= ? AND planned_end_at >= ? THEN 1 ELSE 0 END) as current',
                ['confirmed', 'active', now(), now()]
            )
            ->selectRaw('SUM(CASE WHEN booking_status = ? THEN 1 ELSE 0 END) as completed', ['completed'])
            ->first();

        $verifiedPayments = Payment::query()
            ->where('payment_status', 'paid')
            ->whereNotNull('verified_at')
            ->whereHas('booking.parkingFacility', fn ($query) => $query->where('created_by', $operator->id))
            ->selectRaw('currency, SUM(amount) as total')
            ->groupBy('currency')
            ->orderBy('currency')
            ->get()
            ->map(fn (Payment $payment) => [
                'currency' => $payment->currency,
                'amount' => number_format((float) $payment->total, 2, '.', ''),
            ])
            ->values();

        return response()->json([
            'status' => 'success',
            'data' => [
                'facilities' => [
                    'total' => (clone $facilityQuery)->count(),
                    'active' => (clone $facilityQuery)->where('is_active', true)->count(),
                    'inactive' => (clone $facilityQuery)->where('is_active', false)->count(),
                ],
                'bookings' => [
                    'total' => (int) $bookingMetrics->total,
                    'current' => (int) $bookingMetrics->current,
                    'completed' => (int) $bookingMetrics->completed,
                ],
                'verified_payments' => $verifiedPayments,
                'commission_rate' => config('parkly.operator_commission_rate', 0.10),
            ],
        ]);
    }

    public function settlements(Request $request): JsonResponse
    {
        $operator = $request->user();
        $period = $request->query('period', 'all');
        $facilityIds = $operator->createdFacilities()->pluck('id');

        $query = Booking::whereIn('parking_facility_id', $facilityIds)
            ->where('payment_status', 'paid')
            ->whereNotIn('booking_status', ['refunded', 'cancelled']);

        if (in_array($period, ['7d', '30d'], true)) {
            $days = $period === '7d' ? 7 : 30;
            $query->where('created_at', '>=', now()->subDays($days));
        }

        $gross = (float) $query->sum('total_amount');
        $count = (int) $query->count();
        $rate = (float) config('parkly.operator_commission_rate', 0.10);
        $commission = round($gross * $rate, 2);
        $netPayable = max(0, round($gross - $commission, 2));

        return response()->json([
            'success' => true,
            'data' => [
                'period' => $period,
                'count' => $count,
                'gross' => $gross,
                'commission_rate' => $rate,
                'commission' => $commission,
                'net_payable' => $netPayable,
            ],
        ]);
    }

    public function bookings(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', ParkingFacility::class);

        $validated = $request->validate([
            'facility_id' => ['sometimes', 'integer', 'min:1'],
            'status' => ['sometimes', 'string', 'max:32'],
            'from' => ['sometimes', 'date'],
            'to' => ['sometimes', 'date', 'after_or_equal:from'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        if (isset($validated['facility_id']) && ! $request->user()
            ->createdFacilities()
            ->whereKey($validated['facility_id'])
            ->exists()) {
            throw ValidationException::withMessages([
                'facility_id' => ['The selected facility is invalid.'],
            ]);
        }

        $query = Booking::query()
            ->whereHas('parkingFacility', function ($facilityQuery) use ($request, $validated) {
                $facilityQuery->where('created_by', $request->user()->id);

                if (isset($validated['facility_id'])) {
                    $facilityQuery->whereKey($validated['facility_id']);
                }
            })
            ->with(['parkingFacility:id,name', 'vehicleType:id,name,slug'])
            ->orderByDesc('planned_start_at')
            ->orderByDesc('id');

        if (isset($validated['status'])) {
            $query->where('booking_status', $validated['status']);
        }

        if (isset($validated['from'])) {
            $query->whereDate('planned_start_at', '>=', $validated['from']);
        }

        if (isset($validated['to'])) {
            $query->whereDate('planned_start_at', '<=', $validated['to']);
        }

        $perPage = $validated['per_page'] ?? 15;
        $bookings = $query->paginate($perPage)->withQueryString();

        return response()->json([
            'status' => 'success',
            'data' => OperatorBookingResource::collection($bookings)->resolve($request),
            'meta' => [
                'current_page' => $bookings->currentPage(),
                'per_page' => $bookings->perPage(),
                'total' => $bookings->total(),
                'last_page' => $bookings->lastPage(),
            ],
        ]);
    }
}
