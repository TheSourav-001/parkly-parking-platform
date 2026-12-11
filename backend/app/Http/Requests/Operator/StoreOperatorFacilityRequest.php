<?php

namespace App\Http\Requests\Operator;

use App\Models\ParkingFacility;
use Illuminate\Foundation\Http\FormRequest;

class StoreOperatorFacilityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', ParkingFacility::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'address_text' => ['required', 'string', 'max:65535'],
            'contact_number' => ['nullable', 'string', 'max:64'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'description' => ['nullable', 'string', 'max:65535'],
            'location_id' => ['nullable', 'integer', 'exists:locations,id'],
            'area_id' => ['nullable', 'integer', 'exists:locations,id'],
            'thana_id' => ['nullable', 'integer', 'exists:locations,id'],
            'district_id' => ['nullable', 'integer', 'exists:locations,id'],
            'division_id' => ['nullable', 'integer', 'exists:locations,id'],
            'created_by' => ['prohibited'],
            'updated_by' => ['prohibited'],
            'is_active' => ['prohibited'],
            'approval_status' => ['prohibited'],
            'status' => ['prohibited'],
            'slug' => ['prohibited'],
        ];
    }
}
