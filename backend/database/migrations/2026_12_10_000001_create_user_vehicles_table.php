<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_vehicles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('vehicle_type_id')->constrained('vehicle_types')->cascadeOnDelete();
            $table->string('plate_number', 32);
            $table->string('nickname', 64)->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'plate_number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_vehicles');
    }
};

