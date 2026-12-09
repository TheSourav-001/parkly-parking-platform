<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Operator\SaveOperatorRateRequest;
use App\Models\FacilityVehicleRate;
use App\Models\ParkingFacility;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class OperatorRateController extends Controller
{
    public function index(Request $request, ParkingFacility $facility): JsonResponse
    {
        Gate::authorize('view', $facility);

        $rates = $facility->vehicleRates()
            ->with('vehicleType:id,name,slug')
            ->orderBy('vehicle_type_id')
            ->orderBy('rate_unit')
            ->get()
            ->map(fn (FacilityVehicleRate $rate) => $this->serializeRate($rate))
            ->values();

        return response()->json([
            'status' => 'success',
            'data' => $rates,
        ]);
    }

    public function save(SaveOperatorRateRequest $request, ParkingFacility $facility): JsonResponse
    {
        $validated = $request->validated();
        $operator = $request->user();

        $rate = DB::transaction(function () use ($operator, $facility, $validated) {
            $ownedFacility = $operator->createdFacilities()
                ->whereKey($facility->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $rate = FacilityVehicleRate::query()
                ->where('parking_facility_id', $ownedFacility->id)
                ->where('vehicle_type_id', $validated['vehicle_type_id'])
                ->where('rate_unit', $validated['rate_unit'])
                ->lockForUpdate()
                ->first();

            if (! $rate) {
                $rate = new FacilityVehicleRate([
                    'parking_facility_id' => $ownedFacility->id,
                    'vehicle_type_id' => $validated['vehicle_type_id'],
                    'rate_unit' => $validated['rate_unit'],
                    'currency' => 'BDT',
                ]);
            }

            $rate->rate_amount = $validated['rate_amount'];
            $rate->min_charge_amount = $validated['min_charge_amount'] ?? $rate->min_charge_amount ?? 0;
            $rate->is_active = false;
            $rate->verification_status = 'pending_verification';
            $rate->last_verified_at = null;
            $rate->save();

            return $rate->load('vehicleType:id,name,slug');
        });

        return response()->json([
            'status' => 'success',
            'data' => $this->serializeRate($rate),
        ]);
    }

    private function serializeRate(FacilityVehicleRate $rate): array
    {
        return [
            'id' => $rate->id,
            'vehicle_type' => $rate->vehicleType ? [
                'id' => $rate->vehicleType->id,
                'name' => $rate->vehicleType->name,
                'slug' => $rate->vehicleType->slug,
            ] : null,
            'rate_amount' => $rate->rate_amount,
            'rate_unit' => $rate->rate_unit,
            'min_charge_amount' => $rate->min_charge_amount,
            'currency' => $rate->currency,
            'is_active' => (bool) $rate->is_active,
            'verification_status' => $rate->verification_status,
            'last_verified_at' => $rate->last_verified_at?->toISOString(),
        ];
    }
}
