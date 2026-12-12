<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BatchAddMealItemsRequest;
use App\Models\FoodItem;
use App\Models\Meal;
use App\Models\MealItem;
use App\Services\DailyLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MealController extends Controller
{
    public function __construct(
        private readonly DailyLogService $dailyLogService
    ) {}

    public function addItem(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'date' => 'required|date',
            'meal_name' => 'required|string|max:100',
            'food_item_id' => 'required|integer|exists:food_items,id',
            'servings' => 'required|numeric|min:0.01|max:100',
            'eaten_at' => 'nullable|date_format:H:i',
        ]);

        $user = $request->user();
        $foodItem = FoodItem::findOrFail($validated['food_item_id']);

        if (! $foodItem->is_public && $foodItem->user_id !== $user->id) {
            return response()->json([
                'message' => 'Anda tidak memiliki akses ke bahan makanan ini.',
            ], 403);
        }

        $servings = (float) $validated['servings'];

        $result = DB::transaction(function () use ($user, $validated, $foodItem, $servings) {
            $dailyLog = $this->dailyLogService->getOrCreateLog($user, $validated['date']);

            $meal = Meal::firstOrCreate(
                [
                    'daily_log_id' => $dailyLog->id,
                    'user_id' => $user->id,
                    'name' => $validated['meal_name'],
                ],
                [
                    'eaten_at' => $validated['eaten_at'] ?? null,
                ]
            );

            $mealItem = MealItem::create([
                'meal_id' => $meal->id,
                'food_item_id' => $foodItem->id,
                'food_name_snapshot' => $foodItem->name,
                'servings' => round($servings, 2),
                'calories' => round($foodItem->calories * $servings, 2),
                'protein' => round($foodItem->protein * $servings, 2),
                'carbs' => round($foodItem->carbs * $servings, 2),
                'fat' => round($foodItem->fat * $servings, 2),
                'fiber' => round($foodItem->fiber * $servings, 2),
                'cost' => round($foodItem->price * $servings, 2),
            ]);

            $dailyLog = $this->dailyLogService->recalculate($dailyLog);
            $dailyLog->load([
                'meals' => fn ($q) => $q->orderBy('id'),
                'meals.items' => fn ($q) => $q->orderBy('id'),
            ]);

            return [
                'item' => $mealItem,
                'daily_log' => $dailyLog,
            ];
        });

        return response()->json($result, 201);
    }

    public function batchItems(BatchAddMealItemsRequest $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validated();

        $dailyLog = DB::transaction(function () use ($user, $validated): \App\Models\DailyLog {
            $foodItems = FoodItem::query()
                ->whereIn('id', array_column($validated['items'], 'food_item_id'))
                ->get()
                ->keyBy('id');

            if ($foodItems->count() !== count(array_unique(array_column($validated['items'], 'food_item_id')))) {
                abort(404, 'Bahan makanan tidak ditemukan.');
            }

            foreach ($foodItems as $foodItem) {
                if (! $foodItem->is_public && $foodItem->user_id !== $user->id) {
                    abort(403, 'Anda tidak memiliki akses ke satu atau lebih bahan makanan.');
                }
            }

            $dailyLog = $this->dailyLogService->getOrCreateLog($user, $validated['date']);
            $meal = Meal::firstOrCreate(
                [
                    'daily_log_id' => $dailyLog->id,
                    'user_id' => $user->id,
                    'name' => $validated['meal_type'],
                ],
            );

            foreach ($validated['items'] as $item) {
                $foodItem = $foodItems->get($item['food_item_id']);
                $servings = (float) $item['servings'];

                MealItem::create([
                    'meal_id' => $meal->id,
                    'food_item_id' => $foodItem->id,
                    'food_name_snapshot' => $foodItem->name,
                    'servings' => round($servings, 2),
                    'calories' => round($foodItem->calories * $servings, 2),
                    'protein' => round($foodItem->protein * $servings, 2),
                    'carbs' => round($foodItem->carbs * $servings, 2),
                    'fat' => round($foodItem->fat * $servings, 2),
                    'fiber' => round($foodItem->fiber * $servings, 2),
                    'cost' => round($foodItem->price * $servings, 2),
                ]);
            }

            return $this->dailyLogService->recalculate($dailyLog);
        });

        $dailyLog->load([
            'meals' => fn ($query) => $query->orderBy('id'),
            'meals.items' => fn ($query) => $query->orderBy('id'),
        ]);

        return response()->json([
            'message' => 'Rekomendasi berhasil diterapkan ke jadwal makan.',
            'data' => [
                'daily_log' => $dailyLog,
            ],
        ], 201);
    }

    public function removeItem(Request $request, MealItem $mealItem): JsonResponse
    {
        $meal = $mealItem->meal;

        if (! $meal || $meal->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Anda tidak memiliki izin untuk menghapus item ini.',
            ], 403);
        }

        $dailyLog = DB::transaction(function () use ($meal, $mealItem) {
            $dailyLog = $meal->dailyLog;

            $mealItem->delete();

            if ($meal->items()->count() === 0) {
                $meal->delete();
            }

            $dailyLog = $this->dailyLogService->recalculate($dailyLog);
            $dailyLog->load([
                'meals' => fn ($q) => $q->orderBy('id'),
                'meals.items' => fn ($q) => $q->orderBy('id'),
            ]);

            return $dailyLog;
        });

        return response()->json([
            'message' => 'Item berhasil dihapus.',
            'daily_log' => $dailyLog,
        ]);
    }
}

