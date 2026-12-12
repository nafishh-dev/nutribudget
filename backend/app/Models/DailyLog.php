<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DailyLog extends Model
{
    protected $fillable = [
        'user_id', 'date', 'target_calories', 'target_protein',
        'target_carbs', 'target_fat', 'target_budget',
        'total_calories', 'total_protein', 'total_carbs', 'total_fat', 'total_fiber', 'total_cost', 'notes',
    ];

    protected $casts = [
        'date' => 'date:Y-m-d',
        'target_protein' => 'float',
        'target_carbs' => 'float',
        'target_fat' => 'float',
        'target_budget' => 'float',
        'total_calories' => 'float',
        'total_protein' => 'float',
        'total_carbs' => 'float',
        'total_fat' => 'float',
        'total_fiber' => 'float',
        'total_cost' => 'float',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function meals()
    {
        return $this->hasMany(Meal::class);
    }
}
