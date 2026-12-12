<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DailyLog;
use App\Models\Meal;
use App\Models\MealItem;
use App\Services\DailyLogService;
use App\Services\SmartAdvisorService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DailyLogController extends Controller
{
    public function __construct(
        private readonly DailyLogService $dailyLogService
    ) {}

    public function show(Request $request, string $date): JsonResponse
    {
        if (! $this->isValidDate($date)) {
            return response()->json([
                'message' => 'Format tanggal tidak valid. Gunakan YYYY-MM-DD.',
            ], 422);
        }

        $dailyLog = $this->dailyLogService->getOrCreateLog($request->user(), $date);
        $dailyLog->load([
            'meals' => fn ($q) => $q->orderBy('id'),
            'meals.items' => fn ($q) => $q->orderBy('id'),
        ]);

        return response()->json($dailyLog);
    }

    public function advisor(
        Request $request,
        string $date,
        DailyLogService $logService,
        SmartAdvisorService $advisorService,
    ): JsonResponse {
        if (! $this->isValidDate($date)) {
            return response()->json([
                'message' => 'Format tanggal tidak valid. Gunakan YYYY-MM-DD.',
            ], 422);
        }

        $dailyLog = $logService->getOrCreateLog($request->user(), $date);

        return response()->json($advisorService->recommend($request->user(), $dailyLog));
    }

    public function copyFrom(Request $request, string $date, DailyLogService $logService): JsonResponse
    {
        if (! $this->isValidDate($date)) {
            return response()->json([
                'message' => 'Format tanggal tidak valid. Gunakan YYYY-MM-DD.',
            ], 422);
        }

        $validated = $request->validate([
            'source_date' => ['nullable', 'date_format:Y-m-d'],
        ]);
        $sourceDate = $validated['source_date'] ?? Carbon::createFromFormat('Y-m-d', $date)->subDay()->toDateString();
        $user = $request->user();
        $sourceLog = DailyLog::query()
            ->where('user_id', $user->id)
            ->whereDate('date', $sourceDate)
            ->with(['meals.items.foodItem'])
            ->first();

        if (! $sourceLog || $sourceLog->meals->isEmpty()) {
            return response()->json([
                'message' => 'Tidak ada data makanan pada tanggal sumber.',
            ], 422);
        }

        $dailyLog = DB::transaction(function () use ($date, $logService, $sourceLog, $user): DailyLog {
            $dailyLog = $logService->getOrCreateLog($user, $date);

            foreach ($sourceLog->meals as $sourceMeal) {
                $meal = Meal::create([
                    'daily_log_id' => $dailyLog->id,
                    'user_id' => $user->id,
                    'name' => $sourceMeal->name,
                    'eaten_at' => $sourceMeal->eaten_at,
                ]);

                foreach ($sourceMeal->items as $sourceItem) {
                    $foodItem = $sourceItem->foodItem;
                    $servings = (float) $sourceItem->servings;

                    MealItem::create([
                        'meal_id' => $meal->id,
                        'food_item_id' => $foodItem?->id,
                        'food_name_snapshot' => $foodItem?->name ?? $sourceItem->food_name_snapshot,
                        'servings' => $servings,
                        'calories' => round(($foodItem?->calories ?? ($sourceItem->calories / max($servings, 0.01))) * $servings, 2),
                        'protein' => round(($foodItem?->protein ?? ($sourceItem->protein / max($servings, 0.01))) * $servings, 2),
                        'carbs' => round(($foodItem?->carbs ?? ($sourceItem->carbs / max($servings, 0.01))) * $servings, 2),
                        'fat' => round(($foodItem?->fat ?? ($sourceItem->fat / max($servings, 0.01))) * $servings, 2),
                        'fiber' => round(($foodItem?->fiber ?? ($sourceItem->fiber / max($servings, 0.01))) * $servings, 2),
                        'cost' => round(($foodItem?->price ?? ($sourceItem->cost / max($servings, 0.01))) * $servings, 2),
                    ]);
                }
            }

            return $logService->recalculate($dailyLog);
        });

        $dailyLog->load([
            'meals' => fn ($query) => $query->orderBy('id'),
            'meals.items' => fn ($query) => $query->orderBy('id'),
        ]);

        return response()->json([
            'message' => 'Log harian berhasil disalin.',
            'daily_log' => $dailyLog,
        ]);
    }

    public function updateItem(Request $request, MealItem $mealItem, DailyLogService $logService): JsonResponse
    {
        $meal = $mealItem->meal;

        if (! $meal || $meal->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Anda tidak memiliki izin untuk mengubah item ini.',
            ], 403);
        }

        $validated = $request->validate([
            'servings' => ['required', 'numeric', 'min:0.1', 'max:50'],
        ]);

        $servings = round((float) $validated['servings'], 2);
        $foodItem = $mealItem->foodItem;

        $dailyLog = DB::transaction(function () use ($foodItem, $logService, $meal, $mealItem, $servings): DailyLog {
            $currentServings = (float) $mealItem->servings;

            $mealItem->update([
                'servings' => $servings,
                'calories' => round(($foodItem?->calories ?? ($mealItem->calories / max($currentServings, 0.01))) * $servings, 2),
                'protein' => round(($foodItem?->protein ?? ($mealItem->protein / max($currentServings, 0.01))) * $servings, 2),
                'carbs' => round(($foodItem?->carbs ?? ($mealItem->carbs / max($currentServings, 0.01))) * $servings, 2),
                'fat' => round(($foodItem?->fat ?? ($mealItem->fat / max($currentServings, 0.01))) * $servings, 2),
                'fiber' => round(($foodItem?->fiber ?? ($mealItem->fiber / max($currentServings, 0.01))) * $servings, 2),
                'cost' => round(($foodItem?->price ?? ($mealItem->cost / max($currentServings, 0.01))) * $servings, 2),
            ]);

            return $logService->recalculate($meal->dailyLog);
        });

        $dailyLog->load([
            'meals' => fn ($query) => $query->orderBy('id'),
            'meals.items' => fn ($query) => $query->orderBy('id'),
        ]);

        return response()->json([
            'message' => 'Item berhasil diperbarui.',
            'item' => $mealItem->fresh(),
            'daily_log' => $dailyLog,
        ]);
    }

    private function isValidDate(string $date): bool
    {
        try {
            $parsedDate = Carbon::createFromFormat('Y-m-d', $date);
        } catch (\Throwable) {
            return false;
        }

        return $parsedDate !== false && $parsedDate->format('Y-m-d') === $date;
    }
}
