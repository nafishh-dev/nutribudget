<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\OptimizeBudgetRequest;
use App\Services\BudgetOptimizerService;
use Illuminate\Http\JsonResponse;

class BudgetOptimizerController extends Controller
{
    public function __invoke(
        OptimizeBudgetRequest $request,
        BudgetOptimizerService $optimizerService,
    ): JsonResponse {
        $result = $optimizerService->optimize($request->user(), $request->validated());

        return response()->json($result);
    }
}
