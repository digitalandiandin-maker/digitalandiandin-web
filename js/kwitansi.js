/* kwitansi.js — Kwitansi PDF dibuat di browser (jsPDF, 0 kuota Drive) dengan QR anti-pemalsuan.
   QR berisi tautan verifikasi publik: <situs>/#kwitansi=<NO>.<tanda HMAC>. Pustaka dimuat hanya saat dibutuhkan. */
(function () {
  'use strict';
  var I = window.Inti;
  var SATUAN = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  function terbilang(n) {
    n = Math.floor(Math.abs(n));
    if (n < 12) return SATUAN[n];
    if (n < 20) return terbilang(n - 10) + ' belas';
    if (n < 100) return terbilang(Math.floor(n / 10)) + ' puluh' + (n % 10 ? ' ' + terbilang(n % 10) : '');
    if (n < 200) return 'seratus' + (n - 100 ? ' ' + terbilang(n - 100) : '');
    if (n < 1000) return terbilang(Math.floor(n / 100)) + ' ratus' + (n % 100 ? ' ' + terbilang(n % 100) : '');
    if (n < 2000) return 'seribu' + (n - 1000 ? ' ' + terbilang(n - 1000) : '');
    if (n < 1e6) return terbilang(Math.floor(n / 1000)) + ' ribu' + (n % 1000 ? ' ' + terbilang(n % 1000) : '');
    if (n < 1e9) return terbilang(Math.floor(n / 1e6)) + ' juta' + (n % 1e6 ? ' ' + terbilang(n % 1e6) : '');
    return terbilang(Math.floor(n / 1e9)) + ' miliar' + (n % 1e9 ? ' ' + terbilang(n % 1e9) : '');
  }
  function muatPustaka() { return Promise.all([I.Berkas.muatSkrip('js/vendor/jspdf.umd.min.js'), I.Berkas.muatSkrip('js/vendor/qrcode.js')]); }
  function urlVerifikasi(d) { var u = d.url || ''; if (!/^https?:\/\//.test(u)) u = location.origin + location.pathname.replace(/[^\/]*$/, '') + '#kwitansi=' + encodeURIComponent(d.kode); return u; }

  function buat(d) {
    return muatPustaka().then(function () {
      var JsPDF = window.jspdf.jsPDF, doc = new JsPDF({ unit: 'mm', format: 'a5', orientation: 'portrait' });
      var W = 148, x0 = 12, y = 0, pink = [201, 40, 108], tinta = [45, 31, 61], abu = [119, 103, 132];
      // Pita kepala
      doc.setFillColor(240, 78, 140); doc.rect(0, 0, W, 30, 'F');
      doc.setFillColor(184, 92, 211); doc.triangle(W - 60, 0, W, 0, W, 30, 'F');
      doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text(String(d.brand || 'Digitalandiandin'), x0, 13);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text('Jasa Pembuatan Web App' + (d.waBrand ? '  ·  WA ' + d.waBrand : ''), x0, 19.5);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text('KWITANSI PEMBAYARAN', W - x0, 13, { align: 'right' });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text(String(d.no), W - x0, 19.5, { align: 'right' });
      y = 40;
      doc.setTextColor.apply(doc, abu); doc.setFontSize(8.5); doc.text('Telah terima dari', x0, y); doc.text('Tanggal', W - x0 - 38, y);
      doc.setTextColor.apply(doc, tinta); doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5);
      doc.text(String(d.klien.nama || '-'), x0, y + 6); doc.setFontSize(10); doc.text(I.tgl(d.tanggal), W - x0 - 38, y + 6);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor.apply(doc, abu);
      if (d.klien.instansi) doc.text(String(d.klien.instansi), x0, y + 11);
      y += 20;
      // Tabel rincian
      doc.setFillColor(251, 240, 246); doc.roundedRect(x0, y, W - 2 * x0, 8, 2, 2, 'F');
      doc.setTextColor.apply(doc, pink); doc.setFont('helvetica', 'bold'); doc.setFontSize(8);
      doc.text('NO. TAGIHAN', x0 + 3, y + 5.4); doc.text('URAIAN', x0 + 38, y + 5.4); doc.text('JUMLAH', W - x0 - 3, y + 5.4, { align: 'right' });
      y += 13; doc.setFont('helvetica', 'normal'); doc.setTextColor.apply(doc, tinta); doc.setFontSize(9);
      d.items.forEach(function (it) {
        var uraian = doc.splitTextToSize(String(it.nama || '') + (it.pesanan ? ' (' + it.pesanan + ')' : '') + (it.potongan ? ' — potongan ' + I.rp(it.potongan) : ''), 64);
        doc.text(String(it.noTagihan || '-'), x0 + 3, y); doc.text(uraian, x0 + 38, y); doc.text(I.rp(it.jumlah), W - x0 - 3, y, { align: 'right' });
        y += 5 * uraian.length + 2.5;
        doc.setDrawColor(243, 228, 238); doc.line(x0, y - 3, W - x0, y - 3);
      });
      y += 2;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text('TOTAL', x0 + 3, y); doc.setTextColor.apply(doc, pink); doc.text(I.rp(d.total), W - x0 - 3, y, { align: 'right' });
      y += 6; doc.setFont('helvetica', 'italic'); doc.setFontSize(8.5); doc.setTextColor.apply(doc, abu);
      var tb = doc.splitTextToSize('Terbilang: ' + (terbilang(d.total) || 'nol') + ' rupiah', W - 2 * x0 - 6); doc.text(tb, x0 + 3, y); y += 4.5 * tb.length + 3;
      doc.setFont('helvetica', 'normal'); doc.setTextColor.apply(doc, tinta); doc.setFontSize(8.5);
      doc.text('Metode: ' + (d.metode || '-'), x0 + 3, y);
      if (d.transfer && d.transfer !== d.total) { y += 5; doc.text('Dibayar: ' + I.rp(d.transfer) + (d.kelebihan ? '  ·  Kelebihan: ' + I.rp(d.kelebihan) + ' (dicatat sebagai deposit)' : ''), x0 + 3, y); }
      y += 5; doc.text('Diverifikasi oleh: ' + (d.verifiedBy || '-'), x0 + 3, y);
      // Cap LUNAS
      doc.setDrawColor(22, 128, 60); doc.setTextColor(22, 128, 60); doc.setLineWidth(.8);
      doc.roundedRect(x0 + 3, y + 7, 30, 11, 2, 2, 'S'); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text('LUNAS', x0 + 18, y + 14.6, { align: 'center' });
      // QR verifikasi (digambar vektor, tajam saat dicetak)
      var url = urlVerifikasi(d), qr = window.qrcode(0, 'M'); qr.addData(url); qr.make();
      var n = qr.getModuleCount(), ukuran = 30, sel = ukuran / n, qx = W - x0 - ukuran, qy = 168;
      doc.setFillColor(255, 255, 255); doc.rect(qx - 2, qy - 2, ukuran + 4, ukuran + 4, 'F'); doc.setFillColor.apply(doc, tinta);
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (qr.isDark(r, c)) doc.rect(qx + c * sel, qy + r * sel, sel + .02, sel + .02, 'F');
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.2); doc.setTextColor.apply(doc, abu);
      doc.text('Pindai QR untuk cek keaslian', qx + ukuran / 2, qy + ukuran + 5, { align: 'center' });
      var catatan = doc.splitTextToSize('Kwitansi ini dibuat otomatis oleh sistem dan sah tanpa tanda tangan basah. Keaslian dapat dicek dengan memindai QR atau membuka: ' + url, W - 2 * x0 - ukuran - 8);
      doc.text(catatan, x0, qy + 6);
      doc.setFillColor(240, 78, 140); doc.rect(0, 206, W, 4, 'F');
      return doc;
    });
  }
  window.Kwitansi = {
    unduh: function (d) { return buat(d).then(function (doc) { doc.save('Kwitansi-' + d.no + '.pdf'); }); },
    terbilang: terbilang
  };
})();
