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
        Schema::table('food_items', function (Blueprint $table) {
            $table->decimal('fiber', 8, 2)->default(0.00)->after('fat');
        });

        Schema::table('meal_items', function (Blueprint $table) {
            $table->decimal('fiber', 8, 2)->default(0.00)->after('fat');
        });

        Schema::table('daily_logs', function (Blueprint $table) {
            $table->decimal('total_fiber', 8, 2)->default(0.00)->after('total_fat');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('food_items', function (Blueprint $table) {
            $table->dropColumn('fiber');
        });

        Schema::table('meal_items', function (Blueprint $table) {
            $table->dropColumn('fiber');
        });

        Schema::table('daily_logs', function (Blueprint $table) {
            $table->dropColumn('total_fiber');
        });
    }
};
