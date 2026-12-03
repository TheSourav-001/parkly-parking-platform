<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Review extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'parking_facility_id',
        'user_id',
        'booking_id',
        'rating',
        'title',
        'body',
        'reviewer_name',
        'vehicle_type',
        'visit_at',
        'status',
        'is_demo',
        'helpful_count',
    ];

    protected function casts(): array
    {
        return [
            'rating' => 'integer',
            'is_demo' => 'boolean',
            'helpful_count' => 'integer',
            'visit_at' => 'datetime',
        ];
    }

    public function facility()
    {
        return $this->belongsTo(ParkingFacility::class, 'parking_facility_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }
}

