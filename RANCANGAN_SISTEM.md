# Rancangan Sistem & Desain UI/UX — Wise Living v2

Dokumen ini merangkum analisis sistem asal **Wise Living (`innerspace` v24)** serta rancangan arsitektur teknis dan desain antarmuka (**UI/UX Design**) untuk **Wise Living v2**.

---

## 1. Analisis Sistem Asal (`Wise_Living`)

Berdasarkan audit source code pada folder `Wise_Living`:
- **Arsitektur Asal**: Cloudflare Worker tunggal hasil bundling (`dist/server/index.js`) dengan 1 file UI monolitik (`worker/page.html`, 783 baris) dan database D1/SQLite (`db/schema.ts` + runtime `CREATE TABLE IF NOT EXISTS`).
- **Fitur Inti yang Sudah Ada**:
  1. **Autentikasi & RBAC**: Login username/email + password (PBKDF2-SHA256 100.000 iterasi, session token SHA-256), lupa password (permintaan reset ke admin), ganti password, arsip/pulihkan akun, dan 3 peran (`superadmin`, `admin`/konselor, `participant`).
  2. **4 Asesmen Aktif + 2 Modul Terencana**:
     - **LOC-IPC v2** (*Tes Kesadaran*): 24 pernyataan skala 1–4, menghasilkan dimensi **I (Internal)**, **P (Powerful Others)**, **C (Chance)** + kompatibilitas riwayat `loc-legacy-v1`.
     - **Tes IQ Kognitif**: 32 soal dalam 3 subtes ber-timer (Verbal 10m, Numerik 15m, Logika/Spasial 20m) dan konversi rentang.
     - **Tes EQ (Model Daniel Goleman)**: 20 pernyataan (5 pilar: Kesadaran Diri, Pengelolaan Diri, Motivasi, Empati, Keterampilan Sosial).
     - **DASS-21 Adaptasi**: 21 pernyataan (Depresi, Kecemasan, Stres × 2) dengan kategori Normal hingga Sangat Parah.
     - **DNA/Pola Belajar/Perilaku** & **SQ (Pencarian Tujuan Hidup)**: masih berstatus *"sedang disiapkan"*.
  3. **Perjalanan Pertumbuhan 6 Tahap (*My Journey*)**: Kenali Diri, Tumbuh Bersama (Help Center), Capai Tujuan (Goal Planner), Langkah Harian (Daily Check-in & Jurnal), Evaluasi Diri (7 Hari & Catatan Konselor), dan Rencana Hidup (1–12 bulan).
  4. **Laporan & Ekspor**: Cetak A4, unduh PDF berbasis Canvas, dan rangkuman opsional OpenAI (`OPENAI_API_KEY`).
- **Keterbatasan Sistem Asal yang Diperbaiki di v2**:
  1. **UI Monolitik dalam `<dialog>`**: Seluruh dashboard, tes, laporan, dan admin dibuka di dalam elemen `<dialog id="modal">`, serta CSS ditumpuk dari beberapa iterasi tema sehingga kurang konsisten.
  2. **Database Dev In-Memory**: `scripts/dev.mjs` memakai `:memory:`, sehingga semua data uji coba hilang setiap kali server dimulai ulang.
  3. **Ketergantungan Header Hosting Asal**: Identitas superadmin mengandalkan header `oai-authenticated-user-*` dari hosting asal.
  4. **Visualisasi & Soal Spasial Terbatas**: Grafik hanya memakai `<progress>` standar HTML, soal spasial IQ #29–#32 hanya memakai karakter teks (`┌`, `○ – ● – □ – [?]`), dan konfirmasi masih memakai `window.confirm()`.

---

## 2. Arsitektur Sistem Wise Living v2

### 2.1 Struktur Modular
```text
wise-living-v2/
├── src/
│   ├── server.js        # HTTP server, static router, & REST API controller
│   ├── db.js            # SQLite persisten (node:sqlite) + skema & seeder uji coba
│   ├── auth.js          # PBKDF2 auth, session cookie adaptif (HTTP/HTTPS), rate limiter, RBAC
│   ├── scoring.js       # Mesin skoring murni & tervalidasi (LOC, IQ, EQ, DASS-21)
│   └── items.js         # Bank soal terstruktur & metadata 6 modul asesmen
├── public/
│   ├── index.html       # Kerangka SPA penuh (tanpa dialog penuh layar)
│   ├── styles.css       # Design System "Luminous Serenity & Spectrum Clarity"
│   ├── assets/          # Logo Wise Living
│   └── js/
│       ├── app.js       # State manager, router, views (Landing, Dashboard, Tes, Journey, Admin)
│       ├── charts.js    # Visualisasi SVG animasi (Radar EQ, Kompas LOC, Sparkline Mood, Spasial IQ)
│       ├── hero-canvas.js # Animasi konstelasi partikel & Breathing Anchor
│       └── pdf.js       # Generator PDF 1.4 multi-halaman zero-dependency + cetak A4
├── scripts/
│   └── public-preview.mjs # Peluncur server lokal + Cloudflare Quick Tunnel (HTTPS publik)
├── tests/
│   └── system.test.mjs  # Pengujian otomatis skoring, isolasi user, RBAC, & alur journey
└── data/
    └── wise-living.db   # Penyimpanan SQLite persisten lokal
```

### 2.2 Model Data (Entitas Utama SQLite)
- **`participants`** (`email` PK, `name`, `active`, `modules` JSON, `created`)
- **`participant_roles`** (`email` PK, `role`: `participant` | `admin` | `superadmin`)
- **`credentials`** (`email` PK, `username` UNIQUE, `salt`, `hash`, `revision`)
- **`sessions`** (`token` PK, `email`, `revision`, `expires`), **`auth_limits`**, **`recovery_requests`**, **`archived_accounts`**
- **`test_results`** (`email`, `id`, `kind`: `iq|eq|dass`, `version`, `result` JSON, `created`)
- **`loc_attempts`** & **`attempts`** (dukungan `loc-ipc-v2` dan riwayat `loc-legacy-v1`)
- **`growth_goals`** & **`goal_details`** (tujuan, alasan, langkah kecil, ukuran keberhasilan, status selesai)
- **`daily_checkins`** (check-in harian, mood 1–5, relasi tujuan, opsi berbagi ke Help Center) & **`journals`**
- **`support_cases`**, **`support_messages`**, **`journey_reviews`** (alur konseling Help Center & evaluasi berkala)
- **`life_plans`** (rencana hidup 1, 3, 6, 12 bulan) & **`report_summaries`** (cache rangkuman cerdas)

### 2.3 Keamanan & Autentikasi
- **Hashing Password**: PBKDF2-SHA256 (100.000 iterasi, salt acak 16-byte) dan perbandingan konstanta waktu (`crypto.timingSafeEqual`).
- **Session Cookie Adaptif**: `HttpOnly; SameSite=Lax; Path=/` — otomatis menambahkan flag `Secure` ketika diakses lewat HTTPS (seperti Cloudflare Tunnel), namun tetap bekerja normal di `http://localhost`.
- **Isolasi Data & RBAC**: Peserta hanya bisa membaca/mengubah miliknya sendiri; Konselor (`admin`) hanya melihat data peserta pada konteks pendampingan yang disetujui (`share_mapping = 1`) dan laporan; `superadmin` mengontrol aktivasi akun, modul tes, peran, dan reset password.
- **Mode Uji Coba Terkontrol**: Tersedia fitur *Demo Quick-Login* (Peserta Demo, Konselor, Superadmin) serta *Buat Akun Uji Coba* pada halaman masuk agar pengujian publik berjalan instan tanpa membocorkan kredensial produksi.

---

## 3. Konsep Desain UI/UX ("Luminous Serenity & Spectrum Clarity")

### 3.1 Identitas Visual dari Logo Wise Living
Mengacu pada logo `WISE LIVING` (huruf `W` berbentuk pita spektrum tak terbatas berwarna biru-cyan-ungu-merah-kuning-hijau dengan teks `LIVING` navy tegas):
- **Kanvas Utama**: Warm Pearl (`#F7F9FC`) & Pure Surface (`#FFFFFF`) — memberi rasa tenang, klinis-hangat, dan mudah dibaca lama saat mengerjakan tes.
- **Tipografi**: `Plus Jakarta Sans` (judul ekspresif) + `DM Sans` (isi nyaman dibaca) + `JetBrains Mono` (angka skor & timer).
- **Aksen Spektrum**:
  - Wise Navy (`#0F2942`) — struktur, wibawa, dan keterbacaan tinggi.
  - Cyan (`#0891B2`) — Kesadaran / LOC & refleksi.
  - Indigo (`#4F46E5`) — Kapasitas Nalar / IQ.
  - Rose-Coral (`#E11D48`) — Kecerdasan Emosional / EQ.
  - Emerald (`#059669`) — Kesehatan Mental & Keseimbangan / DASS-21.
  - Amber (`#D97706`) — Tujuan Hidup & Jurnal.

### 3.2 Ide Animasi & Interaksi Unggulan
1. **Interactive Aurora & Constellation Canvas (Landing Page)**: Partikel lembut berwarna spektrum logo yang bereaksi halus terhadap gerakan kursor, dilengkapi **Mini Check-in Suasana Hati Interaktif** langsung di hero untuk memberi pengalaman langsung sebelum login.
2. **Guided Breathing Anchor ("Tarik Napas Sejenak")**: Sebelum memulai skrining DASS-21 atau saat peserta membutuhkan jeda, tersedia animasi cincin pernapasan 4-detik (Tarik → Tahan → Hembuskan) yang menenangkan.
3. **Focus Mode Assessment Runner**:
   - Tata letak fokus penuh (tanpa gangguan menu), transisi kartu halus, progress bar animasi, dan pintasan keyboard (`1–4` atau `A–D`).
   - **Cincin Timer Visual** pada subtes IQ yang berubah warna secara halus dari Cyan → Amber → Coral ketika waktu tersisa < 2 menit.
   - **Ilustrasi Vektor SVG Khusus** untuk soal spasial IQ #29–#32 (rotasi siku, deret bentuk, pencerminan kiri-kanan, dan jaring-jaring kubus).
4. **Visualisasi Profil Diri Animasi (`charts.js`)**:
   - **Radar Pentagon EQ** (5 pilar Goleman) yang mengembang secara animatif saat hasil dimuat.
   - **Kompas Tri-Dimensi LOC** untuk I / P / C (tanpa membandingkan skor mentah secara keliru karena jumlah soal berbeda).
   - **Kurva Tren Mood 7 Hari (SVG Area Sparkline)** dengan titik interaktif pada Evaluasi Diri.
   - **Cincin Progres Tujuan** menggunakan animasi `stroke-dashoffset`.
5. **Help Center Chat & Shared Context Drawer**: Percakapan peserta–konselor tampil dalam gelembung chat modern, dilengkapi panel samping konteks tes & catatan yang dibagikan.
6. **Custom Toast & Modal Konfirmasi**: Menggantikan `alert()`/`confirm()` bawaan browser dengan umpan balik halus yang aksesibel (`prefers-reduced-motion` didukung penuh).

---

## 4. Menjalankan Lokal & Akses Publik Uji Coba

1. **Lokal (Persisten di `data/wise-living.db`)**:
   - Jalankan `npm run dev` (atau klik ganda `start-local.bat`), lalu buka `http://localhost:3500`.
2. **Akses Publik Uji Coba (HTTPS via Cloudflare Quick Tunnel)**:
   - Jalankan `npm run public` (atau klik ganda `start-public.bat`). Skrip otomatis menyalakan server lokal dan membuka terowongan `cloudflared` untuk menghasilkan tautan publik `https://*.trycloudflare.com` yang bisa langsung dibagikan ke rekan atau penguji dari HP/laptop lain.
3. **Pengujian Otomatis**:
   - Jalankan `npm test` untuk memverifikasi seluruh logika skoring, autentikasi, isolasi antarpeserta, Help Center, dan laporan.
