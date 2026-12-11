<?php

namespace App\Policies;

use App\Models\ParkingFacility;
use App\Models\User;

class ParkingFacilityPolicy
{
    public function viewAny(User $user): bool
    {
        return $this->isActiveOperator($user);
    }

    public function create(User $user): bool
    {
        return $this->isActiveOperator($user);
    }

    public function view(User $user, ParkingFacility $facility): bool
    {
        return $this->owns($user, $facility);
    }

    public function update(User $user, ParkingFacility $facility): bool
    {
        return $this->owns($user, $facility);
    }

    public function manage(User $user, ParkingFacility $facility): bool
    {
        return $this->owns($user, $facility);
    }

    private function owns(User $user, ParkingFacility $facility): bool
    {
        return $this->isActiveOperator($user)
            && (int) $facility->created_by === (int) $user->getKey();
    }

    private function isActiveOperator(User $user): bool
    {
        return $user->role === 'operator' && $user->is_active;
    }
}
