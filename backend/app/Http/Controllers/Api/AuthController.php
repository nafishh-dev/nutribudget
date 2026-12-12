<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email',
            'password' => 'required|string|min:6',
            'daily_calorie_target' => 'sometimes|integer|min:500|max:10000',
            'daily_protein_target' => 'sometimes|numeric|min:10|max:1000',
            'daily_carbs_target' => 'sometimes|numeric|min:0|max:1500',
            'daily_fat_target' => 'sometimes|numeric|min:0|max:500',
            'daily_budget_target' => 'sometimes|numeric|min:0|max:10000000',
            'current_weight' => 'sometimes|nullable|numeric|min:20|max:400',
            'target_weight' => 'sometimes|nullable|numeric|min:20|max:400',
        ]);

        $user = User::create($validated);
        $user->refresh();

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'user' => $user,
            'token' => $token,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => 'required|string|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $validated['email'])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Email atau password salah.',
            ], 401);
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'user' => $user,
            'token' => $token,
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($request->user());
    }

    public function updateTargets(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'daily_calorie_target' => 'sometimes|integer|min:500|max:10000',
            'daily_protein_target' => 'sometimes|numeric|min:10|max:1000',
            'daily_carbs_target' => 'sometimes|numeric|min:0|max:1500',
            'daily_fat_target' => 'sometimes|numeric|min:0|max:500',
            'daily_budget_target' => 'sometimes|numeric|min:0|max:10000000',
            'current_weight' => 'sometimes|nullable|numeric|min:20|max:400',
            'target_weight' => 'sometimes|nullable|numeric|min:20|max:400',
        ]);

        $user = $request->user();

        DB::transaction(function () use ($user, $validated): void {
            $user->update($validated);
            $user->refresh();

            $user->dailyLogs()
                ->where('date', '>=', now()->toDateString())
                ->update([
                    'target_calories' => $user->daily_calorie_target,
                    'target_protein' => $user->daily_protein_target,
                    'target_carbs' => $user->daily_carbs_target,
                    'target_fat' => $user->daily_fat_target,
                    'target_budget' => $user->daily_budget_target,
                ]);
        });

        return response()->json([
            'message' => 'Target berhasil diperbarui.',
            'user' => $user->fresh(),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Berhasil logout.',
        ]);
    }
}
