# Web Kelas Kampus Kuliah Mandiri

Portal materi perkuliahan berbasis Next.js, Vercel, Supabase Auth, dan Supabase Postgres.

## Jalankan lokal

1. Buat proyek Supabase, lalu jalankan file migration di `supabase/migrations/` secara berurutan melalui Supabase SQL Editor:
   `20261215000000_initial_schema.sql`, lalu `20261216000000_student_access.sql`.
2. Salin `.env.example` menjadi `.env.local`.
3. Isi URL proyek dan anon/publishable key dari Supabase Project Settings → API Keys.
4. Pasang dependensi dan jalankan aplikasi:

   ```sh
   npm install
   npm run dev
   ```

5. Buka `http://localhost:3000`. Halaman admin ada di `http://localhost:3000/admin`.

## Aktifkan akun admin

1. Buat akun melalui Supabase Dashboard → Authentication → Users.
2. Salin UUID akun tersebut.
3. Jalankan di Supabase SQL Editor, ganti UUID dengan ID akun:

   ```sql
   insert into public.profiles (id, role)
   values ('UUID-AKUN-ADMIN', 'admin')
   on conflict (id) do update set role = 'admin';
   ```

Admin masuk dengan email dan kata sandi akun Supabase tersebut. Peran admin diperiksa di server, dan kebijakan Row Level Security membatasi perubahan database hanya untuk admin.

## Akun mahasiswa

1. Tambahkan `SUPABASE_SERVICE_ROLE_KEY` sebagai environment variable server (misalnya `.env.local` untuk pengembangan). Ambil key dari Supabase Project Settings → API Keys. Key ini hanya dipakai server untuk Admin API dan tidak boleh memakai awalan `NEXT_PUBLIC_` atau dikirim ke browser.
2. Masuk ke `/admin`, lalu buat akun mahasiswa memakai email dan kata sandi awal. Pendaftaran mandiri mahasiswa tidak tersedia.
3. Berikan email dan kata sandi kepada mahasiswa agar dapat masuk di `/login`.
4. Admin dapat menonaktifkan atau mengaktifkan kembali akun dari daftar akun mahasiswa. Akun nonaktif tidak dapat masuk atau membaca data portal.

Konfigurasikan `SUPABASE_SERVICE_ROLE_KEY` juga di environment server deployment sebelum menggunakan pengelolaan akun. Tabel program dan pertemuan hanya dapat dibaca oleh akun terautentikasi yang aktif.

## Deploy ke Vercel

1. Push proyek ke GitHub dan import repository itu di Vercel; framework akan terdeteksi sebagai Next.js.
2. Tambahkan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` di Project Settings → Environment Variables.
3. Redeploy aplikasi.
4. Tambahkan domain Vercel di Supabase Authentication → URL Configuration → Redirect URLs.

Tabel program studi dan pertemuan contoh akan terisi dari migration. Di `/admin`, admin dapat menambahkan program studi, memperbarui tautan, judul, keterangan, dan nomor pertemuan, serta menambah atau menghapus pertemuan.
