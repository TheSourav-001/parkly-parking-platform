<?php

namespace App\Http\Requests\Operator;

use Illuminate\Foundation\Http\FormRequest;

class SaveOperatorRateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('manage', $this->route('facility')) ?? false;
    }

    public function rules(): array
    {
        return [
            'vehicle_type_id' => ['required', 'integer', 'exists:vehicle_types,id,is_active,1'],
            'rate_amount' => ['required', 'numeric', 'min:0', 'max:99999999.99'],
            'rate_unit' => ['required', 'string', 'in:hour,hourly,daily,monthly'],
            'min_charge_amount' => ['sometimes', 'numeric', 'min:0', 'max:99999999.99'],
            'parking_facility_id' => ['prohibited'],
            'created_by' => ['prohibited'],
            'updated_by' => ['prohibited'],
            'is_active' => ['prohibited'],
            'verification_status' => ['prohibited'],
            'last_verified_at' => ['prohibited'],
        ];
    }
}
