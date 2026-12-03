<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('parking_facilities', function (Blueprint $table) {
            if (!Schema::hasColumn('parking_facilities', 'place_id')) {
                $table->string('place_id', 255)->nullable()->after('slug');
            }
        });

        if (!Schema::hasTable('facility_photos')) {
            Schema::create('facility_photos', function (Blueprint $table) {
                $table->id();
                $table->foreignId('parking_facility_id')
                    ->constrained('parking_facilities')
                    ->onDelete('cascade');
                $table->string('place_id', 255)->nullable();
                $table->string('photo_name', 512);
                $table->string('author_name', 255)->nullable();
                $table->string('author_uri', 512)->nullable();
                $table->string('source', 64)->default('google_places');
                $table->timestamp('fetched_at')->nullable();
                $table->timestamps();

                $table->index(['parking_facility_id', 'fetched_at'], 'facility_photos_lookup_idx');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('facility_photos');

        Schema::table('parking_facilities', function (Blueprint $table) {
            if (Schema::hasColumn('parking_facilities', 'place_id')) {
                $table->dropColumn('place_id');
            }
        });
    }
};

