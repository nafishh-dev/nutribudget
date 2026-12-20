<?php

namespace Database\Seeders;

use App\Models\DailyLog;
use App\Models\FoodItem;
use App\Models\Meal;
use App\Models\MealItem;
use App\Models\User;
use App\Models\WeightLog;
use App\Services\DailyLogService;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class DemoHistorySeeder extends Seeder
{
    private const FOODS = [
        'Dada Ayam Fillet (Mentah)',
        'Telur Ayam Utuh',
        'Nasi Putih Matang',
        'Rolled Oats (Kering)',
        'Tempe Kering / Orek',
        'Ati Ampela Ayam',
        'Whey Protein Isolate/Concentrate',
        'Kopi Hitam / Americano Tanpa Gula',
        'Pisang Kepok / Raja',
    ];

    public function run(): void
    {
        $hasRequiredSystemFoods = FoodItem::query()
            ->whereNull('user_id')
            ->where('is_public', true)
            ->whereIn('name', self::FOODS)
            ->count() === count(self::FOODS);

        if (! $hasRequiredSystemFoods) {
            $this->call(FoodItemSeeder::class);
        }

        DB::transaction(function (): void {
            $user = User::updateOrCreate(
                ['email' => 'demo@nutribudget.test'],
                [
                    'name' => 'Demo User',
                    'password' => 'password',
                    'daily_calorie_target' => 2200,
                    'daily_protein_target' => 160,
                    'daily_carbs_target' => 230,
                    'daily_fat_target' => 70,
                    'daily_budget_target' => 60000,
                    'current_weight' => 68.4,
                    'target_weight' => 65.5,
                ]
            );

            $foodItems = FoodItem::query()
                ->whereNull('user_id')
                ->where('is_public', true)
                ->whereIn('name', self::FOODS)
                ->get()
                ->keyBy('name');

            if ($foodItems->count() !== count(self::FOODS)) {
                throw new RuntimeException('FoodItemSeeder did not create all foods required for demo history.');
            }

            $today = Carbon::today();
            $startDate = $today->copy()->subDays(13);

            DailyLog::query()
                ->where('user_id', $user->id)
                ->whereBetween('date', [$startDate->toDateString(), $today->toDateString()])
                ->delete();

            WeightLog::query()
                ->where('user_id', $user->id)
                ->whereBetween('logged_date', [$startDate->toDateString(), $today->toDateString()])
                ->delete();

            $dailyLogService = app(DailyLogService::class);

            for ($dayIndex = 0; $dayIndex < 14; $dayIndex++) {
                $date = $startDate->copy()->addDays($dayIndex);
                $dailyLog = $dailyLogService->getOrCreateLog($user, $date->toDateString());
                $plan = $this->mealPlan($dayIndex);

                foreach ($plan as $mealName => $items) {
                    $meal = Meal::create([
                        'daily_log_id' => $dailyLog->id,
                        'user_id' => $user->id,
                        'name' => $mealName,
                        'eaten_at' => $this->mealTime($mealName),
                    ]);

                    foreach ($items as $foodName => $servings) {
                        $food = $foodItems->get($foodName);

                        MealItem::create([
                            'meal_id' => $meal->id,
                            'food_item_id' => $food->id,
                            'food_name_snapshot' => $food->name,
                            'servings' => $servings,
                            'calories' => round($food->calories * $servings, 2),
                            'protein' => round($food->protein * $servings, 2),
                            'carbs' => round($food->carbs * $servings, 2),
                            'fat' => round($food->fat * $servings, 2),
                            'fiber' => round($food->fiber * $servings, 2),
                            'cost' => round($food->price * $servings, 2),
                        ]);
                    }
                }

                $dailyLogService->recalculate($dailyLog);
            }

            $weights = [70.1, 69.8, 69.5, 69.2, 68.9, 68.6, 68.4];

            foreach ($weights as $index => $weight) {
                $date = $today->copy()->subDays(12 - ($index * 2));

                WeightLog::updateOrCreate(
                    ['user_id' => $user->id, 'logged_date' => $date->toDateString()],
                    ['weight_kg' => $weight, 'note' => 'Riwayat demo'],
                );
            }
        });
    }

    private function mealPlan(int $dayIndex): array
    {
        $variation = $dayIndex % 3;

        return [
            'Sarapan' => [
                'Rolled Oats (Kering)' => 1,
                'Telur Ayam Utuh' => $dayIndex % 2 === 0 ? 2 : 1,
                'Pisang Kepok / Raja' => [0.8, 1, 1.2][$variation],
                'Kopi Hitam / Americano Tanpa Gula' => 1,
            ],
            'Makan Siang' => [
                'Dada Ayam Fillet (Mentah)' => [1.8, 2, 2.1][$variation],
                'Nasi Putih Matang' => [3.25, 3.5, 3.75][$variation],
                'Tempe Kering / Orek' => [0.75, 1, 1.25][$variation],
            ],
            'Makan Malam' => [
                'Ati Ampela Ayam' => [1.3, 1.5, 1.6][$variation],
                'Nasi Putih Matang' => [2.25, 2.5, 2.75][$variation],
                'Telur Ayam Utuh' => 1,
                'Tempe Kering / Orek' => 0.5,
            ],
            'Snack' => [
                'Whey Protein Isolate/Concentrate' => 1,
                'Pisang Kepok / Raja' => $dayIndex % 2 === 0 ? 0.5 : 0.8,
                'Kopi Hitam / Americano Tanpa Gula' => 1,
            ],
        ];
    }

    private function mealTime(string $mealName): string
    {
        return match ($mealName) {
            'Sarapan' => '07:30:00',
            'Makan Siang' => '12:30:00',
            'Makan Malam' => '19:00:00',
            'Snack' => '16:00:00',
        };
    }
}
