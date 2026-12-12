<?php

namespace App\Services;

use App\Models\DailyLog;
use App\Models\MealItem;
use App\Models\User;
use Carbon\Carbon;

class DailyLogService
{
    /**
     * Get the daily log for the given user and date, or create it with a snapshot
     * of the user's current daily nutrition and budget targets.
     */
    public function getOrCreateLog(User $user, string $date): DailyLog
    {
        $normalizedDate = Carbon::parse($date)->toDateString();

        return DailyLog::firstOrCreate(
            [
                'user_id' => $user->id,
                'date' => $normalizedDate,
            ],
            [
                'target_calories' => $user->daily_calorie_target ?? 2000,
                'target_protein' => $user->daily_protein_target ?? 150.00,
                'target_carbs' => $user->daily_carbs_target ?? 200.00,
                'target_fat' => $user->daily_fat_target ?? 65.00,
                'target_budget' => $user->daily_budget_target ?? 50000.00,
                'total_calories' => 0,
                'total_protein' => 0,
                'total_carbs' => 0,
                'total_fat' => 0,
                'total_fiber' => 0,
                'total_cost' => 0,
            ]
        );
    }

    /**
     * Recalculate daily aggregate totals from all meal items belonging to the log.
     */
    public function recalculate(DailyLog $dailyLog): DailyLog
    {
        $totals = MealItem::query()
            ->join('meals', 'meal_items.meal_id', '=', 'meals.id')
            ->where('meals.daily_log_id', $dailyLog->id)
            ->selectRaw('
                COALESCE(SUM(meal_items.calories), 0) as total_calories,
                COALESCE(SUM(meal_items.protein), 0) as total_protein,
                COALESCE(SUM(meal_items.carbs), 0) as total_carbs,
                COALESCE(SUM(meal_items.fat), 0) as total_fat,
                COALESCE(SUM(meal_items.fiber), 0) as total_fiber,
                COALESCE(SUM(meal_items.cost), 0) as total_cost
            ')
            ->first();

        $dailyLog->update([
            'total_calories' => round((float) $totals->total_calories, 2),
            'total_protein' => round((float) $totals->total_protein, 2),
            'total_carbs' => round((float) $totals->total_carbs, 2),
            'total_fat' => round((float) $totals->total_fat, 2),
            'total_fiber' => round((float) $totals->total_fiber, 2),
            'total_cost' => round((float) $totals->total_cost, 2),
        ]);

        return $dailyLog->fresh();
    }
}

