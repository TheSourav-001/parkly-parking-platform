<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OperatorFacilityResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'address_text' => $this->address_text,
            'contact_number' => $this->contact_number,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'description' => $this->description,
            'location_id' => $this->location_id,
            'division_id' => $this->division_id,
            'district_id' => $this->district_id,
            'thana_id' => $this->thana_id,
            'area_id' => $this->area_id,
            'is_active' => (bool) $this->is_active,
            'status' => $this->is_active ? 'active' : 'inactive',
            'location' => $this->whenLoaded('location', fn () => $this->location ? [
                'id' => $this->location->id,
                'name' => $this->location->name,
                'type' => $this->location->type,
            ] : null),
            'vehicle_rates' => $this->whenLoaded('vehicleRates', fn () => $this->vehicleRates->map(fn ($rate) => [
                'id' => $rate->id,
                'vehicle_type' => $rate->vehicleType ? [
                    'id' => $rate->vehicleType->id,
                    'name' => $rate->vehicleType->name,
                    'slug' => $rate->vehicleType->slug,
                ] : null,
                'rate_amount' => $rate->rate_amount,
                'rate_unit' => $rate->rate_unit,
                'min_charge_amount' => $rate->min_charge_amount,
                'currency' => $rate->currency,
                'is_active' => (bool) $rate->is_active,
                'verification_status' => $rate->verification_status,
                'last_verified_at' => $rate->last_verified_at?->toISOString(),
            ])->values()),
            'availability' => $this->whenLoaded('availabilities', fn () => $this->availabilities->map(fn ($availability) => [
                'id' => $availability->id,
                'vehicle_type' => $availability->vehicleType ? [
                    'id' => $availability->vehicleType->id,
                    'name' => $availability->vehicleType->name,
                    'slug' => $availability->vehicleType->slug,
                ] : null,
                'total_slots' => $availability->total_slots,
                'available_slots' => $availability->available_slots,
                'last_updated_at' => $availability->last_updated_at?->toISOString(),
            ])->values()),
        ];
    }
}
