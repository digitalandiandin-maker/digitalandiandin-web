/* cs.js — Widget chat CS AI di situs publik. Jawaban dari server (pub.cs: AI multi-penyedia + pengetahuan
   otomatis dari isi aplikasi + pengetahuan manual). Mode demo/gagal → jawaban dari FAQ + tombol WhatsApp. */
(function () {
  'use strict';
  var I = window.Inti, esc = I.esc, S = {}, panel = null, riwayat = [], sesi = '', sibuk = false;
  var SARAN = ['Berapa harga paket?', 'Berapa lama pengerjaannya?', 'Bagaimana cara bayar?', 'Contoh aplikasi yang pernah dibuat?'];
  try { sesi = sessionStorage.getItem('da_cs_sesi') || ''; riwayat = JSON.parse(sessionStorage.getItem('da_cs_riwayat') || '[]'); } catch (e) { }
  if (!sesi) { sesi = 'cs-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('da_cs_sesi', sesi); } catch (e) { } }
  function simpan() { try { sessionStorage.setItem('da_cs_riwayat', JSON.stringify(riwayat.slice(-30))); } catch (e) { } }
  function waLink(q) { return I.waLink(S.WA_NOMOR || '', 'Halo ' + (S.BRAND || '') + ', saya lanjut dari chat situs' + (q ? ': ' + q : '.')); }

  function buka() {
    if (panel) { panel.hidden = false; panel.querySelector('textarea').focus(); return; }
    panel = document.createElement('section');
    panel.className = 'cs-panel kaca'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Chat asisten');
    panel.innerHTML = '<div class="cs-kepala"><img src="' + esc(I.gbr(S.PROFIL_FOTO || 'img/avatar.webp', 120)) + '" alt=""><div><b>' + esc(S.CS_NAMA || 'Asisten') + '</b><small>● Online · dijawab otomatis oleh AI</small></div><button class="tbl-ikon" type="button" data-tutup-cs aria-label="Tutup chat">' + ic('x') + '</button></div>' +
      '<div class="cs-isi" aria-live="polite"></div>' +
      '<form class="cs-form"><label class="sr" for="csTeks">Tulis pertanyaan</label><textarea id="csTeks" rows="1" maxlength="600" placeholder="Tulis pertanyaan…"></textarea><button class="tbl utama kilau" type="submit" aria-label="Kirim">' + ic('send') + '</button></form>';
    document.body.appendChild(panel);
    var isi = panel.querySelector('.cs-isi'), ta = panel.querySelector('textarea');
    if (!riwayat.length) riwayat.push({ p: 'a', t: S.CS_SAPAAN || 'Hai! Ada yang bisa dibantu?' });
    riwayat.forEach(function (m) { tambah(m.p, m.t, m.wa, true); });
    if (riwayat.length <= 1) saran();
    panel.querySelector('[data-tutup-cs]').onclick = tutup;
    panel.querySelector('form').onsubmit = function (e) { e.preventDefault(); kirim(ta.value); };
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); kirim(ta.value); } if (e.key === 'Escape') tutup(); });
    ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; });
    isi.addEventListener('click', function (e) { var b = e.target.closest('[data-saran]'); if (b) kirim(b.getAttribute('data-saran')); });
    ta.focus();
    var t = document.querySelector('#tblCs .apung-titik'); if (t) t.remove();
  }
  function tutup() { if (panel) panel.hidden = true; var b = document.getElementById('tblCs'); if (b) b.focus(); }
  function saran() { var isi = panel.querySelector('.cs-isi'); isi.insertAdjacentHTML('beforeend', '<div class="cs-saran">' + SARAN.map(function (s) { return '<button type="button" data-saran="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div>'); }
  function tambah(p, t, wa, diam) {
    var isi = panel.querySelector('.cs-isi'), s = isi.querySelector('.cs-saran'); if (s && !diam) s.remove();
    isi.insertAdjacentHTML('beforeend', '<div class="cs-msg ' + (p === 'u' ? 'u' : 'cs') + '">' + esc(t).replace(/\*\*?([^*\n]+)\*\*?/g, '<b>$1</b>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>') + '</div>' +
      (wa ? '<a class="cs-wa" href="' + esc(wa) + '" target="_blank" rel="noopener">' + ic('whatsapp', 'kecil') + ' Lanjut di WhatsApp</a>' : ''));
    isi.scrollTop = isi.scrollHeight;
  }
  function jawabLokal(q) {
    var D = window.__PUB_D || window.DEMO_PUB || {}, t = q.toLowerCase();
    if (/harga|biaya|tarif|paket|budget|\brp\b/.test(t) && (D.layanan || []).length) return 'Berikut paket yang tersedia:\n' + D.layanan.map(function (r) { var h = Number(r.hargaPromo) || Number(r.hargaNormal); return '• ' + r.nama + (h ? ' — ' + I.rp(h) + (r.satuan ? ' ' + r.satuan : '') : ' — menyesuaikan kebutuhan'); }).join('\n') + '\nLanjut ke WhatsApp untuk konsultasi gratis.';
    var faq = D.faq || [], kata = q.toLowerCase().split(/\W+/).filter(function (w) { return w.length > 3; }), best = null, skor = 0;
    faq.forEach(function (f) { var t = (f.tanya + ' ' + f.jawab).toLowerCase(), n = 0; kata.forEach(function (w) { if (t.indexOf(w) > -1) n++; }); if (n > skor) { skor = n; best = f; } });
    return best && skor ? best.jawab : 'Maaf, saya belum bisa menjawab itu. Tim kami siap membantu langsung lewat WhatsApp 🙏';
  }
  function kirim(teks) {
    teks = String(teks || '').trim(); if (!teks || sibuk) return;
    var ta = panel.querySelector('textarea'); ta.value = ''; ta.style.height = '';
    riwayat.push({ p: 'u', t: teks }); tambah('u', teks); simpan();
    var isi = panel.querySelector('.cs-isi'); isi.insertAdjacentHTML('beforeend', '<div class="cs-msg cs ketik" aria-label="Asisten sedang mengetik"><i></i><i></i><i></i></div>'); isi.scrollTop = isi.scrollHeight;
    sibuk = true;
    var selesai = function (jawab, wa) {
      var k = isi.querySelector('.ketik'); if (k) k.remove();
      riwayat.push({ p: 'a', t: jawab, wa: wa }); tambah('a', jawab, wa); simpan(); sibuk = false;
    };
    if (!I.API.siap()) { setTimeout(function () { selesai(jawabLokal(teks), waLink(teks)); }, 600); return; }
    I.T('pub.cs', { sesi: sesi, pesan: teks, riwayat: riwayat.slice(-9, -1).map(function (m) { return { p: m.p, t: m.t }; }) }, { diam: true, tanpaEpoch: true })
      .then(function (d) { selesai(d.jawab, d.sumber !== 'ai' || /whatsapp|wa\b|pesan|order|hubungi/i.test(d.jawab) ? d.wa : ''); }, function (e) { selesai(e.code === 'RATE' ? e.message : jawabLokal(teks), waLink(teks)); });
  }
  window.CS = {
    atur: function (s) {
      S = s || {}; var b = document.getElementById('tblCs'); if (!b) return;
      b.hidden = S.CS_AKTIF === 'tidak';
      b.onclick = function () { if (panel && !panel.hidden) tutup(); else buka(); };
    }
  };
  if (window.__PUB_S) window.CS.atur(window.__PUB_S);
})();
