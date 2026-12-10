<?php

namespace App\Console\Commands;

use App\Models\Review;
use Illuminate\Console\Command;

class PurgeDemoReviews extends Command
{
    protected $signature = 'reviews:purge-demo';
    protected $description = 'Delete all demo/sample reviews (is_demo = true) from the database';

    public function handle(): int
    {
        $deleted = Review::withTrashed()->where('is_demo', true)->forceDelete();
        $this->info("Purged {$deleted} demo review(s).");
        return self::SUCCESS;
    }
}

