/* admin-bisnis.js — Klien & Pesanan, terbitkan tagihan (DP/pelunasan, potongan), verifikasi bukti 1 klik,
   catat pembayaran manual, riwayat & unduh kwitansi PDF ber-QR. */
(function () {
  'use strict';
  var I = window.Inti, A = window.Adm, esc = I.esc, rp = I.rp, Q = I.Q, T = I.T, UI = I.UI;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var OWN = ['owner'];
  function hariIni(plus) { var d = new Date(Date.now() + (plus || 0) * 864e5); return d.toISOString().slice(0, 10); }
  function sandiTampil(judul, sandi, k) {
    var teks = 'Akses Area Klien\nAlamat: ' + location.href.replace(/admin\.html.*$/, 'klien.html') + '\nNo. WA/No. Pesanan: ' + (k.wa || '') + '\nKata sandi awal: ' + sandi;
    var m = UI.modal({ judul: judul, isi: '<p class="lencana warn">Kata sandi hanya tampil sekali. Sampaikan langsung ke klien.</p><div class="kaca" style="padding:14px"><div class="kecil">Kata sandi awal</div><b class="mono" style="font-size:20px">' + esc(sandi) + '</b></div><textarea class="masukan" rows="4" readonly>' + esc(teks) + '</textarea>',
      kaki: '<button class="tbl" id="sSalin">' + ic('copy') + ' Salin teks</button><a class="tbl utama" target="_blank" rel="noopener" href="' + esc(I.waLink(k.wa, teks)) + '">' + ic('whatsapp') + ' Kirim via WhatsApp</a>' });
    m.$('#sSalin').onclick = function () { UI.salin(teks, 'Teks akses'); };
  }

  /* ---------------- Form klien (dipakai juga dari Leads) ---------------- */
  function formKlien(awal, sesudah) {
    var k = awal || {}, baru = !k.id;
    var l = A.laci({ judul: baru ? 'Tambah klien' : 'Ubah klien', isi:
      '<div class="medan"><label class="wajib" for="kn">Nama klien</label><input class="masukan" id="kn" data-k="nama" value="' + esc(k.nama || '') + '"></div>' +
      '<div class="medan"><label for="ki">Instansi / usaha</label><input class="masukan" id="ki" data-k="instansi" value="' + esc(k.instansi || '') + '"></div>' +
      '<div class="grid-2"><div class="medan"><label class="wajib" for="kw">No. WhatsApp</label><input class="masukan" id="kw" data-k="wa" inputmode="tel" value="' + esc(k.wa || '') + '"></div><div class="medan"><label for="ke">Email</label><input class="masukan" id="ke" data-k="email" value="' + esc(k.email || '') + '"></div></div>' +
      '<div class="medan"><label for="kc">Catatan</label><textarea class="masukan" id="kc" data-k="catatan" rows="3">' + esc(k.catatan || '') + '</textarea></div>' +
      (baru ? '<label class="baris" style="justify-content:space-between"><span><b style="font-size:13.5px">Kirim akses Area Klien lewat antrean WA/Email</b><br><span class="kecil">Butuh notifikasi aktif. Sandi tetap tampil sekali di layar.</span></span><span class="saklar"><input type="checkbox" id="kAkses"><span></span></span></label>' :
        '<label class="baris" style="justify-content:space-between"><b style="font-size:13.5px">Status akun</b><select class="masukan" style="width:auto" data-k="status"><option value="aktif"' + (k.status !== 'nonaktif' ? ' selected' : '') + '>Aktif</option><option value="nonaktif"' + (k.status === 'nonaktif' ? ' selected' : '') + '>Nonaktif</option></select></label>'),
      kaki: '<button class="tbl" data-tutup>Batal</button><button class="tbl utama kilau" data-simpan>' + ic('check') + ' Simpan</button>' });
    l.$('[data-simpan]').onclick = function (e) {
      var d = A.ambilNilai(l.el); d.id = k.id || ''; if (baru) d.kirimAkses = l.$('#kAkses').checked;
      A.simpan('klien.simpan', d, e.currentTarget).then(function (r) { l.tutup(); if (r && r.sandi) sandiTampil('Klien dibuat', r.sandi, d); if (sesudah) sesudah(r); });
    };
  }
  A.formKlien = formKlien;

  function tahapList() { var b = A.boot && A.boot(); return (b && b.tahap) || []; }
  function formPesanan(p, klien, layanan) {
    p = p || {}; var baru = !p.id;
    var l = A.laci({ judul: baru ? 'Pesanan baru' : 'Ubah pesanan ' + p.noPesanan, isi:
      '<div class="medan"><label class="wajib" for="pk">Klien</label><select class="masukan" id="pk" data-k="klienId"><option value="">Pilih klien…</option>' + klien.map(function (k) { return '<option value="' + esc(k.id) + '"' + (k.id === p.klienId ? ' selected' : '') + '>' + esc(k.nama) + (k.instansi ? ' — ' + esc(k.instansi) : '') + '</option>'; }).join('') + '</select></div>' +
      '<div class="medan"><label for="pl">Paket layanan</label><select class="masukan" id="pl" data-k="layananId"><option value="">— Kustom —</option>' + layanan.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === p.layananId ? ' selected' : '') + ' data-harga="' + (Number(x.hargaPromo) || Number(x.hargaNormal) || 0) + '">' + esc(x.nama) + '</option>'; }).join('') + '</select></div>' +
      '<div class="medan"><label class="wajib" for="pj">Judul proyek</label><input class="masukan" id="pj" data-k="judul" value="' + esc(p.judul || '') + '" placeholder="mis. Web App Kasir — Toko X"></div>' +
      '<div class="medan"><label for="pp">Judul publik untuk "Current Quest" (opsional)</label><input class="masukan" id="pp" data-k="judulPublik" value="' + esc(p.judulPublik || '') + '" placeholder="mis. Aplikasi kasir UMKM"><span class="bantu">Ditampilkan di situs bila "Tampil sebagai quest" aktif. Jangan cantumkan nama klien tanpa izin.</span></div>' +
      '<div class="grid-2"><div class="medan"><label for="pn">Nilai proyek (Rp)</label><input class="masukan" id="pn" data-k="nilai" inputmode="numeric" value="' + esc(p.nilai || '') + '"></div><div class="medan"><label for="ps">Status</label><select class="masukan" id="ps" data-k="status">' + ['Baru', 'Dikerjakan', 'Selesai', 'Batal'].map(function (s) { return '<option' + ((p.status || 'Baru') === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div></div>' +
      (tahapList().length ? '<div class="medan"><label for="pth">Tahap pengerjaan</label><select class="masukan" id="pth" data-k="tahap"><option value="">— Otomatis dari progres —</option>' + tahapList().map(function (t) { return '<option' + (t === p.tahap ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select><span class="bantu">Juga bisa diatur dengan menyeret kartu di Pipeline Pesanan.</span></div>' : '') +
      '<div class="medan"><label for="pg">Progres: <b id="pgv">' + (Number(p.progres) || 0) + '%</b></label><input type="range" min="0" max="100" step="5" id="pg" data-k="progres" value="' + (Number(p.progres) || 0) + '" style="accent-color:#C9286C"></div>' +
      '<div class="grid-2"><div class="medan"><label for="pm">Mulai</label><input class="masukan" type="date" id="pm" data-k="mulai" value="' + esc(String(p.mulai || hariIni()).slice(0, 10)) + '"></div><div class="medan"><label for="pt">Target selesai</label><input class="masukan" type="date" id="pt" data-k="target" value="' + esc(String(p.target || '').slice(0, 10)) + '"></div></div>' +
      '<label class="baris" style="justify-content:space-between"><b style="font-size:13.5px">Tampil sebagai Current Quest di situs</b><span class="saklar"><input type="checkbox" data-k="tampilQuest"' + (p.tampilQuest === 'ya' ? ' checked' : '') + '><span></span></span></label>' +
      '<div class="medan"><label for="pc">Catatan internal</label><textarea class="masukan" id="pc" data-k="catatan" rows="3">' + esc(p.catatan || '') + '</textarea></div>',
      kaki: '<button class="tbl" data-tutup>Batal</button><button class="tbl utama kilau" data-simpan>' + ic('check') + ' Simpan</button>' });
    l.$('#pg').oninput = function () { l.$('#pgv').textContent = this.value + '%'; };
    l.$('#pl').onchange = function () { var o = this.selectedOptions[0], h = o && o.getAttribute('data-harga'); if (h && !l.$('#pn').value) l.$('#pn').value = h; if (!l.$('#pj').value && o.value) l.$('#pj').value = o.textContent; };
    l.$('[data-simpan]').onclick = function (e) { var d = A.ambilNilai(l.el); d.id = p.id || ''; A.simpan('pesanan.simpan', d, e.currentTarget).then(function () { l.tutup(); }); };
  }

  function formTagihan(p) {
    var nilai = Number(p.nilai) || 0, baris = [{ nama: 'DP 50%', jumlah: Math.round(nilai / 2), potongan: 0, alasan: '', jatuhTempo: hariIni(3) }, { nama: 'Pelunasan 50%', jumlah: nilai - Math.round(nilai / 2), potongan: 0, alasan: '', jatuhTempo: String(p.target || hariIni(30)).slice(0, 10) }];
    var l = A.laci({ judul: 'Terbitkan tagihan — ' + p.noPesanan, isi: '<div class="kaca" style="padding:12px 14px"><b>' + esc(p.judul) + '</b><div class="kecil">' + esc(p.klien) + ' · nilai proyek ' + rp(nilai) + '</div></div>' +
      '<div class="baris"><span class="kecil">Pola cepat:</span><button class="tbl mini" data-pola="dp">DP 50% + Pelunasan</button><button class="tbl mini" data-pola="lunas">Lunas 100%</button><button class="tbl mini" data-pola="tiga">3 termin</button></div><div id="tbaris" style="display:grid;gap:10px"></div>' +
      '<button class="tbl kecil" data-tambah>' + ic('plus') + ' Tambah baris</button><div class="baris antara kaca" style="padding:12px 14px"><b>Total ditagihkan</b><b id="ttotal"></b></div>' +
      '<label class="baris" style="justify-content:space-between"><span class="kecil">Kirim notifikasi tagihan ke klien (WA/Email, bila aktif)</span><span class="saklar"><input type="checkbox" id="tnotif" checked><span></span></span></label>',
      kaki: '<button class="tbl" data-tutup>Batal</button><button class="tbl utama kilau" data-terbit>' + ic('receipt') + ' Terbitkan</button>' });
    var gambar = function () {
      l.$('#tbaris').innerHTML = baris.map(function (b, i) {
        return '<div class="kaca" style="padding:12px;display:grid;gap:8px" data-i="' + i + '"><div class="baris antara"><b class="kecil">Tagihan ' + (i + 1) + '</b>' + (baris.length > 1 ? '<button class="tbl-ikon kecil" data-buang aria-label="Hapus baris">' + ic('x') + '</button>' : '') + '</div>' +
          '<div class="grid-2"><input class="masukan" data-f="nama" value="' + esc(b.nama) + '" placeholder="Uraian, mis. DP 50%" aria-label="Uraian"><input class="masukan" data-f="jumlah" inputmode="numeric" value="' + b.jumlah + '" aria-label="Nominal"></div>' +
          '<div class="grid-3"><input class="masukan" type="date" data-f="jatuhTempo" value="' + esc(b.jatuhTempo) + '" aria-label="Jatuh tempo"><input class="masukan" data-f="potongan" inputmode="numeric" value="' + (b.potongan || '') + '" placeholder="Potongan (Rp)" aria-label="Potongan"><input class="masukan" data-f="alasan" value="' + esc(b.alasan || '') + '" placeholder="Alasan potongan" aria-label="Alasan potongan"></div></div>';
      }).join('');
      l.$('#ttotal').textContent = rp(baris.reduce(function (a, b) { return a + Math.max(0, (Number(b.jumlah) || 0) - (Number(b.potongan) || 0)); }, 0));
    };
    gambar();
    l.el.addEventListener('input', function (e) { var f = e.target.getAttribute('data-f'); if (!f) return; var i = Number(e.target.closest('[data-i]').getAttribute('data-i')); baris[i][f] = /jumlah|potongan/.test(f) ? Number(String(e.target.value).replace(/[^\d]/g, '')) : e.target.value; l.$('#ttotal').textContent = rp(baris.reduce(function (a, b) { return a + Math.max(0, (Number(b.jumlah) || 0) - (Number(b.potongan) || 0)); }, 0)); });
    l.el.addEventListener('click', function (e) {
      var po = e.target.closest('[data-pola]');
      if (po) { var pp = po.getAttribute('data-pola'); baris = pp === 'lunas' ? [{ nama: 'Pembayaran 100%', jumlah: nilai, jatuhTempo: hariIni(3) }] : pp === 'tiga' ? [{ nama: 'Termin 1 (40%)', jumlah: Math.round(nilai * .4), jatuhTempo: hariIni(3) }, { nama: 'Termin 2 (30%)', jumlah: Math.round(nilai * .3), jatuhTempo: hariIni(21) }, { nama: 'Termin 3 (30%)', jumlah: nilai - Math.round(nilai * .4) - Math.round(nilai * .3), jatuhTempo: String(p.target || hariIni(45)).slice(0, 10) }] : [{ nama: 'DP 50%', jumlah: Math.round(nilai / 2), jatuhTempo: hariIni(3) }, { nama: 'Pelunasan 50%', jumlah: nilai - Math.round(nilai / 2), jatuhTempo: String(p.target || hariIni(30)).slice(0, 10) }]; gambar(); return; }
      if (e.target.closest('[data-tambah]')) { baris.push({ nama: '', jumlah: 0, jatuhTempo: hariIni(14) }); gambar(); return; }
      var bu = e.target.closest('[data-buang]'); if (bu) { baris.splice(Number(bu.closest('[data-i]').getAttribute('data-i')), 1); gambar(); }
    });
    l.$('[data-terbit]').onclick = function (e) {
      A.simpan('tagihan.terbit', { pesananId: p.id, items: baris, kirimNotif: l.$('#tnotif').checked }, e.currentTarget).then(function () { l.tutup(); });
    };
  }

  A.formPesanan = formPesanan; A.formTagihan = formTagihan;

  A.halaman('klien', {
    judul: 'Klien & Pesanan', ikon: 'briefcase', peran: OWN,
    muat: function () { return [['klien.list', {}], ['pesanan.list', {}], ['data.list', { tabel: 'Layanan' }]]; },
    render: function (ctx) {
      return A.muatData(ctx).then(function (h) {
        var klien = h[0], pesanan = h[1], layanan = h[2], tab = ctx.h.tab || 'pesanan', q = (ctx.h.cari || '').toLowerCase();
        var head = '<div class="tab-baris"><button data-tab="pesanan"' + (tab === 'pesanan' ? ' class="aktif"' : '') + '>' + ic('folder-kanban') + ' Pesanan <span class="lencana">' + pesanan.length + '</span></button><button data-tab="klien"' + (tab === 'klien' ? ' class="aktif"' : '') + '>' + ic('users') + ' Klien <span class="lencana">' + klien.length + '</span></button></div>';
        var alat = '<div class="alat"><div class="cari">' + ic('search') + '<input class="masukan" type="search" placeholder="Cari…" value="' + esc(ctx.h.cari || '') + '" data-cari></div><button class="tbl utama kecil kilau" data-baru>' + ic('plus') + (tab === 'klien' ? ' Klien baru' : ' Pesanan baru') + '</button></div>';
        var isi;
        if (tab === 'klien') {
          var kt = klien.filter(function (k) { return !q || (k.nama + k.instansi + k.wa + k.email).toLowerCase().indexOf(q) > -1; });
          isi = kt.length ? '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>Klien</th><th>Kontak</th><th>Pesanan</th><th>Belum dibayar</th><th>Status</th><th class="aksi">Aksi</th></tr></thead><tbody>' + kt.map(function (k) {
            return '<tr data-id="' + esc(k.id) + '"' + (k.status === 'nonaktif' ? ' class="redup"' : '') + '><td><b>' + esc(k.nama) + '</b><br><span class="kecil">' + esc(k.instansi || '') + '</span></td><td><span class="mono kecil">' + esc(k.wa) + '</span><br><span class="kecil">' + esc(k.email || '') + '</span></td><td>' + k.pesanan + '</td><td>' + (k.belum ? '<b>' + rp(k.belum) + '</b>' : '<span class="kecil">—</span>') + '</td><td>' + (k.punyaSandi ? '<span class="lencana ok">punya akses</span>' : '<span class="lencana warn">belum ada sandi</span>') + '</td>' +
              '<td class="aksi"><a class="tbl-ikon kecil" style="color:#128C4A" target="_blank" rel="noopener" href="' + esc(I.waLink(k.wa)) + '" aria-label="WhatsApp">' + ic('whatsapp') + '</a><button class="tbl-ikon kecil" data-reset aria-label="Reset sandi" title="Reset sandi">' + ic('key-round') + '</button><button class="tbl-ikon kecil" data-ubah aria-label="Ubah">' + ic('pencil') + '</button></td></tr>';
          }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada klien', 'Tambah klien atau ubah lead menjadi klien.');
        } else {
          var pt = pesanan.filter(function (p) { return !q || (p.noPesanan + p.judul + p.klien + p.status).toLowerCase().indexOf(q) > -1; });
          isi = pt.length ? '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>No.</th><th>Proyek</th><th>Status & progres</th><th>Nilai</th><th>Tagihan lunas</th><th class="aksi">Aksi</th></tr></thead><tbody>' + pt.map(function (p) {
            return '<tr data-id="' + esc(p.id) + '"><td class="mono">' + esc(p.noPesanan) + '</td><td><b>' + esc(p.judul) + '</b><br><span class="kecil">' + esc(p.klien) + (p.layanan ? ' · ' + esc(p.layanan) : '') + (p.tampilQuest === 'ya' ? ' · ' + ic('sparkles', 'kecil') + ' quest' : '') + '</span></td><td>' + A.status(p.status) + '<br><span class="mini-batang"><i style="width:' + (Number(p.progres) || 0) + '%"></i></span><span class="kecil">' + (Number(p.progres) || 0) + '%' + (p.target ? ' · target ' + I.tgl(p.target) : '') + '</span></td><td>' + rp(p.nilai) + '</td><td>' + rp(p.tagihanLunas) + '<br><span class="kecil">dari ' + rp(p.tagihanTotal) + '</span></td>' +
              '<td class="aksi"><button class="tbl mini" data-tagih>' + ic('receipt', 'kecil') + ' Tagihan</button><button class="tbl-ikon kecil" data-ubah aria-label="Ubah">' + ic('pencil') + '</button></td></tr>';
          }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada pesanan', 'Buat pesanan untuk klien, lalu terbitkan tagihannya.');
        }
        ctx.el.innerHTML = '<div class="pk">' + head + alat + isi + '</div>';
        var el = ctx.el;
        $('[data-cari]', el).addEventListener('input', I.debounce(function (e) { ctx.h.cari = e.target.value; A.Router.muatUlang(); }, 300));
        el.addEventListener('click', function (e) {
          var t = e.target.closest('[data-tab]'); if (t) { ctx.h.tab = t.getAttribute('data-tab'); A.Router.muatUlang(); return; }
          if (e.target.closest('[data-baru]')) { if (tab === 'klien') formKlien(null); else { if (!klien.length) { UI.toast('Tambah klien terlebih dahulu.', 'warn'); return; } formPesanan(null, klien, layanan); } return; }
          var tr = e.target.closest('tr[data-id]'); if (!tr) return; var id = tr.getAttribute('data-id');
          if (tab === 'klien') {
            var k = klien.find(function (x) { return x.id === id; });
            if (e.target.closest('[data-ubah]')) formKlien(k);
            if (e.target.closest('[data-reset]')) UI.konfirmasi('Buat kata sandi baru untuk <b>' + esc(k.nama) + '</b>? Sesi lama klien akan berakhir.', { ok: 'Buat sandi baru' }).then(function (y) { if (y) A.simpan('klien.reset', { id: k.id }, null, { diam: true }).then(function (r) { sandiTampil('Kata sandi baru', r.sandi, k); }); });
          } else {
            var p = pesanan.find(function (x) { return x.id === id; });
            if (e.target.closest('[data-ubah]')) formPesanan(p, klien, layanan);
            if (e.target.closest('[data-tagih]')) formTagihan(p);
          }
        });
      });
    }
  });

  /* ---------------- Tagihan & Pembayaran ---------------- */
  function lihatBukti(g) {
    var m = UI.modal({ kelas: 'lebar', judul: 'Bukti transfer — ' + (g.klien.nama || ''), isi: UI.kerangka(1, 320) });
    Q('bayar.bukti', { grup: g.grup }, { ttl: 600000 }).then(function (b) {
      m.$('.modal-isi').innerHTML = /pdf/.test(b.mime) ? '<a class="tbl utama" download="' + esc(b.nama) + '" href="' + b.data + '">' + ic('download') + ' Unduh bukti PDF</a>' : '<img src="' + b.data + '" alt="Bukti transfer" style="max-height:70vh;margin:auto;border-radius:14px">';
    }, function (e) { m.$('.modal-isi').innerHTML = '<p>' + esc(e.message) + '</p>'; });
  }
  function unduhKwitansi(grup, btn) { UI.sibuk(btn, function () { return Q('kwitansi.data', { grup: grup }).then(function (d) { return window.Kwitansi.unduh(d); }); }).then(function () { UI.toast('Kwitansi diunduh.', 'ok'); }, UI.galat); }
  A.halaman('tagihan', {
    judul: 'Tagihan & Pembayaran', ikon: 'receipt', peran: OWN,
    muat: function (ctx) { var t = (ctx.h && ctx.h.tab) || (ctx.q && ctx.q.tab) || 'verifikasi'; return t === 'tagihan' ? [['tagihan.list', {}]] : t === 'riwayat' ? [['bayar.list', {}]] : [['bayar.list', { status: 'Menunggu' }]]; },
    render: function (ctx) {
      if (ctx.q.tab && !ctx.h.tab) ctx.h.tab = ctx.q.tab;
      var tab = ctx.h.tab || 'verifikasi';
      return A.muatData(ctx).then(function (h) {
        var rows = h[0], isi = '';
        var tabs = '<div class="tab-baris">' + [['verifikasi', 'Verifikasi bukti', 'badge-check'], ['tagihan', 'Semua tagihan', 'receipt'], ['riwayat', 'Riwayat & kwitansi', 'history']].map(function (t) { return '<button data-tab="' + t[0] + '"' + (t[0] === tab ? ' class="aktif"' : '') + '>' + ic(t[2]) + ' ' + t[1] + '</button>'; }).join('') + '</div>';
        if (tab === 'verifikasi') {
          isi = rows.length ? '<div style="display:grid;gap:12px">' + rows.map(function (g) {
            return '<div class="kaca" style="padding:16px;display:grid;gap:10px" data-grup="' + esc(g.grup) + '"><div class="baris antara"><div><b>' + esc(g.klien.nama || '-') + '</b> <span class="kecil">' + esc(g.klien.instansi || '') + '</span><div class="kecil">' + I.tgl(g.tanggal, true) + ' · ' + esc(g.metode) + (g.catatan ? ' · “' + esc(g.catatan) + '”' : '') + '</div></div><div style="text-align:right"><div class="kecil">Ditransfer</div><b style="font-size:20px;color:var(--pink-teks)">' + rp(g.jumlahTransfer || g.total) + '</b>' + (g.jumlahTransfer > g.total ? '<div class="lencana info">kelebihan ' + rp(g.jumlahTransfer - g.total) + '</div>' : '') + '</div></div>' +
              '<div class="tabel-wrap"><table class="tabel"><tbody>' + g.items.map(function (x) { return '<tr><td class="mono">' + esc(x.noTagihan) + '</td><td>' + esc(x.nama) + '</td><td style="text-align:right">' + rp(x.jumlah) + '</td></tr>'; }).join('') + '<tr><td colspan="2"><b>Total tagihan</b></td><td style="text-align:right"><b>' + rp(g.total) + '</b></td></tr></tbody></table></div>' +
              '<div class="baris">' + (g.adaBukti ? '<button class="tbl kecil" data-bukti>' + ic('image') + ' Lihat bukti</button>' : '') + '<a class="tbl kecil" target="_blank" rel="noopener" href="' + esc(I.waLink(g.klien.wa)) + '">' + ic('whatsapp') + ' Hubungi</a><span style="margin-left:auto"></span><button class="tbl bahaya kecil" data-tolak>' + ic('x') + ' Tolak</button><button class="tbl utama kilau nyala kecil" data-terima>' + ic('check') + ' Terima & terbitkan kwitansi</button></div></div>';
          }).join('') + '</div>' : UI.kosong('Tidak ada bukti menunggu', 'Bukti transfer dari Area Klien akan muncul di sini.');
        } else if (tab === 'tagihan') {
          var st = ctx.h.status || '', q = (ctx.h.cari || '').toLowerCase(), pilih = ctx.h.pilih = ctx.h.pilih || {};
          var tt = rows.filter(function (t) { return (!st || t.status === st) && (!q || (t.noTagihan + t.klien + t.nama + t.noPesanan).toLowerCase().indexOf(q) > -1); });
          isi = '<div class="alat"><div class="cari">' + ic('search') + '<input class="masukan" type="search" placeholder="Cari no. tagihan, klien…" value="' + esc(ctx.h.cari || '') + '" data-cari></div><select class="masukan" data-fst><option value="">Semua status</option>' + ['Belum Bayar', 'Terlambat', 'Menunggu Verifikasi', 'Lunas', 'Gratis', 'Batal'].map(function (s) { return '<option' + (s === st ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select><button class="tbl kecil" data-xls>' + ic('file-spreadsheet') + ' Excel</button></div>' +
            (tt.length ? '<div class="tabel-wrap"><table class="tabel"><thead><tr><th></th><th>No.</th><th>Klien / pesanan</th><th>Uraian</th><th>Jumlah</th><th>Jatuh tempo</th><th>Status</th><th class="aksi">Aksi</th></tr></thead><tbody>' + tt.map(function (t) {
              var bisa = t.status === 'Belum Bayar' || t.status === 'Terlambat';
              return '<tr data-id="' + esc(t.id) + '"' + (t.status === 'Batal' ? ' class="redup"' : '') + '><td>' + (bisa ? '<input type="checkbox" data-pilih' + (pilih[t.id] ? ' checked' : '') + ' aria-label="Pilih">' : '') + '</td><td class="mono">' + esc(t.noTagihan) + '</td><td>' + esc(t.klien) + '<br><span class="kecil mono">' + esc(t.noPesanan) + '</span></td><td>' + esc(t.nama) + (Number(t.potongan) ? '<br><span class="kecil">potongan ' + rp(t.potongan) + '</span>' : '') + '</td><td><b>' + rp(t.jumlah) + '</b></td><td>' + I.tgl(t.jatuhTempo) + '</td><td>' + A.status(t.status) + '</td>' +
                '<td class="aksi">' + (bisa ? '<button class="tbl-ikon kecil" data-ubah aria-label="Ubah nominal">' + ic('pencil') + '</button><button class="tbl-ikon kecil" data-batal aria-label="Batalkan">' + ic('trash-2') + '</button>' : '') + '</td></tr>';
            }).join('') + '</tbody></table></div><div class="aksi-massal" id="massal" hidden><span id="mInfo"></span><span style="margin-left:auto"></span><button class="tbl hijau" data-manual>' + ic('banknote') + ' Catat pembayaran tunai/manual</button></div>' : UI.kosong('Tidak ada tagihan', ''));
        } else {
          var r = rows.filter(function (g) { return g.status !== 'Menunggu'; });
          isi = r.length ? '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>Tanggal</th><th>Klien</th><th>Tagihan</th><th>Total</th><th>Status</th><th class="aksi">Kwitansi</th></tr></thead><tbody>' + r.map(function (g) {
            return '<tr data-grup="' + esc(g.grup) + '"><td class="kecil">' + I.tgl(g.verifiedAt || g.tanggal, true) + '</td><td>' + esc(g.klien.nama || '-') + '</td><td class="kecil">' + g.items.map(function (x) { return esc(x.noTagihan); }).join(', ') + '</td><td><b>' + rp(g.total) + '</b></td><td>' + A.status(g.status) + (g.status === 'Ditolak' ? '<br><span class="kecil">' + esc(g.catatan || '') + '</span>' : '') + '</td><td class="aksi">' + (g.status === 'Terverifikasi' ? '<button class="tbl kecil" data-kw>' + ic('download') + ' ' + esc(g.noKwitansi) + '</button>' : '') + (g.adaBukti ? '<button class="tbl-ikon kecil" data-bukti aria-label="Lihat bukti">' + ic('image') + '</button>' : '') + '</td></tr>';
          }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada riwayat pembayaran', '');
        }
        ctx.el.innerHTML = '<div class="pk">' + tabs + isi + '</div>';
        var el = ctx.el, cariEl = $('[data-cari]', el);
        if (cariEl) cariEl.addEventListener('input', I.debounce(function (e) { ctx.h.cari = e.target.value; A.Router.muatUlang(); }, 300));
        var perbaruiMassal = function () { var ids = Object.keys(ctx.h.pilih || {}), box = $('#massal', el); if (!box) return; box.hidden = !ids.length; var tot = rows.filter(function (t) { return ctx.h.pilih[t.id]; }).reduce(function (a, t) { return a + Number(t.jumlah); }, 0); $('#mInfo', el).textContent = ids.length + ' tagihan dipilih · ' + rp(tot); };
        perbaruiMassal();
        el.addEventListener('change', function (e) {
          if (e.target.matches('[data-fst]')) { ctx.h.status = e.target.value; A.Router.muatUlang(); }
          var c = e.target.closest('[data-pilih]'); if (c) { var id = c.closest('tr').getAttribute('data-id'); if (c.checked) ctx.h.pilih[id] = 1; else delete ctx.h.pilih[id]; perbaruiMassal(); }
        });
        el.addEventListener('click', function (e) {
          var t = e.target.closest('[data-tab]'); if (t) { ctx.h.tab = t.getAttribute('data-tab'); history.replaceState(null, '', '#/tagihan'); A.Router.muatUlang(); return; }
          var box = e.target.closest('[data-grup]'), g = box && rows.find(function (x) { return x.grup === box.getAttribute('data-grup'); });
          if (e.target.closest('[data-bukti]') && g) return lihatBukti(g);
          if (e.target.closest('[data-kw]') && g) return unduhKwitansi(g.grup, e.target.closest('[data-kw]'));
          if (e.target.closest('[data-terima]') && g) return UI.konfirmasi('Terima pembayaran <b>' + rp(g.total) + '</b> dari <b>' + esc(g.klien.nama) + '</b>? Semua ' + g.items.length + ' tagihan menjadi Lunas dan kwitansi terbit.', { ok: 'Terima' }).then(function (y) { if (y) A.simpan('bayar.verifikasi', { grup: g.grup, setuju: true }, e.target.closest('[data-terima]')); });
          if (e.target.closest('[data-tolak]') && g) { var m = UI.modal({ judul: 'Tolak bukti', isi: '<div class="medan"><label for="al">Alasan penolakan (dikirim ke klien)</label><textarea class="masukan" id="al" rows="3" placeholder="mis. Nominal tidak sesuai / bukti tidak terbaca"></textarea></div>', kaki: '<button class="tbl bahaya" id="ok">Tolak bukti</button>' }); m.$('#ok').onclick = function (ev) { A.simpan('bayar.verifikasi', { grup: g.grup, setuju: false, catatan: m.$('#al').value }, ev.currentTarget).then(function () { m.tutup(); }); }; return; }
          if (e.target.closest('[data-xls]')) return I.Berkas.excel('Tagihan-' + new Date().toISOString().slice(0, 10), [{ label: 'No. Tagihan', k: 'noTagihan' }, { label: 'Klien', k: 'klien' }, { label: 'Pesanan', k: 'noPesanan' }, { label: 'Uraian', k: 'nama' }, { label: 'Jumlah Asal', k: 'jumlahAsal' }, { label: 'Potongan', k: 'potongan' }, { label: 'Jumlah', k: 'jumlah' }, { label: 'Jatuh Tempo', k: 'jatuhTempo' }, { label: 'Status', k: 'status' }, { label: 'Lunas', k: 'lunas' }], rows);
          if (e.target.closest('[data-manual]')) {
            var ids = Object.keys(ctx.h.pilih || {}), tot = rows.filter(function (x) { return ctx.h.pilih[x.id]; }).reduce(function (a, x) { return a + Number(x.jumlah); }, 0);
            var mm = UI.modal({ judul: 'Catat pembayaran manual', isi: '<p class="kecil">Untuk pembayaran tunai atau transfer yang dikonfirmasi langsung. Semua tagihan harus milik klien yang sama.</p><div class="grid-2"><div class="medan"><label for="mj">Jumlah dibayar</label><input class="masukan" id="mj" inputmode="numeric" value="' + tot + '"></div><div class="medan"><label for="mm">Metode</label><input class="masukan" id="mm" value="Tunai"></div></div><div class="medan"><label for="mc">Catatan</label><input class="masukan" id="mc"></div>', kaki: '<button class="tbl utama" id="ok">Catat & terbitkan kwitansi</button>' });
            mm.$('#ok').onclick = function (ev) { A.simpan('bayar.manual', { tagihanIds: ids, jumlahTransfer: Number(mm.$('#mj').value.replace(/[^\d]/g, '')), metode: mm.$('#mm').value, catatan: mm.$('#mc').value }, ev.currentTarget).then(function () { ctx.h.pilih = {}; mm.tutup(); }); };
            return;
          }
          var tr = e.target.closest('tr[data-id]'); if (!tr) return; var tg = rows.find(function (x) { return x.id === tr.getAttribute('data-id'); });
          if (e.target.closest('[data-batal]')) UI.konfirmasi('Batalkan tagihan <b>' + esc(tg.noTagihan) + '</b>?', { bahaya: true, ok: 'Batalkan' }).then(function (y) { if (y) A.simpan('tagihan.batal', { id: tg.id }); });
          if (e.target.closest('[data-ubah]')) {
            var mu = UI.modal({ judul: 'Ubah tagihan ' + tg.noTagihan, isi: '<div class="medan"><label for="un">Uraian</label><input class="masukan" id="un" value="' + esc(tg.nama) + '"></div><div class="grid-2"><div class="medan"><label for="ua">Nominal</label><input class="masukan" id="ua" inputmode="numeric" value="' + Number(tg.jumlahAsal) + '"></div><div class="medan"><label for="up">Potongan</label><input class="masukan" id="up" inputmode="numeric" value="' + (Number(tg.potongan) || '') + '"></div></div><div class="grid-2"><div class="medan"><label for="ur">Alasan potongan</label><input class="masukan" id="ur" value="' + esc(tg.alasanPotongan || '') + '"></div><div class="medan"><label for="uj">Jatuh tempo</label><input class="masukan" type="date" id="uj" value="' + esc(String(tg.jatuhTempo).slice(0, 10)) + '"></div></div>', kaki: '<button class="tbl utama" id="ok">Simpan</button>' });
            mu.$('#ok').onclick = function (ev) { A.simpan('tagihan.ubah', { id: tg.id, nama: mu.$('#un').value, jumlahAsal: Number(mu.$('#ua').value.replace(/[^\d]/g, '')), potongan: Number(mu.$('#up').value.replace(/[^\d]/g, '')) || 0, alasan: mu.$('#ur').value, jatuhTempo: mu.$('#uj').value }, ev.currentTarget).then(function () { mu.tutup(); }); };
          }
        });
      });
    }
  });
})();
