<?php

use App\Http\Controllers\Api\AnalyticsController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BudgetOptimizerController;
use App\Http\Controllers\Api\DailyLogController;
use App\Http\Controllers\Api\FoodItemController;
use App\Http\Controllers\Api\MealController;
use App\Http\Controllers\Api\WeightLogController;
use Illuminate\Support\Facades\Route;

// Public auth routes
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:6,1');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

// Protected API routes (Sanctum Bearer token)
Route::middleware('auth:sanctum')->group(function () {
    // Auth & profile targets
    Route::get('/me', [AuthController::class, 'me']);
    Route::match(['put', 'patch'], '/me/targets', [AuthController::class, 'updateTargets']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Food items
    Route::get('/food-items', [FoodItemController::class, 'index']);
    Route::post('/food-items', [FoodItemController::class, 'store']);
    Route::match(['put', 'patch'], '/food-items/{foodItem}', [FoodItemController::class, 'update']);
    Route::delete('/food-items/{foodItem}', [FoodItemController::class, 'destroy']);

    // Daily logs
    Route::get('/daily-logs/{date}', [DailyLogController::class, 'show']);
    Route::get('/daily-logs/{date}/advisor', [DailyLogController::class, 'advisor']);
    Route::post('/daily-logs/{date}/copy-from', [DailyLogController::class, 'copyFrom']);
    Route::post('/advisor/optimize-budget', BudgetOptimizerController::class)->middleware('throttle:20,1');

    // Meal items
    Route::post('/meals/items', [MealController::class, 'addItem']);
    Route::post('/meals/batch-items', [MealController::class, 'batchItems']);
    Route::delete('/meals/items/{mealItem}', [MealController::class, 'removeItem']);
    Route::patch('/meal-items/{mealItem}', [DailyLogController::class, 'updateItem']);

    // Weight logs
    Route::get('/weight-logs', [WeightLogController::class, 'index']);
    Route::post('/weight-logs', [WeightLogController::class, 'store']);

    // Analytics
    Route::get('/analytics/summary', [AnalyticsController::class, 'summary']);
    Route::get('/analytics/weekly-protein-summary', [AnalyticsController::class, 'weeklyProteinSummary']);

});
