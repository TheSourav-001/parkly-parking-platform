<?php

namespace App\Http\Requests\Operator;

use Illuminate\Foundation\Http\FormRequest;

class UpdateOperatorAvailabilityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('manage', $this->route('facility')) ?? false;
    }

    public function rules(): array
    {
        return [
            'total_slots' => ['sometimes', 'required', 'integer', 'min:0', 'max:4294967295'],
            'available_slots' => ['sometimes', 'required', 'integer', 'min:0', 'max:4294967295'],
            'change_reason' => ['sometimes', 'nullable', 'string', 'max:255'],
            'parking_facility_id' => ['prohibited'],
            'vehicle_type_id' => ['prohibited'],
            'last_updated_by' => ['prohibited'],
            'updated_by' => ['prohibited'],
            'updated_at' => ['prohibited'],
        ];
    }
}
