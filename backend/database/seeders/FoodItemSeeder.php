<?php

namespace Database\Seeders;

use App\Models\FoodItem;
use Illuminate\Database\Seeder;

class FoodItemSeeder extends Seeder
{
    public function run(): void
    {
        $foods = [
            ['name' => 'Dada Ayam Fillet (Mentah)', 'category' => 'Protein', 'serving_size' => 100, 'serving_unit' => 'g', 'calories' => 165, 'protein' => 31, 'carbs' => 0, 'fat' => 3.6, 'fiber' => 0, 'price' => 4500, 'is_public' => true],
            ['name' => 'Paha Ayam Fillet (Tanpa Kulit)', 'category' => 'Protein', 'serving_size' => 100, 'serving_unit' => 'g', 'calories' => 179, 'protein' => 24.8, 'carbs' => 0, 'fat' => 8.2, 'fiber' => 0, 'price' => 4200, 'is_public' => true],
            ['name' => 'Telur Ayam Utuh', 'category' => 'Protein', 'serving_size' => 1, 'serving_unit' => 'butir', 'calories' => 72, 'protein' => 6.3, 'carbs' => 0.4, 'fat' => 4.8, 'fiber' => 0, 'price' => 2000, 'is_public' => true],
            ['name' => 'Ati Ampela Ayam', 'category' => 'Protein', 'serving_size' => 100, 'serving_unit' => 'g', 'calories' => 154, 'protein' => 24.5, 'carbs' => 0.7, 'fat' => 5.2, 'fiber' => 0, 'price' => 2500, 'is_public' => true],
            ['name' => 'Tempe Kering / Orek', 'category' => 'Protein', 'serving_size' => 50, 'serving_unit' => 'g', 'calories' => 135, 'protein' => 9.5, 'carbs' => 8.0, 'fat' => 7.5, 'fiber' => 1.4, 'price' => 2000, 'is_public' => true],
            ['name' => 'Nasi Putih Matang', 'category' => 'Carbs', 'serving_size' => 100, 'serving_unit' => 'g', 'calories' => 130, 'protein' => 2.7, 'carbs' => 28, 'fat' => 0.3, 'fiber' => 0.4, 'price' => 1500, 'is_public' => true],
            ['name' => 'Rolled Oats (Kering)', 'category' => 'Carbs', 'serving_size' => 50, 'serving_unit' => 'g', 'calories' => 190, 'protein' => 6.5, 'carbs' => 34, 'fat' => 3.5, 'fiber' => 5.0, 'price' => 2200, 'is_public' => true],
            ['name' => 'Pisang Kepok / Raja', 'category' => 'Carbs', 'serving_size' => 100, 'serving_unit' => 'g', 'calories' => 89, 'protein' => 1.1, 'carbs' => 22.8, 'fat' => 0.3, 'fiber' => 2.6, 'price' => 1500, 'is_public' => true],
            ['name' => 'Whey Protein Isolate/Concentrate', 'category' => 'Supplement', 'serving_size' => 1, 'serving_unit' => 'scoop', 'calories' => 120, 'protein' => 24, 'carbs' => 3, 'fat' => 1.5, 'fiber' => 0, 'price' => 9500, 'is_public' => true],
            ['name' => 'Daun Singkong / Pepaya Rebus', 'category' => 'Vegetable', 'serving_size' => 100, 'serving_unit' => 'g', 'calories' => 37, 'protein' => 3.7, 'carbs' => 6.4, 'fat' => 0.4, 'fiber' => 3.2, 'price' => 500, 'is_public' => true],
            ['name' => 'Minyak Goreng (Masak)', 'category' => 'Fats', 'serving_size' => 10, 'serving_unit' => 'ml', 'calories' => 88, 'protein' => 0, 'carbs' => 0, 'fat' => 10, 'fiber' => 0, 'price' => 200, 'is_public' => true],
            ['name' => 'Kopi Hitam / Americano Tanpa Gula', 'category' => 'Other', 'serving_size' => 250, 'serving_unit' => 'ml', 'calories' => 5, 'protein' => 0.3, 'carbs' => 0, 'fat' => 0, 'fiber' => 0, 'price' => 1500, 'is_public' => true],
        ];

        foreach ($foods as $food) {
            FoodItem::updateOrCreate(
                [
                    'name' => $food['name'],
                    'user_id' => null,
                    'is_public' => true,
                ],
                array_merge($food, [
                    'user_id' => null,
                    'is_public' => true,
                ]),
            );
        }
    }
}
