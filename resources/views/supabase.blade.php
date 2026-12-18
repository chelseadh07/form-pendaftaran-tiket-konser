<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#0b0811">
    <title>Supabase Auth + Realtime | {{ config('concert.name') }}</title>
    @vite('resources/js/app.js')
    <style>
        :root {
            color-scheme: dark;
            --ink: #f5efff;
            --muted: #aaa0b9;
            --paper: #0b0811;
            --line: #33283f;
            --purple: #a968f2;
            --purple-bright: #c18bff;
            --surface: #110d19;
            --input: #171121;
        }

        * { box-sizing: border-box; }
        body {
            margin: 0;
            min-height: 100vh;
            background: radial-gradient(ellipse at 82% 4%, #241336, transparent 38%), var(--paper);
            color: var(--ink);
            font-family: "Avenir Next", Avenir, "Segoe UI", sans-serif;
        }
        a { color: var(--purple-bright); }
        .shell { width: min(100% - 40px, 980px); margin: 0 auto; padding: 34px 0 64px; }
        .topbar { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-bottom: 56px; }
        .wordmark { font-size: 13px; font-weight: 800; letter-spacing: 0.18em; }
        .wordmark span { color: var(--purple-bright); }
        .topbar a { font-size: 13px; text-decoration: none; }
        .eyebrow { margin: 0 0 14px; color: var(--purple-bright); font-size: 11px; font-weight: 750; letter-spacing: 0.16em; text-transform: uppercase; }
        h1, h2 { margin: 0; font-family: Georgia, "Times New Roman", serif; font-weight: 400; }
        h1 { max-width: 720px; font-size: clamp(42px, 7vw, 72px); line-height: 1.02; }
        h2 { font-size: 32px; }
        .lead { max-width: 650px; margin: 18px 0 34px; color: var(--muted); font-size: 15px; line-height: 1.7; }
        .panel { margin-top: 20px; border: 1px solid var(--line); border-radius: 6px; padding: clamp(22px, 4vw, 34px); background: rgb(17 13 25 / 92%); }
        .panel-heading { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 18px; margin-bottom: 24px; }
        .panel-heading p { max-width: 480px; margin: 8px 0 0; color: var(--muted); font-size: 13px; line-height: 1.6; }
        .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
        .form-grid .wide { grid-column: 1 / -1; }
        label { display: block; margin-bottom: 8px; font-size: 12px; font-weight: 700; }
        input, select {
            width: 100%;
            min-height: 48px;
            border: 1px solid #40334f;
            border-radius: 3px;
            padding: 0 13px;
            background: var(--input);
            color: var(--ink);
            font: inherit;
            font-size: 14px;
        }
        input:focus, select:focus { border-color: var(--purple-bright); outline: 3px solid rgb(169 104 242 / 20%); }
        .actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 18px; }
        button {
            min-height: 46px;
            border: 0;
            border-radius: 3px;
            padding: 0 17px;
            background: #8e4ed6;
            color: white;
            cursor: pointer;
            font: inherit;
            font-size: 13px;
            font-weight: 750;
        }
        button:hover { background: #a968f2; }
        button:disabled { cursor: not-allowed; opacity: 0.55; }
        .secondary { border: 1px solid #59476c; background: transparent; }
        .secondary:hover { background: #21172e; }
        .google-sign-in { display: inline-flex; align-items: center; gap: 10px; }
        .notice { min-height: 21px; margin: 15px 0 0; color: #d7b4ff; font-size: 13px; line-height: 1.6; }
        .notice[data-error="true"] { color: #ff8caa; }
        .account-email { color: var(--purple-bright); font-weight: 700; }
        .order-list { display: grid; gap: 12px; }
        .order { display: flex; align-items: center; justify-content: space-between; gap: 18px; border-top: 1px solid var(--line); padding: 16px 0; }
        .order h3 { margin: 0 0 6px; font-size: 14px; }
        .order p { margin: 4px 0 0; color: var(--muted); font-size: 12px; line-height: 1.5; }
        .order button { min-height: 38px; padding: 0 12px; }
        .edit-registration { margin-top: 16px; }
        .edit-registration summary { color: var(--purple-bright); cursor: pointer; font-size: 12px; font-weight: 700; }
        .edit-form { margin-top: 14px; }
        .edit-note { grid-column: 1 / -1; margin: 0; color: var(--muted); font-size: 12px; }
        .empty { color: var(--muted); font-size: 13px; }
        [hidden] { display: none !important; }
        @media (max-width: 560px) {
            .shell { width: min(100% - 28px, 980px); padding-top: 22px; }
            .topbar { margin-bottom: 42px; }
            .form-grid { grid-template-columns: 1fr; }
            .form-grid .wide { grid-column: auto; }
            .order { align-items: flex-start; }
        }
    </style>
</head>
<body>
    <main
        class="shell"
        data-supabase-app
        data-supabase-url="{{ config('services.supabase.url') }}"
        data-supabase-key="{{ config('services.supabase.publishable_key') }}"
        data-auth-redirect-url="{{ config('services.supabase.auth_redirect_url') }}"
    >
        <header class="topbar">
            <div class="wordmark">NIGHTWAVE<span> / SUPABASE</span></div>
            <a href="{{ route('registrations.create') }}">Back to ticket page</a>
        </header>

        <p class="eyebrow">Authentication · PostgreSQL · Realtime</p>
        <h1>Your ticket registrations, live.</h1>
        <p class="lead">Create an account or sign in with Supabase Auth. Registrations are stored in Supabase and kept private to your account with Row Level Security. New registrations and edits appear live in another tab signed into the same account.</p>

        <section class="panel" aria-labelledby="account-heading">
            <div class="panel-heading">
                <div>
                    <h2 id="account-heading">Your account</h2>
                    <p>Email and password are handled by Supabase Authentication.</p>
                </div>
                <div id="signed-in" hidden>
                    Signed in as <span id="account-email" class="account-email"></span>
                    <button id="sign-out-button" class="secondary" type="button">Sign out</button>
                </div>
            </div>

            <form id="auth-form">
                <div class="form-grid">
                    <div>
                        <label for="auth-email">Email address</label>
                        <input id="auth-email" type="email" autocomplete="email" required>
                    </div>
                    <div>
                        <label for="auth-password">Password</label>
                        <input id="auth-password" type="password" minlength="6" autocomplete="current-password" required>
                    </div>
                </div>
                <div class="actions">
                    <button type="submit">Sign in</button>
                    <button id="sign-up-button" class="secondary" type="button">Create account</button>
                    <button id="google-sign-in-button" class="secondary google-sign-in" type="button">
                        <svg data-google-logo aria-hidden="true" width="18" height="18" viewBox="0 0 48 48" focusable="false">
                            <path fill="#4285F4" d="M43.6 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11c-.5 2.7-2 5-4.3 6.5l7 5.4c4.1-3.8 6.4-9.4 6.4-15.9Z" />
                            <path fill="#34A853" d="M24 44c5.9 0 10.9-2 14.6-5.3l-7-5.4c-1.9 1.3-4.4 2.1-7.6 2.1-5.8 0-10.7-3.9-12.5-9.2l-7.2 5.6C8 39.5 15.4 44 24 44Z" />
                            <path fill="#FBBC05" d="M11.5 26.2a13.6 13.6 0 0 1 0-8.4L4.3 12.2a22 22 0 0 0 0 19.6l7.2-5.6Z" />
                            <path fill="#EA4335" d="M24 8.6c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 2.1 29.9 0 24 0 15.4 0 8 4.5 4.3 12.2l7.2 5.6c1.8-5.3 6.7-9.2 12.5-9.2Z" />
                        </svg>
                        <span>Continue with Google</span>
                    </button>
                </div>
            </form>
            <p id="auth-message" class="notice" role="status" aria-live="polite"></p>
            <p id="email-confirmation-notice" class="notice" role="status" aria-live="polite" hidden></p>
        </section>

        <section id="registrations-panel" class="panel" aria-labelledby="registration-heading" hidden>
            <div class="panel-heading">
                <div>
                    <h2 id="registration-heading">Book tickets</h2>
                    <p>Each record belongs to your signed-in account. New registrations and edits appear here through Supabase Realtime.</p>
                </div>
                <p id="realtime-status" class="notice" role="status" aria-live="polite"></p>
            </div>

            <form id="registration-form">
                <div class="form-grid">
                    <div>
                        <label for="buyer-name">Full name</label>
                        <input id="buyer-name" type="text" maxlength="120" autocomplete="name" required>
                    </div>
                    <div>
                        <label for="buyer-phone">WhatsApp number</label>
                        <input id="buyer-phone" type="tel" maxlength="24" autocomplete="tel" required>
                    </div>
                    <div>
                        <label for="ticket-type">Ticket type</label>
                        <select id="ticket-type" required>
                            <option value="regular">Regular · IDR 150,000</option>
                            <option value="vip">VIP · IDR 350,000</option>
                        </select>
                    </div>
                    <div>
                        <label for="ticket-quantity">Number of tickets</label>
                        <select id="ticket-quantity" required>
                            <option value="1">1 ticket</option>
                            <option value="2">2 tickets</option>
                            <option value="3">3 tickets</option>
                            <option value="4">4 tickets</option>
                        </select>
                    </div>
                </div>
                <div class="actions">
                    <button id="save-registration-button" type="submit">Save registration</button>
                </div>
            </form>
            <p id="registration-message" class="notice" role="status" aria-live="polite"></p>

            <div class="panel-heading" style="margin-top: 32px">
                <div>
                    <h2>Live registrations</h2>
                    <p>Only registrations owned by your account can be listed, edited, or removed.</p>
                </div>
            </div>
            <div id="registration-list" class="order-list" aria-live="polite"></div>
        </section>
    </main>
</body>
</html>
