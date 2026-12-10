<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class FacilityPhoto extends Model
{
    use HasFactory;

    protected $fillable = [
        'parking_facility_id',
        'place_id',
        'photo_name',
        'author_name',
        'author_uri',
        'source',
        'fetched_at',
    ];

    protected function casts(): array
    {
        return [
            'fetched_at' => 'datetime',
        ];
    }

    public function facility()
    {
        return $this->belongsTo(ParkingFacility::class, 'parking_facility_id');
    }
}

