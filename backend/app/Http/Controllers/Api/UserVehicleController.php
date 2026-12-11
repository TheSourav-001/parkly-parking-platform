<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\UserVehicle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UserVehicleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $vehicles = UserVehicle::with('vehicleType:id,name,slug')
            ->where('user_id', $request->user()->id)
            ->orderByDesc('id')
            ->get();

        return response()->json(['success' => true, 'data' => $vehicles]);
    }

    public function store(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $validated = $request->validate([
            'vehicle_type_id' => 'required|integer|exists:vehicle_types,id',
            'plate_number' => [
                'required', 'string', 'max:32',
                Rule::unique('user_vehicles', 'plate_number')->where('user_id', $userId),
            ],
            'nickname' => 'nullable|string|max:64',
        ], [
            'plate_number.unique' => 'এই নম্বরপ্লেটের গাড়িটি ইতিমধ্যেই আপনার গ্যারেজে সংরক্ষিত আছে।',
        ]);

        $vehicle = UserVehicle::create([
            'user_id' => $userId,
            'vehicle_type_id' => $validated['vehicle_type_id'],
            'plate_number' => strtoupper(trim($validated['plate_number'])),
            'nickname' => $validated['nickname'] ?? null,
        ])->load('vehicleType:id,name,slug');

        return response()->json(['success' => true, 'data' => $vehicle], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $userId = $request->user()->id;
        $vehicle = UserVehicle::where('user_id', $userId)->findOrFail($id);

        $validated = $request->validate([
            'vehicle_type_id' => 'required|integer|exists:vehicle_types,id',
            'plate_number' => [
                'required', 'string', 'max:32',
                Rule::unique('user_vehicles', 'plate_number')->where('user_id', $userId)->ignore($vehicle->id),
            ],
            'nickname' => 'nullable|string|max:64',
        ], [
            'plate_number.unique' => 'এই নম্বরপ্লেটের গাড়িটি ইতিমধ্যেই আপনার গ্যারেজে সংরক্ষিত আছে।',
        ]);

        $vehicle->update([
            'vehicle_type_id' => $validated['vehicle_type_id'],
            'plate_number' => strtoupper(trim($validated['plate_number'])),
            'nickname' => $validated['nickname'] ?? null,
        ]);

        return response()->json(['success' => true, 'data' => $vehicle->fresh('vehicleType:id,name,slug')]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $vehicle = UserVehicle::where('user_id', $request->user()->id)->findOrFail($id);
        $vehicle->delete();

        return response()->json(['success' => true, 'message' => 'Vehicle removed.']);
    }
}

