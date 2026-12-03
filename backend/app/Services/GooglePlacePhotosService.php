<?php

namespace App\Services;

use App\Models\FacilityPhoto;
use App\Models\ParkingFacility;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class GooglePlacePhotosService
{
    private const REFRESH_DAYS = 30;

    /**
     * Fetch and cache Google Places (New) photo metadata for a facility.
     * Server-side only; never exposes API keys to the browser.
     */
    public function syncFacilityPhotos(ParkingFacility $facility): array
    {
        $apiKey = config('services.google_places.server_key', env('GOOGLE_PLACES_SERVER_KEY'));
        if (!$apiKey || !$facility->place_id) {
            return [];
        }

        $dailyQuotaLimit = (int) env('GOOGLE_PLACES_DAILY_QUOTA', 500);
        $quotaKey = 'google_places_daily_calls_' . now()->format('Y-m-d');
        $callsToday = (int) Cache::get($quotaKey, 0);
        if ($callsToday >= $dailyQuotaLimit) {
            return [];
        }

        Cache::put($quotaKey, $callsToday + 1, now()->endOfDay());

        $response = Http::timeout(6)
            ->withHeaders([
                'X-Goog-Api-Key' => $apiKey,
                'X-Goog-FieldMask' => 'photos',
            ])
            ->get("https://places.googleapis.com/v1/places/{$facility->place_id}");

        if (!$response->successful()) {
            return [];
        }

        $photos = $response->json('photos', []);
        if (!is_array($photos) || empty($photos)) {
            return [];
        }

        $saved = [];
        foreach (array_slice($photos, 0, 4) as $photo) {
            if (empty($photo['name'])) {
                continue;
            }
            $attribution = $photo['authorAttributions'][0] ?? [];
            $saved[] = FacilityPhoto::updateOrCreate(
                [
                    'parking_facility_id' => $facility->id,
                    'photo_name' => $photo['name'],
                ],
                [
                    'place_id' => $facility->place_id,
                    'author_name' => $attribution['displayName'] ?? 'Google Maps',
                    'author_uri' => $attribution['uri'] ?? null,
                    'source' => 'google_places',
                    'fetched_at' => now(),
                ]
            );
        }

        return $saved;
    }

    /**
     * Check if cached photos need a 30-day lazy refresh.
     */
    public function needsRefresh(ParkingFacility $facility): bool
    {
        $latest = $facility->photos()->latest('fetched_at')->first();
        if (!$latest || !$latest->fetched_at) {
            return (bool) $facility->place_id;
        }
        return $latest->fetched_at->lt(now()->subDays(self::REFRESH_DAYS));
    }

    /**
     * Build the Places API (New) media URL for server-side proxy streaming.
     */
    public function buildMediaUrl(string $photoName, int $maxWidthPx = 1200): ?string
    {
        $apiKey = config('services.google_places.server_key', env('GOOGLE_PLACES_SERVER_KEY'));
        if (!$apiKey) {
            return null;
        }
        return "https://places.googleapis.com/v1/{$photoName}/media?maxWidthPx={$maxWidthPx}&key=" . urlencode($apiKey);
    }
}

