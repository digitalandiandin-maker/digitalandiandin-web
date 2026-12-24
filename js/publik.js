/* publik.js — Landing "Home World": render dari pub.boot (cache lokal dulu → segarkan di latar),
   slideshow hero & kartu, callout dunia, WASD, peta, musik, mode malam, testimoni karusel, formulir lead → WhatsApp. */
(function () {
  'use strict';
  var I = window.Inti, esc = I.esc, rp = I.rp, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var D = null, S = {}, timerHero = 0, idxHero = 0, timerTesti = 0, jejak = { kunjungan: 0, wa: 0, cta: 0 };
  var KUNCI_CACHE = 'da_pub_boot_v1';
  var POS_CALLOUT = [[50, 31, 50, 44], [36, 22, 41, 35], [63, 24, 65, 39], [68, 50, 73, 66], [59, 63, 61, 75]];
  var IKON_CALLOUT = ['user', 'laptop', 'wrench', 'book-open', 'send'], TUJUAN = ['#about', '#projects', '#skills', '#journal', '#contact'];
  var PIN_PETA = [[30, 70], [73, 72], [24, 40], [53, 47], [70, 22]];

  function isiIkon(akar) { $$('[data-ikon-isi]', akar).forEach(function (e) { e.innerHTML = ic(e.getAttribute('data-ikon-isi')); e.removeAttribute('data-ikon-isi'); }); }
  function baris(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(String); }
  function pisah(s) { return String(s || '').split('|').map(function (x) { return x.trim(); }); }
  function waUrl(teks) { return I.waLink(S.WA_NOMOR || '', teks || isi(S.WA_PESAN_DEFAULT || 'Halo', {})); }
  function isi(tpl, v) { v.brand = S.BRAND; return String(tpl || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] == null ? '' : v[k]; }).replace(/\n{3,}/g, '\n\n').trim(); }
  function catat(j) { jejak[j] = (jejak[j] || 0) + 1; }

  /* ------------------------------ Data ------------------------------ */
  function muat() {
    var cache = null;
    try { cache = JSON.parse(localStorage.getItem(KUNCI_CACHE) || 'null'); } catch (e) { }
    if (cache) render(cache);
    if (!I.API.siap()) {
      if (!cache) render(window.DEMO_PUB);
      tandaDemo();
      return;
    }
    I.API.hangatkan('pub');
    I.Q('pub.boot', {}, { paksa: true }).then(function (d) {
      if (!d) return;
      try { localStorage.setItem(KUNCI_CACHE, JSON.stringify(d)); } catch (e) { }
      if (!cache || I.hashData(cache) !== I.hashData(d)) render(d);
    }).catch(function (e) {
      if (!cache) { render(window.DEMO_PUB); I.UI.toast('Gagal memuat data terbaru. Menampilkan contoh. (' + e.message + ')', 'warn'); }
    });
  }
  function tandaDemo() {
    if ($('.tanda-demo')) return;
    var b = document.createElement('div'); b.className = 'tanda-demo lencana warn';
    b.style.cssText = 'position:fixed;left:50%;top:78px;transform:translateX(-50%);z-index:86;box-shadow:0 4px 14px rgba(0,0,0,.12)';
    b.textContent = 'Mode demo — isi GAS_API_URL di js/config.js';
    document.body.appendChild(b);
  }

  /* ------------------------------ Render ------------------------------ */
  function render(d) {
    D = d; S = d.s || {};
    document.title = S.SEO_JUDUL || document.title;
    var md = $('meta[name="description"]'); if (md && S.SEO_DESKRIPSI) md.setAttribute('content', S.SEO_DESKRIPSI);
    $$('[data-s]').forEach(function (e) { var k = e.getAttribute('data-s'); if (S[k] != null && S[k] !== '') e.textContent = S[k]; });
    $$('[data-s-src]').forEach(function (e) { var k = e.getAttribute('data-s-src'); if (S[k]) e.src = I.gbr(S[k], 400); });
    if (S.LOGO_URL) $('#logo').innerHTML = '<img src="' + esc(I.gbr(S.LOGO_URL, 300)) + '" alt="' + esc(S.BRAND) + '">';
    document.body.classList.toggle('tanpa-kilau', S.EFEK_KILAU === 'tidak');
    document.body.classList.toggle('tanpa-awan', S.EFEK_AWAN === 'tidak');
    renderHero(); renderHud(); renderCallout(); renderTicker(); renderTentang(); renderJasa(); renderStat(); renderLogo(); renderPorto(); renderLayanan(); renderAlur(); renderTesti(); renderFaq(); renderKontak();
    aturKupu();
    window.__PUB_S = S; window.__PUB_D = D; if (window.CS) window.CS.atur(S);
  }

  function renderHero() {
    var hero = (D.hero && D.hero.length) ? D.hero : [{ eyebrow: '', judul: S.BRAND, aksen: '', skrip: '', sub: '', gambar: 'img/dunia-1.webp' }];
    var latar = $('#duniaLatar');
    latar.innerHTML = hero.map(function (h, i) { return '<div class="dunia-slide' + (i === 0 ? ' aktif' : '') + '" style="background-image:url(\'' + esc(I.gbr(h.gambar || 'img/dunia-1.webp', 1920)) + '\')"></div>'; }).join('');
    $('#heroTitik').innerHTML = hero.length > 1 ? hero.map(function (h, i) { return '<button type="button" aria-label="Slide ' + (i + 1) + '"' + (i === 0 ? ' class="aktif"' : '') + ' data-i="' + i + '"></button>'; }).join('') : '';
    idxHero = 0; tampilHero(0, true);
    clearInterval(timerHero);
    if (hero.length > 1 && !window.Efek.kurangiGerak) timerHero = setInterval(function () { if (!document.hidden && !$('#heroTeks').matches(':hover')) tampilHero((idxHero + 1) % hero.length); }, 7000);
    hitungPanggung();
  }
  function tampilHero(i, awal) {
    var hero = D.hero && D.hero.length ? D.hero : [{}], h = hero[i] || hero[0]; idxHero = i;
    $$('.dunia-slide').forEach(function (s, j) { s.classList.toggle('aktif', j === i); });
    $$('#heroTitik button').forEach(function (b, j) { b.classList.toggle('aktif', j === i); });
    var t = $('#heroTeks');
    if (h.judul) {
      $('#heroEyebrow').innerHTML = esc(h.eyebrow || '') ;
      $('#heroJudul').innerHTML = esc(h.judul) + (h.aksen ? ' <span class="aksen">' + esc(h.aksen) + '</span>' : '') + (h.skrip ? '<span class="skrip">' + esc(h.skrip) + ' ' + ic('heart') + '</span>' : '');
      $('#heroSub').textContent = h.sub || '';
    }
    if (!awal) { t.classList.remove('hero-ganti'); void t.offsetWidth; t.classList.add('hero-ganti'); }
  }

  function renderHud() {
    var q = D.quest, xp = D.xp || {};
    $('#questJudul').textContent = q ? q.judul : (S.QUEST_KOSONG || 'Siap menerima quest baru');
    var persen = q ? q.progres : (xp.persen || 0);
    $('#lvTeks').textContent = 'Lv. ' + (xp.level || 1);
    $('#lvBatang').style.width = persen + '%'; $('#lvPersen').textContent = persen + '%';
    var tgt = Math.max(1, xp.target || 5), har = xp.harian || 0;
    $('#xpBatang').style.width = Math.min(100, Math.round(har / tgt * 100)) + '%'; $('#xpTeks').textContent = har + ' / ' + tgt;
    var tech = baris(S.TECH_STACK).map(pisah);
    $('#techStack').innerHTML = tech.slice(0, 5).map(function (t) { return '<span class="ubin-wrap"><span class="ubin" style="color:' + esc(t[1] || '#2D1F3D') + '" title="' + esc(t[0]) + '">' + esc(t[2] || t[0].slice(0, 2)) + '</span>' + esc(t[0].split(' ')[0]) + '</span>'; }).join('') +
      '<span class="ubin-wrap"><button class="ubin" type="button" id="techSemua" aria-label="Lihat semua teknologi">' + ic('list') + '</button>Semua</span>';
    var sos = baris(S.SOSIAL).map(pisah), ikonSos = { github: 'github', instagram: 'instagram', linkedin: 'linkedin', mail: 'mail', email: 'mail', tiktok: 'tiktok', youtube: 'youtube', facebook: 'facebook', twitter: 'twitter', x: 'twitter', web: 'globe', wa: 'whatsapp', whatsapp: 'whatsapp' };
    var htmlSos = sos.map(function (s) { var j = s[0].toLowerCase(); return '<span class="ubin-wrap"><a class="ubin bulat" href="' + esc(s[1]) + '" target="_blank" rel="noopener" aria-label="' + esc(s[0]) + '">' + ic(ikonSos[j] || 'globe') + '</a>' + esc(s[0].charAt(0).toUpperCase() + s[0].slice(1)) + '</span>'; }).join('');
    $('#sosial').innerHTML = htmlSos + '<span class="ubin-wrap"><a class="ubin bulat pink" href="klien.html" aria-label="Area Klien" title="Area Klien">' + ic('plus') + '</a>Klien</span>';
    $('#sosial2').innerHTML = htmlSos;
    var lencana = baris(S.BADGES).map(pisah);
    $('#lencanaBaris').innerHTML = lencana.slice(0, 4).map(function (b) { return '<span class="ubin bulat" style="background:' + esc(b[2] || '#E5367A') + '22;color:' + esc(b[2] || '#E5367A') + '" title="' + esc(b[1]) + '">' + ic(b[0] || 'star') + '</span>'; }).join('');
    $('#lihatLencana').onclick = function () {
      I.UI.modal({ judul: 'Lencana & pencapaian', isi: '<div class="grid-2">' + lencana.map(function (b) { return '<div class="kaca" style="padding:14px;display:flex;gap:12px;align-items:center"><span class="ubin bulat" style="background:' + esc(b[2]) + '22;color:' + esc(b[2]) + '">' + ic(b[0] || 'star') + '</span><b>' + esc(b[1]) + '</b></div>'; }).join('') + '</div>' });
    };
    $('#techSemua').onclick = function () {
      I.UI.modal({ judul: 'Tech stack', isi: '<div class="grid-2">' + tech.map(function (t) { return '<div class="kaca" style="padding:12px;display:flex;gap:12px;align-items:center"><span class="ubin" style="color:' + esc(t[1]) + '">' + esc(t[2] || '') + '</span><b>' + esc(t[0]) + '</b></div>'; }).join('') + '</div>' });
    };
    // Musik
    var audio = $('#audioVibe'), ada = !!S.MUSIK_URL;
    if (ada && audio.getAttribute('data-src') !== S.MUSIK_URL) { audio.src = S.MUSIK_URL; audio.setAttribute('data-src', S.MUSIK_URL); }
    ['#vibePutar', '#vibeMundur', '#vibeMaju', '#tblMusik'].forEach(function (s) { var b = $(s); b.disabled = !ada; b.title = ada ? '' : 'Atur URL musik di Studio Konten'; });
    // CTA
    var wa = waUrl();
    ['#apungWa', '#waBesar', '#ctaKepala'].forEach(function (s) { $(s).href = wa; });
    $('#waNomorTampil').textContent = S.WA_NOMOR ? '+' + I.hp62(S.WA_NOMOR) : 'Balasan cepat di jam kerja';
    var cv = S.CV_URL; $('#ctaKedua').href = cv || '#contact'; $('#ctaKedua').target = cv ? '_blank' : '';
    var cvl = $('#cvLink'); if (cv) { cvl.hidden = false; cvl.href = cv; }
  }

  /* ---------- Callout dunia & papan kayu ---------- */
  function renderCallout() {
    var data = baris(S.CALLOUT).map(pisah).slice(0, 5);
    while (data.length < 5) data.push(['', '']);
    var wadah = $('#calloutWadah'), svg = $('#garisCallout'), path = '', titik = '';
    wadah.innerHTML = data.map(function (c, i) {
      var p = (c[2] || '').split(',').map(Number); if (p.length !== 4 || p.some(isNaN)) p = POS_CALLOUT[i];
      path += '<path vector-effect="non-scaling-stroke" d="M' + p[0] + ' ' + (p[1] + 1) + ' Q ' + ((p[0] + p[2]) / 2 + 2) + ' ' + ((p[1] + p[3]) / 2) + ' ' + p[2] + ' ' + p[3] + '"/>';
      titik += '<span class="titik-jangkar" style="position:absolute;left:' + p[2] + '%;top:' + p[3] + '%;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:#fff;border:3px solid #F04E8C;box-shadow:0 0 0 6px rgba(240,78,140,.25)"></span>';
      return '<a class="callout kaca" href="' + TUJUAN[i] + '" style="left:' + p[0] + '%;top:' + p[1] + '%" data-i="' + i + '"><span class="no">0' + (i + 1) + '</span><span><b>' + esc(c[0] || '') + ' ' + ic(IKON_CALLOUT[i]) + '</b><small>' + esc(c[1] || '') + '</small></span></a>';
    }).join('') + titik;
    svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.innerHTML = path;
    $('#daftarCallout').innerHTML = data.map(function (c, i) { return '<li><a class="kaca" href="' + TUJUAN[i] + '"><span class="no">0' + (i + 1) + '</span><b>' + esc(c[0]) + '</b><small>' + esc(c[1]) + '</small></a></li>'; }).join('');
    var alur = baris(S.ALUR).map(pisah), ik = ['message-circle', 'map', 'code', 'circle-check', 'rocket'];
    $('#papan').innerHTML = '<div class="papan-tiang"></div>' + alur.slice(0, 5).map(function (a, i) { return '<button type="button" class="papan-daun" data-alur="' + i + '" title="' + esc(a[1] || '') + '">' + esc(a[0]) + ' ' + ic(ik[i] || 'star') + '</button>'; }).join('');
    $('#petaBingkai').querySelectorAll('.peta-pin').forEach(function (p) { p.remove(); });
    PIN_PETA.forEach(function (p, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'peta-pin'; b.style.left = p[0] + '%'; b.style.top = p[1] + '%'; b.textContent = i + 1; b.setAttribute('aria-label', 'Ke bagian ' + (data[i][0] || i + 1)); b.onclick = function () { ke(TUJUAN[i]); }; $('#petaBingkai').appendChild(b); });
    hitungPanggung();
  }
  /** Panggung = kotak yang menutupi dunia persis seperti background-size: cover → callout tetap menempel ke pulau. */
  function hitungPanggung() {
    var dunia = $('#home'), pg = $('#panggung'); if (!dunia || !pg) return;
    if (window.innerWidth < 1100) return;
    var W = dunia.clientWidth, H = dunia.clientHeight, iw = 1376, ih = 768, s = Math.max(W / iw, H / ih) * 1.04;
    var w = iw * s, h = ih * s;
    pg.style.width = w + 'px'; pg.style.height = h + 'px'; pg.style.left = ((W - w) / 2) + 'px'; pg.style.top = ((H - h) / 2) + 'px';
  }

  /* ---------- Tentang ---------- */
  function renderTentang() {
    $('#aboutIsi').innerHTML = baris(S.ABOUT_ISI).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
    var st = baris(S.ABOUT_STAT).map(pisah).filter(function (x) { return x[0] && x[0].indexOf('[ISI') < 0; });
    $('#aboutStat').innerHTML = st.map(function (x) { return '<div><b>' + esc(x[0]) + '</b><span>' + esc(x[1] || '') + '</span></div>'; }).join('');
    $('#aboutStat').hidden = !st.length;
  }

  /* ---------- Galeri slideshow (portofolio & paket) ---------- */
  function galeri(gambar, alt, ekstra) {
    gambar = (gambar && gambar.length) ? gambar : ['img/proyek-1.webp'];
    return '<div class="galeri" data-galeri>' + (ekstra || '') + gambar.map(function (u, i) { return '<img src="' + esc(I.gbr(u, 800)) + '" alt="' + (i === 0 ? esc(alt) : '') + '" loading="lazy" decoding="async"' + (i === 0 ? ' class="aktif"' : '') + '>'; }).join('') +
      (gambar.length > 1 ? '<div class="galeri-titik">' + gambar.map(function (u, i) { return '<i' + (i === 0 ? ' class="aktif"' : '') + '></i>'; }).join('') + '</div>' : '') + '</div>';
  }
  var timerGaleri = 0;
  function jalankanGaleri() {
    clearInterval(timerGaleri);
    if (window.Efek.kurangiGerak) return;
    var putaran = 0;
    timerGaleri = setInterval(function () {
      if (document.hidden) return; putaran++;
      $$('[data-galeri]').forEach(function (g, gi) {
        var img = $$('img', g); if (img.length < 2 || g.hasAttribute('data-tahan')) return;
        if ((putaran + gi) % 2) return;                     // tidak serempak → terasa hidup
        var i = img.findIndex(function (x) { return x.classList.contains('aktif'); }), n = (i + 1) % img.length;
        img.forEach(function (x, j) { x.classList.toggle('aktif', j === n); });
        $$('.galeri-titik i', g).forEach(function (x, j) { x.classList.toggle('aktif', j === n); });
        var h = g.querySelector('.galeri-hitung'); if (h) h.textContent = (n + 1) + ' / ' + img.length;
      });
    }, 1900);
  }

  /* ---------- Portofolio ---------- */
  var filterPorto = 'Semua', filterJasa = null;
  function renderPorto() {
    var p = D.porto || [], kat = ['Semua'];
    p.forEach(function (x) { if (x.kategori && kat.indexOf(x.kategori) < 0) kat.push(x.kategori); });
    if (kat.indexOf(filterPorto) < 0) filterPorto = 'Semua';
    $('#portoFilter').innerHTML = kat.length > 2 ? kat.map(function (k) { return '<button class="chip' + (k === filterPorto ? ' aktif' : '') + '" role="tab" aria-selected="' + (k === filterPorto) + '" data-kat="' + esc(k) + '">' + esc(k) + '</button>'; }).join('') : '';
    var tampil = p.filter(function (x) { return filterJasa ? filterJasa.kat.indexOf(String(x.kategori || '').toLowerCase().trim()) > -1 : (filterPorto === 'Semua' || x.kategori === filterPorto); });
    if (filterJasa) $('#portoFilter').innerHTML = '<button class="chip aktif" data-jasa-hapus aria-label="Hapus filter layanan">' + ic('sparkles', 'kecil') + ' ' + esc(filterJasa.judul) + ' ' + ic('x', 'kecil') + '</button>' + kat.map(function (k) { return '<button class="chip" role="tab" aria-selected="false" data-kat="' + esc(k) + '">' + esc(k) + '</button>'; }).join('');
    $('#portoGrid').innerHTML = tampil.length ? tampil.map(function (x) {
      return '<button type="button" class="kartu-i kartu-porto" data-porto="' + esc(x.id) + '">' + (x.unggulan ? '<span class="lencana pink unggul">' + ic('star', 'kecil') + ' Unggulan</span>' : '') +
        galeri(x.gambar, x.judul, '<span class="lencana ungu pita">' + esc(x.kategori || 'Proyek') + '</span>') +
        '<div class="isi"><h3>' + esc(x.judul) + '</h3><p>' + esc(x.ringkas || x.deskripsi || '') + '</p><div class="tek">' + (x.teknologi || []).slice(0, 4).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div><span class="lihat">Lihat detail ' + ic('arrow-right', 'kecil') + '</span></div></button>';
    }).join('') : I.UI.kosong('Belum ada proyek di kategori ini', 'Pilih kategori lain.');
    jalankanGaleri();
  }
  function bukaPorto(id) {
    var x = (D.porto || []).find(function (p) { return p.id === id; }); if (!x) return;
    var m = I.UI.modal({ kelas: 'lebar', judul: x.judul, isi:
      '<div style="border-radius:18px;overflow:hidden">' + galeri(x.gambar, x.judul) + '</div>' +
      '<div class="baris">' + (x.kategori ? '<span class="lencana ungu">' + esc(x.kategori) + '</span>' : '') + (x.tahun ? '<span class="lencana">' + esc(x.tahun) + '</span>' : '') + (x.klien ? '<span class="lencana pink">' + esc(x.klien) + '</span>' : '') + '</div>' +
      '<p style="color:var(--tinta-2);line-height:1.7">' + esc(x.deskripsi || x.ringkas || '') + '</p><div class="tek">' + (x.teknologi || []).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>',
      kaki: (x.demo ? '<a class="tbl" href="' + esc(x.demo) + '" target="_blank" rel="noopener">' + ic('external-link') + ' Lihat Demo</a>' : '') + '<a class="tbl utama kilau" href="' + esc(waUrl('Halo ' + S.BRAND + ', saya tertarik membuat aplikasi seperti "' + x.judul + '".')) + '" target="_blank" rel="noopener" data-jejak="wa">' + ic('whatsapp') + ' Pesan aplikasi serupa</a>' });
    jalankanGaleri();
    var g = m.el.querySelector('[data-galeri]'); g.style.aspectRatio = '16/9';
    pasangKorsel(g, m);
  }
  /** Galeri pop-up: panah kiri/kanan, penghitung 1/3, geser jari & tombol keyboard. Otomatis berhenti setelah dipakai. */
  function pasangKorsel(g, m) {
    var img = $$('img', g); if (img.length < 2) return;
    g.insertAdjacentHTML('beforeend', '<button type="button" class="galeri-panah kiri" aria-label="Gambar sebelumnya">' + ic('chevron-left') + '</button><button type="button" class="galeri-panah kanan" aria-label="Gambar berikutnya">' + ic('chevron-right') + '</button><span class="galeri-hitung">1 / ' + img.length + '</span>');
    var geser = function (d) { g.setAttribute('data-tahan', '1'); pindahGaleri(g, d); };
    g.querySelector('.kiri').onclick = function (e) { e.stopPropagation(); geser(-1); };
    g.querySelector('.kanan').onclick = function (e) { e.stopPropagation(); geser(1); };
    var x0 = null;
    g.style.touchAction = 'pan-y'; img.forEach(function (x) { x.draggable = false; });
    g.addEventListener('dragstart', function (e) { e.preventDefault(); });
    g.addEventListener('pointerdown', function (e) { if (!e.target.closest('button')) x0 = e.clientX; });
    g.addEventListener('pointerup', function (e) { if (x0 !== null && Math.abs(e.clientX - x0) > 40) geser(e.clientX < x0 ? 1 : -1); x0 = null; });
    g.addEventListener('pointercancel', function () { x0 = null; });
    var tombol = function (e) { if (!document.body.contains(g)) { document.removeEventListener('keydown', tombol); return; } if (e.key === 'ArrowRight') geser(1); if (e.key === 'ArrowLeft') geser(-1); };
    document.addEventListener('keydown', tombol);
  }
  function pindahGaleri(g, d) {
    var img = $$('img', g); if (img.length < 2) return;
    var i = img.findIndex(function (x) { return x.classList.contains('aktif'); }), n = (i + d + img.length) % img.length;
    img.forEach(function (x, j) { x.classList.toggle('aktif', j === n); });
    $$('.galeri-titik i', g).forEach(function (x, j) { x.classList.toggle('aktif', j === n); });
    var h = g.querySelector('.galeri-hitung'); if (h) h.textContent = (n + 1) + ' / ' + img.length;
  }

  /* ---------- Pita berjalan (marquee) ---------- */
  function renderTicker() {
    var t = baris(S.TICKER), w = $('#pitaJalan'); w.hidden = !t.length; if (!t.length) return;
    var satu = t.map(function (x) { return '<span>' + esc(x) + '</span><i aria-hidden="true">✦</i>'; }).join('');
    $('#pitaTrek').innerHTML = '<div class="pita-isi">' + satu + '</div><div class="pita-isi" aria-hidden="true">' + satu + '</div>';
    $('#pitaTrek').style.setProperty('--durasi', Math.max(22, t.join('').length * .32) + 's');
    w.setAttribute('aria-label', t.join(', '));
  }

  /* ---------- Jenis layanan ---------- */
  function renderJasa() {
    var J = D.jasa || [], sek = $('#services'); sek.hidden = !J.length; if (!J.length) return;
    $('#jasaGrid').innerHTML = J.map(function (x) {
      return '<button type="button" class="kartu-i kartu-jasa" data-jasa="' + esc(x.id) + '"><span class="jasa-ikon">' + ic(window.IKON_ADA && window.IKON_ADA(x.ikon) ? x.ikon : 'sparkles') + '</span>' +
        '<b>' + esc(x.judul) + '</b><p>' + esc(x.deskripsi || '') + '</p><span class="jasa-kaki">' + (x.jumlah ? '<span class="lencana pink">' + x.jumlah + ' proyek</span><span class="lihat">Lihat contoh ' + ic('arrow-right', 'kecil') + '</span>' : '<span class="lihat">Konsultasi gratis ' + ic('arrow-right', 'kecil') + '</span>') + '</span></button>';
    }).join('');
  }
  function pilihJasa(id) {
    var x = (D.jasa || []).find(function (j) { return j.id === id; }); if (!x) return;
    catat('cta');
    if (!x.jumlah) { window.open(waUrl('Halo ' + S.BRAND + ', saya tertarik dengan layanan "' + x.judul + '". Boleh konsultasi?'), '_blank', 'noopener'); return; }
    filterJasa = { judul: x.judul, kat: x.kategori.map(function (k) { return k.toLowerCase(); }) }; renderPorto(); ke('#projects');
  }

  /* ---------- Pita angka (otomatis dari data) ---------- */
  function renderStat() {
    var st = D.stat || {}, w = $('#statBand'), L = [];
    if (S.STAT_TAMPIL !== 'tidak') {
      if (st.proyek) L.push({ n: st.proyek, a: '', l: 'proyek di portofolio', ik: 'laptop' });
      if (st.selesai) L.push({ n: st.selesai, a: '', l: 'pesanan selesai', ik: 'circle-check' });
      if (st.klien) L.push({ n: st.klien, a: '', l: 'klien di Area Klien', ik: 'users' });
      if (st.ulasan) L.push({ n: st.rating, a: '/5', l: 'rating dari ' + st.ulasan + ' ulasan', ik: 'star', des: 1 });
    }
    w.hidden = L.length < 2; if (w.hidden) return;
    $('#statGrid').innerHTML = L.map(function (x) { return '<div class="stat kaca"><span class="stat-ikon">' + ic(x.ik) + '</span><div><b data-angka="' + x.n + '" data-des="' + (x.des || 0) + '">' + (x.des ? x.n.toFixed(1) : x.n) + '</b><small>' + esc(x.a) + '</small><span>' + esc(x.l) + '</span></div></div>'; }).join('');
    if (window.Efek.kurangiGerak || !window.IntersectionObserver) return;
    $$('[data-angka]', w).forEach(function (b) { b.textContent = '0'; });
    var io = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return; io.disconnect();
      $$('[data-angka]', w).forEach(function (b) {
        var akhir = Number(b.getAttribute('data-angka')), des = b.getAttribute('data-des') === '1', t0 = performance.now();
        var langkah = function (t) { var p = Math.min(1, (t - t0) / 1400), v = akhir * (1 - Math.pow(1 - p, 3)); b.textContent = des ? v.toFixed(1) : Math.round(v); if (p < 1) requestAnimationFrame(langkah); };
        requestAnimationFrame(langkah);
      });
    }, { threshold: .4 });
    io.observe(w);
  }

  /* ---------- Logo klien ---------- */
  function renderLogo() {
    var L = D.logo || [], w = $('#logoKlien'); w.hidden = !L.length; if (!L.length) return;
    var satu = L.map(function (x) { var img = '<img src="' + esc(I.gbr(x.gambar, 300)) + '" alt="' + esc(x.nama) + '" loading="lazy" decoding="async">'; return x.tautan ? '<a href="' + esc(x.tautan) + '" target="_blank" rel="noopener" title="' + esc(x.nama) + '">' + img + '</a>' : '<span title="' + esc(x.nama) + '">' + img + '</span>'; }).join('');
    var jalan = L.length >= 5 && !window.Efek.kurangiGerak;
    $('#logoTrek').innerHTML = '<div class="logo-isi">' + satu + '</div>' + (jalan ? '<div class="logo-isi" aria-hidden="true">' + satu + '</div>' : '');
    $('#logoTrek').classList.toggle('jalan', jalan);
  }

  /* ---------- Alur kerja interaktif (berganti otomatis) ---------- */
  var Alur = (function () {
    var aktif = 0, timer = 0, terlihat = false, tahan = false, DURASI = 5200, data = [];
    var IK = ['message-circle', 'map', 'code', 'circle-check', 'rocket', 'wrench', 'star'];
    function gambar() {
      var n = data.length; if (!n) return;
      $$('#alurTahap li').forEach(function (li, i) { li.classList.toggle('aktif', i === aktif); li.classList.toggle('lewat', i < aktif); var b = li.querySelector('button'); b.setAttribute('aria-expanded', i === aktif); });
      var a = data[aktif], pct = Math.round((aktif + 0.5) / n * 100), dari = (api._pct == null ? pct : api._pct); api._pct = pct;
      $('#alurLayar').innerHTML = '<div class="hp-mini"><div class="hp-kepala"><span class="logo">' + esc(S.BRAND || '') + '</span><span class="lencana pink">Area Klien</span></div>' +
        '<div class="hp-kartu"><small>Tahap ' + (aktif + 1) + ' dari ' + n + '</small><b>' + ic(IK[aktif] || 'star') + ' ' + esc(a[0]) + '</b><div class="hp-progres"><i style="width:' + pct + '%;--dari:' + dari + '%"></i></div><span class="kecil">Progres proyek ' + pct + '%</span></div>' +
        '<ul class="hp-daftar">' + data.map(function (x, i) { return '<li class="' + (i < aktif ? 'ok' : i === aktif ? 'kini' : '') + '">' + (i < aktif ? ic('circle-check') : i === aktif ? ic('hourglass') : '<i class="titik"></i>') + '<span>' + esc(x[0]) + '</span></li>'; }).join('') + '</ul>' +
        '<div class="hp-notif">' + ic('whatsapp') + '<span><b>WhatsApp</b> Tahap “' + esc(a[0]) + '” sedang berjalan.</span></div></div>';
      jadwal();
    }
    function jadwal() {
      clearTimeout(timer);
      var li = $$('#alurTahap li')[aktif]; if (li) { var bar = li.querySelector('.alur-bar i'); if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = (terlihat && !tahan && !window.Efek.kurangiGerak) ? 'isi-alur ' + DURASI + 'ms linear forwards' : 'none'; bar.style.width = (terlihat && !tahan && !window.Efek.kurangiGerak) ? '' : '100%'; } }
      if (terlihat && !tahan && !window.Efek.kurangiGerak) timer = setTimeout(function () { ke((aktif + 1) % data.length); }, DURASI);
    }
    function ke(i, olehPengguna) { if (!data.length) return; aktif = Math.max(0, Math.min(data.length - 1, i)); if (olehPengguna) tahan = false; gambar(); }
    function pasang() {
      data = baris(S.ALUR).map(pisah); var sek = $('#workflow'); sek.hidden = !data.length; if (!data.length) return;
      if (aktif >= data.length) aktif = 0;
      $('#alurTahap').innerHTML = data.map(function (a, i) { return '<li><button type="button" data-tahap="' + i + '" aria-expanded="false"><span class="no">' + (i + 1) + '</span><span class="isi"><b>' + esc(a[0]) + '</b><span class="ket">' + esc(a[1] || '') + '</span><span class="alur-bar"><i></i></span></span></button></li>'; }).join('');
      var w = $('#alur2');
      if (!w.dataset.siap) {
        w.dataset.siap = '1';
        w.addEventListener('mouseenter', function () { tahan = true; jadwal(); });
        w.addEventListener('mouseleave', function () { tahan = false; jadwal(); });
        if (window.IntersectionObserver) new IntersectionObserver(function (en) { terlihat = en[0].isIntersecting; jadwal(); }, { threshold: .35 }).observe(w); else terlihat = true;
        document.addEventListener('visibilitychange', function () { terlihat = !document.hidden && terlihat; jadwal(); });
      }
      gambar();
    }
    var api = { pasang: pasang, ke: ke, _pct: null };
    return api;
  })();
  function renderAlur() { Alur.pasang(); }

  /* ---------- Layanan & harga ---------- */
  var timerHitung = 0;
  function renderLayanan() {
    var L = D.layanan || [];
    var promo = S.PROMO_AKTIF === 'ya' && S.PROMO_TEKS, pita = $('#promoPita');
    pita.hidden = !promo;
    clearInterval(timerHitung);
    if (promo) {
      pita.innerHTML = '<span>' + ic('gift') + ' ' + esc(S.PROMO_TEKS) + '</span><span class="hitung" id="hitung"></span>';
      var batas = S.PROMO_SAMPAI ? new Date(String(S.PROMO_SAMPAI).replace(' ', 'T') + (String(S.PROMO_SAMPAI).length <= 10 ? 'T23:59:59' : '') + '+09:00') : null;
      var tik = function () {
        if (!batas || isNaN(batas)) { $('#hitung').innerHTML = ''; return; }
        var s = Math.max(0, Math.floor((batas - Date.now()) / 1000)); if (!s) { $('#hitung').innerHTML = '<span>Berakhir</span>'; return; }
        var v = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60], l = ['hari', 'jam', 'mnt', 'dtk'];
        $('#hitung').innerHTML = v.map(function (x, i) { return '<span>' + String(x).padStart(2, '0') + '<small>' + l[i] + '</small></span>'; }).join('');
      };
      tik(); timerHitung = setInterval(tik, 1000);
    }
    $('#hargaGrid').innerHTML = L.length ? L.map(function (x) {
      var normal = x.hargaNormal, promoH = x.hargaPromo, akhir = promoH || normal, hemat = promoH && normal > promoH ? Math.round((1 - promoH / normal) * 100) : 0;
      var unggul = !!x.label;
      return '<article class="kartu-i kartu-harga' + (unggul ? ' unggul-paket' : '') + '">' + (unggul ? '<span class="label-paket">' + ic('sparkles', 'kecil') + ' ' + esc(x.label) + '</span>' : '') +
        galeri(x.gambar, x.nama) + '<div class="isi"><div><h3>' + esc(x.nama) + '</h3><p class="ringkas">' + esc(x.ringkas || '') + '</p></div>' +
        '<div>' + (hemat ? '<span class="harga-coret">' + rp(normal) + '</span><span class="hemat">Hemat ' + hemat + '%</span>' : '') +
        '<div class="harga-besar">' + (akhir ? rp(akhir) : 'Hubungi kami') + (x.satuan ? '<small>' + esc(x.satuan) + '</small>' : '') + '</div></div>' +
        '<ul class="fitur">' + (x.fitur || []).map(function (f) { return '<li>' + ic('circle-check') + '<span>' + esc(f) + '</span></li>'; }).join('') + '</ul>' +
        ((x.bonus || []).length ? '<ul class="fitur bonus">' + x.bonus.map(function (f) { return '<li>' + ic('gift') + '<span>' + esc(f) + '</span></li>'; }).join('') + '</ul>' : '') +
        '<button class="tbl ' + (unggul ? 'utama kilau nyala' : 'utama kilau') + ' penuh" type="button" data-pesan="' + esc(x.nama) + '">' + ic('whatsapp') + ' ' + esc(x.ctaTeks || 'Pesan Paket Ini') + '</button></div></article>';
    }).join('') : I.UI.kosong('Paket belum tersedia', 'Hubungi kami untuk penawaran khusus.');
    var metode = baris(S.METODE_BAYAR).map(pisah), bi = $('#bayarInfo');
    bi.hidden = !metode.length;
    bi.innerHTML = '<div class="baris antara"><b>' + ic('wallet') + ' Metode pembayaran</b>' + (S.BONUS_TEKS ? '<span class="lencana pink">' + ic('gift', 'kecil') + ' ' + esc(S.BONUS_TEKS) + '</span>' : '') + '</div><div class="bayar-daftar">' + metode.map(function (m) { return '<div><b>' + esc(m[0]) + '</b>' + esc(m[1] || '') + (m[2] ? '<br><span class="kecil">' + esc(m[2]) + '</span>' : '') + '</div>'; }).join('') + '</div><p class="kecil">Setelah transfer, unggah bukti di <a href="klien.html">Area Klien</a>. Kwitansi PDF ber-QR terbit otomatis setelah diverifikasi.</p>';
    var sel = $('#kLayanan'), pilih = sel.value;
    sel.innerHTML = '<option value="">Pilih paket…</option>' + L.map(function (x) { return '<option>' + esc(x.nama) + '</option>'; }).join('') + '<option>Konsultasi dulu</option>';
    if (pilih) sel.value = pilih;
    jalankanGaleri();
  }

  /* ---------- Testimoni ---------- */
  function renderTesti() {
    var T = D.testi || [], jalur = $('#testiJalur');
    jalur.innerHTML = T.length ? T.map(function (x, i) {
      var av = x.foto ? '<img class="av" src="' + esc(I.gbr(x.foto, 160)) + '" alt="" loading="lazy">' : '<span class="av">' + esc((x.nama || '?').charAt(0)) + '</span>';
      return '<button type="button" class="kartu-i kartu-testi" data-testi="' + i + '"><div class="testi-atas">' + av + '<div><b>' + esc(x.nama) + '</b><small>' + esc(x.peran || '') + '</small></div></div>' +
        '<div class="bintang" aria-label="' + x.rating + ' dari 5 bintang">' + new Array(x.rating + 1).join(ic('star')) + '</div><blockquote>“' + esc(x.isi) + '”</blockquote>' +
        '<div class="testi-kaki"><span>' + (x.proyek ? esc(x.proyek) + ' · ' : '') + esc(x.tanggal || '') + '</span><span class="lihat">Baca ' + ic('arrow-right', 'kecil') + '</span></div></button>';
    }).join('') : I.UI.kosong('Belum ada testimoni', 'Jadilah klien pertama yang berbagi cerita.');
    var halaman = function () { var k = jalur.querySelector('.kartu-testi'); if (!k) return 1; var per = Math.max(1, Math.round(jalur.clientWidth / (k.clientWidth + 22))); return Math.max(1, Math.ceil(T.length / per)); };
    var titik = function () { var n = halaman(), i = Math.round(jalur.scrollLeft / Math.max(1, jalur.scrollWidth - jalur.clientWidth) * (n - 1)) || 0; $('#testiTitik').innerHTML = n > 1 ? new Array(n).join('.').split('.').map(function (x, j) { return '<button type="button" aria-label="Halaman ' + (j + 1) + '"' + (j === i ? ' class="aktif"' : '') + ' data-hal="' + j + '"></button>'; }).join('') : ''; };
    jalur.onscroll = I.debounce(titik, 80); titik();
    var geser = function (arah) { var k = jalur.querySelector('.kartu-testi'); if (!k) return; var maks = jalur.scrollWidth - jalur.clientWidth; var tuju = jalur.scrollLeft + arah * (k.clientWidth + 22); if (tuju > maks + 5) tuju = 0; if (tuju < -5) tuju = maks; jalur.scrollTo({ left: tuju, behavior: 'smooth' }); };
    $('#testiKiri').onclick = function () { geser(-1); }; $('#testiKanan').onclick = function () { geser(1); };
    $('#testiTitik').onclick = function (e) { var b = e.target.closest('[data-hal]'); if (!b) return; var n = halaman(); jalur.scrollTo({ left: (jalur.scrollWidth - jalur.clientWidth) * Number(b.getAttribute('data-hal')) / Math.max(1, n - 1), behavior: 'smooth' }); };
    clearInterval(timerTesti); var diam = false;
    ['pointerenter', 'focusin', 'touchstart'].forEach(function (ev) { jalur.addEventListener(ev, function () { diam = true; }, { passive: true }); });
    ['pointerleave', 'focusout'].forEach(function (ev) { jalur.addEventListener(ev, function () { diam = false; }); });
    if (T.length > 1 && !window.Efek.kurangiGerak) timerTesti = setInterval(function () { if (!diam && !document.hidden && esTerlihat(jalur)) geser(1); }, 4500);
  }
  function esTerlihat(el) { var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
  function bukaTesti(i) {
    var x = (D.testi || [])[i]; if (!x) return;
    I.UI.modal({ judul: 'Cerita ' + x.nama, isi: '<div class="testi-penuh"><div class="testi-atas">' + (x.foto ? '<img class="av" src="' + esc(I.gbr(x.foto, 200)) + '" alt="">' : '<span class="av">' + esc(x.nama.charAt(0)) + '</span>') + '<div><b>' + esc(x.nama) + '</b><small>' + esc(x.peran || '') + (x.proyek ? ' · ' + esc(x.proyek) : '') + '</small></div></div>' +
      '<div class="bintang">' + new Array(x.rating + 1).join(ic('star')) + '</div><blockquote>“' + esc(x.isi) + '”</blockquote>' + (x.bukti ? '<img class="bukti" src="' + esc(I.gbr(x.bukti, 1000)) + '" alt="Tangkapan layar ulasan ' + esc(x.nama) + '" loading="lazy">' : '') + '<span class="kecil">' + esc(x.tanggal || '') + '</span></div>',
      kaki: '<a class="tbl utama kilau" href="#contact" data-tutup>' + ic('send') + ' Saya juga mau dibuatkan</a>' });
  }

  /* ---------- FAQ ---------- */
  function renderFaq() {
    $('#faqDaftar').innerHTML = (D.faq || []).map(function (f, i) { return '<details class="kaca"' + (i === 0 ? ' open' : '') + '><summary>' + esc(f.tanya) + ic('plus') + '</summary><p>' + esc(f.jawab) + '</p></details>'; }).join('') || I.UI.kosong('FAQ belum diisi', '');
  }

  /* ---------- Kontak ---------- */
  function renderKontak() { }
  function kirimLead(e) {
    e.preventDefault();
    var f = e.target, btn = f.querySelector('[type=submit]'), nama = f.nama.value.trim(), wa = f.wa.value.trim(), email = f.email.value.trim(), lay = f.layanan.value, pesan = f.pesan.value.trim();
    $$('.pesan-salah', f).forEach(function (x) { x.remove(); }); $$('.salah', f).forEach(function (x) { x.classList.remove('salah'); });
    var salah = function (el, m) { el.classList.add('salah'); el.insertAdjacentHTML('afterend', '<span class="pesan-salah">' + ic('circle-alert', 'kecil') + esc(m) + '</span>'); };
    var ok = true;
    if (nama.length < 2) { salah(f.nama, 'Isi nama Anda.'); ok = false; }
    if (!/^(\+?62|0)8\d{8,12}$/.test(wa.replace(/[\s-]/g, ''))) { salah(f.wa, 'Contoh nomor: 081234567890'); ok = false; }
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { salah(f.email, 'Format email tidak valid.'); ok = false; }
    if (!$('#kSetuju').checked) { I.UI.toast('Centang persetujuan penggunaan data terlebih dahulu.', 'warn'); ok = false; }
    if (!ok) { var s = f.querySelector('.salah'); if (s) s.focus(); return; }
    var teks = isi(S.WA_PESAN_ORDER || 'Halo {brand}, saya {nama}. {pesan}', { nama: nama, layanan: lay || 'web app', pesan: pesan });
    var cadangan = waUrl(teks);
    catat('wa');
    if (!I.API.siap()) { window.open(cadangan, '_blank', 'noopener'); I.UI.toast('Mode demo: pesan langsung diarahkan ke WhatsApp.', 'info'); return; }
    var jendela = window.open('', '_blank');
    I.UI.sibuk(btn, function () { return I.T('pub.lead', { nama: nama, wa: wa, email: email, layanan: lay, pesan: pesan, sumber: 'formulir' }); }).then(function (d) {
      I.UI.toast('Terima kasih! Data tercatat, lanjutkan di WhatsApp.', 'ok'); f.reset();
      if (jendela) jendela.location.href = d.wa || cadangan; else location.href = d.wa || cadangan;
    }, function (er) {
      if (er.code === 'VALIDATION' || er.code === 'RATE') { if (jendela) jendela.close(); I.UI.galat(er); return; }
      if (jendela) jendela.location.href = cadangan; else location.href = cadangan;
      I.UI.toast('Server sibuk — Anda tetap diarahkan ke WhatsApp.', 'warn');
    });
  }
  function pesanPaket(nama) {
    catat('wa');
    var teks = isi(S.WA_PESAN_ORDER || 'Halo {brand}, saya tertarik paket {layanan}.', { nama: '', layanan: nama, pesan: '' }).replace(/saya\s*\./i, 'saya.').replace(/saya \. /, 'saya ');
    window.open(waUrl(teks), '_blank', 'noopener');
  }

  /* ------------------------------ Navigasi & interaksi ------------------------------ */
  function ke(hash) { var el = document.querySelector(hash); if (el) el.scrollIntoView({ behavior: window.Efek.kurangiGerak ? 'auto' : 'smooth', block: 'start' }); }
  var fokusCallout = -1;
  function sorotCallout(i) {
    var c = $$('.callout'); if (!c.length) return;
    fokusCallout = (i + c.length) % c.length;
    c.forEach(function (x, j) { x.classList.toggle('fokus', j === fokusCallout); });
  }
  function tekanTuts(k) { var t = $('#wasd kbd[data-k="' + k + '"]'); if (t) { t.classList.add('tekan'); setTimeout(function () { t.classList.remove('tekan'); }, 160); } }
  var SEKSI = ['#home', '#about', '#projects', '#skills', '#journal', '#faq', '#contact'];
  function seksiSekarang() { var y = scrollY + 120, cur = 0; SEKSI.forEach(function (s, i) { var e = $(s); if (e && e.offsetTop <= y) cur = i; }); return cur; }
  function pasangInteraksi() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (a && a.getAttribute('href').length > 1 && !a.hasAttribute('data-tutup')) { var h = a.getAttribute('href'); if ($(h)) { e.preventDefault(); ke(h); history.replaceState(null, '', h); } }
      var p = e.target.closest('[data-porto]'); if (p) { bukaPorto(p.getAttribute('data-porto')); return; }
      var t = e.target.closest('[data-testi]'); if (t) { bukaTesti(Number(t.getAttribute('data-testi'))); return; }
      var k = e.target.closest('[data-kat]'); if (k) { filterJasa = null; filterPorto = k.getAttribute('data-kat'); renderPorto(); return; }
      if (e.target.closest('[data-jasa-hapus]')) { filterJasa = null; filterPorto = 'Semua'; renderPorto(); return; }
      var js = e.target.closest('[data-jasa]'); if (js) { pilihJasa(js.getAttribute('data-jasa')); return; }
      var th = e.target.closest('[data-tahap]'); if (th) { Alur.ke(Number(th.getAttribute('data-tahap')), true); return; }
      var pk = e.target.closest('[data-pesan]'); if (pk) { pesanPaket(pk.getAttribute('data-pesan')); return; }
      var al = e.target.closest('[data-alur]'); if (al) { ke('#skills'); setTimeout(function () { var x = $('#alur-' + al.getAttribute('data-alur')); if (x) { x.scrollIntoView({ block: 'center', behavior: 'smooth' }); x.classList.add('nyala'); setTimeout(function () { x.classList.remove('nyala'); }, 3200); } }, 500); return; }
      var ht = e.target.closest('#heroTitik [data-i]'); if (ht) { tampilHero(Number(ht.getAttribute('data-i'))); return; }
      if (e.target.closest('.tautan-privasi')) { I.UI.modal({ judul: 'Kebijakan Privasi', isi: '<p style="line-height:1.7">' + esc(S.PRIVASI_TEKS || '') + '</p>' }); return; }
      if (e.target.closest('a[href*="wa.me"]') || e.target.closest('#apungWa,#waBesar,#ctaKepala')) catat('wa');
      if (e.target.closest('.tbl.utama')) catat('cta');
    });
    document.addEventListener('keydown', function (e) {
      if (e.target.closest('input,textarea,select,[contenteditable]') || e.ctrlKey || e.metaKey || e.altKey || document.body.classList.contains('ada-modal')) return;
      var k = e.key.toLowerCase();
      if (k === 'a' || k === 'arrowleft' && scrollY < 200) { tekanTuts('a'); sorotCallout(fokusCallout - 1); }
      else if (k === 'd' || k === 'arrowright' && scrollY < 200) { tekanTuts('d'); sorotCallout(fokusCallout + 1); }
      else if (k === 'w') { tekanTuts('w'); ke(SEKSI[Math.max(0, seksiSekarang() - 1)]); }
      else if (k === 's') { tekanTuts('s'); ke(SEKSI[Math.min(SEKSI.length - 1, seksiSekarang() + 1)]); }
      else if (k === 'enter' && fokusCallout > -1 && scrollY < 200) { ke(TUJUAN[fokusCallout]); }
    });
    $('#formKontak').addEventListener('submit', kirimLead);
    // header saat digulir + menu aktif
    var kepala = $('#kepala');
    var cekGulir = function () { kepala.classList.toggle('gulir', scrollY > 40); };
    addEventListener('scroll', cekGulir, { passive: true }); cekGulir();
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { var id = '#' + x.target.id; $$('#nav a').forEach(function (a) { var cocok = a.getAttribute('href') === id || (id === '#faq' && a.getAttribute('href') === '#journal'); a.classList.toggle('aktif', cocok); }); } }); }, { rootMargin: '-45% 0px -50% 0px' });
      SEKSI.forEach(function (s) { var e = $(s); if (e) io.observe(e); });
    }
    // menu HP
    $('#tblMenu').onclick = function () {
      var m = I.UI.modal({ judul: 'Menu', isi: '<nav style="display:grid;gap:8px">' + $$('#nav a').map(function (a) { return '<a class="tbl penuh" style="justify-content:flex-start" href="' + a.getAttribute('href') + '" data-tutup>' + a.innerHTML + '</a>'; }).join('') + '<a class="tbl penuh" style="justify-content:flex-start" href="klien.html">' + ic('receipt') + ' AREA KLIEN</a></nav>' });
      m.el.addEventListener('click', function (e) { var a = e.target.closest('a[href^="#"]'); if (a) { setTimeout(function () { ke(a.getAttribute('href')); }, 200); } });
    };
    // mode malam
    var malam = localStorage.getItem('da_malam') === '1';
    var aturMalam = function (on) { document.body.classList.toggle('malam', on); $('#tblMalam').setAttribute('aria-pressed', on); $('#tblMalam').innerHTML = ic(on ? 'sun' : 'moon'); try { localStorage.setItem('da_malam', on ? '1' : '0'); } catch (e) { } };
    aturMalam(malam); $('#tblMalam').onclick = function () { aturMalam(!document.body.classList.contains('malam')); };
    // musik
    var audio = $('#audioVibe');
    var putar = function () { if (!audio.src) return; if (audio.paused) audio.play().catch(function () { I.UI.toast('Musik tidak bisa diputar.', 'warn'); }); else audio.pause(); };
    var aturMusik = function () { var on = !audio.paused; $('#vibePutar').innerHTML = ic(on ? 'pause' : 'play'); $('#vibePutar').setAttribute('aria-label', on ? 'Jeda' : 'Putar'); $('#tblMusik').setAttribute('aria-pressed', on); $('#vibeEq').classList.toggle('jalan', on); $('#vibeCover').classList.toggle('putar', on); $('#vibeStatus').textContent = on ? 'diputar' : 'jeda'; };
    audio.addEventListener('play', aturMusik); audio.addEventListener('pause', aturMusik);
    $('#vibePutar').onclick = putar; $('#tblMusik').onclick = putar;
    $('#vibeMundur').onclick = function () { audio.currentTime = Math.max(0, audio.currentTime - 10); };
    $('#vibeMaju').onclick = function () { audio.currentTime = audio.currentTime + 10; };
    // peta zoom
    var zoom = 1;
    $('#petaBingkai').addEventListener('click', function (e) { var b = e.target.closest('[data-zoom]'); if (!b) return; zoom = Math.max(1, Math.min(2.2, zoom + Number(b.getAttribute('data-zoom')) * .4)); $('#petaImg').style.transform = 'scale(' + zoom + ')'; $$('.peta-pin').forEach(function (p) { p.style.display = zoom > 1 ? 'none' : ''; }); });
    // paralaks halus dunia mengikuti kursor
    var dunia = $('#home');
    if (!window.Efek.kurangiGerak) dunia.addEventListener('pointermove', function (e) {
      if (innerWidth < 1100) return;
      var x = (e.clientX / innerWidth - .5), y = (e.clientY / innerHeight - .5);
      $('#duniaLatar').style.transform = 'translate3d(' + (-x * 14).toFixed(1) + 'px,' + (-y * 10).toFixed(1) + 'px,0)';
      $('#awanDunia').style.transform = 'translate3d(' + (-x * 26).toFixed(1) + 'px,' + (-y * 8).toFixed(1) + 'px,0)';
    }, { passive: true });
    addEventListener('resize', I.debounce(hitungPanggung, 120));
    // jejak kunjungan & klik dikirim berkelompok
    try { if (!sessionStorage.getItem('da_kunjung')) { sessionStorage.setItem('da_kunjung', '1'); catat('kunjungan'); } } catch (e) { }
    var kirimJejak = function () { if (!jejak.kunjungan && !jejak.wa && !jejak.cta) return; I.API.beacon('pub.jejak', { e: jejak }); jejak = { kunjungan: 0, wa: 0, cta: 0 }; };
    document.addEventListener('visibilitychange', function () { if (document.hidden) kirimJejak(); });
    addEventListener('pagehide', kirimJejak);
    setInterval(kirimJejak, 60000);
  }
  function aturKupu() {
    var tbl = $('#tblKupu'), simpan = localStorage.getItem('da_kupu'), aktif = S.EFEK_KUPU !== 'tidak' && simpan !== '0';
    tbl.hidden = S.EFEK_KUPU === 'tidak' || window.Efek.kurangiGerak;
    var atur = function (on) { tbl.setAttribute('aria-pressed', on); if (on) window.Efek.kupu.mulai(innerWidth < 700 ? 3 : 5); else window.Efek.kupu.berhenti(); };
    atur(aktif);
    tbl.onclick = function () { var on = tbl.getAttribute('aria-pressed') !== 'true'; try { localStorage.setItem('da_kupu', on ? '1' : '0'); } catch (e) { } atur(on); };
  }

  /* ---------- Verifikasi kwitansi (#kwitansi=KODE dari QR) ---------- */
  function cekKwitansi() {
    var m = location.hash.match(/^#kwitansi=(.+)$/); if (!m) return;
    var kode = decodeURIComponent(m[1]);
    if (!I.API.siap()) { I.UI.modal({ judul: 'Verifikasi kwitansi', isi: '<p>Mode demo: server belum disambungkan.</p>' }); return; }
    var md = I.UI.modal({ judul: 'Verifikasi kwitansi', isi: I.UI.kerangka(2, 70) });
    I.Q('kwitansi.verify', { kode: kode }).then(function (r) {
      md.$('.modal-isi').innerHTML = r.valid ? '<div class="verif"><div class="tanda ok">' + ic('badge-check') + '</div><h3>Kwitansi ASLI</h3><p>Diterbitkan oleh <b>' + esc(r.brand) + '</b></p><div class="kaca" style="padding:14px 18px;text-align:left;width:100%"><div class="baris antara"><span>No. kwitansi</span><b class="mono">' + esc(r.no) + '</b></div><div class="baris antara"><span>Tanggal</span><b>' + I.tgl(r.tanggal) + '</b></div><div class="baris antara"><span>Atas nama</span><b>' + esc(r.nama) + '</b></div><div class="baris antara"><span>Total</span><b>' + rp(r.total) + '</b></div></div></div>'
        : '<div class="verif"><div class="tanda bad">' + ic('circle-alert') + '</div><h3>Kwitansi TIDAK dikenali</h3><p>Kode tidak cocok dengan data kami. Hubungi ' + esc(S.BRAND || 'kami') + ' untuk memastikan.</p></div>';
    }).catch(function (e) { md.$('.modal-isi').innerHTML = '<p>' + esc(e.message) + '</p>'; });
  }

  function mulai() {
    isiIkon(document);
    $$('#nav a[data-ikon]').forEach(function (a) { a.insertAdjacentHTML('afterbegin', ic(a.getAttribute('data-ikon'))); });
    $('#tahun').textContent = new Date().getFullYear();
    window.Efek.awan($('#awanDunia'), { n: innerWidth < 700 ? 4 : 8, tinggiMaks: 40 });
    window.Efek.awan($('#awanHalaman'), { n: innerWidth < 700 ? 3 : 6, tinggiMaks: 85, opasitas: .8, lambat: 1.3 });
    window.Efek.kartuHidup(document.body);
    pasangInteraksi();
    muat();
    hitungPanggung();
    cekKwitansi();
    addEventListener('hashchange', cekKwitansi);
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else mulai();
})();
