<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Location;
use App\Models\VehicleType;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AdminMasterDataController extends Controller
{
    public function vehicleTypes()
    {
        return response()->json([
            'success' => true,
            'data' => VehicleType::orderBy('name')->get(),
        ]);
    }

    public function storeVehicleType(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:120',
            'slug' => 'nullable|string|max:120|unique:vehicle_types,slug',
            'group_name' => 'nullable|string|max:80',
            'is_active' => 'boolean',
        ]);

        $slug = !empty($validated['slug']) ? $validated['slug'] : Str::slug($validated['name']);
        if (VehicleType::where('slug', $slug)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'A vehicle type with this slug already exists.',
            ], 422);
        }

        $vt = VehicleType::create([
            'name' => $validated['name'],
            'slug' => $slug,
            'icon' => $validated['group_name'] ?? 'car',
            'is_active' => $validated['is_active'] ?? true,
        ]);

        AuditLogService::record($request, 'vehicle_type.create', 'VehicleType', $vt->id, null, $vt->toArray());

        return response()->json([
            'success' => true,
            'message' => 'Vehicle category created.',
            'data' => $vt,
        ], 201);
    }

    public function toggleVehicleType(Request $request, $id)
    {
        $vt = VehicleType::findOrFail($id);
        $old = ['is_active' => $vt->is_active];
        $vt->is_active = !$vt->is_active;
        $vt->save();

        AuditLogService::record($request, 'vehicle_type.toggle', 'VehicleType', $vt->id, $old, ['is_active' => $vt->is_active]);

        return response()->json([
            'success' => true,
            'data' => $vt,
        ]);
    }

    public function locations(Request $request)
    {
        $query = Location::withCount('parkingFacilities')->orderBy('type')->orderBy('name');

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('name_en', 'like', "%{$search}%")
                    ->orWhere('type', 'like', "%{$search}%");
            });
        }

        return response()->json([
            'success' => true,
            'data' => $query->get(),
        ]);
    }

    public function storeLocation(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'name_en' => 'nullable|string|max:150',
            'type' => 'nullable|string|in:division,district,thana,area',
            'parent_id' => 'nullable|integer|exists:locations,id',
        ]);

        $type = $validated['type'] ?? 'area';
        $exists = Location::where('name', $validated['name'])
            ->where('type', $type)
            ->exists();

        if ($exists) {
            return response()->json([
                'success' => false,
                'message' => 'This location already exists.',
            ], 422);
        }

        $location = Location::create([
            'name' => $validated['name'],
            'name_en' => $validated['name_en'] ?? $validated['name'],
            'type' => $type,
            'parent_id' => $validated['parent_id'] ?? null,
            'slug' => \Illuminate\Support\Str::slug($validated['name'] . '-' . $type . '-' . uniqid()),
            'is_active' => true,
        ]);

        AuditLogService::record($request, 'location.create', 'Location', $location->id, null, $location->toArray());

        return response()->json([
            'success' => true,
            'message' => 'Location added.',
            'data' => $location,
        ], 201);
    }
}
