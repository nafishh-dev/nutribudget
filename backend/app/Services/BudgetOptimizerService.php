<?php

namespace App\Services;

use App\Models\DailyLog;
use App\Models\FoodItem;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

class BudgetOptimizerService
{
    public function __construct(
        private readonly DailyLogService $dailyLogService,
    ) {}

    /**
     * @return array{message: string, data: array<string, mixed>}
     */
    public function optimize(User $user, array $validated): array
    {
        $log = $this->dailyLogService->getOrCreateLog($user, $validated['date']);
        $fiberTarget = (float) $validated['daily_fiber_target'];
        $remainingBudget = max(0.0, round((float) $log->target_budget - (float) $log->total_cost, 2));
        $remainingProtein = max(0.0, round((float) $log->target_protein - (float) $log->total_protein, 2));
        $remainingFiber = max(0.0, round($fiberTarget - (float) $log->total_fiber, 2));

        $summary = [
            'remaining_budget' => $remainingBudget,
            'remaining_protein' => $remainingProtein,
            'remaining_fiber' => $remainingFiber,
            'total_cost' => 0.0,
            'total_protein' => 0.0,
            'total_fiber' => 0.0,
            'total_calories' => 0.0,
        ];

        if ($remainingBudget <= 0) {
            return $this->emptyResult($summary, 'Sisa anggaran harian sudah habis.');
        }

        if ($remainingProtein + $remainingFiber <= 0) {
            return $this->emptyResult($summary, 'Target protein dan serat harian sudah tercapai.');
        }

        $candidates = FoodItem::query()
            ->where(function (Builder $query) use ($user): void {
                $query->where('is_public', true)
                    ->orWhere('user_id', $user->id);
            })
            ->where('price', '>', 0)
            ->whereRaw('(price * 0.5) <= ?', [$remainingBudget])
            ->get()
            ->filter(fn (FoodItem $foodItem): bool => $foodItem->protein > 0 || $foodItem->fiber > 0)
            ->values();

        if ($candidates->isEmpty()) {
            return $this->emptyResult($summary, 'Tidak ada bahan yang dapat dibeli dengan sisa anggaran.');
        }

        if ($remainingProtein + $remainingFiber > 0) {
            $proteinDeficitRatio = $remainingProtein / max(1.0, (float) $log->target_protein);
            $fiberDeficitRatio = $remainingFiber / max(1.0, $fiberTarget);
            $ratioTotal = $proteinDeficitRatio + $fiberDeficitRatio;

            if ($ratioTotal <= 0.0) {
                return $this->emptyResult($summary, 'Target protein dan serat harian sudah tercapai.');
            }

            $proteinWeight = $proteinDeficitRatio / $ratioTotal;
            $fiberWeight = $fiberDeficitRatio / $ratioTotal;
        } else {
            $proteinWeight = 0.7;
            $fiberWeight = 0.3;
        }

        $candidates = $candidates
            ->map(function (FoodItem $foodItem) use ($proteinWeight, $fiberWeight): array {
                $halfServingCost = (float) $foodItem->price * 0.5;

                return [
                    'food_item' => $foodItem,
                    'half_serving_cost' => $halfServingCost,
                    'score' => (
                        ($proteinWeight * (float) $foodItem->protein * 0.5)
                        + ($fiberWeight * (float) $foodItem->fiber * 0.5)
                    ) / ($halfServingCost / 1000),
                ];
            })
            ->sort(function (array $first, array $second): int {
                return ($second['score'] <=> $first['score'])
                    ?: ($first['food_item']->id <=> $second['food_item']->id);
            })
            ->values();

        $selected = [];
        $allocatedCost = 0.0;
        $addedProtein = 0.0;
        $addedFiber = 0.0;
        $maxItems = (int) $validated['max_items'];

        while (
            $allocatedCost < $remainingBudget
            && ($addedProtein < $remainingProtein || $addedFiber < $remainingFiber)
        ) {
            $bestCandidate = null;

            foreach ($candidates as $candidate) {
                $foodItem = $candidate['food_item'];
                $id = $foodItem->id;
                $currentServings = $selected[$id]['servings'] ?? 0.0;

                if ($currentServings >= 3.0) {
                    continue;
                }

                if (! array_key_exists($id, $selected) && count($selected) >= $maxItems) {
                    continue;
                }

                $nextServings = $currentServings + 0.5;
                $currentItemCost = round((float) $foodItem->price * $currentServings, 2);
                $nextItemCost = round((float) $foodItem->price * $nextServings, 2);
                $candidate['projected_total_cost'] = round(
                    $allocatedCost - $currentItemCost + $nextItemCost,
                    2,
                );

                if ($candidate['projected_total_cost'] > $remainingBudget) {
                    continue;
                }

                $bestCandidate = $candidate;
                break;
            }

            if ($bestCandidate === null) {
                break;
            }

            /** @var FoodItem $foodItem */
            $foodItem = $bestCandidate['food_item'];
            $id = $foodItem->id;

            if (! array_key_exists($id, $selected)) {
                $selected[$id] = [
                    'food_item' => $foodItem,
                    'servings' => 0.0,
                    'subtotal_cost' => 0.0,
                    'protein_gain' => 0.0,
                    'fiber_gain' => 0.0,
                    'calories_gain' => 0.0,
                    'carbs_gain' => 0.0,
                    'fat_gain' => 0.0,
                ];
            }

            $selected[$id]['servings'] += 0.5;
            $selected[$id]['subtotal_cost'] = round(
                (float) $foodItem->price * $selected[$id]['servings'],
                2,
            );
            $selected[$id]['protein_gain'] += (float) $foodItem->protein * 0.5;
            $selected[$id]['fiber_gain'] += (float) $foodItem->fiber * 0.5;
            $selected[$id]['calories_gain'] += (float) $foodItem->calories * 0.5;
            $selected[$id]['carbs_gain'] += (float) $foodItem->carbs * 0.5;
            $selected[$id]['fat_gain'] += (float) $foodItem->fat * 0.5;
            $allocatedCost = $bestCandidate['projected_total_cost'];
            $addedProtein += (float) $foodItem->protein * 0.5;
            $addedFiber += (float) $foodItem->fiber * 0.5;
        }

        $items = array_values(array_map(
            static function (array $selection): array {
                /** @var FoodItem $foodItem */
                $foodItem = $selection['food_item'];

                return [
                    'food_item' => [
                        'id' => $foodItem->id,
                        'name' => $foodItem->name,
                        'serving_size' => (float) $foodItem->serving_size,
                        'serving_unit' => $foodItem->serving_unit,
                    ],
                    'servings' => round($selection['servings'], 1),
                    'subtotal_cost' => round($selection['subtotal_cost'], 2),
                    'protein_gain' => round($selection['protein_gain'], 2),
                    'fiber_gain' => round($selection['fiber_gain'], 2),
                    'calories_gain' => round($selection['calories_gain'], 2),
                    'carbs_gain' => round($selection['carbs_gain'], 2),
                    'fat_gain' => round($selection['fat_gain'], 2),
                ];
            },
            $selected,
        ));

        return [
            'message' => $items === []
                ? 'Tidak ditemukan kombinasi yang dapat memenuhi target dalam sisa anggaran.'
                : 'Kombinasi bahan optimal berhasil dihitung.',
            'data' => array_merge($summary, [
                'total_cost' => round(array_sum(array_column($items, 'subtotal_cost')), 2),
                'total_protein' => round(array_sum(array_column($items, 'protein_gain')), 2),
                'total_fiber' => round(array_sum(array_column($items, 'fiber_gain')), 2),
                'total_calories' => round(array_sum(array_column($items, 'calories_gain')), 2),
                'items' => $items,
            ]),
        ];
    }

    /**
     * @param array<string, float> $summary
     * @return array{message: string, data: array<string, mixed>}
     */
    private function emptyResult(array $summary, string $message): array
    {
        return [
            'message' => $message,
            'data' => array_merge($summary, ['items' => []]),
        ];
    }
}
