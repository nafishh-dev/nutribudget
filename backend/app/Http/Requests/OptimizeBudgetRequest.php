<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class OptimizeBudgetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'max_items' => $this->input('max_items') ?? 3,
            'daily_fiber_target' => $this->input('daily_fiber_target') ?? 25,
        ]);
    }

    public function rules(): array
    {
        return [
            'date' => ['required', 'date_format:Y-m-d'],
            'meal_type' => ['nullable', 'string', 'in:Sarapan,Makan Siang,Makan Malam,Snack'],
            'max_items' => ['nullable', 'integer', 'min:1', 'max:5'],
            'daily_fiber_target' => ['nullable', 'numeric', 'min:1', 'max:150'],
        ];
    }
}
