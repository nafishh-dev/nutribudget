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
}


