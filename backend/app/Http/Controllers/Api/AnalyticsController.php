<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DailyLog;
use App\Models\FoodItem;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AnalyticsController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $user = $request->user();
        $days = max(1, min(90, (int) $request->input('days', 7)));

        $endDate = Carbon::today();
        $startDate = (clone $endDate)->subDays($days - 1);

        $logsByDate = DailyLog::query()
            ->where('user_id', $user->id)
            ->whereBetween('date', [$startDate->toDateString(), $endDate->toDateString()])
            ->orderBy('date')
            ->get()
            ->keyBy(fn (DailyLog $log) => $log->date->toDateString());

        $dailyTrends = [];
        $totalCost = 0.0;
        $totalProtein = 0.0;
        $totalCalories = 0.0;
        $loggedDays = 0;

        for ($i = 0; $i < $days; $i++) {
            $currentDate = (clone $startDate)->addDays($i)->toDateString();
            /** @var DailyLog|null $log */
            $log = $logsByDate->get($currentDate);

            if ($log) {
                $loggedDays++;
                $totalCost += $log->total_cost;
                $totalProtein += $log->total_protein;
                $totalCalories += $log->total_calories;
            }

            $dailyTrends[] = [
                'date' => $currentDate,
                'total_calories' => $log ? (float) $log->total_calories : 0.0,
                'target_calories' => $log ? (int) $log->target_calories : (int) $user->daily_calorie_target,
                'total_protein' => $log ? (float) $log->total_protein : 0.0,
                'target_protein' => $log ? (float) $log->target_protein : (float) $user->daily_protein_target,
                'total_carbs' => $log ? (float) $log->total_carbs : 0.0,
                'target_carbs' => $log ? (float) $log->target_carbs : (float) $user->daily_carbs_target,
                'total_fat' => $log ? (float) $log->total_fat : 0.0,
                'target_fat' => $log ? (float) $log->target_fat : (float) $user->daily_fat_target,
                'total_cost' => $log ? (float) $log->total_cost : 0.0,
                'target_budget' => $log ? (float) $log->target_budget : (float) $user->daily_budget_target,
            ];
        }

        $avgCostPerProtein = $totalProtein > 0
            ? round($totalCost / $totalProtein, 2)
            : null;

        $topEfficientFoods = FoodItem::query()
            ->where(function ($q) use ($user) {
                $q->where('is_public', true)
                    ->orWhere('user_id', $user->id);
            })
            ->where('protein', '>', 0)
            ->where('price', '>', 0)
            ->get()
            ->sortByDesc('protein_per_1k')
            ->take(5)
            ->values();

        return response()->json([
            'days' => $days,
            'logged_days' => $loggedDays,
            'total_cost' => round($totalCost, 2),
            'total_protein' => round($totalProtein, 2),
            'avg_daily_calories' => $loggedDays > 0 ? round($totalCalories / $loggedDays, 2) : 0.0,
            'avg_daily_cost' => $loggedDays > 0 ? round($totalCost / $loggedDays, 2) : 0.0,
            'avg_cost_per_protein' => $avgCostPerProtein,
            'daily_trends' => $dailyTrends,
            'top_protein_foods' => $topEfficientFoods,
        ]);
    }
}
