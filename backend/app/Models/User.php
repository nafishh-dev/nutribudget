<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'daily_calorie_target',
        'daily_protein_target',
        'daily_carbs_target',
        'daily_fat_target',
        'daily_budget_target',
        'current_weight',
        'target_weight',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'daily_calorie_target' => 'integer',
            'daily_protein_target' => 'float',
            'daily_carbs_target' => 'float',
            'daily_fat_target' => 'float',
            'daily_budget_target' => 'float',
            'current_weight' => 'float',
            'target_weight' => 'float',
        ];
    }

    public function foodItems()
    {
        return $this->hasMany(FoodItem::class);
    }

    public function dailyLogs()
    {
        return $this->hasMany(DailyLog::class);
    }

    public function meals()
    {
        return $this->hasMany(Meal::class);
    }

    public function weightLogs()
    {
        return $this->hasMany(WeightLog::class);
    }
}