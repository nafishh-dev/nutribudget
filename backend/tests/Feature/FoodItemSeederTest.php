<?php

namespace Tests\Feature;

use App\Models\DailyLog;
use App\Models\FoodItem;
use App\Models\User;
use Database\Seeders\DemoHistorySeeder;
use Database\Seeders\FoodItemSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FoodItemSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_food_item_seeder_does_not_overwrite_user_private_food_with_same_name(): void
    {
        $user = User::factory()->create();

        $privateFood = FoodItem::create([
            'user_id' => $user->id,
            'name' => 'Dada Ayam Fillet (Mentah)',
            'category' => 'Protein',
            'serving_size' => 150,
            'serving_unit' => 'g',
            'calories' => 247.5,
            'protein' => 46.5,
            'carbs' => 0,
            'fat' => 5.4,
            'fiber' => 0,
            'price' => 12345,
            'is_public' => false,
        ]);

        $this->seed(FoodItemSeeder::class);
        $this->seed(FoodItemSeeder::class);

        $privateFood->refresh();

        $this->assertSame($user->id, $privateFood->user_id);
        $this->assertFalse($privateFood->is_public);
        $this->assertSame(12345.0, $privateFood->price);
        $this->assertSame(46.5, $privateFood->protein);

        $systemFoods = FoodItem::query()
            ->where('name', 'Dada Ayam Fillet (Mentah)')
            ->whereNull('user_id')
            ->where('is_public', true)
            ->get();

        $this->assertCount(1, $systemFoods);
        $this->assertSame(4500.0, $systemFoods->first()->price);
    }

    public function test_demo_history_seeder_preserves_non_demo_user_data_and_private_foods(): void
    {
        $nonDemoUser = User::factory()->create([
            'email' => 'regular@nutribudget.test',
        ]);

        $privateFood = FoodItem::create([
            'user_id' => $nonDemoUser->id,
            'name' => 'Telur Ayam Utuh',
            'category' => 'Protein',
            'serving_size' => 1,
            'serving_unit' => 'butir',
            'calories' => 80,
            'protein' => 7.0,
            'carbs' => 0.5,
            'fat' => 5.0,
            'fiber' => 0,
            'price' => 3500,
            'is_public' => false,
        ]);

        $existingLog = DailyLog::create([
            'user_id' => $nonDemoUser->id,
            'date' => now()->toDateString(),
            'target_calories' => 2000,
            'target_protein' => 150,
            'target_carbs' => 200,
            'target_fat' => 65,
            'target_budget' => 50000,
            'total_calories' => 500,
            'total_protein' => 35,
            'total_carbs' => 40,
            'total_fat' => 15,
            'total_cost' => 15000,
        ]);

        $this->seed(FoodItemSeeder::class);
        $this->seed(DemoHistorySeeder::class);

        $this->assertDatabaseHas('daily_logs', [
            'id' => $existingLog->id,
            'user_id' => $nonDemoUser->id,
            'total_cost' => 15000,
        ]);

        $privateFood->refresh();
        $this->assertSame($nonDemoUser->id, $privateFood->user_id);
        $this->assertFalse($privateFood->is_public);
        $this->assertSame(3500.0, $privateFood->price);

        $demoUser = User::where('email', 'demo@nutribudget.test')->firstOrFail();
        $usesPrivateFood = $demoUser->dailyLogs()
            ->whereHas('meals.items', fn ($q) => $q->where('food_item_id', $privateFood->id))
            ->exists();

        $this->assertFalse($usesPrivateFood);
    }
}
