<?php

namespace Tests\Feature;

use App\Models\DailyLog;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AnalyticsSummaryTest extends TestCase
{
    use RefreshDatabase;

    public function test_summary_returns_aggregated_values_for_logged_days(): void
    {
        $user = User::factory()->create();
        $today = Carbon::today();

        $this->createDailyLog($user, $today->toDateString(), [
            'total_calories' => 1000,
            'total_protein' => 30,
            'total_cost' => 100,
        ]);
        $this->createDailyLog($user, $today->copy()->subDay()->toDateString(), [
            'total_calories' => 2000,
            'total_protein' => 50,
            'total_cost' => 200,
        ]);

        $response = $this->actingAs($user)
            ->getJson('/api/analytics/summary?days=3')
            ->assertOk()
            ->assertJsonStructure([
                'days',
                'logged_days',
                'total_cost',
                'total_protein',
                'avg_daily_calories',
                'avg_daily_protein',
                'avg_daily_cost',
                'avg_cost_per_protein',
                'daily_trends',
                'top_protein_foods',
            ]);

        $response->assertJsonPath('days', 3)
            ->assertJsonPath('logged_days', 2)
            ->assertJsonPath('total_cost', 300)
            ->assertJsonPath('total_protein', 80)
            ->assertJsonPath('avg_daily_calories', 1500)
            ->assertJsonPath('avg_daily_protein', 40)
            ->assertJsonPath('avg_daily_cost', 150)
            ->assertJsonPath('avg_cost_per_protein', 3.75);
    }

    private function createDailyLog(User $user, string $date, array $totals): DailyLog
    {
        return DailyLog::create(array_merge([
            'user_id' => $user->id,
            'date' => $date,
            'target_calories' => 2000,
            'target_protein' => 150,
            'target_carbs' => 200,
            'target_fat' => 65,
            'target_budget' => 500,
            'total_calories' => 0,
            'total_protein' => 0,
            'total_carbs' => 0,
            'total_fat' => 0,
            'total_cost' => 0,
        ], $totals));
    }
}
