<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vehicle_types', function (Blueprint $table) {
            if (!Schema::hasColumn('vehicle_types', 'category_group')) {
                $table->string('category_group', 32)->default('passenger')->after('slug');
            }
            if (!Schema::hasColumn('vehicle_types', 'sort_order')) {
                $table->unsignedSmallInteger('sort_order')->default(100)->after('category_group');
            }
        });

        Schema::table('facility_vehicle_rates', function (Blueprint $table) {
            if (!Schema::hasColumn('facility_vehicle_rates', 'first_hour_rate')) {
                $table->decimal('first_hour_rate', 10, 2)->nullable()->after('rate_amount');
            }
            if (!Schema::hasColumn('facility_vehicle_rates', 'subsequent_hour_rate')) {
                $table->decimal('subsequent_hour_rate', 10, 2)->nullable()->after('first_hour_rate');
            }
            if (!Schema::hasColumn('facility_vehicle_rates', 'daily_rate')) {
                $table->decimal('daily_rate', 10, 2)->nullable()->after('subsequent_hour_rate');
            }
            if (!Schema::hasColumn('facility_vehicle_rates', 'monthly_rate')) {
                $table->decimal('monthly_rate', 10, 2)->nullable()->after('daily_rate');
            }
            if (!Schema::hasColumn('facility_vehicle_rates', 'additional_charges')) {
                $table->string('additional_charges', 255)->nullable()->after('monthly_rate');
            }
            if (!Schema::hasColumn('facility_vehicle_rates', 'time_restrictions')) {
                $table->string('time_restrictions', 255)->nullable()->after('additional_charges');
            }
            if (!Schema::hasColumn('facility_vehicle_rates', 'pricing_source')) {
                $table->string('pricing_source', 255)->nullable()->after('time_restrictions');
            }
            if (!Schema::hasColumn('facility_vehicle_rates', 'verification_status')) {
                $table->string('verification_status', 32)->default('pending_verification')->after('pricing_source');
            }
            if (!Schema::hasColumn('facility_vehicle_rates', 'last_verified_at')) {
                $table->timestamp('last_verified_at')->nullable()->after('verification_status');
            }
        });
    }

    public function down(): void
    {
        Schema::table('facility_vehicle_rates', function (Blueprint $table) {
            $cols = [
                'first_hour_rate',
                'subsequent_hour_rate',
                'daily_rate',
                'monthly_rate',
                'additional_charges',
                'time_restrictions',
                'pricing_source',
                'verification_status',
                'last_verified_at',
            ];
            foreach ($cols as $col) {
                if (Schema::hasColumn('facility_vehicle_rates', $col)) {
                    $table->dropColumn($col);
                }
            }
        });

        Schema::table('vehicle_types', function (Blueprint $table) {
            foreach (['category_group', 'sort_order'] as $col) {
                if (Schema::hasColumn('vehicle_types', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};

