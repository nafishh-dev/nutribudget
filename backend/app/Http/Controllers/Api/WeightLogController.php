<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\WeightLog;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class WeightLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $logs = WeightLog::query()
            ->where('user_id', $request->user()->id)
            ->orderByDesc('logged_date')
            ->limit(60)
            ->get()
            ->sortBy(fn (WeightLog $log) => $log->logged_date->toDateString())
            ->values();

        return response()->json($logs);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'logged_date' => 'required|date',
            'weight_kg' => 'required|numeric|min:20|max:400',
            'note' => 'nullable|string|max:255',
        ]);

        $user = $request->user();
        $date = Carbon::parse($validated['logged_date'])->toDateString();

        $weightLog = DB::transaction(function () use ($user, $date, $validated) {
            $log = WeightLog::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'logged_date' => $date,
                ],
                [
                    'weight_kg' => $validated['weight_kg'],
                    'note' => $validated['note'] ?? null,
                ]
            );

            $user->update([
                'current_weight' => $validated['weight_kg'],
            ]);

            return $log;
        });

        return response()->json([
            'weight_log' => $weightLog,
            'current_weight' => (float) $user->fresh()->current_weight,
        ]);
    }
}
