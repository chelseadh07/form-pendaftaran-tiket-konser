<?php

namespace Tests\Feature;

use Tests\TestCase;

class SupabaseDemoTest extends TestCase
{
    public function test_supabase_auth_and_realtime_demo_is_available(): void
    {
        $this->withoutVite();
        config([
            'services.supabase.url' => 'https://project.supabase.co',
            'services.supabase.publishable_key' => 'sb_publishable_test_key',
        ]);

        $this->get('/supabase')
            ->assertOk()
            ->assertSee('Your ticket registrations, live.')
            ->assertSee('Create account')
            ->assertSee('Live registrations')
            ->assertSee('data-supabase-app', false)
            ->assertSee('data-supabase-url="https://project.supabase.co"', false)
            ->assertSee('data-supabase-key="sb_publishable_test_key"', false);
    }
}
