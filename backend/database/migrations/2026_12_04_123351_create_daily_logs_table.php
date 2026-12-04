<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
public function up(): void
{
    Schema::create('daily_logs', function (Blueprint $table) {
        $table->id();
        $table->foreignId('user_id')->constrained()->cascadeOnDelete();
        $table->date('date');
        // Snapshot target hari tersebut
        $table->unsignedInteger('target_calories');
        $table->decimal('target_protein', 6, 2);
        $table->decimal('target_carbs', 6, 2);
        $table->decimal('target_fat', 6, 2);
        $table->decimal('target_budget', 12, 2);
        // Agregat aktual harian
        $table->decimal('total_calories', 8, 2)->default(0);
        $table->decimal('total_protein', 8, 2)->default(0);
        $table->decimal('total_carbs', 8, 2)->default(0);
        $table->decimal('total_fat', 8, 2)->default(0);
        $table->decimal('total_cost', 12, 2)->default(0);
        $table->text('notes')->nullable();
        $table->timestamps();

        $table->unique(['user_id', 'date']);
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('daily_logs');
    }
};
