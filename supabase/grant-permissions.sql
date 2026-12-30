-- ============================================================================
-- PEGASUS BASKETBALL ACADEMY — IZIN AKSES DATA API (GRANTS) & HELPER BCRYPT
-- Jalankan file ini di Supabase Dashboard → SQL Editor → "+ New query" → Run
-- ============================================================================

-- 1. Pastikan schema public bisa diakses
grant usage on schema public to service_role, anon, authenticated;

-- 2. Beri akses penuh CRUD kepada service_role (khusus backend server.ps1)
grant select, insert, update, delete on table public.club_settings to service_role;
grant select, insert, update, delete on table public.admin_accounts to service_role;
grant select, insert, update, delete on table public.programs to service_role;
grant select, insert, update, delete on table public.participants to service_role;
grant select, insert, update, delete on table public.attendance_sessions to service_role;
grant select, insert, update, delete on table public.attendance_records to service_role;
grant select, insert, update, delete on table public.grades to service_role;
grant select, insert, update, delete on table public.events to service_role;
grant select, insert, update, delete on table public.drive_albums to service_role;
grant select, insert, update, delete on table public.event_reg_config to service_role;
grant select, insert, update, delete on table public.event_registrations to service_role;

-- 3. Beri akses BACA saja (read-only) untuk tabel publik non-sensitif (dilindungi RLS)
grant select on table public.club_settings to anon, authenticated;
grant select on table public.programs to anon, authenticated;
grant select on table public.events to anon, authenticated;
grant select on table public.drive_albums to anon, authenticated;
grant select on table public.event_reg_config to anon, authenticated;

-- 4. Helper bcrypt untuk verifikasi & hash password (SECURITY INVOKER, khusus service_role)
create or replace function public.hash_password(plain_text text)
returns text
language sql
security invoker
set search_path = public, extensions
as $$
  select crypt(plain_text, gen_salt('bf'));
$$;

create or replace function public.verify_password(plain_text text, stored_hash text)
returns boolean
language sql
security invoker
set search_path = public, extensions
as $$
  select stored_hash = crypt(plain_text, stored_hash);
$$;

revoke all on function public.hash_password(text) from public, anon, authenticated;
revoke all on function public.verify_password(text, text) from public, anon, authenticated;
grant execute on function public.hash_password(text) to service_role;
grant execute on function public.verify_password(text, text) to service_role;
