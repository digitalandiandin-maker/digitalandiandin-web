# Panduan Instalasi Digitalandiandin v1.0.3

Web app portofolio & layanan digital: landing page publik bertema dunia pastel, **Area Klien** (tagihan, unggah bukti, kwitansi PDF ber-QR), dan **Panel Admin** (Studio Konten, Kelola Data, Leads, Pipeline Pesanan, Klien & Pesanan, Tagihan, Laporan & Keuangan, CRM, WhatsApp, CS AI, Migrasi, pencarian global).

| Bagian | Teknologi | Tempat |
|---|---|---|
| Backend (server + database) | Google Apps Script + Google Sheets + Google Drive | Akun Google Anda |
| Frontend (tampilan) | HTML/CSS/JS murni, PWA | GitHub Pages |

Waktu pemasangan: ±40–60 menit. Kerjakan di laptop.

---

## Isi paket

```
digitalandiandin-web/           ← folder ini yang dikirim ke GitHub (root repository)
├── index.html                  Landing page publik
├── klien.html                  Area Klien
├── admin.html                  Panel Admin
├── manifest.json, sw.js        PWA (bisa dipasang di HP)
├── css/  js/  img/  fonts/
├── README.md
└── PANDUAN-INSTALASI.md        (berkas ini)
```

Berkas backend **tidak** ada di ZIP. Ada 10 berkas yang diserahkan terpisah: `appsscript.json`, `Kode.gs`, `Konten.gs`, `Tagihan.gs`, `Notifikasi.gs`, `CRM.gs`, `AI.gs`, `Migrasi.gs`, `Setup.gs`, `Laporan.gs`.

---

## Tahap A — Backend (Google Apps Script)

1. Masuk ke Google dengan **akun yang akan menjadi pemilik** aplikasi, lalu buka <https://script.google.com/home/projects/create>. Ganti nama proyek menjadi **Digitalandiandin Backend**.
2. Klik **⚙ Setelan proyek** dan centang **Tampilkan file manifes "appsscript.json" di editor**.
3. Tempel 10 berkas backend:
   - `appsscript.json` sudah ada. Ganti seluruh isinya.
   - `Kode.gs` bawaan diganti isinya. Di Apps Script berbahasa Inggris berkas ini bernama `Code.gs`; ubah namanya menjadi `Kode` lewat **⋮ → Ganti nama**.
   - Untuk 8 berkas lain, klik **+ → Skrip**, isi nama tanpa `.gs`, tempel isinya, lalu **Ctrl+S**.
4. Pilih fungsi **`setupAppEnvironment`** (di `Setup.gs`) lalu klik **▷ Jalankan**.
   - Saat muncul **Tinjau izin**, pilih akun Anda. Di layar **Google belum memverifikasi aplikasi ini**, klik **Lanjutan → Buka … (tidak aman) → Izinkan**.
   - Tunggu sampai log menulis **Setup selesai**.

   Fungsi ini membuat:
   - folder Drive `DIGITALANDIANDIN` (berisi `Aset`, `Bukti-Bayar`, `Backup`);
   - spreadsheet `DB_DIGITALANDIANDIN` (23 tab), dengan kolom nomor HP berformat teks agar angka 0 di depan tidak hilang;
   - data awal **contoh**;
   - rahasia di Script Properties;
   - akun Owner dan akses darurat;
   - pemicu tiap 1 menit.

5. **Catat dua kata sandi di log sekarang.** Keduanya hanya tampil sekali:
   ```
   🔐 SANDI DARURAT (simpan sekarang — hanya tampil sekali)
      Email/nama pengguna : darurat
      Kata sandi          : XXXXXXXXXXXXXXXX
   👤 AKUN ADMIN AWAL (Owner) — wajib ganti sandi saat masuk pertama
      Email      : email-anda@gmail.com
      Kata sandi : XXXXXXXXXXXX
   ```
6. Klik **Deploy → Deployment baru → ⚙ → Aplikasi web**. Isi **Jalankan sebagai: Saya** dan **Yang memiliki akses: Siapa saja**, klik **Deploy**, lalu salin **URL Aplikasi web** (berakhiran `/exec`).
7. Uji dengan membuka `URL/exec?ping=1` di browser. Hasilnya harus diawali `{"ok":true`.

> Akses harus **Siapa saja**. Keamanan tetap terjaga karena setiap aksi diperiksa di server: token login (HMAC, 12 jam), peran (Owner / CS / Klien), dan batas percobaan.

---

## Tahap B — Frontend (GitHub Pages)

1. Ekstrak `digitalandiandin-web-v1.0.3.zip`. Folder `digitalandiandin-web` adalah **folder kerja Anda**. Di dalamnya langsung ada `index.html`. Jangan masuk lebih dalam, jangan naik satu level.
2. Buka `js/config.js` dengan Notepad dan ganti URL contoh dengan URL `/exec` Anda:
   ```js
   window.CONFIG = Object.assign({
     GAS_API_URL: 'https://script.google.com/macros/s/XXXX/exec',
     APP_NAMA: 'Digitalandiandin',
     VERSI: '1.0.3'
   }, window.CONFIG || {});
   ```
3. Pasang Git (<https://git-scm.com/download/win>), lalu jalankan sekali:
   ```
   git config --global user.name "Nama Anda"
   git config --global user.email "email-github@contoh.com"
   ```
4. Buat repository di <https://github.com/new>, misalnya bernama `digitalandiandin`. Pilih **Public** dan **jangan** centang README.
5. Buka folder kerja di File Explorer, ketik `powershell` di kolom alamat, lalu tekan Enter. **Pastikan dulu** perintah `dir` menampilkan `index.html`, `admin.html`, `css`, dan `js`. Setelah itu jalankan satu per satu:
   ```
   git init
   git add .
   git commit -m "Digitalandiandin v1.0.3"
   git branch -M main
   git remote add origin https://github.com/USERNAME/digitalandiandin.git
   git push -u origin main
   ```
   Bila diminta *Password*, tempel **Personal Access Token** (<https://github.com/settings/tokens>, centang `repo`). Layar memang tetap kosong saat token ditempel.
6. Di repository GitHub, buka **Settings → Pages**. Atur **Source: Deploy from a branch**, **Branch: main / (root)**, lalu **Save**. Centang **Enforce HTTPS**. Setelah 1–2 menit situs tampil di `https://USERNAME.github.io/digitalandiandin/`.

Alamat penting:

| Halaman | Alamat |
|---|---|
| Situs publik | `https://USERNAME.github.io/digitalandiandin/` |
| Panel Admin | `…/admin.html` |
| Area Klien | `…/klien.html` |
| Cek keaslian kwitansi (dari QR) | `…/#kwitansi=KODE` |

Untuk memperbarui situs, jalankan `git add .` → `git commit -m "…"` → `git push`. Situs berubah dalam 1–2 menit (tekan **Ctrl+Shift+R** bila masih versi lama).

---

## Tahap C — Masuk pertama & setelan awal

1. Buka **admin.html**. Masuk dengan email Owner dan sandi dari log, lalu **ganti sandi** saat diminta.
   - Bila perlu, masuk dengan email `darurat` dan sandi darurat. Setelah Client ID dipasang (lihat **Masuk dengan Google**), Anda juga bisa masuk dengan akun Google.
   - Login pertama otomatis mencatat alamat situs (`APP_URL`) untuk tautan di WA, email, dan QR kwitansi.
2. Buka **Studio Konten**:
   - isi nama brand, nomor WhatsApp, tagline, foto profil, CV, dan musik;
   - atur teks hero, callout 01–05 (format `Judul|Sub|x,y,ax,ay` untuk menggeser posisi), badges, tech stack, sosial, dan alur;
   - atur promo (pita & hitung mundur);
   - kelompok **Seksi**: teks pita berjalan (`TICKER`, satu layanan per baris), judul seksi Services, Alur Kerja, dan Logo, serta `STAT_TAMPIL` (`ya`/`tidak`) untuk pita angka;
   - atur efek: kupu-kupu, awan, dan kilau CTA (bisa dimatikan).
3. Ganti **data contoh** lewat menu **Kelola Data** (dropdown):
   - **Hero Slide**: banyak gambar, berganti otomatis.
   - **Portofolio**: banyak gambar per kartu (slideshow).
   - **Produk & Layanan**: **harga contoh wajib diganti**.
   - **Jenis Layanan**: kartu di seksi *Services* landing page. Pilih ikon, tulis deskripsi singkat, dan isi **Kategori portofolio terkait** (mis. `Dashboard Instansi, Monitoring`). Kartu lalu menampilkan "N proyek" dan bisa diklik untuk menyaring portofolio. Tanpa kategori, kartu menjadi tombol konsultasi WA.
   - **Logo Klien**: seksi "Dipercaya oleh". **Pasang logo hanya dengan izin pemiliknya.** Seksi tersembunyi bila belum ada logo; 5 logo atau lebih bergerak pelan.
   - **Testimoni**: hanya pakai ulasan asli dengan izin klien.
   - **FAQ**.

   Cara cepat: jalankan `hapusDataContoh` di Apps Script.
4. Isi **METODE_BAYAR** di Studio Konten, satu baris per metode, format `Bank BCA|1234567890|a.n. Nama Anda`. Teks ini tampil di Area Klien, di situs, dan dibaca CS AI.
5. **WhatsApp (Fonnte)**:
   1. Daftar di <https://fonnte.com>, buka **Device**, lalu pindai QR dengan nomor WA usaha.
   2. Salin token.
   3. Di panel, buka **WhatsApp & Notifikasi → Konfigurasi**, tempel token, lalu klik **Cek perangkat** (status harus `connect`) dan **Kirim tes WA**.
   4. Nyalakan saklar dan isi **WA admin**.
   5. Atur **Matriks notifikasi** (lead baru, akses klien, tagihan terbit, bukti masuk, verifikasi, pengingat H-3/H-0, progres proyek).

   Token hanya disimpan di Script Properties dan selalu tampil tersamar.
6. **CS AI**:
   1. Buka **CS AI → Penyedia AI**.
   2. Tempel kunci dari salah satu atau lebih penyedia:
      - Google Gemini: <https://aistudio.google.com/apikey>
      - Groq: <https://console.groq.com/keys>
      - OpenRouter: <https://openrouter.ai/settings/keys>
      - Mistral: <https://console.mistral.ai/api-keys>
   3. Pilih model dari dropdown. Model langsung diuji (✓/✗).
   4. Atur urutan dengan ↑↓. Bila satu penyedia habis kuota, penyedia berikutnya dipakai otomatis.

   Tab **Pengetahuan** untuk menambah info manual. CS AI otomatis membaca paket, harga, portofolio, FAQ, alur, dan metode bayar. Tanpa kunci AI, CS tetap menjawab dari FAQ, daftar paket, cara bayar, dan kontak.
7. (Opsional) Tambah pengguna **Customer Service** di **Data & Sistem → Pengguna & peran**. CS bisa mengakses Dasbor, Testimoni, FAQ, Leads, CRM, Blast WA, dan riwayat chat.
8. Uji alur:
   1. Isi form kontak di situs. Lead masuk ke **Leads** dan **CRM**, dan WA admin menerima notifikasi.
   2. **Klien & Pesanan → Klien baru**. Sandi klien tampil sekali; bisa juga dikirim lewat WA.
   3. Buat **Pesanan baru** (centang "Tampil sebagai quest" untuk menampilkan progres di situs).
   4. **Tagihan & Pembayaran → Terbitkan** (pola DP 50% / lunas / 3 termin).
   5. Klien masuk di **klien.html** dengan no. pesanan atau no. WA, mencentang beberapa tagihan, lalu mengunggah **satu bukti transfer**.
   6. Admin membuka **Verifikasi** dan memilih Terima. Kwitansi `KW-2026-000001` terbit. Klien mengunduh PDF ber-QR, dan QR membuka halaman cek keaslian.

---

## Yang baru di v1.0.3 (panel admin)

| Fitur | Isinya | Siapa |
|---|---|---|
| **Pipeline Pesanan** | Papan Kanban per tahap kerja (nama tahap = pengaturan `ALUR`: Diskusi → Rencana → Kode → Uji → Serah Terima) + kolom Selesai. Seret kartu dengan mouse, atau pakai tombol ‹ › (HP & keyboard). Status & progres ikut menyesuaikan (5 tahap: 10–30–50–70–90 %, Selesai 100 %), dan klien dikabari lewat notifikasi "Status/progres proyek" bila aktif. Kartu lewat target ditandai merah dan dihitung di lencana menu. | Owner memindahkan; CS hanya melihat |
| **Laporan & Keuangan** | Pilih tahun → KPI (diterima, ditagihkan, piutang, lewat jatuh tempo, nilai kontrak, konversi lead), grafik pendapatan per bulan (diterima vs ditagihkan), umur piutang (belum jatuh tempo, 1–30, 31–60, 61–90, >90 hari), funnel lead → klien & pesanan → lunas, pendapatan per paket, klien teratas, dan daftar tagihan terlambat dengan tombol **Ingatkan via WhatsApp**. Unduh Excel pendapatan & piutang. | Owner saja |
| **Pencarian global** | Tombol **Cari** di bilah atas, atau tekan **Ctrl+K** / **/**. Satu kotak untuk lead, klien, pesanan (DA-…), tagihan (INV-…), kwitansi (KW-…), kontak CRM (nama/nomor WA dalam format apa pun), portofolio, paket, layanan, testimoni, FAQ, dan menu. Enter membuka halaman yang sudah tersaring. | Owner & CS (CS tidak melihat klien, pesanan, tagihan) |
| **Tahap di Area Klien** | Kartu proyek klien menampilkan langkah tahap (✓ selesai, tahap berjalan, berikutnya). | Klien |

Semua angka laporan dihitung dari data di Sheets. Pendapatan = pembayaran yang sudah diverifikasi (sama dengan dasbor).

### Memperbarui dari v1.0.2 (atau v1.0.1)

1. **Backend**, di Apps Script:
   - ganti isi **Kode.gs** dan **Tagihan.gs** dengan versi baru;
   - tambah berkas baru: **+ → Skrip** → nama `Laporan` → tempel isi **Laporan.gs** → **Ctrl+S**;
   - dari v1.0.1: ganti juga **Konten.gs, Setup.gs, AI.gs**;
   - lalu **Deploy → Kelola deployment → ✎ → Versi: Versi baru → Deploy**. URL /exec tetap sama.
   - Kolom `tahap` di tab Pesanan ditambahkan otomatis saat pertama dipakai. **Tidak perlu** menjalankan `setupAppEnvironment` lagi.
2. **Frontend**: ekstrak `digitalandiandin-update-v1.0.3.zip` lalu salin isinya ke folder repository (timpa berkas lama; ada berkas baru `js/admin-laporan.js`). `js/config.js` tidak disertakan agar URL /exec Anda tetap. Lalu `git add .` → `git commit -m "Digitalandiandin v1.0.3"` → `git push`.
3. Tunggu ±1–2 menit, buka panel, tekan **Ctrl+Shift+R**.

---

## Yang baru di v1.0.2 (landing page)

Tampilan tetap gaya pastel yang sama; seksi baru mengikuti kartu kaca & warna pink yang sudah ada.

| Seksi | Isinya | Diatur di |
|---|---|---|
| Pita berjalan | Daftar layanan bergerak di bawah hero (berhenti saat disorot) | Studio Konten → `TICKER` |
| Services | Kartu layanan + ikon + "N proyek"; klik → portofolio tersaring | Kelola Data → Jenis Layanan |
| Pita angka | Proyek, pesanan selesai, klien, rating — **dihitung otomatis dari data asli** | Otomatis; matikan dengan `STAT_TAMPIL = tidak` |
| Dipercaya oleh | Logo klien (hanya dengan izin) | Kelola Data → Logo Klien |
| How I Work | 5 tahap berganti otomatis + layar HP "Area Klien" yang ikut berubah; bisa diklik | Studio Konten → `ALUR`, `ALUR_JUDUL`, `ALUR_SUB` |
| Pop-up portofolio | Panah ‹ ›, penghitung `1 / 3`, geser jari, tombol ← →, tombol "Pesan aplikasi serupa" | Otomatis dari galeri Portofolio |

Catatan angka:
- Data contoh bawaan setup (testimoni, klien, pesanan contoh) **tidak ikut dihitung**, jadi angka tidak pernah dikarang.
- Pita angka hanya tampil bila minimal 2 angka bukan nol.

Tab `Jasa` dan `LogoKlien` dibuat otomatis saat pertama dibutuhkan, berisi 6 layanan bawaan.

---

## Masuk dengan Google (opsional)

Admin dan CS bisa masuk dengan tombol **Masuk dengan Google**, tanpa mengetik sandi. Yang diizinkan hanya email yang sudah terdaftar dan aktif di **Data & Sistem → Pengguna & peran**. Akun Google lain ditolak.

1. Buka <https://console.cloud.google.com/projectcreate> dengan akun yang sama, buat proyek **Digitalandiandin**, dan pastikan proyek itu terpilih.
2. Buka **Google Auth Platform → Branding → Get started**:
   - **App name**: Digitalandiandin;
   - **User support email**: email Anda;
   - **Audience**: External;
   - **Contact information**: email Anda;
   - lalu **Create**.

   Setelah itu buka **Audience → Publish app**.
3. Buka **Clients → Create client**:
   - **Application type**: Web application.
   - **Authorized JavaScript origins**: tempel **domain saja**, misalnya `https://USERNAME.github.io`. Jangan sertakan `/digitalandiandin-web` dan jangan beri garis miring di akhir. Alamat yang tepat bisa disalin di panel: **Data & Sistem → Keamanan**.
   - **Authorized redirect URIs**: kosongkan.
   - Klik **Create**, lalu salin **Client ID** (berakhiran `.apps.googleusercontent.com`).
4. Di panel admin, buka **Data & Sistem → Keamanan**, tempel Client ID, lalu klik **Simpan Client ID**. Client ID disimpan di Script Properties.
5. Keluar, lalu buka lagi `admin.html`. Tombol **Login dengan Google** muncul di bawah form sandi. Owner bisa langsung memakainya dengan Gmail yang sama dengan pemilik Apps Script.

Catatan:
- Perubahan origin di Google bisa butuh 5 menit sampai beberapa jam sebelum berlaku.
- Form email + sandi dan akses darurat tetap bisa dipakai.
- Untuk mematikan, buka **Keamanan → Matikan login Google**.

---

## Pasang di HP (PWA)

- **Android (Chrome)**: menu **⋮ → Instal aplikasi**.
- **iPhone (Safari)**: **Bagikan → Tambahkan ke Layar Utama**.

---

## Pindah data dari app lama (Migrasi)

1. Buka **Data & Sistem → Migrasi data lama** dan tempel URL Google Sheets lama. Spreadsheet itu hanya dibaca, tidak pernah diubah.
2. Klik **Baca daftar sheet**. Tujuan (Leads, Klien, Portofolio, Layanan, Testimoni, FAQ, CRM) dan pencocokan kolom ditebak dari nama judul kolom.
3. Klik **Pindai (simulasi)** untuk melihat jumlah yang akan ditambah, diperbarui, dan dilewati.
4. Klik **Impor sekarang**. Cadangan dibuat otomatis lebih dulu.
5. Impor aman diulang tanpa data dobel. Jalankan sekali lagi tepat sebelum beralih (cutover) untuk menangkap data terbaru.
6. Testimoni hasil impor disembunyikan dulu sampai Anda memastikan ada izin. Klien hasil impor belum punya sandi: buka **Klien → Reset sandi**.

Spreadsheet lama harus bisa dibuka oleh akun pemilik Apps Script.

---

## Fungsi yang bisa dijalankan dari editor Apps Script

| Fungsi | Kegunaan |
|---|---|
| `setupAppEnvironment` | Setup awal. Aman diulang: rahasia & data yang sudah ada tidak ditimpa |
| `hapusDataContoh` | Menghapus portofolio, paket, testimoni, dan hero contoh |
| `resetSandiOwner` | Membuat sandi baru untuk Owner (tampil di log) |
| `resetAksesDarurat` | Membuat sandi darurat baru dan membuka kunci |
| `pasangTrigger` | Memasang ulang pemicu tiap 1 menit bila hilang |
| `backupSekarang` | Salin spreadsheet ke folder Backup (otomatis tiap Minggu, 8 terakhir disimpan) |
| `bersihkanCache` | Jalankan setelah Anda mengedit langsung di Google Sheets |
| `rotasiSecretSesi` | Mengeluarkan semua orang (bila curiga ada kebocoran) |

---

## Jika ada masalah

| Gejala | Penyebab & solusi |
|---|---|
| Situs menampilkan "Mode demo — isi GAS_API_URL" | `js/config.js` masih berisi alamat contoh. Isi lalu kirim ulang dengan `git push`. |
| 404 di GitHub Pages | `index.html` tidak berada di root repository (folder yang di-push salah). Push ulang dari folder `digitalandiandin-web`. |
| "Tidak dapat terhubung ke server" | URL harus berakhiran `/exec` dan akses deployment harus **Siapa saja**. |
| Kode backend diubah tetapi tidak berpengaruh | **Deploy → Kelola deployment → ✎ → Versi baru → Deploy**. URL tetap sama. |
| WA tidak terkirim / antrean menumpuk | Periksa token, status perangkat Fonnte (`connect`), saklar WA, dan pemicu (jalankan `pasangTrigger`). Lihat tab **Antrean & Riwayat**. |
| CS menjawab "belum bisa menjawab" | Belum ada kunci AI atau semua penyedia gagal. Isi kunci di **CS AI**, lalu tambah info di tab **Pengetahuan**. |
| Gambar dari Drive tidak tampil | Unggah lewat tombol unggah di panel (otomatis dibagikan), atau atur berkas Drive ke "Siapa saja yang memiliki link". |
| Seksi Services / How I Work / menu Jenis Layanan tidak muncul setelah update | Frontend sudah v1.0.2 tetapi backend belum: ganti 4 berkas .gs lalu **Versi baru → Deploy**. Bila masih versi lama, tekan **Ctrl+Shift+R**. |
| Menu Pipeline / Laporan menampilkan "Aksi tidak dikenal: pipeline.data" atau "laporan.data" | Berkas `Laporan.gs` belum ditambahkan atau belum dibuat **Versi baru → Deploy**. |
| Kartu Pipeline tidak bisa diseret | Hanya Owner yang bisa memindahkan. Di HP pakai tombol ‹ › di bawah kartu. |
| Pita angka tidak tampil | Belum ada minimal 2 angka asli (data contoh tidak dihitung), atau `STAT_TAMPIL` diisi `tidak`. |
| Edit langsung di Sheets belum terlihat | Cache diperbarui paling lama 1 jam. Untuk seketika, jalankan `bersihkanCache` atau klik tombol ↻ di panel. |
| Tombol Google tidak muncul di halaman masuk | Client ID belum disimpan di **Data & Sistem → Keamanan**, atau browser masih memuat versi lama (tekan **Ctrl+Shift+R**). |
| Muncul error `origin_mismatch` / "no registered origin" di jendela Google | Domain situs belum ada di **Authorized JavaScript origins**. Isinya harus domain saja (`https://USERNAME.github.io`), lalu tunggu beberapa menit. |
| "Akun Google … belum terdaftar sebagai pengguna panel" | Tambahkan email itu di **Data & Sistem → Pengguna & peran**, atau masuk dengan akun Google yang emailnya sudah terdaftar. |
| "Terlalu banyak percobaan" saat login | Terkunci 15 menit setelah 5 kali salah. Owner bisa menunggu atau menjalankan `resetSandiOwner` / `resetAksesDarurat`. |

---

## Keamanan & batasan

- Semua rahasia hanya ada di **Script Properties**, tidak di kode, Sheets, atau frontend. Rahasia itu meliputi secret sesi, secret QR, hash sandi darurat, token Fonnte, dan kunci AI. Jangan menambah editor proyek Apps Script sembarangan.
- Sandi disimpan sebagai hash + salt (300 iterasi HMAC). Login dikunci 15 menit setelah 5 kali salah.
- Login Google diverifikasi di server. Server memeriksa:
  - token Google asli;
  - token dibuat untuk Client ID aplikasi ini;
  - email Google sudah terverifikasi;
  - token belum kedaluwarsa;
  - email terdaftar sebagai pengguna aktif.
- Kuota akun Google gratis:
  - email ±100 per hari;
  - UrlFetch ±20.000 per hari;
  - pemicu ±90 menit per hari.
- Laporan & Keuangan hanya untuk Owner. Pencarian global untuk CS tidak menampilkan klien, pesanan, tagihan, dan kwitansi.
- Paket AI gratis bisa memakai data untuk pelatihan model. Jangan masukkan data pribadi ke Pengetahuan CS AI.
- Kecepatan dijaga dengan beberapa cara:
  - tabel di-cache berversi;
  - beberapa data diambil dalam 1 panggilan (batch);
  - menyimpan dan memuat ulang terjadi dalam 1 panggilan;
  - data diambil lebih dulu saat browser senggang;
  - tombol F5 langsung menampilkan data tersimpan.
