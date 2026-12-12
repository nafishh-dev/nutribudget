<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MealItem extends Model
{
    protected $fillable = [
        'meal_id', 'food_item_id', 'food_name_snapshot',
        'servings', 'calories', 'protein', 'carbs', 'fat', 'fiber', 'cost',
    ];

    protected $casts = [
        'servings' => 'float',
        'calories' => 'float',
        'protein' => 'float',
        'carbs' => 'float',
        'fat' => 'float',
        'fiber' => 'float',
        'cost' => 'float',
    ];

    public function meal()
    {
        return $this->belongsTo(Meal::class);
    }

    public function foodItem()
    {
        return $this->belongsTo(FoodItem::class);
    }
}
