<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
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

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'category' => 'required|string|max:50',
            'serving_size' => 'required|numeric|min:0.01',
            'serving_unit' => 'required|string|max:20',
            'calories' => 'required|numeric|min:0',
            'protein' => 'required|numeric|min:0',
            'carbs' => 'required|numeric|min:0',
            'fat' => 'required|numeric|min:0',
            'price' => 'required|numeric|min:0',
        ]);

        $foodItem = FoodItem::create([
            ...$validated,
            'user_id' => $request->user()->id,
            'is_public' => false,
        ]);

        return response()->json($foodItem, 201);
    }

    public function update(Request $request, FoodItem $foodItem): JsonResponse
    {
        if ($foodItem->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Anda tidak memiliki izin untuk mengubah makanan ini.',
            ], 403);
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'category' => 'sometimes|string|max:50',
            'serving_size' => 'sometimes|numeric|min:0.01',
            'serving_unit' => 'sometimes|string|max:20',
            'calories' => 'sometimes|numeric|min:0',
            'protein' => 'sometimes|numeric|min:0',
            'carbs' => 'sometimes|numeric|min:0',
            'fat' => 'sometimes|numeric|min:0',
            'price' => 'sometimes|numeric|min:0',
        ]);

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
