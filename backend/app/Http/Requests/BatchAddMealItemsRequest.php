<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class BatchAddMealItemsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'date' => ['required', 'date_format:Y-m-d'],
            'meal_type' => ['required', 'string', 'in:Sarapan,Makan Siang,Makan Malam,Snack'],
            'items' => ['required', 'array', 'min:1', 'max:5'],
            'items.*.food_item_id' => ['required', 'integer', 'exists:food_items,id'],
            'items.*.servings' => ['required', 'numeric', 'min:0.5', 'max:10'],
        ];
    }
}
