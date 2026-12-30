# Panduan Deploy Pegasus Basketball Academy ke GitHub + Vercel

Proyek ini sudah disiapkan **tanpa dependensi npm (`zero dependencies`)** sehingga proses deploy ke Vercel sangat cepat dan ringan.

## 1. Pastikan Migrasi Supabase V2 Sudah Dijalankan
Di **Supabase Dashboard → SQL Editor**:
1. Jalankan [schema.sql](supabase/schema.sql) (sudah dilakukan).
2. Jalankan [grant-permissions.sql](supabase/grant-permissions.sql) (sudah dilakukan).
3. Jalankan [migration-v2.sql](supabase/migration-v2.sql) agar kolom **Foto Peserta**, **Hide/Unhide Media Sosial**, format **Rapor Capaian terbaru**, dan bucket `participant-photos` aktif.

## 2. Upload Kode ke GitHub
> **PENTING:** File `.env` **TIDAK BOLEH** ikut ter-upload ke GitHub. File `.gitignore` sudah otomatis memblokirnya.

1. Buat akun di [github.com](https://github.com) lalu klik **New Repository** (contoh nama: `pegasus-basketball-academy`).
2. Gunakan **GitHub Desktop** (paling mudah untuk Windows tanpa terminal) atau **Git for Windows**:
   - Pilih folder `d:\PEGASUS\WEB PEGASUS`
   - Commit semua file (pastikan **tidak ada** file `.env` di daftar file yang di-commit)
   - Klik **Push origin** ke GitHub.

## 3. Deploy ke Vercel (Gratis & HTTPS Otomatis)
1. Buka [vercel.com](https://vercel.com) → login dengan akun **GitHub**.
2. Klik **Add New → Project** → pilih repository `pegasus-basketball-academy`.
3. Biarkan pengaturan build default (**Framework Preset: Other**, **Output Directory: `public`**).
4. Buka bagian **Environment Variables**, lalu tambahkan:
   - `SUPABASE_URL` = `https://bwcmbwkxkbcojpnjucny.supabase.co`
   - `SUPABASE_SECRET_KEY` = *(Secret API Key Supabase Anda — disarankan gunakan key baru hasil rotate dari Supabase `Project Settings → API Keys`)*
   - *(Opsional)* `SESSION_SECRET` = *(string acak panjang untuk menandatangani token login)*
5. Klik **Deploy** → tunggu sekitar 15–30 detik → selesai! Website Anda langsung live dengan link HTTPS (`https://pegasus-basketball-academy.vercel.app`).

## 4. Uji Setelah Live
- Buka Beranda, Program Kami (6 jadwal terbaru), Galeri, Tentang Kami (`academypegasus9@gmail.com` & WA `081258482194`).
- Login Admin (`admin` / `admin123`), uji **Hide/Unhide Pendaftaran Event**, **Hide/Unhide Media Sosial**, **Buat Flyer PNG Portrait**, **Export Excel**, dan **Unduh Rapor Capaian PDF**.
- Login Peserta (`rafi2841` / `PBA123`), uji **KTA Digital** & **Unduh Rapor PDF**.
