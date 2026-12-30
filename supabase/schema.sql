-- ============================================================================
-- PEGASUS BASKETBALL ACADEMY — TANAH BUMBU ("One For All")
-- Skema Database Supabase (Postgres)
-- Proyek: https://supabase.com/dashboard/project/bwcmbwkxkbcojpnjucny
-- ============================================================================
-- Cara Menjalankan:
--   1. Di menu kiri Supabase Dashboard, klik "SQL Editor"
--   2. Klik "+ New query"
--   3. Tempel seluruh isi file ini, lalu klik tombol "Run"
--   4. Cek hasilnya di menu "Table Editor"
-- ============================================================================

-- Aktifkan ekstensi UUID jika belum aktif
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TABEL PENGATURAN KLUB (PUBLIK READ-ONLY)
-- ============================================================================
create table if not exists public.club_settings (
  id smallint primary key default 1 check (id = 1),
  club_name text not null default 'Pegasus Basketball Academy',
  region text not null default 'Tanah Bumbu',
  tagline text not null default 'One For All',
  admin_phone text not null default '6281251234567',
  admin_display_phone text not null default '+62 812-5123-4567',
  email text not null default 'pegasusbasketball.tanbu@gmail.com',
  address text not null default 'GOR Bersujud, Jl. Dharma Praja, Gunung Tinggi, Kec. Batulicin, Kab. Tanah Bumbu, Kalimantan Selatan',
  office_hours text not null default 'Senin – Minggu, 15.00 – 21.00 WITA',
  social_instagram text not null default '',
  social_facebook text not null default '',
  social_youtube text not null default '',
  social_tiktok text not null default '',
  social_whatsapp text not null default '',
  google_drive_folder_url text not null default '',
  google_drive_folder_id text not null default '',
  event_reg_visible boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 2. TABEL AKUN ADMIN (PRIVAT — HANYA DIAKSES BACKEND / SERVICE ROLE)
-- ============================================================================
create table if not exists public.admin_accounts (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  display_name text not null default 'Admin Pegasus Tanbu',
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 3. TABEL PROGRAM & JADWAL KELOMPOK UMUR (PUBLIK READ-ONLY)
-- ============================================================================
create table if not exists public.programs (
  id text primary key,
  code text not null,
  name text not null,
  age_range text not null,
  days text not null,
  time text not null,
  location text not null,
  coach text not null,
  focus text not null default '',
  quota text not null default '20 Atlet',
  level text not null default 'Dasar',
  color text not null default '#1565C0',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 4. TABEL PESERTA / ATLET REGISTRASI (PRIVAT — DATA PRIBADI & KTA DIGITAL)
-- ============================================================================
create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  no_kta text not null unique check (no_kta like 'PBA%'),
  username text not null unique,
  password_hash text not null, -- password awal default: PBA123 (di-hash oleh backend)
  full_name text not null,
  nickname text not null,
  birth_place text not null,
  birth_date date not null,
  age_group text not null,
  phone text not null,
  doc_type text not null check (doc_type in ('KIA', 'Kartu Pelajar', 'Kartu Keluarga')),
  doc_file_name text not null default '',
  doc_path text not null default '',
  status text not null default 'Aktif' check (status in ('Aktif', 'Menunggu Verifikasi', 'Nonaktif')),
  registered_at timestamptz not null default now()
);

create index if not exists idx_participants_age_group on public.participants (age_group);
create index if not exists idx_participants_registered_at on public.participants (registered_at desc);

-- ============================================================================
-- 5. TABEL PRESENSI KEHADIRAN (PRIVAT)
-- ============================================================================
create table if not exists public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  session_date date not null,
  age_group text not null default 'Semua',
  session_name text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_attendance_sessions_date on public.attendance_sessions (session_date desc);

create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.attendance_sessions (id) on delete cascade,
  participant_id uuid not null references public.participants (id) on delete cascade,
  status text not null check (status in ('Hadir', 'Izin', 'Sakit', 'Alpha')),
  created_at timestamptz not null default now(),
  unique (session_id, participant_id)
);

create index if not exists idx_attendance_records_session on public.attendance_records (session_id);
create index if not exists idx_attendance_records_participant on public.attendance_records (participant_id);

-- ============================================================================
-- 6. TABEL NILAI SEMESTER / RAPOR CAPAIAN (PRIVAT)
-- ============================================================================
create table if not exists public.grades (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants (id) on delete cascade,
  semester text not null,
  dribbling integer not null check (dribbling between 0 and 100),
  passing integer not null check (passing between 0 and 100),
  shooting integer not null check (shooting between 0 and 100),
  defense integer not null check (defense between 0 and 100),
  fisik integer not null check (fisik between 0 and 100),
  disiplin integer not null check (disiplin between 0 and 100),
  catatan_pelatih text not null default '',
  updated_at timestamptz not null default now(),
  unique (participant_id, semester)
);

create index if not exists idx_grades_participant on public.grades (participant_id);

-- ============================================================================
-- 7. TABEL EVENT & PRESTASI BERANDA (PUBLIK READ-ONLY)
-- ============================================================================
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('Prestasi', 'Event')),
  event_date date not null,
  location text not null default '',
  result_badge text not null default '',
  description text not null default '',
  image_url text not null default '/assets/event-championship.jpg',
  show_on_home boolean not null default true,
  featured_slide boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_events_home_date on public.events (show_on_home, event_date desc);

-- ============================================================================
-- 8. TABEL ALBUM DOKUMENTASI GOOGLE DRIVE (PUBLIK READ-ONLY)
-- ============================================================================
create table if not exists public.drive_albums (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  album_date date not null,
  category text not null default 'Dokumentasi',
  item_count text not null default '',
  drive_url text not null,
  cover_url text not null default '/assets/event-training.jpg',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 9. TABEL KONFIGURASI & PENDAFTARAN EVENT (MENU HIDE / UNHIDE)
-- ============================================================================
create table if not exists public.event_reg_config (
  id smallint primary key default 1 check (id = 1),
  event_name text not null default 'Pegasus Cup Tanah Bumbu 2027',
  event_date date not null default '2027-02-15',
  location text not null default 'GOR Bersujud, Batulicin, Tanah Bumbu',
  fee text not null default 'Rp 250.000 / Tim (atau sesuai kategori)',
  description text not null default 'Daftarkan tim atau atlet Anda secara online untuk mengikuti turnamen resmi Pegasus Basketball Academy Tanah Bumbu.',
  categories text[] not null default array[
    'KU-10 (Mini)', 'KU-12 (SD)', 'KU-14 (SMP)', 'KU-16 (SMA)', 'KU-18 (Pelajar)', '3x3 Basketball'
  ],
  updated_at timestamptz not null default now()
);

create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code like 'EVT%'),
  event_name text not null,
  team_or_name text not null,
  category text not null,
  school_or_club text not null default '',
  contact_person text not null,
  phone text not null,
  player_count integer not null default 1 check (player_count >= 1),
  notes text not null default '',
  doc_file_name text not null default '',
  doc_path text not null default '',
  registered_at timestamptz not null default now()
);

create index if not exists idx_event_registrations_date on public.event_registrations (registered_at desc);

-- ============================================================================
-- 10. ROW LEVEL SECURITY (RLS) — WAJIB DI SUPABASE
-- ============================================================================
-- Aktifkan RLS pada SELURUH tabel di schema public
alter table public.club_settings enable row level security;
alter table public.admin_accounts enable row level security;
alter table public.programs enable row level security;
alter table public.participants enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.attendance_records enable row level security;
alter table public.grades enable row level security;
alter table public.events enable row level security;
alter table public.drive_albums enable row level security;
alter table public.event_reg_config enable row level security;
alter table public.event_registrations enable row level security;

-- Kebijakan BACA PUBLIK hanya untuk data non-sensitif yang tampil di website
drop policy if exists "Public read club settings" on public.club_settings;
create policy "Public read club settings" on public.club_settings
  for select to anon, authenticated using (true);

drop policy if exists "Public read programs" on public.programs;
create policy "Public read programs" on public.programs
  for select to anon, authenticated using (true);

drop policy if exists "Public read visible events" on public.events;
create policy "Public read visible events" on public.events
  for select to anon, authenticated using (show_on_home = true);

drop policy if exists "Public read drive albums" on public.drive_albums;
create policy "Public read drive albums" on public.drive_albums
  for select to anon, authenticated using (true);

drop policy if exists "Public read event reg config" on public.event_reg_config;
create policy "Public read event reg config" on public.event_reg_config
  for select to anon, authenticated using (true);

-- Tabel sensitif (admin_accounts, participants, attendance_sessions,
-- attendance_records, grades, event_registrations) SENGAJA TIDAK diberi
-- policy anon/authenticated sehingga hanya bisa diakses lewat backend server
-- menggunakan Secret / Service Role key (tidak terekspos ke publik).

-- ============================================================================
-- 11. STORAGE BUCKETS (Untuk Dokumen KIA/KK & Poster Event)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('event-posters', 'event-posters', true)
on conflict (id) do nothing;

-- ============================================================================
-- 12. DATA AWAL (SEED DATA) — PEGASUS BASKETBALL ACADEMY TANAH BUMBU
-- ============================================================================
insert into public.club_settings (
  id, club_name, region, tagline, admin_phone, admin_display_phone, email,
  address, office_hours, social_instagram, social_facebook, social_youtube,
  social_tiktok, social_whatsapp, google_drive_folder_url, google_drive_folder_id,
  event_reg_visible
) values (
  1,
  'Pegasus Basketball Academy',
  'Tanah Bumbu',
  'One For All',
  '6281251234567',
  '+62 812-5123-4567',
  'pegasusbasketball.tanbu@gmail.com',
  'GOR Bersujud, Jl. Dharma Praja, Gunung Tinggi, Kec. Batulicin, Kab. Tanah Bumbu, Kalimantan Selatan',
  'Senin – Minggu, 15.00 – 21.00 WITA',
  'https://instagram.com/pegasusbasketball.tanbu',
  'https://facebook.com/pegasusbasketball.tanbu',
  'https://youtube.com/@pegasusbasketballtanbu',
  'https://tiktok.com/@pegasusbasketball.tanbu',
  'https://wa.me/6281251234567',
  'https://drive.google.com/drive/folders/MASUKKAN_ID_FOLDER_DRIVE_PEGASUS',
  '',
  true
) on conflict (id) do nothing;

insert into public.event_reg_config (id) values (1)
on conflict (id) do nothing;

insert into public.programs (id, code, name, age_range, days, time, location, coach, focus, quota, level, color, sort_order) values
  ('prog-u8',  'U-8 / U-10', 'Pegasus Grassroots',        'Usia 6 – 10 Tahun',  'Sabtu & Minggu',               '08.00 – 09.30 WITA', 'GOR Bersujud Batulicin (Court B)',     'Coach Arya & Coach Dinda', 'Pengenalan bola, koordinasi motorik, dribble dasar, fun games & sportivitas.', '24 Atlet', 'Pemula',          '#1565C0', 1),
  ('prog-u12', 'U-12',       'Pegasus Junior Mini',       'Usia 11 – 12 Tahun', 'Rabu & Sabtu',                 '16.00 – 17.30 WITA', 'GOR Bersujud Batulicin (Court A)',     'Coach Hendra Pratama',     'Fundamental passing, layup dua arah, shooting form, basic footwork & kerjasama tim.', '24 Atlet', 'Dasar – Menengah','#0D47A1', 2),
  ('prog-u14', 'U-14',       'Pegasus Cadet Development', 'Usia 13 – 14 Tahun', 'Selasa, Kamis & Sabtu',        '16.00 – 18.00 WITA', 'GOR Bersujud Batulicin (Court A)',     'Coach Rizal Wijaya',       'Man-to-man defense, fast break, ball handling lanjutan, akurasi jump shot & IQ basket.', '20 Atlet', 'Menengah',        '#C61D23', 3),
  ('prog-u16', 'U-16',       'Pegasus Youth Competitive', 'Usia 15 – 16 Tahun', 'Senin, Rabu & Jumat',          '16.30 – 18.30 WITA', 'Lapangan Indoor Simpang Empat',        'Coach Bagus Santoso',      'Sistem serangan tim, pick & roll, zone/press defense, strength & conditioning.', '20 Atlet', 'Kompetitif',      '#B71C1C', 4),
  ('prog-u18', 'U-18',       'Pegasus Elite Performance', 'Usia 17 – 18 Tahun', 'Senin, Rabu, Jumat & Minggu',  '19.00 – 21.00 WITA', 'GOR Bersujud Batulicin (Main Court)',  'Head Coach Fajar Maulana', 'Persiapan Kejurprov/DBL/Popda, taktik pertandingan, leadership & video analysis.', '18 Atlet', 'Elit / Prestasi', '#D97706', 5)
on conflict (id) do nothing;

insert into public.events (title, category, event_date, location, result_badge, description, image_url, show_on_home, featured_slide) values
  ('Juara 1 Bupati Cup Tanah Bumbu 2026', 'Prestasi', '2026-11-22', 'GOR Bersujud, Tanah Bumbu', 'JUARA 1 U-16', 'Tim Pegasus Basketball Academy Tanah Bumbu berhasil meraih gelar Juara 1 pada ajang Bupati Cup 2026 setelah menampilkan permainan cepat, disiplin pertahanan, dan semangat One For All sejak babak penyisihan hingga final.', '/assets/event-championship.jpg', true, true),
  ('Pegasus Youth Basketball Camp 2026', 'Event', '2026-12-10', 'GOR Bersujud Batulicin', 'TRAINING CAMP', 'Program camp intensif tiga hari bersama jajaran pelatih Pegasus untuk mengasah fundamental ball handling, shooting mechanics, ketahanan fisik, serta membangun mental juara bagi atlet kelompok umur U-10 hingga U-18.', '/assets/event-training.jpg', true, true),
  ('Friendly Match Series: Tanbu vs Kotabaru', 'Event', '2026-10-18', 'Lapangan Indoor Simpang Empat', 'SPARRING RESMI', 'Pertandingan persahabatan lintas kabupaten untuk menambah jam terbang bertanding seluruh kategori umur Pegasus Basketball Academy serta mempererat silaturahmi antar komunitas basket Kalimantan Selatan.', '/assets/event-match.jpg', true, true);

insert into public.drive_albums (title, album_date, category, item_count, drive_url, cover_url, sort_order) values
  ('Dokumentasi Latihan Rutin & Drill 2026', '2026-12-10', 'Latihan', '48 Foto', 'https://drive.google.com/drive/folders/', '/assets/event-training.jpg', 1),
  ('Turnamen Bupati Cup Tanah Bumbu 2026', '2026-11-22', 'Turnamen', '126 Foto & Video', 'https://drive.google.com/drive/folders/', '/assets/event-championship.jpg', 2),
  ('Sparring & Friendly Match Antar Akademi', '2026-10-18', 'Match', '74 Foto', 'https://drive.google.com/drive/folders/', '/assets/event-match.jpg', 3);

-- Data awal admin (hash password dengan pgcrypto bcrypt; password default: admin123)
insert into public.admin_accounts (username, password_hash, display_name)
values ('admin', crypt('admin123', gen_salt('bf')), 'Admin Pegasus Tanbu')
on conflict (username) do nothing;

-- Data awal peserta demo (password awal: PBA123, di-hash bcrypt)
insert into public.participants (no_kta, username, password_hash, full_name, nickname, birth_place, birth_date, age_group, phone, doc_type, doc_file_name, status) values
  ('PBA842719', 'rafi2841',  crypt('PBA123', gen_salt('bf')), 'Muhammad Rafi Pratama', 'Rafi',  'Batulicin',     '2012-04-14', 'U-14', '081251001122', 'Kartu Pelajar',  'sample-kartu-pelajar.txt', 'Aktif'),
  ('PBA593024', 'nadia5912', crypt('PBA123', gen_salt('bf')), 'Nadia Aulia Putri',     'Nadia', 'Simpang Empat', '2011-09-02', 'U-16', '081348223344', 'KIA',            'sample-kia.txt',           'Aktif'),
  ('PBA317658', 'bima7304',  crypt('PBA123', gen_salt('bf')), 'Bima Sakti Kurniawan',  'Bima',  'Pagatan',       '2014-01-21', 'U-12', '085245667788', 'Kartu Keluarga', 'sample-kk.txt',            'Aktif'),
  ('PBA964105', 'salsa4168', crypt('PBA123', gen_salt('bf')), 'Salsabila Ramadhani',   'Salsa', 'Kotabaru',      '2009-11-19', 'U-18', '082154998877', 'Kartu Pelajar',  'sample-pelajar.txt',       'Aktif')
on conflict (no_kta) do nothing;

-- Catatan:
-- Nilai awal Rapor Semester & Presensi contoh bisa Anda tambahkan melalui
-- Table Editor atau langsung dari menu Admin setelah backend dihubungkan.
