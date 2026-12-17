-- Admin-managed auth approvals for LottoLens
-- Run in Supabase SQL editor.

create table if not exists public.app_admins (
  email text primary key,
  created_at timestamptz not null default now()
);

create table if not exists public.approved_emails (
  email text primary key,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);

alter table public.app_admins enable row level security;
alter table public.approved_emails enable row level security;

create or replace function public.is_lottolens_admin()
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.app_admins a
    where lower(a.email) = lower(coalesce(auth.jwt()->>'email', ''))
  );
$$;

drop policy if exists "app_admins_select_self" on public.app_admins;
create policy "app_admins_select_self"
on public.app_admins
for select
to authenticated
using (lower(email) = lower(coalesce(auth.jwt()->>'email', '')));

drop policy if exists "approved_emails_select_all" on public.approved_emails;
create policy "approved_emails_select_all"
on public.approved_emails
for select
to anon, authenticated
using (true);

drop policy if exists "approved_emails_insert_admin_only" on public.approved_emails;
create policy "approved_emails_insert_admin_only"
on public.approved_emails
for insert
to authenticated
with check (public.is_lottolens_admin());

drop policy if exists "approved_emails_update_admin_only" on public.approved_emails;
create policy "approved_emails_update_admin_only"
on public.approved_emails
for update
to authenticated
using (public.is_lottolens_admin())
with check (public.is_lottolens_admin());

drop policy if exists "approved_emails_delete_admin_only" on public.approved_emails;
create policy "approved_emails_delete_admin_only"
on public.approved_emails
for delete
to authenticated
using (public.is_lottolens_admin());

insert into public.app_admins (email)
values ('jupiterthunder1996@gmail.com')
on conflict (email) do nothing;
