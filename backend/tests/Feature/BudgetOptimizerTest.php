<?php

namespace Tests\Feature;

use App\Models\DailyLog;
use App\Models\FoodItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BudgetOptimizerTest extends TestCase
{
    use RefreshDatabase;

    public function test_optimizer_returns_budget_safe_half_serving_items_within_item_limit(): void
    {
        $user = User::factory()->create();
        $this->createDailyLog($user, [
            'target_budget' => 250,
            'total_cost' => 50,
            'target_protein' => 100,
            'total_protein' => 0,
        ]);
        $first = $this->createFoodItem($user, ['name' => 'Protein food', 'price' => 40]);
        $second = $this->createFoodItem($user, [
            'name' => 'Fiber food',
            'protein' => 1,
            'fiber' => 8,
            'price' => 30,
        ]);
        $this->createFoodItem($user, ['name' => 'Third food', 'price' => 50]);

        $response = $this->actingAs($user)
            ->postJson('/api/advisor/optimize-budget', [
                'date' => '2026-12-12',
                'max_items' => 2,
                'daily_fiber_target' => 25,
            ])
            ->assertOk()
            ->assertJsonStructure([
                'message',
                'data' => [
                    'remaining_budget',
                    'remaining_protein',
                    'remaining_fiber',
                    'total_cost',
                    'total_protein',
                    'total_fiber',
                    'total_calories',
                    'items',
                ],
            ]);

        $data = $response->json('data');
        $this->assertLessThanOrEqual(200, $data['total_cost']);
        $this->assertLessThanOrEqual(2, count($data['items']));
        $this->assertContains($data['items'][0]['food_item']['id'], [$first->id, $second->id]);

        foreach ($data['items'] as $item) {
            $this->assertSame(0.0, fmod((float) $item['servings'], 0.5));
            $this->assertLessThanOrEqual(3.0, $item['servings']);
        }
    }

    public function test_optimizer_returns_empty_items_when_budget_is_exhausted_or_cannot_buy_half_serving(): void
    {
        foreach ([['target_budget' => 100, 'total_cost' => 100], ['target_budget' => 20, 'total_cost' => 0]] as $budget) {
            $user = User::factory()->create();
            $this->createDailyLog($user, $budget);
            $this->createFoodItem($user, ['price' => 50]);

            $this->actingAs($user)
                ->postJson('/api/advisor/optimize-budget', [
                    'date' => '2026-12-12',
                    'daily_fiber_target' => 25,
                ])
                ->assertOk()
                ->assertJsonPath('data.items', []);
        }
    }

    public function test_optimizer_handles_zero_daily_budget_and_zero_protein_target(): void
    {
        $noBudgetUser = User::factory()->create();
        $this->createDailyLog($noBudgetUser, [
            'target_budget' => 0,
            'total_cost' => 0,
            'target_protein' => 0,
        ]);
        $this->createFoodItem($noBudgetUser, ['price' => 10]);

        $this->actingAs($noBudgetUser)
            ->postJson('/api/advisor/optimize-budget', [
                'date' => '2026-12-12',
                'daily_fiber_target' => 25,
            ])
            ->assertOk()
            ->assertJsonPath('data.remaining_budget', 0)
            ->assertJsonPath('data.items', []);

        $zeroProteinUser = User::factory()->create();
        $this->createDailyLog($zeroProteinUser, [
            'target_budget' => 100,
            'target_protein' => 0,
            'total_protein' => 0,
        ]);
        $this->createFoodItem($zeroProteinUser, [
            'protein' => 0,
            'fiber' => 10,
            'price' => 50,
        ]);

        $this->actingAs($zeroProteinUser)
            ->postJson('/api/advisor/optimize-budget', [
                'date' => '2026-12-12',
                'daily_fiber_target' => 25,
            ])
            ->assertOk()
            ->assertJsonPath('data.total_protein', 0)
            ->assertJsonPath('data.total_fiber', 20)
            ->assertJsonPath('data.items.0.servings', 2);
    }

    public function test_optimizer_validates_date_meal_type_and_max_items(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)
            ->postJson('/api/advisor/optimize-budget', [
                'date' => '12-12-2026',
                'meal_type' => 'Brunch',
                'max_items' => 0,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['date', 'meal_type', 'max_items']);

        $this->actingAs($user)
            ->postJson('/api/advisor/optimize-budget', [
                'date' => '2026-12-12',
                'max_items' => 6,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['max_items']);
    }

    public function test_optimizer_excludes_private_food_owned_by_another_user(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $this->createDailyLog($user);
        $privateFood = $this->createFoodItem($otherUser, [
            'name' => 'Private food',
            'protein' => 100,
            'price' => 1,
        ]);

        $this->actingAs($user)
            ->postJson('/api/advisor/optimize-budget', [
                'date' => '2026-12-12',
                'daily_fiber_target' => 25,
            ])
            ->assertOk()
            ->assertJsonMissing(['id' => $privateFood->id])
            ->assertJsonPath('data.items', []);
    }

    public function test_batch_add_rejects_another_users_private_food(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $privateFood = $this->createFoodItem($otherUser, ['is_public' => false]);

        $this->actingAs($user)
            ->postJson('/api/meals/batch-items', [
                'date' => '2026-12-12',
                'meal_type' => 'Sarapan',
                'items' => [
                    ['food_item_id' => $privateFood->id, 'servings' => 0.5],
                ],
            ])
            ->assertForbidden();

        $this->assertDatabaseCount('meals', 0);
        $this->assertDatabaseCount('meal_items', 0);
    }

    public function test_batch_add_saves_snapshot_totals_and_returns_updated_daily_log(): void
    {
        $user = User::factory()->create();
        $foodItem = $this->createFoodItem($user, [
            'calories' => 120,
            'protein' => 20,
            'carbs' => 10,
            'fat' => 4,
            'fiber' => 3,
            'price' => 80,
            'is_public' => true,
        ]);

        $this->actingAs($user)
            ->postJson('/api/meals/batch-items', [
                'date' => '2026-12-12',
                'meal_type' => 'Makan Siang',
                'items' => [
                    ['food_item_id' => $foodItem->id, 'servings' => 1.5],
                ],
            ])
            ->assertCreated()
            ->assertJsonPath('data.daily_log.total_cost', 120)
            ->assertJsonPath('data.daily_log.total_protein', 30)
            ->assertJsonPath('data.daily_log.total_fiber', 4.5);

        $this->assertDatabaseHas('meal_items', [
            'food_item_id' => $foodItem->id,
            'calories' => 180,
            'protein' => 30,
            'carbs' => 15,
            'fat' => 6,
            'fiber' => 4.5,
            'cost' => 120,
        ]);
    }

    private function createDailyLog(User $user, array $attributes = []): DailyLog
    {
        return DailyLog::create(array_merge([
            'user_id' => $user->id,
            'date' => '2026-12-12',
            'target_calories' => 2000,
            'target_protein' => 150,
            'target_carbs' => 200,
            'target_fat' => 65,
            'target_budget' => 500,
            'total_calories' => 0,
            'total_protein' => 0,
            'total_carbs' => 0,
            'total_fat' => 0,
            'total_fiber' => 0,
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
            'fiber' => 2,
            'price' => 50,
            'is_public' => false,
        ], $attributes));
    }
}
