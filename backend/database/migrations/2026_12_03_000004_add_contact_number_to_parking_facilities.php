<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('parking_facilities', function (Blueprint $table) {
            if (!Schema::hasColumn('parking_facilities', 'contact_number')) {
                $table->string('contact_number', 64)->nullable()->after('address_text');
            }
        });
    }

    public function down(): void
    {
        Schema::table('parking_facilities', function (Blueprint $table) {
            if (Schema::hasColumn('parking_facilities', 'contact_number')) {
                $table->dropColumn('contact_number');
            }
        });
    }
};

