// ==UserScript==
// @name         MASYUMI v5.6.1 FINAL Auto-Fill U + ANGGT + InPrivate
// @namespace    https://input-simasy-baru.vercel.app
// @version      5.5
// @description  FIX 3 kelemahan berulang: (3) tambah finq_anggota.php INQUIRY! (1) @match hanya /u/, padahal user buka /anggt/ juga - sekarang @match /u/ DAN /anggt/! (2) InPrivate: localStorage/GM terpisah - sekarang baca langsung dari URL ?data= (base64 JSON), TIDAK bergantung localStorage! Jadi jalan di InPrivate!
// @author       MASYUMI
// @match        https://simasy.id/u/finq_anggota.php*
// @match        https://simasy.id/u/fianggota0_u.php*
// @match        https://simasy.id/u/fianggota_u.php*
// @match        https://simasy.id/anggt/fianggota0.php*
// @match        https://simasy.id/anggt/index.php*
// @match        https://www.simasy.id/u/finq_anggota.php*
// @match        https://www.simasy.id/u/fianggota0_u.php*
// @match        https://www.simasy.id/u/fianggota_u.php*
// @match        https://www.simasy.id/anggt/fianggota0.php*
// @match        https://www.simasy.id/anggt/index.php*
// @match        https://input-simasy.vercel.app/*
// @match        https://input-simasy-baru.vercel.app/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==
(function () {
  'use strict';
  function log(m) { console.log('[MASYUMI v5.6.1] ' + m); }
  function getDataFromURL() {
    // PENTING InPrivate: JANGAN andalkan localStorage/GM - baca langsung dari URL ?data= !
    // ?data= adalah base64 JSON dari input-simasy-baru.vercel.app: {nik, nama, ttl, jk, alamat, rt_rw, kel, kec, agama, status, kerja}
    try {
      const params = new URLSearchParams(location.search);
      const b64 = params.get('data');
      if (b64) {
        // base64 bisa ada URL-encoding, decode 2x kalau perlu
        let decoded = '';
        try { decoded = decodeURIComponent(escape(atob(decodeURIComponent(b64)))); }
        catch { decoded = decodeURIComponent(escape(atob(b64))); }
        const j = JSON.parse(decoded);
        log('Data dari URL ?data=: NIK=' + j.nik + ' Nama=' + j.nama);
        return j;
      }
      const nikOnly = params.get('nik');
      if (nikOnly) {
        log('Hanya ?nik= di URL: ' + nikOnly + ' - coba localStorage sebagai fallback');
        try {
          const raw = localStorage.getItem('MASYUMI_KTP_DATA') || localStorage.getItem('SIMASY_KTP_DATA');
          if (raw) { const j = JSON.parse(raw); if (j.nik === nikOnly) return j; }
        } catch {}
        return { nik: nikOnly };
      }
    } catch (e) { log('Gagal decode ?data=: ' + e); }
    // Fallback terakhir: localStorage (jalan di jendela normal, TIDAK di InPrivate)
    try {
      const raw = localStorage.getItem('MASYUMI_KTP_DATA') || localStorage.getItem('SIMASY_KTP_DATA');
      if (raw) { const j = JSON.parse(raw); log('Data dari localStorage: ' + j.nik); return j; }
    } catch {}
    return null;
  }
  function setVal(el, val) {
    if (!el || val === undefined || val === null || val === '') return false;
    try {
      const proto = el.tagName === 'SELECT' ? window.HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (setter) setter.call(el, String(val)); else el.value = String(val);
    } catch { el.value = String(val); }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new Event('blur', { bubbles: true }));
    return true;
  }
  function findInput(keywords) {
    const all = Array.from(document.querySelectorAll('input, select, textarea'));
    for (const kw of keywords) {
      const k = kw.toLowerCase();
      const hit = all.find(el => ((el.name || '') + ' ' + (el.id || '') + ' ' + (el.placeholder || '')).toLowerCase().includes(k));
      if (hit) return hit;
    }
    const tds = Array.from(document.querySelectorAll('td, label, div, span'));
    for (const kw of keywords) {
      const k = kw.toLowerCase();
      const labelEl = tds.find(td => td.children.length === 0 && td.textContent.trim().toLowerCase().includes(k));
      if (labelEl) {
        const row = labelEl.closest('tr') || labelEl.parentElement;
        const inp = row ? row.querySelector('input, select, textarea') : null;
        if (inp) return inp;
      }
    }
    return null;
  }
  function fillForm(d) {
    if (!d || !d.nik) { log('Tidak ada data'); return; }
    log('Isi form: ' + JSON.stringify(d));
    const nikEl = findInput(['no. ktp', 'no_ktp', 'noktp', 'nik', 'no ktp']) || document.querySelector('input');
    setVal(nikEl, d.nik);
    if (d.nama) setVal(findInput(['nama']), d.nama);
    let tempat = '', tgl = '';
    if (d.ttl) {
      const clean = String(d.ttl).replace(/\s*\(pos7-8.*\)/i, '').trim();
      const parts = clean.split(',');
      tempat = (parts[0] || '').trim(); tgl = (parts[1] || '').trim();
    }
    const tempatEl = findInput(['tempat lahir', 'tempat_lahir', 'tmpt_lahir', 'tempat']);
    const tglEl = findInput(['tanggal lahir', 'tgl lahir', 'tgl_lahir', 'tanggal']);
    const ttlEl = findInput(['tempat/tgl lahir', 'tempat tgl lahir', 'ttl']);
    if (tempatEl) setVal(tempatEl, tempat);
    if (tglEl) setVal(tglEl, tgl);
    if (ttlEl) setVal(ttlEl, (tempat + ', ' + tgl).trim());
    if (d.jk) {
      const jk = String(d.jk).toUpperCase();
      const jkSelect = findInput(['jenis kelamin', 'jk', 'kelamin']);
      if (jkSelect && jkSelect.tagName === 'SELECT') {
        const opt = Array.from(jkSelect.options).find(o => o.text.toUpperCase().includes(jk) || o.value.toUpperCase().includes(jk));
        if (opt) setVal(jkSelect, opt.value);
      } else {
        const radios = Array.from(document.querySelectorAll('input[type=radio]'));
        const r = radios.find(x => (x.value + ' ' + (x.parentElement?.textContent || '')).toUpperCase().includes(jk));
        if (r) r.checked = true;
      }
    }
    if (d.alamat) setVal(findInput(['alamat']), d.alamat);
    if (d.rt_rw) {
      const rtrwEl = findInput(['rt/rw', 'rt_rw', 'rtrw']);
      if (rtrwEl) setVal(rtrwEl, d.rt_rw);
      else { const pp = String(d.rt_rw).split('/'); setVal(findInput(['rt']), (pp[0]||'').trim()); setVal(findInput(['rw']), (pp[1]||'').trim()); }
    }
    if (d.kel) setVal(findInput(['kel/desa', 'kelurahan', 'kel', 'desa']), d.kel);
    if (d.kec) setVal(findInput(['kecamatan', 'kec']), d.kec);
    if (d.agama) setVal(findInput(['agama']), d.agama);
    if (d.status) setVal(findInput(['status perkawinan', 'status']), d.status);
    if (d.kerja) setVal(findInput(['pekerjaan', 'kerja']), d.kerja);
    log('SELESAI - NIK di form harusnya ' + d.nik);
    const badge = document.createElement('div');
    badge.textContent = '✅ MASYUMI v5.6.1 Auto-Fill: NIK ' + d.nik + ' - ' + (d.nama || '') + ' - Cek form, lalu klik INPUT! (Jalan di InPrivate, baca dari URL ?data=)';
    badge.style.cssText = 'background:#0f8a5f;color:#fff;padding:10px;font-weight:bold;text-align:center;position:fixed;top:0;left:0;right:0;z-index:99999;';
    document.body.prepend(badge);
  }
  function run() {
    if (location.pathname.includes('index.php')) {
      const iframe = document.getElementById('content') || document.querySelector('iframe');
      if (iframe && iframe.src && iframe.src.includes('frm_welcome')) {
        iframe.src = 'fianggota0.php' + location.search;
        log('Iframe diarahkan ke fianggota0.php' + location.search);
      }
      return;
    }
    // Jalan di /u/ DAN /anggt/ - keduanya!
    fillForm(getDataFromURL());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  setTimeout(run, 1500);
})();
