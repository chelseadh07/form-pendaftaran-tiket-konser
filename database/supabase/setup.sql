create table if not exists public.concert_ticket_registrations (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    name text not null check (char_length(trim(name)) between 1 and 120),
    email text not null check (char_length(trim(email)) between 3 and 160),
    phone text not null check (char_length(trim(phone)) between 1 and 24),
    ticket_type text not null check (ticket_type in ('regular', 'vip')),
    quantity smallint not null check (quantity between 1 and 4),
    total_price integer generated always as (
        quantity * case ticket_type
            when 'regular' then 150000
            when 'vip' then 350000
        end
    ) stored,
    created_at timestamptz not null default now()
);

alter table public.concert_ticket_registrations enable row level security;

revoke all on table public.concert_ticket_registrations from anon, authenticated;
grant usage on schema public to authenticated;
grant select, insert, delete on table public.concert_ticket_registrations to authenticated;
revoke update on table public.concert_ticket_registrations from anon, authenticated;
revoke update (name, phone, ticket_type, quantity)
    on table public.concert_ticket_registrations
    from anon, authenticated;
grant update (name, phone, ticket_type, quantity)
    on table public.concert_ticket_registrations
    to authenticated;

drop policy if exists "Users can read their own ticket registrations"
    on public.concert_ticket_registrations;
create policy "Users can read their own ticket registrations"
    on public.concert_ticket_registrations
    for select
    to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own ticket registrations"
    on public.concert_ticket_registrations;
create policy "Users can create their own ticket registrations"
    on public.concert_ticket_registrations
    for insert
    to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own ticket registrations"
    on public.concert_ticket_registrations;
create policy "Users can update their own ticket registrations"
    on public.concert_ticket_registrations
    for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own ticket registrations"
    on public.concert_ticket_registrations;
create policy "Users can delete their own ticket registrations"
    on public.concert_ticket_registrations
    for delete
    to authenticated
    using ((select auth.uid()) = user_id);

do $$
begin
    if not exists (
        select 1
        from pg_publication
        where pubname = 'supabase_realtime'
    ) then
        raise exception 'The supabase_realtime publication is missing from this project.';
    end if;

    if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = 'concert_ticket_registrations'
    ) then
        execute 'alter publication supabase_realtime add table public.concert_ticket_registrations';
    end if;
end
$$;
