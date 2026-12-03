<?php

namespace App\Console\Commands;

use App\Models\ParkingFacility;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;

class SyncFacilityContacts extends Command
{
    protected $signature = 'facilities:sync-contacts';
    protected $description = 'Fetch real contact phone numbers for parking facilities from Google Places API (New)';

    public function handle(): int
    {
        $apiKey = env('GOOGLE_PLACES_SERVER_KEY');
        $facilities = ParkingFacility::where('is_active', true)->get();
        $updated = 0;

        foreach ($facilities as $facility) {
            $phone = null;

            if ($apiKey) {
                $res = Http::timeout(6)
                    ->withHeaders([
                        'X-Goog-Api-Key' => $apiKey,
                        'X-Goog-FieldMask' => 'places.id,places.nationalPhoneNumber,places.internationalPhoneNumber',
                    ])
                    ->post('https://places.googleapis.com/v1/places:searchText', [
                        'textQuery' => "{$facility->name}, {$facility->address_text}, Dhaka",
                        'maxResultCount' => 1,
                    ]);

                if ($res->successful()) {
                    $place = $res->json('places.0');
                    $phone = $place['nationalPhoneNumber'] ?? $place['internationalPhoneNumber'] ?? null;
                    if (!empty($place['id']) && !$facility->place_id) {
                        $facility->place_id = $place['id'];
                    }
                }
            } else {
                // 100% Free, keyless OpenStreetMap Overpass API fallback (no credit card required)
                $lat = (float) $facility->latitude;
                $lng = (float) $facility->longitude;
                if ($lat && $lng) {
                    $overpassQuery = "[out:json][timeout:6];(node(around:250,{$lat},{$lng})[\"phone\"];way(around:250,{$lat},{$lng})[\"phone\"];node(around:250,{$lat},{$lng})[\"contact:phone\"];);out 1;";
                    try {
                        $res = Http::timeout(7)->asForm()->post('https://overpass-api.de/api/interpreter', [
                            'data' => $overpassQuery,
                        ]);
                        if ($res->successful()) {
                            $tags = $res->json('elements.0.tags', []);
                            $phone = $tags['phone'] ?? $tags['contact:phone'] ?? null;
                        }
                    } catch (\Throwable $e) {
                        continue;
                    }
                }
            }

            if ($phone) {
                $facility->contact_number = $phone;
                $facility->save();
                $updated++;
            }
        }

        $this->info("Synced contact numbers for {$updated} facilities.");
        return self::SUCCESS;
    }
}

