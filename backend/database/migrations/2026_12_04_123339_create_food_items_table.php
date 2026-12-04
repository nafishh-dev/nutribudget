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
    Schema::create('food_items', function (Blueprint $table) {
        $table->id();
        $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
        $table->string('name');
        $table->string('category')->default('Protein'); // Protein, Carbs, Fats, Supplement, Vegetable, Other
        $table->decimal('serving_size', 8, 2)->default(100.00);
        $table->string('serving_unit', 20)->default('g'); // g, ml, butir, scoop, porsi
        $table->decimal('calories', 8, 2);
        $table->decimal('protein', 8, 2);
        $table->decimal('carbs', 8, 2);
        $table->decimal('fat', 8, 2);
        $table->decimal('price', 12, 2); // Harga dalam Rupiah per 1 serving_size
        $table->boolean('is_public')->default(false);
        $table->timestamps();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('food_items');
    }
};
