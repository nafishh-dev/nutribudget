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
    Schema::create('meal_items', function (Blueprint $table) {
        $table->id();
        $table->foreignId('meal_id')->constrained()->cascadeOnDelete();
        $table->foreignId('food_item_id')->nullable()->constrained()->nullOnDelete();
        $table->string('food_name_snapshot');
        $table->decimal('servings', 8, 2)->default(1.00); // Pengali dari serving_size (misal 1.5 = 150g)
        $table->decimal('calories', 8, 2);
        $table->decimal('protein', 8, 2);
        $table->decimal('carbs', 8, 2);
        $table->decimal('fat', 8, 2);
        $table->decimal('cost', 12, 2);
        $table->timestamps();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('meal_items');
    }
};
