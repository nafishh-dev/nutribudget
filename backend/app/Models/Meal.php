<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Meal extends Model
{
    protected $fillable = ['daily_log_id', 'user_id', 'name', 'eaten_at'];

    public function dailyLog()
    {
        return $this->belongsTo(DailyLog::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function items()
    {
        return $this->hasMany(MealItem::class);
    }
}