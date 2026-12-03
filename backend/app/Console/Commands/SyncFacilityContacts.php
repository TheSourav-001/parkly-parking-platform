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
        if (!$apiKey) {
            $this->error('GOOGLE_PLACES_SERVER_KEY is not set in backend/.env.');
            return self::FAILURE;
        }

        $facilities = ParkingFacility::where('is_active', true)->get();
        $updated = 0;

        foreach ($facilities as $facility) {
            $res = Http::timeout(6)
                ->withHeaders([
                    'X-Goog-Api-Key' => $apiKey,
                    'X-Goog-FieldMask' => 'places.id,places.nationalPhoneNumber,places.internationalPhoneNumber',
                ])
                ->post('https://places.googleapis.com/v1/places:searchText', [
                    'textQuery' => "{$facility->name}, {$facility->address_text}, Dhaka",
                    'maxResultCount' => 1,
                ]);

            if (!$res->successful()) {
                continue;
            }

            $place = $res->json('places.0');
            if (!$place) {
                continue;
            }

            $phone = $place['nationalPhoneNumber'] ?? $place['internationalPhoneNumber'] ?? null;
            if ($phone || !empty($place['id'])) {
                $facility->update([
                    'place_id' => $facility->place_id ?: ($place['id'] ?? null),
                    'contact_number' => $phone ?: $facility->contact_number,
                ]);
                if ($phone) {
                    $updated++;
                }
            }
        }

        $this->info("Synced contact numbers for {$updated} facilities.");
        return self::SUCCESS;
    }
}

