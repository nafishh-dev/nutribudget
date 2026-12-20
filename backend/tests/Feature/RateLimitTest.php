<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class RateLimitTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_endpoint_returns_429_after_exceeding_rate_limit(): void
    {
        $payload = [
            'email' => 'missing@nutribudget.test',
            'password' => 'wrong-password',
        ];

        for ($attempt = 1; $attempt <= 10; $attempt++) {
            $this->postJson('/api/login', $payload)
                ->assertStatus(401);
        }

        $this->postJson('/api/login', $payload)
            ->assertStatus(429);
    }

    public function test_register_endpoint_returns_429_after_exceeding_rate_limit(): void
    {
        $payload = [
            'name' => 'Rate Limit Test',
            'email' => 'invalid-email',
            'password' => '123',
        ];

        for ($attempt = 1; $attempt <= 6; $attempt++) {
            $this->postJson('/api/register', $payload)
                ->assertStatus(422);
        }

        $this->postJson('/api/register', $payload)
            ->assertStatus(429);
    }

    public function test_budget_optimizer_route_declares_explicit_throttle_middleware(): void
    {
        $route = Route::getRoutes()->match(
            \Illuminate\Http\Request::create('/api/advisor/optimize-budget', 'POST')
        );

        $this->assertContains('throttle:20,1', $route->gatherMiddleware());
    }
}
