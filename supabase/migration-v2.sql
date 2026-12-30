-- ============================================================================
-- PEGASUS BASKETBALL ACADEMY — MIGRASI V2
-- Jalankan di Supabase Dashboard → SQL Editor → "+ New query" → Run
-- ============================================================================

-- 1. Tambah kolom hide/unhide media sosial pada club_settings
alter table public.club_settings
  add column if not exists social_visible boolean not null default true;

-- Update kontak Admin WA & Email resmi terbaru
update public.club_settings
set
  admin_phone = '6281258482194',
  admin_display_phone = '081258482194',
  social_whatsapp = 'https://wa.me/6281258482194',
  email = 'academypegasus9@gmail.com',
  updated_at = now()
where id = 1;

-- 2. Tambah kolom foto peserta (opsional) pada participants
alter table public.participants
  add column if not exists photo_file_name text not null default '',
  add column if not exists photo_path text not null default '';

-- 3. Sesuaikan tabel grades dengan format Rapor Capaian terbaru
alter table public.grades
  add column if not exists tahun text not null default '2026/2027',
  add column if not exists gerak_dasar text not null default 'Baik',
  add column if not exists fundamental text not null default 'Baik',
  add column if not exists psikologis text not null default 'Baik',
  add column if not exists fisik_label text not null default 'Baik',
  add column if not exists deskripsi_capaian text not null default '',
  add column if not exists tanggal_rapor text not null default 'Tanah Bumbu, 12 Desember 2026',
  add column if not exists head_coach text not null default 'Sofyan Noor';

-- Izinkan kolom angka lama bernilai default 0 agar tidak wajib diisi
alter table public.grades
  alter column dribbling set default 0,
  alter column passing set default 0,
  alter column shooting set default 0,
  alter column defense set default 0,
  alter column fisik set default 0,
  alter column disiplin set default 0;

-- 4. Update nilai contoh yang sudah ada agar rapi sesuai format baru
update public.grades
set
  semester = '1',
  tahun = '2026/2027',
  gerak_dasar = 'Sangat Baik',
  fundamental = 'Baik',
  psikologis = 'Baik',
  fisik_label = 'Sangat Baik',
  deskripsi_capaian = 'Menunjukkan Capaian yang Dominan Pada: Gerak dasar sudah berkembang sangat baik; kondisi dan kemampuan fisik sangat baik. Terus berlatih secara konsisten pada aspek fundamental, psikologis agar kemampuan semakin matang.',
  tanggal_rapor = 'Tanah Bumbu, 12 Desember 2026',
  head_coach = 'Sofyan Noor'
where coalesce(deskripsi_capaian, '') = '';

-- 5. Ganti jadwal Program Kami sesuai jadwal latihan resmi terbaru
delete from public.programs;

insert into public.programs (id, code, name, age_range, days, time, location, coach, focus, quota, level, color, sort_order) values
  ('prog-senin',  'KU 16 & KU 18', 'Latihan Senin Malam',      'Usia 15 – 18 Tahun', 'Senin',        '20.00 WITA',            'Lapangan Semi Indoor Hutan Kota', 'Coach Pegasus Tanah Bumbu', 'Penguatan fisik, sistem permainan tim, shooting & defense kompetitif.', 'Terbuka', 'Kompetitif',      '#C61D23', 1),
  ('prog-selasa', 'KU 8 – KU 16',  'Latihan Selasa Sore',      'Usia 6 – 16 Tahun',  'Selasa',       '16.00 WITA',            'Lapangan Bima Sakti Kodeko',      'Coach Pegasus Tanah Bumbu', 'Gerak dasar, dribbling, passing, koordinasi & fundamental bola basket.', 'Terbuka', 'Pembinaan',       '#1565C0', 2),
  ('prog-rabu',   'KU 16 & KU 18', 'Latihan Rabu Sore',        'Usia 15 – 18 Tahun', 'Rabu',         '16.00 WITA',            'Lapangan Bima Sakti Kodeko',      'Coach Pegasus Tanah Bumbu', 'Taktik menyerang & bertahan, transisi cepat serta evaluasi permainan.', 'Terbuka', 'Kompetitif',      '#B71C1C', 3),
  ('prog-sabtu',  'KU 8 – KU 16',  'Latihan Sabtu Sore',       'Usia 6 – 16 Tahun',  'Sabtu',        '15.00 – 18.00 WITA',    'Lapangan Semi Indoor Hutan Kota', 'Coach Pegasus Tanah Bumbu', 'Drill intensif fundamental, layup, shooting mechanics & mini game.', 'Terbuka', 'Pembinaan',       '#0D47A1', 4),
  ('prog-malmin', 'SELURUH KU',    'Fun Game Malam Minggu',    'Semua Kelompok Umur','Malam Minggu', '19.30 WITA',            'Lapangan Bima Sakti Kodeko',      'Tim Pelatih Pegasus',       'Fun game & scrimmage lintas kelompok umur untuk membangun kekompakan One For All.', 'Terbuka', 'Fun Game',        '#D97706', 5),
  ('prog-minggu', 'KU 8 – KU 16',  'Latihan Minggu Sore',      'Usia 6 – 16 Tahun',  'Minggu',       '15.00 – 18.00 WITA',    'Lapangan Semi Indoor Hutan Kota', 'Coach Pegasus Tanah Bumbu', 'Latihan kombinasi teknik dasar, kebugaran fisik & sportivitas tim.', 'Terbuka', 'Pembinaan',       '#1552A8', 6);

-- Pastikan bucket event-posters bisa menyimpan foto profil peserta (opsional publik untuk KTA)
insert into storage.buckets (id, name, public)
values ('participant-photos', 'participant-photos', true)
on conflict (id) do nothing;

-- Refresh schema cache PostgREST
notify pgrst, 'reload schema';
