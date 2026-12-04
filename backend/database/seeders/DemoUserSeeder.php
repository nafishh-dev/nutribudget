<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DemoUserSeeder extends Seeder
{
    public function run(): void
    {
        User::firstOrCreate(
            ['email' => 'demo@nutribudget.test'],
            [
                'name' => 'Demo User',
                'password' => 'password123',
                'daily_calorie_target' => 2200,
                'daily_protein_target' => 160.00,
                'daily_carbs_target' => 230.00,
                'daily_fat_target' => 70.00,
                'daily_budget_target' => 60000.00,
                'current_weight' => 70.00,
                'target_weight' => 66.00,
            ]
        );
    }
}
