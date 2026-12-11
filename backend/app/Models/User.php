<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'google_id',
        'avatar',
        'phone',
        'phone_verified_at',
        'password',
        'role',
        'is_active',
        'notification_preferences',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'phone_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
        ];
    }

    public function bookings()
    {
        return $this->hasMany(Booking::class);
    }

    public function createdFacilities()
    {
        return $this->hasMany(ParkingFacility::class, 'created_by');
    }

    public function updatedFacilities()
    {
        return $this->hasMany(ParkingFacility::class, 'updated_by');
    }

    public function availabilityUpdates()
    {
        return $this->hasMany(AvailabilityUpdate::class, 'updated_by');
    }

    public function adminNotifications()
    {
        return $this->hasMany(AdminNotification::class, 'recipient_user_id');
    }

    public function auditLogs()
    {
        return $this->hasMany(AuditLog::class);
    }
}
