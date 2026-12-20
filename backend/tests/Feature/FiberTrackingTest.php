<?php

namespace Tests\Feature;

use App\Models\FoodItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiberTrackingTest extends TestCase
{
    use RefreshDatabase;

    public function test_food_item_create_and_update_handles_fiber_defaults_and_partial_updates(): void
    {
        $user = User::factory()->create();
        $payload = $this->foodItemPayload();

        $withFiber = $this->actingAs($user)
            ->postJson('/api/food-items', array_merge($payload, ['fiber' => 4]))
            ->assertCreated()
            ->assertJsonPath('fiber', 4);

        $this->actingAs($user)
            ->postJson('/api/food-items', $payload)
            ->assertCreated()
            ->assertJsonPath('fiber', 0);

        $this->actingAs($user)
            ->postJson('/api/food-items', array_merge($payload, [
                'name' => 'Empty Fiber Food',
                'fiber' => '',
            ]))
            ->assertCreated()
            ->assertJsonPath('fiber', 0);

        $foodItemId = $withFiber->json('id');

        $this->actingAs($user)
            ->patchJson("/api/food-items/{$foodItemId}", ['fiber' => 7])
            ->assertOk()
            ->assertJsonPath('fiber', 7);

        $this->actingAs($user)
            ->patchJson("/api/food-items/{$foodItemId}", ['name' => 'Renamed Food'])
            ->assertOk()
            ->assertJsonPath('name', 'Renamed Food')
            ->assertJsonPath('fiber', 7);

        $this->actingAs($user)
            ->patchJson("/api/food-items/{$foodItemId}", ['fiber' => ''])
            ->assertOk()
            ->assertJsonPath('fiber', 0);
    }

    public function test_adding_food_to_meal_multiplies_fiber_by_servings_and_updates_daily_log(): void
    {
        $user = User::factory()->create();
        $foodItem = $this->createFoodItem($user, ['fiber' => 4]);

        $this->actingAs($user)
            ->postJson('/api/meals/items', [
                'date' => '2026-12-06',
                'meal_name' => 'Lunch',
                'food_item_id' => $foodItem->id,
                'servings' => 2.5,
            ])
            ->assertCreated()
            ->assertJsonPath('item.fiber', 10)
            ->assertJsonPath('daily_log.total_fiber', 10);
    }

    public function test_changing_servings_and_deleting_item_recalculates_daily_fiber_total(): void
    {
        $user = User::factory()->create();
        $firstFood = $this->createFoodItem($user, ['fiber' => 3]);
        $secondFood = $this->createFoodItem($user, [
            'name' => 'Second Food',
            'fiber' => 2.5,
        ]);

        $firstResponse = $this->actingAs($user)->postJson('/api/meals/items', [
            'date' => '2026-12-06',
            'meal_name' => 'Breakfast',
            'food_item_id' => $firstFood->id,
            'servings' => 2,
        ])->assertCreated();

        $secondResponse = $this->actingAs($user)->postJson('/api/meals/items', [
            'date' => '2026-12-06',
            'meal_name' => 'Breakfast',
            'food_item_id' => $secondFood->id,
            'servings' => 1,
        ])->assertCreated()
            ->assertJsonPath('daily_log.total_fiber', 8.5);

        $firstMealItemId = $firstResponse->json('item.id');

        $this->actingAs($user)
            ->patchJson("/api/meal-items/{$firstMealItemId}", ['servings' => 3])
            ->assertOk()
            ->assertJsonPath('item.fiber', 9)
            ->assertJsonPath('daily_log.total_fiber', 11.5);

        $this->actingAs($user)
            ->deleteJson("/api/meals/items/{$firstMealItemId}")
            ->assertOk()
            ->assertJsonPath('daily_log.total_fiber', 2.5);
    }

    public function test_copy_from_previous_day_recalculates_daily_fiber_total(): void
    {
        $user = User::factory()->create();
        $foodItem = $this->createFoodItem($user, ['fiber' => 4]);

        $this->actingAs($user)
            ->postJson('/api/meals/items', [
                'date' => '2026-12-05',
                'meal_name' => 'Dinner',
                'food_item_id' => $foodItem->id,
                'servings' => 1.5,
            ])
            ->assertCreated();

        $this->actingAs($user)
            ->postJson('/api/daily-logs/2026-12-06/copy-from')
            ->assertOk()
            ->assertJsonPath('daily_log.total_fiber', 6)
            ->assertJsonPath('daily_log.meals.0.items.0.fiber', 6);
    }

    public function test_negative_fiber_is_rejected_when_creating_or_updating_food_item(): void
    {
        $user = User::factory()->create();
        $payload = $this->foodItemPayload();

        $this->actingAs($user)
            ->postJson('/api/food-items', array_merge($payload, ['fiber' => -1]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('fiber');

        $foodItem = $this->createFoodItem($user, ['fiber' => 2]);

        $this->actingAs($user)
            ->patchJson("/api/food-items/{$foodItem->id}", ['fiber' => -1])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('fiber');
    }

    public function test_food_item_update_and_delete_enforces_anti_idor_forbidden(): void
    {
        $owner = User::factory()->create();
        $intruder = User::factory()->create();

        $foodItem = FoodItem::create([
            'user_id' => $owner->id,
            'name' => 'Private Food',
            'category' => 'Other',
            'serving_size' => 100,
            'serving_unit' => 'g',
            'calories' => 100,
            'protein' => 10,
            'carbs' => 10,
            'fat' => 5,
            'fiber' => 2,
            'price' => 5000,
            'is_public' => false,
        ]);

        $this->actingAs($intruder)
            ->patchJson("/api/food-items/{$foodItem->id}", ['fiber' => 4])
            ->assertForbidden();

        $this->actingAs($intruder)
            ->deleteJson("/api/food-items/{$foodItem->id}")
            ->assertForbidden();
    }

    public function test_demo_user_can_manage_private_food_but_cannot_mutate_public_catalog_food(): void
    {
        $demoUser = User::factory()->create([
            'email' => 'demo@nutribudget.test',
        ]);
        $privateFood = $this->createFoodItem($demoUser);
        $publicFood = FoodItem::create([
            'user_id' => null,
            'name' => 'System Food',
            'category' => 'Other',
            'serving_size' => 100,
            'serving_unit' => 'g',
            'calories' => 100,
            'protein' => 10,
            'carbs' => 10,
            'fat' => 5,
            'fiber' => 2,
            'price' => 5000,
            'is_public' => true,
        ]);

        $this->actingAs($demoUser)
            ->patchJson("/api/food-items/{$publicFood->id}", ['name' => 'Changed System Food'])
            ->assertForbidden();

        $this->actingAs($demoUser)
            ->deleteJson("/api/food-items/{$publicFood->id}")
            ->assertForbidden();

        $this->actingAs($demoUser)
            ->patchJson("/api/food-items/{$privateFood->id}", ['name' => 'Updated Private Food'])
            ->assertOk()
            ->assertJsonPath('name', 'Updated Private Food');

        $this->actingAs($demoUser)
            ->deleteJson("/api/food-items/{$privateFood->id}")
            ->assertOk();

        $this->assertDatabaseHas('food_items', [
            'id' => $publicFood->id,
            'name' => 'System Food',
            'is_public' => true,
        ]);
    }

    private function foodItemPayload(): array
    {
        return [
            'name' => 'Test Food',
            'category' => 'Protein',
            'serving_size' => 100,
            'serving_unit' => 'g',
            'calories' => 120,
            'protein' => 20,
            'carbs' => 5,
            'fat' => 3,
            'price' => 1000,
        ];
    }

    private function createFoodItem(User $user, array $attributes = []): FoodItem
    {
        return FoodItem::create(array_merge([
            'user_id' => $user->id,
            'name' => 'Test Food',
            'category' => 'Protein',
            'serving_size' => 100,
            'serving_unit' => 'g',
            'calories' => 120,
            'protein' => 20,
            'carbs' => 5,
            'fat' => 3,
            'fiber' => 0,
            'price' => 1000,
            'is_public' => false,
        ], $attributes));
    }
}
