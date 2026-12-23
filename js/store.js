/* JFam store: the event log on this device, the connection to the Sheet and the sync.
   The Sheet is the HQ Data sheet, reached through the same Apps Script web app as HQ and Worship.
   Everything lives in one tab, "jflog". Rows are never edited or removed, only added.
   A device that still holds the HQ secret code swaps it for JFam's own key (conn.own), which opens only "jflog". */
(function () {
  'use strict';
  var JF = window.JF, TAB = 'jflog';
  var K = { log: 'jf-log', pend: 'jf-pend', conn: 'jf-conn', me: 'jf-me', owner: 'jf-owner', unlock: 'jf-unlock', demo: 'jf-demo', seen: 'jf-seen' };
  var IDLE_MS = 10 * 6e4; // parent mode closes after 10 minutes without a tap
  var URL_RE = /^https:\/\/script\.google(usercontent)?\.com\//;
  var ST = window.ST = { log: [], pend: {}, conn: null, me: '', owner: '', demo: false, legacy: false, storeErr: '', sync: { state: 'idle', msg: '', at: 0 }, subs: [], seen: {} };
  ST.URL_RE = URL_RE;

  function get(k, def) { try { var v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } }
  function put(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); if (ST.storeErr) ST.storeErr = ''; return true; }
    catch (e) { ST.storeErr = 'This device is out of storage space, so new changes may not be kept. Syncing keeps them safe.'; return false; }
  }
  ST.get = get; ST.put = put;

  ST.load = function () {
    ST.conn = get(K.conn, null);
    ST.demo = !ST.conn && !!get(K.demo, false);
    var rows = get(ST.demo ? K.demo + '-log' : K.log, []) || [];
    ST.log = rows.map(JF.parseRow).filter(Boolean);
    ST.pend = get(K.pend, {}) || {};
    ST.me = get(K.me, '') || '';
    ST.owner = get(K.owner, '') || '';
    ST.seen = get(K.seen, {}) || {};
  };
  function saveLog() { put(ST.demo ? K.demo + '-log' : K.log, ST.log.map(JF.toRow)); if (!ST.demo) put(K.pend, ST.pend); }
  ST.saveSeen = function () { put(K.seen, ST.seen); };

  ST.on = function (fn) { ST.subs.push(fn); };
  // src is 'sync' when the change came from the network, so the screen can wait while someone is typing.
  function emit(src) { ST.subs.forEach(function (f) { try { f(src); } catch (e) { console.error(e); } }); }
  ST.emit = emit;

  /* ---------- writing ---------- */
  ST.add = function (k, d, by) {
    var e = { id: JF.uid('e'), ts: Date.now(), by: by || ST.me || '', k: k, d: d };
    ST.log.push(e);
    if (!ST.demo) ST.pend[e.id] = 1;
    saveLog(); emit(); soon();
    return e;
  };
  ST.rec = function (t, o) { var d = { t: t }; for (var k in o) if (k[0] !== '_') d[k] = o[k]; return ST.add('rec', d); };

  /* ---------- who is using this device ---------- */
  ST.setMe = function (id) { ST.me = id || ''; put(K.me, ST.me); emit(); };
  // The member this device belongs to. When set, the app opens straight to them.
  ST.setOwner = function (id) { ST.owner = id || ''; put(K.owner, ST.owner); emit(); };
  ST.unlocked = function (id) { var u = get(K.unlock, {}) || {}; return !!(u[id] && Date.now() - u[id] < IDLE_MS); };
  ST.unlock = function (id) { var u = get(K.unlock, {}) || {}; u[id] = Date.now(); put(K.unlock, u); };
  // Every tap keeps an open parent session alive; 10 idle minutes close it.
  ST.touch = function () {
    var u = get(K.unlock, null); if (!u) return;
    var now = Date.now(), changed = false;
    for (var id in u) { if (now - u[id] < IDLE_MS) { u[id] = now; changed = true; } }
    if (changed) put(K.unlock, u);
  };
  ST.lock = function () { put(K.unlock, {}); };
  ST.hashPin = function (mid, pin) {
    var txt = 'jfam|' + mid + '|' + pin;
    if (window.crypto && crypto.subtle && window.TextEncoder) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)).then(function (b) {
        return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      });
    }
    // Fallback for very old browsers: a simple non-cryptographic hash. Better than storing the PIN as is.
    var h = 5381; for (var i = 0; i < txt.length; i++) h = ((h << 5) + h + txt.charCodeAt(i)) | 0;
    return Promise.resolve('x' + (h >>> 0).toString(16));
  };

  /* ---------- connection ---------- */
  ST.connLink = function (me) {
    if (!ST.conn) return '';
    var o = { url: ST.conn.url, token: ST.conn.token }; if (ST.conn.own) o.own = 1; if (me) o.me = me;
    return location.origin + location.pathname + '#connect=' + encodeURIComponent(btoa(JSON.stringify(o)));
  };
  // Reads a connect link from the address. The address is always cleared afterwards.
  // Returns {} for nothing, {err} for a bad link, {ok} when applied, {ask: conn} when it points
  // to a different Sheet script than the one this device already uses (the screen asks first).
  ST.readHash = function () {
    var m = /[#&]connect=([^&]+)/.exec(location.hash || '');
    if (!m) return {};
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    var j;
    try { j = JSON.parse(atob(decodeURIComponent(m[1]))); }
    catch (e) { return { err: 'That connect link is damaged. Paste the address and code from HQ instead.' }; }
    if (!j || !j.url || !j.token) return { err: 'That connect link is incomplete. Paste the address and code from HQ instead.' };
    if (!URL_RE.test(String(j.url))) return { err: 'That connect link does not point to an Apps Script address, so it was ignored.' };
    var c = { url: String(j.url), token: String(j.token), me: j.me ? String(j.me) : '', own: j.own ? 1 : 0 };
    if (ST.conn && (ST.conn.url !== c.url || ST.conn.token !== c.token)) return { ask: c };
    ST.applyConn(c);
    return { ok: true };
  };
  ST.applyConn = function (c) {
    ST.setConn(c.url, c.token, true, c.own);
    if (c.me) { ST.owner = c.me; put(K.owner, ST.owner); ST.me = c.me; put(K.me, ST.me); }
  };
  ST.setConn = function (url, token, quiet, own) {
    url = String(url || '').trim(); token = String(token || '').trim();
    var same = ST.conn && ST.conn.url === url && ST.conn.token === token;
    if (!same) { ST.keyOld = false; keyTried = false; ST.legacy = false; }
    own = own || (same && ST.conn.own);
    ST.conn = own ? { url: url, token: token, own: 1 } : { url: url, token: token };
    put(K.conn, ST.conn);
    if (ST.demo) { ST.demo = false; ST.log = (get(K.log, []) || []).map(JF.parseRow).filter(Boolean); ST.pend = get(K.pend, {}) || {}; ST.me = ''; put(K.me, ''); }
    if (!quiet) emit();
  };
  ST.disconnect = function () {
    try { localStorage.removeItem(K.conn); } catch (e) {}
    ST.conn = null; ST.sync = { state: 'idle', msg: '', at: 0 }; ST.keyOld = false; keyTried = false; emit();
  };
  ST.startDemo = function (rows) {
    ST.demo = true; put(K.demo, true);
    ST.log = rows.map(JF.parseRow).filter(Boolean); saveLog(); ST.me = ''; put(K.me, ''); emit();
  };
  ST.endDemo = function () {
    try { localStorage.removeItem(K.demo); localStorage.removeItem(K.demo + '-log'); } catch (e) {}
    ST.demo = false; ST.log = []; ST.me = ''; put(K.me, ''); emit();
  };

  /* ---------- sync ---------- */
  function call(opts, conn) {
    conn = conn || ST.conn;
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, 25000);
    var p = opts.post
      ? fetch(conn.url, { method: 'POST', body: JSON.stringify(opts.post), redirect: 'follow', signal: ctl && ctl.signal })
      : fetch(conn.url + (conn.url.indexOf('?') < 0 ? '?' : '&') + 'token=' + encodeURIComponent(conn.token) + '&name=' + TAB + '&_=' + Date.now(), { redirect: 'follow', signal: ctl && ctl.signal });
    return p.then(function (r) {
      clearTimeout(t);
      if (!r.ok) throw { kind: 'http', status: r.status };
      return r.text();
    }, function (err) { clearTimeout(t); throw { kind: err && err.name === 'AbortError' ? 'slow' : 'net' }; })
      .then(function (txt) {
        var j; try { j = JSON.parse(txt); } catch (e) { throw { kind: 'notjson' }; }
        if (j && j.error) throw { kind: j.error, message: j.message };
        return j;
      });
  }
  function why(err) {
    var k = err && err.kind;
    if (k === 'token') return ST.conn && ST.conn.own ? 'The JFam key does not match your Sheet. Open a setup link from another phone, or paste the HQ code in Family > This device.'
      : 'The secret code does not match your Sheet. Open Family > This device > Sync and connection and check it.';
    if (k === 'slow') return 'Your Sheet took too long to answer. Changes are saved on this device and will sync next time.';
    if (k === 'net') return navigator.onLine === false ? 'You are offline. Changes are saved on this device and will sync when you are back online.' : 'Could not reach your Sheet. Check the address in Family > This device. Changes are saved on this device.';
    if (k === 'notjson') return 'The address answered, but not like the HQ Apps Script does. Check the address in Family > This device.';
    if (k === 'http') return 'Your Sheet answered with error ' + err.status + '. Changes are saved on this device and will sync later.';
    if (k === 'empty-refused') return 'Your Sheet refused to save an empty list, so nothing was lost there.';
    if (k === 'bad-request') return 'Your Sheet did not understand the save. Nothing was lost on this device.';
    return 'Sync did not work' + (err && err.message ? ' (' + err.message + ')' : '') + '. Changes are saved on this device.';
  }
  var busy = false, again = false, timer = null;
  function soon() { if (!ST.conn) return; clearTimeout(timer); timer = setTimeout(ST.syncNow, 1200); }
  ST.pendingCount = function () { return Object.keys(ST.pend).length; };
  ST.legacyMsg = 'Using the old save method. Ask Papa to update the Sheet script.';
  // When the oldest change still waiting to sync was made, 0 when nothing waits.
  ST.waitingSince = function () { var t = 0; ST.log.forEach(function (e) { if (ST.pend[e.id] && (!t || e.ts < t)) t = e.ts; }); return t; };
  // Once per app session: swap the HQ secret code for JFam's own key. Anything that goes wrong keeps things as they are.
  var keyTried = false;
  ST.keyOld = false;
  function upgradeKey() {
    var old = ST.conn;
    if (!old || old.own || keyTried || ST.demo) return;
    keyTried = true;
    call({ post: { token: old.token, action: 'jfkey' } }, old).then(function (j) {
      if (!j || typeof j.key !== 'string' || j.key.length < 20) throw { kind: 'bad-request' };
      var next = { url: old.url, token: j.key, own: 1 };
      return call({}, next).then(function (r) {
        if (!r || !Array.isArray(r.rows)) throw { kind: 'bad-request' };
        if (ST.conn !== old) return; // someone connected again meanwhile
        if (!put(K.conn, next)) return;
        ST.conn = next; ST.keyOld = false; emit();
      });
    }).catch(function () { if (ST.conn === old) { ST.keyOld = true; emit(); } });
  }
  // Sends only rows the Sheet does not have yet. An old script answers bad-request to this (it has no name or rows),
  // and nothing is overwritten; then we fall back once to the old full write for this session.
  function send(missing) {
    if (!ST.legacy || ST.conn.own) { // the old full write only ever runs with the HQ code
      return call({ post: { token: ST.conn.token, action: 'jfappend', tab: TAB, add: missing.map(JF.toRow) } }).catch(function (err) {
        if (err && err.kind === 'bad-request' && !ST.conn.own) { ST.legacy = true; return fullWrite(); }
        throw err;
      });
    }
    return fullWrite();
  }
  function fullWrite() { return call({ post: { token: ST.conn.token, name: TAB, rows: ST.log.map(JF.toRow) } }); }
  ST.syncNow = function (verify) {
    if (!ST.conn || ST.demo) return Promise.resolve();
    if (busy) { again = true; return Promise.resolve(); }
    busy = true; ST.sync.state = 'busy'; emit('sync');
    var wrote = false;
    return call({}).then(function (j) {
      var server = (j.rows || []).map(JF.parseRow).filter(Boolean);
      var have = {}; server.forEach(function (e) { have[e.id] = 1; });
      Object.keys(ST.pend).forEach(function (id) { if (have[id]) delete ST.pend[id]; });
      var missing = ST.log.filter(function (e) { return !have[e.id] && !e.raw; });
      ST.log = JF.merge(ST.log, server);
      saveLog();
      if (!missing.length) return;
      wrote = true;
      return send(missing);
    }).then(function () {
      busy = false;
      ST.sync = { state: 'ok', msg: '', at: Date.now() };
      emit('sync');
      upgradeKey();
      // After a write, read once more to confirm our rows are there (another device may have saved at the same moment).
      if (wrote && !verify) return ST.syncNow(true);
      if (again) { again = false; return ST.syncNow(); }
    }, function (err) {
      busy = false;
      ST.sync = { state: 'err', msg: why(err), at: ST.sync.at || 0, kind: err && err.kind };
      emit('sync');
    });
  };
  // Keep in step: when the app comes back to the front, when back online, and every minute while open.
  document.addEventListener('visibilitychange', function () { if (!document.hidden) ST.syncNow(); });
  window.addEventListener('online', function () { ST.syncNow(); });
  setInterval(function () { if (!document.hidden) ST.syncNow(); }, 60000);
})();
