<?php

namespace Tests\Feature;

use App\Models\DailyLog;
use App\Models\FoodItem;
use App\Models\Meal;
use App\Models\MealItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DailyLogFeaturesTest extends TestCase
{
    use RefreshDatabase;

    public function test_advisor_returns_best_budget_fitting_food_recommendations(): void
    {
        $user = User::factory()->create();
        $this->createDailyLog($user, '2026-12-06', [
            'target_protein' => 100,
            'total_protein' => 50,
            'target_budget' => 300,
            'total_cost' => 200,
        ]);
        $lowerEfficiency = $this->createFoodItem($user, [
            'name' => 'Chicken',
            'protein' => 10,
            'price' => 100,
            'calories' => 100,
        ]);
        $highestEfficiency = $this->createFoodItem($user, [
            'name' => 'Tuna',
            'protein' => 15,
            'price' => 20,
            'calories' => 90,
            'is_public' => true,
        ]);
        $this->createFoodItem(User::factory()->create(), [
            'name' => 'Private food',
            'protein' => 50,
            'price' => 1,
        ]);

        $this->actingAs($user)
            ->getJson('/api/daily-logs/2026-12-06/advisor')
            ->assertOk()
            ->assertJsonPath('remaining_protein', 50)
            ->assertJsonPath('remaining_calories', 2000)
            ->assertJsonPath('remaining_budget', 100)
            ->assertJsonPath('recommendations.0.food_item.id', $highestEfficiency->id)
            ->assertJsonPath('recommendations.0.suggested_servings', 3)
            ->assertJsonPath('recommendations.0.protein_gain', 45)
            ->assertJsonPath('recommendations.0.projected_cost', 60)
            ->assertJsonPath('recommendations.0.within_budget', true)
            ->assertJsonMissing(['food_item' => ['id' => $lowerEfficiency->id]]);
    }

    public function test_advisor_returns_no_recommendations_when_protein_target_is_met(): void
    {
        $user = User::factory()->create();
        $this->createDailyLog($user, '2026-12-06', [
            'target_protein' => 100,
            'total_protein' => 98,
            'target_calories' => 100,
            'total_calories' => 120,
            'target_budget' => 200,
            'total_cost' => 250,
        ]);

        $this->actingAs($user)
            ->getJson('/api/daily-logs/2026-12-06/advisor')
            ->assertOk()
            ->assertJsonPath('status', 'target_met')
            ->assertJsonPath('remaining_calories', 0)
            ->assertJsonPath('remaining_budget', 0)
            ->assertJsonPath('recommendations', []);
    }

    public function test_updating_targets_updates_current_and_future_logs_but_preserves_past_snapshots(): void
    {
        $user = User::factory()->create();
        $yesterday = $this->createDailyLog($user, now()->subDay()->toDateString());
        $today = $this->createDailyLog($user, now()->toDateString());
        $tomorrow = $this->createDailyLog($user, now()->addDay()->toDateString());

        $otherUserLog = $this->createDailyLog(
            User::factory()->create(),
            now()->toDateString(),
        );

        $previousTargets = [
            'target_calories' => 2000,
            'target_protein' => 150,
            'target_carbs' => 200,
            'target_fat' => 65,
            'target_budget' => 500,
        ];
        $updatedTargets = [
            'target_calories' => 1800,
            'target_protein' => 120,
            'target_carbs' => 190,
            'target_fat' => 60,
            'target_budget' => 20000,
        ];

        $this->actingAs($user)
            ->putJson('/api/me/targets', [
                'daily_calorie_target' => $updatedTargets['target_calories'],
                'daily_protein_target' => $updatedTargets['target_protein'],
                'daily_carbs_target' => $updatedTargets['target_carbs'],
                'daily_fat_target' => $updatedTargets['target_fat'],
                'daily_budget_target' => $updatedTargets['target_budget'],
            ])
            ->assertOk()
            ->assertJsonPath('user.daily_budget_target', $updatedTargets['target_budget']);

        $this->assertDatabaseHas('daily_logs', array_merge(['id' => $today->id], $updatedTargets));
        $this->assertDatabaseHas('daily_logs', array_merge(['id' => $tomorrow->id], $updatedTargets));
        $this->assertDatabaseHas('daily_logs', array_merge(['id' => $yesterday->id], $previousTargets));
        $this->assertDatabaseHas('daily_logs', array_merge(['id' => $otherUserLog->id], $previousTargets));
    }

    public function test_copy_from_uses_latest_food_values_and_recalculates_daily_totals(): void
    {
        $user = User::factory()->create();
        $sourceLog = $this->createDailyLog($user, '2026-12-05');
        $foodItem = $this->createFoodItem($user, [
            'calories' => 130,
            'protein' => 25,
            'carbs' => 5,
            'fat' => 2,
            'price' => 120,
        ]);
        $meal = Meal::create([
            'daily_log_id' => $sourceLog->id,
            'user_id' => $user->id,
            'name' => 'Lunch',
            'eaten_at' => '12:00',
        ]);
        MealItem::create([
            'meal_id' => $meal->id,
            'food_item_id' => $foodItem->id,
            'food_name_snapshot' => 'Old name',
            'servings' => 1.5,
            'calories' => 100,
            'protein' => 10,
            'carbs' => 20,
            'fat' => 3,
            'cost' => 50,
        ]);

        $this->actingAs($user)
            ->postJson('/api/daily-logs/2026-12-06/copy-from')
            ->assertOk()
            ->assertJsonPath('daily_log.total_calories', 195)
            ->assertJsonPath('daily_log.total_protein', 37.5)
            ->assertJsonPath('daily_log.total_cost', 180)
            ->assertJsonPath('daily_log.meals.0.items.0.food_name_snapshot', $foodItem->name);
    }

    public function test_copy_from_returns_unprocessable_when_source_date_is_empty(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson('/api/daily-logs/2026-12-06/copy-from')
            ->assertUnprocessable();
    }

    public function test_update_item_recalculates_item_and_daily_totals(): void
    {
        $user = User::factory()->create();
        $dailyLog = $this->createDailyLog($user, '2026-12-06');
        $foodItem = $this->createFoodItem($user, [
            'calories' => 200,
            'protein' => 30,
            'carbs' => 10,
            'fat' => 4,
            'price' => 80,
        ]);
        $meal = Meal::create([
            'daily_log_id' => $dailyLog->id,
            'user_id' => $user->id,
            'name' => 'Breakfast',
        ]);
        $mealItem = MealItem::create([
            'meal_id' => $meal->id,
            'food_item_id' => $foodItem->id,
            'food_name_snapshot' => $foodItem->name,
            'servings' => 1,
            'calories' => 200,
            'protein' => 30,
            'carbs' => 10,
            'fat' => 4,
            'cost' => 80,
        ]);

        $this->actingAs($user)
            ->patchJson("/api/meal-items/{$mealItem->id}", ['servings' => 2])
            ->assertOk()
            ->assertJsonPath('item.protein', 60)
            ->assertJsonPath('item.cost', 160)
            ->assertJsonPath('daily_log.total_protein', 60)
            ->assertJsonPath('daily_log.total_cost', 160);
    }

    public function test_update_item_forbids_items_owned_by_another_user(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();
        $dailyLog = $this->createDailyLog($owner, '2026-12-06');
        $meal = Meal::create([
            'daily_log_id' => $dailyLog->id,
            'user_id' => $owner->id,
            'name' => 'Breakfast',
        ]);
        $mealItem = MealItem::create([
            'meal_id' => $meal->id,
            'food_name_snapshot' => 'Food',
            'servings' => 1,
            'calories' => 100,
            'protein' => 10,
            'carbs' => 5,
            'fat' => 2,
            'cost' => 50,
        ]);

        $this->actingAs($otherUser)
            ->patchJson("/api/meal-items/{$mealItem->id}", ['servings' => 2])
            ->assertForbidden();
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
            'target_budget' => 500,
            'total_calories' => 0,
            'total_protein' => 0,
            'total_carbs' => 0,
            'total_fat' => 0,
            'total_cost' => 0,
        ], $attributes));
    }

    private function createFoodItem(User $user, array $attributes = []): FoodItem
    {
        return FoodItem::create(array_merge([
            'user_id' => $user->id,
            'name' => 'Food',
            'category' => 'Protein',
            'serving_size' => 100,
            'serving_unit' => 'g',
            'calories' => 100,
            'protein' => 10,
            'carbs' => 5,
            'fat' => 2,
            'price' => 50,
            'is_public' => false,
        ], $attributes));
    }
}
