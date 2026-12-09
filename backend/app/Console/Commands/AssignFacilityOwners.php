<?php

namespace App\Console\Commands;

use App\Models\ParkingFacility;
use App\Models\User;
use Illuminate\Console\Command;

class AssignFacilityOwners extends Command
{
    protected $signature = 'facilities:assign-owners';
    protected $description = 'Assign unowned parking facilities (created_by IS NULL) to the default demo operator';

    public function handle(): int
    {
        $operator = User::where('role', 'operator')->first();
        if (!$operator) {
            $this->warn('No operator user found.');
            return self::FAILURE;
        }

        $updated = ParkingFacility::whereNull('created_by')->update(['created_by' => $operator->id]);
        $remaining = ParkingFacility::whereNull('created_by')->count();

        $this->info("Assigned {$updated} facilities to operator #{$operator->id} ({$operator->email}). Remaining NULL: {$remaining}");
        return self::SUCCESS;
    }
}

