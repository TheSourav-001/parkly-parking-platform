<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AvailabilityUpdate;
use App\Models\FacilityAvailability;
use App\Models\FacilityPhoto;
use App\Models\FacilityVehicleRate;
use App\Models\ParkingFacility;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdminFacilityController extends Controller
{
    public function index(Request $request)
    {
        $query = ParkingFacility::with(['location:id,name,type,slug,parent_id'])
            ->withCount(['bookings', 'reviews']);

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('address_text', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if ($request->filled('is_active')) {
            $query->where('is_active', filter_var($request->query('is_active'), FILTER_VALIDATE_BOOLEAN));
        }

        if ($request->filled('is_verified')) {
            $query->where('is_active', filter_var($request->query('is_verified'), FILTER_VALIDATE_BOOLEAN));
        }

        if ($thana = $request->query('thana')) {
            $query->whereHas('location', fn ($q) => $q->where('name', $thana));
        }

        $facilities = $query->latest()->paginate((int) $request->query('per_page', 15));

        return response()->json([
            'success' => true,
            'data' => $facilities,
        ]);
    }

    public function show($id)
    {
        $facility = ParkingFacility::with([
            'location',
            'vehicleRates.vehicleType',
            'availabilities.vehicleType',
            'photos',
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $facility,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:parking_facilities,slug',
            'address' => 'required_without:address_text|string|max:500',
            'address_text' => 'required_without:address|string|max:500',
            'location_id' => 'required|exists:locations,id',
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
            'contact_number' => 'nullable|string|max:50',
            'place_id' => 'nullable|string|max:255',
            'description' => 'nullable|string|max:1000',
            'is_active' => 'boolean',
        ]);

        $validated['address_text'] = $validated['address_text'] ?? $validated['address'];
        unset($validated['address']);
        $validated['slug'] = !empty($validated['slug']) ? $validated['slug'] : Str::slug($validated['name']) . '-' . Str::random(4);
        $facility = ParkingFacility::create($validated);

        AuditLogService::record($request, 'facility.create', 'ParkingFacility', $facility->id, null, $facility->toArray());

        return response()->json([
            'success' => true,
            'message' => 'Parking facility created.',
            'data' => $facility,
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $facility = ParkingFacility::findOrFail($id);
        $oldValues = $facility->toArray();

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'slug' => 'sometimes|string|max:255|unique:parking_facilities,slug,' . $facility->id,
            'address' => 'sometimes|string|max:500',
            'address_text' => 'sometimes|string|max:500',
            'location_id' => 'sometimes|exists:locations,id',
            'latitude' => 'sometimes|numeric|between:-90,90',
            'longitude' => 'sometimes|numeric|between:-180,180',
            'facility_type' => 'nullable|string|max:100',
            'operating_hours' => 'nullable|string|max:255',
            'contact_phone' => 'nullable|string|max:50',
            'contact_number' => 'nullable|string|max:50',
            'place_id' => 'nullable|string|max:255',
            'gate_entry' => 'nullable|string|max:255',
            'height_restriction' => 'nullable|string|max:100',
            'vehicle_restriction' => 'nullable|string|max:255',
            'accessibility_info' => 'nullable|string|max:255',
            'amenities' => 'nullable|array',
            'is_active' => 'boolean',
        ]);

        if (isset($validated['address'])) {
            $validated['address_text'] = $validated['address'];
            unset($validated['address']);
        }
        if (isset($validated['contact_phone'])) {
            $validated['contact_number'] = $validated['contact_phone'];
            unset($validated['contact_phone']);
        }

        $facility->update($validated);
        Cache::forget("parkly_facility_details_{$facility->id}");

        AuditLogService::record($request, 'facility.update', 'ParkingFacility', $facility->id, $oldValues, $facility->fresh()->toArray());

        return response()->json([
            'success' => true,
            'message' => 'Parking facility updated.',
            'data' => $facility->fresh(),
        ]);
    }

    public function destroy(Request $request, $id)
    {
        $facility = ParkingFacility::findOrFail($id);
        $oldValues = $facility->toArray();
        $facility->delete();
        Cache::forget("parkly_facility_details_{$id}");

        AuditLogService::record($request, 'facility.delete', 'ParkingFacility', (int) $id, $oldValues, null);

        return response()->json([
            'success' => true,
            'message' => 'Parking facility deleted.',
        ]);
    }

    public function toggleVerify(Request $request, $id)
    {
        $facility = ParkingFacility::findOrFail($id);
        $old = ['is_active' => $facility->is_active];
        $facility->is_active = !$facility->is_active;
        $facility->save();

        Cache::forget("parkly_facility_details_{$facility->id}");

        AuditLogService::record(
            $request,
            $facility->is_active ? 'facility.verify' : 'facility.unverify',
            'ParkingFacility',
            $facility->id,
            $old,
            ['is_active' => $facility->is_active]
        );

        return response()->json([
            'success' => true,
            'message' => $facility->is_active ? 'Facility verified.' : 'Facility unverified.',
            'data' => $facility,
        ]);
    }

    public function syncRates(Request $request, $id)
    {
        $facility = ParkingFacility::findOrFail($id);

        $validated = $request->validate([
            'rates' => 'required|array',
            'rates.*.vehicle_type_id' => 'required|exists:vehicle_types,id',
            'rates.*.hourly_rate' => 'required|numeric|min:0',
            'rates.*.first_hour_rate' => 'nullable|numeric|min:0',
            'rates.*.subsequent_hour_rate' => 'nullable|numeric|min:0',
            'rates.*.daily_rate' => 'nullable|numeric|min:0',
            'rates.*.monthly_rate' => 'nullable|numeric|min:0',
            'rates.*.pricing_source' => 'nullable|string|max:100',
            'rates.*.verification_status' => 'nullable|in:verified,pending_verification,unverified',
        ]);

        DB::transaction(function () use ($facility, $validated) {
            foreach ($validated['rates'] as $rate) {
                FacilityVehicleRate::updateOrCreate(
                    [
                        'parking_facility_id' => $facility->id,
                        'vehicle_type_id' => $rate['vehicle_type_id'],
                    ],
                    [
                        'hourly_rate' => $rate['hourly_rate'],
                        'first_hour_rate' => $rate['first_hour_rate'] ?? $rate['hourly_rate'],
                        'subsequent_hour_rate' => $rate['subsequent_hour_rate'] ?? $rate['hourly_rate'],
                        'daily_rate' => $rate['daily_rate'] ?? null,
                        'monthly_rate' => $rate['monthly_rate'] ?? null,
                        'pricing_source' => $rate['pricing_source'] ?? 'admin_panel',
                        'verification_status' => $rate['verification_status'] ?? 'verified',
                        'last_verified_at' => now(),
                    ]
                );
            }
        });

        Cache::forget("parkly_facility_details_{$facility->id}");
        AuditLogService::record($request, 'facility.rates_sync', 'ParkingFacility', $facility->id, null, $validated['rates']);

        return response()->json([
            'success' => true,
            'message' => 'Facility vehicle rates updated.',
            'data' => $facility->vehicleRates()->with('vehicleType')->get(),
        ]);
    }

    public function syncAvailability(Request $request, $id)
    {
        $facility = ParkingFacility::findOrFail($id);

        $validated = $request->validate([
            'availabilities' => 'required|array',
            'availabilities.*.vehicle_type_id' => 'required|exists:vehicle_types,id',
            'availabilities.*.total_capacity' => 'required|integer|min:0',
            'availabilities.*.available_slots' => 'required|integer|min:0',
        ]);

        DB::transaction(function () use ($facility, $validated, $request) {
            foreach ($validated['availabilities'] as $item) {
                $avail = FacilityAvailability::updateOrCreate(
                    [
                        'parking_facility_id' => $facility->id,
                        'vehicle_type_id' => $item['vehicle_type_id'],
                    ],
                    [
                        'total_capacity' => $item['total_capacity'],
                        'available_slots' => min($item['available_slots'], $item['total_capacity']),
                    ]
                );

                AvailabilityUpdate::create([
                    'parking_facility_id' => $facility->id,
                    'vehicle_type_id' => $item['vehicle_type_id'],
                    'available_slots' => $avail->available_slots,
                    'updated_by' => $request->user()->id,
                    'source' => 'admin_panel',
                ]);
            }
        });

        Cache::forget("parkly_facility_details_{$facility->id}");
        AuditLogService::record($request, 'facility.availability_sync', 'ParkingFacility', $facility->id, null, $validated['availabilities']);

        return response()->json([
            'success' => true,
            'message' => 'Facility availability updated.',
            'data' => $facility->availabilities()->with('vehicleType')->get(),
        ]);
    }

    public function storePhoto(Request $request, $id)
    {
        $facility = ParkingFacility::findOrFail($id);

        $validated = $request->validate([
            'url' => 'required|url|max:1000',
            'is_primary' => 'boolean',
        ]);

        $photo = FacilityPhoto::create([
            'parking_facility_id' => $facility->id,
            'url' => $validated['url'],
            'is_primary' => $validated['is_primary'] ?? false,
        ]);

        Cache::forget("parkly_facility_details_{$facility->id}");
        AuditLogService::record($request, 'facility.photo_add', 'FacilityPhoto', $photo->id, null, $photo->toArray());

        return response()->json([
            'success' => true,
            'data' => $photo,
        ], 201);
    }

    public function destroyPhoto(Request $request, $id, $photoId)
    {
        $photo = FacilityPhoto::where('parking_facility_id', $id)->findOrFail($photoId);
        $old = $photo->toArray();
        $photo->delete();

        Cache::forget("parkly_facility_details_{$id}");
        AuditLogService::record($request, 'facility.photo_delete', 'FacilityPhoto', (int) $photoId, $old, null);

        return response()->json([
            'success' => true,
            'message' => 'Photo removed.',
        ]);
    }
}
