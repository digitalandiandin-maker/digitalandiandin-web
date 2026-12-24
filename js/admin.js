/* admin.js — Panel Admin: masuk (1 panggilan → dasbor), shell + menu (Kelola Data = dropdown), router instan,
   Dasbor (KPI + grafik SVG), Kelola Data (Hero, Portofolio, Produk & Layanan, Testimoni, FAQ), Studio Konten, Leads.
   Modul lain mendaftarkan halaman lewat Adm.halaman(id, def): admin-bisnis.js, admin-wa.js, admin-sistem.js. */
(function () {
  'use strict';
  var I = window.Inti, esc = I.esc, rp = I.rp, Q = I.Q, T = I.T, UI = I.UI;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var app, BOOT = null, Halaman = {}, HST = {}, seq = 0, sekarang = null, NO_GRAFIK = 0;
  var OWN = ['owner'], ADM = ['owner', 'cs'];

  var MENU = [
    { id: 'dasbor', l: 'Dasbor', ikon: 'layout-dashboard', peran: ADM },
    { grup: 'data', l: 'Kelola Data', ikon: 'database', peran: ADM, sub: [
      { id: 'data/Hero', l: 'Hero Slide', peran: OWN }, { id: 'data/Portofolio', l: 'Portofolio', peran: OWN }, { id: 'data/Layanan', l: 'Produk & Layanan', peran: OWN },
      { id: 'data/Jasa', l: 'Jenis Layanan', peran: OWN }, { id: 'data/LogoKlien', l: 'Logo Klien', peran: OWN },
      { id: 'data/Testimoni', l: 'Testimoni', peran: ADM }, { id: 'data/Faq', l: 'FAQ', peran: ADM }] },
    { id: 'studio', l: 'Studio Konten', ikon: 'palette', peran: OWN },
    { judul: 'Bisnis' },
    { id: 'leads', l: 'Leads / Pesan Masuk', ikon: 'inbox', peran: ADM, lencana: 'leads' },
    { id: 'pipeline', l: 'Pipeline Pesanan', ikon: 'kanban', peran: ADM, lencana: 'lewat' },
    { id: 'klien', l: 'Klien & Pesanan', ikon: 'briefcase', peran: OWN },
    { id: 'tagihan', l: 'Tagihan & Pembayaran', ikon: 'receipt', peran: OWN, lencana: 'bukti' },
    { id: 'laporan', l: 'Laporan & Keuangan', ikon: 'chart-column', peran: OWN },
    { judul: 'Komunikasi' },
    { id: 'crm', l: 'CRM Kontak', ikon: 'users', peran: ADM },
    { id: 'wa', l: 'WhatsApp & Notifikasi', ikon: 'megaphone', peran: ADM, lencana: 'notifGagal' },
    { id: 'ai', l: 'CS AI', ikon: 'bot', peran: ADM },
    { judul: 'Sistem' },
    { id: 'sistem', l: 'Data & Sistem', ikon: 'settings', peran: OWN }
  ];
  function peran() { return (BOOT && BOOT.me && BOOT.me.peran) || (I.Sesi.me && I.Sesi.me.peran) || 'cs'; }
  function boleh(p) { return !p || p.indexOf(peran()) > -1; }

  /* ============================== Router ============================== */
  function parse() {
    var h = location.hash.replace(/^#\/?/, ''), q = {}, i = h.indexOf('?');
    if (i > -1) { h.slice(i + 1).split('&').forEach(function (kv) { var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); h = h.slice(0, i); }
    var bag = h.split('/'); return { id: bag[0] || 'dasbor', sub: bag[1] || '', q: q, penuh: h || 'dasbor' };
  }
  var Router = {
    tampilkan: function (diam) {
      var r = parse(), def = Halaman[r.id];
      if (!def || !boleh(def.peran) || (def.subPeran && !def.subPeran(r.sub))) { if (r.id !== 'dasbor') { location.replace('#/dasbor'); return; } def = Halaman.dasbor; }
      var my = ++seq, el = document.createElement('div'); el.className = 'isi-hal';
      var ctx = { el: el, q: r.q, sub: r.sub, id: r.id, basi: function () { return my !== seq; }, h: HST[r.penuh] = HST[r.penuh] || {}, penuh: r.penuh };
      sekarang = { def: def, ctx: ctx };
      var judul = typeof def.judul === 'function' ? def.judul(r.sub) : def.judul;
      $('#judulHal').innerHTML = ic(def.ikon || 'circle-help') + '<span>' + esc(judul) + '</span>';
      document.title = judul + ' — Admin';
      $$('.menu a').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('href') === '#/' + r.penuh || a.getAttribute('href') === '#/' + r.id && !r.sub); });
      var g = $('.menu .grup [href="#/' + r.penuh + '"]'); if (g) g.closest('.grup').classList.add('buka');
      var wadah = $('#isi'), t = 0;
      if (diam) wadah.classList.add('memuat-ulang');
      else t = setTimeout(function () { if (!ctx.basi()) wadah.innerHTML = '<div class="isi-hal">' + UI.kerangka(2, 90) + UI.kerangka(1, 280) + '</div>'; }, 90);
      Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
        clearTimeout(t); if (ctx.basi()) return;
        var y = scrollY; wadah.innerHTML = ''; wadah.appendChild(el); wadah.classList.remove('memuat-ulang');
        if (diam) scrollTo(0, y); else scrollTo(0, 0);
        if (ctx.setelah) ctx.setelah();
      }, function (e) {
        clearTimeout(t); if (ctx.basi()) return; wadah.classList.remove('memuat-ulang');
        if (e && e.code === 'AUTH_REQUIRED') return;
        wadah.innerHTML = '<div class="isi-hal pk">' + UI.kosong('Gagal memuat halaman', (e && e.message) || '', '<button class="tbl utama" id="ulangi">' + ic('refresh-cw') + ' Coba lagi</button>') + '</div>';
        $('#ulangi').onclick = function () { Router.tampilkan(); };
      });
      $('.sisi').classList.remove('buka'); var tr = $('.tirai'); if (tr) tr.remove();
    },
    muatUlang: function () { Router.tampilkan(true); },
    segarkanDiam: I.debounce(function () { if (!document.querySelector('.modal-lapis, .laci-lapis')) Router.tampilkan(true); }, 150)
  };
  function halaman(id, def) { Halaman[id] = def; }
  /** Buka halaman dengan filter/tab yang sudah diisi (dipakai pencarian global). */
  function buka(rute, h) {
    var lama = HST[rute] || {}; HST[rute] = Object.assign({}, lama, h || {});
    if (location.hash === '#/' + rute) Router.tampilkan(); else location.hash = '#/' + rute;
  }
  /** Tulis + baca ulang halaman dalam 1 panggilan (_sesudah) → layar langsung terbarui. */
  function simpan(aksi, payload, btn, opsi) {
    opsi = opsi || {};
    var muat = sekarang && sekarang.def.muat ? sekarang.def.muat(sekarang.ctx) : [];
    var sesudah = (opsi.tanpaSesudah ? [] : muat.slice(0, 5)).concat([['auth.boot', {}]]);   // data halaman + lencana menu, tetap 1 panggilan
    var jalan = function () { return T(aksi, payload, { lengkap: true, sesudah: sesudah, batasMs: opsi.batasMs }); };
    return (btn ? UI.sibuk(btn, jalan) : jalan()).then(function (res) {
      if (res.message && !opsi.diam) UI.toast(res.message, 'ok');
      if (!opsi.tanpaMuat) Router.muatUlang();
      var b = res.sesudah && res.sesudah[sesudah.length - 1];
      if (b && b.ok) terapkanLencana(b.data); else segarkanLencana();
      return res.data;
    }, function (e) { UI.galat(e); throw e; });
  }
  function muatData(ctx) { var m = sekarang.def.muat(ctx); return Promise.all(m.map(function (x) { return Q(x[0], x[1]); })); }

  /* ============================== Laci (drawer) ============================== */
  function laci(o) {
    var lapis = document.createElement('div'); lapis.className = 'laci-lapis';
    lapis.innerHTML = '<aside class="laci" role="dialog" aria-modal="true" aria-label="' + esc(o.judul) + '"><div class="laci-kepala"><h3>' + esc(o.judul) + '</h3><button class="tbl-ikon" data-tutup aria-label="Tutup">' + ic('x') + '</button></div><div class="laci-isi">' + (o.isi || '') + '</div>' + (o.kaki ? '<div class="laci-kaki">' + o.kaki + '</div>' : '') + '</aside>';
    document.body.appendChild(lapis); document.body.classList.add('ada-modal');
    var tutup = function () { lapis.classList.remove('masuk'); document.removeEventListener('keydown', esc_); setTimeout(function () { lapis.remove(); if (!$('.modal-lapis,.laci-lapis')) document.body.classList.remove('ada-modal'); }, 220); };
    var esc_ = function (e) { if (e.key === 'Escape' && !$('.modal-lapis')) tutup(); };
    document.addEventListener('keydown', esc_);
    lapis.addEventListener('click', function (e) { if (e.target === lapis || e.target.closest('[data-tutup]')) tutup(); });
    requestAnimationFrame(function () { lapis.classList.add('masuk'); var f = lapis.querySelector('.laci-isi input, .laci-isi textarea, .laci-isi select'); if (f) f.focus(); });
    return { el: lapis, tutup: tutup, $: function (s) { return lapis.querySelector(s); }, $$: function (s) { return $$(s, lapis); } };
  }

  /* ============================== Grafik SVG (tanpa pustaka) ============================== */
  var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function ringkasAngka(v) { var f = function (x) { return x.toFixed(1).replace(/\.0$/, '').replace('.', ','); }; return v >= 1e9 ? f(v / 1e9) + 'M' : v >= 1e6 ? f(v / 1e6) + 'jt' : v >= 1e3 ? Math.round(v / 1e3) + 'rb' : String(v); }
  /** Batas atas sumbu yang "bulat" agar 4 garis bantu bernilai rapi (0, 1, 2, 3, 4 · 0, 1,5jt, 3jt …). */
  function skalaRapi(m, bulat) {
    if (!(m > 0)) return 4;
    var kasar = Math.max(m, 1) / 4, p = Math.pow(10, Math.floor(Math.log(kasar) / Math.LN10)), n = kasar / p;
    var pilihan = bulat ? [1, 2, 2.5, 5, 10] : [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10], langkah = p * pilihan.filter(function (x) { return x >= n - 1e-9; })[0];
    if (bulat) langkah = Math.max(1, Math.ceil(langkah));
    return langkah * 4;
  }
  function grafikBatang(seri, opsi) {
    opsi = opsi || {}; var W = 600, H = 220, kiri = 42, bawah = 26, atas = 12, n = seri.length, maks = skalaRapi(Math.max.apply(null, seri.map(function (s) { return s.v; }).concat([0])), !opsi.rupiah);
    var gid = 'gfb' + (++NO_GRAFIK), lebar = (W - kiri - 10) / n, s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opsi.label || 'Grafik') + '"><defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F06A9B"/><stop offset="1" stop-color="#B85CD6"/></linearGradient></defs>';
    for (var i = 0; i <= 4; i++) { var y = atas + (H - atas - bawah) * i / 4; s += '<line class="garis-bantu" x1="' + kiri + '" x2="' + W + '" y1="' + y + '" y2="' + y + '"/><text x="' + (kiri - 6) + '" y="' + (y + 3) + '" text-anchor="end">' + ringkasAngka(Math.round(maks * (4 - i) / 4)) + '</text>'; }
    seri.forEach(function (d, i) {
      var h = (H - atas - bawah) * d.v / maks, x = kiri + i * lebar + lebar * .18, w = lebar * .64;
      s += '<rect x="' + x + '" y="' + (H - bawah - h) + '" width="' + w + '" height="' + Math.max(0, h) + '" rx="5" fill="url(#' + gid + ')"><title>' + esc(d.l || d.k) + ': ' + (opsi.rupiah ? rp(d.v) : d.v) + '</title></rect>';
      s += '<text x="' + (x + w / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(d.l || d.k) + '</text>';
    });
    return s + '</svg>';
  }
  function grafikGaris(seri, kunci, warna, opsi) {
    opsi = opsi || {}; var W = 600, H = 220, kiri = 34, bawah = 26, atas = 12, n = seri.length, maks = 1;
    seri.forEach(function (d) { kunci.forEach(function (k) { maks = Math.max(maks, d[k] || 0); }); });
    maks = skalaRapi(maks, true);
    var x = function (i) { return kiri + (W - kiri - 10) * i / Math.max(1, n - 1); }, y = function (v) { return H - bawah - (H - atas - bawah) * v / maks; };
    var gid = 'gfg' + (++NO_GRAFIK), s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opsi.label || 'Grafik garis') + '"><defs>' + kunci.map(function (k, j) { return '<linearGradient id="' + gid + j + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + warna[j] + '" stop-opacity=".28"/><stop offset="1" stop-color="' + warna[j] + '" stop-opacity="0"/></linearGradient>'; }).join('') + '</defs>';
    for (var i = 0; i <= 4; i++) { var yy = atas + (H - atas - bawah) * i / 4; s += '<line class="garis-bantu" x1="' + kiri + '" x2="' + W + '" y1="' + yy + '" y2="' + yy + '"/><text x="' + (kiri - 6) + '" y="' + (yy + 3) + '" text-anchor="end">' + Math.round(maks * (4 - i) / 4) + '</text>'; }
    kunci.forEach(function (k, j) {
      var p = seri.map(function (d, i) { return x(i).toFixed(1) + ',' + y(d[k] || 0).toFixed(1); });
      s += '<polygon points="' + x(0) + ',' + (H - bawah) + ' ' + p.join(' ') + ' ' + x(n - 1) + ',' + (H - bawah) + '" fill="url(#' + gid + j + ')"/><polyline points="' + p.join(' ') + '" fill="none" stroke="' + warna[j] + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
    });
    seri.forEach(function (d, i) { if (i % Math.ceil(n / 8) === 0 || i === n - 1) s += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(String(d.k).slice(8) + '/' + String(d.k).slice(5, 7)) + '</text>'; });
    return s + '</svg>';
  }
  var WARNA_DONAT = ['#F04E8C', '#9B6BE0', '#4FC3F7', '#FFB547', '#5BC98A', '#F28DB6', '#7C8CF8', '#C9A227'];
  function donat(data) {
    var k = Object.keys(data), total = k.reduce(function (a, x) { return a + data[x]; }, 0);
    if (!total) return UI.kosong('Belum ada data', '');
    var s = '<svg viewBox="0 0 42 42" role="img" aria-label="Grafik donat">', mulai = 25;
    k.forEach(function (x, i) { var p = data[x] / total * 100; s += '<circle cx="21" cy="21" r="15.9" fill="none" stroke="' + WARNA_DONAT[i % 8] + '" stroke-width="6" stroke-dasharray="' + p.toFixed(2) + ' ' + (100 - p).toFixed(2) + '" stroke-dashoffset="' + mulai.toFixed(2) + '"><title>' + esc(x) + ': ' + data[x] + '</title></circle>'; mulai = (mulai - p + 100) % 100; });
    s += '<text x="21" y="22.5" text-anchor="middle" style="font:700 6px var(--font);fill:#2D1F3D">' + total + '</text></svg>';
    return '<div class="donat-wadah">' + s + '<div class="legenda" style="display:grid;gap:6px">' + k.map(function (x, i) { return '<span><i style="background:' + WARNA_DONAT[i % 8] + '"></i>' + esc(x) + ' · <b>' + data[x] + '</b></span>'; }).join('') + '</div></div>';
  }

  /* ============================== Shell ============================== */
  function layarMasuk(pesan) {
    app.innerHTML = '<div class="layar-masuk"><div class="latar"></div><form class="kartu-masuk kaca kuat" id="fMasuk" novalidate><span class="logo">' + esc(I.CFG.APP_NAMA || 'Digitalandiandin') + '</span><h1>Panel Admin</h1><p class="sub">Kelola konten situs, klien, tagihan, WhatsApp, dan CS AI.</p>' +
      (pesan ? '<div class="lencana warn" style="justify-self:center">' + esc(pesan) + '</div>' : '') +
      '<div class="medan"><label for="email">Email</label><input class="masukan" id="email" type="text" autocomplete="username" required placeholder="email@contoh.com"></div>' +
      '<div class="medan"><label for="sandi">Kata sandi</label><input class="masukan" id="sandi" type="password" autocomplete="current-password" required></div>' +
      '<button class="tbl utama kilau nyala penuh" type="submit">' + ic('key-round') + ' Masuk</button><div class="g-masuk" id="gMasuk" hidden><span class="pemisah">atau</span><div id="gTombol"></div></div><p class="catatan">Lupa sandi? Owner bisa mereset dari menu Data & Sistem. Akses darurat: email <b>darurat</b> + sandi dari log setup.</p><a class="kembali" href="index.html">' + ic('arrow-left', 'kecil') + ' Ke situs publik</a></form></div>';
    I.API.hangatkan('admin');
    $('#fMasuk').onsubmit = function (e) {
      e.preventDefault();
      var btn = e.target.querySelector('[type=submit]');
      UI.sibuk(btn, function () { return T('auth.login', { email: $('#email').value.trim(), sandi: $('#sandi').value, appUrl: location.href }, { lengkap: true, sesudah: [['auth.boot', {}], ['dash.data', {}]] }); }).then(selesaiMasuk, UI.galat);
    };
    if (!I.API.siap()) UI.toast('Konfigurasi belum lengkap: isi GAS_API_URL di js/config.js.', 'warn');
    pasangGoogle();
  }
  /** Login + boot + dasbor sudah datang dalam 1 balasan (_sesudah). */
  function selesaiMasuk(res) {
    I.Data.hapusSemua();
    I.Sesi.simpan(res.data.token, res.data.me);
    var b = res.sesudah && res.sesudah[0], d = res.sesudah && res.sesudah[1];
    if (d && d.ok) I.Data.c[I.Data.kunci('dash.data', {})] = { d: d.data, t: Date.now(), h: I.hashData(d.data) };
    if (b && b.ok) terapkanBoot(b.data); else return I.API.panggil('auth.boot', {}).then(terapkanBoot);
    if (res.data.wajibGanti) gantiSandi(true);
  }

  /* ---------- Masuk dengan Google (Google Identity Services). Tampil hanya bila Owner sudah mengisi Client ID. */
  var KUNCI_GCID = 'da_adm_gcid';
  function pasangGoogle() {
    var lama = ''; try { lama = localStorage.getItem(KUNCI_GCID) || ''; } catch (e) { }
    if (lama) tampilkanGoogle(lama);                                   // tombol langsung tampil, tanpa menunggu server
    if (!I.API.siap()) return;
    I.API.panggil('auth.config', {}, { diam: true }).then(function (c) {
      var cid = (c && c.googleClientId) || '';
      try { if (cid) localStorage.setItem(KUNCI_GCID, cid); else localStorage.removeItem(KUNCI_GCID); } catch (e) { }
      if (cid && cid !== lama) tampilkanGoogle(cid);
      if (!cid && $('#gMasuk')) $('#gMasuk').hidden = true;
    }).catch(function () { });
  }
  var gcidAktif = '', gLebar = 0;
  window.addEventListener('resize', I.debounce(function () {       // HP diputar / jendela diubah: gambar ulang tombol agar pas lebar kartu
    var t = $('#gTombol'); if (gcidAktif && t && Math.abs((t.clientWidth || 0) - gLebar) > 24) tampilkanGoogle(gcidAktif);
  }, 250));
  function tampilkanGoogle(cid) {
    if (!$('#gMasuk')) return;
    gcidAktif = cid;
    I.Berkas.muatSkrip('https://accounts.google.com/gsi/client').then(function () {
      var w = $('#gMasuk'), t = $('#gTombol');
      if (!w || !window.google || !google.accounts || !google.accounts.id) return;
      google.accounts.id.initialize({ client_id: cid, callback: masukGoogle, ux_mode: 'popup', auto_select: false, cancel_on_tap_outside: true });
      w.hidden = false; t.innerHTML = ''; gLebar = t.clientWidth || 300;
      google.accounts.id.renderButton(t, { type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', logo_alignment: 'left', locale: 'id', width: Math.max(200, Math.min(360, gLebar)) });
    }).catch(function () { /* Google tidak terjangkau: form sandi tetap bisa dipakai */ });
  }
  function masukGoogle(r) {
    var t = $('#gTombol'); if (t) t.classList.add('sibuk');
    T('auth.google', { kredensial: r && r.credential, appUrl: location.href }, { lengkap: true, sesudah: [['auth.boot', {}], ['dash.data', {}]] })
      .then(selesaiMasuk, function (e) { if (t) t.classList.remove('sibuk'); UI.galat(e); });
  }
  function terapkanBoot(b) {
    BOOT = b; I.Sesi.simpanBoot(b);
    if (!$('.shell')) gambarShell(); else gambarMenu();
    Router.tampilkan();
    prefetchPeran();
  }
  function gambarShell() {
    app.innerHTML = '<div class="shell"><aside class="sisi" id="sisi"><a class="logo" href="#/dasbor">' + esc(BOOT.brand || 'Digitalandiandin') + '</a><span class="lencana pink peran"></span><nav class="menu" id="menu" aria-label="Menu admin"></nav>' +
      '<div class="sisi-kaki"><a class="tbl kecil" href="index.html" target="_blank" rel="noopener">' + ic('external-link') + ' Lihat situs</a><div class="pengguna-chip"><span class="av"></span><div><b class="nama"></b><small class="email"></small></div><button class="tbl-ikon kecil" id="tAkun" aria-label="Menu akun" style="margin-left:auto">' + ic('settings') + '</button></div></div></aside>' +
      '<div class="utama-panel"><header class="atas"><button class="tbl-ikon burger" id="tBurger" aria-label="Buka menu">' + ic('menu') + '</button><h1 id="judulHal"></h1><button class="tbl cari-global" id="tCari" type="button" aria-label="Cari di seluruh panel (Ctrl+K)">' + ic('search') + '<span>Cari…</span><kbd>Ctrl K</kbd></button><button class="tbl-ikon kecil" id="tSegar" aria-label="Segarkan data" title="Segarkan data">' + ic('refresh-cw') + '</button></header><main class="isi-panel" id="isi"></main></div></div>';
    gambarMenu();
    $('#tBurger').onclick = function () { $('#sisi').classList.add('buka'); var t = document.createElement('div'); t.className = 'tirai'; t.onclick = function () { $('#sisi').classList.remove('buka'); t.remove(); }; $('.shell').appendChild(t); };
    $('#tSegar').onclick = function () { I.Data.hapusSemua(); Router.tampilkan(); segarkanLencana(); };
    $('#tAkun').onclick = menuAkun;
    $('#menu').addEventListener('click', function (e) { var b = e.target.closest('.grup > button'); if (b) { var g = b.parentNode; g.classList.toggle('buka'); b.setAttribute('aria-expanded', g.classList.contains('buka')); } });
    $('#menu').addEventListener('pointerover', function (e) {
      var a = e.target.closest('a[href^="#/"]'); if (!a) return;
      var r = a.getAttribute('href').slice(2).split('/'), def = Halaman[r[0]]; if (!def || !def.muat || def._niat === a.href) return;
      def._niat = a.href; try { I.Data.prefetch(def.muat({ sub: r[1] || '', q: {}, h: {} }), true); } catch (x) { }
    });
  }
  function gambarMenu() {
    var me = BOOT.me || {}, l = BOOT.lencana || {};
    $('.peran').textContent = me.peran === 'owner' ? 'Owner' : 'Customer Service';
    $('.pengguna-chip .av').textContent = (me.nama || '?').charAt(0).toUpperCase();
    $('.pengguna-chip .nama').textContent = me.nama || ''; $('.pengguna-chip .email').textContent = me.email || '';
    var jumlah = function (k) { return k && l[k] ? '<span class="jumlah">' + l[k] + '</span>' : ''; };
    $('#menu').innerHTML = MENU.filter(function (m) { return m.judul || boleh(m.peran); }).map(function (m) {
      if (m.judul) return '<div class="judul-grup">' + esc(m.judul) + '</div>';
      if (m.grup) { var sub = m.sub.filter(function (s) { return boleh(s.peran); }); return '<div class="grup' + (/^#\/data/.test(location.hash) ? ' buka' : '') + '"><button type="button" aria-expanded="false">' + ic(m.ikon) + '<span>' + esc(m.l) + '</span>' + ic('chevron-down', 'panah') + '</button><div class="sub">' + sub.map(function (s) { return '<a href="#/' + s.id + '">' + esc(s.l) + '</a>'; }).join('') + '</div></div>'; }
      return '<a href="#/' + m.id + '">' + ic(m.ikon) + '<span>' + esc(m.l) + '</span>' + jumlah(m.lencana) + '</a>';
    }).join('');
    var judulGrup = $$('#menu .judul-grup');
    judulGrup.forEach(function (j) { var n = j.nextElementSibling; if (!n || n.classList.contains('judul-grup')) j.remove(); });
  }
  function terapkanLencana(b) {
    BOOT = b; I.Sesi.simpanBoot(b);
    if (!$('#menu')) return;
    var buka = $$('.menu .grup.buka').length > 0, h = location.hash; gambarMenu();
    if (buka) $$('.menu .grup').forEach(function (g) { g.classList.add('buka'); });
    $$('.menu a').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('href') === h || h.indexOf(a.getAttribute('href') + '?') === 0); });
  }
  function segarkanLencana() { I.API.panggil('auth.boot', { _fresh: true }, { diam: true }).then(terapkanLencana).catch(function () { }); }
  var navTerakhir = 0; window.addEventListener('hashchange', function () { navTerakhir = Date.now(); });
  function prefetchPeran() {
    var daftar = [];
    var ambil = function (ids) { var a = []; ids.forEach(function (x) { var r = x.split('/'), d = Halaman[r[0]]; if (d && d.muat && boleh(d.peran) && (!d.subPeran || d.subPeran(r[1] || ''))) { try { a = a.concat(d.muat({ sub: r[1] || '', q: {}, h: {} })); } catch (e) { } } }); return a; };
    I.Data.prefetch(ambil(['dasbor', 'leads', 'tagihan', 'crm']));
    // gelombang kedua (idle, ±3 dtk): menu lain ikut siap agar setiap klik terasa instan; tetap 1–2 batch
    // ditunda bila pengguna baru saja pindah menu, agar tidak berebut jaringan dengan klik pengguna
    var gelombang2 = function () { if (Date.now() - navTerakhir < 2500) { setTimeout(gelombang2, 1500); return; } I.Data.prefetch(ambil(['data/Hero', 'data/Portofolio', 'data/Layanan', 'data/Testimoni', 'data/Faq', 'studio', 'klien', 'wa'])); };
    setTimeout(gelombang2, 3000);
  }
  function menuAkun() {
    var m = UI.modal({ judul: 'Akun', isi: '<div class="pengguna-chip"><span class="av">' + esc((BOOT.me.nama || '?').charAt(0)) + '</span><div><b>' + esc(BOOT.me.nama) + '</b><small>' + esc(BOOT.me.email) + ' · ' + esc(BOOT.me.peran) + '</small></div></div>' +
      '<button class="tbl penuh" id="aSandi">' + ic('key-round') + ' Ganti kata sandi</button><button class="tbl penuh" id="aSemua">' + ic('shield-check') + ' Keluar dari semua perangkat lain</button><button class="tbl bahaya penuh" id="aKeluar">' + ic('log-out') + ' Keluar</button><p class="kecil">Versi server: ' + esc(BOOT.versi || '-') + ' · respons terakhir ' + I.API.lastMs + ' ms</p>' });
    m.$('#aSandi').onclick = function () { m.tutup(); gantiSandi(false); };
    m.$('#aSemua').onclick = function (e) { UI.sibuk(e.currentTarget, function () { return T('auth.keluarSemua', {}, { tanpaEpoch: true }); }).then(function () { UI.toast('Semua sesi diakhiri. Silakan masuk lagi.', 'ok'); I.Sesi.hapus(); location.reload(); }, UI.galat); };
    m.$('#aKeluar').onclick = function () { I.Sesi.hapus(); location.hash = ''; location.reload(); };
  }
  function gantiSandi(wajib) {
    var m = UI.modal({ judul: wajib ? 'Wajib ganti kata sandi awal' : 'Ganti kata sandi', isi: (wajib ? '<p class="lencana warn">Kata sandi awal dari log setup harus diganti sekarang.</p>' : '') +
      '<div class="medan"><label for="gSandiLama">Kata sandi saat ini</label><input class="masukan" id="gSandiLama" type="password" autocomplete="current-password"></div><div class="medan"><label for="gSandiBaru">Kata sandi baru</label><input class="masukan" id="gSandiBaru" type="password" autocomplete="new-password"><span class="bantu">Minimal 8 karakter berisi huruf & angka.</span></div>',
      kaki: '<button class="tbl utama" id="gSandiSimpan">Simpan</button>' });
    m.$('#gSandiSimpan').onclick = function (e) { UI.sibuk(e.currentTarget, function () { return T('auth.ganti', { lama: m.$('#gSandiLama').value, baru: m.$('#gSandiBaru').value }, { tanpaEpoch: true }); }).then(function () { m.tutup(); UI.toast('Kata sandi diganti.', 'ok'); }, UI.galat); };
  }

  /* ============================== Dasbor ============================== */
  halaman('dasbor', {
    judul: 'Dasbor', ikon: 'layout-dashboard', peran: ADM,
    muat: function () { return [['dash.data', {}]]; },
    render: function (ctx) {
      return muatData(ctx).then(function (h) {
        var d = h[0], k = d.kpi, delta = k.leadsLalu ? Math.round((k.leadsBln - k.leadsLalu) / k.leadsLalu * 100) : (k.leadsBln ? 100 : 0);
        var dp = k.pendapatanLalu ? Math.round((k.pendapatanBln - k.pendapatanLalu) / k.pendapatanLalu * 100) : 0;
        var kpi = function (ikon, label, nilai, ket, ke) { return '<div class="pk kpi' + (ke ? ' klik' : '') + '"' + (ke ? ' data-ke="' + ke + '"' : '') + '><span class="ikon">' + ic(ikon) + '</span><span class="label">' + label + '</span><span class="nilai">' + nilai + '</span><span class="ket">' + ket + '</span></div>'; };
        ctx.el.innerHTML = '<div class="alat"><span class="kecil">Data per ' + I.tgl(new Date().toISOString().slice(0, 10)) + '</span><span style="margin-left:auto"></span><button class="tbl kecil" id="dXls">' + ic('file-spreadsheet') + ' Ekspor Excel</button><button class="tbl kecil" id="dPdf">' + ic('printer') + ' Cetak / PDF</button></div>' +
          '<div class="kpi-grid">' + kpi('inbox', 'Leads bulan ini', k.leadsBln, '<span class="' + (delta >= 0 ? 'naik' : 'turun') + '">' + (delta >= 0 ? '+' : '') + delta + '%</span> vs bulan lalu', 'leads') +
          kpi('briefcase', 'Pesanan aktif', k.pesananAktif, k.jatuhMinggu + ' target minggu ini', 'klien') + kpi('receipt', 'Belum lunas', rp(k.belumLunas), k.belumLunasN + ' tagihan', 'tagihan?tab=tagihan') +
          kpi('banknote', 'Pendapatan bulan ini', rp(k.pendapatanBln), (dp >= 0 ? '+' : '') + dp + '% vs bulan lalu', 'tagihan?tab=riwayat') + kpi('upload', 'Bukti menunggu', k.buktiMenunggu, 'perlu diverifikasi', 'tagihan') + kpi('globe', 'Kunjungan 30 hari', k.kunjungan30, 'pengunjung unik per sesi', '') + '</div>' +
          '<div class="dua-kolom"><div class="pk"><div class="pk-kepala"><h2>' + ic('chart-column') + ' Pendapatan 12 bulan</h2><span class="kecil">dari pembayaran terverifikasi</span></div>' + grafikBatang(d.seriBulan.map(function (s) { return { k: s.k, l: BULAN[Number(s.k.slice(5)) - 1], v: s.v }; }), { rupiah: true, label: 'Pendapatan per bulan' }) + '</div>' +
          '<div class="pk"><div class="pk-kepala"><h2>' + ic('chart-pie') + ' Lead per paket</h2></div>' + donat(d.perLayanan) + '</div></div>' +
          '<div class="dua-kolom" style="margin-top:16px"><div class="pk"><div class="pk-kepala"><h2>' + ic('chart-line') + ' 30 hari terakhir</h2><div class="legenda"><span><i style="background:#F04E8C"></i>Kunjungan</span><span><i style="background:#25D366"></i>Klik WA</span><span><i style="background:#9B6BE0"></i>Lead</span><span><i style="background:#4FC3F7"></i>Chat AI</span></div></div>' + grafikGaris(d.seriHari, ['kunjungan', 'wa', 'lead', 'chat'], ['#F04E8C', '#25D366', '#9B6BE0', '#4FC3F7'], { label: 'Aktivitas 30 hari' }) + '</div>' +
          '<div class="pk"><div class="pk-kepala"><h2>' + ic('briefcase') + ' Pesanan per status</h2></div>' + donat(d.perStatus) + '</div></div>' +
          '<div class="pk" style="margin-top:16px"><div class="pk-kepala"><h2>' + ic('receipt') + ' Tagihan terbaru</h2><a class="tbl kecil" href="#/tagihan?tab=tagihan">Lihat semua ' + ic('arrow-right', 'kecil') + '</a></div>' +
          (d.tagihanTerbaru.length ? '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>No.</th><th>Klien</th><th>Jumlah</th><th>Jatuh tempo</th><th>Status</th></tr></thead><tbody>' + d.tagihanTerbaru.map(function (t) { return '<tr><td class="mono">' + esc(t.no) + '</td><td>' + esc(t.klien) + '</td><td>' + rp(t.jumlah) + '</td><td>' + I.tgl(t.jatuhTempo) + '</td><td>' + Adm.status(t.status) + '</td></tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada tagihan', 'Buat pesanan lalu terbitkan tagihan dari menu Klien & Pesanan.')) + '</div>';
        ctx.el.addEventListener('click', function (e) { var c = e.target.closest('[data-ke]'); if (c && c.getAttribute('data-ke')) location.hash = '#/' + c.getAttribute('data-ke'); });
        $('#dPdf', ctx.el).onclick = function () { print(); };
        $('#dXls', ctx.el).onclick = function () {
          Q('tagihan.list', {}).then(function (rows) {
            I.Berkas.excel('Laporan-' + new Date().toISOString().slice(0, 10), [{ label: 'No. Tagihan', k: 'noTagihan' }, { label: 'Klien', k: 'klien' }, { label: 'Pesanan', k: 'noPesanan' }, { label: 'Uraian', k: 'nama' }, { label: 'Jumlah', k: 'jumlah' }, { label: 'Jatuh Tempo', k: 'jatuhTempo' }, { label: 'Status', k: 'status' }, { label: 'Lunas', k: 'lunas' }], rows);
          }, UI.galat);
        };
      });
    }
  });

  /* ============================== Kelola Data (dropdown) ============================== */
  var KD = {
    Hero: { judul: 'Hero Slide', ikon: 'images', bantu: 'Tiap slide = 1 gambar latar dunia + teks. ≥2 slide aktif → hero berganti otomatis tiap 7 detik.', thumb: 'gambar', saklar: 'aktif', ringkas: function (r) { return [r.judul + ' ' + r.aksen, r.skrip]; }, kolom: [
      { k: 'eyebrow', l: 'Teks kecil di atas judul', ph: 'HEY, WELCOME ✦' }, { k: 'judul', l: 'Judul baris 1', wajib: 1 }, { k: 'aksen', l: 'Judul baris 2 (warna pink)' }, { k: 'skrip', l: 'Judul baris 3 (huruf tulisan tangan)' },
      { k: 'sub', l: 'Paragraf singkat', t: 'area' }, { k: 'gambar', l: 'Gambar latar dunia (rasio ±16:9, min. 1600 px)', t: 'gambar', maks: 1 }, { k: 'aktif', l: 'Tampilkan slide ini', t: 'saklar' }] },
    Portofolio: { judul: 'Portofolio', ikon: 'laptop', bantu: 'Tambahkan beberapa gambar per proyek — kartu di situs berganti gambar otomatis (slideshow).', thumb: 'gambar', saklar: 'tampil', ringkas: function (r) { return [r.judul, (r.kategori || '-') + ' · ' + (r.tahun || '') + (ya(r.unggulan) ? ' · ★ unggulan' : '')]; }, kolom: [
      { k: 'judul', l: 'Judul proyek', wajib: 1 }, { k: 'kategori', l: 'Kategori (untuk filter)', ph: 'mis. Dashboard Instansi' }, { k: 'ringkas', l: 'Ringkasan 1 kalimat' }, { k: 'deskripsi', l: 'Deskripsi lengkap (tampil di pop-up)', t: 'area' },
      { k: 'klien', l: 'Nama klien (opsional, sesuai izin)' }, { k: 'tahun', l: 'Tahun' }, { k: 'gambar', l: 'Galeri gambar (bisa lebih dari satu)', t: 'gambar', maks: 8 }, { k: 'demo', l: 'Tautan demo (opsional)', ph: 'https://…' },
      { k: 'teknologi', l: 'Teknologi (pisahkan dengan koma)' }, { k: 'unggulan', l: 'Tandai sebagai unggulan', t: 'saklar' }, { k: 'tampil', l: 'Tampilkan di situs', t: 'saklar' }] },
    Layanan: { judul: 'Produk & Layanan', ikon: 'package', bantu: 'Harga promo diisi → harga normal tampil dicoret otomatis. Beberapa gambar → slideshow di kartu paket.', thumb: 'gambar', saklar: 'aktif', ringkas: function (r) { return [r.nama + (r.label ? ' · ' + r.label : ''), (Number(r.hargaPromo) ? rp(r.hargaPromo) + ' (normal ' + rp(r.hargaNormal) + ')' : rp(r.hargaNormal))]; }, kolom: [
      { k: 'nama', l: 'Nama paket', wajib: 1 }, { k: 'ringkas', l: 'Ringkasan' }, { k: 'hargaNormal', l: 'Harga normal (Rp)', t: 'angka' }, { k: 'hargaPromo', l: 'Harga promo (Rp, kosong = tanpa promo)', t: 'angka' },
      { k: 'satuan', l: 'Satuan', ph: 'sekali bayar / per bulan / mulai dari' }, { k: 'fitur', l: 'Fitur (satu per baris)', t: 'area' }, { k: 'bonus', l: 'Bonus (satu per baris)', t: 'area' }, { k: 'gambar', l: 'Gambar paket (bisa lebih dari satu)', t: 'gambar', maks: 6 },
      { k: 'label', l: 'Label sorotan (mis. Paling Laris)' }, { k: 'ctaTeks', l: 'Teks tombol', ph: 'Pesan Paket Ini' }, { k: 'aktif', l: 'Tampilkan di situs', t: 'saklar' }] },
    Testimoni: { judul: 'Testimoni', ikon: 'quote', bantu: 'Testimoni hanya tampil bila "Izin klien" dan "Tampilkan" sama-sama aktif. Samarkan nomor telepon di tangkapan layar.', thumb: 'foto', saklar: 'tampil', ringkas: function (r) { return [r.nama + ' · ' + '★'.repeat(Number(r.rating) || 5), (ya(r.izin) ? '' : '⚠ belum ada izin · ') + String(r.isi || '').slice(0, 90)]; }, kolom: [
      { k: 'nama', l: 'Nama klien', wajib: 1 }, { k: 'peran', l: 'Jabatan / usaha' }, { k: 'isi', l: 'Isi ulasan', t: 'area', wajib: 1 }, { k: 'rating', l: 'Rating', t: 'pilih', opsi: ['5', '4', '3', '2', '1'] },
      { k: 'foto', l: 'Foto klien (opsional)', t: 'gambar', maks: 1 }, { k: 'bukti', l: 'Tangkapan layar chat (opsional)', t: 'gambar', maks: 1 }, { k: 'proyek', l: 'Proyek / paket' }, { k: 'tanggal', l: 'Tanggal (YYYY-MM)', ph: '2026-12' },
      { k: 'izin', l: 'Klien sudah memberi izin tampil', t: 'saklar' }, { k: 'tampil', l: 'Tampilkan di situs', t: 'saklar' }] },
    Jasa: { judul: 'Jenis Layanan', ikon: 'sparkles', bantu: 'Kartu di seksi "Layanan" landing page (urutkan dengan tombol ▲▼). Isi Kategori portofolio yang cocok agar kartu menampilkan "N proyek" dan bisa diklik ke contohnya.', saklar: 'tampil', ikonKolom: 'ikon', ringkas: function (r) { return [r.judul, r.kategori ? 'Portofolio: ' + r.kategori : 'Tanpa kategori → tombol konsultasi WA']; }, kolom: [
      { k: 'judul', l: 'Nama layanan', wajib: 1 }, { k: 'ikon', l: 'Ikon', t: 'ikon', opsi: ['code', 'gauge', 'rocket', 'users', 'whatsapp', 'wrench', 'sparkles', 'layout-dashboard', 'shield-check', 'smartphone', 'map', 'receipt', 'chart-column', 'database', 'qr-code', 'bot', 'palette', 'globe'] },
      { k: 'deskripsi', l: 'Deskripsi singkat (1–2 kalimat)', t: 'area' }, { k: 'kategori', l: 'Kategori portofolio terkait (pisahkan dengan koma)', ph: 'mis. Dashboard Instansi, Monitoring' },
      { k: 'tampil', l: 'Tampilkan di situs', t: 'saklar' }] },
    LogoKlien: { judul: 'Logo Klien', ikon: 'handshake', bantu: 'Pasang logo hanya dengan izin pemiliknya. Seksi "Dipercaya oleh" muncul otomatis bila ada logo; 5 logo atau lebih akan bergerak pelan.', thumb: 'gambar', saklar: 'tampil', ringkas: function (r) { return [r.nama, r.tautan || 'tanpa tautan']; }, kolom: [
      { k: 'nama', l: 'Nama instansi / usaha', wajib: 1 }, { k: 'gambar', l: 'Logo (PNG transparan disarankan)', t: 'gambar', maks: 1 }, { k: 'tautan', l: 'Tautan situs (opsional)', ph: 'https://…' },
      { k: 'tampil', l: 'Tampilkan di situs', t: 'saklar' }] },
    Faq: { judul: 'FAQ', ikon: 'circle-help', bantu: 'FAQ juga dipakai CS AI sebagai pengetahuan.', saklar: 'aktif', ringkas: function (r) { return [r.tanya, String(r.jawab || '').slice(0, 100)]; }, kolom: [
      { k: 'tanya', l: 'Pertanyaan', wajib: 1 }, { k: 'jawab', l: 'Jawaban', t: 'area', wajib: 1 }, { k: 'aktif', l: 'Tampilkan', t: 'saklar' }] },
    KB_AI: { judul: 'Pengetahuan CS AI', ikon: 'brain', bantu: 'Tambahan pengetahuan khusus untuk CS AI (selain data situs yang sudah dibaca otomatis).', saklar: 'aktif', ringkas: function (r) { return [r.judul, String(r.isi || '').slice(0, 100)]; }, kolom: [
      { k: 'judul', l: 'Topik', wajib: 1 }, { k: 'isi', l: 'Isi pengetahuan', t: 'area', wajib: 1 }, { k: 'aktif', l: 'Aktif', t: 'saklar' }] }
  };
  function ya(v) { return /^(ya|true|1|aktif)$/i.test(String(v)); }
  function gambarUtama(v) { return String(v || '').split(/\n/)[0] || ''; }

  function daftarKelola(tabel, ctx) {
    var K = KD[tabel];
    return Q('data.list', { tabel: tabel }).then(function (rows) {
      if (ctx.basi()) return;
      var q = (ctx.h.cari || '').toLowerCase(), tampil = rows.filter(function (r) { return !q || JSON.stringify(r).toLowerCase().indexOf(q) > -1; });
      ctx.el.innerHTML = '<div class="pk"><div class="pk-kepala"><h2>' + ic(K.ikon) + ' ' + esc(K.judul) + ' <span class="lencana">' + rows.length + '</span></h2><div class="baris"><a class="tbl kecil" href="index.html" target="_blank" rel="noopener">' + ic('eye') + ' Lihat di situs</a><button class="tbl utama kecil kilau" data-tambah>' + ic('plus') + ' Tambah</button></div></div>' +
        '<p class="kecil" style="margin:-6px 0 12px">' + esc(K.bantu || '') + '</p><div class="alat"><div class="cari">' + ic('search') + '<input class="masukan" type="search" placeholder="Cari…" value="' + esc(ctx.h.cari || '') + '" data-cari></div></div>' +
        (tampil.length ? '<div class="daftar-data">' + tampil.map(function (r, i) {
          var rk = K.ringkas(r), th = K.thumb ? gambarUtama(r[K.thumb]) : '';
          return '<div class="baris-data' + (K.saklar && !ya(r[K.saklar]) ? ' redup' : '') + '" data-id="' + esc(r.id) + '"><div class="urut">' + (q ? '' : '<button data-naik aria-label="Naikkan"' + (i === 0 ? ' disabled' : '') + '>' + ic('chevron-up', 'kecil') + '</button><button data-turun aria-label="Turunkan"' + (i === tampil.length - 1 ? ' disabled' : '') + '>' + ic('chevron-down', 'kecil') + '</button>') + '</div>' +
            (K.thumb ? (th ? '<img class="thumb" src="' + esc(I.gbr(th, 200)) + '" alt="" loading="lazy">' : '<span class="thumb" style="display:grid;place-items:center">' + ic('image', 'kecil') + '</span>') : K.ikonKolom ? '<span class="thumb" style="display:grid;place-items:center;color:var(--pink-teks);background:var(--pink-lembut)">' + ic(window.IKON_ADA && window.IKON_ADA(r[K.ikonKolom]) ? r[K.ikonKolom] : 'sparkles') + '</span>' : '<span></span>') +
            '<div style="min-width:0"><b>' + esc(rk[0]) + '</b><small>' + esc(rk[1] || '') + '</small></div><div class="baris aksi-d">' + (K.saklar ? '<label class="saklar" title="Tampilkan"><input type="checkbox" data-saklar' + (ya(r[K.saklar]) ? ' checked' : '') + ' aria-label="Tampilkan"><span></span></label>' : '') +
            '<button class="tbl-ikon kecil" data-ubah aria-label="Ubah">' + ic('pencil') + '</button><button class="tbl-ikon kecil" data-hapus aria-label="Hapus">' + ic('trash-2') + '</button></div></div>';
        }).join('') + '</div>' : UI.kosong(q ? 'Tidak ada yang cocok' : 'Belum ada data', q ? 'Coba kata kunci lain.' : 'Klik Tambah untuk mengisi.')) + '</div>';
      var el = ctx.el;
      $('[data-cari]', el).addEventListener('input', I.debounce(function (e) { ctx.h.cari = e.target.value; Router.muatUlang(); }, 300));
      el.addEventListener('click', function (e) {
        if (e.target.closest('[data-tambah]')) return formKelola(tabel, null);
        var b = e.target.closest('.baris-data'); if (!b) return; var id = b.getAttribute('data-id'), r = rows.find(function (x) { return x.id === id; });
        if (e.target.closest('[data-ubah]')) return formKelola(tabel, r);
        if (e.target.closest('[data-hapus]')) return UI.konfirmasi('Hapus <b>' + esc(K.ringkas(r)[0]) + '</b>? Tindakan ini tidak bisa dibatalkan.', { bahaya: true, ok: 'Hapus' }).then(function (y) { if (y) simpan('data.hapus', { tabel: tabel, id: id }); });
        var naik = e.target.closest('[data-naik]'), turun = e.target.closest('[data-turun]');
        if (naik || turun) { var ids = rows.map(function (x) { return x.id; }), i = ids.indexOf(id), j = naik ? i - 1 : i + 1; var t = ids[i]; ids[i] = ids[j]; ids[j] = t; simpan('data.urut', { tabel: tabel, ids: ids }, null, { diam: true }); }
      });
      el.addEventListener('change', function (e) {
        var s = e.target.closest('[data-saklar]'); if (!s) return; var id = s.closest('.baris-data').getAttribute('data-id'), row = {}; row[K.saklar] = s.checked ? 'ya' : 'tidak';
        simpan('data.simpan', { tabel: tabel, id: id, row: row }, null, { diam: true }).catch(function () { s.checked = !s.checked; });
      });
    });
  }
  function medanHtml(c, nilai, id) {
    var v = nilai == null ? '' : nilai, nm = 'f_' + c.k;
    var lbl = '<label for="' + nm + '"' + (c.wajib ? ' class="wajib"' : '') + '>' + esc(c.l) + '</label>';
    if (c.t === 'area') return '<div class="medan">' + lbl + '<textarea class="masukan" id="' + nm + '" data-k="' + c.k + '" rows="4" placeholder="' + esc(c.ph || '') + '">' + esc(v) + '</textarea></div>';
    if (c.t === 'saklar') return '<label class="baris" style="justify-content:space-between;padding:6px 0"><span style="font-weight:600;font-size:13.5px">' + esc(c.l) + '</span><span class="saklar"><input type="checkbox" data-k="' + c.k + '"' + (id ? (ya(v) ? ' checked' : '') : ' checked') + '><span></span></span></label>';
    if (c.t === 'pilih') return '<div class="medan">' + lbl + '<select class="masukan" id="' + nm + '" data-k="' + c.k + '">' + c.opsi.map(function (o) { return '<option' + (String(v || c.opsi[0]) === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></div>';
    if (c.t === 'ikon') { var pilih = v || c.opsi[0]; return '<div class="medan"><span class="lbl">' + esc(c.l) + '</span><input type="hidden" data-k="' + c.k + '" value="' + esc(pilih) + '"><div class="pilih-ikon" role="radiogroup" aria-label="' + esc(c.l) + '">' + c.opsi.filter(function (o) { return !window.IKON_ADA || window.IKON_ADA(o); }).map(function (o) { return '<button type="button" role="radio" aria-checked="' + (o === pilih) + '" aria-label="' + esc(o) + '" title="' + esc(o) + '" data-ikon-pilih="' + esc(o) + '"' + (o === pilih ? ' class="aktif"' : '') + '>' + ic(o) + '</button>'; }).join('') + '</div></div>'; }
    if (c.t === 'gambar') return '<div class="medan"><span class="lbl">' + esc(c.l) + '</span><div class="gambar-daftar" data-gambar="' + c.k + '" data-maks="' + (c.maks || 1) + '"></div><div class="baris"><input class="masukan" style="flex:1;min-width:180px" placeholder="…atau tempel URL gambar lalu Enter" data-urlg="' + c.k + '"></div><span class="bantu">Gambar dikompres otomatis sebelum diunggah ke Google Drive.</span></div>';
    return '<div class="medan">' + lbl + '<input class="masukan" id="' + nm + '" data-k="' + c.k + '"' + (c.t === 'angka' ? ' inputmode="numeric"' : '') + ' value="' + esc(v) + '" placeholder="' + esc(c.ph || '') + '"></div>';
  }
  /** Widget gambar: unggah banyak (kompres → Drive), urutkan, hapus, atau tempel URL. */
  function pasangGambar(akar, nilaiAwal) {
    $$('[data-gambar]', akar).forEach(function (w) {
      var k = w.getAttribute('data-gambar'), maks = Number(w.getAttribute('data-maks')), daftar = String(nilaiAwal[k] || '').split(/\n/).filter(String);
      var gambar = function () {
        w.innerHTML = daftar.map(function (u, i) { return '<div class="gambar-item"><img src="' + esc(I.gbr(u, 300)) + '" alt=""><div class="alat-g"><button type="button" data-kiri="' + i + '" aria-label="Geser ke kiri"' + (i ? '' : ' disabled') + '>' + ic('chevron-left') + '</button><button type="button" data-buang="' + i + '" aria-label="Hapus gambar">' + ic('x') + '</button></div></div>'; }).join('') +
          (daftar.length < maks ? '<label class="gambar-tambah">' + ic('upload') + '<span>Tambah gambar</span><input type="file" accept="image/*" ' + (maks > 1 ? 'multiple' : '') + ' hidden></label>' : '');
        w._nilai = daftar.join('\n');
      };
      gambar();
      w.addEventListener('click', function (e) {
        var b = e.target.closest('[data-buang]'), l = e.target.closest('[data-kiri]');
        if (b) { daftar.splice(Number(b.getAttribute('data-buang')), 1); gambar(); }
        if (l) { var i = Number(l.getAttribute('data-kiri')), t = daftar[i]; daftar[i] = daftar[i - 1]; daftar[i - 1] = t; gambar(); }
      });
      w.addEventListener('change', function (e) {
        var inp = e.target.closest('input[type=file]'); if (!inp) return;
        var files = Array.prototype.slice.call(inp.files, 0, maks - daftar.length), lbl = w.querySelector('.gambar-tambah');
        if (lbl) lbl.innerHTML = '<span class="kecil">Mengunggah…</span>';
        files.reduce(function (p, f) { return p.then(function () { return I.Berkas.gambar(f, 1800, .84).then(function (b) { return T('media.unggah', { nama: b.nama, mime: b.mime, data: b.data }, { tanpaEpoch: true, batasMs: 90000 }); }).then(function (r) { daftar.push(r.url); }); }); }, Promise.resolve())
          .then(function () { gambar(); UI.toast('Gambar terunggah.', 'ok'); }, function (er) { gambar(); UI.galat(er); });
      });
      var u = akar.querySelector('[data-urlg="' + k + '"]');
      if (u) u.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var v = u.value.trim(); if (!/^https?:\/\/|^img\//.test(v)) { UI.toast('URL harus diawali https://', 'warn'); return; } if (daftar.length >= maks) daftar.pop(); daftar.push(v); u.value = ''; gambar(); } });
    });
  }
  function ambilNilai(akar) {
    var o = {};
    $$('[data-k]', akar).forEach(function (e) { o[e.getAttribute('data-k')] = e.type === 'checkbox' ? (e.checked ? 'ya' : 'tidak') : e.value; });
    $$('[data-gambar]', akar).forEach(function (w) { o[w.getAttribute('data-gambar')] = w._nilai || ''; });
    return o;
  }
  function tampilSalah(akar, fields) {
    $$('.pesan-salah', akar).forEach(function (x) { x.remove(); }); $$('.salah', akar).forEach(function (x) { x.classList.remove('salah'); });
    Object.keys(fields || {}).forEach(function (k) { var e = akar.querySelector('[data-k="' + k + '"]'); if (e) { e.classList.add('salah'); e.insertAdjacentHTML('afterend', '<span class="pesan-salah">' + ic('circle-alert', 'kecil') + esc(fields[k]) + '</span>'); } });
    var s = akar.querySelector('.salah'); if (s) s.focus();
  }
  function formKelola(tabel, r) {
    var K = KD[tabel], id = r && r.id;
    var l = laci({ judul: (id ? 'Ubah ' : 'Tambah ') + K.judul, isi: K.kolom.map(function (c) { return medanHtml(c, r ? r[c.k] : '', id); }).join(''), kaki: '<button class="tbl" data-tutup>Batal</button><button class="tbl utama kilau" data-simpan>' + ic('check') + ' Simpan</button>' });
    pasangGambar(l.el, r || {});
    l.el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ikon-pilih]'); if (!b) return;
      var w = b.parentNode; w.previousElementSibling.value = b.getAttribute('data-ikon-pilih');
      $$('[data-ikon-pilih]', w).forEach(function (x) { var on = x === b; x.classList.toggle('aktif', on); x.setAttribute('aria-checked', on); });
    });
    l.$('[data-simpan]').onclick = function (e) {
      var row = ambilNilai(l.el);
      simpan('data.simpan', { tabel: tabel, id: id || '', row: row }, e.currentTarget).then(function () { l.tutup(); }, function (er) { if (er.fields) tampilSalah(l.el, er.fields); });
    };
  }
  halaman('data', {
    judul: function (sub) { return (KD[sub] || {}).judul || 'Kelola Data'; }, ikon: 'database', peran: ADM,
    subPeran: function (sub) { return !!KD[sub] && sub !== 'KB_AI' && (sub === 'Testimoni' || sub === 'Faq' || peran() === 'owner'); },
    muat: function (ctx) { return [['data.list', { tabel: ctx.sub || 'Portofolio' }]]; },
    render: function (ctx) { return daftarKelola(ctx.sub, ctx); }
  });

  /* ============================== Studio Konten ============================== */
  var KELOMPOK = [['identitas', 'Identitas & Kontak', 'badge-check'], ['dunia', 'Panel Dunia (HUD)', 'map'], ['seksi', 'Teks Seksi Halaman', 'file-text'], ['promo', 'Promo & Pembayaran', 'gift'], ['efek', 'Efek & SEO', 'sparkles'], ['cs', 'CS AI', 'bot']];
  var GAMBAR_SET = { LOGO_URL: 1, PROFIL_FOTO: 1 }, BERKAS_SET = { CV_URL: 'application/pdf', MUSIK_URL: 'audio/mpeg' };
  halaman('studio', {
    judul: 'Studio Konten', ikon: 'palette', peran: OWN,
    muat: function () { return [['konten.get', {}]]; },
    render: function (ctx) {
      return muatData(ctx).then(function (h) {
        var semua = h[0].filter(function (x) { return x.kelompok !== 'privat'; }), aktif = ctx.h.tab || 'identitas', ubah = ctx.h.ubah = ctx.h.ubah || {};
        var daftar = semua.filter(function (x) { return x.kelompok === aktif; });
        var medan = function (x) {
          var v = x.kunci in ubah ? ubah[x.kunci] : x.nilai, multi = /\n/.test(x.bawaan) || /ISI|STAT|ALUR|CALLOUT|METODE|BADGES|TECH|SOSIAL|PRIVASI|INSTRUKSI|SAPAAN/.test(x.kunci), yatidak = /^(ya|tidak)$/.test(x.bawaan);
          var inp = yatidak ? '<label class="saklar"><input type="checkbox" data-set="' + x.kunci + '"' + (v === 'ya' ? ' checked' : '') + '><span></span></label>'
            : multi ? '<textarea class="masukan" rows="' + Math.min(8, Math.max(3, String(v).split('\n').length + 1)) + '" data-set="' + x.kunci + '">' + esc(v) + '</textarea>'
            : '<input class="masukan" data-set="' + x.kunci + '" value="' + esc(v) + '">';
          var unggah = GAMBAR_SET[x.kunci] || BERKAS_SET[x.kunci] ? '<label class="tbl kecil">' + ic('upload') + ' Unggah<input type="file" hidden data-unggah="' + x.kunci + '" accept="' + (GAMBAR_SET[x.kunci] ? 'image/*' : BERKAS_SET[x.kunci]) + '"></label>' : '';
          var pratinjau = GAMBAR_SET[x.kunci] && v ? '<img class="thumb" src="' + esc(I.gbr(v, 200)) + '" alt="">' : '';
          return '<div class="medan-studio' + (x.kunci in ubah ? ' berubah' : '') + '"><div class="baris antara"><label style="font-weight:600;font-size:13.5px">' + esc(x.ket) + '</label><span class="kunci">' + x.kunci + '</span></div><div class="baris" style="flex-wrap:nowrap;align-items:flex-start">' + pratinjau + '<div style="flex:1">' + inp + '</div>' + unggah + '</div>' + (x.nilai !== x.bawaan && !yatidak ? '<button class="tbl mini" style="justify-self:start" data-bawaan="' + x.kunci + '">' + ic('refresh-cw', 'kecil') + ' Kembalikan bawaan</button>' : '') + '</div>';
        };
        var nUbah = Object.keys(ubah).length;
        ctx.el.innerHTML = '<div class="studio-grid"><nav class="studio-tab" aria-label="Kelompok pengaturan">' + KELOMPOK.map(function (k) { return '<button type="button" data-tab="' + k[0] + '"' + (k[0] === aktif ? ' class="aktif"' : '') + '>' + ic(k[2]) + esc(k[1]) + '</button>'; }).join('') +
          '<a class="tbl kecil" href="index.html" target="_blank" rel="noopener" style="margin-top:8px">' + ic('eye') + ' Pratinjau situs</a></nav><div class="pk"><div class="pk-kepala"><h2>' + ic(KELOMPOK.filter(function (k) { return k[0] === aktif; })[0][2]) + ' ' + esc(KELOMPOK.filter(function (k) { return k[0] === aktif; })[0][1]) + '</h2></div>' +
          (aktif === 'dunia' ? '<p class="kecil" style="margin-bottom:8px">Posisi kartu 01–05 bisa diatur: tambahkan <code>|x,y,ax,ay</code> (persen) di akhir baris CALLOUT bila gambar dunia diganti.</p>' : '') +
          daftar.map(medan).join('') + '<div class="simpan-mengambang"><button class="tbl" data-batal' + (nUbah ? '' : ' disabled') + '>Batalkan perubahan</button><button class="tbl utama kilau nyala" data-simpan' + (nUbah ? '' : ' disabled') + '>' + ic('check') + ' Simpan ' + (nUbah ? '(' + nUbah + ')' : '') + '</button></div></div></div>';
        var el = ctx.el, catat = function (k, v) { var asli = semua.find(function (x) { return x.kunci === k; }); if (asli && asli.nilai === v) delete ubah[k]; else ubah[k] = v; var n = Object.keys(ubah).length; $('[data-simpan]', el).disabled = !n; $('[data-batal]', el).disabled = !n; $('[data-simpan]', el).innerHTML = ic('check') + ' Simpan ' + (n ? '(' + n + ')' : ''); var m = el.querySelector('[data-set="' + k + '"]').closest('.medan-studio'); m.classList.toggle('berubah', k in ubah); };
        el.addEventListener('input', function (e) { var s = e.target.closest('[data-set]'); if (s && s.type !== 'checkbox') catat(s.getAttribute('data-set'), s.value); });
        el.addEventListener('change', function (e) {
          var s = e.target.closest('[data-set]'); if (s && s.type === 'checkbox') catat(s.getAttribute('data-set'), s.checked ? 'ya' : 'tidak');
          var u = e.target.closest('[data-unggah]'); if (u && u.files[0]) {
            var k = u.getAttribute('data-unggah'), f = u.files[0];
            (GAMBAR_SET[k] ? I.Berkas.gambar(f, 900, .86) : I.Berkas.mentah(f)).then(function (b) { if (b.ukuran > 8e6) throw new Error('Berkas maks. 8 MB.'); return T('media.unggah', { nama: b.nama, mime: b.mime, data: b.data }, { tanpaEpoch: true, batasMs: 120000 }); })
              .then(function (r) { var inp = el.querySelector('[data-set="' + k + '"]'); inp.value = r.url; catat(k, r.url); UI.toast('Berkas terunggah. Tekan Simpan.', 'ok'); }, UI.galat);
          }
        });
        el.addEventListener('click', function (e) {
          var t = e.target.closest('[data-tab]'); if (t) { ctx.h.tab = t.getAttribute('data-tab'); Router.muatUlang(); return; }
          var b = e.target.closest('[data-bawaan]'); if (b) { var x = semua.find(function (y) { return y.kunci === b.getAttribute('data-bawaan'); }), inp = el.querySelector('[data-set="' + x.kunci + '"]'); inp.value = x.bawaan; catat(x.kunci, x.bawaan); return; }
          if (e.target.closest('[data-batal]')) { ctx.h.ubah = {}; Router.muatUlang(); return; }
          var sv = e.target.closest('[data-simpan]'); if (sv) simpan('konten.simpan', { nilai: ubah }, sv).then(function () { ctx.h.ubah = {}; try { localStorage.removeItem('da_pub_boot_v1'); } catch (x) { } });
        });
      });
    }
  });

  /* ============================== Leads ============================== */
  var STATUS_LEAD = ['Baru', 'Dihubungi', 'Negosiasi', 'Jadi Klien', 'Batal'];
  halaman('leads', {
    judul: 'Leads / Pesan Masuk', ikon: 'inbox', peran: ADM,
    muat: function () { return [['leads.list', {}]]; },
    render: function (ctx) {
      return muatData(ctx).then(function (h) {
        var rows = h[0], st = ctx.h.status || '', q = (ctx.h.cari || '').toLowerCase();
        var hitung = {}; rows.forEach(function (r) { var s = r.status || 'Baru'; hitung[s] = (hitung[s] || 0) + 1; });
        var tampil = rows.filter(function (r) { return (!st || (r.status || 'Baru') === st) && (!q || (r.nama + ' ' + r.wa + ' ' + r.email + ' ' + r.layanan + ' ' + r.pesan).toLowerCase().indexOf(q) > -1); });
        ctx.el.innerHTML = '<div class="pk"><div class="tab-baris">' + ['', 'Baru', 'Dihubungi', 'Negosiasi', 'Jadi Klien', 'Batal'].map(function (s) { return '<button data-st="' + s + '"' + (s === st ? ' class="aktif"' : '') + '>' + (s || 'Semua') + ' <span class="lencana">' + (s ? (hitung[s] || 0) : rows.length) + '</span></button>'; }).join('') + '</div>' +
          '<div class="alat"><div class="cari">' + ic('search') + '<input class="masukan" type="search" placeholder="Cari nama, nomor, pesan…" value="' + esc(ctx.h.cari || '') + '" data-cari></div><button class="tbl kecil" data-xls>' + ic('file-spreadsheet') + ' Ekspor Excel</button></div>' +
          (tampil.length ? '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>Waktu</th><th>Nama & kontak</th><th>Minat</th><th>Pesan</th><th>Status</th><th class="aksi">Aksi</th></tr></thead><tbody>' + tampil.map(function (r) {
            return '<tr data-id="' + esc(r.id) + '"><td class="kecil">' + I.tgl(r.waktu, true) + '<br><span class="lencana">' + esc(r.sumber || '') + '</span></td><td><b>' + esc(r.nama) + '</b><br><span class="mono kecil">' + esc(r.wa) + '</span>' + (r.email ? '<br><span class="kecil">' + esc(r.email) + '</span>' : '') + '</td><td>' + esc(r.layanan || '-') + '</td><td style="max-width:280px"><span class="kecil">' + esc(String(r.pesan || '').slice(0, 160)) + '</span>' + (r.catatan ? '<br><span class="lencana info">' + ic('pencil', 'kecil') + ' ' + esc(r.catatan.slice(0, 60)) + '</span>' : '') + '</td>' +
              '<td><select class="masukan" style="min-height:34px;padding:4px 8px;font-size:12.5px" data-status aria-label="Status lead">' + STATUS_LEAD.map(function (s) { return '<option' + ((r.status || 'Baru') === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></td>' +
              '<td class="aksi"><a class="tbl-ikon kecil" href="' + esc(I.waLink(r.wa, 'Halo ' + r.nama + ', terima kasih sudah menghubungi ' + (BOOT.brand || '') + '. ')) + '" target="_blank" rel="noopener" aria-label="Chat WhatsApp" style="color:#128C4A">' + ic('whatsapp') + '</a><button class="tbl-ikon kecil" data-catat aria-label="Catatan">' + ic('pencil') + '</button>' + (peran() === 'owner' ? '<button class="tbl-ikon kecil" data-klien aria-label="Jadikan klien" title="Jadikan klien">' + ic('user-plus') + '</button>' : '') + '</td></tr>';
          }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada lead', 'Lead dari formulir situs akan masuk ke sini.')) + '</div>';
        var el = ctx.el;
        $('[data-cari]', el).addEventListener('input', I.debounce(function (e) { ctx.h.cari = e.target.value; Router.muatUlang(); }, 300));
        el.addEventListener('change', function (e) { var s = e.target.closest('[data-status]'); if (s) simpan('leads.ubah', { id: s.closest('tr').getAttribute('data-id'), status: s.value }, null, { diam: true }).then(function () { UI.toast('Status diperbarui.', 'ok'); }); });
        el.addEventListener('click', function (e) {
          var t = e.target.closest('[data-st]'); if (t) { ctx.h.status = t.getAttribute('data-st'); Router.muatUlang(); return; }
          if (e.target.closest('[data-xls]')) return I.Berkas.excel('Leads-' + new Date().toISOString().slice(0, 10), [{ label: 'Waktu', k: 'waktu' }, { label: 'Nama', k: 'nama' }, { label: 'WhatsApp', k: 'wa' }, { label: 'Email', k: 'email' }, { label: 'Minat', k: 'layanan' }, { label: 'Pesan', k: 'pesan' }, { label: 'Status', k: 'status' }, { label: 'Catatan', k: 'catatan' }], tampil);
          var tr = e.target.closest('tr[data-id]'); if (!tr) return; var r = rows.find(function (x) { return x.id === tr.getAttribute('data-id'); });
          if (e.target.closest('[data-catat]')) { var m = UI.modal({ judul: 'Catatan untuk ' + r.nama, isi: '<textarea class="masukan" id="ct" rows="4">' + esc(r.catatan || '') + '</textarea>', kaki: '<button class="tbl utama" id="cs">Simpan</button>' }); m.$('#cs').onclick = function (ev) { simpan('leads.ubah', { id: r.id, catatan: m.$('#ct').value }, ev.currentTarget).then(function () { m.tutup(); }); }; }
          if (e.target.closest('[data-klien]')) { window.Adm.formKlien({ nama: r.nama, wa: r.wa, email: r.email, catatan: 'Dari lead ' + r.id + ': ' + (r.layanan || '') }, function () { T('leads.ubah', { id: r.id, status: 'Jadi Klien' }).then(Router.muatUlang); }); }
        });
      });
    }
  });

  /* ============================== Mulai ============================== */
  window.Adm = { halaman: halaman, buka: buka, menu: function () { return MENU; }, boleh: boleh, Halaman: Halaman, Router: Router, simpan: simpan, laci: laci, muatData: muatData, KD: KD, daftarKelola: daftarKelola, formKelola: formKelola, ambilNilai: ambilNilai, tampilSalah: tampilSalah, medanHtml: medanHtml, pasangGambar: pasangGambar,
    grafikBatang: grafikBatang, donat: donat, ringkasAngka: ringkasAngka, skalaRapi: skalaRapi, BULAN: BULAN, peran: peran, boot: function () { return BOOT; }, segarkanLencana: segarkanLencana,
    status: function (st) { var m = { 'Lunas': 'ok', 'Gratis': 'ok', 'Terverifikasi': 'ok', 'Selesai': 'ok', 'Terkirim': 'ok', 'Menunggu Verifikasi': 'warn', 'Menunggu': 'warn', 'Antri': 'warn', 'Berjalan': 'info', 'Dikerjakan': 'info', 'Belum Bayar': 'pink', 'Baru': 'ungu', 'Terlambat': 'bad', 'Ditolak': 'bad', 'Gagal': 'bad', 'Batal': '', 'Dihentikan': '' }; return '<span class="lencana ' + (m[st] || '') + '">' + esc(st || '-') + '</span>'; } };
  function mulai() {
    app = document.getElementById('app');
    window.Efek.awan(document.getElementById('awan'), { n: 6, tinggiMaks: 80, opasitas: .9, lambat: 1.2 });
    I.Data.saatBerubah = function () { Router.segarkanDiam(); };
    addEventListener('hashchange', function () { if (BOOT) Router.tampilkan(); });
    if (!I.Sesi.muat()) return layarMasuk();
    var bootLama = I.Sesi.bootTersimpan();
    if (bootLama) {                                         // F5: 0 menunggu — kerangka dari boot tersimpan, segarkan diam-diam
      I.Data.pulihkanSesi(); terapkanBoot(bootLama);
      I.API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (I.hashData(b) !== I.hashData(bootLama)) { BOOT = b; I.Sesi.simpanBoot(b); gambarMenu(); } }).catch(function () { });
    } else {
      app.innerHTML = '<div class="layar-masuk">' + UI.kerangka(1, 200) + '</div>';
      I.API.panggil('auth.boot', {}).then(terapkanBoot, function (e) { if (e.code !== 'AUTH_REQUIRED') layarMasuk(e.message); });
    }
  }
  document.addEventListener('DOMContentLoaded', mulai);
})();
