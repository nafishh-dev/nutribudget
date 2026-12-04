<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WeightLog extends Model
{
    protected $fillable = ['user_id', 'logged_date', 'weight_kg', 'note'];

    protected $casts = [
        'logged_date' => 'date:Y-m-d',
        'weight_kg' => 'float',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}