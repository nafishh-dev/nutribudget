<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateFoodItemRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $foodItem = $this->route('foodItem');

        return $foodItem && $foodItem->user_id !== null && $foodItem->user_id === $this->user()?->id;
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        if ($this->has('fiber') && ($this->input('fiber') === null || $this->input('fiber') === '')) {
            $this->merge([
                'fiber' => 0,
            ]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'string', 'max:255'],
            'category' => ['sometimes', 'string', 'max:50'],
            'serving_size' => ['sometimes', 'numeric', 'min:0.01'],
            'serving_unit' => ['sometimes', 'string', 'max:20'],
            'calories' => ['sometimes', 'numeric', 'min:0'],
            'protein' => ['sometimes', 'numeric', 'min:0'],
            'carbs' => ['sometimes', 'numeric', 'min:0'],
            'fat' => ['sometimes', 'numeric', 'min:0'],
            'fiber' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'price' => ['sometimes', 'numeric', 'min:0'],
        ];
    }
}

