/* klien.js — Area Klien: masuk (No. Pesanan/WA + sandi), progres proyek, tagihan, unggah 1 bukti untuk banyak tagihan,
   riwayat pembayaran & unduh kwitansi PDF ber-QR. Login → dasbor dalam 1 panggilan (_sesudah). */
(function () {
  'use strict';
  /** Tahap pengerjaan (dari pengaturan ALUR) sebagai langkah bertanda: selesai ✓, sedang berjalan, berikutnya. */
  function tahapHtml(tahap, x) {
    if (!tahap || !tahap.length || x.status === 'Batal' || x.tahapIdx == null) return '';
    var kini = x.status === 'Selesai' ? tahap.length : x.tahapIdx;
    return '<ol class="tahap-klien" aria-label="Tahap pengerjaan">' + tahap.map(function (t, i) {
      var st = i < kini ? 'ok' : i === kini ? 'kini' : '';
      return '<li class="' + st + '"' + (st === 'kini' ? ' aria-current="step"' : '') + '><span class="titik">' + (st === 'ok' ? ic('check', 'kecil') : i + 1) + '</span><span class="nama">' + I.esc(t) + '</span></li>';
    }).join('') + '</ol>';
  }
  var I = window.Inti, esc = I.esc, rp = I.rp, app, D = null, pilih = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function lencana(st) { var m = { 'Lunas': 'ok', 'Gratis': 'ok', 'Terverifikasi': 'ok', 'Menunggu Verifikasi': 'warn', 'Menunggu': 'warn', 'Belum Bayar': 'pink', 'Terlambat': 'bad', 'Ditolak': 'bad', 'Dikerjakan': 'info', 'Baru': 'ungu', 'Selesai': 'ok', 'Batal': '' }; return '<span class="lencana ' + (m[st] || '') + '">' + esc(st) + '</span>'; }

  function layarMasuk(pesan) {
    app.innerHTML = '<div class="layar-masuk"><div class="latar"></div><form class="kartu-masuk kaca kuat" id="fMasuk" novalidate>' +
      '<a class="logo" href="index.html">' + esc(I.CFG.APP_NAMA || 'Digitalandiandin') + '</a><h1>Area Klien</h1><p class="sub">Masuk dengan nomor pesanan (atau nomor WhatsApp) untuk melihat progres, tagihan, dan kwitansi.</p>' +
      (pesan ? '<div class="lencana warn" style="justify-self:center">' + esc(pesan) + '</div>' : '') +
      '<div class="medan"><label for="nomor">No. Pesanan / No. WhatsApp</label><input class="masukan" id="nomor" autocomplete="username" placeholder="DA-2612-001 atau 0812…" required></div>' +
      '<div class="medan"><label for="sandi">Kata sandi</label><input class="masukan" id="sandi" type="password" autocomplete="current-password" required></div>' +
      '<button class="tbl utama kilau nyala penuh" type="submit">' + ic('log-out') + ' Masuk</button>' +
      '<p class="catatan">' + ic('lock', 'kecil') + ' 5 kali salah berturut-turut mengunci akun selama 15 menit. Lupa sandi? Hubungi kami lewat WhatsApp.</p>' +
      '<a class="kembali" href="index.html">' + ic('arrow-left', 'kecil') + ' Kembali ke situs</a></form></div>';
    $('#fMasuk').onsubmit = function (e) {
      e.preventDefault();
      var btn = e.target.querySelector('[type=submit]'), nomor = $('#nomor').value.trim(), sandi = $('#sandi').value;
      if (!nomor || !sandi) { I.UI.toast('Isi nomor dan kata sandi.', 'warn'); return; }
      I.UI.sibuk(btn, function () { return I.T('auth.klien', { nomor: nomor, sandi: sandi }, { lengkap: true, sesudah: [['klien.saya', {}]] }); }).then(function (res) {
        I.Sesi.simpan(res.data.token, res.data.me);
        var s = res.sesudah && res.sesudah[0];
        if (s && s.ok) { I.Data.c[I.Data.kunci('klien.saya', {})] = { d: s.data, t: Date.now(), h: 0 }; }
        mulaiDasbor(res.data.wajibGanti);
      }, I.UI.galat);
    };
    if (!I.API.siap()) I.UI.toast('Konfigurasi belum lengkap: isi GAS_API_URL di js/config.js.', 'warn');
  }

  function mulaiDasbor(wajibGanti) {
    var simpan = I.Data.ada('klien.saya', {});
    if (simpan) render(simpan); else app.innerHTML = '<div class="klien-wadah">' + I.UI.kerangka(4, 120) + '</div>';
    I.Q('klien.saya', {}).then(function (d) { render(d); if (wajibGanti || (d.profil && d.profil.wajibGanti)) gantiSandi(true); }, function (e) { if (e.code !== 'AUTH_REQUIRED') I.UI.galat(e); });
  }

  function render(d) {
    D = d; pilih = {};
    var p = d.profil || {}, belum = d.tagihan.filter(function (t) { return t.status === 'Belum Bayar' || t.status === 'Terlambat'; });
    var totalBelum = belum.reduce(function (a, t) { return a + t.jumlah; }, 0);
    app.innerHTML = '<div class="klien-wadah">' +
      '<div class="klien-atas"><a class="logo" href="index.html" style="font-size:26px">' + esc(d.brand || 'Digitalandiandin') + '</a><div class="baris"><a class="tbl kecil" href="' + esc(I.waLink(d.wa, 'Halo, saya ' + p.nama + ' (Area Klien).')) + '" target="_blank" rel="noopener">' + ic('whatsapp') + ' Bantuan</a><button class="tbl kecil" id="tSandi">' + ic('key-round') + ' Ganti sandi</button><button class="tbl kecil" id="tKeluar">' + ic('log-out') + ' Keluar</button></div></div>' +
      '<div class="pk" style="display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between"><div><div class="label pink">SELAMAT DATANG</div><h1 style="font-size:24px;margin-top:4px">Halo, ' + esc(p.nama) + ' 👋</h1><p class="kecil">' + esc(p.instansi || '') + (p.wa ? ' · ' + esc(p.wa) : '') + '</p></div>' +
      '<div class="baris"><div class="kpi pk" style="padding:12px 16px"><span class="ket">Tagihan belum dibayar</span><span class="nilai" style="font-size:20px">' + rp(totalBelum) + '</span></div>' + (belum.length ? '<button class="tbl utama kilau nyala" id="tBayarSemua">' + ic('upload') + ' Bayar & unggah bukti</button>' : '') + '</div></div>' +
      '<div class="pk"><div class="pk-kepala"><h2>' + ic('rocket') + ' Progres proyek</h2></div>' + (d.pesanan.length ? '<div class="grid-2">' + d.pesanan.map(function (x) {
        return '<div class="kaca kartu-pesanan" style="padding:16px"><div class="baris antara"><span class="no">' + esc(x.noPesanan) + '</span>' + lencana(x.status) + '</div><b style="font-size:16px">' + esc(x.judul) + '</b><span class="kecil">' + esc(x.layanan || '') + (x.target ? ' · Target ' + I.tgl(x.target) : '') + '</span><div class="baris antara kecil"><span>Progres</span><b>' + x.progres + '%</b></div><div class="batang-besar"><i style="width:' + x.progres + '%"></i></div>' + tahapHtml(d.tahap, x) + '</div>';
      }).join('') + '</div>' : I.UI.kosong('Belum ada pesanan', 'Pesanan Anda akan tampil di sini.')) + '</div>' +
      '<div class="pk"><div class="pk-kepala"><h2>' + ic('receipt') + ' Tagihan</h2><span class="kecil">Centang beberapa tagihan untuk dibayar dengan 1 bukti transfer.</span></div>' +
      (d.tagihan.length ? '<div class="tabel-wrap"><table class="tabel kartu-hp ada-cek"><thead><tr><th></th><th>No. Tagihan</th><th>Uraian</th><th>Jumlah</th><th>Jatuh tempo</th><th>Status</th></tr></thead><tbody>' + d.tagihan.map(function (t) {
        var bisa = t.status === 'Belum Bayar' || t.status === 'Terlambat';
        return '<tr><td class="cek">' + (bisa ? '<input type="checkbox" data-pilih="' + esc(t.id) + '" aria-label="Pilih ' + esc(t.noTagihan) + '">' : '') + '</td><td class="mono" data-l="No.">' + esc(t.noTagihan) + '</td><td data-l="Uraian">' + esc(t.nama) + ' <span class="kecil">' + esc(t.noPesanan) + (t.potongan ? ' · potongan ' + rp(t.potongan) + (t.alasanPotongan ? ' (' + esc(t.alasanPotongan) + ')' : '') : '') + '</span></td><td data-l="Jumlah"><b>' + rp(t.jumlah) + '</b></td><td data-l="Jatuh tempo">' + I.tgl(t.jatuhTempo) + '</td><td data-l="Status">' + lencana(t.status) + '</td></tr>';
      }).join('') + '</tbody></table></div><div class="baris" style="margin-top:12px"><button class="tbl utama kilau" id="tBayarPilih" disabled>' + ic('upload') + ' Unggah bukti untuk tagihan terpilih</button><span class="kecil" id="ringkasPilih"></span></div>' : I.UI.kosong('Belum ada tagihan', '')) + '</div>' +
      '<div class="pk"><div class="pk-kepala"><h2>' + ic('wallet') + ' Cara membayar</h2></div><div class="bayar-daftar" style="display:flex;flex-wrap:wrap;gap:10px">' + String(d.metodeBayar || '').split(/\n/).filter(String).map(function (m) { var x = m.split('|'); return '<div class="kaca" style="padding:12px 16px"><b>' + esc(x[0]) + '</b><br>' + esc(x[1] || '') + (x[1] && /\d{6,}/.test(x[1]) ? ' <button class="tbl mini" data-salin="' + esc(x[1]) + '">' + ic('copy', 'kecil') + ' Salin</button>' : '') + (x[2] ? '<br><span class="kecil">' + esc(x[2]) + '</span>' : '') + '</div>'; }).join('') + '</div></div>' +
      '<div class="pk"><div class="pk-kepala"><h2>' + ic('history') + ' Riwayat pembayaran & kwitansi</h2></div>' + (d.bayar.length ? '<div class="tabel-wrap"><table class="tabel kartu-hp"><thead><tr><th>Tanggal</th><th>Tagihan</th><th>Total</th><th>Status</th><th class="aksi">Kwitansi</th></tr></thead><tbody>' + d.bayar.map(function (b) {
        return '<tr><td data-l="Tanggal">' + I.tgl(b.tanggal, true) + '</td><td data-l="Tagihan">' + b.items.map(function (x) { return esc(x.noTagihan); }).join(', ') + '</td><td data-l="Total"><b>' + rp(b.total) + '</b></td><td data-l="Status">' + lencana(b.status) + (b.status === 'Ditolak' && b.catatan ? '<br><span class="kecil">' + esc(b.catatan) + '</span>' : '') + '</td><td class="aksi">' + (b.status === 'Terverifikasi' ? '<button class="tbl kecil utama" data-kw="' + esc(b.grup) + '">' + ic('download') + ' ' + esc(b.noKwitansi) + '</button>' : '<span class="kecil">—</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : I.UI.kosong('Belum ada pembayaran', 'Setelah bukti diverifikasi, kwitansi bisa diunduh di sini.')) + '</div>' +
      '</div>';
    $('#tKeluar').onclick = function () { I.Sesi.hapus(); layarMasuk('Anda telah keluar.'); };
    $('#tSandi').onclick = function () { gantiSandi(false); };
    var tbs = $('#tBayarSemua'); if (tbs) tbs.onclick = function () { bukaUnggah(belum.map(function (t) { return t.id; })); };
    var tbp = $('#tBayarPilih'); if (tbp) tbp.onclick = function () { bukaUnggah(Object.keys(pilih)); };
    app.onchange = function (e) {
      var c = e.target.closest('[data-pilih]'); if (!c) return;
      if (c.checked) pilih[c.getAttribute('data-pilih')] = 1; else delete pilih[c.getAttribute('data-pilih')];
      var ids = Object.keys(pilih), tot = D.tagihan.filter(function (t) { return pilih[t.id]; }).reduce(function (a, t) { return a + t.jumlah; }, 0);
      $('#tBayarPilih').disabled = !ids.length; $('#ringkasPilih').textContent = ids.length ? ids.length + ' tagihan · ' + rp(tot) : '';
    };
    app.onclick = function (e) {
      var k = e.target.closest('[data-kw]'); if (k) { unduhKwitansi(k.getAttribute('data-kw'), k); return; }
      var s = e.target.closest('[data-salin]'); if (s) I.UI.salin(s.getAttribute('data-salin'), 'Nomor rekening');
    };
  }

  function bukaUnggah(ids) {
    var tg = D.tagihan.filter(function (t) { return ids.indexOf(t.id) > -1; }), total = tg.reduce(function (a, t) { return a + t.jumlah; }, 0), berkas = null;
    var metode = String(D.metodeBayar || '').split(/\n/).filter(String).map(function (m) { return m.split('|')[0]; });
    var m = I.UI.modal({ judul: 'Unggah bukti transfer', isi:
      '<div class="kaca" style="padding:12px 14px"><b>' + tg.length + ' tagihan · ' + rp(total) + '</b><div class="kecil">' + tg.map(function (t) { return esc(t.noTagihan) + ' — ' + esc(t.nama); }).join('<br>') + '</div></div>' +
      '<label class="zona-jatuh" id="zona" tabindex="0">' + ic('cloud-upload') + '<b>Seret & lepas bukti di sini, atau klik untuk memilih</b><span class="kecil">JPG, PNG, atau PDF · maks. 5 MB</span><input type="file" id="fBukti" accept="image/*,application/pdf" hidden></label><div id="pratinjau"></div>' +
      '<div class="grid-2"><div class="medan"><label for="jml">Jumlah yang ditransfer</label><input class="masukan" id="jml" inputmode="numeric" value="' + total + '"></div><div class="medan"><label for="mtd">Metode</label><select class="masukan" id="mtd">' + metode.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '<option>Transfer lainnya</option></select></div></div>' +
      '<div class="medan"><label for="cat">Catatan (opsional)</label><input class="masukan" id="cat" maxlength="300" placeholder="mis. transfer dari rekening a.n. …"></div>',
      kaki: '<button class="tbl" data-tutup>Batal</button><button class="tbl utama kilau" id="kirim" disabled>' + ic('send') + ' Kirim bukti</button>' });
    var pilihBerkas = function (f) {
      if (!f) return;
      if (f.size > 12 * 1024 * 1024) { I.UI.toast('Berkas terlalu besar.', 'warn'); return; }
      I.Berkas.gambar(f, 1600, .8).then(function (b) {
        if (b.ukuran > 5 * 1024 * 1024) { I.UI.toast('Ukuran setelah kompres masih > 5 MB.', 'warn'); return; }
        berkas = b; m.$('#kirim').disabled = false;
        m.$('#pratinjau').innerHTML = /^image/.test(b.mime) ? '<img class="pratinjau-bukti" src="' + b.url + '" alt="Pratinjau bukti">' : '<div class="lencana info">' + ic('file-text', 'kecil') + ' ' + esc(b.nama) + '</div>';
      }, I.UI.galat);
    };
    var zona = m.$('#zona');
    m.$('#fBukti').onchange = function (e) { pilihBerkas(e.target.files[0]); };
    zona.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); m.$('#fBukti').click(); } });
    ['dragenter', 'dragover'].forEach(function (ev) { zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.add('di-atas'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.remove('di-atas'); }); });
    zona.addEventListener('drop', function (e) { pilihBerkas(e.dataTransfer.files[0]); });
    m.$('#kirim').onclick = function (e) {
      var jml = Number(String(m.$('#jml').value).replace(/[^\d]/g, ''));
      if (jml < total) { I.UI.toast('Jumlah transfer kurang dari total tagihan (' + rp(total) + ').', 'warn'); return; }
      I.UI.sibuk(e.currentTarget, function () {
        return I.T('klien.bukti', { tagihanIds: ids, jumlahTransfer: jml, metode: m.$('#mtd').value, catatan: m.$('#cat').value, file: { nama: berkas.nama, mime: berkas.mime, data: berkas.data } }, { sesudah: [['klien.saya', {}]], lengkap: true, batasMs: 90000 });
      }).then(function (res) {
        m.tutup(); I.UI.toast(res.message || 'Bukti terkirim.', 'ok');
        var s = res.sesudah && res.sesudah[0]; if (s && s.ok) render(s.data); else I.Q('klien.saya', {}, { paksa: true }).then(render);
      }, I.UI.galat);
    };
  }

  function unduhKwitansi(grup, btn) {
    I.UI.sibuk(btn, function () { return I.Q('kwitansi.data', { grup: grup }).then(function (d) { return window.Kwitansi.unduh(d); }); }).then(function () { I.UI.toast('Kwitansi diunduh.', 'ok'); }, I.UI.galat);
  }

  function gantiSandi(wajib) {
    var m = I.UI.modal({ judul: wajib ? 'Buat kata sandi baru' : 'Ganti kata sandi', isi: (wajib ? '<p class="lencana warn">Demi keamanan, ganti kata sandi awal Anda sekarang.</p>' : '') +
      '<div class="medan"><label for="sl">Kata sandi saat ini</label><input class="masukan" id="sl" type="password" autocomplete="current-password"></div>' +
      '<div class="medan"><label for="sb">Kata sandi baru</label><input class="masukan" id="sb" type="password" autocomplete="new-password"><span class="bantu">Minimal 8 karakter, berisi huruf dan angka.</span></div>',
      kaki: '<button class="tbl utama" id="sg">Simpan</button>' });
    m.$('#sg').onclick = function (e) {
      I.UI.sibuk(e.currentTarget, function () { return I.T('auth.ganti', { lama: m.$('#sl').value, baru: m.$('#sb').value }, { tanpaEpoch: true }); }).then(function () { m.tutup(); I.UI.toast('Kata sandi diganti.', 'ok'); }, I.UI.galat);
    };
  }

  function mulai() {
    app = document.getElementById('app');
    window.Efek.awan(document.getElementById('awan'), { n: 5, tinggiMaks: 70, opasitas: .9 });
    I.Data.saatBerubah = I.debounce(function (a) { if (a === 'klien.saya' && D) { var d = I.Data.ada('klien.saya', {}); if (d) render(d); } }, 150);
    if (I.Sesi.muat()) { I.Data.pulihkanSesi(); mulaiDasbor(false); } else layarMasuk();
    I.API.hangatkan('pub');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else mulai();
})();
