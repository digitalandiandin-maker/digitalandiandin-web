/* admin-laporan.js — Pipeline Pesanan (Kanban per tahap ALUR, seret-lepas + tombol ‹ ›), Laporan & Keuangan
   (pendapatan bulanan, umur piutang, funnel, per layanan), dan pencarian global (Ctrl+K / tombol Cari di bilah atas). */
(function () {
  'use strict';
  var I = window.Inti, A = window.Adm, esc = I.esc, rp = I.rp, Q = I.Q, UI = I.UI;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var OWN = ['owner'], ADM = ['owner', 'cs'];
  var WARNA = { diterima: '#D6337C', ditagihkan: '#7C5CD6', umur: ['#EC93B8', '#DE6699', '#C83F7D', '#9E215C', '#6B103E'] };   // tervalidasi (CVD & ramp ordinal)
  function tglPendek(s) { return s ? I.tgl(String(s).slice(0, 10)) : '-'; }

  /* ============================== PIPELINE (KANBAN) ============================== */
  function kolomDari(p) { return p.status === 'Selesai' ? 'Selesai' : p.status === 'Batal' ? 'Batal' : 'tahap:' + p.tahapIdx; }
  function kartuHtml(p, kolom, boleh) {
    var i = kolom.map(function (k) { return k.id; }).indexOf(kolomDari(p)), kiri = i > 0 && kolom[i - 1].id !== 'Batal' ? kolom[i - 1] : null, kanan = i > -1 && i < kolom.length - 1 && kolom[i + 1].id !== 'Batal' ? kolom[i + 1] : null;
    var lunasPct = p.tagihanTotal ? Math.round(p.tagihanLunas / p.tagihanTotal * 100) : 0;
    return '<article class="kartu-pl' + (p.lewat ? ' lewat' : '') + (boleh ? ' bisa-seret' : '') + '" data-id="' + esc(p.id) + '" tabindex="0" aria-label="' + esc(p.noPesanan + ' ' + p.judul) + '">' +
      '<div class="baris antara"><span class="mono kecil">' + esc(p.noPesanan) + '</span><span class="baris" style="gap:4px">' + (p.tampilQuest === 'ya' ? '<span title="Tampil sebagai quest di situs">' + ic('sparkles', 'kecil') + '</span>' : '') + (p.lewat ? '<span class="lencana bad">Lewat target</span>' : '') + '</span></div>' +
      '<b class="pl-judul">' + esc(p.judul) + '</b><span class="kecil">' + esc(p.klien) + (p.layanan ? ' · ' + esc(p.layanan) : '') + '</span>' +
      '<div class="pl-progres" title="Progres ' + p.progres + '%"><i style="width:' + p.progres + '%"></i></div>' +
      '<div class="pl-meta"><span>' + ic('calendar-clock', 'kecil') + ' ' + (p.status === 'Selesai' ? 'Selesai ' + tglPendek(p.selesai) : p.target ? tglPendek(p.target) : 'tanpa target') + '</span><b>' + p.progres + '%</b></div>' +
      '<div class="pl-meta"><span>' + ic('receipt', 'kecil') + ' ' + (p.tagihanTotal ? rp(p.tagihanLunas) + ' / ' + rp(p.tagihanTotal) : 'belum ditagih') + '</span>' + (p.tagihanTotal ? '<span class="lencana ' + (lunasPct >= 100 ? 'ok' : lunasPct ? 'warn' : 'pink') + '">' + lunasPct + '% lunas</span>' : '') + '</div>' +
      (p.nilai ? '<div class="pl-nilai">' + rp(p.nilai) + '</div>' : '') +
      (boleh ? '<div class="pl-aksi">' + (kiri ? '<button type="button" class="tbl-ikon kecil" data-ke="' + esc(kiri.id) + '" aria-label="Pindah ke ' + esc(kiri.l) + '" title="← ' + esc(kiri.l) + '">' + ic('chevron-left') + '</button>' : '<span></span>') +
        '<button type="button" class="tbl mini" data-ubah>' + ic('pencil', 'kecil') + ' Ubah</button>' +
        (kanan ? '<button type="button" class="tbl-ikon kecil" data-ke="' + esc(kanan.id) + '" aria-label="Pindah ke ' + esc(kanan.l) + '" title="' + esc(kanan.l) + ' →">' + ic('chevron-right') + '</button>' : '<span></span>') + '</div>' : '') +
      '</article>';
  }

  A.halaman('pipeline', {
    judul: 'Pipeline Pesanan', ikon: 'kanban', peran: ADM,
    muat: function () { return [['pipeline.data', {}]]; },
    render: function (ctx) {
      return A.muatData(ctx).then(function (h) {
        var d = h[0], f = ctx.h, q = (f.cari || '').toLowerCase(), boleh = d.bolehPindah;
        var kolom = d.tahap.map(function (t, i) { return { id: 'tahap:' + i, l: t, no: String(i + 1) }; }).concat([{ id: 'Selesai', l: 'Selesai', ikon: 'circle-check' }]);
        if (f.batal) kolom.push({ id: 'Batal', l: 'Batal', ikon: 'x' });
        var tampil = d.pesanan.filter(function (p) { return !q || (p.noPesanan + ' ' + p.judul + ' ' + p.klien + ' ' + p.layanan).toLowerCase().indexOf(q) > -1; });
        var per = {}; kolom.forEach(function (k) { per[k.id] = []; });
        tampil.forEach(function (p) { var k = kolomDari(p); if (per[k]) per[k].push(p); });
        Object.keys(per).forEach(function (k) { per[k].sort(function (a, b) { return (b.lewat - a.lewat) || String(a.target || '9999').localeCompare(String(b.target || '9999')); }); });
        var aktif = d.pesanan.filter(function (p) { return p.status === 'Baru' || p.status === 'Dikerjakan'; });
        var nBatal = d.pesanan.filter(function (p) { return p.status === 'Batal'; }).length, nLewat = aktif.filter(function (p) { return p.lewat; }).length;
        ctx.el.innerHTML = '<div class="pk"><div class="alat"><div class="cari">' + ic('search') + '<input class="masukan" type="search" placeholder="Cari no. pesanan, proyek, klien…" value="' + esc(f.cari || '') + '" data-cari></div>' +
          '<label class="baris kecil" style="gap:8px"><span class="saklar"><input type="checkbox" data-batal' + (f.batal ? ' checked' : '') + '><span></span></span> Tampilkan batal (' + nBatal + ')</label>' +
          (boleh ? '<button class="tbl utama kecil kilau" data-baru>' + ic('plus') + ' Pesanan baru</button>' : '<span class="lencana">' + ic('eye', 'kecil') + ' Mode lihat — hanya Owner yang bisa memindahkan</span>') + '</div>' +
          '<div class="pl-ringkas"><span><b>' + aktif.length + '</b> proyek aktif</span><span><b>' + rp(aktif.reduce(function (a, p) { return a + p.nilai; }, 0)) + '</b> nilai pipeline</span>' +
          '<span' + (nLewat ? ' class="bahaya"' : '') + '><b>' + nLewat + '</b> lewat target</span>' + (boleh ? '<span class="kecil">Seret kartu ke kolom lain, atau pakai tombol ‹ ›. Progres & status ikut menyesuaikan, dan klien dikabari bila notifikasi aktif.</span>' : '') + '</div></div>' +
          '<div class="kanban" id="kanban">' + kolom.map(function (k) {
            var isi = per[k.id], total = isi.reduce(function (a, p) { return a + p.nilai; }, 0);
            return '<section class="kolom-pl" data-kolom="' + esc(k.id) + '" aria-label="' + esc(k.l) + ', ' + isi.length + ' pesanan"><header><span class="no">' + (k.no ? esc(k.no) : ic(k.ikon, 'kecil')) + '</span><h3>' + esc(k.l) + '</h3><span class="lencana">' + isi.length + '</span><small>' + (total ? rp(total) : '') + '</small></header>' +
              '<div class="kolom-isi">' + (isi.length ? isi.map(function (p) { return kartuHtml(p, kolom, boleh); }).join('') : '<p class="pl-kosong">' + (boleh ? 'Seret kartu ke sini' : 'Kosong') + '</p>') + '</div></section>';
          }).join('') + '</div>';
        var el = ctx.el, cari = $('[data-cari]', el);
        cari.addEventListener('input', I.debounce(function (e) { f.cari = e.target.value; A.Router.muatUlang(); }, 300));
        $('[data-batal]', el).onchange = function (e) { f.batal = e.target.checked; A.Router.muatUlang(); };

        var cariP = function (id) { return d.pesanan.find(function (x) { return x.id === id; }); };
        var labelKolom = function (id) { var k = kolom.find(function (x) { return x.id === id; }); return k ? k.l : id; };
        var pindah = function (id, ke) {
          var p = cariP(id); if (!p || kolomDari(p) === ke) return;
          var lanjut = ke === 'Selesai' && p.tagihanTotal > p.tagihanLunas
            ? UI.konfirmasi('Tagihan <b>' + esc(p.noPesanan) + '</b> belum lunas (' + rp(p.tagihanTotal - p.tagihanLunas) + ' tersisa). Tetap tandai proyek <b>Selesai</b>?', { ok: 'Tandai selesai' })
            : Promise.resolve(true);
          lanjut.then(function (y) {
            if (!y) return;
            var c = $('.kartu-pl[data-id="' + id + '"]', el), tujuan = $('.kolom-pl[data-kolom="' + ke + '"] .kolom-isi', el);   // optimis: kartu langsung pindah
            if (c && tujuan) {
              var kosong = $('.pl-kosong', tujuan); if (kosong) kosong.remove(); tujuan.insertBefore(c, tujuan.firstChild); c.classList.add('baru-pindah');
              if (ke === 'Selesai' || ke === 'Batal') { c.classList.remove('lewat'); $$('.lencana.bad', c).forEach(function (x) { x.remove(); }); }
            }
            A.simpan('pesanan.pindah', { id: id, ke: ke }).catch(function () { A.Router.muatUlang(); });
          });
        };
        var ubah = function (id) {
          if (!boleh || !A.formPesanan) return;
          Promise.all([Q('pesanan.list', {}), Q('klien.list', {}), Q('data.list', { tabel: 'Layanan' })]).then(function (r) {
            var full = r[0].find(function (x) { return x.id === id; }); if (full) A.formPesanan(full, r[1], r[2]);
          }, UI.galat);
        };
        el.addEventListener('click', function (e) {
          if (el._abaikanKlik) { el._abaikanKlik = false; return; }
          if (e.target.closest('[data-baru]')) { Promise.all([Q('klien.list', {}), Q('data.list', { tabel: 'Layanan' })]).then(function (r) { if (!r[0].length) { UI.toast('Tambah klien terlebih dahulu di menu Klien & Pesanan.', 'warn'); return; } A.formPesanan(null, r[0], r[1]); }, UI.galat); return; }
          var c = e.target.closest('.kartu-pl'); if (!c) return;
          var b = e.target.closest('[data-ke]'); if (b) { pindah(c.getAttribute('data-id'), b.getAttribute('data-ke')); return; }
          if (e.target.closest('[data-ubah]') || boleh) ubah(c.getAttribute('data-id'));
        });
        el.addEventListener('keydown', function (e) {
          var c = e.target.closest && e.target.closest('.kartu-pl'); if (!c || e.target !== c) return;
          if (e.key === 'Enter') { e.preventDefault(); ubah(c.getAttribute('data-id')); }
        });
        if (boleh) pasangSeret(ctx, pindah, labelKolom);
        // gulir ke kolom yang dicari terakhir (HP: papan bergeser horizontal)
      });
    }
  });

  /** Seret-lepas dengan pointer (mouse/pena). Di layar sentuh papan tetap bisa digeser; pindah lewat tombol ‹ ›. */
  function pasangSeret(ctx, pindah, labelKolom) {
    var el = ctx.el, s = null, papan = $('#kanban', el);
    var gerak = function (e) {
      if (!s) return;
      if (!s.aktif) {
        if (Math.abs(e.clientX - s.x0) + Math.abs(e.clientY - s.y0) < 7) return;
        s.aktif = true; var r = s.c.getBoundingClientRect();
        s.dx = s.x0 - r.left; s.dy = s.y0 - r.top;
        s.hantu = s.c.cloneNode(true); s.hantu.className += ' hantu'; s.hantu.style.width = r.width + 'px'; s.hantu.setAttribute('aria-hidden', 'true');
        document.body.appendChild(s.hantu); s.c.classList.add('diseret'); document.body.classList.add('sedang-seret');
      }
      e.preventDefault();
      s.hantu.style.transform = 'translate(' + (e.clientX - s.dx) + 'px,' + (e.clientY - s.dy) + 'px) rotate(2deg)';
      s.hantu.style.visibility = 'hidden';
      var bawah = document.elementFromPoint(e.clientX, e.clientY); s.hantu.style.visibility = '';
      var k = bawah && bawah.closest('.kolom-pl');
      $$('.kolom-pl.sasaran', el).forEach(function (x) { if (x !== k) x.classList.remove('sasaran'); });
      if (k && el.contains(k)) { k.classList.add('sasaran'); s.ke = k.getAttribute('data-kolom'); } else s.ke = null;
      var pr = papan.getBoundingClientRect();   // gulir otomatis di tepi papan
      if (e.clientX > pr.right - 60) papan.scrollLeft += 18; else if (e.clientX < pr.left + 60) papan.scrollLeft -= 18;
    };
    var lepas = function () {
      window.removeEventListener('pointermove', gerak); window.removeEventListener('pointerup', lepas); window.removeEventListener('pointercancel', lepas);
      if (!s) return;
      var x = s; s = null;
      if (!x.aktif) return;
      el._abaikanKlik = true; setTimeout(function () { el._abaikanKlik = false; }, 0);
      x.hantu.remove(); x.c.classList.remove('diseret'); document.body.classList.remove('sedang-seret');
      $$('.kolom-pl.sasaran', el).forEach(function (k) { k.classList.remove('sasaran'); });
      if (x.ke && !ctx.basi()) pindah(x.id, x.ke);
    };
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      var c = e.target.closest('.kartu-pl'); if (!c || e.target.closest('button, a, input')) return;
      s = { c: c, id: c.getAttribute('data-id'), x0: e.clientX, y0: e.clientY, aktif: false, ke: null };
      window.addEventListener('pointermove', gerak); window.addEventListener('pointerup', lepas); window.addEventListener('pointercancel', lepas);
    });
  }

  /* ============================== LAPORAN & KEUANGAN ============================== */
  /** Batang berkelompok (diterima vs ditagihkan) per bulan — satu sumbu Rupiah, sudut atas membulat 4px, celah 2px. */
  function grafikBulan(bulan) {
    var W = 640, H = 240, kiri = 48, bawah = 26, atas = 12, n = bulan.length, tinggi = H - atas - bawah;
    var maks = A.skalaRapi(Math.max.apply(null, bulan.map(function (b) { return Math.max(b.diterima, b.ditagihkan); }).concat([0])), false);
    var lebar = (W - kiri - 8) / n, w = Math.max(4, lebar * .32), s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Pendapatan diterima dan ditagihkan per bulan">';
    for (var i = 0; i <= 4; i++) { var y = atas + tinggi * i / 4; s += '<line class="garis-bantu" x1="' + kiri + '" x2="' + W + '" y1="' + y + '" y2="' + y + '"/><text x="' + (kiri - 6) + '" y="' + (y + 3) + '" text-anchor="end">' + A.ringkasAngka(Math.round(maks * (4 - i) / 4)) + '</text>'; }
    var batang = function (x, v, warna) {
      var h = tinggi * v / maks; if (!(h > 0)) return '';
      var y = atas + tinggi - h, r = Math.min(4, w / 2, h);
      return '<path d="M' + x + ',' + (y + h) + 'V' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + 'V' + (y + h) + 'Z" fill="' + warna + '"/>';
    };
    bulan.forEach(function (b, i) {
      var x0 = kiri + i * lebar, tengah = x0 + lebar / 2;
      s += batang(tengah - w - 1, b.diterima, WARNA.diterima) + batang(tengah + 1, b.ditagihkan, WARNA.ditagihkan);
      s += '<text x="' + tengah + '" y="' + (H - 8) + '" text-anchor="middle">' + A.BULAN[i] + '</text>';
      s += '<rect class="hit" data-i="' + i + '" x="' + x0 + '" y="' + atas + '" width="' + lebar + '" height="' + tinggi + '" fill="transparent"/>';
    });
    return s + '</svg>';
  }
  function barisBatang(daftar, opsi) {
    opsi = opsi || {};
    var maks = Math.max.apply(null, daftar.map(function (x) { return x.v; }).concat([1]));
    return '<div class="bb">' + daftar.map(function (x, i) {
      var pct = Math.max(x.v > 0 ? 1.5 : 0, x.v / maks * 100);
      return '<div class="bb-baris"' + (x.title ? ' title="' + esc(x.title) + '"' : '') + '><span class="bb-label">' + esc(x.l) + '</span><span class="bb-jalur"><i style="width:' + pct + '%;background:' + (x.warna || opsi.warna || WARNA.diterima) + '"></i></span><span class="bb-nilai">' + x.teks + '</span></div>';
    }).join('') + '</div>';
  }
  function funnelHtml(tahap) {
    var awal = tahap[0] ? tahap[0].n : 0;
    if (!awal) return UI.kosong('Belum ada data', 'Angka muncul setelah ada data di tahun ini.');
    return barisBatang(tahap.map(function (t, i) {
      var dari = i ? tahap[i - 1].n : 0, pct = i && dari ? Math.round(t.n / dari * 100) : null;
      return { l: t.l, v: t.n, teks: '<b>' + t.n + '</b>' + (pct !== null ? ' <small>' + pct + '% dari tahap sebelumnya</small>' : ''), warna: WARNA.diterima };
    }));
  }

  A.halaman('laporan', {
    judul: 'Laporan & Keuangan', ikon: 'chart-column', peran: OWN,
    muat: function (ctx) { var t = (ctx.h && ctx.h.tahun) || new Date().getFullYear(); return [['laporan.data', { tahun: Number(t) }]]; },
    render: function (ctx) {
      return A.muatData(ctx).then(function (h) {
        var d = h[0], k = d.kpi, T = d.tahun, f = ctx.h;
        var delta = k.diterimaLalu ? Math.round((k.diterima - k.diterimaLalu) / k.diterimaLalu * 100) : null, tertagih = k.ditagihkan ? Math.round(k.diterima / k.ditagihkan * 100) : null;
        var kpi = function (ikon, label, nilai, ket, ke) { return '<div class="pk kpi' + (ke ? ' klik' : '') + '"' + (ke ? ' data-lompat="' + ke + '"' : '') + '><span class="ikon">' + ic(ikon) + '</span><span class="label">' + label + '</span><span class="nilai">' + nilai + '</span><span class="ket">' + ket + '</span></div>'; };
        var totalPiutang = d.piutang.reduce(function (a, e) { return a + e.jumlah; }, 0);
        ctx.el.innerHTML = '<div class="alat"><label class="baris kecil" style="gap:8px">Tahun <select class="masukan" style="width:auto" data-tahun>' + d.tahunAda.map(function (y) { return '<option' + (y === T ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select></label>' +
          '<span class="kecil">Piutang & tagihan terlambat dihitung per ' + tglPendek(d.hariIni) + '</span><span style="margin-left:auto"></span>' +
          '<button class="tbl kecil" data-xls="bulan">' + ic('file-spreadsheet') + ' Excel pendapatan</button><button class="tbl kecil" data-xls="piutang">' + ic('file-spreadsheet') + ' Excel piutang</button></div>' +
          '<div class="kpi-grid enam">' +
          kpi('banknote', 'Diterima ' + T, rp(k.diterima), delta === null ? 'dari pembayaran terverifikasi' : '<span class="' + (delta >= 0 ? 'naik' : 'turun') + '">' + (delta >= 0 ? '+' : '') + delta + '%</span> vs ' + (T - 1)) +
          kpi('receipt', 'Ditagihkan ' + T, rp(k.ditagihkan), tertagih === null ? 'tagihan terbit tahun ini' : tertagih + '% sudah diterima') +
          kpi('hand-coins', 'Piutang berjalan', rp(k.piutang), k.piutangN + ' tagihan belum lunas', 'piutang') +
          kpi('circle-alert', 'Lewat jatuh tempo', rp(k.terlambat), k.terlambatN + ' tagihan terlambat', 'telat') +
          kpi('briefcase', 'Nilai kontrak baru', rp(k.nilaiKontrak), k.pesananN + ' pesanan' + (k.pesananN ? ' · rata-rata ' + rp(k.rataProyek) : '') + ' · ' + k.selesaiN + ' selesai') +
          kpi('user-check', 'Konversi lead → klien', k.konversi === null ? '—' : String(k.konversi).replace('.', ',') + '%', k.leadN + ' lead masuk tahun ini') + '</div>' +
          '<div class="dua-kolom"><div class="pk"><div class="pk-kepala"><h2>' + ic('chart-column') + ' Pendapatan per bulan ' + T + '</h2><div class="legenda"><span><i style="background:' + WARNA.diterima + '"></i>Diterima</span><span><i style="background:' + WARNA.ditagihkan + '"></i>Ditagihkan</span></div></div>' +
          '<div class="grafik-wadah" id="gBulan">' + grafikBulan(d.bulan) + '<div class="tip-grafik" hidden></div></div>' +
          '<details class="tabel-data"><summary>Lihat tabel data</summary><div class="tabel-wrap"><table class="tabel"><thead><tr><th>Bulan</th><th style="text-align:right">Diterima</th><th style="text-align:right">Ditagihkan</th></tr></thead><tbody>' +
          d.bulan.map(function (b, i) { return '<tr><td>' + A.BULAN[i] + ' ' + T + '</td><td style="text-align:right">' + rp(b.diterima) + '</td><td style="text-align:right">' + rp(b.ditagihkan) + '</td></tr>'; }).join('') + '</tbody></table></div></details></div>' +
          '<div class="pk" id="piutang"><div class="pk-kepala"><h2>' + ic('hand-coins') + ' Umur piutang</h2><span class="kecil">' + rp(totalPiutang) + '</span></div>' +
          (totalPiutang ? barisBatang(d.piutang.map(function (e, i) { return { l: e.l, v: e.jumlah, warna: WARNA.umur[i], teks: '<b>' + rp(e.jumlah) + '</b> <small>' + e.n + ' tagihan</small>' }; })) +
            '<p class="kecil" style="margin-top:10px">Makin gelap = makin lama lewat jatuh tempo. Menunggu verifikasi bukti tetap dihitung sampai diterima.</p>' : UI.kosong('Tidak ada piutang', 'Semua tagihan sudah lunas.')) + '</div></div>' +
          '<div class="dua-kolom" style="margin-top:16px"><div class="pk"><div class="pk-kepala"><h2>' + ic('filter') + ' Funnel ' + T + '</h2></div>' +
          '<h3 class="sub-judul">Lead → klien</h3>' + funnelHtml(d.funnelLead) + '<h3 class="sub-judul">Pesanan → lunas</h3>' + funnelHtml(d.funnelPesanan) + '</div>' +
          '<div class="pk"><div class="pk-kepala"><h2>' + ic('package') + ' Pendapatan per layanan</h2></div>' +
          (d.perLayanan.length ? barisBatang(d.perLayanan.map(function (x) { return { l: x.l, v: x.v, teks: '<b>' + rp(x.v) + '</b>' }; })) : UI.kosong('Belum ada pembayaran', 'Tahun ' + T + ' belum ada pembayaran terverifikasi.')) +
          (d.perKlien.length ? '<h3 class="sub-judul">Klien teratas</h3><ol class="daftar-klien">' + d.perKlien.map(function (x) { return '<li><span>' + esc(x.l) + '</span><b>' + rp(x.v) + '</b></li>'; }).join('') + '</ol>' : '') + '</div></div>' +
          '<div class="pk" id="telat" style="margin-top:16px"><div class="pk-kepala"><h2>' + ic('circle-alert') + ' Tagihan lewat jatuh tempo</h2><span class="kecil">' + d.telat.length + (k.terlambatN > d.telat.length ? ' dari ' + k.terlambatN : '') + ' tagihan, terlama di atas</span></div>' +
          (d.telat.length ? '<div class="tabel-wrap"><table class="tabel kartu-hp"><thead><tr><th>No.</th><th>Klien</th><th>Uraian</th><th style="text-align:right">Jumlah</th><th>Jatuh tempo</th><th>Terlambat</th><th class="aksi">Aksi</th></tr></thead><tbody>' + d.telat.map(function (t) {
            var pesan = 'Halo ' + t.klien + ', kami mengingatkan tagihan ' + t.noTagihan + ' (' + t.nama + ') sebesar ' + rp(t.jumlah) + ' yang jatuh tempo ' + tglPendek(t.jatuhTempo) + '. Bukti transfer bisa diunggah di Area Klien. Terima kasih 🙏';
            return '<tr><td class="mono" data-l="No.">' + esc(t.noTagihan) + '</td><td data-l="Klien"><b>' + esc(t.klien) + '</b>' + (t.noPesanan ? '<br><span class="kecil mono">' + esc(t.noPesanan) + '</span>' : '') + '</td><td data-l="Uraian">' + esc(t.nama) + '</td><td data-l="Jumlah" style="text-align:right"><b>' + rp(t.jumlah) + '</b></td><td data-l="Jatuh tempo">' + tglPendek(t.jatuhTempo) + '</td>' +
              '<td data-l="Terlambat"><span class="lencana ' + (t.hari > 60 ? 'bad' : 'warn') + '">' + t.hari + ' hari</span></td><td class="aksi">' + (t.wa ? '<a class="tbl-ikon kecil" style="color:#128C4A" target="_blank" rel="noopener" href="' + esc(I.waLink(t.wa, pesan)) + '" aria-label="Ingatkan lewat WhatsApp" title="Ingatkan lewat WhatsApp">' + ic('whatsapp') + '</a>' : '') +
              '<button class="tbl-ikon kecil" data-buka-tagihan="' + esc(t.noTagihan) + '" aria-label="Buka tagihan" title="Buka di Tagihan & Pembayaran">' + ic('arrow-right') + '</button></td></tr>';
          }).join('') + '</tbody></table></div>' : UI.kosong('Tidak ada tagihan terlambat', 'Bagus! Semua tagihan masih dalam jatuh tempo atau sudah lunas.')) + '</div>';

        var el = ctx.el;
        $('[data-tahun]', el).onchange = function (e) { f.tahun = Number(e.target.value); A.Router.muatUlang(); };
        var wadah = $('#gBulan', el), tip = $('.tip-grafik', wadah);
        wadah.addEventListener('pointermove', function (e) {
          var r = e.target.closest && e.target.closest('.hit'); if (!r) { tip.hidden = true; return; }
          var b = d.bulan[Number(r.getAttribute('data-i'))], kotak = wadah.getBoundingClientRect();
          tip.innerHTML = '<b>' + A.BULAN[Number(r.getAttribute('data-i'))] + ' ' + T + '</b><span><i style="background:' + WARNA.diterima + '"></i>Diterima <b>' + rp(b.diterima) + '</b></span><span><i style="background:' + WARNA.ditagihkan + '"></i>Ditagihkan <b>' + rp(b.ditagihkan) + '</b></span>';
          tip.hidden = false;
          var x = e.clientX - kotak.left + 14; if (x + tip.offsetWidth > kotak.width) x = e.clientX - kotak.left - tip.offsetWidth - 14;
          tip.style.transform = 'translate(' + Math.max(0, x) + 'px,' + Math.max(0, e.clientY - kotak.top - 20) + 'px)';
          $$('.hit', wadah).forEach(function (h) { h.classList.toggle('sorot', h === r); });
        });
        wadah.addEventListener('pointerleave', function () { tip.hidden = true; $$('.hit', wadah).forEach(function (h) { h.classList.remove('sorot'); }); });
        el.addEventListener('click', function (e) {
          var l = e.target.closest('[data-lompat]'); if (l) { var t = $('#' + l.getAttribute('data-lompat'), el); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
          var bt = e.target.closest('[data-buka-tagihan]'); if (bt) { A.buka('tagihan', { tab: 'tagihan', cari: bt.getAttribute('data-buka-tagihan'), status: '' }); return; }
          var x = e.target.closest('[data-xls]'); if (!x) return;
          if (x.getAttribute('data-xls') === 'bulan') I.Berkas.excel('Pendapatan-' + T, [{ label: 'Bulan', fn: function (r) { return r.k; } }, { label: 'Diterima (Rp)', k: 'diterima' }, { label: 'Ditagihkan (Rp)', k: 'ditagihkan' }], d.bulan);
          else Q('tagihan.list', {}, { paksa: true }).then(function (rows) {
            var belum = rows.filter(function (t) { return t.status === 'Belum Bayar' || t.status === 'Terlambat' || t.status === 'Menunggu Verifikasi'; });
            I.Berkas.excel('Piutang-' + d.hariIni, [{ label: 'No. Tagihan', k: 'noTagihan' }, { label: 'Klien', k: 'klien' }, { label: 'Pesanan', k: 'noPesanan' }, { label: 'Uraian', k: 'nama' }, { label: 'Jumlah (Rp)', k: 'jumlah' }, { label: 'Jatuh tempo', k: 'jatuhTempo' }, { label: 'Status', k: 'status' }], belum);
          }, UI.galat);
        });
      });
    }
  });

  /* ============================== PENCARIAN GLOBAL (Ctrl+K) ============================== */
  var Cari = (function () {
    var lapis = null, hasil = [], pilih = 0, nomor = 0, asal = null;
    function tandai(teks, q) {
      var t = String(teks || ''), i = q ? t.toLowerCase().indexOf(q.toLowerCase()) : -1;
      return i < 0 ? esc(t) : esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>' + esc(t.slice(i + q.length));
    }
    function menuCocok(q) {
      var out = [], cocok = function (l) { return !q || l.toLowerCase().indexOf(q.toLowerCase()) > -1; };
      A.menu().forEach(function (m) {
        if (m.judul || !A.boleh(m.peran)) return;
        if (m.grup) m.sub.forEach(function (s) { if (A.boleh(s.peran) && cocok(s.l)) out.push({ g: 'Menu', ikon: m.ikon, judul: s.l, sub: m.l, menu: s.id }); });
        else if (cocok(m.l)) out.push({ g: 'Menu', ikon: m.ikon, judul: m.l, sub: 'Buka halaman', menu: m.id });
      });
      return q ? out.slice(0, 5) : out;
    }
    function gambar(q, sedang) {
      var kotak = $('#cgHasil', lapis);
      if (!hasil.length) { kotak.innerHTML = '<p class="cg-kosong">' + (sedang ? 'Mencari…' : q.length < 2 ? 'Ketik minimal 2 huruf: nama, nomor WA, no. pesanan (DA-…), tagihan (INV-…), atau kwitansi (KW-…).' : 'Tidak ada yang cocok dengan “' + esc(q) + '”.') + '</p>'; return; }
      var g0 = '', html = '';
      hasil.forEach(function (r, i) {
        if (r.g !== g0) { g0 = r.g; html += '<div class="cg-grup" role="presentation">' + esc(r.g) + '</div>'; }
        html += '<button type="button" class="cg-item' + (i === pilih ? ' aktif' : '') + '" role="option" id="cg-' + i + '" aria-selected="' + (i === pilih) + '" data-i="' + i + '"><span class="cg-ikon">' + ic(r.ikon || 'search') + '</span><span class="cg-teks"><b>' + tandai(r.judul, q) + '</b><small>' + tandai(r.sub, q) + '</small></span>' + ic('corner-down-left', 'kecil cg-enter') + '</button>';
      });
      if (sedang) html += '<p class="cg-kosong kecil">Mencari data…</p>';
      kotak.innerHTML = html;
      $('#cgQ', lapis).setAttribute('aria-activedescendant', 'cg-' + pilih);
      var a = $('.cg-item.aktif', kotak); if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest' });
    }
    var cari = I.debounce(function (q) {
      var n = ++nomor;
      if (q.length < 2) { hasil = menuCocok(q); pilih = 0; gambar(q); return; }
      Q('cari.global', { q: q }).then(function (r) {
        if (n !== nomor || !lapis) return;
        hasil = menuCocok(q).concat(r.hasil || []); pilih = 0; gambar(q);
      }, function (e) { if (n === nomor && lapis) { $('#cgHasil', lapis).innerHTML = '<p class="cg-kosong">' + esc(e.message) + '</p>'; } });
    }, 220);
    function jalankan(r) {
      tutup();
      if (r.menu) location.hash = '#/' + r.menu; else A.buka(r.rute, r.h);
    }
    function buka() {
      if (lapis) { $('#cgQ', lapis).focus(); return; }
      asal = document.activeElement;
      lapis = document.createElement('div'); lapis.className = 'cari-lapis';
      lapis.innerHTML = '<div class="cari-kotak" role="dialog" aria-modal="true" aria-label="Pencarian global"><div class="cari-input">' + ic('search') +
        '<input type="search" id="cgQ" placeholder="Cari klien, pesanan, tagihan, lead, kontak, konten…" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="cgHasil" aria-autocomplete="list"><kbd>Esc</kbd></div>' +
        '<div class="cari-hasil" id="cgHasil" role="listbox" aria-label="Hasil pencarian"></div><div class="cari-kaki"><span><kbd>↑</kbd><kbd>↓</kbd> pilih</span><span><kbd>Enter</kbd> buka</span><span><kbd>Esc</kbd> tutup</span></div></div>';
      document.body.appendChild(lapis); document.body.classList.add('ada-modal');
      var inp = $('#cgQ', lapis);
      hasil = menuCocok(''); pilih = 0; gambar('');
      inp.addEventListener('input', function () { var q = inp.value.trim(); if (q.length >= 2) { hasil = menuCocok(q); gambar(q, true); } cari(q); });
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); if (hasil.length) { pilih = (pilih + 1) % hasil.length; gambar(inp.value.trim()); } }
        else if (e.key === 'ArrowUp') { e.preventDefault(); if (hasil.length) { pilih = (pilih - 1 + hasil.length) % hasil.length; gambar(inp.value.trim()); } }
        else if (e.key === 'Enter') { e.preventDefault(); if (hasil[pilih]) jalankan(hasil[pilih]); }
      });
      lapis.addEventListener('click', function (e) {
        if (e.target === lapis) { tutup(); return; }
        var b = e.target.closest('.cg-item'); if (b) jalankan(hasil[Number(b.getAttribute('data-i'))]);
      });
      requestAnimationFrame(function () { lapis.classList.add('masuk'); inp.focus(); });
    }
    function tutup() {
      if (!lapis) return;
      var l = lapis; lapis = null; nomor++;
      l.remove(); if (!$('.modal-lapis, .laci-lapis')) document.body.classList.remove('ada-modal');
      if (asal && asal.focus) try { asal.focus(); } catch (e) { }
    }
    return { buka: buka, tutup: tutup, terbuka: function () { return !!lapis; } };
  })();
  A.cari = Cari;
  document.addEventListener('keydown', function (e) {
    if (!$('.shell')) return;
    var k = (e.key || '').toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'k') { e.preventDefault(); Cari.terbuka() ? Cari.tutup() : Cari.buka(); return; }
    if (e.key === 'Escape' && Cari.terbuka()) { e.preventDefault(); e.stopPropagation(); Cari.tutup(); return; }
    if (k === '/' && !Cari.terbuka() && !/input|textarea|select/i.test((document.activeElement || {}).tagName || '') && !(document.activeElement || {}).isContentEditable && !$('.modal-lapis, .laci-lapis')) { e.preventDefault(); Cari.buka(); }
  }, true);
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#tCari')) Cari.buka(); });
})();
