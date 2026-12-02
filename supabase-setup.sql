-- Ejecuta este SQL en Supabase > SQL Editor > New query
create table if not exists public.swim_plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.swim_plans enable row level security;
drop policy if exists "Users can read their own swim plan" on public.swim_plans;
drop policy if exists "Users can insert their own swim plan" on public.swim_plans;
drop policy if exists "Users can update their own swim plan" on public.swim_plans;
create policy "Users can read their own swim plan" on public.swim_plans for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert their own swim plan" on public.swim_plans for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update their own swim plan" on public.swim_plans for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- Realtime: en Table Editor > swim_plans > enable Realtime, si no estuviera activo.
