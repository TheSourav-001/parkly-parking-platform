<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Operator\UpdateOperatorAvailabilityRequest;
use App\Models\AvailabilityUpdate;
use App\Models\FacilityAvailability;
use App\Models\ParkingFacility;
use App\Models\VehicleType;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class OperatorAvailabilityController extends Controller
{
    public function index(Request $request, ParkingFacility $facility): JsonResponse
    {
        Gate::authorize('view', $facility);

        $availability = $facility->availabilities()
            ->with('vehicleType:id,name,slug')
            ->orderBy('vehicle_type_id')
            ->get()
            ->map(fn (FacilityAvailability $item) => $this->serializeAvailability($item))
            ->values();

        return response()->json([
            'status' => 'success',
            'data' => $availability,
        ]);
    }

    public function update(
        UpdateOperatorAvailabilityRequest $request,
        ParkingFacility $facility,
        VehicleType $vehicleType
    ): JsonResponse {
        if (! $vehicleType->is_active) {
            abort(404);
        }

        $validated = $request->validated();
        if (! array_key_exists('total_slots', $validated) && ! array_key_exists('available_slots', $validated)) {
            throw ValidationException::withMessages([
                'availability' => ['Provide total_slots, available_slots, or both.'],
            ]);
        }

        $operator = $request->user();
        [$availability, $changed] = DB::transaction(function () use ($operator, $facility, $vehicleType, $validated) {
            $ownedFacility = $operator->createdFacilities()
                ->whereKey($facility->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $availability = FacilityAvailability::query()
                ->where('parking_facility_id', $ownedFacility->id)
                ->where('vehicle_type_id', $vehicleType->id)
                ->lockForUpdate()
                ->first();
            $isNew = ! $availability;

            if (! $availability && (
                ! array_key_exists('total_slots', $validated)
                || ! array_key_exists('available_slots', $validated)
            )) {
                throw ValidationException::withMessages([
                    'total_slots' => ['Both total_slots and available_slots are required for a new availability record.'],
                ]);
            }

            $oldTotal = $availability?->total_slots ?? 0;
            $oldAvailable = $availability?->available_slots ?? 0;
            $totalSlots = $validated['total_slots'] ?? $oldTotal;
            $availableSlots = $validated['available_slots'] ?? $oldAvailable;

            if ($availability && array_key_exists('total_slots', $validated)
                && ! array_key_exists('available_slots', $validated)) {
                $occupiedSlots = $oldTotal - $oldAvailable;
                if ($totalSlots < $occupiedSlots) {
                    throw ValidationException::withMessages([
                        'total_slots' => ['Total capacity cannot be lower than the currently occupied capacity.'],
                    ]);
                }
                $availableSlots = $totalSlots - $occupiedSlots;
            }

            if ($availableSlots > $totalSlots) {
                throw ValidationException::withMessages([
                    'available_slots' => ['Available slots cannot exceed total capacity.'],
                ]);
            }

            if (! $availability) {
                $availability = new FacilityAvailability([
                    'parking_facility_id' => $ownedFacility->id,
                    'vehicle_type_id' => $vehicleType->id,
                ]);
            }

            $changed = $isNew || $totalSlots !== $oldTotal || $availableSlots !== $oldAvailable;
            if ($changed) {
                $availability->total_slots = $totalSlots;
                $availability->available_slots = $availableSlots;
                $availability->last_updated_by = $operator->id;
                $availability->last_updated_at = now();
                $availability->save();

                $reason = $validated['change_reason'] ?? null;
                if (! $reason && $totalSlots !== $oldTotal) {
                    $reason = "Total capacity changed from {$oldTotal} to {$totalSlots}.";
                }

                AvailabilityUpdate::create([
                    'parking_facility_id' => $ownedFacility->id,
                    'vehicle_type_id' => $vehicleType->id,
                    'old_available_slots' => $oldAvailable,
                    'new_available_slots' => $availableSlots,
                    'change_reason' => $reason ?: 'Operator availability update',
                    'updated_by' => $operator->id,
                    'created_at' => now(),
                ]);
            }

            return [$availability->load('vehicleType:id,name,slug'), $changed];
        });

        return response()->json([
            'status' => 'success',
            'data' => $this->serializeAvailability($availability),
            'changed' => $changed,
        ]);
    }

    public function history(Request $request, ParkingFacility $facility): JsonResponse
    {
        Gate::authorize('view', $facility);

        $validated = $request->validate([
            'vehicle_type_id' => ['sometimes', 'integer', 'exists:vehicle_types,id'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $query = $facility->availabilityUpdates()
            ->with('vehicleType:id,name,slug')
            ->orderByDesc('created_at')
            ->orderByDesc('id');

        if (isset($validated['vehicle_type_id'])) {
            $query->where('vehicle_type_id', $validated['vehicle_type_id']);
        }

        $updates = $query->paginate($validated['per_page'] ?? 25)->withQueryString();

        return response()->json([
            'status' => 'success',
            'data' => $updates->getCollection()->map(fn (AvailabilityUpdate $update) => [
                'id' => $update->id,
                'vehicle_type' => $update->vehicleType ? [
                    'id' => $update->vehicleType->id,
                    'name' => $update->vehicleType->name,
                    'slug' => $update->vehicleType->slug,
                ] : null,
                'old_available_slots' => $update->old_available_slots,
                'new_available_slots' => $update->new_available_slots,
                'change_reason' => $update->change_reason,
                'created_at' => $update->created_at?->toISOString(),
            ])->values(),
            'meta' => [
                'current_page' => $updates->currentPage(),
                'per_page' => $updates->perPage(),
                'total' => $updates->total(),
                'last_page' => $updates->lastPage(),
            ],
        ]);
    }

    private function serializeAvailability(FacilityAvailability $availability): array
    {
        return [
            'id' => $availability->id,
            'vehicle_type' => $availability->vehicleType ? [
                'id' => $availability->vehicleType->id,
                'name' => $availability->vehicleType->name,
                'slug' => $availability->vehicleType->slug,
            ] : null,
            'total_slots' => $availability->total_slots,
            'available_slots' => $availability->available_slots,
            'last_updated_at' => $availability->last_updated_at?->toISOString(),
        ];
    }
}
