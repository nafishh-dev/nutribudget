<?php

namespace App\Services;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class AnalyticsService
{
    /**
     * Get weekly protein summary and spending efficiency for the last 7 days ending at $endDate.
     *
     * @return array{
     *     start_date: string,
     *     end_date: string,
     *     days: int,
     *     logged_days: int,
     *     total_protein: float,
     *     avg_daily_protein: float,
     *     total_cost: float,
     *     protein_per_10k: float
     * }
     */
    public function getWeeklyProteinSummary(User $user, ?string $endDate = null): array
    {
        $timezone = config('app.timezone', 'Asia/Jakarta');
        $endDateCarbon = $endDate
            ? Carbon::createFromFormat('Y-m-d', $endDate, $timezone)->startOfDay()
            : Carbon::today($timezone);
        $startDateCarbon = (clone $endDateCarbon)->subDays(6);

        $startDateStr = $startDateCarbon->toDateString();
        $endDateStr = $endDateCarbon->toDateString();

        $summary = DB::table('daily_logs')
            ->where('user_id', $user->id)
            ->whereBetween('date', [$startDateStr, $endDateStr])
            ->select([
                DB::raw('COUNT(*) as logged_days'),
                DB::raw('COALESCE(SUM(total_protein), 0) as total_protein'),
                DB::raw('COALESCE(SUM(total_cost), 0) as total_cost'),
            ])
            ->first();

        $totalProtein = round((float) ($summary->total_protein ?? 0), 2);
        $totalCost = round((float) ($summary->total_cost ?? 0), 2);
        $loggedDays = (int) ($summary->logged_days ?? 0);

        $avgDailyProtein = round($totalProtein / 7, 2);
        
        $proteinPer10k = $totalCost > 0
            ? round(($totalProtein / $totalCost) * 10000, 2)
            : 0.0;

        return [
            'start_date' => $startDateStr,
            'end_date' => $endDateStr,
            'days' => 7,
            'logged_days' => $loggedDays,
            'total_protein' => $totalProtein,
            'avg_daily_protein' => $avgDailyProtein,
            'total_cost' => $totalCost,
            'protein_per_10k' => $proteinPer10k,
        ];
    }
}
