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
        $query = Location::with('parent.parent')->withCount('parkingFacilities')->orderBy('type')->orderBy('name');

        if ($search = $request->query('search')) {
            $query->where('name', 'like', "%{$search}%");
        }

        return response()->json([
            'success' => true,
            'data' => $query->get(),
        ]);
    }

    public function storeLocation(Request $request)
    {
        $validated = $request->validate([
            'division' => 'nullable|string|max:100',
            'district' => 'required|string|max:100',
            'thana' => 'required|string|max:100',
            'area' => 'required|string|max:150',
        ]);

        $district = Location::firstOrCreate(
            ['type' => 'district', 'slug' => Str::slug($validated['district'])],
            ['name' => $validated['district']]
        );

        $thana = Location::firstOrCreate(
            ['type' => 'thana', 'parent_id' => $district->id, 'slug' => Str::slug($validated['thana'])],
            ['name' => $validated['thana']]
        );

        $areaSlug = Str::slug($validated['area']);
        if (Location::where('type', 'area')->where('parent_id', $thana->id)->where('slug', $areaSlug)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'This District/Thana/Area combination already exists.',
            ], 422);
        }

        $location = Location::create([
            'parent_id' => $thana->id,
            'type' => 'area',
            'name' => $validated['area'],
            'slug' => $areaSlug,
        ]);

        AuditLogService::record($request, 'location.create', 'Location', $location->id, null, $location->toArray());

        return response()->json([
            'success' => true,
            'message' => 'Location added.',
            'data' => $location,
        ], 201);
    }
}
