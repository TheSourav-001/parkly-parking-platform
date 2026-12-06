<?php

namespace App\Http\Requests\Operator;

use Illuminate\Foundation\Http\FormRequest;

class UpdateOperatorFacilityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('update', $this->route('facility')) ?? false;
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'address_text' => ['sometimes', 'required', 'string', 'max:65535'],
            'contact_number' => ['sometimes', 'nullable', 'string', 'max:64'],
            'latitude' => ['sometimes', 'required', 'numeric', 'between:-90,90'],
            'longitude' => ['sometimes', 'required', 'numeric', 'between:-180,180'],
            'description' => ['sometimes', 'nullable', 'string', 'max:65535'],
            'location_id' => ['sometimes', 'nullable', 'integer', 'exists:locations,id'],
            'area_id' => ['sometimes', 'nullable', 'integer', 'exists:locations,id'],
            'thana_id' => ['sometimes', 'nullable', 'integer', 'exists:locations,id'],
            'district_id' => ['sometimes', 'nullable', 'integer', 'exists:locations,id'],
            'division_id' => ['sometimes', 'nullable', 'integer', 'exists:locations,id'],
            'created_by' => ['prohibited'],
            'updated_by' => ['prohibited'],
            'is_active' => ['prohibited'],
            'approval_status' => ['prohibited'],
            'status' => ['prohibited'],
            'slug' => ['prohibited'],
        ];
    }
}
