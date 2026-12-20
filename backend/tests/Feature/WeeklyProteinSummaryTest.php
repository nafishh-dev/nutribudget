<?php

namespace Tests\Feature;

use App\Models\DailyLog;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WeeklyProteinSummaryTest extends TestCase
{
    use RefreshDatabase;

    public function test_weekly_protein_summary_returns_aggregated_values_for_last_seven_days(): void
    {
        $user = User::factory()->create();
        $endDate = Carbon::parse('2026-12-06');
        Carbon::setTestNow($endDate);

        // Day 1 (2026-12-06): 30g protein, 10000 cost
        $this->createDailyLog($user, '2026-12-06', ['total_protein' => 30, 'total_cost' => 10000]);
        // Day 2 (2026-12-05): 40g protein, 20000 cost
        $this->createDailyLog($user, '2026-12-05', ['total_protein' => 40, 'total_cost' => 20000]);
        // Day 8 (2026-11-28): Outside 7-day window (should be excluded)
        $this->createDailyLog($user, '2026-11-28', ['total_protein' => 100, 'total_cost' => 50000]);

        $response = $this->actingAs($user)
            ->getJson('/api/analytics/weekly-protein-summary')
            ->assertOk()
            ->assertJsonStructure([
                'message',
                'data' => [
                    'start_date',
                    'end_date',
                    'days',
                    'logged_days',
                    'total_protein',
                    'avg_daily_protein',
                    'total_cost',
                    'protein_per_10k',
                ],
            ]);

        $response->assertJsonPath('data.start_date', '2026-11-30')
            ->assertJsonPath('data.end_date', '2026-12-06')
            ->assertJsonPath('data.days', 7)
            ->assertJsonPath('data.logged_days', 2)
            ->assertJsonPath('data.total_protein', 70)
            ->assertJsonPath('data.avg_daily_protein', 10) // 70 / 7
            ->assertJsonPath('data.total_cost', 30000)
            ->assertJsonPath('data.protein_per_10k', 23.33); // (70 / 30000) * 10000 = 23.333...

        Carbon::setTestNow();
    }

    public function test_weekly_protein_summary_supports_custom_end_date(): void
    {
        $user = User::factory()->create();

        $this->createDailyLog($user, '2026-12-10', ['total_protein' => 70, 'total_cost' => 14000]);

        $this->actingAs($user)
            ->getJson('/api/analytics/weekly-protein-summary?end_date=2026-12-10')
            ->assertOk()
            ->assertJsonPath('data.start_date', '2026-12-04')
            ->assertJsonPath('data.end_date', '2026-12-10')
            ->assertJsonPath('data.total_protein', 70)
            ->assertJsonPath('data.avg_daily_protein', 10)
            ->assertJsonPath('data.total_cost', 14000)
            ->assertJsonPath('data.protein_per_10k', 50); // (70 / 14000) * 10000 = 50
    }

    public function test_weekly_protein_summary_handles_zero_logs_without_division_by_zero(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->getJson('/api/analytics/weekly-protein-summary?end_date=2026-12-06')
            ->assertOk()
            ->assertJsonPath('data.logged_days', 0)
            ->assertJsonPath('data.total_protein', 0)
            ->assertJsonPath('data.avg_daily_protein', 0)
            ->assertJsonPath('data.total_cost', 0)
            ->assertJsonPath('data.protein_per_10k', 0);
    }

    public function test_weekly_protein_summary_handles_zero_cost_without_division_by_zero(): void
    {
        $user = User::factory()->create();
        $this->createDailyLog($user, '2026-12-06', ['total_protein' => 50, 'total_cost' => 0]);

        $this->actingAs($user)
            ->getJson('/api/analytics/weekly-protein-summary?end_date=2026-12-06')
            ->assertOk()
            ->assertJsonPath('data.logged_days', 1)
            ->assertJsonPath('data.total_protein', 50)
            ->assertJsonPath('data.total_cost', 0)
            ->assertJsonPath('data.protein_per_10k', 0);
    }

    public function test_weekly_protein_summary_returns_unprocessable_for_invalid_date_format(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->getJson('/api/analytics/weekly-protein-summary?end_date=2026/12/06')
            ->assertUnprocessable();

        $this->actingAs($user)
            ->getJson('/api/analytics/weekly-protein-summary?end_date=invalid-date')
            ->assertUnprocessable();
    }

    public function test_weekly_protein_summary_requires_authentication(): void
    {
        $this->getJson('/api/analytics/weekly-protein-summary')
            ->assertUnauthorized();
    }

    public function test_weekly_protein_summary_isolates_user_data_anti_idor(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();

        $this->createDailyLog($user, '2026-12-06', ['total_protein' => 40, 'total_cost' => 10000]);
        $this->createDailyLog($otherUser, '2026-12-06', ['total_protein' => 900, 'total_cost' => 500000]);

        $this->actingAs($user)
            ->getJson('/api/analytics/weekly-protein-summary?end_date=2026-12-06')
            ->assertOk()
            ->assertJsonPath('data.total_protein', 40)
            ->assertJsonPath('data.total_cost', 10000);
    }

    public function test_weekly_protein_summary_uses_wib_timezone_at_0030_wib(): void
    {
        $this->assertSame('Asia/Jakarta', config('app.timezone'));

        $user = User::factory()->create();
        // 2026-12-12 17:30:00 UTC === 2026-12-13 00:30:00 WIB
        Carbon::setTestNow(Carbon::create(2026, 12, 12, 17, 30, 0, 'UTC'));

        try {
            $this->createDailyLog($user, '2026-12-13', ['total_protein' => 55, 'total_cost' => 11000]);

            $this->actingAs($user)
                ->getJson('/api/analytics/weekly-protein-summary')
                ->assertOk()
                ->assertJsonPath('data.start_date', '2026-12-07')
                ->assertJsonPath('data.end_date', '2026-12-13')
                ->assertJsonPath('data.logged_days', 1)
                ->assertJsonPath('data.total_protein', 55);
        } finally {
            Carbon::setTestNow();
        }
    }

    private function createDailyLog(User $user, string $date, array $attributes = []): DailyLog
    {
        return DailyLog::create(array_merge([
            'user_id' => $user->id,
            'date' => $date,
            'target_calories' => 2000,
            'target_protein' => 150,
            'target_carbs' => 200,
            'target_fat' => 65,
            'target_budget' => 50000,
            'total_calories' => 0,
            'total_protein' => 0,
            'total_carbs' => 0,
            'total_fat' => 0,
            'total_cost' => 0,
        ], $attributes));
    }
}
