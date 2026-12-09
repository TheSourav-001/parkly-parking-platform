<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Operator\StoreOperatorFacilityRequest;
use App\Http\Requests\Operator\UpdateOperatorFacilityRequest;
use App\Http\Resources\OperatorFacilityResource;
use App\Models\ParkingFacility;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;

class OperatorFacilityController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', ParkingFacility::class);

        $facilities = $request->user()
            ->createdFacilities()
            ->with([
                'location',
                'vehicleRates.vehicleType',
                'availabilities.vehicleType',
            ])
            ->orderBy('name')
            ->paginate(15);

        return OperatorFacilityResource::collection($facilities);
    }

    public function show(ParkingFacility $facility): OperatorFacilityResource
    {
        Gate::authorize('view', $facility);

        $facility->load([
            'location',
            'vehicleRates.vehicleType',
            'availabilities.vehicleType',
        ]);

        return new OperatorFacilityResource($facility);
    }

    public function store(StoreOperatorFacilityRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $baseSlug = Str::slug($validated['name']) ?: 'parking-facility';

        $facility = DB::transaction(function () use ($request, $validated, $baseSlug) {
            $facility = ParkingFacility::create([
                ...$validated,
                'slug' => $baseSlug.'-'.Str::lower(Str::random(8)),
                'created_by' => $request->user()->id,
                'updated_by' => null,
                'is_active' => false,
            ]);

            return $facility->load([
                'location',
                'vehicleRates.vehicleType',
                'availabilities.vehicleType',
            ]);
        });

        return response()->json([
            'status' => 'success',
            'data' => (new OperatorFacilityResource($facility))->resolve($request),
        ], 201);
    }

    public function update(UpdateOperatorFacilityRequest $request, ParkingFacility $facility): JsonResponse
    {
        $validated = $request->validated();
        $operator = $request->user();

        $facility = DB::transaction(function () use ($operator, $facility, $validated) {
            $ownedFacility = $operator->createdFacilities()
                ->whereKey($facility->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $ownedFacility->fill($validated);
            $ownedFacility->updated_by = $operator->id;
            $ownedFacility->save();

            return $ownedFacility->load([
                'location',
                'vehicleRates.vehicleType',
                'availabilities.vehicleType',
            ]);
        });

        return response()->json([
            'status' => 'success',
            'data' => (new OperatorFacilityResource($facility))->resolve($request),
        ]);
    }
}
