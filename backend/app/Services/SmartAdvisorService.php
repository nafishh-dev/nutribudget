<?php

namespace App\Services;

use App\Models\DailyLog;
use App\Models\FoodItem;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

class SmartAdvisorService
{
    /**
     * @return array{
     *     status: string,
     *     remaining_protein: float,
     *     remaining_calories: float,
     *     remaining_budget: float,
     *     recommendations: list<array{
     *         food_item: array{id: int, name: string, serving_size: float, serving_unit: string},
     *         protein_per_1k: float,
     *         suggested_servings: float,
     *         protein_gain: float,
     *         calories_gain: float,
     *         projected_cost: float,
     *         within_budget: bool
     *     }>
     * }
     */
    public function recommend(User $user, DailyLog $log): array
    {
        $remainingProtein = max(0.0, round((float) $log->target_protein - (float) $log->total_protein, 2));
        $remainingCalories = max(0.0, round((float) $log->target_calories - (float) $log->total_calories, 2));
        $remainingBudget = max(0.0, round((float) $log->target_budget - (float) $log->total_cost, 2));

        if ($remainingProtein <= 2) {
            return [
                'status' => 'target_met',
                'remaining_protein' => $remainingProtein,
                'remaining_calories' => $remainingCalories,
                'remaining_budget' => $remainingBudget,
                'recommendations' => [],
            ];
        }

        $recommendations = FoodItem::query()
            ->where(function (Builder $query) use ($user): void {
                $query->where('user_id', $user->id)
                    ->orWhere('is_public', true);
            })
            ->where('protein', '>', 0)
            ->where('price', '>', 0)
            ->get()
            ->map(function (FoodItem $foodItem) use ($remainingProtein, $remainingBudget): array {
                $maxAffordableServings = min(
                    3,
                    floor(($remainingBudget / $foodItem->price) * 2) / 2,
                );
                $withinBudget = $maxAffordableServings >= 0.5;
                $maxServings = $withinBudget ? $maxAffordableServings : 3;
                $suggestedServings = min(
                    $maxServings,
                    max(0.5, round(($remainingProtein / $foodItem->protein) * 2) / 2),
                );
                $projectedCost = round($foodItem->price * $suggestedServings, 2);

                return [
                    'food_item' => [
                        'id' => $foodItem->id,
                        'name' => $foodItem->name,
                        'serving_size' => $foodItem->serving_size,
                        'serving_unit' => $foodItem->serving_unit,
                    ],
                    'protein_per_1k' => round(($foodItem->protein / $foodItem->price) * 1000, 2),
                    'suggested_servings' => round($suggestedServings, 1),
                    'protein_gain' => round($foodItem->protein * $suggestedServings, 2),
                    'calories_gain' => round($foodItem->calories * $suggestedServings, 2),
                    'projected_cost' => $projectedCost,
                    'within_budget' => $projectedCost <= $remainingBudget,
                ];
            })
            ->sort(function (array $first, array $second): int {
                return ($second['protein_per_1k'] <=> $first['protein_per_1k'])
                    ?: ($first['food_item']['id'] <=> $second['food_item']['id']);
            })
            ->take(3)
            ->values()
            ->all();

        return [
            'status' => 'recommendations_available',
            'remaining_protein' => $remainingProtein,
            'remaining_calories' => $remainingCalories,
            'remaining_budget' => $remainingBudget,
            'recommendations' => $recommendations,
        ];
    }
}
