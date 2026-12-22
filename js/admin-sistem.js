/* admin-sistem.js — CS AI (Penyedia AI + pilih model, Pengetahuan manual, Riwayat chat) dan
   Data & Sistem (Migrasi dari spreadsheet lama, Pengguna & peran, Log aktivitas, Info sistem & cadangan). */
(function () {
  'use strict';
  var I = window.Inti, A = window.Adm, esc = I.esc, Q = I.Q, T = I.T, UI = I.UI;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ADM = ['owner', 'cs'], OWN = ['owner'];
  function tabBaris(daftar, aktif) { return '<div class="tab-baris">' + daftar.map(function (t) { return '<button data-tab="' + t[0] + '"' + (t[0] === aktif ? ' class="aktif"' : '') + '>' + ic(t[2]) + ' ' + t[1] + '</button>'; }).join('') + '</div>'; }
  function ikatTab(ctx) { ctx.el.addEventListener('click', function (e) { var t = e.target.closest('[data-tab]'); if (t) { ctx.h.tab = t.getAttribute('data-tab'); A.Router.muatUlang(); } }); }

  /* ================================ CS AI ================================ */
  A.halaman('ai', {
    judul: 'CS AI', ikon: 'bot', peran: ADM,
    muat: function (ctx) { var t = (ctx.h && ctx.h.tab) || (A.peran() === 'owner' ? 'penyedia' : 'riwayat'); return t === 'riwayat' ? [['cs.riwayat', {}]] : t === 'kb' ? [['data.list', { tabel: 'KB_AI' }]] : []; },
    render: function (ctx) {
      var owner = A.peran() === 'owner', tab = ctx.h.tab || (owner ? 'penyedia' : 'riwayat');
      var tabs = tabBaris((owner ? [['penyedia', 'Penyedia AI & model', 'brain'], ['kb', 'Pengetahuan', 'book-open']] : []).concat([['riwayat', 'Riwayat chat', 'message-circle']]), tab);
      if (tab === 'penyedia') {
        ctx.el.innerHTML = tabs + '<div class="pk" style="margin-bottom:14px"><p class="kecil">CS AI menjawab pengunjung situs memakai penyedia di bawah sesuai urutan prioritas (failover otomatis). Pengetahuan disusun otomatis dari paket, harga, portofolio, FAQ, metode bayar, dan pengetahuan manual. Atur nama, sapaan, dan batas harian di <a href="#/studio">Studio Konten → CS AI</a>.</p></div><div id="panelAi"></div>';
        ikatTab(ctx);
        ctx.setelah = function () {
          window.AiSetup.pasang($('#panelAi'), {
            api: function (aksi, data, op) {
              var gagal = function (e) { return { success: false, message: e.message }; };
              if (aksi === 'ai.list' || aksi === 'ai.katalog') return Q(aksi, data || {}, { paksa: !!(op && op.fresh) }).then(function (d) { return { success: true, data: d }; }, gagal);   // dua baca → 1 batch
              return I.API.panggil(aksi, data, { lengkap: true, diam: aksi === 'ai.model' }).then(function (r) { return { success: true, data: r.data, message: r.message }; }, gagal);
            },
            toast: function (p, j) { UI.toast(p, j === 'bad' ? 'bad' : j === 'warn' ? 'warn' : 'ok'); },
            konfirmasi: function (html, o) { return UI.konfirmasi(html, { bahaya: o && o.bahaya, ok: o && o.ok }); },
            ikon: function (n) { return ic({ naik: 'arrow-up', turun: 'arrow-down', uji: 'zap', ubah: 'pencil', hapus: 'trash-2', tambah: 'plus', muat: 'refresh-cw', tautan: 'external-link', info: 'info' }[n] || 'info', 'kecil'); }
          });
        };
        return;
      }
      return A.muatData(ctx).then(function (h) {
        if (tab === 'kb') {
          var sub = document.createElement('div'); var subctx = { el: sub, basi: ctx.basi, h: ctx.h.kb = ctx.h.kb || {} };
          return A.daftarKelola('KB_AI', subctx).then(function () {
            ctx.el.innerHTML = tabs + '<div class="pk" style="margin-bottom:14px"><div class="baris antara"><p class="kecil" style="max-width:640px">Pengetahuan manual melengkapi data situs yang sudah dibaca otomatis. Tulis fakta yang sering ditanyakan (cara kerja, garansi, jam layanan, dsb.). Jangan tulis rahasia atau data pribadi.</p><button class="tbl kecil" id="lihatKb">' + ic('eye') + ' Lihat semua yang dibaca AI</button></div></div>';
            ctx.el.appendChild(sub); ikatTab(ctx);
            $('#lihatKb', ctx.el).onclick = function (e) { UI.sibuk(e.currentTarget, function () { return T('cs.pengetahuan', {}, { tanpaEpoch: true }); }).then(function (d) { UI.modal({ kelas: 'lebar', judul: 'Pengetahuan CS AI (otomatis + manual)', isi: '<pre style="white-space:pre-wrap;font:13px/1.6 var(--font);max-height:65vh;overflow:auto;background:#FBF6FA;padding:14px;border-radius:14px">' + esc(d.teks) + '</pre>' }); }, UI.galat); };
          });
        }
        var sesi = h[0];
        ctx.el.innerHTML = tabs + '<div class="pk">' + (sesi.length ? '<div style="display:grid;gap:12px">' + sesi.map(function (s) {
          return '<details class="kaca" style="padding:12px 16px"><summary style="cursor:pointer;display:flex;justify-content:space-between;gap:10px"><span><b>' + esc((s.pesan[0] || {}).t || '').slice(0, 80) + '</b><br><span class="kecil">' + I.tgl(s.mulai, true) + ' · ' + s.pesan.length + ' pesan</span></span>' + ic('chevron-down') + '</summary><div style="display:grid;gap:8px;margin-top:10px">' +
            s.pesan.map(function (m) { return '<div class="cs-msg ' + (m.p === 'pengunjung' ? 'u' : 'cs') + '" style="max-width:92%">' + esc(m.t) + (m.p !== 'pengunjung' && m.sumber ? '<br><span class="kecil" style="opacity:.75">' + esc(m.sumber) + '</span>' : '') + '</div>'; }).join('') + '</div></details>';
        }).join('') + '</div>' : UI.kosong('Belum ada percakapan', 'Percakapan pengunjung dengan CS AI akan tercatat di sini.')) + '</div>';
        ikatTab(ctx);
      });
    }
  });

  /* ================================ Data & Sistem ================================ */
  var MIG = null;
  A.halaman('sistem', {
    judul: 'Data & Sistem', ikon: 'settings', peran: OWN,
    muat: function (ctx) { var t = (ctx.h && ctx.h.tab) || 'migrasi'; return t === 'pengguna' ? [['pengguna.list', {}]] : t === 'log' ? [['log.list', {}]] : []; },
    render: function (ctx) {
      var tab = ctx.h.tab || 'migrasi';
      var tabs = tabBaris([['migrasi', 'Migrasi data lama', 'archive'], ['pengguna', 'Pengguna & peran', 'users'], ['log', 'Log aktivitas', 'history'], ['keamanan', 'Keamanan', 'lock'], ['info', 'Sistem & cadangan', 'database']], tab);
      if (tab === 'keamanan') return T('sistem.info', {}, { tanpaEpoch: true }).then(function (s) { ctx.el.innerHTML = tabs + halKeamanan(s); ikatTab(ctx); pasangKeamanan(ctx, s); });
      if (tab === 'info') return T('sistem.info', {}, { tanpaEpoch: true }).then(function (s) {
        ctx.el.innerHTML = tabs + '<div class="dua-kolom"><div class="pk"><div class="pk-kepala"><h2>' + ic('database') + ' Lingkungan</h2></div><div style="display:grid;gap:10px;font-size:14px"><div class="baris antara"><span>Versi backend</span><b>' + esc(s.versi) + '</b></div><div class="baris antara"><span>Database</span><a href="' + esc(s.spreadsheet) + '" target="_blank" rel="noopener">Buka Google Sheets ' + ic('external-link', 'kecil') + '</a></div><div class="baris antara"><span>Folder Drive</span><a href="' + esc(s.folder) + '" target="_blank" rel="noopener">Buka folder ' + ic('external-link', 'kecil') + '</a></div><div class="baris antara"><span>Alamat situs (APP_URL)</span><b class="kecil">' + esc(s.appUrl || 'belum terisi') + '</b></div><div class="baris antara"><span>Trigger</span><span>' + (s.trigger.length ? s.trigger.map(function (t) { return '<span class="lencana ok">' + esc(t) + '</span>'; }).join(' ') : '<span class="lencana bad">tidak ada</span>') + '</span></div><div class="baris antara"><span>Sisa kuota email</span><b>' + s.kuotaEmail + '</b></div><div class="baris antara"><span>Cadangan terakhir</span><b>' + esc(s.backupTerakhir) + '</b></div></div></div>' +
          '<div class="pk"><div class="pk-kepala"><h2>' + ic('zap') + ' Tindakan</h2></div><div style="display:grid;gap:10px"><button class="tbl" id="sCache">' + ic('refresh-cw') + ' Bersihkan cache (setelah edit langsung di Sheets)</button><button class="tbl" id="sBackup">' + ic('archive') + ' Buat cadangan sekarang</button><p class="kecil">Cadangan otomatis tiap Minggu dini hari (8 terbaru disimpan di folder Backup). Rahasia (token, sandi) tidak ada di spreadsheet — tersimpan di Script Properties.</p></div></div></div>';
        ikatTab(ctx);
        $('#sCache', ctx.el).onclick = function (e) { UI.sibuk(e.currentTarget, function () { return T('sistem.cache', {}, { lengkap: true }); }).then(function (r) { I.Data.hapusSemua(); UI.toast(r.message, 'ok'); }, UI.galat); };
        $('#sBackup', ctx.el).onclick = function (e) { UI.sibuk(e.currentTarget, function () { return T('sistem.backup', {}, { lengkap: true, tanpaEpoch: true, batasMs: 120000 }); }).then(function (r) { UI.toast(r.message, 'ok'); A.Router.muatUlang(); }, UI.galat); };
      });
      if (tab === 'migrasi') { ctx.el.innerHTML = tabs + halMigrasi(); ikatTab(ctx); pasangMigrasi(ctx); return; }
      return A.muatData(ctx).then(function (h) {
        if (tab === 'pengguna') {
          ctx.el.innerHTML = tabs + '<div class="pk"><div class="pk-kepala"><h2>' + ic('users') + ' Pengguna panel</h2><button class="tbl utama kecil" id="uBaru">' + ic('user-plus') + ' Tambah pengguna</button></div><p class="kecil" style="margin-bottom:10px"><b>Owner</b>: akses penuh. <b>Customer Service</b>: Dasbor, Testimoni, FAQ, Leads, CRM, WhatsApp blast, riwayat chat.</p>' +
            '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Status</th><th>Terakhir masuk</th><th class="aksi"></th></tr></thead><tbody>' + h[0].map(function (u) { return '<tr data-id="' + esc(u.id) + '"' + (u.status === 'nonaktif' ? ' class="redup"' : '') + '><td><b>' + esc(u.nama) + '</b>' + (u.wajibGanti ? ' <span class="lencana warn">sandi awal</span>' : '') + '</td><td>' + esc(u.email) + '</td><td><span class="lencana ' + (u.peran === 'owner' ? 'pink' : 'ungu') + '">' + (u.peran === 'owner' ? 'Owner' : 'CS') + '</span></td><td>' + esc(u.status) + '</td><td class="kecil">' + I.tgl(u.terakhirMasuk, true) + '</td><td class="aksi"><button class="tbl-ikon kecil" data-reset aria-label="Reset sandi">' + ic('key-round') + '</button><button class="tbl-ikon kecil" data-ubah aria-label="Ubah">' + ic('pencil') + '</button></td></tr>'; }).join('') + '</tbody></table></div></div>';
          ikatTab(ctx);
          var form = function (u) {
            u = u || {};
            var l = A.laci({ judul: u.id ? 'Ubah pengguna' : 'Pengguna baru', isi: '<div class="medan"><label class="wajib" for="un">Nama</label><input class="masukan" id="un" data-k="nama" value="' + esc(u.nama || '') + '"></div><div class="medan"><label class="wajib" for="ue">Email (untuk masuk)</label><input class="masukan" id="ue" data-k="email" value="' + esc(u.email || '') + '"></div><div class="medan"><label for="uw">WhatsApp</label><input class="masukan" id="uw" data-k="wa" value="' + esc(u.wa || '') + '"></div>' +
              '<div class="grid-2"><div class="medan"><label for="up">Peran</label><select class="masukan" id="up" data-k="peran"><option value="cs"' + (u.peran !== 'owner' ? ' selected' : '') + '>Customer Service</option><option value="owner"' + (u.peran === 'owner' ? ' selected' : '') + '>Owner</option></select></div><div class="medan"><label for="us">Status</label><select class="masukan" id="us" data-k="status"><option value="aktif">Aktif</option><option value="nonaktif"' + (u.status === 'nonaktif' ? ' selected' : '') + '>Nonaktif</option></select></div></div>', kaki: '<button class="tbl" data-tutup>Batal</button><button class="tbl utama" data-simpan>Simpan</button>' });
            l.$('[data-simpan]').onclick = function (e) { var d = A.ambilNilai(l.el); d.id = u.id || ''; A.simpan('pengguna.simpan', d, e.currentTarget).then(function (r) { l.tutup(); if (r && r.sandi) UI.modal({ judul: 'Kata sandi awal', isi: '<p class="lencana warn">Hanya tampil sekali. Sampaikan langsung ke pengguna — wajib diganti saat masuk pertama.</p><b class="mono" style="font-size:20px">' + esc(r.sandi) + '</b>' }); }); };
          };
          $('#uBaru', ctx.el).onclick = function () { form(null); };
          ctx.el.addEventListener('click', function (e) {
            var tr = e.target.closest('tr[data-id]'); if (!tr) return; var u = h[0].find(function (x) { return x.id === tr.getAttribute('data-id'); });
            if (e.target.closest('[data-ubah]')) form(u);
            if (e.target.closest('[data-reset]')) UI.konfirmasi('Buat kata sandi baru untuk <b>' + esc(u.nama) + '</b>?', { ok: 'Reset' }).then(function (y) { if (y) A.simpan('pengguna.reset', { id: u.id }, null, { diam: true }).then(function (r) { UI.modal({ judul: 'Kata sandi baru', isi: '<b class="mono" style="font-size:20px">' + esc(r.sandi) + '</b><p class="kecil">Hanya tampil sekali.</p>' }); }); });
          });
          return;
        }
        var log = h[0], q = (ctx.h.cari || '').toLowerCase(), t = log.filter(function (x) { return !q || JSON.stringify(x).toLowerCase().indexOf(q) > -1; });
        ctx.el.innerHTML = tabs + '<div class="pk"><div class="alat"><div class="cari">' + ic('search') + '<input class="masukan" type="search" placeholder="Cari aksi, pengguna…" value="' + esc(ctx.h.cari || '') + '" data-cari></div><button class="tbl kecil" data-xls>' + ic('file-spreadsheet') + ' Excel</button></div><div class="tabel-wrap"><table class="tabel"><thead><tr><th>Waktu</th><th>Oleh</th><th>Aksi</th><th>Objek</th><th>Detail</th></tr></thead><tbody>' + t.slice(0, 300).map(function (x) { return '<tr><td class="kecil">' + I.tgl(x.waktu, true) + '</td><td>' + esc(x.oleh) + '</td><td><span class="lencana">' + esc(x.aksi) + '</span></td><td class="kecil">' + esc(x.objek) + '</td><td class="kecil">' + esc(x.detail) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
        ikatTab(ctx);
        $('[data-cari]', ctx.el).addEventListener('input', I.debounce(function (e) { ctx.h.cari = e.target.value; A.Router.muatUlang(); }, 300));
        $('[data-xls]', ctx.el).onclick = function () { I.Berkas.excel('Log-aktivitas', [{ label: 'Waktu', k: 'waktu' }, { label: 'Oleh', k: 'oleh' }, { label: 'Aksi', k: 'aksi' }, { label: 'Objek', k: 'objek' }, { label: 'Detail', k: 'detail' }], t); };
      });
    }
  });

  /* ---------- Keamanan: Masuk dengan Google (Client ID dari Google Auth Platform) */
  function halKeamanan(s) {
    var cid = s.googleClientId || '', asal = location.origin, owner = (A.boot() || {}).me || {};
    return '<div class="dua-kolom"><div class="pk"><div class="pk-kepala"><h2>' + ic('lock') + ' Masuk dengan Google</h2>' + (cid ? '<span class="lencana ok">aktif</span>' : '<span class="lencana">belum aktif</span>') + '</div>' +
      '<p class="kecil" style="margin:0 0 12px">Tempel <b>Client ID</b> dari Google Auth Platform → <b>Clients</b>. Setelah disimpan, halaman masuk admin menampilkan tombol <b>Masuk dengan Google</b>. Hanya email yang terdaftar di tab <b>Pengguna & peran</b> (status aktif) yang bisa masuk; akun Google lain ditolak.</p>' +
      '<div class="medan"><label for="kCid">Client ID</label><input class="masukan mono" id="kCid" autocomplete="off" spellcheck="false" placeholder="1234567890-abc123….apps.googleusercontent.com" value="' + esc(cid) + '"><span class="bantu">Client ID bukan rahasia (memang dipakai tombol Google di browser). Disimpan di Script Properties, bukan di kode.</span></div>' +
      '<div class="baris"><button class="tbl utama kilau" id="kSimpan">' + ic('check') + ' Simpan Client ID</button>' + (cid ? '<button class="tbl bahaya kecil" id="kHapus">' + ic('x') + ' Matikan login Google</button>' : '') + '</div></div>' +
      '<div class="pk"><div class="pk-kepala"><h2>' + ic('info') + ' Isian di Google Auth Platform</h2></div>' +
      '<p class="kecil" style="margin:0 0 6px"><b>Authorized JavaScript origins</b> → <b>+ Add URI</b> → tempel alamat ini (hanya domain: tanpa <code>' + esc(location.pathname) + '</code> dan tanpa garis miring di akhir):</p>' +
      '<div class="kode-salin"><code id="kAsal">' + esc(asal) + '</code><button class="tbl kecil" data-salin="' + esc(asal) + '">' + ic('copy') + ' Salin</button></div>' +
      '<ul class="kecil" style="margin:12px 0 0;padding-left:18px;line-height:1.8"><li><b>Application type</b>: Web application.</li><li><b>Authorized redirect URIs</b>: kosongkan.</li><li><b>Audience</b>: klik <b>Publish app</b> agar semua akun Google bisa memakai tombol (yang boleh masuk tetap dibatasi daftar pengguna).</li><li>Perubahan origin di Google bisa butuh 5 menit sampai beberapa jam sebelum berlaku.</li><li>Masuk sebagai <b>' + esc(owner.email || 'Owner') + '</b> dengan Google memakai akun Gmail yang sama.</li></ul>' +
      '<div class="baris" style="margin-top:12px"><a class="tbl kecil" href="https://console.cloud.google.com/auth/clients" target="_blank" rel="noopener">' + ic('external-link') + ' Buka Google Auth Platform</a></div></div></div>' +
      '<div class="pk" style="margin-top:16px"><div class="pk-kepala"><h2>' + ic('shield-check') + ' Perlindungan yang sudah aktif</h2></div><ul class="kecil" style="margin:0;padding-left:18px;line-height:1.9"><li>Kata sandi disimpan sebagai hash + salt, tidak bisa dibaca siapa pun.</li><li>5 kali salah sandi → akun dikunci 15 menit.</li><li>Sesi berlaku 12 jam dan diperpanjang otomatis selama dipakai.</li><li>Token Fonnte, kunci AI, dan rahasia sesi hanya ada di Script Properties.</li><li>Setiap login (sandi, Google, darurat) tercatat di tab Log aktivitas.</li><li>Curiga akun dipakai orang lain? Menu akun (ikon roda gigi di kiri bawah) → <b>Keluar dari semua perangkat lain</b>.</li></ul></div>';
  }
  function pasangKeamanan(ctx, s) {
    var el = ctx.el;
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-salin]'); if (b) UI.salin(b.getAttribute('data-salin')); });
    $('#kSimpan', el).onclick = function (e) {
      var v = $('#kCid', el).value.trim();
      if (!/\.apps\.googleusercontent\.com$/.test(v)) { UI.toast('Client ID harus berakhiran .apps.googleusercontent.com', 'warn'); $('#kCid', el).focus(); return; }
      UI.sibuk(e.currentTarget, function () { return T('keamanan.simpan', { googleClientId: v }, { lengkap: true }); }).then(function (r) { try { localStorage.setItem('da_adm_gcid', v); } catch (x) { } UI.toast(r.message, 'ok'); A.Router.muatUlang(); }, UI.galat);
    };
    var h = $('#kHapus', el); if (h) h.onclick = function (e) {
      var btn = e.currentTarget;
      UI.konfirmasi('Matikan login Google? Pengguna tetap bisa masuk dengan email + kata sandi.', { bahaya: true, ok: 'Matikan' }).then(function (y) {
        if (y) UI.sibuk(btn, function () { return T('keamanan.simpan', { googleClientId: '__HAPUS__' }, { lengkap: true }); }).then(function (r) { try { localStorage.removeItem('da_adm_gcid'); } catch (x) { } UI.toast(r.message, 'ok'); A.Router.muatUlang(); }, UI.galat);
      });
    };
  }

  var TARGET_LABEL = { '': '— Lewati —', Leads: 'Leads', Klien: 'Klien', Portofolio: 'Portofolio', Layanan: 'Produk & Layanan', Testimoni: 'Testimoni', Faq: 'FAQ', CRM_Kontak: 'CRM Kontak' };
  function halMigrasi() {
    var s = MIG;
    return '<div class="pk"><div class="pk-kepala"><h2>' + ic('archive') + ' Impor dari spreadsheet / app lama</h2></div><p class="kecil" style="margin-bottom:12px">Spreadsheet lama <b>hanya dibaca</b>, tidak pernah diubah. Kolom dicocokkan lewat nama judul kolom. Aman diulang (data yang sama tidak digandakan) dan cadangan otomatis dibuat sebelum impor. Spreadsheet harus bisa dibuka oleh akun pemilik Apps Script.</p>' +
      '<div class="baris"><input class="masukan" id="mUrl" style="flex:1;min-width:260px" placeholder="Tempel URL Google Sheets lama: https://docs.google.com/spreadsheets/d/…" value="' + esc(s ? s.url : '') + '"><button class="tbl utama kecil" id="mBaca">' + ic('search') + ' Baca daftar sheet</button></div>' +
      (s && s.data ? '<div class="tabel-wrap" style="margin-top:14px"><table class="tabel"><thead><tr><th>Sheet lama</th><th>Baris</th><th>Impor ke</th><th>Pencocokan kolom</th></tr></thead><tbody>' + s.data.sheets.map(function (sh, i) {
        var tgt = s.pilih[i] != null ? s.pilih[i] : sh.target, kol = tgt ? (s.kolom[i] || sh.kolom) : {};
        return '<tr data-i="' + i + '"><td><b>' + esc(sh.nama) + '</b><br><span class="kecil">' + esc(sh.headers.slice(0, 6).join(', ')) + (sh.headers.length > 6 ? '…' : '') + '</span></td><td>' + sh.baris + '</td><td><select class="masukan" data-tgt style="min-height:36px">' + Object.keys(TARGET_LABEL).map(function (k) { return '<option value="' + k + '"' + (k === tgt ? ' selected' : '') + '>' + TARGET_LABEL[k] + '</option>'; }).join('') + '</select></td><td class="kecil">' + (tgt ? Object.keys(kol).map(function (c) { return '<span class="lencana ok">' + esc(c) + ' ← ' + esc(kol[c]) + '</span>'; }).join(' ') || '<span class="lencana warn">tidak ada kolom cocok</span>' : '—') + '</td></tr>';
      }).join('') + '</tbody></table></div><label class="baris" style="margin-top:12px"><input type="checkbox" id="mTimpa"' + (s.timpa ? ' checked' : '') + '> <span class="kecil">Perbarui data yang sudah ada (bawaan: hanya menambah data baru)</span></label><div class="baris" style="margin-top:12px"><button class="tbl" id="mPindai">' + ic('eye') + ' Pindai (simulasi)</button><button class="tbl utama kilau" id="mJalan">' + ic('download') + ' Impor sekarang</button></div>' : '') +
      (s && s.hasil ? '<div class="pk" style="margin-top:14px;background:#FBF6FA"><div class="pk-kepala"><h2>' + (s.hasil.dryRun ? 'Hasil pindai (belum ada yang ditulis)' : 'Hasil impor') + '</h2>' + (s.hasil.cadangan ? '<span class="lencana info">cadangan: ' + esc(s.hasil.cadangan) + '</span>' : '') + '</div><div class="tabel-wrap"><table class="tabel"><thead><tr><th>Sheet</th><th>Ke</th><th>Baris</th><th>Ditambah</th><th>Diperbarui</th><th>Dilewati</th></tr></thead><tbody>' + s.hasil.laporan.map(function (r) { return '<tr><td>' + esc(r.sumber) + '</td><td>' + esc(TARGET_LABEL[r.target]) + '</td><td>' + r.jumlah + '</td><td><b class="naik">' + r.ditambah + '</b></td><td>' + r.diperbarui + '</td><td>' + r.dilewati + '</td></tr>'; }).join('') + '</tbody></table></div>' + (s.hasil.peringatan.length ? '<ul class="kecil">' + s.hasil.peringatan.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' : '') + '</div>' : '') +
      '</div><div class="pk"><div class="pk-kepala"><h2>' + ic('info') + ' Tips pindah penuh (cutover)</h2></div><ol class="kecil" style="margin:0;padding-left:18px;line-height:1.8"><li>Pindai → periksa jumlah → Impor sekarang.</li><li>Cek data di menu terkait (Leads, Klien, Portofolio, Testimoni).</li><li>Tepat sebelum beralih, jalankan impor sekali lagi untuk menangkap data terbaru (aman, tidak dobel).</li><li>Klien hasil impor belum punya sandi: buka Klien → Reset sandi untuk memberi akses Area Klien.</li></ol></div>';
  }
  function pasangMigrasi(ctx) {
    var el = ctx.el;
    $('#mBaca', el).onclick = function (e) {
      var url = $('#mUrl', el).value.trim();
      UI.sibuk(e.currentTarget, function () { return T('migrasi.baca', { url: url }, { tanpaEpoch: true, batasMs: 90000 }); }).then(function (d) { MIG = { url: url, data: d, pilih: {}, kolom: {}, timpa: false }; A.Router.muatUlang(); }, UI.galat);
    };
    if (!MIG || !MIG.data) return;
    el.addEventListener('change', function (e) {
      var s = e.target.closest('[data-tgt]'); if (s) { var i = s.closest('tr').getAttribute('data-i'); MIG.pilih[i] = s.value; MIG.kolom[i] = null; MIG.hasil = null; A.Router.muatUlang(); }
      if (e.target.id === 'mTimpa') MIG.timpa = e.target.checked;
    });
    var jalan = function (dry, btn) {
      var peta = MIG.data.sheets.map(function (sh, i) { var t = MIG.pilih[i] != null ? MIG.pilih[i] : sh.target; return t ? { sumber: sh.nama, target: t, kolom: MIG.kolom[i] || null } : null; }).filter(Boolean);
      if (!peta.length) { UI.toast('Pilih tujuan untuk minimal satu sheet.', 'warn'); return; }
      UI.sibuk(btn, function () { return T('migrasi.jalan', { url: MIG.url, peta: peta, dryRun: dry, timpa: MIG.timpa }, { lengkap: true, tanpaEpoch: dry, batasMs: 300000 }); }).then(function (r) { MIG.hasil = r.data; UI.toast(r.message, 'ok'); A.Router.muatUlang(); }, UI.galat);
    };
    $('#mPindai', el).onclick = function (e) { jalan(true, e.currentTarget); };
    $('#mJalan', el).onclick = function (e) { var btn = e.currentTarget; UI.konfirmasi('Impor data sekarang? Cadangan dibuat otomatis lebih dulu.', { ok: 'Impor' }).then(function (y) { if (y) jalan(false, btn); }); };
  }
})();
