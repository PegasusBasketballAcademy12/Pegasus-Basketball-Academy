-- ============================================================================
-- PEGASUS BASKETBALL ACADEMY — MIGRASI V3 (KOLOM NIK UNIK)
-- Jalankan di Supabase Dashboard → SQL Editor → "+ New query" → Run
-- ============================================================================

alter table public.participants
  add column if not exists nik text default '';

-- Index unik parsial: setiap NIK yang terisi tidak boleh dipakai dua kali
create unique index if not exists idx_participants_nik_unique
  on public.participants (nik)
  where nik is not null and nik <> '';

-- Refresh schema cache PostgREST
notify pgrst, 'reload schema';
