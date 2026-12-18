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
            'services.supabase.auth_redirect_url' => 'https://nightwave.cloudcomp.my.id/supabase',
        ]);

        $this->get('/supabase')
            ->assertOk()
            ->assertSee('Your ticket registrations, live.')
            ->assertSee('Create account')
            ->assertSee('Continue with Google')
            ->assertSee('data-google-logo', false)
            ->assertSee('Live registrations')
            ->assertSee('data-supabase-app', false)
            ->assertSee('data-supabase-url="https://project.supabase.co"', false)
            ->assertSee('data-supabase-key="sb_publishable_test_key"', false)
            ->assertSee('data-auth-redirect-url="https://nightwave.cloudcomp.my.id/supabase"', false)
            ->assertSee('email-confirmation-notice', false);
    }
}
