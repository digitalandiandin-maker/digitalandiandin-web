# Digitalandiandin — Web App Portofolio & Layanan Digital

Ini adalah frontend statis yang di-host di GitHub Pages. Backend-nya berjalan di Google Apps Script sebagai REST API (JSON, tanpa iframe).

- `index.html` — landing page publik bertema dunia pastel. Isinya:
  - slideshow hero;
  - callout 01–05;
  - kartu HUD;
  - pita berjalan berisi daftar layanan;
  - kartu jenis layanan (klik → portofolio tersaring);
  - pita angka otomatis dari data asli dan logo klien;
  - alur kerja interaktif dengan layar HP "Area Klien";
  - portofolio dengan banyak gambar per kartu, pop-up bergaleri (panah, 1/N, geser);
  - paket harga dan hitung mundur promo;
  - testimoni yang bergeser otomatis dan bisa dibuka sebagai popup;
  - CS AI;
  - tombol WhatsApp mengambang;
  - kupu-kupu dan awan yang bergerak.
- `klien.html` — Area Klien. Klien bisa melihat progres proyek dan tagihan, mengunggah satu bukti transfer untuk banyak tagihan, lalu mengunduh kwitansi PDF ber-QR.
- `admin.html` — Panel Admin, dengan menu:
  - Dasbor;
  - Kelola Data (dropdown);
  - Studio Konten;
  - Leads;
  - Pipeline Pesanan (Kanban per tahap, seret-lepas);
  - Klien & Pesanan;
  - Tagihan;
  - Laporan & Keuangan (pendapatan, umur piutang, funnel);
  - CRM;
  - WhatsApp (Fonnte);
  - CS AI;
  - Data & Sistem (migrasi, pengguna, keamanan & Masuk dengan Google, log, cadangan);
  - pencarian global di bilah atas (Ctrl+K).

**Satu-satunya isian yang perlu diubah adalah `js/config.js`**, yaitu URL Web App Apps Script yang berakhiran `/exec`. Tidak ada rahasia di frontend.

Langkah pemasangan lengkap ada di [PANDUAN-INSTALASI.md](PANDUAN-INSTALASI.md).

Tanpa server (config belum diisi), situs tetap tampil dalam **mode demo** memakai `js/demo-data.js`.
