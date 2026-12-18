<?php

namespace Tests\Feature;

use Tests\TestCase;

class SupabaseDemoTest extends TestCase
{
    public function test_supabase_auth_and_realtime_demo_is_available(): void
    {
        $this->withoutVite();

        $this->get('/supabase')
            ->assertOk()
            ->assertSee('Your ticket registrations, live.')
            ->assertSee('Create account')
            ->assertSee('Live registrations')
            ->assertSee('data-supabase-app', false);
    }
}
