/* efek.js — Awan bergerak berlapis (kedalaman/paralaks), kupu-kupu "hidup" (terbang mengembara, mengepak,
   hinggap di kartu, menghindari kursor), tilt 3D + percikan bintang pada kartu. Semua menghormati
   "Kurangi gerakan" (prefers-reduced-motion) dan berhenti saat tab tidak terlihat. */
(function (g) {
  'use strict';
  var kurangiGerak = g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var acak = function (a, b) { return a + Math.random() * (b - a); };

  /* ============================== AWAN ============================== */
  function awan(wadah, opsi) {
    if (!wadah) return;
    opsi = opsi || {};
    wadah.innerHTML = '';
    var n = opsi.n || 7, tinggiMaks = opsi.tinggiMaks || 46;
    for (var i = 0; i < n; i++) {
      var dalam = i % 3;                                    // 0 = jauh, 1 = tengah, 2 = dekat
      var lebar = [acak(180, 260), acak(260, 380), acak(380, 560)][dalam] * (opsi.skala || 1);
      var d = document.createElement('div');
      d.className = 'awan';
      d.style.width = Math.round(lebar) + 'px';
      d.style.top = acak(-4, tinggiMaks) + '%';
      d.style.opacity = [acak(.45, .62), acak(.6, .8), acak(.78, .95)][dalam] * (opsi.opasitas || 1);
      if (dalam === 0) d.style.filter = 'blur(1.2px)';
      var durasi = [acak(150, 210), acak(110, 150), acak(75, 110)][dalam] * (opsi.lambat || 1);
      d.style.animationDuration = durasi + 's';
      d.style.animationDelay = (-acak(0, durasi)) + 's';
      d.style.zIndex = dalam;
      var img = document.createElement('img');
      img.src = 'img/awan-' + (1 + (i % 3)) + '.webp'; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      img.style.animationDuration = acak(6, 12) + 's';
      img.style.animationDelay = (-acak(0, 8)) + 's';
      if (Math.random() < .5) img.style.transform = 'scaleX(-1)';
      d.appendChild(img);
      if (kurangiGerak) { d.style.animation = 'none'; d.style.transform = 'translate3d(' + acak(-10, 85) + 'vw,0,0)'; }
      wadah.appendChild(d);
    }
  }

  /* ============================== KUPU-KUPU ============================== */
  var WARNA = [['#F48FB1', '#EC407A'], ['#CE93D8', '#9575CD'], ['#FFCC80', '#FF8A65'], ['#81D4FA', '#4FC3F7'], ['#F8BBD0', '#BA68C8']];
  function svgKupu(w) {
    var id = 'k' + Math.random().toString(36).slice(2, 7);
    return '<svg viewBox="-16 -14 32 28" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + w[0] + '"/><stop offset="1" stop-color="' + w[1] + '"/></linearGradient></defs>' +
      '<g class="sayap kiri"><path d="M-1 -2 C-8 -14 -17 -11 -15 -3 C-14 1 -8 1 -1 0Z" fill="url(#' + id + ')"/><path d="M-1 1 C-7 2 -13 6 -10 11 C-7 14 -3 8 -1 3Z" fill="url(#' + id + ')" opacity=".9"/><circle cx="-10" cy="-6" r="1.6" fill="#fff" opacity=".8"/></g>' +
      '<g class="sayap kanan"><path d="M1 -2 C8 -14 17 -11 15 -3 C14 1 8 1 1 0Z" fill="url(#' + id + ')"/><path d="M1 1 C7 2 13 6 10 11 C7 14 3 8 1 3Z" fill="url(#' + id + ')" opacity=".9"/><circle cx="10" cy="-6" r="1.6" fill="#fff" opacity=".8"/></g>' +
      '<ellipse cx="0" cy="1" rx="1.3" ry="7" fill="#4A2E3A"/><path d="M-.5 -6 C-2 -10 -4 -11 -5 -12 M.5 -6 C2 -10 4 -11 5 -12" stroke="#4A2E3A" stroke-width=".7" fill="none" stroke-linecap="round"/></svg>';
  }
  var Kupu = {
    lapis: null, daftar: [], jalan: false, raf: 0, kursor: { x: -999, y: -999 }, tTerakhir: 0, gulirT: 0,
    mulai: function (n) {
      if (kurangiGerak || this.jalan) return;
      if (!this.lapis) {
        this.lapis = document.createElement('div'); this.lapis.className = 'lapis-kupu'; this.lapis.setAttribute('aria-hidden', 'true');
        document.body.appendChild(this.lapis);
        var self = this;
        g.addEventListener('pointermove', function (e) { self.kursor.x = e.clientX; self.kursor.y = e.clientY; }, { passive: true });
        g.addEventListener('scroll', function () { self.gulirT = performance.now(); }, { passive: true });
        document.addEventListener('visibilitychange', function () { if (document.hidden) self.jeda(); else if (self.aktif) self.lanjut(); });
      }
      this.aktif = true; this.lapis.hidden = false;
      if (!this.daftar.length) for (var i = 0; i < (n || 4); i++) this.daftar.push(this.buat(i));
      this.lanjut();
    },
    buat: function (i) {
      var el = document.createElement('div'); el.className = 'kupu';
      var skala = acak(.75, 1.2); el.style.width = (30 * skala) + 'px'; el.style.height = (26 * skala) + 'px';
      el.innerHTML = svgKupu(WARNA[i % WARNA.length]);
      this.lapis.appendChild(el);
      var W = g.innerWidth, H = g.innerHeight;
      var k = { el: el, x: acak(0, W), y: acak(H * .1, H * .7), vx: acak(-40, 40), vy: acak(-20, 20), sudut: 0, fase: acak(0, 6), mode: 'terbang', waktu: 0,
        target: null, maks: acak(70, 120), getar: acak(0, 100), frek: acak(15, 21), sl: el.querySelector('.sayap.kiri'), sr: el.querySelector('.sayap.kanan') };
      this.tujuanBaru(k); return k;
    },
    tujuanBaru: function (k) {
      var W = g.innerWidth, H = g.innerHeight;
      if (Math.random() < .3) {                              // sesekali menuju kartu untuk hinggap
        var kand = Array.prototype.filter.call(document.querySelectorAll('.kartu, .note, .callout, .kartu-harga, .kartu-porto, .kartu-testi, .hero-teks'), function (e) {
          var r = e.getBoundingClientRect(); return r.width > 80 && r.top > 40 && r.top < H - 60 && r.left > 0 && r.right < W;
        });
        if (kand.length) { var e = kand[Math.floor(Math.random() * kand.length)], r = e.getBoundingClientRect(); k.target = { x: acak(r.left + 20, r.right - 20), y: r.top - 6, hinggap: true }; return; }
      }
      k.target = { x: acak(W * .05, W * .95), y: acak(H * .08, H * .85), hinggap: false };
    },
    lanjut: function () { if (this.jalan) return; this.jalan = true; this.tTerakhir = performance.now(); var self = this; this.raf = requestAnimationFrame(function f(t) { self.langkah(t); if (self.jalan) self.raf = requestAnimationFrame(f); }); },
    jeda: function () { this.jalan = false; cancelAnimationFrame(this.raf); },
    berhenti: function () { this.aktif = false; this.jeda(); if (this.lapis) this.lapis.hidden = true; },
    langkah: function (t) {
      var dt = Math.min(.05, (t - this.tTerakhir) / 1000); this.tTerakhir = t;
      var W = g.innerWidth, H = g.innerHeight, self = this, digulir = t - this.gulirT < 300;
      this.daftar.forEach(function (k) {
        k.waktu += dt;
        if (k.mode === 'hinggap') {
          k.fase += dt * 2.2;                                  // kepakan pelan saat hinggap
          var buka = .55 + .45 * Math.abs(Math.cos(k.fase));
          if (k.waktu > k.lama || digulir || Math.hypot(self.kursor.x - k.x, self.kursor.y - k.y) < 90) { k.mode = 'terbang'; k.waktu = 0; k.vy = -acak(50, 90); self.tujuanBaru(k); }
          self.gambar(k, buka, 0);
          return;
        }
        var tx = k.target.x - k.x, ty = k.target.y - k.y, jarak = Math.hypot(tx, ty) || 1;
        var lambat = k.target.hinggap && jarak < 120 ? Math.max(.35, jarak / 120) : 1;
        var ix = tx / jarak * k.maks * lambat, iy = ty / jarak * k.maks * lambat;
        var sx = (ix - k.vx) * 1.6, sy = (iy - k.vy) * 1.6;
        k.getar += dt;                                         // pengembaraan acak halus (gerak tidak lurus)
        sx += Math.sin(k.getar * 1.7) * 60 + Math.sin(k.getar * 3.1) * 25;
        sy += Math.cos(k.getar * 1.3) * 45;
        var dx = k.x - self.kursor.x, dy = k.y - self.kursor.y, dk = Math.hypot(dx, dy);
        if (dk < 150) { sx += dx / dk * 900 * (1 - dk / 150); sy += dy / dk * 900 * (1 - dk / 150); }
        k.vx += sx * dt; k.vy += sy * dt;
        var v = Math.hypot(k.vx, k.vy), vmaks = dk < 150 ? k.maks * 2.2 : k.maks * 1.3;
        if (v > vmaks) { k.vx = k.vx / v * vmaks; k.vy = k.vy / v * vmaks; }
        k.x += k.vx * dt; k.y += k.vy * dt;
        if (k.x < -40 || k.x > W + 40 || k.y < -40 || k.y > H + 40) { k.vx *= -.5; k.vy *= -.5; k.x = Math.max(-30, Math.min(W + 30, k.x)); k.y = Math.max(-30, Math.min(H + 30, k.y)); self.tujuanBaru(k); }
        if (jarak < 18) {
          if (k.target.hinggap && !digulir) { k.mode = 'hinggap'; k.waktu = 0; k.lama = acak(2.5, 6); k.x = k.target.x; k.y = k.target.y; k.vx = k.vy = 0; }
          else self.tujuanBaru(k);
        } else if (k.waktu > 9) { k.waktu = 0; self.tujuanBaru(k); }
        k.fase += dt * k.frek;
        var kepak = .18 + .82 * Math.abs(Math.cos(k.fase));
        var arah = Math.atan2(k.vy, k.vx) * 180 / Math.PI + 90;
        var beda = ((arah - k.sudut + 540) % 360) - 180; k.sudut += beda * Math.min(1, dt * 5);
        self.gambar(k, kepak, Math.sin(k.fase * .5) * 3);
      });
    },
    gambar: function (k, kepak, naik) {
      k.el.style.transform = 'translate3d(' + (k.x - 15).toFixed(1) + 'px,' + (k.y - 13 + naik).toFixed(1) + 'px,0) rotate(' + k.sudut.toFixed(1) + 'deg)';
      var s = 'scaleX(' + kepak.toFixed(2) + ')'; k.sl.style.transform = s; k.sr.style.transform = s;
    }
  };

  /* ============================== KARTU: tilt + percikan ============================== */
  function kartuHidup(akar) {
    if (kurangiGerak || !akar || akar._hidup) return;
    akar._hidup = true;
    var hover = g.matchMedia && g.matchMedia('(hover: hover)').matches, terakhir = 0;
    akar.addEventListener('pointermove', function (e) {
      var k = e.target.closest && e.target.closest('.kartu-i'); if (!k || !hover) return;
      var r = k.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      k.style.transform = 'perspective(900px) rotateX(' + (-py * 6).toFixed(2) + 'deg) rotateY(' + (px * 7).toFixed(2) + 'deg) translateY(-4px)';
      var t = performance.now();
      if (t - terakhir > 90 && !document.body.classList.contains('tanpa-kilau')) {
        terakhir = t;
        var b = document.createElement('span'); b.className = 'bintang-kilat';
        b.style.left = (e.clientX - r.left + acak(-14, 14)) + 'px'; b.style.top = (e.clientY - r.top + acak(-14, 14)) + 'px';
        var s = acak(8, 16); b.style.width = b.style.height = s + 'px';
        k.appendChild(b); setTimeout(function () { b.remove(); }, 900);
      }
    }, { passive: true });
    akar.addEventListener('pointerout', function (e) {
      var k = e.target.closest && e.target.closest('.kartu-i'); if (!k) return;
      if (e.relatedTarget && k.contains(e.relatedTarget)) return;
      k.style.transform = '';
    });
  }

  g.Efek = { awan: awan, kupu: Kupu, kartuHidup: kartuHidup, kurangiGerak: kurangiGerak };
})(window);
