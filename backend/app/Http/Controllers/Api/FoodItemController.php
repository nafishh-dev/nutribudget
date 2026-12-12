<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreFoodItemRequest;
use App\Http\Requests\UpdateFoodItemRequest;
use App\Models\FoodItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FoodItemController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $query = FoodItem::query()->where(function ($q) use ($userId) {
            $q->where('is_public', true)
                ->orWhere('user_id', $userId);
        });

        if ($request->filled('category') && $request->input('category') !== 'All') {
            $query->where('category', $request->input('category'));
        }

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where('name', 'like', "%{$search}%");
        }

        $items = $query->orderBy('name')->get();

        if ($request->input('sort') === 'best_protein_value') {
            $items = $items->sortByDesc('protein_per_1k')->values();
        }

        return response()->json($items);
    }

    public function store(StoreFoodItemRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $foodItem = FoodItem::create([
            ...$validated,
            'fiber' => $validated['fiber'] ?? 0,
            'user_id' => $request->user()->id,
            'is_public' => false,
        ]);

        return response()->json($foodItem, 201);
    }

    public function update(UpdateFoodItemRequest $request, FoodItem $foodItem): JsonResponse
    {
        $validated = $request->validated();

        $foodItem->update($validated);

        return response()->json($foodItem->fresh());
    }

    public function destroy(Request $request, FoodItem $foodItem): JsonResponse
    {
        if ($foodItem->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Anda tidak memiliki izin untuk menghapus makanan ini.',
            ], 403);
        }

        $foodItem->delete();

        return response()->json([
            'message' => 'Makanan berhasil dihapus.',
        ]);
    }
}

