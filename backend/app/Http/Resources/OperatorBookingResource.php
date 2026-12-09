<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OperatorBookingResource extends JsonResource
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
            'booking_reference' => $this->booking_reference,
            'facility' => $this->whenLoaded('parkingFacility', fn () => [
                'id' => $this->parkingFacility->id,
                'name' => $this->parkingFacility->name,
            ]),
            'vehicle_type' => $this->whenLoaded('vehicleType', fn () => $this->vehicleType ? [
                'id' => $this->vehicleType->id,
                'name' => $this->vehicleType->name,
                'slug' => $this->vehicleType->slug,
            ] : null),
            'booking_status' => $this->booking_status,
            'planned_start_at' => $this->planned_start_at?->toISOString(),
            'planned_end_at' => $this->planned_end_at?->toISOString(),
            'duration_minutes' => $this->duration_minutes,
            'customer' => [
                'name' => $this->customer_name,
                'phone' => $this->customer_phone,
                'vehicle_plate_number' => $this->vehicle_plate_number,
            ],
        ];
    }
}
