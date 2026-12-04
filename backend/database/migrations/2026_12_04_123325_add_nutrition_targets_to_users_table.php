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
    Schema::table('users', function (Blueprint $table) {
        $table->unsignedInteger('daily_calorie_target')->default(2000)->after('password');
        $table->decimal('daily_protein_target', 6, 2)->default(150.00)->after('daily_calorie_target');
        $table->decimal('daily_carbs_target', 6, 2)->default(200.00)->after('daily_protein_target');
        $table->decimal('daily_fat_target', 6, 2)->default(65.00)->after('daily_carbs_target');
        $table->decimal('daily_budget_target', 12, 2)->default(50000.00)->after('daily_fat_target');
        $table->decimal('current_weight', 5, 2)->nullable()->after('daily_budget_target');
        $table->decimal('target_weight', 5, 2)->nullable()->after('current_weight');
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            //
        });
    }
};
