/* admin-wa.js — WhatsApp & Notifikasi (Blast per batch 10/20/50, Antrean & Riwayat, Konfigurasi + matriks event)
   dan CRM Kontak (KPI, segmen, filter, aksi massal, detail + linimasa, impor CSV, ekspor). */
(function () {
  'use strict';
  var I = window.Inti, A = window.Adm, esc = I.esc, Q = I.Q, T = I.T, UI = I.UI;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ADM = ['owner', 'cs'];
  function badgeWA(s) { return s === 'Terdaftar' ? '<span class="lencana ok">✓ WA</span>' : s === 'Tidak Terdaftar' ? '<span class="lencana bad">✕ bukan WA</span>' : '<span class="lencana">? belum dicek</span>'; }
  var BLAST = { penerima: null, ringkas: null, terpilih: {} };

  /* ================================ WhatsApp & Notifikasi ================================ */
  A.halaman('wa', {
    judul: 'WhatsApp & Notifikasi', ikon: 'megaphone', peran: ADM,
    muat: function (ctx) { var t = (ctx.h && ctx.h.tab) || 'blast'; return t === 'antrean' ? [['notif.queue', { status: (ctx.h && ctx.h.st) || '' }]] : t === 'konfig' ? [] : [['wa.blastList', {}]]; },
    render: function (ctx) {
      var tab = ctx.h.tab || 'blast', owner = A.peran() === 'owner';
      var tabs = '<div class="tab-baris">' + [['blast', 'Blast WhatsApp', 'megaphone'], ['antrean', 'Antrean & Riwayat', 'inbox']].concat(owner ? [['konfig', 'Konfigurasi', 'settings']] : []).map(function (t) { return '<button data-tab="' + t[0] + '"' + (t[0] === tab ? ' class="aktif"' : '') + '>' + ic(t[2]) + ' ' + t[1] + '</button>'; }).join('') + '</div>';
      var ikat = function () { ctx.el.addEventListener('click', function (e) { var t = e.target.closest('[data-tab]'); if (t) { ctx.h.tab = t.getAttribute('data-tab'); A.Router.muatUlang(); } }); };
      if (tab === 'konfig') return T('notif.config', {}, { tanpaEpoch: true }).then(function (c) { ctx.el.innerHTML = tabs + halKonfig(c); ikat(); pasangKonfig(ctx, c); });
      return A.muatData(ctx).then(function (h) {
        if (tab === 'antrean') { ctx.el.innerHTML = tabs + halAntrean(h[0], ctx); ikat(); pasangAntrean(ctx); }
        else { ctx.el.innerHTML = tabs + halBlast(h[0]); ikat(); pasangBlast(ctx, h[0]); }
      });
    }
  });

  function halBlast(blasts) {
    var aktif = blasts.filter(function (b) { return b.status === 'Berjalan'; });
    var r = BLAST.ringkas;
    return '<div class="dua-kolom"><div class="pk"><div class="pk-kepala"><h2>' + ic('users') + ' 1. Pilih sasaran</h2></div>' +
      '<div class="grid-2"><div class="medan"><label for="bSumber">Sumber</label><select class="masukan" id="bSumber"><option value="crm">CRM Kontak</option><option value="manual">Tempel manual</option></select></div><div class="medan"><label for="bSeg">Segmen</label><select class="masukan" id="bSeg"><option value="">Semua segmen</option><option>Lead</option><option>Klien</option><option>Impor</option></select></div></div>' +
      '<div class="grid-2"><div class="medan"><label for="bTag">Tag (opsional)</label><input class="masukan" id="bTag" placeholder="mis. promo-des"></div><label class="baris" style="align-self:end;padding-bottom:10px"><input type="checkbox" id="bHanyaWA"> <span class="kecil">Hanya nomor terdeteksi WhatsApp</span></label></div>' +
      '<div class="medan" id="bManualW" hidden><label for="bManual">Satu nomor per baris: 0812…|Nama</label><textarea class="masukan" id="bManual" rows="4" placeholder="081234567890|Budi"></textarea></div>' +
      '<div class="baris"><button class="tbl kecil" id="bMuat">' + ic('users') + ' Muat penerima</button><button class="tbl kecil" id="bDeteksi"' + (BLAST.penerima ? '' : ' disabled') + '>' + ic('smartphone') + ' Deteksi nomor WA</button><span class="kecil" id="bProg"></span></div>' +
      (r ? '<div class="baris" style="margin-top:10px">' + [['Total', r.total, ''], ['Valid', r.valid, 'ok'], ['Tidak valid', r.tidakValid, 'bad'], ['Ganda', r.ganda, 'warn'], ['Terdaftar WA', r.terdaftarWA, 'ok'], ['Opt-out', r.optOut, '']].map(function (x) { return '<span class="lencana ' + x[2] + '">' + x[0] + ': ' + x[1] + '</span>'; }).join('') + '</div>' : '') +
      (BLAST.penerima ? '<div class="tabel-wrap" style="max-height:280px;overflow:auto;margin-top:10px"><table class="tabel"><thead><tr><th></th><th>Nama</th><th>Nomor</th><th>WA</th></tr></thead><tbody>' + BLAST.penerima.slice(0, 500).map(function (p, i) { var ok = p.valid && !p.ganda && !p.optOut; return '<tr' + (ok ? '' : ' class="redup"') + '><td><input type="checkbox" data-bp="' + i + '"' + (ok && BLAST.terpilih[i] !== false ? ' checked' : '') + (ok ? '' : ' disabled') + ' aria-label="Pilih penerima"></td><td>' + esc(p.nama) + (p.optOut ? ' <span class="lencana">opt-out</span>' : '') + '</td><td class="mono">' + esc(p.hp) + '</td><td>' + badgeWA(p.statusWA) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
      '</div><div class="pk"><div class="pk-kepala"><h2>' + ic('message-circle') + ' 2. Tulis pesan</h2></div>' +
      '<div class="medan"><label for="bJudul">Judul internal</label><input class="masukan" id="bJudul" placeholder="mis. Promo akhir tahun"></div>' +
      '<div class="medan"><label for="bPesan">Isi pesan</label><div class="baris">' + ['{nama}', '{institusi}', '{link}'].map(function (v) { return '<button class="tbl mini" data-sisip="' + v + '">' + v + '</button>'; }).join('') + '</div><textarea class="masukan" id="bPesan" rows="6" placeholder="Halo {nama} 👋 …"></textarea><span class="bantu">Tips: tambahkan "Balas STOP untuk berhenti". Kontak opt-out otomatis dilewati.</span></div>' +
      '<div class="kaca" style="padding:12px;background:#E7F8EE"><div class="kecil">Pratinjau</div><div id="bPrev" style="white-space:pre-wrap;font-size:14px;background:#fff;border-radius:12px 12px 12px 4px;padding:10px 12px;margin-top:6px;max-width:90%">—</div></div>' +
      '<div class="pk-kepala" style="margin-top:12px"><h2>' + ic('gauge') + ' 3. Batch & jeda</h2></div><div class="baris"><div class="tab-baris" style="margin:0" id="bBatch">' + [10, 20, 50].map(function (n) { return '<button data-batch="' + n + '"' + (n === 20 ? ' class="aktif"' : '') + '>' + n + '/batch</button>'; }).join('') + '</div><div class="medan" style="width:140px"><input class="masukan" id="bJeda" value="5" aria-label="Jeda detik"><span class="bantu">jeda detik (mis. 3-8)</span></div></div>' +
      '<p class="kecil" id="bEst"></p><button class="tbl utama kilau nyala penuh" id="bMulai">' + ic('rocket') + ' Mulai Blast</button></div></div>' +
      '<div class="pk" style="margin-top:16px"><div class="pk-kepala"><h2>' + ic('history') + ' Riwayat blast</h2>' + (aktif.length ? '<span class="lencana info">' + aktif.length + ' berjalan · server mengirim 1 batch/menit walau halaman ditutup</span>' : '') + '</div>' +
      (blasts.length ? '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>Tanggal</th><th>Judul</th><th>Batch · jeda</th><th>Progres</th><th>Status</th><th class="aksi">Aksi</th></tr></thead><tbody>' + blasts.map(function (b) {
        return '<tr data-id="' + esc(b.id) + '"><td class="kecil">' + I.tgl(b.tanggal, true) + '</td><td><b>' + esc(b.judul) + '</b><br><span class="kecil">' + esc(b.sasaran || '') + '</span></td><td>' + b.ukuranBatch + ' · ' + esc(b.jeda) + ' dtk</td><td><span class="mini-batang"><i style="width:' + b.persen + '%"></i></span><span class="kecil">' + b.terkirim + ' terkirim · ' + b.gagal + ' gagal · ' + b.sisa + ' sisa</span></td><td>' + A.status(b.status) + '</td><td class="aksi">' + (b.status === 'Berjalan' ? '<button class="tbl mini" data-lanjut>' + ic('play', 'kecil') + ' Kirim batch sekarang</button><button class="tbl mini bahaya" data-stop>' + ic('x', 'kecil') + ' Hentikan</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada blast', 'Blast pertama Anda akan tercatat di sini.')) + '</div>';
  }
  function pasangBlast(ctx, blasts) {
    var el = ctx.el, batch = 20;
    var est = function () { var n = (BLAST.penerima || []).filter(function (p, i) { return p.valid && !p.ganda && !p.optOut && BLAST.terpilih[i] !== false && (!$('#bHanyaWA', el).checked || p.statusWA === 'Terdaftar'); }).length; $('#bEst', el).textContent = n ? n + ' penerima → ' + Math.ceil(n / batch) + ' batch · ±' + Math.ceil(n / batch) + ' menit (1 batch/menit)' : 'Muat penerima terlebih dahulu.'; return n; };
    var prev = function () { var p = (BLAST.penerima || [])[0] || { nama: 'Budi' }; $('#bPrev', el).textContent = ($('#bPesan', el).value || '—').replace(/\{nama\}/g, p.nama).replace(/\{institusi\}/g, (A.boot() || {}).brand || '').replace(/\{link\}/g, (A.boot() || {}).appUrl || ''); };
    est();
    $('#bSumber', el).onchange = function () { $('#bManualW', el).hidden = this.value !== 'manual'; };
    $('#bPesan', el).oninput = prev;
    $('#bHanyaWA', el).onchange = est;
    el.addEventListener('change', function (e) { var c = e.target.closest('[data-bp]'); if (c) { BLAST.terpilih[c.getAttribute('data-bp')] = c.checked; est(); } });
    el.addEventListener('click', function (e) {
      var s = e.target.closest('[data-sisip]'); if (s) { var ta = $('#bPesan', el), p = ta.selectionStart || ta.value.length; ta.value = ta.value.slice(0, p) + s.getAttribute('data-sisip') + ta.value.slice(p); ta.focus(); prev(); return; }
      var b = e.target.closest('[data-batch]'); if (b) { batch = Number(b.getAttribute('data-batch')); $$('#bBatch button', el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); est(); return; }
      var tr = e.target.closest('tr[data-id]');
      if (tr && e.target.closest('[data-lanjut]')) return UI.sibuk(e.target.closest('[data-lanjut]'), function () { return T('wa.blastProcess', { blastId: tr.getAttribute('data-id') }); }).then(function () { UI.toast('Batch dikirim.', 'ok'); A.Router.muatUlang(); }, UI.galat);
      if (tr && e.target.closest('[data-stop]')) return UI.konfirmasi('Hentikan blast ini? Pesan yang belum terkirim dibatalkan.', { bahaya: true, ok: 'Hentikan' }).then(function (y) { if (y) A.simpan('wa.blastStop', { blastId: tr.getAttribute('data-id') }); });
    });
    $('#bMuat', el).onclick = function (e) {
      UI.sibuk(e.currentTarget, function () { return T('wa.audience', { sumber: $('#bSumber', el).value, segmen: $('#bSeg', el).value, tag: $('#bTag', el).value.trim(), manual: $('#bManual', el).value }, { tanpaEpoch: true }); }).then(function (r) { BLAST.penerima = r.rows; BLAST.ringkas = r.ringkas; BLAST.terpilih = {}; A.Router.muatUlang(); }, UI.galat);
    };
    $('#bDeteksi', el).onclick = function (e) {
      var nomor = BLAST.penerima.filter(function (p) { return p.valid && !p.statusWA; }).map(function (p) { return p.hp; }), btn = e.currentTarget, i = 0, hasil = {};
      if (!nomor.length) { UI.toast('Semua nomor sudah dicek.', 'info'); return; }
      btn.disabled = true;
      var langkah = function () {
        if (i >= nomor.length) { btn.disabled = false; BLAST.penerima.forEach(function (p) { if (hasil[p.hp]) p.statusWA = hasil[p.hp]; }); BLAST.ringkas.terdaftarWA = BLAST.penerima.filter(function (p) { return p.statusWA === 'Terdaftar'; }).length; A.Router.muatUlang(); return; }
        $('#bProg', el).textContent = 'Mengecek ' + Math.min(nomor.length, i + 50) + '/' + nomor.length + '…';
        T('wa.validate', { nomor: nomor.slice(i, i + 50) }, { tanpaEpoch: true }).then(function (r) { Object.assign(hasil, r.hasil); i += 50; langkah(); }, function (er) { btn.disabled = false; $('#bProg', el).textContent = ''; UI.galat(er); });
      };
      langkah();
    };
    $('#bMulai', el).onclick = function (e) {
      var n = est(), pesan = $('#bPesan', el).value.trim();
      if (!n) { UI.toast('Belum ada penerima valid.', 'warn'); return; }
      if (pesan.length < 5) { UI.toast('Tulis isi pesan.', 'warn'); return; }
      var penerima = BLAST.penerima.filter(function (p, i) { return p.valid && !p.ganda && !p.optOut && BLAST.terpilih[i] !== false && (!$('#bHanyaWA', el).checked || p.statusWA === 'Terdaftar'); }).map(function (p) { return { hp: p.hp, nama: p.nama }; });
      UI.konfirmasi('Kirim ke <b>' + penerima.length + '</b> nomor dalam ' + Math.ceil(penerima.length / batch) + ' batch?<br><span class="kecil">Gunakan nomor WA yang “hangat”, mulai dari batch kecil, dan jeda acak ≥5 detik untuk menghindari pemblokiran.</span>', { ok: 'Mulai blast' }).then(function (y) {
        if (!y) return;
        A.simpan('wa.blastCreate', { judul: $('#bJudul', el).value, pesan: pesan, ukuranBatch: batch, jeda: $('#bJeda', el).value.trim() || '5', sasaran: ($('#bSeg', el).value || 'Semua') + ($('#bTag', el).value ? ' · tag ' + $('#bTag', el).value : ''), penerima: penerima }, e.currentTarget).then(function () { BLAST.penerima = null; BLAST.ringkas = null; });
      });
    };
  }

  function halAntrean(q, ctx) {
    var r = q.ringkas || {}, st = ctx.h.st || '';
    return '<div class="kpi-grid">' + [['Menunggu', r.Antri || 0, 'hourglass', 'Antri'], ['Terkirim', r.Terkirim || 0, 'circle-check', 'Terkirim'], ['Gagal', r.Gagal || 0, 'circle-alert', 'Gagal'], ['Dibatalkan', r.Batal || 0, 'x', 'Batal']].map(function (k) { return '<div class="pk kpi klik" data-st="' + k[3] + '"><span class="ikon">' + ic(k[2]) + '</span><span class="label">' + k[0] + '</span><span class="nilai">' + k[1] + '</span></div>'; }).join('') + '</div>' +
      '<div class="pk"><div class="alat"><span class="lencana pink">' + (st ? 'Filter: ' + esc(st) : 'Semua status') + '</span>' + (st ? '<button class="tbl mini" data-st="">Hapus filter</button>' : '') + '<span style="margin-left:auto"></span><button class="tbl kecil" data-proses>' + ic('refresh-cw') + ' Proses sekarang</button>' + (A.peran() === 'owner' ? '<button class="tbl kecil" data-ulang>' + ic('history') + ' Ulangi yang gagal</button>' : '') + '</div>' +
      (q.rows.length ? '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>Waktu</th><th>Kanal</th><th>Tujuan</th><th>Event</th><th>Pesan</th><th>Status</th></tr></thead><tbody>' + q.rows.map(function (x) { return '<tr><td class="kecil">' + I.tgl(x.dikirim || x.dibuat, true) + '</td><td><span class="lencana ' + (x.kanal === 'WA' ? 'ok' : 'info') + '">' + esc(x.kanal) + '</span></td><td class="mono kecil">' + esc(x.tujuan) + '<br>' + esc(x.nama || '') + '</td><td class="kecil">' + esc(x.event) + '</td><td class="kecil" style="max-width:300px">' + esc(x.pesan) + '</td><td>' + A.status(x.status) + (x.respon ? '<br><span class="kecil">' + esc(x.respon) + '</span>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('Antrean kosong', 'Notifikasi otomatis & blast akan tercatat di sini.')) + '</div>';
  }
  function pasangAntrean(ctx) {
    ctx.el.addEventListener('click', function (e) {
      var s = e.target.closest('[data-st]'); if (s) { ctx.h.st = s.getAttribute('data-st'); A.Router.muatUlang(); return; }
      var p = e.target.closest('[data-proses]'); if (p) return UI.sibuk(p, function () { return T('notif.processNow', {}); }).then(function (r) { UI.toast('Diproses: ' + (r.diproses || 0) + ' pesan.', 'ok'); A.Router.muatUlang(); }, UI.galat);
      var u = e.target.closest('[data-ulang]'); if (u) A.simpan('notif.retry', {}, u);
    });
  }

  function halKonfig(c) {
    var m = c.matriks;
    return '<div class="dua-kolom"><div class="pk"><div class="pk-kepala"><h2>' + ic('whatsapp') + ' WhatsApp (Fonnte)</h2><label class="saklar"><input type="checkbox" id="cWa"' + (c.waAktif ? ' checked' : '') + '><span></span></label></div>' +
      '<div class="medan"><label for="cTok">Token Fonnte</label><input class="masukan" id="cTok" type="password" autocomplete="off" placeholder="' + (c.tokenAda ? esc(c.token) + ' (isi untuk mengganti)' : 'Tempel token dari fonnte.com → Device') + '"><span class="bantu">Disimpan di Script Properties, tidak pernah tampil utuh. Kosong = tidak diubah.</span></div>' +
      '<div class="baris"><button class="tbl kecil" id="cDev">' + ic('smartphone') + ' Cek perangkat</button><input class="masukan" id="cTesNo" placeholder="08… untuk tes" style="width:170px;min-height:36px"><button class="tbl kecil" id="cTesWa">' + ic('send') + ' Kirim tes WA</button>' + (c.tokenAda ? '<button class="tbl mini bahaya" id="cHapus">Hapus token</button>' : '') + '</div><div id="cDevInfo" class="kecil"></div>' +
      '<div class="grid-2"><div class="medan"><label for="cBatch">Batch blast bawaan</label><select class="masukan" id="cBatch">' + [10, 20, 50].map(function (n) { return '<option' + (n === c.batchDefault ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></div><div class="medan"><label for="cJeda">Jeda (detik)</label><input class="masukan" id="cJeda" value="' + esc(c.jeda) + '"></div></div>' +
      '<label class="baris" style="justify-content:space-between"><span class="kecil">Deteksi otomatis nomor kontak baru (tiap ±10 menit)</span><span class="saklar"><input type="checkbox" id="cDet"' + (c.deteksiOtomatis ? ' checked' : '') + '><span></span></span></label>' +
      '<div class="medan"><label for="cAwa">WA admin (penerima notifikasi lead & bukti bayar)</label><input class="masukan" id="cAwa" value="' + esc(c.adminWa) + '" placeholder="08…"></div></div>' +
      '<div class="pk"><div class="pk-kepala"><h2>' + ic('mail') + ' Email</h2><label class="saklar"><input type="checkbox" id="cEm"' + (c.emailAktif ? ' checked' : '') + '><span></span></label></div><p class="kecil">Sisa kuota email hari ini: <b>' + c.kuotaEmail + '</b> (akun Gmail gratis ±100/hari).</p>' +
      '<div class="medan"><label for="cNama">Nama pengirim</label><input class="masukan" id="cNama" value="' + esc(c.namaPengirim) + '"></div><div class="medan"><label for="cAem">Email admin</label><input class="masukan" id="cAem" value="' + esc(c.adminEmail) + '"></div>' +
      '<div class="baris"><input class="masukan" id="cTesEm" placeholder="email untuk tes" style="flex:1;min-height:36px"><button class="tbl kecil" id="cTesEmail">' + ic('send') + ' Kirim tes email</button></div><p class="kecil">Trigger antrean: ' + (c.trigger ? '<span class="lencana ok">aktif</span>' : '<span class="lencana bad">belum aktif — jalankan pasangTrigger() di editor</span>') + '</p></div></div>' +
      '<div class="pk" style="margin-top:16px"><div class="pk-kepala"><h2>' + ic('sliders-horizontal') + ' Matriks notifikasi otomatis</h2><span class="kecil">Saklar per kejadian × kanal. Klik ✎ untuk mengubah isi pesan.</span></div><div class="tabel-wrap"><table class="tabel"><thead><tr><th>Kejadian</th><th>WhatsApp</th><th>Email</th><th></th></tr></thead><tbody>' +
      Object.keys(m).map(function (k) { var x = m[k]; return '<tr data-ev="' + k + '"><td><b>' + esc(x.label) + '</b><br><span class="kecil mono">' + k + '</span></td><td><label class="saklar"><input type="checkbox" data-mk="wa"' + (x.wa ? ' checked' : '') + '><span></span></label></td><td><label class="saklar"><input type="checkbox" data-mk="email"' + (x.email ? ' checked' : '') + '><span></span></label></td><td class="aksi"><button class="tbl-ikon kecil" data-tpl aria-label="Ubah template">' + ic('pencil') + '</button></td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="simpan-mengambang"><button class="tbl utama kilau nyala" id="cSimpan">' + ic('check') + ' Simpan konfigurasi</button></div></div>';
  }
  function pasangKonfig(ctx, c) {
    var el = ctx.el, matriks = JSON.parse(JSON.stringify(c.matriks));
    el.addEventListener('change', function (e) { var mk = e.target.closest('[data-mk]'); if (mk) matriks[mk.closest('tr').getAttribute('data-ev')][mk.getAttribute('data-mk')] = mk.checked; });
    el.addEventListener('click', function (e) {
      var tp = e.target.closest('[data-tpl]'); if (!tp) return;
      var k = tp.closest('tr').getAttribute('data-ev'), x = matriks[k];
      var m = UI.modal({ judul: x.label, isi: '<div class="medan"><label for="ts">Subjek email</label><input class="masukan" id="ts" value="' + esc(x.subjek) + '"></div><div class="medan"><label for="tp">Isi pesan</label><textarea class="masukan" id="tp" rows="7">' + esc(x.pesan) + '</textarea><span class="bantu">Variabel: ' + (x.pesanDefault.match(/\{\w+\}/g) || []).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' ') + ' · *tebal* untuk huruf tebal di WA.</span></div>', kaki: '<button class="tbl" id="tb">↺ Kembalikan bawaan</button><button class="tbl utama" id="tk">Pakai</button>' });
      m.$('#tb').onclick = function () { m.$('#ts').value = x.subjekDefault; m.$('#tp').value = x.pesanDefault; };
      m.$('#tk').onclick = function () { x.subjek = m.$('#ts').value; x.pesan = m.$('#tp').value; m.tutup(); UI.toast('Template diubah. Tekan Simpan konfigurasi.', 'info'); };
    });
    $('#cDev', el).onclick = function (e) { UI.sibuk(e.currentTarget, function () { return T('wa.device', {}, { tanpaEpoch: true }); }).then(function (d) { $('#cDevInfo', el).innerHTML = 'Perangkat: <b>' + esc(d.device || '-') + '</b> · status <span class="lencana ' + (d.device_status === 'connect' ? 'ok' : 'bad') + '">' + esc(d.device_status || '-') + '</span> · paket ' + esc(d.package || '-') + ' · kuota ' + esc(d.quota || '-'); }, UI.galat); };
    $('#cTesWa', el).onclick = function (e) { UI.sibuk(e.currentTarget, function () { return T('wa.test', { nomor: $('#cTesNo', el).value }, { tanpaEpoch: true, lengkap: true }); }).then(function (r) { UI.toast(r.message, 'ok'); }, UI.galat); };
    $('#cTesEmail', el).onclick = function (e) { UI.sibuk(e.currentTarget, function () { return T('email.test', { email: $('#cTesEm', el).value }, { tanpaEpoch: true, lengkap: true }); }).then(function (r) { UI.toast(r.message, 'ok'); }, UI.galat); };
    var hapus = $('#cHapus', el); if (hapus) hapus.onclick = function (e) { UI.konfirmasi('Hapus token Fonnte? WhatsApp otomatis berhenti.', { bahaya: true, ok: 'Hapus' }).then(function (y) { if (y) A.simpan('notif.configSave', { token: '__HAPUS__', waAktif: false }, e.target); }); };
    $('#cSimpan', el).onclick = function (e) {
      A.simpan('notif.configSave', { waAktif: $('#cWa', el).checked, emailAktif: $('#cEm', el).checked, token: $('#cTok', el).value.trim(), batchDefault: Number($('#cBatch', el).value), jeda: $('#cJeda', el).value.trim(), deteksiOtomatis: $('#cDet', el).checked, namaPengirim: $('#cNama', el).value, adminWa: $('#cAwa', el).value.trim(), adminEmail: $('#cAem', el).value.trim(), matriks: matriks }, e.currentTarget, { tanpaSesudah: true });
    };
  }

  /* ================================ CRM Kontak ================================ */
  A.halaman('crm', {
    judul: 'CRM Kontak', ikon: 'users', peran: ADM,
    muat: function (ctx) { var h = ctx.h || {}; return [['crm.stats', {}], ['crm.list', { cari: h.cari || '', segmen: h.segmen || '', statusWA: h.statusWA || '', optOut: !!h.optOut, duplikat: !!h.duplikat, masalah: !!h.masalah, tag: h.tag || '', halaman: h.hal || 1, per: 50 }]]; },
    render: function (ctx) {
      return A.muatData(ctx).then(function (h) {
        var s = h[0], L = h[1], f = ctx.h, pilih = f.pilih = f.pilih || {};
        var kpi = [['Total kontak', s.total, 'users', {}], ['WA terverifikasi', s.terdaftarWA, 'circle-check', { statusWA: 'Terdaftar' }], ['Email valid', s.emailValid, 'mail', {}], ['Belum dicek WA', s.belumCek, 'smartphone', { statusWA: 'belum' }], ['Opt-out', s.optOut, 'eye-off', { optOut: 1 }], ['Duplikat', s.duplikat, 'copy', { duplikat: 1 }]];
        ctx.el.innerHTML = '<div class="kpi-grid">' + kpi.map(function (k, i) { return '<div class="pk kpi klik" data-kpi="' + i + '"><span class="ikon">' + ic(k[2]) + '</span><span class="label">' + k[0] + '</span><span class="nilai">' + k[1] + '</span></div>'; }).join('') + '</div>' +
          '<div class="pk"><div class="alat"><div class="cari">' + ic('search') + '<input class="masukan" type="search" placeholder="Cari nama, email, nomor…" value="' + esc(f.cari || '') + '" data-cari></div>' +
          '<select class="masukan" data-f="segmen"><option value="">Semua segmen</option>' + Object.keys(L.facet.segmen).map(function (x) { return '<option' + (x === f.segmen ? ' selected' : '') + ' value="' + esc(x) + '">' + esc(x) + ' (' + L.facet.segmen[x] + ')</option>'; }).join('') + '</select>' +
          '<select class="masukan" data-f="tag"><option value="">Semua tag</option>' + Object.keys(L.facet.tag).map(function (x) { return '<option' + (x === f.tag ? ' selected' : '') + ' value="' + esc(x) + '">' + esc(x) + '</option>'; }).join('') + '</select>' +
          '<button class="tbl kecil" data-sync>' + ic('refresh-cw') + ' Sinkron</button><label class="tbl kecil">' + ic('upload') + ' Impor CSV<input type="file" accept=".csv,text/csv" hidden data-impor></label><button class="tbl kecil" data-tpl>' + ic('download') + ' Template</button>' + (A.peran() === 'owner' ? '<button class="tbl kecil" data-ekspor>' + ic('file-spreadsheet') + ' Ekspor</button>' : '') + '</div>' +
          ((f.segmen || f.statusWA || f.optOut || f.duplikat || f.tag || f.cari) ? '<div class="baris" style="margin:-4px 0 10px"><span class="kecil">' + L.total + ' kontak cocok</span><button class="tbl mini" data-reset>Hapus semua filter</button></div>' : '') +
          (L.rows.length ? '<div class="tabel-wrap"><table class="tabel"><thead><tr><th><input type="checkbox" data-semua aria-label="Pilih semua"></th><th>Nama</th><th>Email</th><th>WhatsApp</th><th>Tag</th><th>Terakhir dihubungi</th><th>Pesan</th><th class="aksi"></th></tr></thead><tbody>' + L.rows.map(function (k) {
            var masalah = !k.wa || k.emailValid === 'tidak' || k.duplikat;
            return '<tr data-id="' + esc(k.id) + '"' + (masalah ? ' style="background:#FFFBEA"' : '') + '><td><input type="checkbox" data-pk' + (pilih[k.id] ? ' checked' : '') + ' aria-label="Pilih"></td><td><b>' + esc(k.nama) + '</b><br><span class="lencana ungu">' + esc(k.segmen) + '</span>' + (k.optOut ? ' <span class="lencana">opt-out</span>' : '') + (k.duplikat ? ' <span class="lencana warn">duplikat</span>' : '') + '</td>' +
              '<td class="kecil">' + (k.email ? esc(k.email) + (k.emailValid === 'tidak' ? ' ⚠' : '') : '—') + '</td><td><span class="mono kecil">' + esc(k.wa || '—') + '</span><br>' + (k.wa ? badgeWA(k.statusWA) : '') + '</td><td class="kecil">' + esc(k.tag || '') + '</td><td class="kecil">' + (k.terakhirDihubungi ? I.tgl(k.terakhirDihubungi, true) : '—') + '</td><td>' + k.jumlahPesan + '</td>' +
              '<td class="aksi">' + (k.wa ? '<a class="tbl-ikon kecil" style="color:#128C4A" target="_blank" rel="noopener" href="' + esc(I.waLink(k.wa)) + '" aria-label="WhatsApp">' + ic('whatsapp') + '</a>' : '') + '<button class="tbl-ikon kecil" data-detail aria-label="Detail">' + ic('eye') + '</button></td></tr>';
          }).join('') + '</tbody></table></div>' : UI.kosong('Tidak ada kontak', 'Tekan Sinkron untuk menarik kontak dari Leads & Klien, atau impor CSV.')) +
          (L.total > L.per ? '<div class="halaman-nav">' + Array.apply(null, { length: Math.min(20, Math.ceil(L.total / L.per)) }).map(function (x, i) { return '<button data-hal="' + (i + 1) + '"' + (i + 1 === L.halaman ? ' class="aktif"' : '') + '>' + (i + 1) + '</button>'; }).join('') + '</div>' : '') +
          '<div class="aksi-massal" id="cMassal" hidden><b id="cInfo"></b><span style="margin-left:auto"></span><button class="tbl" data-m="tag">' + ic('tag') + ' Beri tag</button><button class="tbl" data-m="blast">' + ic('megaphone') + ' Blast</button><button class="tbl" data-m="deteksi">' + ic('smartphone') + ' Deteksi WA</button><button class="tbl" data-m="optout">' + ic('eye-off') + ' Opt-out</button><button class="tbl" data-m="optin">Opt-in</button></div>' +
          '<p class="kecil" style="margin-top:10px">Sinkron terakhir: ' + (L.syncTerakhir ? I.tgl(new Date(Number(L.syncTerakhir)).toISOString(), true) : 'belum') + ' · otomatis tiap 30 menit.</p></div>';
        var el = ctx.el;
        var massal = function () { var n = Object.keys(pilih).length; $('#cMassal', el).hidden = !n; $('#cInfo', el).textContent = n + ' dipilih'; };
        massal();
        $('[data-cari]', el).addEventListener('input', I.debounce(function (e) { f.cari = e.target.value; f.hal = 1; A.Router.muatUlang(); }, 350));
        el.addEventListener('change', function (e) {
          var sf = e.target.closest('[data-f]'); if (sf) { f[sf.getAttribute('data-f')] = sf.value; f.hal = 1; A.Router.muatUlang(); return; }
          var c = e.target.closest('[data-pk]'); if (c) { var id = c.closest('tr').getAttribute('data-id'); if (c.checked) pilih[id] = 1; else delete pilih[id]; massal(); return; }
          if (e.target.matches('[data-semua]')) { $$('[data-pk]', el).forEach(function (x) { x.checked = e.target.checked; var id = x.closest('tr').getAttribute('data-id'); if (x.checked) pilih[id] = 1; else delete pilih[id]; }); massal(); return; }
          var imp = e.target.closest('[data-impor]'); if (imp && imp.files[0]) {
            imp.files[0].text().then(function (txt) {
              var baris = txt.replace(/^\ufeff/, '').split(/\r?\n/).filter(String), sep = baris[0].indexOf(';') > -1 ? ';' : ',', head = baris[0].toLowerCase().split(sep).map(function (x) { return x.trim().replace(/"/g, ''); });
              var idx = function (n) { return head.findIndex(function (h) { return n.some(function (x) { return h.indexOf(x) > -1; }); }); };
              var iN = idx(['nama', 'name']), iW = idx(['wa', 'whatsapp', 'hp', 'phone']), iE = idx(['email']), iS = idx(['segmen']), iT = idx(['tag']);
              var rows = baris.slice(1).map(function (b) { var c = b.split(sep).map(function (x) { return x.trim().replace(/^"|"$/g, ''); }); return { nama: c[iN] || '', wa: c[iW] || '', email: iE > -1 ? c[iE] : '', segmen: iS > -1 ? c[iS] : '', tag: iT > -1 ? c[iT] : '' }; });
              A.simpan('crm.import', { rows: rows });
            });
          }
        });
        el.addEventListener('click', function (e) {
          var k = e.target.closest('[data-kpi]'); if (k) { var x = kpi[Number(k.getAttribute('data-kpi'))][3]; ['statusWA', 'optOut', 'duplikat', 'masalah', 'segmen', 'tag'].forEach(function (q) { delete f[q]; }); Object.assign(f, x); f.hal = 1; A.Router.muatUlang(); return; }
          if (e.target.closest('[data-reset]')) { ['statusWA', 'optOut', 'duplikat', 'masalah', 'segmen', 'tag', 'cari'].forEach(function (q) { delete f[q]; }); A.Router.muatUlang(); return; }
          var hl = e.target.closest('[data-hal]'); if (hl) { f.hal = Number(hl.getAttribute('data-hal')); A.Router.muatUlang(); return; }
          if (e.target.closest('[data-sync]')) return A.simpan('crm.sync', {}, e.target.closest('[data-sync]'));
          if (e.target.closest('[data-tpl]')) return I.Berkas.csv('template-impor-kontak', ['nama', 'wa', 'email', 'segmen', 'tag'], [{ nama: 'Budi Santoso', wa: '081234567890', email: 'budi@contoh.com', segmen: 'Seminar', tag: 'prospek' }]);
          if (e.target.closest('[data-ekspor]')) return T('crm.export', { cari: f.cari, segmen: f.segmen, tag: f.tag }, { tanpaEpoch: true }).then(function (rows) { I.Berkas.excel('Kontak-CRM-' + new Date().toISOString().slice(0, 10), Object.keys(rows[0] || { Nama: 1 }), rows); }, UI.galat);
          var m = e.target.closest('[data-m]'); if (m) return aksiMassal(m.getAttribute('data-m'), Object.keys(pilih), ctx, m);
          var tr = e.target.closest('tr[data-id]'); if (tr && e.target.closest('[data-detail]')) detailKontak(tr.getAttribute('data-id'));
        });
      });
    }
  });
  function aksiMassal(aksi, ids, ctx, btn) {
    if (aksi === 'tag') { var m = UI.modal({ judul: 'Beri tag ke ' + ids.length + ' kontak', isi: '<input class="masukan" id="tg" placeholder="mis. promo-des">', kaki: '<button class="tbl utama" id="ok">Terapkan</button>' }); m.$('#ok').onclick = function (e) { A.simpan('crm.bulk', { ids: ids, aksi: 'tag', nilai: m.$('#tg').value }, e.currentTarget).then(function () { m.tutup(); }); }; return; }
    if (aksi === 'optout' || aksi === 'optin') return A.simpan('crm.bulk', { ids: ids, aksi: aksi }, btn).then(function () { ctx.h.pilih = {}; });
    if (aksi === 'blast') return T('wa.audience', { ids: ids }, { tanpaEpoch: true }).then(function (r) { BLAST.penerima = r.rows; BLAST.ringkas = r.ringkas; BLAST.terpilih = {}; ctx.h.pilih = {}; I.Data.hapusSemua(); location.hash = '#/wa'; }, UI.galat);
    if (aksi === 'deteksi') return T('wa.audience', { ids: ids }, { tanpaEpoch: true }).then(function (r) { var nomor = r.rows.filter(function (p) { return p.valid; }).map(function (p) { return p.hp; }); return T('wa.validate', { nomor: nomor.slice(0, 50) }); }).then(function () { UI.toast('Status WA diperbarui (maks. 50 nomor per proses).', 'ok'); A.Router.muatUlang(); }, UI.galat);
  }
  function detailKontak(id) {
    var l = A.laci({ judul: 'Detail kontak', isi: UI.kerangka(3, 70) });
    T('crm.detail', { id: id }, { tanpaEpoch: true }).then(function (d) {
      var k = d.kontak;
      l.$('.laci-isi').innerHTML = '<div class="pengguna-chip"><span class="av">' + esc(k.nama.charAt(0)) + '</span><div><b>' + esc(k.nama) + '</b><small>' + esc(k.segmen) + ' · sumber ' + esc(k.sumber) + '</small></div></div>' +
        '<div class="baris">' + (k.wa ? '<a class="tbl kecil" style="color:#128C4A" target="_blank" rel="noopener" href="' + esc(I.waLink(k.wa)) + '">' + ic('whatsapp') + ' ' + esc(k.wa) + '</a>' : '') + (k.email ? '<a class="tbl kecil" href="mailto:' + esc(k.email) + '">' + ic('mail') + ' Email</a>' : '') + '</div>' +
        '<div class="grid-2"><div class="medan"><label for="dn">Nama</label><input class="masukan" id="dn" value="' + esc(k.nama) + '"></div><div class="medan"><label for="dw">WhatsApp</label><input class="masukan" id="dw" value="' + esc(k.wa) + '"></div></div><div class="medan"><label for="de">Email</label><input class="masukan" id="de" value="' + esc(k.email) + '"></div>' +
        '<div class="medan"><label for="dt">Tag (pisahkan koma)</label><input class="masukan" id="dt" value="' + esc(k.tag) + '"></div><div class="medan"><label for="dc">Catatan</label><textarea class="masukan" id="dc" rows="3">' + esc(k.catatan || '') + '</textarea></div>' +
        '<label class="baris" style="justify-content:space-between"><span><b class="kecil">Opt-out</b><br><span class="kecil">Tidak menerima blast (notifikasi transaksi tetap terkirim)</span></span><span class="saklar"><input type="checkbox" id="do"' + (k.optOut ? ' checked' : '') + '><span></span></span></label>' +
        '<button class="tbl utama kecil" id="dSimpan">' + ic('check') + ' Simpan kontak</button>' +
        '<div class="pk-kepala" style="margin-top:8px"><h2>' + ic('history') + ' Linimasa</h2></div><div class="baris"><select class="masukan" id="ik" style="width:auto"><option>Telepon</option><option>WA Manual</option><option>Kunjungan</option><option>Catatan</option></select><input class="masukan" id="ir" placeholder="Ringkasan interaksi" style="flex:1"><button class="tbl kecil" id="iSimpan">Catat</button></div>' +
        '<div class="linimasa">' + (d.timeline.length ? d.timeline.map(function (t) { return '<div><small>' + I.tgl(t.tanggal, true) + ' · ' + esc(t.kanal) + ' · ' + esc(t.arah || '') + (t.status ? ' · ' + esc(t.status) : '') + '</small>' + esc(t.ringkasan) + '</div>'; }).join('') : '<p class="kecil">Belum ada interaksi.</p>') + '</div>';
      l.$('#dSimpan').onclick = function (e) { UI.sibuk(e.currentTarget, function () { return T('crm.save', { id: id, nama: l.$('#dn').value, wa: l.$('#dw').value, email: l.$('#de').value, tag: l.$('#dt').value, catatan: l.$('#dc').value, optOut: l.$('#do').checked }); }).then(function () { UI.toast('Kontak disimpan.', 'ok'); A.Router.muatUlang(); }, UI.galat); };
      l.$('#iSimpan').onclick = function (e) { UI.sibuk(e.currentTarget, function () { return T('crm.interaksi', { kontakId: id, kanal: l.$('#ik').value, ringkasan: l.$('#ir').value }); }).then(function () { l.tutup(); UI.toast('Interaksi dicatat.', 'ok'); detailKontak(id); }, UI.galat); };
    }, function (e) { l.$('.laci-isi').innerHTML = '<p>' + esc(e.message) + '</p>'; });
  }
})();
