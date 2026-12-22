/* inti.js — Fondasi bersama (publik, Area Klien, Admin): klien API, cache SWR + batch + prefetch,
   sesi, bilah muat, toast/modal, kompres berkas. Pola: gas-scale-turbo2 & gas-instant-ux-pro.
   Halaman TIDAK pernah memanggil fetch langsung — selalu lewat Q() (baca) dan T() (tulis). */
(function (g) {
  'use strict';
  var CFG = g.CONFIG || {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rp = function (n) { n = Math.round(Number(n) || 0); return 'Rp ' + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') ; };
  var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var tgl = function (s, jam) {
    if (!s) return '-'; var m = String(s).match(/^(\d{4})-(\d{2})(?:-(\d{2}))?(?:[ T](\d{2}):(\d{2}))?/); if (!m) return esc(s);
    return (m[3] ? Number(m[3]) + ' ' : '') + BULAN[Number(m[2]) - 1] + ' ' + m[1] + (jam && m[4] ? ' · ' + m[4] + ':' + m[5] : '');
  };
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function hp62(v) { var s = String(v || '').replace(/[^\d]/g, ''); if (s[0] === '0') s = '62' + s.slice(1); else if (s[0] === '8') s = '62' + s; return s; }
  function waLink(no, teks) { return 'https://wa.me/' + hp62(no) + (teks ? '?text=' + encodeURIComponent(teks) : ''); }
  function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
  function apiSiap() { return !!CFG.GAS_API_URL && !/GANTI|XXXX|TEMPEL/i.test(CFG.GAS_API_URL) && /^https:\/\/script\.google\.com\/|^http:\/\/localhost/.test(CFG.GAS_API_URL); }

  /* ------------------------------- Bilah muat ------------------------------- */
  var Muat = {
    n: 0, el: null,
    pasang: function () { if (this.el || !document.body) return; this.el = document.createElement('div'); this.el.className = 'bilah-muat'; document.body.appendChild(this.el); },
    mulai: function () { this.pasang(); this.n++; if (this.el) this.el.classList.add('jalan'); },
    selesai: function () { this.n = Math.max(0, this.n - 1); if (!this.n && this.el) { var e = this.el; e.classList.add('tuntas'); setTimeout(function () { e.classList.remove('jalan', 'tuntas'); }, 260); } }
  };

  /* ------------------------------- Klien API ------------------------------- */
  var BACA = {};
  function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
  aksiBaca('pub.boot kwitansi.verify auth.boot dash.data konten.get data.list leads.list klien.list pesanan.list tagihan.list bayar.list kwitansi.data klien.saya notif.queue wa.blastList crm.list crm.stats log.list pengguna.list cs.riwayat ai.list ai.katalog ai.model notif.config crm.detail crm.export cs.pengetahuan sistem.info wa.audience wa.device bayar.bukti migrasi.baca crm.stats auth.config');
  function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
  ApiError.prototype = Object.create(Error.prototype);

  var Sesi = {
    area: CFG.AREA || 'pub', token: '', me: null, uid: 'anon',
    k: function (x) { return 'da_' + this.area + '_' + x; },
    muat: function () { try { this.token = localStorage.getItem(this.k('token')) || ''; this.me = JSON.parse(localStorage.getItem(this.k('me')) || 'null'); this.uid = (this.me && this.me.id) || 'anon'; } catch (e) { } API.token = this.token; return !!this.token; },
    simpan: function (token, me) { this.token = token; this.me = me; this.uid = (me && me.id) || 'anon'; API.token = token; try { localStorage.setItem(this.k('token'), token); localStorage.setItem(this.k('me'), JSON.stringify(me)); } catch (e) { } },
    simpanToken: function (t) { this.token = t; try { localStorage.setItem(this.k('token'), t); } catch (e) { } },
    hapus: function () { try { localStorage.removeItem(this.k('token')); localStorage.removeItem(this.k('me')); sessionStorage.removeItem(this.k('boot_' + this.uid)); } catch (e) { } Data.hapusSemua(); this.token = ''; this.me = null; API.token = ''; },
    bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem(this.k('boot_' + this.uid)) || 'null'); } catch (e) { return null; } },
    simpanBoot: function (b) { try { sessionStorage.setItem(this.k('boot_' + this.uid), JSON.stringify(b)); } catch (e) { } },
    berakhir: function (pesan) { if (this._berakhir) return; this._berakhir = true; this.hapus(); UI.toast(pesan || 'Sesi berakhir. Silakan masuk lagi.', 'warn'); setTimeout(function () { location.reload(); }, 900); }
  };

  var API = {
    token: '', putus: false, lastMs: 0, versiServer: '',
    siap: apiSiap,
    panggil: function (action, payload, o) {
      o = o || {};
      if (!apiSiap()) return Promise.reject(new ApiError('CONFIG', 'Konfigurasi belum lengkap: isi GAS_API_URL di js/config.js.'));
      var self = this, req = { action: action, token: this.token, payload: payload || {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
        if (res.ms != null) self.lastMs = res.ms;
        if (res.v) self.versiServer = res.v;
        if (res.nq > 0) kurasNotif();
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && !/^auth\.(login|klien)$/.test(action)) Sesi.berakhir(er.message);
          throw new ApiError(er.code, er.message || res.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch' && !o.tanpaEpoch) Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this, ctrl = g.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';
      return fetch(CFG.GAS_API_URL, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons server bukan JSON. Periksa URL /exec dan akses "Siapa saja".'); } })
        .then(function (res) {
          self.putus = false;
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          self.putus = true;
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
        });
    },
    hangatkan: function (lingkup) {
      if (!apiSiap()) return;
      try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
    },
    beacon: function (action, payload) {
      if (!apiSiap()) return;
      var body = JSON.stringify({ action: action, payload: payload || {} });
      try { if (navigator.sendBeacon && navigator.sendBeacon(CFG.GAS_API_URL, new Blob([body], { type: 'text/plain;charset=utf-8' }))) return; } catch (e) { }
      fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, keepalive: true }).catch(function () { });
    }
  };
  var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true, tanpaEpoch: true }).catch(function () { }); }, 600);

  /* --------------------- Lapisan data: SWR + dedupe + epoch + batch --------------------- */
  var Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000, saatBerubah: null,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
      return this._jaringan(a, p, k, false, o.paksa);
    },
    ada: function (a, p) { var e = this.c[this.kunci(a, p)]; return e && !e.tulis ? e.d : undefined; },
    _jaringan: function (a, p, k, latar, fresh) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var pp = fresh ? Object.assign({}, p, { _fresh: true }) : p;
      var pr = this._antre(a, pp, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k] && self.saatBerubah) self.saatBerubah(a);
        return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
        (function (paket) {
          API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
            .then(function (hasil) {
              paket.forEach(function (j, i) {
                var r = hasil[i] || {};
                if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
                if (r.ok) j.ok(r.data);
                else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
              });
            }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++; var c = this.c, self = this;
      Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    },
    hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.area + '_' + Sesi.uid); } catch (e) { } },
    prefetch: function (daftar, segera) {
      var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
      if (segera) f(); else if (g.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
    },
    simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).filter(function (k) { return !Data.c[k].tulis; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.area + '_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
    pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.area + '_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
  };
  function Q(a, p, o) { return Data.ambil(a, p, o); }
  function T(a, p, o) { return API.panggil(a, p, o); }

  /* ------------------------------- UI: toast, modal ------------------------------- */
  var UI = {
    toast: function (pesan, jenis) {
      var wadah = document.querySelector('.toast-wadah');
      if (!wadah) { wadah = document.createElement('div'); wadah.className = 'toast-wadah'; wadah.setAttribute('role', 'status'); wadah.setAttribute('aria-live', 'polite'); document.body.appendChild(wadah); }
      var t = document.createElement('div'); t.className = 'toast ' + (jenis || 'ok');
      t.innerHTML = (g.ic ? ic(jenis === 'bad' ? 'circle-alert' : jenis === 'warn' ? 'info' : jenis === 'info' ? 'info' : 'circle-check') : '') + '<span>' + esc(pesan) + '</span>';
      wadah.appendChild(t); setTimeout(function () { t.classList.add('keluar'); setTimeout(function () { t.remove(); }, 300); }, jenis === 'bad' ? 5200 : 3400);
    },
    galat: function (e) { UI.toast((e && e.message) || 'Terjadi kesalahan.', 'bad'); },
    modal: function (o) {
      var lapis = document.createElement('div'); lapis.className = 'modal-lapis' + (o.kelas ? ' ' + o.kelas : '');
      lapis.innerHTML = '<div class="modal kaca" role="dialog" aria-modal="true" aria-label="' + esc(o.judul || 'Dialog') + '">' +
        (o.judul ? '<div class="modal-kepala"><h3>' + esc(o.judul) + '</h3><button class="tbl-ikon" data-tutup aria-label="Tutup">' + ic('x') + '</button></div>' : '<button class="tbl-ikon modal-x" data-tutup aria-label="Tutup">' + ic('x') + '</button>') +
        '<div class="modal-isi">' + (o.isi || '') + '</div>' + (o.kaki ? '<div class="modal-kaki">' + o.kaki + '</div>' : '') + '</div>';
      document.body.appendChild(lapis); document.body.classList.add('ada-modal');
      var fokusLama = document.activeElement;
      var tutup = function () { if (!lapis.parentNode) return; lapis.classList.add('keluar'); document.removeEventListener('keydown', kunciEsc); setTimeout(function () { lapis.remove(); if (!document.querySelector('.modal-lapis')) document.body.classList.remove('ada-modal'); if (fokusLama && fokusLama.focus) fokusLama.focus(); }, 180); if (o.saatTutup) o.saatTutup(); };
      var kunciEsc = function (e) { if (e.key === 'Escape') tutup(); };
      document.addEventListener('keydown', kunciEsc);
      lapis.addEventListener('click', function (e) { if (e.target === lapis || e.target.closest('[data-tutup]')) tutup(); });
      requestAnimationFrame(function () { lapis.classList.add('masuk'); var f = lapis.querySelector('[autofocus]') || lapis.querySelector('input,select,textarea,button:not([data-tutup])'); if (f && !o.tanpaFokus) f.focus(); });
      return { el: lapis, tutup: tutup, $: function (s) { return lapis.querySelector(s); } };
    },
    konfirmasi: function (html, o) {
      o = o || {};
      return new Promise(function (ok) {
        var m = UI.modal({ judul: o.judul || 'Konfirmasi', isi: '<div class="teks-konfirmasi">' + html + '</div>', kaki: '<button class="tbl" data-t>Batal</button><button class="tbl ' + (o.bahaya ? 'bahaya' : 'utama') + '" data-y>' + esc(o.ok || 'Ya, lanjutkan') + '</button>', saatTutup: function () { ok(false); } });
        m.$('[data-t]').onclick = function () { m.tutup(); };
        m.$('[data-y]').onclick = function () { o.saatTutup = null; ok(true); m.tutup(); };
      });
    },
    salin: function (teks, label) {
      var ok = function () { UI.toast((label || 'Teks') + ' tersalin.', 'ok'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(teks).then(ok, function () { UI.modal({ judul: 'Salin manual', isi: '<textarea class="masukan" rows="6" readonly>' + esc(teks) + '</textarea><p class="kecil">Tekan Ctrl+C untuk menyalin.</p>' }); });
      else UI.modal({ judul: 'Salin manual', isi: '<textarea class="masukan" rows="6" readonly>' + esc(teks) + '</textarea>' });
    },
    sibuk: function (btn, fn) {
      if (!btn) return fn(); var h = btn.innerHTML; btn.disabled = true; btn.classList.add('sibuk');
      return Promise.resolve().then(fn).then(function (r) { btn.disabled = false; btn.classList.remove('sibuk'); btn.innerHTML = h; return r; }, function (e) { btn.disabled = false; btn.classList.remove('sibuk'); btn.innerHTML = h; throw e; });
    },
    kosong: function (judul, teks, tombol) { return '<div class="kosong"><div class="kosong-pulau" aria-hidden="true"></div><b>' + esc(judul) + '</b><p>' + esc(teks || '') + '</p>' + (tombol || '') + '</div>'; },
    kerangka: function (n, tinggi) { var s = ''; for (var i = 0; i < (n || 3); i++) s += '<div class="kerangka" style="height:' + (tinggi || 64) + 'px"></div>'; return s; }
  };

  /* ------------------------------- Berkas ------------------------------- */
  var Berkas = {
    /** Kompres gambar di browser (JPEG/WebP) → { nama, mime, data(base64 tanpa prefix), url, ukuran } */
    gambar: function (file, maks, mutu, mime) {
      maks = maks || 1600; mutu = mutu || 0.82;
      return new Promise(function (ok, gagal) {
        if (!file) return gagal(new Error('Pilih berkas.'));
        if (file.type === 'application/pdf' || file.type === 'audio/mpeg') return Berkas.mentah(file).then(ok, gagal);
        if (!/^image\//.test(file.type)) return gagal(new Error('Berkas harus gambar.'));
        var url = URL.createObjectURL(file), img = new Image();
        img.onload = function () {
          var s = Math.min(1, maks / Math.max(img.width, img.height)), w = Math.round(img.width * s), h = Math.round(img.height * s);
          var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          var cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
          var tipe = mime || (file.type === 'image/png' && w <= 900 ? 'image/png' : 'image/jpeg');
          var d = cv.toDataURL(tipe, mutu);
          ok({ nama: file.name.replace(/\.\w+$/, '') + (tipe === 'image/png' ? '.png' : '.jpg'), mime: tipe, data: d.split(',')[1], url: d, ukuran: Math.round(d.length * 0.75) });
        };
        img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Gambar tidak bisa dibaca.')); };
        img.src = url;
      });
    },
    mentah: function (file) {
      return new Promise(function (ok, gagal) {
        var r = new FileReader(); r.onload = function () { var d = String(r.result); ok({ nama: file.name, mime: file.type, data: d.split(',')[1], url: d, ukuran: file.size }); };
        r.onerror = function () { gagal(new Error('Berkas tidak bisa dibaca.')); }; r.readAsDataURL(file);
      });
    },
    /** Unduh tabel sebagai Excel (.xls berbasis HTML — terbuka di Excel/Sheets tanpa pustaka). */
    excel: function (nama, kolom, baris) {
      var h = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1"><tr>' +
        kolom.map(function (k) { return '<th style="background:#DE2F76;color:#fff">' + esc(k.label || k) + '</th>'; }).join('') + '</tr>' +
        baris.map(function (r) { return '<tr>' + kolom.map(function (k) { var v = typeof k === 'string' ? r[k] : (k.fn ? k.fn(r) : r[k.k]); return '<td style="mso-number-format:\'\\@\'">' + esc(v == null ? '' : v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></body></html>';
      Berkas.unduh(new Blob(['\ufeff' + h], { type: 'application/vnd.ms-excel' }), nama + '.xls');
    },
    csv: function (nama, kolom, baris) {
      var q = function (v) { v = String(v == null ? '' : v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var s = kolom.map(function (k) { return q(k.label || k); }).join(',') + '\n' + baris.map(function (r) { return kolom.map(function (k) { return q(typeof k === 'string' ? r[k] : (k.fn ? k.fn(r) : r[k.k])); }).join(','); }).join('\n');
      Berkas.unduh(new Blob(['\ufeff' + s], { type: 'text/csv;charset=utf-8' }), nama + '.csv');
    },
    unduh: function (blob, nama) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); },
    muatSkrip: function (src) {
      Berkas._skrip = Berkas._skrip || {};
      if (!Berkas._skrip[src]) Berkas._skrip[src] = new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { delete Berkas._skrip[src]; gagal(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); });
      return Berkas._skrip[src];
    }
  };
  /** URL gambar Drive → ukuran tertentu (hemat data di HP). */
  function gbr(url, w) { url = String(url || ''); if (/lh3\.googleusercontent\.com\/d\//.test(url)) return url.replace(/=w\d+.*$/, '') + '=w' + (w || 1000); return url; }

  g.Inti = { CFG: CFG, esc: esc, rp: rp, tgl: tgl, debounce: debounce, jeda: jeda, hp62: hp62, waLink: waLink, hashData: hashData, gbr: gbr,
    API: API, Data: Data, Q: Q, T: T, Sesi: Sesi, Muat: Muat, UI: UI, Berkas: Berkas, ApiError: ApiError, aksiBaca: aksiBaca };
})(window);
