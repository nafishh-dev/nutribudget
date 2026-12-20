<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\WeeklyProteinSummaryRequest;
use App\Models\DailyLog;
use App\Models\FoodItem;
use App\Services\AnalyticsService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AnalyticsController extends Controller
{
    public function weeklyProteinSummary(
        WeeklyProteinSummaryRequest $request,
        AnalyticsService $analyticsService
    ): JsonResponse {
        $endDate = $request->validated('end_date');
        $summary = $analyticsService->getWeeklyProteinSummary($request->user(), $endDate);

        return response()->json([
            'message' => 'Ringkasan asupan protein mingguan berhasil dimuat.',
            'data' => $summary,
        ]);
    }

    public function summary(Request $request): JsonResponse
    {
        $user = $request->user();
        $days = max(1, min(90, (int) $request->input('days', 7)));

        $endDate = Carbon::today(config('app.timezone', 'Asia/Jakarta'));
        $startDate = (clone $endDate)->subDays($days - 1);

        $summary = DB::table('daily_logs')
            ->where('user_id', $user->id)
            ->whereBetween('date', [$startDate->toDateString(), $endDate->toDateString()])
            ->select([
                DB::raw('COUNT(*) as logged_days'),
                DB::raw('COALESCE(SUM(total_cost), 0) as total_cost'),
                DB::raw('COALESCE(SUM(total_protein), 0) as total_protein'),
                DB::raw('COALESCE(AVG(total_calories), 0) as avg_daily_calories'),
                DB::raw('COALESCE(AVG(total_protein), 0) as avg_daily_protein'),
                DB::raw('COALESCE(AVG(total_cost), 0) as avg_daily_cost'),
                DB::raw(
                    'CASE WHEN SUM(total_protein) > 0 '
                    .'THEN 1.0 * SUM(total_cost) / SUM(total_protein) '
                    .'ELSE NULL END as avg_cost_per_protein'
                ),
            ])
            ->first();

        $logsByDate = DailyLog::query()
            ->where('user_id', $user->id)
            ->whereBetween('date', [$startDate->toDateString(), $endDate->toDateString()])
            ->orderBy('date')
            ->get()
            ->keyBy(fn (DailyLog $log) => $log->date->toDateString());

        $dailyTrends = [];

        for ($i = 0; $i < $days; $i++) {
            $currentDate = (clone $startDate)->addDays($i)->toDateString();
            /** @var DailyLog|null $log */
            $log = $logsByDate->get($currentDate);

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
            'logged_days' => (int) $summary->logged_days,
            'total_cost' => round((float) $summary->total_cost, 2),
            'total_protein' => round((float) $summary->total_protein, 2),
            'avg_daily_calories' => round((float) $summary->avg_daily_calories, 2),
            'avg_daily_protein' => round((float) $summary->avg_daily_protein, 2),
            'avg_daily_cost' => round((float) $summary->avg_daily_cost, 2),
            'avg_cost_per_protein' => $summary->avg_cost_per_protein !== null
                ? round((float) $summary->avg_cost_per_protein, 2)
                : null,
            'daily_trends' => $dailyTrends,
            'top_protein_foods' => $topEfficientFoods,
        ]);
    }
}
