<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\DailyLogService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DailyLogController extends Controller
{
    public function __construct(
        private readonly DailyLogService $dailyLogService
    ) {}

    public function show(Request $request, string $date): JsonResponse
    {
        try {
            $parsedDate = Carbon::createFromFormat('Y-m-d', $date);
        } catch (\Throwable) {
            return response()->json([
                'message' => 'Format tanggal tidak valid. Gunakan YYYY-MM-DD.',
            ], 422);
        }

        if (! $parsedDate || $parsedDate->format('Y-m-d') !== $date) {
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
}
