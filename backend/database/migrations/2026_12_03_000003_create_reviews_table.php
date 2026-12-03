<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('reviews')) {
            Schema::create('reviews', function (Blueprint $table) {
                $table->id();
                $table->foreignId('parking_facility_id')
                    ->constrained('parking_facilities')
                    ->onDelete('cascade');
                $table->foreignId('user_id')
                    ->nullable()
                    ->constrained('users')
                    ->onDelete('set null');
                $table->foreignId('booking_id')
                    ->nullable()
                    ->constrained('bookings')
                    ->onDelete('set null');
                $table->unsignedTinyInteger('rating');
                $table->string('title', 160)->nullable();
                $table->text('body');
                $table->string('reviewer_name', 100)->nullable();
                $table->string('vehicle_type', 64)->nullable();
                $table->timestamp('visit_at')->nullable();
                $table->enum('status', ['published', 'pending', 'hidden'])->default('published');
                $table->boolean('is_demo')->default(false);
                $table->unsignedInteger('helpful_count')->default(0);
                $table->timestamps();
                $table->softDeletes();

                $table->index(['parking_facility_id', 'status', 'created_at'], 'reviews_facility_status_idx');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('reviews');
    }
};

