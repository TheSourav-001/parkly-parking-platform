<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FacilityPhoto;
use App\Models\ParkingFacility;
use App\Services\GooglePlacePhotosService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class ParkingFacilityController extends Controller
{
    /**
     * GET /api/v1/facilities
     *
     * Returns all active parking facilities with location, vehicle rates, and availability.
     * Supports optional filters: lat, lng, radius (km), vehicle_type (slug), q (text search).
     */
    public function index(Request $request): JsonResponse
    {
        $lat = $request->query('lat');
        $lng = $request->query('lng');
        $radius = $request->query('radius', 10);
        $vehicleType = $request->query('vehicle_type');
        $search = $request->query('q');

        if ($lat === null && $lng === null && !$vehicleType && !$search) {
            $cached = \Illuminate\Support\Facades\Cache::remember('parkly_facilities_default_v1', 30, function () {
                return ParkingFacility::query()
                    ->where('is_active', true)
                    ->with(['location', 'vehicleRates.vehicleType', 'availabilities.vehicleType'])
                    ->get();
            });
            return response()->json(['data' => $cached]);
        }

        $query = ParkingFacility::query()
            ->where('is_active', true)
            ->with(['location', 'vehicleRates.vehicleType', 'availabilities.vehicleType']);

        // If lat/lng provided, use Haversine formula to calculate distance and filter by radius
        if ($lat !== null && $lng !== null) {
            $lat = (float) $lat;
            $lng = (float) $lng;
            $radius = (float) $radius;

            // Haversine formula: distance in km
            $haversine = "(
                6371 * acos(
                    cos(radians(?))
                    * cos(radians(latitude))
                    * cos(radians(longitude) - radians(?))
                    + sin(radians(?))
                    * sin(radians(latitude))
                )
            )";

            $query->selectRaw("parking_facilities.*, {$haversine} AS distance", [$lat, $lng, $lat])
                ->having('distance', '<=', $radius)
                ->orderBy('distance', 'asc');
        } else {
            $query->select('parking_facilities.*')
                ->orderBy('name', 'asc');
        }

        // Filter by vehicle type slug
        if ($vehicleType) {
            $query->whereHas('vehicleRates', function ($q) use ($vehicleType) {
                $q->whereHas('vehicleType', function ($q2) use ($vehicleType) {
                    $q2->where('slug', $vehicleType);
                });
            });
        }

        // Text search on name and address
        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('address_text', 'like', "%{$search}%");
            });
        }

        $facilities = $query->get();

        return response()->json([
            'data' => $facilities,
            'meta' => [
                'total' => $facilities->count(),
            ],
        ]);
    }

    /**
     * GET /api/v1/facilities/{id}
     *
     * Returns a single facility with all eager-loaded relations (short-TTL cached, zero N+1).
     */
    public function show($id): JsonResponse
    {
        $cacheKey = "parkly_facility_details_{$id}";
        $facility = Cache::remember($cacheKey, 30, function () use ($id) {
            return ParkingFacility::with([
                'location',
                'vehicleRates.vehicleType',
                'availabilities.vehicleType',
                'photos',
            ])->where('is_active', true)->findOrFail($id);
        });

        return response()->json([
            'data' => $facility,
        ]);
    }

    /**
     * GET /api/v1/parking-facilities/{id}/photos/{photo}
     *
     * Server-side proxy for Google Places photos with Cache-Control.
     */
    public function photoProxy(Request $request, $id, $photoId, GooglePlacePhotosService $photoService)
    {
        $photo = FacilityPhoto::where('parking_facility_id', $id)->findOrFail($photoId);
        $maxWidth = min(1600, max(200, (int) $request->query('w', 1200)));
        $mediaUrl = $photoService->buildMediaUrl($photo->photo_name, $maxWidth);

        if (!$mediaUrl) {
            return response()->json(['message' => 'Photo service unavailable'], 503);
        }

        $res = Http::timeout(8)->get($mediaUrl);
        if (!$res->successful()) {
            return response()->json(['message' => 'Photo not found'], 404);
        }

        return response($res->body(), 200)
            ->header('Content-Type', $res->header('Content-Type') ?: 'image/jpeg')
            ->header('Cache-Control', 'public, max-age=86400');
    }
}
