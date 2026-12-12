<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FoodItem extends Model
{
    protected $fillable = [
        'user_id', 'name', 'category', 'serving_size', 'serving_unit',
        'calories', 'protein', 'carbs', 'fat', 'fiber', 'price', 'is_public',
    ];

    protected $casts = [
        'serving_size' => 'float',
        'calories' => 'float',
        'protein' => 'float',
        'carbs' => 'float',
        'fat' => 'float',
        'fiber' => 'float',
        'price' => 'float',
        'is_public' => 'boolean',
    ];

    protected $appends = ['cost_per_protein', 'protein_per_1k'];

    public function getCostPerProteinAttribute(): ?float
    {
        if ($this->protein <= 0) return null;
        return round($this->price / $this->protein, 2);
    }

    public function getProteinPer1kAttribute(): float
    {
        if ($this->price <= 0) return 0;
        return round(($this->protein / $this->price) * 1000, 2);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
