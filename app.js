/* Nexpede Rider app v4.4.0 */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbypjbMV2PhKwmR9IoZKe4_wbBlggGtTpUweBGMfPUUaaUIRwHi5yLaP5jB5eCg2R5E3/exec';
  var VERSION = '4.4.0';
  var IDLE_MS = 15 * 60 * 1000;
  var REASONS = ['Customer not reachable', 'Customer not available', 'Wrong or incomplete address', 'Customer refused', 'Customer asked to reschedule', 'Area not accessible', 'Other (write in Notes)'];
  var OPEN = { 'Assigned': 1, 'Out for Delivery': 1, 'Failed': 1, 'Rescheduled': 1, '': 1 };

  // ---------------- tiny helpers ----------------
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function naira(n) { n = Math.round(Number(n) || 0); return '₦' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem('nx4.' + k)); if (v === null) localStorage.removeItem('nx4.' + k); else localStorage.setItem('nx4.' + k, JSON.stringify(v)); } catch (e) { return null; } }
  function digits(s) { return String(s || '').replace(/\D/g, ''); }
  function telLink(p) { var d = digits(p); if (d.indexOf('234') === 0) return '+' + d; if (d.length === 10) return '0' + d; return d; }
  function waLink(p) { var d = digits(p); if (d.indexOf('0') === 0) d = '234' + d.slice(1); else if (d.length === 10) d = '234' + d; return 'https://wa.me/' + d; }
  function mapLink(a, c) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([a, c].filter(Boolean).join(', ')); }
  function initials(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join(''); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function custKey(p) { if (p.pend || (!digits(p.ph) && !String(p.nm || '').trim())) return 'b' + p.b; var d = digits(p.ph); return d.length >= 10 ? 'p' + d.slice(-10) : 'n' + String(p.nm || '').trim().toLowerCase(); }
  function greet() { var h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
  function hrs(h) { if (h == null) return '–'; if (h < 1) return Math.round(h * 60) + ' min'; if (h < 48) return (Math.round(h * 10) / 10) + ' h'; return (Math.round(h / 24 * 10) / 10) + ' days'; }
  function statusTag(st) {
    var m = { 'Assigned': 't-assigned', 'Out for Delivery': 't-out', 'Delivered': 't-done', 'Failed': 't-fail', 'Rescheduled': 't-wait', 'Returned to Office': 't-ret' };
    return '<span class="tag ' + (m[st] || 't-assigned') + '">' + esc(st || 'Assigned') + '</span>';
  }
  function payTag(ps) {
    var m = { 'Paid': 't-paid', 'Approved': 't-done', 'Awaiting POD approval': 't-wait', 'Return (50%)': 't-ret' };
    return ps && m[ps] ? '<span class="tag ' + m[ps] + '">' + esc(ps === 'Awaiting POD approval' ? 'Awaiting approval' : ps) + '</span>' : '';
  }

  var I = {
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.2 2.5 3.6 5.2"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 7l12-3v3"/><circle cx="16.5" cy="13.5" r="1.3" fill="currentColor"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/></svg>',
    bike: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5L9 9h5l4.5 7.5M14 9l-2-3h-2"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg>',
    dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>'
  };

  // ---------------- state ----------------
  var S = {
    token: ls('token'), name: ls('name'), data: null, route: 'overview', filter: '', chip: 'all', select: false, sel: {},
    queue: ls('queue') || [], syncing: false, online: navigator.onLine, installEvt: null, loading: false
  };
  function saveQ() { ls('queue', S.queue); }
  function myQueue() { return S.queue.filter(function (q) { return q.rider === S.name; }); }

  // ---------------- API ----------------
  function api(body, timeoutMs) {
    var ctl = ('AbortController' in window) ? new AbortController() : null;
    var t = ctl ? setTimeout(function () { ctl.abort(); }, timeoutMs || 45000) : null;
    return fetch(API, { method: 'POST', body: JSON.stringify(body), redirect: 'follow', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .finally(function () { if (t) clearTimeout(t); });
  }

  // ---------------- toast ----------------
  var toastT;
  function toast(msg, bad) { var t = $('#toast'); t.textContent = msg; t.className = 'show' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(function () { t.className = ''; }, 3200); }

  // ---------------- offline unlock (PIN check on the phone) ----------------
  function sha(str) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return Promise.resolve('');
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode('nexpede|' + str)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    }).catch(function () { return ''; });
  }
  function rememberPin(name, pin) { sha(String(name).toUpperCase() + '|' + pin).then(function (h) { if (h) ls('lockh', { n: name, h: h }); }); }
  function pinMatches(name, pin) {
    var l = ls('lockh'); if (!l || !l.h) return Promise.resolve(false);
    var ok = !name || String(name).trim().toUpperCase() === String(l.n).toUpperCase();
    if (!ok) return Promise.resolve(false);
    return sha(String(l.n).toUpperCase() + '|' + pin).then(function (h) { return h === l.h; });
  }
  function canLock() { var l = ls('lockh'), c = ls('data'); return !!(l && c && S.name && String(l.n).toUpperCase() === String(S.name).toUpperCase()); }

  // ---------------- session & inactivity ----------------
  function touch() { ls('last', Date.now()); }
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, function () { if (S.token && !S.locked) touch(); }, { passive: true }); });
  function idleCheck() { if (!S.token || S.locked) return; var last = ls('last') || 0; if (Date.now() - last > IDLE_MS) { if (canLock()) lockApp(); else signOut('You were signed out after 15 minutes of inactivity. Sign in again to continue.'); } }
  setInterval(idleCheck, 20000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { idleCheck(); if (S.token) { refresh(true); flush(); } } });

  // Locked after 15 minutes idle: the job list and anything waiting to send stay on the phone.
  // The PIN unlocks it even with no network, so work never stops.
  function lockApp() {
    S.locked = true; closeSheet();
    authShell('<h1>Welcome back</h1><p class="lead">For your security the app locked after 15 minutes. Enter your PIN to continue, ' + esc(S.name) + '.</p>' +
      '<div class="err hide" id="kerr"></div><form id="kf" novalidate><div class="field"><label for="kpin">PIN</label><input class="input pin" id="kpin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="current-password" required></div>' +
      '<button class="btn btn-primary btn-block" id="kgo" type="submit">Unlock</button></form>' +
      '<div class="auth-foot"><button class="linkbtn" id="knot" type="button">Not ' + esc(S.name) + '? Sign out</button></div>');
    $('#knot').onclick = function () { S.locked = false; signOut(); };
    $('#kf').onsubmit = function (e) {
      e.preventDefault();
      var pin = $('#kpin').value.trim(), b = $('#kgo');
      if (pin.length !== 4) return showErr('#kerr', 'Enter your 4-digit PIN.');
      b.disabled = true;
      pinMatches(S.name, pin).then(function (ok) {
        if (ok) return unlock(pin);
        if (!navigator.onLine) { b.disabled = false; return showErr('#kerr', 'PIN not correct.'); }
        api({ action: 'login', id: S.name, pin: pin }).then(function (r) {
          b.disabled = false;
          if (!r.ok) return showErr('#kerr', r.error || 'PIN not correct.');
          rememberPin(r.name, pin); S.locked = false; startSession(r, true);
        }).catch(function () { b.disabled = false; showErr('#kerr', 'PIN not correct.'); });
      });
    };
    setTimeout(function () { $('#kpin') && $('#kpin').focus(); }, 50);
  }
  function unlock(pin) {
    S.locked = false; touch();
    if (!S.data) { var c = ls('data'); if (c && c.name === S.name) { S.data = c.d; applyQueueToData(); } }
    renderShell(); renderView(); syncChip();
    if (navigator.onLine) {
      api({ action: 'login', id: S.name, pin: pin }).then(function (r) { if (r.ok) { S.token = r.token; ls('token', r.token); refresh(true); flush(); } }).catch(function () { });
    } else toast('Offline: your updates will send when you are back online');
  }
  function signOut(msg) {
    S.locked = false;
    if (S.token) api({ action: 'logout', token: S.token }).catch(function () { });
    S.token = null; S.data = null; S.sel = {}; S.select = false;
    ls('token', null); ls('data', null); ls('lockh', null);
    closeSheet();
    renderLogin(msg ? { info: msg } : {});
  }
  function onExpired() {
    if (!navigator.onLine) return;
    S.token = null; ls('token', null);
    renderLogin({ info: 'Your session ended. Sign in again; anything waiting to send will go through after you sign in.' });
  }

  // ---------------- auth screens ----------------
  function authShell(inner) {
    document.body.classList.remove('has-bulk');
    $('#root').innerHTML = '<main class="auth"><div class="auth-card"><img class="auth-logo" src="logo.svg" alt="Nexpede Express">' + inner + '</div></main>';
  }
  function renderLogin(o) {
    o = o || {};
    authShell('<h1>Sign in</h1><p class="lead">Use your name or email and your 4-digit PIN.</p>' +
      (o.info ? '<div class="info">' + esc(o.info) + '</div>' : '') + '<div class="err hide" id="lerr"></div>' +
      '<form id="lf" novalidate><div class="field"><label for="lid">Name or email</label><input class="input" id="lid" autocomplete="username" autocapitalize="words" value="' + esc(S.name || '') + '" required></div>' +
      '<div class="field"><label for="lpin">PIN</label><input class="input pin" id="lpin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="current-password" required></div>' +
      '<button class="btn btn-primary btn-block" id="lgo" type="submit">Sign in</button></form>' +
      '<div class="auth-foot"><button class="linkbtn" id="tosetup" type="button">First time? Create your PIN</button></div>');
    $('#tosetup').onclick = renderSetup;
    $('#lf').onsubmit = function (e) {
      e.preventDefault();
      var id = $('#lid').value.trim(), pin = $('#lpin').value.trim(), b = $('#lgo');
      if (!id || pin.length !== 4) return showErr('#lerr', 'Enter your name or email and your 4-digit PIN.');
      b.disabled = true; b.innerHTML = '<span class="spin"></span>';
      api({ action: 'login', id: id, pin: pin }).then(function (r) {
        if (!r.ok) { b.disabled = false; b.textContent = 'Sign in'; return showErr('#lerr', r.error); }
        rememberPin(r.name, pin); startSession(r);
      }).catch(function () {
        pinMatches(id, pin).then(function (ok) {
          var c = ls('data'), l = ls('lockh');
          if (ok && c && l && c.name && String(c.name).toUpperCase() === String(l.n).toUpperCase()) {
            S.name = l.n; ls('name', l.n); S.token = S.token || ls('token') || 'offline'; ls('token', S.token);
            S.data = c.d; applyQueueToData(); S.route = 'overview'; location.hash = '#overview'; touch(); renderShell(); renderView();
            toast('Offline: working from your saved list. Updates send when you are back online');
            return;
          }
          b.disabled = false; b.textContent = 'Sign in'; showErr('#lerr', 'No connection. Check your data or Wi-Fi and try again.');
        });
      });
    };
    setTimeout(function () { (S.name ? $('#lpin') : $('#lid')).focus(); }, 50);
  }
  function renderSetup() {
    authShell('<h1>Create your PIN</h1><p class="lead">Use the name or email and the phone number you gave the office.</p><div class="err hide" id="serr"></div>' +
      '<form id="sf" novalidate><div class="field"><label for="sid">Name or email</label><input class="input" id="sid" autocomplete="username" autocapitalize="words" required></div>' +
      '<div class="field"><label for="sph">Phone number</label><input class="input" id="sph" type="tel" inputmode="tel" autocomplete="tel" required></div>' +
      '<div class="field"><label for="sp1">Choose a 4-digit PIN</label><input class="input pin" id="sp1" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="new-password" required></div>' +
      '<div class="field"><label for="sp2">Type the PIN again</label><input class="input pin" id="sp2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="new-password" required></div>' +
      '<button class="btn btn-primary btn-block" id="sgo" type="submit">Create PIN</button></form>' +
      '<div class="auth-foot"><button class="linkbtn" id="tologin" type="button">I already have a PIN</button></div>');
    $('#tologin').onclick = function () { renderLogin(); };
    $('#sf').onsubmit = function (e) {
      e.preventDefault();
      var b = $('#sgo'), id = $('#sid').value.trim(), ph = $('#sph').value.trim(), p1 = $('#sp1').value.trim(), p2 = $('#sp2').value.trim();
      if (!id || !ph) return showErr('#serr', 'Enter your name or email and your phone number.');
      if (!/^\d{4}$/.test(p1)) return showErr('#serr', 'Your PIN must be exactly 4 digits.');
      if (p1 !== p2) return showErr('#serr', 'The two PINs do not match.');
      b.disabled = true; b.innerHTML = '<span class="spin"></span>';
      api({ action: 'setPin', id: id, phone: ph, pin: p1, pin2: p2 }).then(function (r) {
        b.disabled = false; b.textContent = 'Create PIN';
        if (!r.ok) return showErr('#serr', r.error);
        openSheet('<div class="success"><div class="tick">' + I.check + '</div><h3>PIN created</h3><p class="muted">Welcome to Nexpede Rider, ' + esc(r.name) +
          '. Next time, sign in with your name or email and this PIN.</p><div class="acts-col"><button class="btn btn-primary btn-block" id="cont">Continue</button></div></div>', { lock: true });
        rememberPin(r.name, p1);
        $('#cont').onclick = function () { closeSheet(); startSession(r); };
      }).catch(function () { b.disabled = false; b.textContent = 'Create PIN'; showErr('#serr', 'No connection. Check your data or Wi-Fi and try again.'); });
    };
  }
  function showErr(sel, msg) { var e = $(sel); e.textContent = msg; e.classList.remove('hide'); }
  function startSession(r, keepRoute) {
    S.token = r.token; S.name = r.name; ls('token', r.token); ls('name', r.name); touch();
    if (!keepRoute) { S.route = 'overview'; location.hash = '#overview'; }
    renderShell(); refresh(); flush();
  }

  // ---------------- data ----------------
  function refresh(quiet) {
    if (!S.token) return;
    if (!S.data && !quiet) { $('#view') && ($('#view').innerHTML = '<div class="loading"><div class="spin"></div>Loading your parcels…</div>'); }
    S.loading = true; syncChip();
    return api({ action: 'data', token: S.token }).then(function (r) {
      S.loading = false;
      if (!r.ok) { if (r.expired) return onExpired(); toast(r.error || 'Could not load your parcels', true); return; }
      S.data = r; applyQueueToData(); ls('data', { name: S.name, at: Date.now(), d: r });
      renderShell(); renderView();
    }).catch(function () { S.loading = false; syncChip(); if (!S.data) { var c = ls('data'); if (c && c.name === S.name) { S.data = c.d; applyQueueToData(); renderShell(); renderView(); toast('Offline: showing your last saved list', true); } else { $('#view').innerHTML = '<div class="empty"><b>No connection</b>Check your data or Wi-Fi, then pull to refresh or tap Retry.<div style="margin-top:12px"><button class="btn btn-navy btn-sm" id="retry">Retry</button></div></div>'; $('#retry').onclick = function () { refresh(); }; } } });
  }
  function applyQueueToData() {
    if (!S.data) return;
    var map = {}; S.data.parcels.forEach(function (p) { map[p.b] = p; });
    myQueue().forEach(function (q) {
      var p = map[q.barcode]; if (!p) return;
      p.queued = true;
      if (q.action === 'out') p.st = 'Out for Delivery';
      if (q.action === 'delivered') { p.st = 'Delivered'; p.del = 'Waiting to send'; p.delTs = Date.parse(q.when) || Date.now(); }
      if (q.action === 'failed') { p.st = 'Failed'; p.fr = q.reason; }
      if (q.action === 'details') { p.nm = q.name; p.ph = q.phone; p.ad = q.address; p.ci = q.city; p.pend = false; }
    });
  }
  function parcels() { return S.data ? S.data.parcels : []; }
  function openParcels() { return parcels().filter(function (p) { return OPEN[p.st] && p.st !== 'Delivered'; }); }

  // stops: open parcels grouped by customer, numbered in run order
  function buildStops(list) {
    var groups = {}, order = [];
    list.forEach(function (p) { var k = custKey(p); if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(p); });
    var rank = { 'Out for Delivery': 0, 'Assigned': 1, '': 1, 'Rescheduled': 2, 'Failed': 3 };
    var stops = order.map(function (k) {
      var ps = groups[k];
      ps.sort(function (a, b) { return (a.dueTs || 9e15) - (b.dueTs || 9e15); });
      var r = Math.min.apply(null, ps.map(function (p) { return rank[p.st] == null ? 1 : rank[p.st]; }));
      return { key: k, ps: ps, need: ps.length === 1 && !!ps[0].pend, rank: r, due: Math.min.apply(null, ps.map(function (p) { return p.dueTs || 9e15; })), city: (ps[0].ci || '').toLowerCase() };
    });
    stops.sort(function (a, b) { return (a.need - b.need) || a.rank - b.rank || a.due - b.due || (a.city < b.city ? -1 : a.city > b.city ? 1 : 0); });
    stops.forEach(function (s, i) { s.no = i + 1; });
    return stops;
  }
  function matches(p, q) {
    if (!q) return true; q = q.toLowerCase();
    return [p.nm, p.ph, p.b, p.ad, p.ci, p.it].join(' ').toLowerCase().indexOf(q) > -1 || digits(p.ph).indexOf(digits(q) || '#') > -1;
  }

  // ---------------- queue / sync ----------------
  function enqueue(items) {
    items.forEach(function (it) { it.id = uid(); it.rider = S.name; it.when = it.when || new Date().toISOString(); S.queue.push(it); });
    saveQ(); applyQueueToData(); renderShell(); renderView(); flush();
  }
  function flush() {
    if (S.syncing || !S.token) return;
    var mine = myQueue(); if (!mine.length) { syncChip(); return; }
    if (!navigator.onLine) { syncChip(); return; }
    S.syncing = true; syncChip();
    var batch = [], size = 0;
    for (var i = 0; i < mine.length; i++) { var s = (mine[i].photo || '').length; if (batch.length && (size + s > 3500000 || batch.length >= 25)) break; batch.push(mine[i]); size += s; }
    api({ action: 'update', token: S.token, items: batch }, 90000).then(function (r) {
      S.syncing = false;
      if (!r.ok) { if (r.expired) { syncChip(); return onExpired(); } toast(r.error || 'Could not send updates', true); syncChip(); return; }
      var done = {}, errs = [];
      r.results.forEach(function (x) { done[x.id] = true; if (!x.ok) errs.push(x.barcode + ': ' + x.error); });
      S.queue = S.queue.filter(function (q) { return !done[q.id]; }); saveQ();
      if (errs.length) toast(errs[0] + (errs.length > 1 ? ' (+' + (errs.length - 1) + ' more)' : ''), true);
      else toast(r.results.length === 1 ? 'Saved' : r.results.length + ' updates saved');
      if (myQueue().length) flush(); else refresh(true);
      syncChip();
    }).catch(function () { S.syncing = false; syncChip(); setTimeout(flush, 15000); });
  }
  window.addEventListener('online', function () { S.online = true; syncChip(); flush(); });
  window.addEventListener('offline', function () { S.online = false; syncChip(); });
  setInterval(function () { if (S.token && myQueue().length) flush(); }, 30000);
  setInterval(function () { if (S.token && !document.hidden && !myQueue().length) refresh(true); }, 120000);

  function syncChip() {
    var c = $('#sync'); if (!c) return;
    var n = myQueue().length;
    c.className = 'sync' + (!navigator.onLine ? ' off' : (n || S.syncing) ? ' wait' : '');
    c.innerHTML = '<i></i>' + (!navigator.onLine ? (n ? n + ' waiting · offline' : 'Offline') : S.syncing ? 'Sending…' : n ? n + ' waiting' : S.loading ? 'Updating…' : 'Up to date');
  }

  // ---------------- shell ----------------
  var NAV = [
    ['overview', 'Overview', I.home], ['jobs', 'My jobs', I.box], ['bulk', 'Deliver many', I.layers], ['done', 'Completed', I.check],
    ['history', 'History', I.clock], ['customers', 'Customers', I.users], ['earnings', 'Earnings & payments', I.wallet], ['profile', 'Profile', I.user]
  ];
  var TITLES = { overview: 'Overview', jobs: 'My jobs', bulk: 'Deliver many', done: 'Completed', history: 'History', customers: 'Customers', earnings: 'Earnings & payments', profile: 'Profile' };
  function renderShell() {
    if (!S.token) return;
    var prof = S.data ? S.data.profile : { name: S.name, hub: '' };
    var openN = openParcels().length;
    if (!$('.shell')) {
      $('#root').innerHTML = '<div class="shell"><aside class="side" id="side" aria-label="Menu"><div class="side-head"><img src="logo-white.svg" alt="Nexpede Express"><button class="iconbtn close" id="sclose" aria-label="Close menu">' + I.close + '</button></div>' +
        '<div class="me" id="me"></div><nav class="nav" id="nav"></nav><div class="side-foot" id="sfoot"></div></aside>' +
        '<header class="top"><button class="iconbtn menu" id="sopen" aria-label="Open menu">' + I.menu + '</button><h2 id="title"></h2><button class="sync" id="sync" aria-label="Sync status"></button></header>' +
        '<main class="main" id="view"></main><div id="bulkbar"></div></div>';
      $('#sopen').onclick = function () { $('#side').classList.add('open'); };
      $('#sclose').onclick = closeSide;
      $('#side').addEventListener('click', function (e) { if (e.target === $('#side')) closeSide(); });
      $('#sync').onclick = function () { if (myQueue().length) flush(); else refresh(); };
      document.addEventListener('click', function (e) { var s = $('#side'); if (s && s.classList.contains('open') && !s.contains(e.target) && e.target.closest && !e.target.closest('#sopen')) closeSide(); });
    }
    $('#me').innerHTML = '<div class="avatar">' + esc(initials(prof.name)) + '</div><div><b>' + esc(prof.name) + '</b><span>' + esc(prof.hub ? prof.hub + ' hub' : 'Rider') + '</span></div>';
    $('#nav').innerHTML = NAV.map(function (n) {
      var cnt = n[0] === 'jobs' && openN ? '<span class="count">' + openN + '</span>' : '';
      return '<a href="#' + n[0] + '"' + (S.route === n[0] ? ' aria-current="page"' : '') + '>' + n[2] + '<span>' + n[1] + '</span>' + cnt + '</a>';
    }).join('') + '<hr>' + (S.installEvt ? '<a href="#" id="inst">' + I.dl + '<span>Install app</span></a>' : '') + '<a href="#" id="sout">' + I.out + '<span>Sign out</span></a>';
    $('#sout').onclick = function (e) { e.preventDefault(); confirmSignOut(); };
    if ($('#inst')) $('#inst').onclick = function (e) { e.preventDefault(); doInstall(); };
    $('#sfoot').textContent = '© ' + new Date().getFullYear() + ' Nexpede Express';
    $('#title').textContent = TITLES[S.route] || 'Nexpede Rider';
    syncChip();
  }
  function closeSide() { var s = $('#side'); if (s) s.classList.remove('open'); }
  function confirmSignOut() {
    var n = myQueue().length;
    openSheet('<h3>Sign out?</h3><p class="muted">' + (n ? n + ' update(s) have not been sent yet. They stay on this phone and send after you sign in again.' : 'You will need your PIN to sign in again.') + '</p><div class="acts-2"><button class="btn btn-ghost" id="no">Cancel</button><button class="btn btn-navy" id="yes">Sign out</button></div>');
    $('#no').onclick = closeSheet; $('#yes').onclick = function () { closeSheet(); signOut(); };
  }

  // ---------------- router ----------------
  function route() {
    var r = (location.hash || '#overview').slice(1);
    if (!TITLES[r]) r = 'overview';
    if (r !== S.route) { S.filter = ''; S.chip = 'all'; }
    S.route = r; S.select = r === 'bulk'; if (!S.select) S.sel = {};
    closeSide(); if (S.token) { renderShell(); renderView(); window.scrollTo(0, 0); }
  }
  window.addEventListener('hashchange', route);

  function renderView() {
    var v = $('#view'); if (!v || !S.token) return;
    if (!S.data) { v.innerHTML = '<div class="loading"><div class="spin"></div>Loading your parcels…</div>'; renderBulkBar(); return; }
    var f = { overview: vOverview, jobs: vJobs, bulk: vJobs, done: vDone, history: vHistory, customers: vCustomers, earnings: vEarnings, profile: vProfile }[S.route];
    v.innerHTML = f();
    bindView();
    renderBulkBar();
  }

  // ---------------- views ----------------
  function vOverview() {
    var d = S.data, s = d.summary, op = openParcels(), stops = buildStops(op);
    var todayTotal = s.today + op.length, pct = todayTotal ? Math.round(s.today / todayTotal * 100) : 0;
    var first = (d.profile.name || '').split(' ')[0];
    var next = stops.filter(function (x) { return !x.need; })[0];
    var h = '<h1 class="h1">' + greet() + ', ' + esc(first) + '</h1><p class="sub">' + new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) + (d.profile.hub ? ' · ' + esc(d.profile.hub) + ' hub' : '') + '</p>';
    h += '<section class="run"><div class="run-top"><div><div class="run-label">Delivered today</div><div class="run-big num">' + s.today + ' <small>of ' + todayTotal + '</small></div></div>' +
      '<a class="btn btn-primary btn-sm" href="#jobs">Open my jobs</a></div><div class="bar"><i style="width:' + pct + '%"></i></div>' +
      (next ? '<a class="run-next" href="#jobs" style="color:#fff;text-decoration:none"><span class="stopno num">' + next.no + '</span><span><b>Next: ' + esc(next.ps[0].nm || 'Customer') + '</b><span>' + esc(next.ps[0].ci || '') + ' · ' + next.ps.length + ' parcel' + (next.ps.length > 1 ? 's' : '') + '</span></span></a>'
        : '<div class="run-label">No open parcels right now.</div>') + '</section>';
    h += '<div class="sec"><h3>Your parcels</h3></div><div class="tiles">' +
      tile(s.assigned, 'To deliver', '#jobs') + tile(s.out, 'Out for delivery', '#jobs') + tile(s.failed, 'To retry', '#jobs') + tile(s.month, 'Delivered this month', '#done') + '</div>';
    h += '<div class="sec"><h3>How you are doing</h3></div><div class="tiles">' +
      tile(s.delivered, 'Delivered in total', '#done') + tile(s.onTimePct == null ? '–' : s.onTimePct + '%', 'On time', '#done') + tile(hrs(s.avgHours), 'Average delivery time', '#done') + tile(stops.length, 'Stops left', '#jobs') + '</div>';
    h += '<div class="sec"><h3>Your money</h3><a href="#earnings">See details</a></div><div class="money">' +
      mrow('Owed to you now', s.balance, true) + mrow('Approved earnings', s.approved) + mrow('Waiting for POD approval', s.awaiting) + mrow('Paid to you so far', s.paid) + '</div>';
    if (s.pendingDetails) h += '<p class="small muted" style="margin-top:10px">' + s.pendingDetails + ' parcel(s) have pending details. Open the parcel and tap "Add receiver details" if you have them from the waybill.</p>';
    var q = myQueue().length;
    if (q) h += '<div class="info" style="margin-top:14px">' + q + ' update(s) are waiting to send. They go through by themselves when you have network.</div>';
    return h;
  }
  function tile(v, l, href) { return '<a class="tile" href="' + href + '"><div class="v num">' + esc(v) + '</div><div class="l">' + esc(l) + '</div></a>'; }
  function mrow(l, v, hero) { return '<div class="money-row' + (hero ? ' hero' : '') + '"><span>' + esc(l) + '</span><span class="v num">' + naira(v) + '</span></div>'; }

  function vJobs() {
    var op = openParcels();
    var chips = [['all', 'All', op.length], ['Assigned', 'To deliver', 0], ['Out for Delivery', 'Out for delivery', 0], ['Failed', 'To retry', 0]];
    op.forEach(function (p) { var k = p.st === 'Rescheduled' ? 'Failed' : (p.st || 'Assigned'); chips.forEach(function (c) { if (c[0] === k) c[2]++; }); });
    var list = op.filter(function (p) {
      if (S.chip !== 'all') { var k = p.st === 'Rescheduled' ? 'Failed' : (p.st || 'Assigned'); if (k !== S.chip) return false; }
      return true;
    });
    var stops = buildStops(list).filter(function (s) { return !S.filter || s.ps.some(function (p) { return matches(p, S.filter); }); });
    var h = '';
    if (S.route === 'bulk') h += '<p class="sub" style="margin-top:0">Tick the parcels you have delivered (or are taking out), then use the buttons at the bottom. No photo is needed here; the office checks these at reconciliation.</p>';
    h += '<div class="toolbar"><label class="search">' + I.search + '<input id="q" type="search" placeholder="Search name, phone, barcode, area" value="' + esc(S.filter) + '" aria-label="Search parcels"></label>' +
      (S.route === 'jobs' ? '<a class="btn btn-ghost btn-sm" href="#bulk">Select</a>' : '<a class="btn btn-ghost btn-sm" href="#jobs">Done</a>') + '</div>';
    h += '<div class="chips">' + chips.map(function (c) { return '<button class="chip" data-chip="' + c[0] + '" aria-pressed="' + (S.chip === c[0]) + '">' + c[1] + ' (' + c[2] + ')</button>'; }).join('') + '</div>';
    if (S.route === 'bulk' && stops.length) h += '<div style="display:flex;gap:8px;margin:-4px 0 12px"><button class="btn btn-ghost btn-sm" id="selall">Select all shown</button><button class="btn btn-ghost btn-sm" id="selnone">Clear</button></div>';
    if (!stops.length) return h + '<div class="empty"><b>' + (op.length ? 'Nothing matches' : 'No parcels assigned to you') + '</b>' + (op.length ? 'Try another search or filter.' : 'When the office assigns parcels to you, they show up here.') + '</div>';
    var need = stops.filter(function (x) { return x.need; }), rest = stops.filter(function (x) { return !x.need; });
    h += rest.map(stopCard).join('');
    if (need.length) h += '<div class="sec"><h3>Waybill details needed (' + need.length + ')</h3></div><p class="small muted" style="margin:-6px 0 10px">Do these after your other deliveries.</p>' + need.map(stopCard).join('');
    return h;
  }
  function stopCard(s) {
    var p0 = s.ps[0], st = s.rank === 0 ? 'out' : s.rank === 3 ? 'fail' : '';
    var allSel = s.ps.every(function (p) { return S.sel[p.b]; });
    if (s.need) {
      var pn = s.ps[0], selN = !!S.sel[pn.b];
      return '<article class="stop need' + (S.select && selN ? ' sel' : '') + '" data-stop="' + esc(s.key) + '"><div class="stopno num" aria-label="Stop ' + s.no + '">' + s.no + '</div>' +
        '<div class="stop-h"><div style="min-width:0"><b>Details needed</b><div class="addr">Not on the list yet. Tap to add the receiver\'s details from the waybill.</div></div>' +
        (S.select ? '<button class="cbx' + (selN ? ' on' : '') + '" data-selstop="' + esc(s.key) + '" aria-label="Select this parcel"></button>' : '') + '</div>' +
        (S.select ? '' : '<div class="stop-acts"><button class="pill" data-adddet="' + esc(pn.b) + '">' + I.pin + 'Add details</button></div>') + '<div class="parcels">' +
        '<button class="parcel" data-p="' + esc(pn.b) + '">' + (S.select ? '<span class="cbx' + (selN ? ' on' : '') + '"></span>' : '<span class="pn num">#' + s.no + '</span>') +
        '<span class="pmain"><span class="code">' + esc(pn.b) + '</span><span class="what">' + esc(pn.it || 'Parcel') + (pn.due ? ' · due ' + esc(pn.due) : '') + '</span>' +
        '<span class="ptags">' + statusTag(pn.st) + (pn.queued ? ' <span class="tag t-sync">Waiting to send</span>' : '') + ' <span class="tag t-need">Pending details</span></span></span>' + (S.select ? '' : '<span class="chev">' + I.chev + '</span>') + '</button></div></article>';
    }
    var h = '<article class="stop ' + st + (s.ps.length > 1 ? ' many' : '') + (S.select && allSel ? ' sel' : '') + '" data-stop="' + esc(s.key) + '"><div class="stopno num" aria-label="Stop ' + s.no + '">' + s.no + '</div>' +
      '<div class="stop-h"><div style="min-width:0"><b>' + esc(p0.nm || 'Customer') + '</b><div class="addr">' + esc(p0.ad) + (p0.ci ? ', ' + esc(p0.ci) : '') + '</div>' +
      (s.ps.length > 1 ? '<span class="multi">' + s.ps.length + ' parcels for this customer: hand over together</span>' : '') + '</div>' +
      (S.select ? '<button class="cbx' + (allSel ? ' on' : '') + '" data-selstop="' + esc(s.key) + '" aria-label="Select all for this customer"></button>' : '') + '</div>' +
      '<div class="stop-acts">' + (p0.ph ? '<a class="pill" href="tel:' + esc(telLink(p0.ph)) + '">' + I.phone + 'Call</a><a class="pill" href="' + waLink(p0.ph) + '" target="_blank" rel="noopener">' + I.chat + 'WhatsApp</a>' : '') +
      '<a class="pill" href="' + mapLink(p0.ad, p0.ci) + '" target="_blank" rel="noopener">' + I.pin + 'Map</a>' +
      (!S.select && s.ps.length > 1 ? '<button class="pill" data-delall="' + esc(s.key) + '">' + I.check + 'Deliver all ' + s.ps.length + '</button>' : '') + '</div><div class="parcels">';
    s.ps.forEach(function (p, i) {
      var lbl = s.ps.length > 1 ? s.no + '.' + (i + 1) : '#' + s.no;
      h += '<button class="parcel" data-p="' + esc(p.b) + '">' + (S.select ? '<span class="cbx' + (S.sel[p.b] ? ' on' : '') + '"></span>' : '<span class="pn num">' + lbl + '</span>') +
        '<span class="pmain"><span class="code">' + esc(p.b) + '</span><span class="what">' + esc(p.it || 'Parcel') + (p.due ? ' · due ' + esc(p.due) : '') + '</span>' +
        '<span class="ptags">' + statusTag(p.st) + (p.queued ? ' <span class="tag t-sync">Waiting to send</span>' : '') + (p.pend ? ' <span class="tag t-wait">Pending details</span>' : '') + '</span></span>' + (S.select ? '' : '<span class="chev">' + I.chev + '</span>') + '</button>';
    });
    return h + '</div></article>';
  }

  function vDone() {
    var list = parcels().filter(function (p) { return p.st === 'Delivered' && matches(p, S.filter); }).sort(function (a, b) { return (b.delTs || 0) - (a.delTs || 0); });
    var h = '<div class="toolbar"><label class="search">' + I.search + '<input id="q" type="search" placeholder="Search name, phone, barcode" value="' + esc(S.filter) + '" aria-label="Search"></label></div>';
    if (!list.length) return h + '<div class="empty"><b>No deliveries yet</b>Parcels you deliver will be listed here with what you earned.</div>';
    return h + '<div class="list">' + list.map(function (p, i) {
      return '<button class="row" data-p="' + esc(p.b) + '"><span class="rn num">' + (list.length - i) + '</span><span class="rm"><b>' + esc(p.nm || p.b) + '</b><span>' + esc(p.b) + ' · ' + esc(p.del || '') + '</span></span><span class="rv"><b class="num">' + naira(p.pay) + (p.pend ? '*' : '') + '</b>' + payTag(p.ps) + '</span></button>';
    }).join('') + '</div>' + (list.some(function (p) { return p.pend; }) ? '<p class="small muted">* Pending details</p>' : '');
  }

  function vHistory() {
    var chips = [['all', 'All'], ['Delivered', 'Delivered'], ['open', 'Open'], ['Failed', 'Failed'], ['Returned to Office', 'Returned']];
    var list = parcels().filter(function (p) {
      if (S.chip === 'open' && !(OPEN[p.st] && p.st !== 'Delivered' && p.st !== 'Failed')) return false;
      if (S.chip !== 'all' && S.chip !== 'open' && p.st !== S.chip) return false;
      return matches(p, S.filter);
    }).sort(function (a, b) { return Math.max(b.chgTs || 0, b.delTs || 0, b.asgTs || 0) - Math.max(a.chgTs || 0, a.delTs || 0, a.asgTs || 0); });
    var h = '<div class="toolbar"><label class="search">' + I.search + '<input id="q" type="search" placeholder="Search name, phone, barcode" value="' + esc(S.filter) + '" aria-label="Search"></label></div>';
    h += '<div class="chips">' + chips.map(function (c) { return '<button class="chip" data-chip="' + c[0] + '" aria-pressed="' + (S.chip === c[0]) + '">' + c[1] + '</button>'; }).join('') + '</div>';
    if (!list.length) return h + '<div class="empty"><b>Nothing here</b>Your parcel history shows up here.</div>';
    return h + '<div class="list">' + list.map(function (p, i) {
      return '<button class="row" data-p="' + esc(p.b) + '"><span class="rn num">' + (i + 1) + '</span><span class="rm"><b>' + esc(p.nm || p.b) + '</b><span>' + esc(p.b) + ' · ' + esc(p.ci || '') + '</span></span><span class="rv">' + statusTag(p.st) + '<span class="small muted" style="display:block;margin-top:3px">' + esc(p.del || p.chg || p.asg || '') + '</span></span></button>';
    }).join('') + '</div>';
  }

  function vCustomers() {
    var groups = {}, order = [];
    parcels().forEach(function (p) { var k = custKey(p); if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(p); });
    var list = order.map(function (k) { return { k: k, ps: groups[k] }; }).filter(function (g) { return g.ps.some(function (p) { return matches(p, S.filter); }); });
    list.sort(function (a, b) {
      var oa = a.ps.filter(function (p) { return OPEN[p.st] && p.st !== 'Delivered'; }).length, ob = b.ps.filter(function (p) { return OPEN[p.st] && p.st !== 'Delivered'; }).length;
      return ob - oa || String(a.ps[0].nm).localeCompare(String(b.ps[0].nm));
    });
    var h = '<div class="toolbar"><label class="search">' + I.search + '<input id="q" type="search" placeholder="Search customer name or phone" value="' + esc(S.filter) + '" aria-label="Search customers"></label></div>';
    if (!list.length) return h + '<div class="empty"><b>No customers found</b>Try another name or phone number.</div>';
    return h + '<div class="list">' + list.map(function (g, i) {
      var p = g.ps[0], open = g.ps.filter(function (x) { return OPEN[x.st] && x.st !== 'Delivered'; }).length, done = g.ps.filter(function (x) { return x.st === 'Delivered'; }).length;
      return '<button class="row" data-cust="' + esc(g.k) + '"><span class="rn num">' + (i + 1) + '</span><span class="rm"><b>' + esc(p.nm || 'Customer') + '</b><span>' + esc(p.ph || '') + ' · ' + esc(p.ci || '') + '</span></span><span class="rv">' +
        (open ? '<span class="tag t-out">' + open + ' to deliver</span>' : '') + (done ? '<span class="small muted" style="display:block;margin-top:3px">' + done + ' delivered</span>' : '') + '</span></button>';
    }).join('') + '</div>';
  }

  function vEarnings() {
    var d = S.data, s = d.summary;
    var paidList = parcels().filter(function (p) { return p.st === 'Delivered' || p.ps === 'Return (50%)'; }).sort(function (a, b) { return (b.delTs || b.chgTs || 0) - (a.delTs || a.chgTs || 0); });
    var h = '<div class="money">' + mrow('Owed to you now', s.balance, true) + mrow('Approved earnings', s.approved) + mrow('Waiting for POD approval', s.awaiting) + mrow('Paid to you so far', s.paid) + '</div>' +
      '<p class="small muted" style="margin:10px 2px 0">You earn for a delivery once the office approves its proof of delivery. Returns done properly pay half.</p>';
    h += '<div class="sec"><h3>Payment history</h3></div>';
    h += d.payments.length ? '<div class="list">' + d.payments.map(function (x, i) {
      return '<div class="row"><span class="rn num">' + (d.payments.length - i) + '</span><span class="rm"><b>Paid ' + esc(x.paidOn) + '</b><span>' + esc([x.covers ? 'Covers deliveries up to ' + x.covers : '', x.ref, x.note].filter(Boolean).join(' · ')) + '</span></span><span class="rv"><b class="num">' + naira(x.amount) + '</b></span></div>';
    }).join('') + '</div>' : '<div class="empty"><b>No payments yet</b>When the office pays you, each payment is listed here.</div>';
    h += '<div class="sec"><h3>Earnings by parcel</h3></div>';
    h += paidList.length ? '<div class="list">' + paidList.map(function (p, i) {
      return '<button class="row" data-p="' + esc(p.b) + '"><span class="rn num">' + (paidList.length - i) + '</span><span class="rm"><b>' + esc(p.b) + '</b><span>' + esc(p.nm || '') + ' · ' + esc(p.ar && p.ar !== 'Standard' ? p.ar : (p.ci || '')) + ' · ' + esc(p.pd || p.del || '') + '</span></span><span class="rv"><b class="num">' + naira(p.pay) + (p.pend ? '*' : '') + '</b>' + payTag(p.ps) + '</span></button>';
    }).join('') + '</div>' : '<div class="empty"><b>Nothing earned yet</b>Delivered parcels and their pay show up here.</div>';
    return h;
  }

  function vProfile() {
    var d = S.data, p = d.profile, s = d.summary;
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    var h = '<div class="prof"><div class="avatar">' + esc(initials(p.name)) + '</div><div><b>' + esc(p.name) + '</b><span class="muted">' + esc(p.hub ? p.hub + ' hub rider' : 'Rider') + '</span></div></div>';
    h += '<div class="card" style="margin-top:12px"><dl class="kv" style="margin:0"><dt>Phone</dt><dd>' + esc(p.phone || '–') + '</dd><dt>Email</dt><dd>' + esc(p.email || '–') + '</dd><dt>Hub</dt><dd>' + esc(p.hub || '–') + '</dd><dt>Last sign-in</dt><dd>' + esc(p.lastSignIn || '–') + '</dd>' +
      '<dt>Delivered</dt><dd>' + s.delivered + '</dd><dt>On time</dt><dd>' + (s.onTimePct == null ? '–' : s.onTimePct + '%') + '</dd><dt>Avg. delivery</dt><dd>' + hrs(s.avgHours) + '</dd></dl>' +
      '<p class="small muted" style="margin:10px 0 0">To change your phone or email, ask the office.</p></div>';
    h += '<div class="sec"><h3>Change PIN</h3></div><div class="card"><div class="err hide" id="perr"></div><form id="pf" novalidate>' +
      '<div class="field"><label for="po">Current PIN</label><input class="input pin" id="po" type="password" inputmode="numeric" maxlength="4" autocomplete="current-password"></div>' +
      '<div class="field"><label for="p1">New PIN</label><input class="input pin" id="p1" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password"></div>' +
      '<div class="field"><label for="p2">New PIN again</label><input class="input pin" id="p2" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password"></div>' +
      '<button class="btn btn-navy btn-block" id="pgo" type="submit">Change PIN</button></form></div>';
    if (!standalone) {
      h += '<div class="sec"><h3>Put the app on your home screen</h3></div><div class="card">' +
        (S.installEvt ? '<p style="margin-top:0">Install Nexpede Rider so it opens like an app, with the orange N icon.</p><button class="btn btn-primary btn-block" id="inst2">Install app</button>'
          : ios ? '<p style="margin:0">On iPhone: open this page in <b>Safari</b>, tap the <b>Share</b> button, then <b>Add to Home Screen</b>.</p>'
            : '<p style="margin:0">In Chrome: tap the <b>⋮</b> menu, then <b>Add to Home screen</b> or <b>Install app</b>.</p>') + '</div>';
    }
    h += '<div class="sec"></div><button class="btn btn-ghost btn-block" id="sout2">Sign out</button><p class="small muted" style="text-align:center">© ' + new Date().getFullYear() + ' Nexpede Express · Every parcel, every door</p>';
    return h;
  }

  // ---------------- view events ----------------
  function bindView() {
    var q = $('#q');
    if (q) {
      q.addEventListener('input', function () {
        S.filter = q.value; var pos = q.selectionStart; renderView(); var n = $('#q'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { } }
      });
    }
    $$('[data-chip]').forEach(function (b) { b.onclick = function () { S.chip = b.getAttribute('data-chip'); renderView(); }; });
    $$('[data-p]').forEach(function (b) {
      b.onclick = function () {
        var code = b.getAttribute('data-p');
        if (S.select) { S.sel[code] = !S.sel[code]; if (!S.sel[code]) delete S.sel[code]; renderView(); return; }
        openParcel(code);
      };
    });
    $$('[data-selstop]').forEach(function (b) {
      b.onclick = function (e) {
        e.stopPropagation(); var k = b.getAttribute('data-selstop'), ps = openParcels().filter(function (p) { return custKey(p) === k; });
        var all = ps.every(function (p) { return S.sel[p.b]; }); ps.forEach(function (p) { if (all) delete S.sel[p.b]; else S.sel[p.b] = true; }); renderView();
      };
    });
    $$('[data-adddet]').forEach(function (b) { b.onclick = function () { var p = find(b.getAttribute('data-adddet')); if (p) detailsSheet(p); }; });
    $$('[data-delall]').forEach(function (b) {
      b.onclick = function () { var k = b.getAttribute('data-delall'); var ps = openParcels().filter(function (p) { return custKey(p) === k; }); deliverSheet(ps.map(function (p) { return p.b; }), false); };
    });
    $$('[data-cust]').forEach(function (b) { b.onclick = function () { custSheet(b.getAttribute('data-cust')); }; });
    if ($('#selall')) $('#selall').onclick = function () { $$('[data-p]').forEach(function (b) { S.sel[b.getAttribute('data-p')] = true; }); renderView(); };
    if ($('#selnone')) $('#selnone').onclick = function () { S.sel = {}; renderView(); };
    if ($('#pf')) $('#pf').onsubmit = changePin;
    if ($('#sout2')) $('#sout2').onclick = confirmSignOut;
    if ($('#inst2')) $('#inst2').onclick = doInstall;
  }

  function renderBulkBar() {
    var bb = $('#bulkbar'); if (!bb) return;
    var n = Object.keys(S.sel).length;
    if (!S.select) { bb.innerHTML = ''; document.body.classList.remove('has-bulk'); return; }
    document.body.classList.add('has-bulk');
    bb.innerHTML = '<div class="bulkbar"><div class="bulkbar-in"><div class="cnt"><span>' + n + ' parcel' + (n === 1 ? '' : 's') + ' selected</span>' + (n ? '<button class="linkbtn" id="bclr" style="padding:0">Clear</button>' : '') + '</div>' +
      '<div class="acts"><button class="btn btn-ghost" id="bout"' + (n ? '' : ' disabled') + '>' + I.bike + 'Out for delivery</button><button class="btn btn-primary" id="bdel"' + (n ? '' : ' disabled') + '>' + I.check + 'Delivered</button></div></div></div>';
    if ($('#bclr')) $('#bclr').onclick = function () { S.sel = {}; renderView(); };
    $('#bout').onclick = function () { var codes = Object.keys(S.sel); enqueue(codes.map(function (c) { return { barcode: c, action: 'out', bulk: true }; })); S.sel = {}; renderView(); };
    $('#bdel').onclick = function () { deliverSheet(Object.keys(S.sel), true); };
  }

  // ---------------- sheets ----------------
  var sheetOpts = {};
  function openSheet(html, o) {
    sheetOpts = o || {};
    closeSheet(true);
    var d = document.createElement('div'); d.className = 'scrim'; d.id = 'scrim';
    d.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>' + html + '</div>';
    d.addEventListener('click', function (e) { if (e.target === d && !sheetOpts.lock) closeSheet(); });
    document.body.appendChild(d);
    var f = d.querySelector('button, input, a'); if (f && !sheetOpts.noFocus) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) { } }, 30);
  }
  function closeSheet() { var s = $('#scrim'); if (s) s.remove(); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheetOpts.lock) closeSheet(); });

  function find(code) { var r = null; parcels().forEach(function (p) { if (p.b === code) r = p; }); return r; }
  function openParcel(code) {
    var p = find(code); if (!p) return;
    var open = OPEN[p.st] && p.st !== 'Delivered';
    var h = '<h3 class="num">' + esc(p.b) + '</h3><div>' + statusTag(p.st) + ' ' + (p.queued ? '<span class="tag t-sync">Waiting to send</span> ' : '') + (p.pend ? '<span class="tag t-wait">Pending details</span>' : '') + '</div>' +
      '<dl class="kv"><dt>Customer</dt><dd>' + esc(p.nm || '–') + '</dd><dt>Phone</dt><dd>' + esc(p.ph || '–') + '</dd><dt>Address</dt><dd>' + esc(p.ad || '–') + '</dd><dt>Area</dt><dd>' + esc(p.ci || '–') + '</dd>' +
      '<dt>Item</dt><dd>' + esc(p.it || '–') + '</dd>' + (p.due ? '<dt>Due by</dt><dd>' + esc(p.due) + '</dd>' : '') + (p.del ? '<dt>Delivered</dt><dd>' + esc(p.del) + '</dd>' : '') +
      (p.fr ? '<dt>Failed reason</dt><dd>' + esc(p.fr) + (p.a1 ? ' (1st try ' + esc(p.a1) + (p.a2 ? ', 2nd ' + esc(p.a2) : '') + ')' : '') + '</dd>' : '') +
      '<dt>Your pay</dt><dd>' + naira(p.pay) + (p.pend ? ' (pending)' : '') + ' ' + payTag(p.ps) + '</dd></dl>' +
      '<div class="stop-acts" style="padding:0">' + (p.ph ? '<a class="pill" href="tel:' + esc(telLink(p.ph)) + '">' + I.phone + 'Call</a><a class="pill" href="' + waLink(p.ph) + '" target="_blank" rel="noopener">' + I.chat + 'WhatsApp</a>' : '') + '<a class="pill" href="' + mapLink(p.ad, p.ci) + '" target="_blank" rel="noopener">' + I.pin + 'Map</a></div>';
    if (p.nd && !p.queued) h += '<div class="acts-col" style="margin-bottom:0"><button class="btn btn-ghost btn-block" id="adet">' + I.pin + (p.pend ? 'Add receiver details' : 'Edit receiver details') + '</button></div>';
    if (open && !p.queued) {
      h += '<div class="acts-col">' + (p.st !== 'Out for Delivery' ? '<button class="btn btn-ghost btn-block" id="aout">' + I.bike + 'Out for delivery</button>' : '') +
        '<button class="btn btn-primary btn-block" id="adel">' + I.check + 'Delivered</button><button class="btn btn-bad btn-block" id="afail">' + I.x + 'Could not deliver</button></div>';
    } else h += '<div class="acts-col"><button class="btn btn-ghost btn-block" id="aclose">Close</button></div>';
    openSheet(h, { noFocus: true });
    if ($('#aout')) $('#aout').onclick = function () { closeSheet(); enqueue([{ barcode: p.b, action: 'out' }]); };
    if ($('#adel')) $('#adel').onclick = function () { deliverSheet([p.b], false); };
    if ($('#afail')) $('#afail').onclick = function () { failSheet(p.b); };
    if ($('#adet')) $('#adet').onclick = function () { detailsSheet(p); };
    if ($('#aclose')) $('#aclose').onclick = closeSheet;
  }

  function custSheet(k) {
    var ps = parcels().filter(function (p) { return custKey(p) === k; }); if (!ps.length) return;
    var p0 = ps[0], open = ps.filter(function (p) { return OPEN[p.st] && p.st !== 'Delivered'; });
    var h = '<h3>' + esc(p0.nm || 'Customer') + '</h3><p class="muted" style="margin:0">' + esc(p0.ph || '') + '<br>' + esc(p0.ad || '') + (p0.ci ? ', ' + esc(p0.ci) : '') + '</p>' +
      '<div class="stop-acts" style="padding:12px 0 0">' + (p0.ph ? '<a class="pill" href="tel:' + esc(telLink(p0.ph)) + '">' + I.phone + 'Call</a><a class="pill" href="' + waLink(p0.ph) + '" target="_blank" rel="noopener">' + I.chat + 'WhatsApp</a>' : '') + '<a class="pill" href="' + mapLink(p0.ad, p0.ci) + '" target="_blank" rel="noopener">' + I.pin + 'Map</a></div>' +
      '<div class="list" style="margin-top:14px">' + ps.map(function (p, i) { return '<button class="row" data-cp="' + esc(p.b) + '"><span class="rn num">' + (i + 1) + '</span><span class="rm"><b>' + esc(p.b) + '</b><span>' + esc(p.it || '') + '</span></span><span class="rv">' + statusTag(p.st) + '</span></button>'; }).join('') + '</div>' +
      (open.length > 1 && !open.some(function (p) { return p.queued; }) ? '<div class="acts-col"><button class="btn btn-primary btn-block" id="cdel">' + I.check + 'Deliver all ' + open.length + '</button></div>' : '');
    openSheet(h, { noFocus: true });
    $$('[data-cp]').forEach(function (b) { b.onclick = function () { openParcel(b.getAttribute('data-cp')); }; });
    if ($('#cdel')) $('#cdel').onclick = function () { deliverSheet(open.map(function (p) { return p.b; }), false); };
  }

  // Delivered: photo optional, location optional
  function deliverSheet(codes, bulk) {
    var photo = null, multi = codes.length > 1;
    var h = '<h3>' + (multi ? 'Mark ' + codes.length + ' parcels delivered' : 'Mark as delivered') + '</h3><p class="muted" style="margin:0 0 14px">' + esc(multi ? codes.join(', ') : codes[0]) + '</p>' +
      '<label class="opt"><input type="checkbox" id="dgps" checked><span><b>Add my location</b><span>Helps the office confirm the delivery. Turn off if location is not working.</span></span></label>' +
      (bulk ? '<div class="info">No photo needed when delivering many. The office checks these at reconciliation.</div>'
        : '<img class="photo-prev hide" id="dprev" alt="Proof of delivery photo"><input type="file" accept="image/*" capture="environment" id="dfile" class="hide">' +
        '<button class="opt" id="dphoto" type="button">' + I.cam.replace('<svg', '<svg style="width:26px;height:26px;flex:none;color:#0B1D51"') + '<span><b id="dphotol">Add a photo (optional)</b><span>Parcel with the customer or at the door.</span></span></button>') +
      '<div class="err hide" id="derr"></div><div class="acts-2" style="margin-top:6px"><button class="btn btn-ghost" id="dcancel">Cancel</button><button class="btn btn-primary" id="dok">' + I.check + 'Confirm</button></div>';
    openSheet(h, { noFocus: true });
    $('#dcancel').onclick = closeSheet;
    if ($('#dphoto')) {
      $('#dphoto').onclick = function () { $('#dfile').click(); };
      $('#dfile').onchange = function () {
        var f = this.files && this.files[0]; if (!f) return;
        $('#dphotol').textContent = 'Preparing photo…';
        compress(f).then(function (b64) {
          photo = b64; var im = $('#dprev'); im.src = 'data:image/jpeg;base64,' + b64; im.classList.remove('hide'); $('#dphotol').textContent = 'Change photo';
        }).catch(function () { photo = null; $('#dphotol').textContent = 'Add a photo (optional)'; showErr('#derr', 'That photo could not be used (phone memory is low). You can still confirm without a photo.'); });
      };
    }
    $('#dok').onclick = function () {
      var b = this; b.disabled = true; b.innerHTML = '<span class="spin"></span>';
      var useGps = $('#dgps').checked;
      (useGps ? getPos() : Promise.resolve(null)).then(function (pos) {
        var items = codes.map(function (c, i) { return { barcode: c, action: 'delivered', bulk: !!bulk, photo: i === 0 ? photo : null, lat: pos ? pos.lat : '', lng: pos ? pos.lng : '', acc: pos ? pos.acc : '' }; });
        closeSheet(); S.sel = {}; enqueue(items);
        if (useGps && !pos) toast('Saved without location (location was off or slow)');
      });
    };
  }

  // receiver details for a parcel not on the pre-alert: name, phone, address, area (the office's tier follows the area)
  function normPhone(x) {
    var d = digits(x);
    if (d.length === 13 && d.indexOf('234') === 0) d = '0' + d.slice(3);
    if (d.length === 10 && d.charAt(0) !== '0') d = '0' + d;
    return d;
  }
  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = [i]; } for (j = 1; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function areaKey(x) { return String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function closeAreas(c, cities) {
    var k = areaKey(c); if (!k) return [];
    return cities.map(function (x) {
      var a = areaKey(x), sc;
      if (a === k) sc = 0; else if (a.indexOf(k) === 0) sc = 1; else if ((' ' + a + ' ').indexOf(' ' + k + ' ') > -1) sc = 2; else if (a.indexOf(k) > -1) sc = 3;
      else sc = 4 + Math.min.apply(null, [lev(k, a), lev(k, a.slice(0, k.length + 1))].concat(a.split(' ').map(function (w) { return lev(k, w); })));
      return { x: x, sc: sc };
    }).filter(function (o) { return o.sc <= 4 + Math.max(2, Math.floor(k.length / 3)); }).sort(function (a, b) { return a.sc - b.sc || a.x.length - b.x.length; }).slice(0, 4).map(function (o) { return o.x; });
  }
  function detailsSheet(p) {
    var cities = (S.data && S.data.cities) || [], warned = '', unknownArea = false;
    var h = '<h3>Receiver details</h3><p class="muted" style="margin:0 0 12px">' + esc(p.b) + ': copy them from the waybill.</p>' +
      '<div class="field"><label for="xn">Receiver name</label><input class="input" id="xn" autocapitalize="words" placeholder="John Doe" value="' + esc(p.pend ? '' : p.nm || '') + '"></div>' +
      '<div class="field"><label for="xp">Phone number</label><input class="input" id="xp" type="tel" inputmode="tel" placeholder="08012345678" value="' + esc(p.pend ? '' : p.ph || '') + '"></div>' +
      '<div class="field"><label for="xa">Address</label><textarea class="input" id="xa" rows="2" style="resize:vertical" placeholder="9, Nexpede Street, off Allen Avenue">' + esc(p.pend ? '' : p.ad || '') + '</textarea></div>' +
      '<div class="field"><label for="xc">City / area</label><input class="input" id="xc" list="xcl" autocomplete="off" placeholder="Ikeja" value="' + esc(p.pend ? '' : p.ci || '') + '">' +
      '<datalist id="xcl">' + cities.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></div>' +
      '<div id="xsug"></div><div class="err hide" id="xerr"></div><div class="acts-2"><button class="btn btn-ghost" id="xcancel">Cancel</button><button class="btn btn-primary" id="xok">' + I.check + 'Save details</button></div>';
    openSheet(h, { noFocus: true });
    $('#xcancel').onclick = closeSheet;
    $('#xc').oninput = function () { unknownArea = false; $('#xsug').innerHTML = ''; };
    function save() {
      var n = $('#xn').value.trim().replace(/\s+/g, ' '), ph = normPhone($('#xp').value), a = $('#xa').value.trim(), c = $('#xc').value.trim();
      $('#xerr').classList.add('hide');
      if (!n || !$('#xp').value.trim() || !a || !c) return showErr('#xerr', 'Fill in all four: name, phone, address and area.');
      if (!/^0\d{10}$/.test(ph)) return showErr('#xerr', 'This phone number looks wrong. It should be 11 digits, like 08012345678.');
      var warn = [];
      if (/\d/.test(n)) warn.push('the name has numbers in it');
      if (a.length < 8 || !/[a-z]/i.test(a)) warn.push('the address looks too short');
      if (warn.length && warned !== warn.join()) { warned = warn.join(); return showErr('#xerr', 'Check: ' + warn.join(' and ') + '. If it is right, tap Save details again.'); }
      var exact = cities.filter(function (x) { return areaKey(x) === areaKey(c); })[0];
      if (exact) c = exact;
      else if (cities.length && !unknownArea) {
        var sug = closeAreas(c, cities);
        $('#xsug').innerHTML = '<div class="info" style="margin:0 0 10px">' + (sug.length ? 'Did you mean one of these? Tap it.' : 'We could not find "' + esc(c) + '".') +
          '<div class="chips" style="margin:8px 0 0">' + sug.map(function (x) { return '<button class="chip" type="button" data-sug="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') +
          '<button class="chip" type="button" id="xnone">My area is not on the list</button></div></div>';
        $$('[data-sug]').forEach(function (b) { b.onclick = function () { $('#xc').value = b.getAttribute('data-sug'); $('#xsug').innerHTML = ''; save(); }; });
        $('#xnone').onclick = function () { unknownArea = true; $('#xsug').innerHTML = ''; save(); };
        return;
      }
      closeSheet(); enqueue([{ barcode: p.b, action: 'details', name: n, phone: ph, address: a, city: c, newArea: !exact }]);
      if (!exact) toast('Saved. The office will check the area.');
    }
    $('#xok').onclick = save;
  }

  function failSheet(code) {
    var reason = '';
    var h = '<h3>Could not deliver</h3><p class="muted" style="margin:0">' + esc(code) + '</p><div class="reasons">' +
      REASONS.map(function (r) { return '<button class="reason" data-r="' + esc(r) + '" aria-pressed="false">' + esc(r) + '</button>'; }).join('') + '</div>' +
      '<div class="field"><label for="fnote">Note (optional)</label><input class="input" id="fnote" placeholder="e.g. Customer said come tomorrow"></div>' +
      '<label class="opt"><input type="checkbox" id="fgps" checked><span><b>Add my location</b><span>Shows the office you went there.</span></span></label>' +
      '<div class="err hide" id="ferr"></div><div class="acts-2"><button class="btn btn-ghost" id="fcancel">Cancel</button><button class="btn btn-navy" id="fok">Save</button></div>';
    openSheet(h, { noFocus: true });
    $$('[data-r]').forEach(function (b) { b.onclick = function () { reason = b.getAttribute('data-r'); $$('[data-r]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }; });
    $('#fcancel').onclick = closeSheet;
    $('#fok').onclick = function () {
      if (!reason) return showErr('#ferr', 'Pick a reason first.');
      var b = this, note = $('#fnote').value.trim(); b.disabled = true; b.innerHTML = '<span class="spin"></span>';
      ($('#fgps').checked ? getPos() : Promise.resolve(null)).then(function (pos) {
        closeSheet(); enqueue([{ barcode: code, action: 'failed', reason: reason, note: note, lat: pos ? pos.lat : '', lng: pos ? pos.lng : '', acc: pos ? pos.acc : '' }]);
      });
    };
  }

  function changePin(e) {
    e.preventDefault();
    var o = $('#po').value.trim(), p1 = $('#p1').value.trim(), p2 = $('#p2').value.trim(), b = $('#pgo');
    if (!/^\d{4}$/.test(p1)) return showErr('#perr', 'Your new PIN must be exactly 4 digits.');
    if (p1 !== p2) return showErr('#perr', 'The two new PINs do not match.');
    b.disabled = true;
    api({ action: 'changePin', token: S.token, old: o, pin: p1, pin2: p2 }).then(function (r) {
      b.disabled = false;
      if (!r.ok) { if (r.expired) return onExpired(); return showErr('#perr', r.error); }
      rememberPin(S.name, p1); $('#pf').reset(); $('#perr').classList.add('hide'); toast('PIN changed');
    }).catch(function () { b.disabled = false; showErr('#perr', 'No connection. Try again.'); });
  }

  // ---------------- device helpers ----------------
  function getPos() {
    return new Promise(function (res) {
      if (!navigator.geolocation) return res(null);
      var done = false, t = setTimeout(function () { if (!done) { done = true; res(null); } }, 12000);
      navigator.geolocation.getCurrentPosition(function (p) { if (done) return; done = true; clearTimeout(t); res({ lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6), acc: Math.round(p.coords.accuracy) }); },
        function () { if (done) return; done = true; clearTimeout(t); res(null); }, { enableHighAccuracy: true, timeout: 11000, maximumAge: 60000 });
    });
  }
  // Low-memory friendly: decode straight to a small bitmap, never hold the full camera image in a canvas
  function compress(file) {
    var MAX = 1024;
    function draw(src, w, h) {
      var s = Math.min(1, MAX / Math.max(w, h)), c = document.createElement('canvas');
      c.width = Math.round(w * s); c.height = Math.round(h * s);
      c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
      var out = c.toDataURL('image/jpeg', 0.6).split(',')[1]; c.width = c.height = 0; return out;
    }
    if (window.createImageBitmap) {
      return createImageBitmap(file, { resizeWidth: MAX, resizeQuality: 'medium' }).then(function (bm) {
        var out = draw(bm, bm.width, bm.height); if (bm.close) bm.close(); return out;
      }).catch(function () { return viaImg(); });
    }
    return viaImg();
    function viaImg() {
      return new Promise(function (res, rej) {
        var url = URL.createObjectURL(file), im = new Image();
        im.onload = function () { try { var out = draw(im, im.naturalWidth, im.naturalHeight); URL.revokeObjectURL(url); res(out); } catch (e) { URL.revokeObjectURL(url); rej(e); } };
        im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('bad image')); };
        im.src = url;
      });
    }
  }

  // ---------------- install (PWA) ----------------
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); S.installEvt = e; if (S.token) { renderShell(); if (S.route === 'profile') renderView(); } });
  function doInstall() { if (!S.installEvt) return; S.installEvt.prompt(); S.installEvt.userChoice.finally(function () { S.installEvt = null; renderShell(); if (S.route === 'profile') renderView(); }); }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(function () { });

  // ---------------- boot ----------------
  function boot() {
    if (S.token && Date.now() - (ls('last') || 0) > IDLE_MS) { if (canLock()) { var c0 = ls('data'); S.data = c0.d; applyQueueToData(); S.route = (location.hash || '#overview').slice(1); if (!TITLES[S.route]) S.route = 'overview'; return lockApp(); } S.token = null; ls('token', null); ls('data', null); renderLogin({ info: 'You were signed out after 15 minutes of inactivity. Sign in again to continue.' }); return; }
    if (!S.token) return renderLogin();
    var c = ls('data'); if (c && c.name === S.name) { S.data = c.d; applyQueueToData(); }
    S.route = (location.hash || '#overview').slice(1); if (!TITLES[S.route]) S.route = 'overview'; S.select = S.route === 'bulk';
    touch(); renderShell(); renderView(); refresh(true); flush();
  }
  window.NX = { S: S, render: renderView, flush: flush };
  boot();
})();
