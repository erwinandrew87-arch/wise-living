# Wise Living — Platform Asesmen & Pertumbuhan Diri

Aplikasi web interaktif untuk pemetaan **Gambaran Alami** (DISC 28 + Pusat Kesadaran 24), **Kemampuan yang Dimiliki** (Intelektual, Emosional, Spiritual, Pencarian Tujuan Hidup), pendampingan **Help Center**, **Goal Planner**, catatan harian, serta laporan cetak/PDF A4.

---

## Menjalankan di Komputer Lokal

Pastikan **Node.js 22+** sudah terpasang (database SQLite memakai `node:sqlite` bawaan, tanpa `npm install`).

```sh
# 1. Jalankan pengujian otomatis
node --no-warnings --test tests/system.test.mjs

# 2. Jalankan server lokal (http://localhost:3500)
node --no-warnings src/server.js

# 3. Atau jalankan server + tautan publik Cloudflare Quick Tunnel
node --no-warnings scripts/public-preview.mjs
```

Atau klik ganda `start-local.bat` / `start-public.bat` di Windows.

**Akun Demo Bawaan:**
- Peserta: `peserta` (`peserta@wiseliving.id`) / `peserta123`
- Konselor: `konselor` / `konselor123`
- Superadmin: `admin` / `wiseliving123`

---

## Alur Kolaborasi 2 Orang via GitHub

Folder `data/` dan file `.db` otomatis diabaikan oleh `.gitignore`, sehingga database lokal masing-masing developer tidak saling menimpa.

1. **Developer 1 (Inisialisasi Pertama Kali):**
   ```sh
   git init
   git branch -M main
   git add .
   git commit -m "Initial commit: Wise Living"
   git remote add origin https://github.com/USERNAME/wise-living.git
   git push -u origin main
   ```
   Lalu undang Developer 2 di GitHub: **Settings → Collaborators → Add people**.

2. **Developer 2 (Clone Pertama Kali):**
   ```sh
   git clone https://github.com/USERNAME/wise-living.git
   cd wise-living
   node --no-warnings src/server.js
   ```

3. **Alur Kerja Harian (Agar Tidak Bentrok):**
   ```sh
   # Sebelum mulai mengedit, selalu tarik perubahan terbaru:
   git pull origin main

   # Buat branch fitur sendiri (disarankan):
   git checkout -b fitur/nama-fitur

   # Setelah selesai edit & lolos tes:
   node --no-warnings --test tests/system.test.mjs
   git add .
   git commit -m "Jelaskan perubahan"
   git push -u origin fitur/nama-fitur
   ```
   Buka **Pull Request** di GitHub untuk meninjau & menggabungkan (*merge*) ke `main`.
