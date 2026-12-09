<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Review */
class OperatorReviewResource extends JsonResource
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
            'customer_name' => $this->reviewer_name ?: ($this->user?->name ?? 'Customer'),
            'rating' => $this->rating,
            'comment' => $this->body,
            'facility' => $this->whenLoaded('facility', fn () => [
                'id' => $this->facility->id,
                'name' => $this->facility->name,
            ]),
            'status' => $this->status,
            'reviewed_at' => $this->created_at?->toISOString(),
        ];
    }
}
