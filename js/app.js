/* JFam app: screens and actions. */
(function () {
  'use strict';
  var JF = window.JF, ST = window.ST, U = window.U, esc = U.esc;
  var V = { tab: 'home', page: '', list: 'shop', agWho: '', hashNote: '', agDays: 7 };
  var S = null;
  // The Bible plans are plain script files. If one did not load, the Bible screens say so instead of staying empty.
  if (window.JFPlan) JF.setPlan(window.JFPlan);
  (window.JFPlans || []).forEach(JF.setPlan);
  (window.JFYears || []).forEach(JF.setYear);

  var QUEST_EMO = ['🛏️', '🪥', '⏰', '🎒', '📚', '✏️', '🧸', '🍽️', '🧺', '🧹', '🪴', '🐱', '🚿', '📖', '🙏', '🌙', '🚗', '🗑️', '👟', '🥦', '🎹', '🏃', '💧', '⭐'];
  var REWARD_EMO = ['🎮', '📺', '🍦', '🍕', '🎲', '🦉', '🏊', '🎁', '🧁', '🛝', '🎨', '📚', '🍿', '🧋', '⚽', '🎟️'];
  var EV_EMO = ['📅', '🚐', '🏫', '⛪', '🏊', '🎾', '🦷', '🩺', '🎂', '✈️', '🍽️', '🎹', '⚽', '🛒', '👵', '🎉', '📝', '🌙'];
  var MEMBER_EMO = ['🦁', '🌻', '🐉', '🦄', '🐻', '🐼', '🦊', '🐯', '🐨', '🐸', '🦋', '🐬', '🦖', '🐧', '🐱', '🌸', '⭐'];
  var COLORS = ['#0F9E8E', '#E2577A', '#3E6FE0', '#9A5BE0', '#F08A24', '#D94A3B', '#2E9E4F', '#C2417F'];
  var COLORNAME = { '#0F9E8E': 'Teal', '#E2577A': 'Pink', '#3E6FE0': 'Blue', '#9A5BE0': 'Purple', '#F08A24': 'Orange', '#D94A3B': 'Red', '#2E9E4F': 'Green', '#C2417F': 'Magenta' };
  var DAYN = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var PARTS = { morning: ['🌅', 'Morning'], day: ['☀️', 'During the day'], evening: ['🌙', 'Evening'] };
  var LITTLE_EMO = ['🐱', '🧸', '🐻', '🐰', '🐶', '🦄', '🐼', '🐨', '🐵', '🦊', '🐯', '🐸', '🐷', '🐥', '🐹', '🐘', '🦒', '🐬', '🦖', '🐧'];
  var JAR = { give: ['💝', 'Give'], save: ['🐷', 'Save'], spend: ['🛍️', 'Spend'] };

  function me() { return S && S.byId[ST.me] && !S.byId[ST.me].del ? S.byId[ST.me] : null; }
  function isParent() { var m = me(); return !!(m && m.role === 'parent'); }
  function name(id) { var m = S.byId[id]; return m ? m.name : 'Someone'; }
  function names(list) { var n = list.map(function (m) { return m.name; }); return n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0] || ''; }
  function av(m, cls) { if (!m) return ''; return '<span class="av ' + (cls || '') + '" style="--c:' + col(m) + '" aria-hidden="true">' + esc(m.emoji || '🙂') + '</span>'; }
  function col(m) { return JF.color(m && m.color, '#8A6D5A'); }
  // Calendar days are plain dates: always format them in UTC so the device time zone cannot move them.
  function fmtDay(d, o) { var x = Object.assign({ timeZone: 'UTC' }, o); return JF.parseDay(d).toLocaleDateString('en-GB', x); }
  function shortDay(d) { return fmtDay(d, { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', ''); }
  function dayLabel(d) {
    if (d === S.today) return 'Today';
    if (d === JF.addDays(S.today, 1)) return 'Tomorrow';
    if (d === JF.addDays(S.today, -1)) return 'Yesterday';
    return DAYN[JF.isoDow(d)] + ' ' + fmtDay(d, { day: 'numeric', month: 'short' });
  }
  var clock = JF.clock;
  function when(ts) { var d = JF.dayOf(ts); return (d === S.today ? 'today' : dayLabel(d)) + ' at ' + clock(ts); }
  function greet() { var h = JF.hourOf(Date.now()); return h < 11 ? 'Good morning' : h < 15 ? 'Good afternoon' : h < 19 ? 'Good evening' : 'Good night'; }
  // The member this device belongs to, and whether that is a child (then parent buttons stay behind a parent PIN).
  function ownerMember() { var m = !ST.demo && ST.owner && S && S.byId[ST.owner]; return m && !m.del ? m : null; }
  function kidOwned() { var o = ownerMember(); return !!(o && o.role === 'kid'); }
  // The family board takes the place of the faces page on a wide screen that belongs to nobody.
  function boardFits() { return window.innerWidth >= 700 && !ownerMember(); }

  /* ---------- kids, plan, money ---------- */
  function kidMe() { var m = me(); return !!(m && m.role === 'kid'); }
  function simple(m) { return !!(m && JF.simple(m, S.today)); }
  function planAt(day) { return JF.planFor(day || S.today); }
  function planNow() { return JF.planDay(planAt(), S.today); }
  function stars(n) { return '<span class="star num" aria-label="' + esc(n) + ' stars">' + esc(n) + '</span>'; }
  // Rupiah belong in parent screens only, so kids never see "(up to Rp 50.000)" in a reward name.
  function kidText(t) { return String(t || '').replace(/\s*\((up to )?Rp[^)]*\)/i, ''); }
  // Kids see money as Rp and points as stars.
  function rpOf(c) { return JF.rp((Number(c) || 0) * S.coinRp); }
  function money(c) { return '<span class="cash num">' + esc(rpOf(c)) + '</span>'; }
  function starW(n) { return n === 1 ? 'star' : 'stars'; }
  // Money is stored in whole coins, so an amount in between is refused instead of rounded.
  function badStep(rp) { if (rp % S.coinRp === 0) return false; U.toast('Use steps of ' + JF.rp(S.coinRp) + '.', true); return true; }
  // What a quest gives, for its card.
  function qval(q) { return JF.questKind(q) === 'job' ? money(q.c) : stars(JF.doneStars('duty', q.c)); }
  // What a done quest gave, as short text. Coins from before the money system became money.
  function doneTxt(e) {
    var k = e.ts < S.econFrom ? 'job' : JF.doneKind(S, e);
    return k === 'job' ? '+' + rpOf(e.d.c) : '+' + JF.doneStars(k, e.d.c) + ' ⭐';
  }
  function lockLine(w) { return w.state === 'late' ? 'Closed at ' + JF.hourLabel(w.closes) : 'Opens at ' + JF.hourLabel(w.opens); }
  function tapAnim(id) { setTimeout(function () { var q = U.$(id); if (q) q.classList.add('pop'); }, 30); }
  // The page uses the one-minute undo, so draw again when the minute is over.
  function afterUndo() { setTimeout(function () { render(); }, JF.UNDO_MS + 1500); }
  // Every kid has read and prayed this day.
  function allMarked(day) { return S.kids.length > 0 && S.kids.every(function (k) { var b = JF.bibleOf(S, k.id, day); return b.read && b.pray; }); }

  // A sheet that draws itself again after every change, so its buttons never go stale.
  var LIVE = null;
  function liveSheet(title, draw, opts) { LIVE = draw; return U.sheet(title, '<div data-live>' + draw() + '</div>', opts); }
  function redrawLive() {
    var el = U.$('.veil [data-live]'); if (!el || !LIVE) return;
    el.innerHTML = LIVE();
    U.$$('[data-chip]', el).forEach(function (x) { x.setAttribute('aria-pressed', x.classList.contains('on') ? 'true' : 'false'); });
  }

  var SP = { on: false, idx: -1, parts: [], timer: null };
  function canSpeak() { return !!(window.speechSynthesis && window.SpeechSynthesisUtterance); }
  // Picks the best English voice installed on the device (Premium, then Enhanced). Compact voices are left to the iOS default.
  var VOICE = null;
  function loadVoice() {
    try {
      var list = speechSynthesis.getVoices() || [], best = null, bestScore = 0;
      list.forEach(function (v) {
        var lang = String(v.lang || '').replace('_', '-').toLowerCase();
        if (lang.indexOf('en') !== 0) return;
        var id = (String(v.voiceURI || '') + ' ' + String(v.name || '')).toLowerCase();
        var tier = id.indexOf('premium') >= 0 ? 2 : id.indexOf('enhanced') >= 0 ? 1 : 0;
        if (!tier) return;
        var score = tier * 10 + (lang === 'en-us' ? 5 : 0);
        if (score > bestScore) { best = v; bestScore = score; }
      });
      VOICE = best;
    } catch (e) { VOICE = null; }
  }
  if (canSpeak()) {
    loadVoice();
    try {
      if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', loadVoice);
      else speechSynthesis.onvoiceschanged = loadVoice;
    } catch (e) {}
  }
  function say(text, done) {
    var u = new SpeechSynthesisUtterance(text);
    if (!VOICE) loadVoice();
    if (VOICE) { u.voice = VOICE; u.lang = VOICE.lang; } else { u.lang = 'en-US'; }
    u.rate = 0.9; u.pitch = 1;
    var fin = false; function end() { if (!fin) { fin = true; if (done) done(); } }
    u.onend = end; u.onerror = end;
    speechSynthesis.speak(u);
  }
  function hush() {
    SP.on = false; SP.idx = -1; clearTimeout(SP.timer);
    try { if (canSpeak()) speechSynthesis.cancel(); } catch (e) {}
  }
  function markReading() {
    U.$$('.sticker[data-part], .verse[data-part], .vs[data-part]').forEach(function (el) { el.classList.toggle('reading', SP.on && el.getAttribute('data-part') === (SP.parts[SP.idx] || {}).key); });
    var r = U.$('.sticker.reading, .verse.reading, .vs.reading'); if (r && r.scrollIntoView) { try { r.scrollIntoView({ block: 'center', behavior: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } catch (e) {} }
  }
  // Reads the parts one after another with a short pause between them, and lights up the part being read.
  function listen(parts) {
    if (!canSpeak()) { U.toast('This device cannot read aloud. A grown up can read it to you.', true); return; }
    hush(); SP.on = true; SP.parts = parts; SP.idx = 0; render();
    (function next() {
      if (!SP.on) return;
      if (SP.idx >= SP.parts.length) { hush(); render(); return; }
      markReading();
      say(SP.parts[SP.idx].text, function () { if (!SP.on) return; SP.timer = setTimeout(function () { SP.idx++; next(); }, 700); });
    })();
  }
  function sayOnce(text) {
    if (!canSpeak()) { U.toast('This device cannot read aloud. A grown up can read it to you.', true); return; }
    hush(); say(text);
  }

  /* ================= shell ================= */
  function typing() { var a = document.activeElement; return !!(a && a !== document.body && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && U.$('#app').contains(a)); }
  var KID_TABS = ['home', 'shop', 'me'], PARENT_TABS = ['home', 'agenda', 'family'];
  // Typed text that is not saved yet must survive every redraw.
  function keyOf(el) { var k = el.id ? '#' + el.id : el.name ? 'n:' + el.name : ''; return k && k + '|' + (el.getAttribute('data-day') || ''); }
  function fields() { return U.$$('#app input, #app textarea'); }
  function render(src) {
    // A sync must not pull the screen from under someone who is typing. It shows when they leave the box.
    if (src === 'sync' && typing()) { V.dirty = true; return; }
    V.dirty = false;
    var keep = null, a = document.activeElement, root = U.$('#app'), tabs = U.$('#tabs'), typed = {};
    fields().forEach(function (el) { var k = keyOf(el); if (k && el.value !== el.defaultValue) typed[k] = el.value; });
    if (a && a !== document.body && root.contains(a) && keyOf(a)) keep = { key: keyOf(a), s: a.selectionStart, e: a.selectionEnd };
    var scroll = window.pageYOffset, ftBody = U.$('.ft-body'), ftAt = ftBody && { step: ftBody.getAttribute('data-step'), top: ftBody.scrollTop };
    S = JF.build(ST.log);
    V.hour = JF.hourOf(Date.now());
    var o = ownerMember();
    if (o && !me() && !V.pick) { ST.me = o.id; }
    // Parent mode closes when idle (not on the phone that belongs to that parent).
    if (me() && isParent() && me().pin && !ST.unlocked(me().id) && !(o && o.id === me().id)) { ST.me = o && !V.pick ? o.id : ''; }
    root.classList.remove('full', 'wide');
    V.onBoard = false;
    if (!ST.conn && !ST.demo && !ST.log.length) { tabs.innerHTML = ''; root.innerHTML = welcomeView(); }
    else if (!S.members.length) { tabs.innerHTML = ''; root.innerHTML = (ST.sync.state === 'busy' || (!ST.sync.at && ST.sync.state !== 'err')) && ST.conn ? loadingView() : setupView(); }
    else if (V.screen === 'ft' && V.ft) { tabs.innerHTML = ''; root.innerHTML = ftScreen(); }
    else if (V.screen === 'board' || (!me() && boardFits())) { V.onBoard = true; root.classList.add('full', 'wide'); tabs.innerHTML = ''; root.innerHTML = banners() + boardView(); }
    else if (!me()) { tabs.innerHTML = ''; root.innerHTML = whoView(); }
    else {
      var tabsOk = isParent() ? PARENT_TABS : KID_TABS;
      if (tabsOk.indexOf(V.tab) < 0) V.tab = 'home';
      if (V.screen === 'year' && !isParent()) V.screen = null; // the yearly reading is for parents only
      if (V.screen === 'year') {
        root.classList.add('full'); tabs.innerHTML = '';
        root.innerHTML = banners() + yearScreen();
      } else if (V.screen === 'bible') {
        root.classList.add('full'); tabs.innerHTML = '';
        root.innerHTML = banners() + bibleScreen();
      } else {
        var views = { home: isParent() ? tonightView : todayView, agenda: agendaView, family: V.page ? pageView : familyView, shop: shopView, me: meView };
        root.innerHTML = topBar() + banners() + (views[V.tab] || views.home)();
        tabs.innerHTML = tabBar();
      }
      if (!isParent()) setTimeout(checkCelebrations, 350);
    }
    V.pill = syncPill();
    fields().forEach(function (el) {
      var k = keyOf(el); if (!k) return;
      if (typed[k] !== undefined) el.value = typed[k];
      if (keep && keep.key === k) { try { el.focus({ preventScroll: true }); if (keep.s != null && el.setSelectionRange) el.setSelectionRange(keep.s, keep.e); } catch (e) {} }
    });
    redrawLive();
    var fb = U.$('.ft-body'); if (fb && ftAt && fb.getAttribute('data-step') === ftAt.step) fb.scrollTop = ftAt.top;
    if (V.stripFix) { V.stripFix = false; var cur = U.$('.stamp.on'), sp = U.$('.strip'); if (cur && sp) sp.scrollLeft = cur.offsetLeft - sp.clientWidth / 2 + cur.offsetWidth / 2; }
    if (SP.on) markReading();
    if (Math.abs(window.pageYOffset - scroll) > 1) window.scrollTo(0, scroll);
    if (V.screen === 'year' && V.year && V.year.jump) setTimeout(yearJump, 30);
  }
  ST.on(render);
  document.addEventListener('focusout', function () { setTimeout(function () { if (V.dirty && !typing()) render(); }, 60); });

  function faceBtn(m) {
    // On a child's own phone the face is not a picker. A parent steps in with their PIN, and steps back out with the same button.
    var o = ownerMember(), bg = ' style="background:color-mix(in srgb,' + col(m) + ' 22%, var(--card))"';
    if (o && o.role === 'kid' && !isParent()) return '<button class="me-btn lockd"' + bg + ' data-a="parentin" aria-label="Parent area, needs a PIN">' + esc(m.emoji) + '</button>';
    if (o && o.role === 'kid') return '<button class="me-btn"' + bg + ' data-a="backowner" aria-label="Back to ' + esc(o.name) + '">' + esc(m.emoji) + '</button>';
    return '<button class="me-btn"' + bg + ' data-a="who" aria-label="Switch person (now ' + esc(m.name) + ')">' + esc(m.emoji) + '</button>';
  }
  function topBar() {
    var m = me(), par = isParent(), st = S.stats[m.id];
    if (par) {
      var t = V.tab === 'home' ? 'Tonight' : V.tab === 'agenda' ? 'Week' : { days: 'Bible days', prayer: 'Prayer wall', lists: 'Lists', rewards: 'Rewards' }[V.page] || 'Family';
      return '<header class="top">' + (kidOwned() ? faceBtn(m) : '') + '<div class="hello ptitle"><h1>' + t + '</h1><span class="mute">' + esc(shortDay(S.today)) + '</span></div>' + syncPill() + '</header>';
    }
    var chip = '<div class="starchip num" aria-label="' + st.stars + ' stars">⭐ ' + st.stars + '</div>', head;
    if (V.tab === 'me' && !simple(m)) { head = '<div class="hello"><h1>' + esc(st.lv.title) + '</h1><div class="mute">Level ' + st.lv.lvl + ', ' + (st.lv.to - st.xp) + ' XP to level ' + (st.lv.lvl + 1) + '</div></div>'; chip = ''; }
    else if (V.tab === 'shop') head = '<div class="hello"><h1>Shop</h1></div>';
    else head = '<div class="hello">' + (simple(m) ? '' : '<div class="mute">' + greet() + ',</div>') + '<h1>' + esc(m.name) + '</h1></div>';
    return '<header class="top">' + faceBtn(m) + head + syncPill() + chip + '</header>';
  }

  // Only shows when something is wrong, or this is not the real family.
  function syncPill() {
    var cls = '', txt = '', since = ST.waitingSince();
    if (ST.demo) { cls = 'demo'; txt = 'Sample family'; }
    else if (!ST.conn) txt = 'This device only';
    else if (ST.sync.state === 'err') { cls = 'err'; txt = 'Not synced'; }
    else if (since && Date.now() - since > 12e4) { cls = 'busy'; txt = ST.pendingCount() + ' to sync'; }
    if (!txt) return '';
    return '<button class="pill ' + cls + '" data-a="syncinfo" aria-label="Sync status, ' + txt + '"><i class="dot"></i>' + txt + '</button>';
  }
  function banners() {
    var out = '';
    if (V.hashNote) out += '<div class="banner info"><span class="grow">' + esc(V.hashNote) + '</span><button data-a="hidenote">OK</button></div>';
    if (ST.sync.state === 'err' && ST.sync.msg) out += '<div class="banner" role="alert"><span class="grow">' + esc(ST.sync.msg) + '</span><button data-a="syncnow">Try again</button></div>';
    if (ST.storeErr) out += '<div class="banner" role="alert"><span class="grow">' + esc(ST.storeErr) + '</span></div>';
    if (ST.legacy && ST.conn && !ST.demo) out += '<div class="banner info"><span class="grow">' + esc(ST.legacyMsg) + '</span></div>';
    if (ST.demo) out += '<div class="banner info"><span class="grow">This is a sample family to look around. Nothing you do here is kept.</span><button data-a="enddemo">Leave</button></div>';
    return out;
  }
  function tabBar() {
    var T = isParent() ? [['home', '🌙', 'Tonight', S.toGive.length + JF.jobsWaiting(S).length], ['agenda', '📅', 'Week'], ['family', '💛', 'Family']]
      : [['home', '⭐', 'Today'], ['shop', '🎁', 'Shop'], ['me', me().emoji, 'Me']];
    return '<div class="in">' + T.map(function (t) {
      return '<button class="tab' + (V.tab === t[0] ? ' on' : '') + '" data-a="tab" data-v="' + t[0] + '"' + (V.tab === t[0] ? ' aria-current="page"' : '') + '><span class="ic" aria-hidden="true">' + t[1] + '</span>' + t[2] + (t[3] ? '<span class="badge num" aria-label="' + t[3] + ' waiting">' + t[3] + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }

  /* ================= first run ================= */
  function logo() { return '<div class="logo"><svg viewBox="0 0 160 160" role="img" aria-label="JFam logo"><rect width="160" height="160" rx="40" fill="#FFFFFF"/><path d="M80 14 V44 M69 25 H91" stroke="#1C2433" stroke-width="6" stroke-linecap="round"/><circle cx="104" cy="34" r="13" fill="#FFD66B" opacity=".35"/><circle cx="104" cy="34" r="6.5" fill="#F5B841"/><circle cx="40" cy="80" r="15" fill="#2F6FDB"/><circle cx="70" cy="74" r="15" fill="#E5484D"/><circle cx="100" cy="88" r="11" fill="#12A594"/><circle cx="124" cy="94" r="9" fill="#F5A524"/><path d="M26 110 C52 142 110 144 138 114" fill="none" stroke="#1C2433" stroke-width="10" stroke-linecap="round"/></svg></div>'; }
  function welcomeView() {
    return '<div class="welcome">' + logo() + '<h1>JFam</h1>' +
      '<p>Chores turn into quests, quests turn into pocket money, and the whole family\'s week sits in one place.</p>' +
      '<div class="card"><h3>Connect to your family Sheet</h3><ol class="steps"><li>Easiest: on a phone that already has JFam, open Family, Share a setup link, and send it here.</li><li>Or open HQ, tap Sync, and copy the Apps Script address and secret code.</li><li>Paste below and tap Connect.</li></ol>' +
      '<input type="url" id="cu" placeholder="Setup link or Apps Script address" autocomplete="off" autocapitalize="off" spellcheck="false" style="margin:14px 0 8px">' +
      '<input type="text" id="ct" placeholder="Secret code" autocomplete="off" autocapitalize="off" spellcheck="false" style="margin-bottom:12px">' +
      '<button class="btn wide" data-a="connect">Connect</button></div>' +
      '<button class="btn alt wide" data-a="demo">Look around with a sample family</button></div>';
  }
  function loadingView() { return '<div class="welcome">' + logo() + '<h2>Opening your family…</h2><p>Reading your Sheet.</p></div>'; }
  function setupView() {
    var rows = [['parent', '🦁'], ['parent', '🌻'], ['kid', '🐉'], ['kid', '🦄']];
    return '<div class="welcome">' + logo() + '<h1>Who\'s in your family?</h1><p>Type the names the way you call each other at home. You can change everything later.</p>' +
      (ST.sync.state === 'err' ? '<div class="banner" role="alert">' + esc(ST.sync.msg) + '</div>' : '') +
      '<div class="card" id="setup">' + rows.map(function (r, i) {
        return '<div class="row" style="margin-bottom:10px"><span class="av" style="--c:' + COLORS[i] + '">' + r[1] + '</span><input type="text" name="n' + i + '" placeholder="' + (r[0] === 'parent' ? 'Parent' : 'Child') + ' name" autocomplete="off"><select name="r' + i + '" style="width:110px"><option value="parent"' + (r[0] === 'parent' ? ' selected' : '') + '>Parent</option><option value="kid"' + (r[0] === 'kid' ? ' selected' : '') + '>Child</option></select></div>';
      }).join('') + '<button class="btn wide" data-a="setup" style="margin-top:6px">Start with starter quests and rewards</button></div></div>';
  }
  function whoView() {
    return '<div class="welcome" style="max-width:760px"><h1>Who\'s here?</h1><p>Tap your face.</p><div class="who-grid">' + S.members.map(function (m) {
      var st = S.stats[m.id];
      var sub = m.role === 'parent' ? (m.pin ? '🔒 Parent' : 'Parent') : simple(m) ? '⭐ ' + st.stars + ' stars' : 'Level ' + st.lv.lvl + ' · ' + st.lv.title;
      return '<button class="who-tile" style="--c:' + col(m) + '" data-a="pick" data-v="' + esc(m.id) + '"><div class="face">' + esc(m.emoji) + '</div><b>' + esc(m.name) + '</b><span>' + esc(sub) + '</span></button>';
    }).join('') + '</div>' + (ST.demo ? '<p style="margin-top:22px"><button class="btn alt" data-a="enddemo">Leave the sample family</button></p>' : '') + (ownerMember() ? '<p style="margin-top:22px"><button class="btn alt" data-a="backowner">Back to ' + esc(ownerMember().name) + '</button></p>' : '') + '</div>';
  }

  /* ================= kid screens ================= */
  // The note a kid sees when a parent said "Not yet". Kids cannot undo it, they just do the quest again.
  function notYet(x) {
    if (!x.rej || x.st !== 'todo' || x.rej.why === 'Undone') return '';
    var w = x.rej.why;
    return 'Mama or Papa said not yet. ' + (w && !/^not (finished )?yet$/i.test(w) ? w : 'Give it another go!');
  }
  function canUndoBy(x, m) { return !!(x.ev && (x.st === 'ok' || x.st === 'wait') && x.ev.by === m.id && JF.canUndo(x.ev)); }
  function undoBtn(e) { return '<button class="iconbtn undo" data-a="undo" data-e="' + esc(e.id) + '" aria-label="Undo">↩︎</button>'; }
  // One quest as a row. forParent is a parent looking at a kid: they can mark it done, OK a paid job or send it back.
  function questRow(x, m, forParent) {
    var q = x.q, st = x.st, right = '', sub = [], ny = forParent ? '' : notYet(x);
    var w = JF.questOpen(q), lock = !forParent && st === 'todo' && !w.open;
    if (JF.isBounty(q)) sub.push('🎯 First one to do it gets it'); else sub.push(JF.repLabel(q.rep));
    if (lock) sub = ['🔒 ' + lockLine(w)];
    var back = x.ev ? ' data-e="' + esc(x.ev.id) + '" data-k="' + esc(m.id) + '"' : '';
    if (st === 'todo') right = forParent ? '<button class="btn sm ok go" data-a="markdone" data-q="' + esc(q.id) + '" data-m="' + esc(m.id) + '">Mark done</button>'
      : lock ? '<button class="btn alt go" data-a="qlocked" data-q="' + esc(q.id) + '" aria-label="' + esc(q.title + ', ' + lockLine(w)) + '">🔒</button>'
      : '<button class="btn go" data-a="done" data-q="' + esc(q.id) + '">Done!</button>';
    else if (st === 'wait') {
      if (forParent) right = '<button class="btn sm no" data-a="reject"' + back + '>Not yet</button><button class="btn sm ok" data-a="okjob"' + back + '>OK</button>';
      else { right = canUndoBy(x, m) ? undoBtn(x.ev) : ''; sub = ['⏳ Waiting for Mama or Papa to say OK']; }
    }
    else if (st === 'ok') {
      right = '<span class="tag ok">✓ ' + esc(doneTxt(x.ev)) + '</span>';
      if (forParent) right += '<button class="btn sm no" data-a="reject"' + back + ' style="margin-left:6px">Not yet</button>';
      else if (canUndoBy(x, m)) right += undoBtn(x.ev);
    }
    else if (st === 'taken') { right = '<span class="tag">' + av(S.byId[x.taken.d.m], 'sm') + '</span>'; sub = ['Taken by ' + name(x.taken.d.m)]; }
    return '<div class="quest ' + st + (ny ? ' again' : '') + (lock ? ' locked' : '') + '" id="q-' + esc(q.id) + '"><div class="em" aria-hidden="true">' + esc(q.emoji || '⭐') + '</div><div class="grow"><div class="t">' + esc(q.title) + '</div><div class="s">' + qval(q) + ' &nbsp;' + (ny ? '<span class="note">' + esc(ny) + '</span>' : esc(sub.join(' · '))) + '</div></div>' + right + '</div>';
  }
  // Little kids get big picture tiles. Tap the words to hear them, tap the sticker button when it is done.
  function questTile(x, m) {
    var q = x.q, st = x.st, ny = notYet(x), body, w = JF.questOpen(q), lock = st === 'todo' && !w.open;
    var undo = canUndoBy(x, m) ? '<button class="undo" data-a="undo" data-e="' + esc(x.ev.id) + '" aria-label="Undo">↩︎ Undo</button>' : '';
    if (lock) body = '<button class="btn alt stk" data-a="qlocked" data-q="' + esc(q.id) + '" aria-label="' + esc(q.title + ', ' + lockLine(w)) + '">🔒 ' + esc(lockLine(w)) + '</button>';
    else if (st === 'todo') body = '<button class="btn stk" data-a="done" data-q="' + esc(q.id) + '" aria-label="Done, ' + esc(q.title) + '">⭐ Done</button>';
    else if (st === 'wait') body = '<span class="got wait">⏳ Wait for OK</span>' + undo;
    else if (st === 'ok') body = '<span class="got">✓ ' + esc(doneTxt(x.ev)) + '</span>' + undo;
    else body = '<span class="tag">' + av(S.byId[x.taken.d.m], 'sm') + ' ' + esc(name(x.taken.d.m)) + '</span>';
    return '<div class="tile ' + st + (ny ? ' again' : '') + (lock ? ' locked' : '') + '" id="q-' + esc(q.id) + '"><div class="pic" aria-hidden="true">' + esc(q.emoji || '⭐') + '</div>' +
      '<button class="ttl" data-a="hear" data-t="' + esc(q.title) + '" aria-label="Hear it: ' + esc(q.title) + '">' + esc(q.title) + '</button>' +
      (JF.questKind(q) === 'job' && st === 'todo' ? '<div>' + qval(q) + '</div>' : '') +
      (ny ? '<div class="small" style="font-weight:800;color:var(--no-ink)">Try again 🔄</div>' : '') + body + '</div>';
  }
  function questGroup(title, list, m) {
    if (!list.length) return '';
    return title + (simple(m) ? '<div class="tiles">' + list.map(function (x) { return questTile(x, m); }).join('') + '</div>' : list.map(function (x) { return questRow(x, m); }).join(''));
  }
  function partHead(p) { return '<div class="part ' + p + '">' + PARTS[p][0] + ' ' + PARTS[p][1] + '</div>'; }
  // The whole day in one sheet: the main quests by part, then the extra ones.
  function daySheet() {
    liveSheet('My day', function () {
      var m = me(), dp = JF.dayPlan(S, m, S.today);
      var out = JF.PARTS.map(function (p) { return questGroup(partHead(p), dp[p], m); }).join('') + questGroup('<div class="part day">➕ Extra</div>', dp.extra, m);
      return out || '<div class="empty"><span class="big">🌤️</span>No quests today.</div>';
    });
  }
  function jobsSheet() {
    liveSheet('Jobs that pay', function () {
      var m = me(), jobs = JF.dayPlan(S, m, S.today).jobs;
      return '<p class="mute" style="font-weight:700;margin-top:0">Money comes after Mama or Papa says OK. Each job also gives ' + JF.JOB_STARS + ' stars.</p>' + (questGroup('', jobs, m) || '<div class="empty">No paid jobs today.</div>');
    });
  }

  // Quests tapped within the last minute, each with its undo.
  function justDone(m) {
    var list = S.dones.filter(function (e) { return e.d.m === m.id && e.by === m.id && (e.st === 'ok' || e.st === 'wait') && JF.canUndo(e); });
    if (list.length) { clearTimeout(V.undoT); V.undoT = setTimeout(function () { render(); }, list[0].ts + JF.UNDO_MS + 500 - Date.now()); }
    return list;
  }
  function undoRows(m) {
    return justDone(m).map(function (e) {
      return '<div class="donerow"><span aria-hidden="true">' + (simple(m) ? esc(e.d.emoji || '⭐') : '') + '</span><span class="grow">' + (e.st === 'wait' ? '⏳' : '✓') + ' ' + esc(e.d.title) + '</span><button data-a="undo" data-e="' + esc(e.id) + '">↩︎ Undo</button></div>';
    }).join('');
  }
  function mainOf(dp) { return dp.morning.concat(dp.day, dp.evening); }
  function isDone(x) { return x.st === 'ok' || x.st === 'wait'; }
  function countDone(list) { return list.filter(isDone).length; }
  // What to show when no main quest is open right now.
  function restState(m, dp, nu) {
    var all = mainOf(dp);
    if (nu.opens !== null) return { e: '🕐', t: 'All done for now', s: nu.later + ' more open at ' + JF.hourLabel(nu.opens) };
    if (!all.length) return { e: '🌤️', t: 'No quests today', s: JF.holiday(S, S.today) ? 'School holiday. Enjoy your day!' : 'Enjoy your day!' };
    if (countDone(all) < all.length) return { e: '🌙', t: 'That is all for today', s: 'The other quests are closed now. Try again tomorrow.' };
    var pn = planAt() && planNow(), b = pn && pn.state === 'in' && JF.bibleOf(S, m.id, S.today);
    return { e: '🎉', t: 'All done today!', s: b && !(b.read && b.pray) ? 'Still to come: ' + pn.d.title : 'Well done.' };
  }
  function famRow(m, big) {
    var pl = planAt(); if (!pl) return '';
    var pn = planNow(), top = 'Family time after dinner', title = pn.d.title;
    if (pn.state === 'before') { top = 'Family time'; title = 'Starts on ' + fmtDay(pl.from, { day: 'numeric', month: 'long' }); }
    else if (pn.state === 'after') { top = 'Family time'; title = JF.month(pl) + ' plan finished'; }
    else { var b = JF.bibleOf(S, m.id, S.today); if (b.read && b.pray) top = '✓ Done today'; }
    if (big) { title = 'Family time'; top = pn.state !== 'in' ? 'see all the days' : top === '✓ Done today' ? top : 'after dinner, all together'; }
    var ic = pn.state === 'in' ? pn.d.emoji : '📖';
    return '<button class="famrow' + (big ? ' big' : '') + '" data-a="bopen"><span class="e" aria-hidden="true">' + esc(ic) + '</span><span class="grow">' +
      (big ? '<b>' + esc(title) + '</b><small>' + esc(top) + '</small>' : '<small>' + esc(top) + '</small><b>' + esc(title) + '</b>') + '</span></button>';
  }
  function moneyRow(dp, big) {
    var jobs = dp.jobs; if (!jobs.length) return '';
    var open = jobs.filter(function (x) { return x.st === 'todo' && JF.questOpen(x.q).open; })[0];
    var waiting = jobs.filter(function (x) { return x.st === 'wait'; }).length;
    var early = jobs.filter(function (x) { return x.st === 'todo' && JF.questOpen(x.q).state === 'early'; })[0];
    var sub = open ? open.q.title + ', ' + rpOf(open.q.c) : waiting ? 'Waiting for Mama or Papa to OK' : early ? 'More opens at ' + JF.hourLabel(JF.questOpen(early.q).opens) : 'See your paid jobs';
    return '<button class="moneyrow' + (big ? ' big' : '') + '" data-a="jobs"><span class="e" aria-hidden="true">💵</span><span class="grow"><b>' + (open ? 'Want to earn money?' : 'Jobs that pay') + '</b><small>' + esc(sub) + '</small></span><span class="go" aria-hidden="true">›</span></button>';
  }
  // The next thing on today's agenda for this kid that is still to come.
  function nextEvent(m) {
    var now = JF.clock(Date.now());
    var it = JF.agenda(S, S.today, 1)[0].items.filter(function (i) { return i.ev && (!i.ev.who || String(i.ev.who).split(',').indexOf(m.id) >= 0) && (!i.ev.time || i.ev.time >= now); })[0];
    if (!it) return '';
    return '<div class="evrow"><span aria-hidden="true">' + esc(it.ev.emoji || '📅') + '</span><span class="grow">' + esc(it.ev.title) + '</span><b class="num">' + esc(it.ev.time || 'today') + '</b></div>';
  }
  function todayView() {
    var m = me(), dp = JF.dayPlan(S, m, S.today), nu = JF.nextUp(dp, Date.now()), x = nu.list[0];
    var slide = x && V.nowId && V.nowId !== x.q.id ? ' slide' : ''; V.nowId = x ? x.q.id : '';
    return '<div class="kidcol">' + (simple(m) ? littleToday(m, dp, nu, slide) : olderToday(m, dp, nu, slide)) + '</div>';
  }
  function olderToday(m, dp, nu, slide) {
    var x = nu.list[0], h = JF.hourOf(Date.now());
    var strip = mainOf(dp).length ? '<div class="daystrip">' + JF.PARTS.map(function (p) {
      var n = dp[p].length, d = countDone(dp[p]), full = n && d === n;
      var cur = p === (h < 12 ? 'morning' : h < 17 ? 'day' : 'evening');
      return '<button class="' + (full ? 'full' : '') + (cur ? ' now' : '') + '" data-a="wholeday"><b class="num">' + (n ? (full ? '✓ ' : '') + d + ' of ' + n : 'Free') + '</b>' + (p === 'day' ? 'Day' : PARTS[p][1]) + '</button>';
    }).join('') + '</div>' : '';
    var card;
    if (x) {
      var ny = notYet(x);
      card = '<section class="nowcard' + slide + (ny ? ' again' : '') + '" style="--c:' + col(m) + '" id="q-' + esc(x.q.id) + '"><div class="main"><div class="big" aria-hidden="true">' + esc(x.q.emoji || '⭐') + '</div><div class="grow"><div class="kick">Do this now</div><h2>' + esc(x.q.title) + '</h2>' + qval(x.q) + '</div></div>' +
        (ny ? '<p class="note">' + esc(ny) + '</p>' : '') + '<button class="btn wide" data-a="done" data-q="' + esc(x.q.id) + '">Done!</button></section>';
    } else {
      var r = restState(m, dp, nu);
      card = '<section class="nowcard rest" style="--c:' + col(m) + '"><div class="big" aria-hidden="true">' + r.e + '</div><h2>' + esc(r.t) + '</h2><p>' + esc(r.s) + '</p></section>';
    }
    var after = nu.list.slice(1, 3).map(function (y) {
      return '<button class="upnext" data-a="wholeday"><span class="e" aria-hidden="true">' + esc(y.q.emoji || '⭐') + '</span><span class="grow">' + esc(y.q.title) + '</span>' + stars(JF.doneStars('duty', y.q.c)) + '</button>';
    }).join('');
    var more = Math.max(0, nu.list.length - 3), extra = dp.extra.filter(function (y) { return y.st === 'todo'; }).length;
    var bits = [more ? more + ' more' : '', extra ? extra + ' extra' : ''].filter(Boolean).join(', and ');
    return undoRows(m) + strip + card + (after ? '<section class="afterthat"><h2>After that</h2>' + after + '</section>' : '') +
      (bits ? '<button class="moreline" data-a="wholeday">' + bits + ' ›</button>' : '') + moneyRow(dp) + famRow(m) + nextEvent(m);
  }
  function littleToday(m, dp, nu, slide) {
    var x = nu.list[0], card, stamps = '';
    if (x) {
      card = '<section class="piccard' + slide + '" style="--c:' + col(m) + '" id="q-' + esc(x.q.id) + '"><div class="pic" aria-hidden="true">' + esc(x.q.emoji || '⭐') + '</div><h2>' + esc(x.q.title) + '</h2>' +
        (notYet(x) ? '<p class="note">Try again 🔄</p>' : '') + '<button class="hearit" data-a="hear" data-t="' + esc(x.q.title) + '">🔊 Hear it</button><button class="btn wide giant" data-a="done" data-q="' + esc(x.q.id) + '" aria-label="Done, ' + esc(x.q.title) + '">⭐ Done</button></section>';
      var pics = [['Now', x]];
      if (nu.list.length > 1) pics.push(['Next', nu.list[1]]);
      if (nu.list.length > 2) pics.push(['Last', nu.list[nu.list.length - 1]]);
      stamps = '<div class="stamps3">' + pics.map(function (p, i) { return '<button class="' + (i ? '' : 'now') + '" data-a="wholeday"><span aria-hidden="true">' + esc(p[1].q.emoji || '⭐') + '</span>' + p[0] + '</button>'; }).join('') + '</div>';
    } else {
      var r = restState(m, dp, nu);
      card = '<section class="piccard rest" style="--c:' + col(m) + '"><div class="pic" aria-hidden="true">' + r.e + '</div><h2>' + esc(r.t) + '</h2><p>' + esc(r.s) + '</p><button class="hearit" data-a="hear" data-t="' + esc(r.t + '. ' + r.s) + '">🔊 Hear it</button></section>' +
        (mainOf(dp).concat(dp.extra).length ? '<button class="moreline" data-a="wholeday">See my day ›</button>' : '');
    }
    return undoRows(m) + card + stamps + famRow(m, true) + moneyRow(dp, true);
  }
  // Look: Auto follows the phone. Saved on this device only, never sent to the Sheet.
  function lookSeg() {
    var cur = window.jfTheme ? window.jfTheme.get() : 'auto';
    return '<div class="seg" role="radiogroup" aria-label="Look" style="margin-bottom:0">' + [['light', '☀️ Light'], ['dark', '🌙 Dark'], ['auto', '📱 Auto']].map(function (o) {
      return '<button role="radio" aria-checked="' + (cur === o[0]) + '" class="' + (cur === o[0] ? 'on' : '') + '" data-a="theme" data-v="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function row(a, ic, label, note, extra) { return '<button class="setrow" data-a="' + a + '"' + (extra || '') + '><span class="ic" aria-hidden="true">' + ic + '</span><span class="grow">' + label + '</span>' + (note != null && note !== '' ? '<span class="mute small num">' + esc(note) + '</span>' : '') + '<span class="go" aria-hidden="true">›</span></button>'; }
  function meView() {
    var m = me(), sm = simple(m), st = S.stats[m.id];
    var got = JF.BADGES.filter(function (b) { return st.badges[b.id]; }).length;
    var rows = '<div class="card rows">' + row('littles', '🧸', 'My little ones', JF.littlesOf(S, m.id).length || '') +
      row('badges', '🏰', sm ? 'My stickers' : 'Badges', sm ? got : got + ' of ' + JF.BADGES.length) +
      row('earned', '📜', 'Everything I earned') + row('prayers', '🙏', 'Prayer wall') + row('look', '🎨', 'Look') + '</div>';
    return '<div class="kidcol">' + jarsCard(m) + goalCard(m) + rows + '</div>';
  }
  function prayerRows(canAnswer) {
    var pr = S.prayers.filter(function (p) { return !p.ans; }), ans = canAnswer ? S.prayers.filter(function (p) { return p.ans; }).slice(0, 5) : [];
    function prow(p) { var who = S.byId[p.by]; return '<div class="prayer' + (p.ans ? ' ans' : '') + '">' + (who ? av(who, 'sm') : '<span class="av sm">🙏</span>') + '<div class="grow"><div class="txt">' + esc(p.text) + '</div>' + (p.ans ? '<div class="amen">🙌 Answered</div>' : '') + '</div>' + (p.ans || !canAnswer ? '' : '<button class="btn sm alt" data-a="answered" data-v="' + esc(p.id) + '" aria-label="Mark as answered">🙌</button>') + '</div>'; }
    return (pr.length ? pr.map(prow).join('') : '<div class="empty">Nothing yet. Add something to pray about.</div>') + (ans.length ? '<div class="small mute" style="font-weight:800;margin:12px 0 2px">Answered</div>' + ans.map(prow).join('') : '');
  }
  function verseCard(edit) {
    var wv = weekVerse(), fromPlan = !!JF.weekVerse(planAt(), S.today), can = edit && !fromPlan;
    return wv ? '<div class="verse"' + (can ? ' data-a="verse" role="button" tabindex="0"' : '') + '><div class="small" style="font-weight:800;opacity:.85;margin-bottom:8px">Verse of the week' + (fromPlan ? ' · from the Bible plan' : '') + '</div><q>' + esc(JF.verseText(wv.t)) + '</q><div class="ref">' + esc(wv.ref || '') + '</div></div>' : (can ? '<button class="card" style="width:100%" data-a="verse">＋ Add a verse of the week</button>' : '');
  }
  function weekVerse() {
    var pv = JF.weekVerse(planAt(), S.today);
    if (pv) return pv;
    return S.set.verse ? { t: S.set.verse, ref: S.set.verseRef || '' } : null;
  }
  /* ---------- jars ---------- */
  // Give, Save and Spend in Rp, with the money that is not divided yet on top.
  function jarsCard(m, forParent) {
    var st = S.stats[m.id], j = st.jars, sm = simple(m) && !forParent, top = Math.max(1, j.give, j.save, j.spend), anim = V.jarAnim === m.id;
    var cells = ['give', 'save', 'spend'].map(function (k) {
      return '<div class="jar ' + k + (anim ? ' fillup' : '') + '"><div class="jic" style="--f:' + Math.round(j[k] / top * 100) + '%"><span aria-hidden="true">' + JAR[k][0] + '</span></div><b class="num">' + esc(rpOf(j[k])) + '</b><span>' + JAR[k][1] + '</span></div>';
    }).join('');
    var un = j.unsorted > 0 ? (forParent ? '<button class="btn wide divide" data-a="divide" data-m="' + esc(m.id) + '">💰 Divide with ' + esc(m.name) + ' · ' + esc(rpOf(j.unsorted)) + '</button>'
      : '<button class="btn wide divide" data-a="divide" data-m="' + esc(m.id) + '">💰 Divide my money · ' + esc(rpOf(j.unsorted)) + '</button>') : '';
    var wait = forParent ? '' : JF.jobsWaiting(S).filter(function (e) { return e.d.m === m.id; }).map(function (e) {
      return '<div class="waitjob"><span aria-hidden="true">' + esc(e.d.emoji || '⭐') + '</span><div class="grow"><b>' + esc(e.d.title + ', ' + rpOf(e.d.c)) + '</b><small>Waiting for Mama or Papa to say OK</small></div></div>';
    }).join('');
    return '<div class="card jars-card' + (sm ? ' big' : '') + '"><div class="row" style="margin-bottom:10px"><h3 class="grow">' + (forParent ? 'Money jars' : 'My money') + '</h3>' + (j.unsorted > 0 ? '<span class="tag wait">💰 ' + esc(rpOf(j.unsorted)) + ' to divide</span>' : '') + '</div><div class="jars">' + cells + '</div>' + un + wait + '</div>';
  }
  /* ---------- little ones ---------- */
  function littleCard(m, forParent) {
    var ls = JF.littlesOf(S, m.id);
    return '<div class="card"><div class="row" style="margin-bottom:8px"><h3 class="grow">' + (forParent ? esc(m.name) + '\'s little ones' : 'My little ones') + '</h3><button class="btn sm alt" data-a="addlittle" data-m="' + esc(m.id) + '">＋ Add</button></div>' +
      (ls.length ? '<div class="littles">' + ls.map(function (l) {
        return '<button class="little" data-a="editlittle" data-v="' + esc(l.id) + '" aria-label="' + esc('Change ' + l.name) + '"><span class="e" aria-hidden="true">' + esc(l.emoji || '🧸') + '</span><span class="n">' + esc(l.name) + '</span></button>';
      }).join('') + '</div>' : '<div class="empty" style="padding:8px">Add the plush friends you take care of.</div>') + '</div>';
  }
  /* ---------- history: money moves and star moves ---------- */
  // cur 'star', 'money' or 'coin' (the old coins, before the money system)
  function hv(n, cur) {
    var sign = n > 0 ? '+' : n < 0 ? '−' : '', a = Math.abs(n);
    return cur === 'star' ? sign + a + ' ⭐' : cur === 'money' ? sign + rpOf(a) : sign + a;
  }
  function historyOf(id) {
    var k = S.byId[id], hist = [], cut = S.econFrom, cutDay = S.econ ? JF.dayOf(cut) : '9999-12-31', old = S.econ ? 'money' : 'coin';
    S.dones.forEach(function (e) {
      if (e.d.m !== id) return;
      var v;
      if (e.st !== 'ok') v = e.undone ? 'undone' : e.st === 'wait' ? 'waiting' : e.st === 'lost' ? 'taken' : 'not yet';
      else if (e.ts < cut) v = hv(Number(e.d.c) || 0, old);
      else { var kd = JF.doneKind(S, e); v = kd === 'job' ? hv(Number(e.d.c) || 0, 'money') + ' · ' + hv(JF.JOB_STARS, 'star') : hv(JF.doneStars(kd, e.d.c), 'star'); }
      hist.push({ ts: e.ts, t: (e.d.emoji || '') + ' ' + e.d.title, c: v });
    });
    S.bibles.forEach(function (e) { if (e.d.m === id && !e.undone && !e.lost && e.d.what !== 'note') hist.push({ ts: e.ts, t: (e.d.what === 'pray' ? '🙏 Prayed' : '📖 ' + (JF.readVer(k, S.today) === 'younger' ? 'Listened' : 'Read')) + ' · ' + fmtDay(e.d.day, { day: 'numeric', month: 'short' }), c: hv(JF.BIBLE_COINS[e.d.what], e.ts < cut ? old : 'star') }); });
    S.bonuses.forEach(function (e) {
      if (e.d.m !== id) return;
      var cur = e.ts < cut ? old : e.d.cur === 'money' ? 'money' : 'star', c = Number(e.d.c) || 0;
      var lab = cur === 'money' && e.d.jar === 'save' ? '🐷 ' + (e.d.why || 'Saving bonus') : (c > 0 ? (cur === 'money' ? '💵 Money bonus' : '⭐ Bonus') : '➖ Taken back') + (e.d.why ? ' for ' + e.d.why : '');
      hist.push({ ts: e.ts, t: lab, c: hv(c, cur) });
    });
    S.buys.forEach(function (e) { if (e.d.m === id) hist.push({ ts: e.ts, t: (e.d.emoji || '🎁') + ' Got ' + kidText(e.d.title), c: e.st === 'refunded' ? 'refunded' : hv(-(Number(e.d.c) || 0), e.ts < cut ? old : 'star') }); });
    S.cash.forEach(function (e) {
      if (e.d.m !== id) return;
      var lab = e.ts < cut ? '💵 Paid out ' + JF.rp(e.d.rp) : e.d.jar === 'give' ? '💝 Offering for Sunday school' : '💵 From the ' + (JF.JAR_NAMES[e.d.jar] || 'Spend') + ' jar';
      hist.push({ ts: e.ts, t: lab, c: '−' + JF.rp(e.d.rp) });
    });
    S.jars.forEach(function (e) {
      if (e.d.m !== id || e.ts < cut) return;
      hist.push({ ts: e.ts, t: '🫙 Divided into jars', sub: '💝 ' + rpOf(e.d.give) + ' · 🐷 ' + rpOf(e.d.save) + ' · 🛍️ ' + rpOf(e.d.spend), c: rpOf((Number(e.d.give) || 0) + (Number(e.d.save) || 0) + (Number(e.d.spend) || 0)) });
    });
    S.stats[id].hits.forEach(function (h) { hist.push({ ts: JF.dayEndTs(h.day), t: '🔥 ' + h.n + '-day streak bonus', c: hv(h.c, h.day < cutDay ? old : 'star') }); });
    return hist.sort(function (a, b) { return b.ts - a.ts; });
  }
  function histRows(hist, n) {
    return hist.length ? hist.slice(0, n).map(function (h) { return '<div class="li"><div class="grow"><div class="txt">' + esc(h.t) + '</div><div class="mute small">' + esc(when(h.ts)) + (h.sub ? ' · ' + esc(h.sub) : '') + '</div></div><b class="num" style="text-align:right">' + esc(h.c) + '</b></div>'; }).join('') : '<div class="empty">Nothing yet.</div>';
  }

  // A kid's savings goals, in Rp. Only the Save jar counts.
  // The Save money fills the first goal, then the next. forParent is the parent's view of a kid.
  function goalCard(m, forParent) {
    var st = S.stats[m.id], list = st.goals || [], sm = simple(m) && !forParent;
    if (!list.length) {
      if (forParent) return '<div class="card"><div class="row"><span style="font-size:30px">🐷</span><div class="grow"><h3>No savings goal yet</h3><div class="mute small">' + esc(m.name) + ' has not set one.</div></div><button class="btn sm alt" data-a="goal" data-m="' + esc(m.id) + '">Set one</button></div></div>';
      if (isParent()) return '';
      return '<div class="card"><div class="row"><span style="font-size:34px">🐷</span><div class="grow"><h3>Saving for something?</h3><div class="mute small">' + 'Set a goal and watch your Save jar grow toward it.' + '</div></div><button class="btn sm alt" data-a="goal" data-m="' + esc(m.id) + '">Set goal</button></div></div>';
    }
    var rows = list.map(function (x, i) {
      var g = x.g, edit = sm ? '' : '<button class="iconbtn" data-a="goal" data-m="' + esc(m.id) + '" data-g="' + esc(g.id) + '" aria-label="Edit ' + esc(g.title) + '">✏️</button>';
      var sub = x.done ? (forParent || isParent() ? '🎉 Ready to buy' : '🎉 You reached it! Ask Mama or Papa to take it out of your Save jar.')
        : (i === 0 || x.have > 0 ? JF.rp(x.need - x.have) + ' more to go' : 'Next, after ' + esc(list[i - 1].g.title));
      var buy = x.done && isParent() ? '<button class="btn sm" data-a="goalbuy" data-m="' + esc(m.id) + '" data-g="' + esc(g.id) + '">Bought it</button>' : '';
      return '<div class="goalrow"' + (i ? ' style="margin-top:14px;padding-top:14px;border-top:1px solid var(--line, rgba(0,0,0,.08))"' : '') + '>' +
        '<div class="row" style="margin-bottom:8px"><span style="font-size:' + (sm ? 40 : 30) + 'px">' + esc(g.emoji || '🐷') + '</span><div class="grow"><h3>' + esc(g.title) + '</h3>' +
        (sm ? '' : '<div class="mute small num">' + esc(JF.rp(x.have)) + ' of ' + esc(JF.rp(x.need)) + '</div>') + '</div>' + buy + edit + '</div>' +
        (sm ? stickerRow(x.pct) : '<div class="bar green"><i style="width:' + (x.pct * 100).toFixed(1) + '%"></i></div>') +
        '<p class="small' + (x.done ? '' : ' mute') + '" style="margin:8px 0 0;font-weight:' + (x.done ? 750 : 650) + (sm ? ';font-size:18px' : '') + '">' + sub + '</p></div>';
    }).join('');
    var add = list.length < JF.GOAL_MAX && (forParent || !isParent()) ? '<button class="link" data-a="goal" data-m="' + esc(m.id) + '" data-g="new">Add a goal</button>' : '';
    var head = forParent ? esc(m.name) + ' is saving for' : 'Saving for';
    return '<div class="card"><div class="row" style="margin-bottom:12px"><h3 class="grow">' + head + '</h3>' + add + '</div>' + rows + '</div>';
  }
  function fgoalCards() {
    return S.fgoals.map(function (g) {
      var p = JF.fgoalProgress(S, g), done = p.pct >= 1;
      return '<div class="card"><div class="row" style="margin-bottom:10px"><span style="font-size:34px">' + esc(g.emoji || '🎉') + '</span><div class="grow"><div class="mute small" style="font-weight:800">Family team goal</div><h3>' + esc(g.title) + '</h3></div></div><div class="bar"><i style="width:' + (p.pct * 100).toFixed(1) + '%"></i></div>' +
        (done ? '<p class="small" style="margin:10px 0 0;font-weight:750">🎉 You did it together! ' + (g.night ? esc(g.night === S.today ? 'It is tonight!' : 'See you on ' + fmtDay(g.night, { weekday: 'long', day: 'numeric', month: 'long' }) + '.') : 'Pick a night with Mama and Papa.') + '</p>' : '<p class="small mute" style="margin:8px 0 0;font-weight:650">Every star any of you earns counts.</p>') + '</div>';
    }).join('');
  }
  function badgeCard(m, onlyEarned) {
    var st = S.stats[m.id], list = JF.BADGES.filter(function (b) { return !onlyEarned || st.badges[b.id]; }), got = JF.BADGES.filter(function (b) { return st.badges[b.id]; }).length;
    return '<div class="card"><div class="row" style="margin-bottom:8px"><h3 class="grow">' + (onlyEarned ? 'My stickers' : 'Badges') + '</h3><span class="mute small num">' + got + ' of ' + JF.BADGES.length + '</span></div><div class="badges">' + (list.length ? list.map(function (b) {
      var on = st.badges[b.id];
      return '<button class="bdg ' + (on ? 'on' : 'off') + '" data-a="badge" data-v="' + b.id + '"><div class="b" aria-hidden="true">' + b.e + '</div>' + esc(b.t) + '</button>';
    }).join('') : '<div class="empty" style="width:100%;padding:8px">Finish a quest to get your first sticker.</div>') + '</div></div>';
  }

  function checkCelebrations() {
    var m = me(); if (!m || m.role !== 'kid' || U.$('.cele') || U.$('.veil')) return;
    var st = S.stats[m.id], key = m.id + '|', sm = simple(m);
    var nb = ['b7', 'b14', 'b31', 'mark31'].filter(function (b) { return st.badges[b]; }).length;
    if (ST.seen[key + 'lvl'] == null) { ST.seen[key + 'lvl'] = st.lv.lvl; ST.seen[key + 'sb'] = st.hits.length; ST.seen[key + 'bb'] = nb; ST.saveSeen(); return; }
    var lvlUp = !sm && st.lv.lvl > (ST.seen[key + 'lvl'] || 1);
    var sb = st.hits.length > (ST.seen[key + 'sb'] || 0) ? st.hits[st.hits.length - 1] : null;
    var bb = nb > (ST.seen[key + 'bb'] || 0) ? ['b7', 'b14', 'b31', 'mark31'].filter(function (b) { return st.badges[b]; }).pop() : '';
    ST.seen[key + 'lvl'] = Math.max(ST.seen[key + 'lvl'] || 1, st.lv.lvl); ST.seen[key + 'sb'] = st.hits.length; ST.seen[key + 'bb'] = Math.max(ST.seen[key + 'bb'] || 0, nb); ST.saveSeen();
    var queue = [];
    if (sb) queue.push(['🔥', sb.n + '-day streak!', 'You earned ' + sb.c + ' bonus ' + 'stars' + ' for keeping it going.']);
    if (bb) { var bd = JF.BADGES.filter(function (b) { return b.id === bb; })[0]; queue.push([bd.e, bd.t + '!', bb === 'b31' ? 'You did the whole December plan. God is proud of you, and so are we.' : bb === 'mark31' ? 'You did the whole January plan. God is proud of you, and so are we.' : 'You keep coming back to God\'s Word. Keep going!']); }
    if (lvlUp) queue.push([m.emoji, 'Level ' + st.lv.lvl + '!', 'You are now a ' + st.lv.title + '.']);
    (function next() { var x = queue.shift(); if (x) U.celebrate(x[0], x[1], x[2], next); })();
  }
  /* ================= parent: Tonight ================= */
  function famStartCard() {
    var pl = planAt();
    if (!pl) return '<div class="card"><h3>Family time</h3><p class="mute" style="font-weight:600;margin:6px 0 0">The Bible plan did not load on this device. Close JFam and open it again while online.</p></div>' + myReadingCard();
    var pn = planNow(), d = pn.d, done = pn.state === 'in' && allMarked(S.today), title = d.title, sub = d.ref, btn, line = 'Five minutes, one phone on the table, all of you together.';
    if (pn.state === 'before') { sub = 'Starts on ' + fmtDay(pl.from, { weekday: 'long', day: 'numeric', month: 'long' }); btn = 'Peek at day 1'; }
    else if (pn.state === 'after') { title = JF.month(pl) + ' plan finished'; sub = 'Every day is still here to read again.'; btn = 'Read a day again'; line = ''; }
    else btn = done ? 'Read it again' : 'Start family time';
    return '<section class="night"><div class="row" style="gap:14px"><span class="big" aria-hidden="true">' + esc(d.emoji) + '</span><div class="grow"><h2>' + esc(title) + '</h2><div class="sub">' + esc(sub) + '</div></div></div>' +
      (done ? '<div class="line">✓ Done tonight</div>' : line ? '<div class="line">' + line + '</div>' : '') +
      '<button class="nbtn" data-a="' + (pn.state === 'after' ? 'pickday' : 'ftstart') + '">' + btn + '</button></section>' + myReadingCard();
  }
  // A parent's own reading: the yearly plan and the study notes for the family passage.
  function myReadingCard() {
    var yp = JF.yearFor(S.today), out = '';
    if (yp) {
      var yo = JF.yearOf(S, me().id, yp), sub, sp = mySpot(yp, yo);
      if (sp) sub = 'Pick up at ' + JF.spotLabel(sp);
      else if (yo.waiting.length) sub = 'Day ' + (JF.daysBetween(yp.from, yo.next) + 1) + ' is waiting for you';
      else if (S.today > yp.to) sub = 'Finished. ' + yo.count + ' of ' + yo.total + ' days read.';
      else if (S.today >= yp.from && yo.full(S.today)) sub = '✓ Done today. ' + yo.count + ' of ' + yo.total + ' days.';
      else { var yd = JF.yearDay(yp, yo.next); sub = yd ? yd.reads.map(function (r) { return r.ref; }).join(', ') : ''; }
      out += bigRow('📖', yp.title, sub, 'data-a="yopen"');
    }
    out += bigRow('🕯️', 'Study the family passage', 'Tonight\'s reading, with notes just for you', 'data-a="bself"');
    return '<section class="card rows"><h3 style="margin:12px 0 2px">My own reading</h3>' + out + '</section>';
  }
  function jobsCard(list, kid) {
    if (!list.length) return '';
    return '<section class="card jobsok"><div class="row"><h3 class="grow">Paid jobs waiting for your OK</h3>' + (list.length > 1 ? '<button class="btn sm ok" data-a="okall"' + (kid ? ' data-v="' + esc(kid) + '"' : '') + '>OK all</button>' : '') + '</div>' + list.map(function (e) {
      return '<div class="need">' + av(S.byId[e.d.m]) + '<div class="grow"><div class="t">' + esc((e.d.emoji || '') + ' ' + e.d.title) + '</div><div class="s">' + esc(name(e.d.m) + ', ' + rpOf(e.d.c) + (e.d.day === S.today ? '' : ', ' + dayLabel(e.d.day))) + '</div></div><div class="acts"><button class="btn sm no" data-a="reject" data-e="' + esc(e.id) + '"' + (kid ? ' data-k="' + esc(kid) + '"' : '') + '>Not yet</button><button class="btn sm ok" data-a="okjob" data-e="' + esc(e.id) + '">OK</button></div></div>';
    }).join('') + '</section>';
  }
  function treatsCard() {
    if (!S.toGive.length) return '';
    return '<section class="card needs-card"><h3>Treats to hand over</h3>' + S.toGive.map(function (e) {
      return '<div class="need">' + av(S.byId[e.d.m]) + '<div class="grow"><div class="t">' + esc(e.d.emoji || '🎁') + ' ' + esc(e.d.title) + '</div><div class="s">' + esc(name(e.d.m)) + ' got this ' + esc(when(e.ts)) + '</div></div><div class="acts"><button class="btn sm no" data-a="refund" data-e="' + esc(e.id) + '">Refund</button><button class="btn sm" data-a="give" data-e="' + esc(e.id) + '">Handed over</button></div></div>';
    }).join('') + '</section>';
  }
  function reachedGoals() { return S.fgoals.filter(function (g) { return JF.fgoalProgress(S, g).pct >= 1; }); }
  function bigRow(ic, t, s, attrs) { return (attrs ? '<button class="bigrow" ' + attrs + '>' : '<div class="bigrow">') + '<span class="ic" aria-hidden="true">' + ic + '</span><span class="grow"><b>' + esc(t) + '</b><small>' + esc(s) + '</small></span>' + (attrs ? '<span class="go" aria-hidden="true">›</span></button>' : '</div>'); }
  function offerKids() { return S.kids.filter(function (k) { return S.stats[k.id].jars.give > 0; }); }
  function familyRows() {
    var out = reachedGoals().map(function (g) {
      var id = ' data-v="' + esc(g.id) + '"', p = JF.fgoalProgress(S, g);
      if (!g.night) return bigRow(esc(g.emoji || '🎉'), g.title + ', earned', p.n + ' of ' + g.target + ' stars. Pick a night.', 'data-a="picknight"' + id);
      var row = bigRow(esc(g.emoji || '🎉'), g.title, (g.night === S.today ? 'Tonight!' : (g.night < S.today ? 'Was on ' : 'On ') + fmtDay(g.night, { weekday: 'long', day: 'numeric', month: 'long' })), 'data-a="picknight"' + id);
      return row + (S.today >= g.night ? '<button class="btn wide" data-a="nextgoal"' + id + ' style="margin:8px 0">Done, set the next goal</button>' : '');
    }).join('');
    var off = offerKids();
    if (off.length) out += bigRow('💝', 'Offering for Sunday school', off.map(function (k) { return k.name + ' ' + rpOf(S.stats[k.id].jars.give); }).join(', '), 'data-a="offering"');
    return out ? '<section class="card rows">' + out + '</section>' : '';
  }
  function tonightNotes() {
    var out = JF.nextBirthdays(S, S.today).filter(function (b) { return b.inDays <= 21; }).map(function (b) {
      return '<div class="banner info"><span class="grow">🎂 ' + esc(b.m.name) + ' turns ' + b.age + (b.inDays === 0 ? ' today!' : b.inDays === 1 ? ' tomorrow.' : ' in ' + b.inDays + ' days.') + '</span></div>';
    }).join('');
    if (!ST.demo && !S.parents.some(function (p) { return p.pin; })) out += '<div class="banner info"><span class="grow">No parent PIN is set yet. Open Family, tap your name and choose Set a PIN, so only parents can use the parent buttons.</span></div>';
    var end = JF.planEnding(S.today);
    if (end) out += '<div class="banner info"><span class="grow">The Bible plan ' + (end < S.today ? 'ended' : 'ends') + ' on ' + esc(fmtDay(end, { day: 'numeric', month: 'long' })) + '. Ask Claude to write the next one.</span></div>';
    return out;
  }
  function doneExtra(e) {
    var out = [];
    if (e.d.thanks && e.d.thanks.length) out.push('Thankful for ' + thanksText(e.d));
    else if (e.d.text) out.push(e.d.text);
    if (e.d.little && e.d.little.length) out.push(littleText(e.d.little));
    return out.join(' · ');
  }
  // A done quest in a parent's list, with "Not yet".
  function doneItem(e, kid) {
    var ex = doneExtra(e);
    return '<div class="doneitem">' + av(S.byId[e.d.m], 'sm') + '<div class="grow"><div class="t">' + esc(e.d.emoji || '') + ' ' + esc(e.d.title) + '</div><div class="s">' + esc(name(e.d.m)) + ' · ' + esc(clock(e.ts)) + ' · ' + esc(doneTxt(e)) + (ex ? '<br>' + esc(ex) : '') + '</div></div><button class="btn sm no" data-a="reject" data-e="' + esc(e.id) + '"' + (kid ? ' data-k="' + esc(e.d.m) + '"' : '') + '>Not yet</button></div>';
  }
  function doneOn(day, mid) {
    return S.dones.filter(function (e) { var m = S.byId[e.d.m]; return e.d.day === day && e.st === 'ok' && m && m.role === 'kid' && (!mid || e.d.m === mid); }).sort(function (a, b) { return b.ts - a.ts; });
  }
  function doneList() {
    var y = JF.addDays(S.today, -1), t = doneOn(S.today), old = doneOn(y), n = t.length + old.length;
    var back = S.dones.filter(function (e) { return (e.d.day === S.today || e.d.day === y) && e.st === 'no' && !e.undone && S.byId[e.d.m]; });
    var room = V.allDone ? n : 6, first = t.slice(0, room), rest = old.slice(0, Math.max(0, room - first.length));
    var body = first.map(function (e) { return doneItem(e); }).join('') + (rest.length ? '<div class="small mute subday">Yesterday</div>' + rest.map(function (e) { return doneItem(e); }).join('') : '') +
      (n > room ? '<button class="btn alt wide" data-a="alldone" style="margin-top:8px">Show all ' + n + '</button>' : '') +
      back.map(function (e) { return '<div class="doneitem">' + av(S.byId[e.d.m], 'sm') + '<div class="grow"><div class="t">' + esc(e.d.emoji || '') + ' ' + esc(e.d.title) + '</div><div class="s">' + esc(name(e.d.m)) + ' · sent back' + (e.why && e.why !== 'Undone' ? ', ' + esc(e.why) : '') + '</div></div><span class="tag no2">Not yet</span></div>'; }).join('');
    return '<div class="sec"><h2>Done today and yesterday</h2></div><div class="card">' + (body || '<div class="empty">Nothing done yet.</div>') + '</div>';
  }
  function tonightView() {
    var kids = S.kids.map(function (k) {
      var list = mainOf(JF.dayPlan(S, k, S.today));
      return '<button class="kidmini" data-a="kid" data-v="' + esc(k.id) + '"><span aria-hidden="true">' + esc(k.emoji) + '</span><span><b>' + esc(k.name) + '</b><small class="num">' + countDone(list) + ' of ' + list.length + ' done</small></span></button>';
    }).join('');
    var left = famStartCard() + jobsCard(JF.jobsWaiting(S)) + treatsCard() + familyRows() + tonightNotes();
    var right = (kids ? '<div class="kidminis">' + kids + '</div>' : '<div class="card"><div class="empty">Add a child in Family to start quests.</div></div>') + doneList();
    return '<div class="grid2"><div>' + left + '</div><div>' + right + '</div></div>';
  }
  function thanksText(d) {
    var out = (d.thanks || []).map(function (k) {
      if (/^l:/.test(k)) { var l = S.recs.little[k.slice(2)]; return l ? (l.emoji || '🧸') + ' ' + l.name : ''; }
      var t = JF.THANKS.filter(function (x) { return x[0] === k; })[0]; return t ? t[1] + ' ' + t[2] : '';
    }).filter(Boolean);
    if (d.text && JF.askKind({ title: d.title }) === 'thanks') out.push('✏️ ' + d.text);
    return out.join(', ');
  }
  // "Bun: Fed, Hugged · Teddy: Tucked in"
  function littleText(list) {
    return (list || []).map(function (x) {
      var l = S.recs.little[x.id], did = (x.did || []).map(function (k) { var a = JF.LITTLE_DO.filter(function (y) { return y[0] === k; })[0]; return a ? a[2] : ''; }).filter(Boolean);
      return (l ? (l.emoji || '🧸') + ' ' + l.name : 'A little one') + (did.length ? ' ' + did.join(', ') : '');
    }).join(' · ');
  }
  // Each kid's Give jar, one button per kid and one for all.
  function offeringSheet() {
    liveSheet('Offering for Sunday school', function () {
      var off = offerKids();
      if (!off.length) return '<div class="empty"><span class="big">💝</span>All given. Thank you!</div>';
      return '<p class="mute" style="font-weight:650;margin-top:0">Give the money in real life, then record it here. It comes out of the Give jar.</p>' + off.map(function (k) {
        return '<button class="btn alt wide" data-a="offer" data-m="' + esc(k.id) + '" style="margin-bottom:12px">' + esc(k.emoji + ' ' + k.name + ', ' + rpOf(S.stats[k.id].jars.give)) + '</button>';
      }).join('') + '<button class="btn wide" data-a="offer">Give all of them</button>';
    });
  }
  function offer(mid) {
    var F = JF.build(ST.log), list = F.kids.filter(function (k) { return (!mid || k.id === mid) && F.stats[k.id].jars.give > 0; }), total = 0;
    list.forEach(function (k) { var c = F.stats[k.id].jars.give; total += c; ST.add('cash', { m: k.id, c: c, rp: c * F.coinRp, jar: 'give', why: 'Offering for Sunday school' }); });
    if (total) U.toast('Recorded ' + JF.rp(total * F.coinRp) + ' as offering for Sunday school');
  }

  /* ================= parent: Family pages ================= */
  function backLink() { return '<button class="backlink" data-a="fam">‹ Family</button>'; }
  function pageView() {
    var body = V.page === 'days' ? daysPage() : V.page === 'prayer' ? '<button class="btn wide" data-a="addpray" style="margin-bottom:14px">＋ Add a prayer</button><div class="card">' + prayerRows(true) + '</div>' : V.page === 'lists' ? listsView() : rewardsPage();
    return backLink() + body;
  }
  function daysPage() {
    var all = JF.planList();
    if (!all.length) return '<div class="card"><div class="empty"><span class="big">📖</span>The Bible plan did not load on this device. Close JFam and open it again while online.</div></div>';
    var pl = JF.plans[V.daysPlan] || planAt();
    var chips = all.length > 1 ? '<div class="chips" style="margin-bottom:12px">' + all.map(function (p) { return '<button class="chip' + (p.id === pl.id ? ' on' : '') + '" data-a="daysplan" data-v="' + esc(p.id) + '">' + esc(JF.month(p)) + '</button>'; }).join('') + '</div>' : '';
    var cards = S.kids.map(function (k) {
      var st = S.stats[k.id], ver = JF.readVer(k, S.today), count = 0, cells = pl.days.map(function (d, i) {
        var b = JF.bibleOf(S, k.id, d.day, pl.id), n = (b.read ? 1 : 0) + (b.pray ? 1 : 0), fut = d.day > S.today;
        if (n) count++;
        return '<button class="bcell ' + (n === 2 ? 'full' : n ? 'part' : '') + (d.day === S.today ? ' today' : '') + (fut ? ' fut' : '') + '" data-a="bcell" data-m="' + esc(k.id) + '" data-d="' + esc(d.day) + '" data-p="' + esc(pl.id) + '" aria-label="' + esc(k.name + ', ' + fmtDay(d.day, { day: 'numeric', month: 'long' }) + ': ' + (b.read ? (ver === 'younger' ? 'listened, ' : 'read, ') : '') + (b.pray ? 'prayed, ' : '') + (b.note ? 'has an answer' : n ? '' : 'nothing yet')) + '"><span class="num">' + (i + 1) + '</span><span class="ic" aria-hidden="true">' + (b.read ? (ver === 'younger' ? '👂' : '📖') : '') + (b.pray ? '🙏' : '') + (b.note ? '✍️' : '') + '</span></button>';
      }).join('');
      return '<div class="card"><div class="row" style="margin-bottom:10px">' + av(k, 'lg') + '<div class="grow"><h3>' + esc(k.name) + '</h3><div class="mute small" style="font-weight:700">' + (ver === 'younger' ? 'Little kid version, listens' : 'Big kid version, reads') + '</div></div></div>' +
        '<div class="row" style="flex-wrap:wrap;margin-bottom:12px"><span class="tk on">🔥 ' + st.bibleStreak + ' in a row</span><span class="tk">⭐ best ' + st.bibleBest + '</span><span class="tk">' + count + ' of ' + pl.days.length + ' days</span></div><div class="bgrid">' + cells + '</div>' +
        '<p class="mute small" style="margin:10px 0 0;font-weight:650">' + (ver === 'younger' ? '👂 listened' : '📖 read') + ' · 🙏 prayed · ✍️ wrote an answer. Tap a day to see it.</p></div>';
    }).join('') || '<div class="card"><div class="empty">Add a child in Family to follow their Bible time.</div></div>';
    return chips + '<div class="grid2 even">' + cards + '</div>';
  }
  function cellSheet(mid, day, plan) {
    var k = S.byId[mid], pl = JF.plans[plan] || planAt(day), pd = JF.planDay(pl, day); if (!k || !pd) return;
    var b = JF.bibleOf(S, mid, day, pl.id), young = JF.readVer(k, S.today) === 'younger';
    function line(ok, ic, label, e) { return '<div class="li"><span style="font-size:26px">' + ic + '</span><div class="grow"><div class="txt">' + label + '</div>' + (ok ? '<div class="mute small">' + esc(when(e.ts)) + '</div>' : '') + '</div><span class="tag ' + (ok ? 'ok' : '') + '">' + (ok ? '✓ Done' : 'Not yet') + '</span></div>'; }
    var t = S.talk[day] && S.talk[day].by[mid];
    var body = '<div class="row" style="margin-bottom:6px">' + av(k, 'lg') + '<div class="grow"><b style="font-size:19px">' + esc(pd.d.emoji + ' ' + pd.d.title) + '</b><div class="mute small">' + esc(pd.d.ref + ' · ' + fmtDay(day, { weekday: 'long', day: 'numeric', month: 'long' })) + '</div></div></div>' +
      '<div class="card" style="margin-top:12px">' + line(!!b.read, young ? '👂' : '📖', young ? 'Listened' : 'Read', b.read) + line(!!b.pray, '🙏', 'Prayed', b.pray) + '</div>' +
      '<label class="f">' + esc(k.name) + '\'s own note</label>' + (b.note && b.note.d.note ? '<div class="card flat" style="white-space:pre-wrap;font-weight:600;margin:0">' + esc(b.note.d.note) + '</div>' : '<p class="mute" style="font-weight:600;margin:0">Nothing written for this day.</p>') +
      '<label class="f">Family question</label><div class="fam" style="margin:0"><p>' + esc(pd.d.family) + '</p></div>' +
      (t ? '<p style="font-weight:700">' + esc(k.name + ': ' + (t.d.t || 'Shared out loud')) + '</p>' : '') +
      '<div class="foot"><button class="btn" data-x="open">Family time for this day</button></div>';
    var v = U.sheet(k.name + ', ' + fmtDay(day, { day: 'numeric', month: 'short' }), body);
    U.$('[data-x="open"]', v).onclick = function () { U.closeSheet(); openFt(day); };
  }
  // Pick any day of the latest plan to read again, after it has finished.
  function pickDaySheet() {
    var pl = planAt(); if (!pl) return;
    var v = U.sheet('Read a day again', '<div class="card dlist">' + dayRows(pl, S.kids) + '</div>');
    v.addEventListener('click', function (e) { var b = e.target.closest('[data-day]'); if (b) { U.closeSheet(); openFt(b.getAttribute('data-day')); } });
  }
  function dayRows(pl, kids) {
    return pl.days.map(function (d) {
      var n = 0; kids.forEach(function (k) { var b = JF.bibleOf(S, k.id, d.day, pl.id); n += (b.read ? 1 : 0) + (b.pray ? 1 : 0); });
      return '<button class="li" data-a="bday" data-day="' + esc(d.day) + '" data-d="' + esc(d.day) + '"><span style="font-size:28px" aria-hidden="true">' + esc(d.emoji) + '</span><div class="grow"><div class="txt">' + esc(d.title) + '</div><div class="mute small">' + esc(fmtDay(d.day, { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + d.ref) + '</div></div><span class="tag ' + (n && n === kids.length * 2 ? 'ok' : '') + '">' + (n && n === kids.length * 2 ? '✓ Done' : n ? 'Started' : 'Open') + '</span></button>';
    }).join('');
  }
  function questList(m) {
    var list = JF.questsFor(S, m, S.today), part = '';
    if (!list.length) return '<div class="card"><div class="empty">No quests today.</div></div>';
    return list.map(function (x) { var p = JF.part(x.q.part), h = p !== part ? partHead(p) : ''; part = p; return h + questRow(x, m, true); }).join('');
  }
  function kidSheet(id) {
    var kid = S.byId[id]; if (!kid) return;
    liveSheet(kid.name, function () {
      var k = S.byId[id], st = S.stats[id], ver = JF.readVer(k, S.today), sm = JF.simple(k, S.today), m = ' data-m="' + esc(id) + '"';
      var wait = JF.jobsWaiting(S).filter(function (e) { return e.d.m === id; });
      var yest = doneOn(JF.addDays(S.today, -1), id);
      return '<div class="row" style="margin-bottom:6px">' + av(k, 'lg') + '<div class="grow"><b style="font-size:19px">Level ' + st.lv.lvl + ' ' + esc(st.lv.title) + '</b><div class="mute small num">⭐ ' + st.stars + ' stars · ' + esc(rpOf(st.coins)) + ' in jars · 🔥 ' + st.streak + (st.streak === 1 ? ' day · ' : ' days · ') + st.done + ' quests done</div><div class="mute small num">📖 ' + st.bibleStreak + ' Bible days in a row · ' + st.bibleDays + ' days done</div><div class="mute small num">Given out so far ' + esc(JF.rp(st.paidRp)) + '</div></div></div>' +
        jobsCard(wait, id) +
        '<div style="margin-top:12px">' + jarsCard(k, true) + '</div><div class="foot kacts" style="margin-top:0"><button class="btn alt" data-a="kbonus"' + m + '>⭐ Bonus</button><button class="btn alt" data-a="kpay"' + m + '>💵 Give money out</button><button class="btn alt" data-a="ksave"' + m + '>🐷 Saving bonus</button><button class="btn alt" data-a="kreward"' + m + '>🎁 Get a reward</button></div>' +
        '<div style="margin-top:12px">' + goalCard(k, true) + '</div>' +
        '<label class="f">Bible reading</label>' + U.chips('read', [['older', 'Big kid'], ['younger', 'Little kid']], ver) +
        '<label class="f">How JFam looks for ' + esc(k.name) + '</label>' + U.chips('simple', [['0', 'Full, levels and jars'], ['1', 'Simple, pictures and stars']], sm ? '1' : '0') +
        '<div style="margin-top:16px">' + littleCard(k, true) + '</div>' +
        '<div class="sec" style="margin-top:18px"><h2>Today</h2></div>' + questList(k) +
        (yest.length ? '<div class="sec"><h2>Yesterday</h2></div><div class="card">' + yest.map(function (e) { return doneItem(e, true); }).join('') + '</div>' : '') +
        '<div class="sec"><h2>History</h2></div><div class="card">' + histRows(historyOf(id), 60) + '</div>';
    }, {
      onChip: function (g, val) {
        if (g !== 'read' && g !== 'simple') return;
        var cur = S.byId[id]; if (!cur) return;
        var o = copy(cur); if (g === 'read') o.read = val; else o.simple = Number(val);
        ST.rec('member', o); U.toast('Saved');
      }
    });
  }
  /* ================= bible time ================= */
  function openBible(day) { if (!me()) return; hush(); V.screen = 'bible'; V.bible = { day: day || null }; V.stripFix = true; window.scrollTo(0, 0); render(); }
  // Parents read on their own: the same plan with study notes. Private, no stars, no ticks.
  function openSelf() { hush(); V.screen = 'bible'; V.bible = { day: null, self: true }; V.stripFix = true; window.scrollTo(0, 0); render(); }
  // Private notes stay in this device's storage and are never synced. A failed save says so.
  function noteKey(day) { return 'jf-self|' + (me() ? me().id : '') + '|' + day; }
  function noteGet(day) { try { return localStorage.getItem(noteKey(day)) || ''; } catch (e) { return ''; } }
  function noteSave(day, t, quiet) {
    try {
      if (t) localStorage.setItem(noteKey(day), t); else localStorage.removeItem(noteKey(day));
      var h = U.$('#deepHint'); if (h) h.textContent = t ? 'Saved on this iPhone/iPad only' : 'Stays on this iPhone/iPad only';
      var s = U.$('#deepSaved'); if (s) s.style.display = t ? '' : 'none';
      if (!quiet) U.toast(t ? 'Saved on this device' : 'Note cleared');
    } catch (e) { U.toast('The note could not be saved on this device. Storage may be full or blocked.', true); }
  }
  function deepNote(s) { return esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>'); }
  function selfScreen(pl, head) {
    var pn = JF.planDay(pl, S.today), day = V.bible.day || (pn.state === 'after' ? pl.days[pl.days.length - 1].day : pn.day);
    var pd = JF.planDay(pl, day), d = pd.d; day = d.day;
    var strip = stampsFor(pl, me(), day);
    var titleCard = '<div class="bt" style="--c:' + col(me()) + ';margin-bottom:14px"><span class="kick">📖 Day ' + (pd.i + 1) + ' of ' + pl.days.length + ' · On my own</span><div class="main" style="margin-bottom:0"><div class="big" aria-hidden="true">' + esc(d.emoji) + '</div><div class="grow"><h2>' + esc(d.title) + '</h2><div class="ref">' + esc(d.ref) + '</div></div></div></div>';
    var X = window.JFDeep, e = X && X[day], body;
    if (!e) body = '<div class="card"><p style="font-weight:650;margin:0">' + (X ? 'The study notes for this day are not written yet.' : 'The study notes for this day did not load. Close JFam and open it again while online.') + '</p></div>';
    else {
      var sec = function (cls, lab, inner) { return '<div class="sticker ' + cls + '"><span class="lab">' + lab + '</span>' + inner + '</div>'; };
      body = sec('story', '🏛️ Background', '<p>' + deepNote(e.context) + '</p>') +
        sec('think', '🔍 Verse by verse', (e.verses || []).map(function (x) { return '<p><b>' + esc(x.v) + '</b> ' + deepNote(x.note) + '</p>'; }).join('')) +
        sec('doit', '✝️ Pointing to Jesus', '<p>' + deepNote(e.jesus) + '</p>') +
        sec('ask', '🕯️ Dwell', '<ol style="margin:0;padding-left:22px">' + (e.dwell || []).map(function (q) { return '<li style="margin:6px 0">' + deepNote(q) + '</li>'; }).join('') + '</ol>') +
        sec('pray', '🙏 Pray', '<p>' + deepNote(e.pray) + '</p>');
    }
    var note = noteGet(day);
    var mine = '<div class="sticker think"><span class="lab">✍️ My notes</span><textarea id="deepnote" data-day="' + esc(day) + '" placeholder="Write what stood out to you." aria-label="My notes" maxlength="4000">' + esc(note) + '</textarea><div style="margin-top:8px;display:flex;align-items:center;gap:10px;flex-wrap:wrap"><button class="btn sm alt" data-a="bselfsave" data-d="' + esc(day) + '">Save</button><span id="deepSaved" class="small mute" style="font-weight:800;' + (note ? '' : 'display:none') + '">Saved</span></div><div id="deepHint" class="small mute" style="font-weight:650;margin-top:6px">' + (note ? 'Saved on this iPhone/iPad only' : 'Stays on this iPhone/iPad only') + '</div></div>';
    return '<div style="max-width:760px;margin:0 auto">' + head('On my own') + strip + titleCard + keyVerse(d) + passageHtml(d) + body + mine + '</div>';
  }
  var deepTimer = null;
  document.addEventListener('input', function (ev) {
    var t = ev.target; if (!t || t.id !== 'deepnote') return;
    clearTimeout(deepTimer); var day = t.getAttribute('data-day'), val = t.value;
    deepTimer = setTimeout(function () { noteSave(day, val, true); }, 700);
  });
  function closeBible() { hush(); V.screen = null; V.bible = null; window.scrollTo(0, 0); render(); }

  /* ================= parents: Bible in a year ================= */
  // Bible text is one file per book in data/bible, fetched when a reading needs it. The service worker keeps it for offline.
  var BIB = {};
  function loadBook(code) {
    var b = BIB[code];
    if (b && (b.st === 'ok' || b.st === 'load')) return b;
    b = BIB[code] = { st: 'load' };
    fetch('data/bible/' + code + '.json').then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (d) {
      if (!d || !d.c || !d.c.length) throw new Error('empty');
      BIB[code] = { st: 'ok', d: d }; render();
    }).catch(function () {
      BIB[code] = { st: 'err', msg: navigator.onLine === false ? 'You are offline, and ' + JF.BOOKS[code].name + ' is not saved on this device yet.' : JF.BOOKS[code].name + ' did not load. Check the internet and try again.' };
      render();
    });
    return BIB[code];
  }
  function verKey() { return 'jf-bver|' + (me() ? me().id : ''); }
  function bibleVer() { try { var v = localStorage.getItem(verKey()); return JF.BIBLE_APP[v] ? v : 'MSG'; } catch (e) { return 'MSG'; } }
  function openYear(day) {
    hush(); V.screen = 'year'; V.year = { day: day || null, open: null };
    var yp = JF.yearFor(S.today), sp = !day && yp && mySpot(yp, JF.yearOf(S, me().id, yp));
    if (sp) goSpot(sp);
    window.scrollTo(0, 0); render();
  }
  /* Where a parent stopped reading. This device keeps its own copy as they scroll (no syncing on every scroll),
     and one 'year' spot event is written when they leave the reading, so the other device can pick up there too. */
  function spotKey(yp) { return 'jf-yspot|' + yp.id + '|' + (me() ? me().id : ''); }
  function spotLocal(yp) { try { var v = JSON.parse(localStorage.getItem(spotKey(yp)) || 'null'); return v && v.day ? v : null; } catch (e) { return null; } }
  function spotPut(yp, sp) { try { if (sp) localStorage.setItem(spotKey(yp), JSON.stringify(sp)); else localStorage.removeItem(spotKey(yp)); } catch (e) { /* the synced copy still works */ } }
  function mySpot(yp, yo) { var sp = yo.live(JF.newerSpot(spotLocal(yp), yo.spot)); return sp && !JF.spotAtStart(yp, sp) ? sp : null; }
  function vKey(sp) { return sp.part + '|' + sp.b + '|' + sp.c + '|' + sp.v; }
  function goSpot(sp) { V.year.day = sp.day; V.year.open = { day: sp.day }; V.year.open[sp.part] = 1; V.year.jump = vKey(sp); V.year.here = vKey(sp); }
  function yearJump() {
    if (!V.year || !V.year.jump) return;
    var card = /^yc-/.test(V.year.jump), el = card ? U.$('#' + V.year.jump) : U.$('[data-yv="' + V.year.jump + '"]');
    if (!el) return; // the book may still be loading; the next render tries again
    if (!card || !el.querySelector('.ylo')) V.year.jump = null; // a card whose text is still loading gets another go once it is in
    var y = el.getBoundingClientRect().top + window.pageYOffset - (card ? 12 : 110);
    window.scrollTo(0, Math.max(0, y));
  }
  // The verse at the top of the screen is the spot.
  var spotT = null;
  window.addEventListener('scroll', function () {
    if (V.screen !== 'year' || spotT) return;
    spotT = setTimeout(function () {
      spotT = null;
      if (V.screen !== 'year' || !V.year || !me() || !isParent()) return;
      var yp = JF.yearFor(V.year.day || S.today); if (!yp) return;
      var list = U.$$('[data-yv]'), h = window.innerHeight, pick = null;
      for (var i = 0; i < list.length; i++) { var r = list[i].getBoundingClientRect(); if (r.bottom > 100 && r.top < h) { pick = list[i]; break; } }
      if (!pick) return;
      var p = pick.getAttribute('data-yv').split('|'), day = pick.getAttribute('data-day');
      var sp = { day: day, part: p[0], b: p[1], c: +p[2], v: +p[3], ts: Date.now() };
      var old = spotLocal(yp); if (JF.sameSpot(old, sp)) return;
      spotPut(yp, sp);
    }, 400);
  }, { passive: true });
  // Leaving the reading: write one event if the spot moved since the synced one.
  function flushSpot() {
    if (V.screen !== 'year' || !me() || !isParent()) return;
    var yp = JF.yearFor(S.today); if (!yp) return;
    var yo = JF.yearOf(S, me().id, yp), loc = spotLocal(yp);
    if (!loc || !yo.live(loc) || JF.sameSpot(loc, yo.spot) || (yo.spot && yo.spot.ts >= loc.ts)) return;
    ST.add('year', { plan: yp.id, m: me().id, spot: 1, day: loc.day, part: loc.part, b: loc.b, c: loc.c, v: loc.v });
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) flushSpot(); });
  window.addEventListener('pagehide', flushSpot);
  function readText(r, day) {
    var parts = r.segs.map(function (g) {
      var b = loadBook(g.b);
      if (b.st === 'load') return '<p class="mute ylo" style="font-weight:700">Loading ' + esc(JF.BOOKS[g.b].name) + '…</p>';
      if (b.st === 'err') return '<div class="frie" role="alert">' + esc(b.msg) + ' <button class="btn sm alt" data-a="yretry" data-v="' + esc(g.b) + '" style="margin-top:8px">Try again</button></div>';
      var out = '', d = b.d;
      for (var c = g.c1; c <= g.c2; c++) {
        var vs = d.c[c - 1] || [], v1 = g.v1 || 1, v2 = g.v2 || vs.length;
        if (g.c2 > g.c1 || r.segs.length > 1) out += '<h4 style="margin:12px 0 6px;font-size:16px">' + esc((g.b === 'PSA' ? 'Psalm' : JF.BOOKS[g.b].name) + (JF.BOOKS[g.b].ch > 1 ? ' ' + c : '')) + '</h4>';
        for (var v = v1; v <= v2; v++) {
          var h = d.h && d.h[c + ':' + v];
          if (h) out += '<p style="font-style:italic;font-size:15px;color:var(--mute)">' + esc(h) + '</p>';
          var vk = r.part + '|' + g.b + '|' + c + '|' + v;
          if (vs[v - 1]) out += '<p data-yv="' + vk + '" data-day="' + esc(day) + '"' + (V.year && V.year.here === vk ? ' class="yhere"' : '') + '><sup>' + v + '</sup>' + esc(vs[v - 1]) + '</p>';
        }
      }
      return out;
    }).join('');
    // A Done at the end too, so finishing needs no scroll back up.
    var yp = JF.yearFor(day), end = yp && !JF.yearOf(S, me().id, yp).got(day, r.part) && r.segs.every(function (g) { return (BIB[g.b] || {}).st === 'ok'; })
      ? '<button class="btn ok wide" data-a="ydone" data-v="' + r.part + '" data-d="' + esc(day) + '" style="margin-top:6px">Done with ' + esc(r.ref) + '</button>' : '';
    return '<div class="passage" style="box-shadow:none;padding:6px 0 0;margin:10px 0 0"><div class="ph"><span>World English Bible</span></div>' + parts + '</div>' + end;
  }
  function yearScreen() {
    var m = me(), yp = JF.yearFor(S.today);
    var head = '<div class="bhead"><button class="back" data-a="yback" aria-label="Back">‹ Back</button><h1>' + esc(yp ? yp.title : 'Bible in a year') + '</h1></div>';
    if (!yp) return '<div style="max-width:760px;margin:0 auto">' + head + '<div class="card"><div class="empty"><span class="big">📖</span>The yearly plan did not load on this device. Close JFam and open it again while online.</div></div></div>';
    var yo = JF.yearOf(S, m.id, yp), day = V.year.day || yo.next || yp.to;
    if (day < yp.from) day = yp.from; if (day > yp.to) day = yp.to;
    var yd = JF.yearDay(yp, day), pct = yo.total ? yo.count / yo.total : 0;
    // Progress, and whether the other parent has read today.
    var others = S.parents.filter(function (p) { return p.id !== m.id; }).map(function (p) {
      var po = JF.yearOf(S, p.id, yp);
      return '<div class="row" style="gap:10px;margin-top:10px">' + av(p, 'sm') + '<span class="grow" style="font-weight:700">' + esc(p.name) + (po.count ? ' · ' + po.count + ' days' : '') + '</span>' + (po.readToday ? '<span class="tag ok">✓ Read today</span>' : '<span class="tag">Not yet today</span>') + '</div>';
    }).join('');
    var prog = '<div class="card"><div class="row" style="margin-bottom:8px"><b class="grow num">' + yo.count + ' of ' + yo.total + ' days</b>' + (yo.streak > 1 ? '<span class="tag ok num">🔥 ' + yo.streak + ' days in a row</span>' : '') + '</div><div class="bar green"><i style="width:' + Math.round(pct * 100) + '%"></i></div>' + others + '</div>';
    // Missed days wait, with no red marks. Catch up opens the first one; skip moves the start to today.
    var wait = '';
    if (yo.waiting.length && (S.today <= yp.to)) {
      var n = yo.waiting.length;
      wait = '<div class="frie"><div>' + (n === 1 ? 'One day is waiting for you.' : n + ' days are waiting for you.') + ' Read them at your pace, or start fresh from today.</div><div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn sm" data-a="yday" data-d="' + esc(yo.waiting[0]) + '">Catch up</button><button class="btn sm alt" data-a="yskip">Skip to today</button></div></div>';
    }
    var sp = mySpot(yp, yo);
    if (sp) wait = '<div class="frie row" style="gap:10px"><span class="grow">📍 Pick up at ' + esc(JF.spotLabel(sp)) + (sp.day !== day ? ', day ' + (JF.daysBetween(yp.from, sp.day) + 1) : '') + '</span><button class="btn sm" data-a="yjump">Go there</button></div>' + wait;
    var nav = '<div class="row" style="gap:8px;margin-bottom:12px"><button class="btn sm alt" data-a="yday" data-d="' + esc(JF.addDays(day, -1)) + '"' + (day <= yp.from ? ' disabled' : '') + ' aria-label="Day before" style="min-width:52px;font-size:20px">‹</button>' +
      '<div class="grow" style="text-align:center"><b>Day ' + (yd.i + 1) + '</b><div class="mute small" style="font-weight:700">' + esc(fmtDay(day, { weekday: 'long', day: 'numeric', month: 'long' })) + (day === S.today ? ', today' : '') + '</div></div>' +
      '<button class="btn sm alt" data-a="yday" data-d="' + esc(JF.addDays(day, 1)) + '"' + (day >= yp.to ? ' disabled' : '') + ' aria-label="Next day" style="min-width:52px;font-size:20px">›</button></div>' +
      (day !== S.today && S.today >= yp.from && S.today <= yp.to ? '<button class="quiet" data-a="yday" data-d="' + esc(S.today) + '" style="margin-top:-6px">Go to today</button>' : '');
    var ver = bibleVer();
    var seg = '<div class="small mute" style="font-weight:800;margin-bottom:6px">Version for my Bible app</div><div class="seg" role="radiogroup" aria-label="Version for my Bible app">' + ['MSG', 'ESV', 'NIV'].map(function (v) {
      return '<button role="radio" aria-checked="' + (v === ver) + '" class="' + (v === ver ? 'on' : '') + '" data-a="yver" data-v="' + v + '">' + v + '</button>';
    }).join('') + '</div>';
    if (!V.year.open || V.year.open.day !== day) {
      var first = yd.reads.filter(function (r) { return !yo.got(day, r.part); })[0];
      V.year.open = { day: day }; if (first) V.year.open[first.part] = 1;
    }
    var labs = { ot: 'story', nt: 'doit', ps: 'pray' }, ics = { ot: '📜', nt: '✝️', ps: '🎵' };
    var cards = yd.reads.map(function (r) {
      var done = yo.got(day, r.part), open = !!V.year.open[r.part];
      return '<div class="sticker ' + labs[r.part] + '" id="yc-' + r.part + '"><div class="row"><span class="lab">' + ics[r.part] + ' ' + esc(JF.yearKind(r)) + '</span><span class="grow"></span>' + (done ? '<span class="tag ok">✓ Done</span>' : '') + '</div>' +
        '<h3 style="margin:2px 0 10px;font-size:21px">' + esc(r.ref) + '</h3>' +
        '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm alt" data-a="yread" data-v="' + r.part + '" aria-expanded="' + open + '">' + (open ? 'Hide text' : 'Read here') + '</button>' +
        '<a class="btn sm alt" href="' + esc(JF.bibleAppLink(r.segs[0], ver)) + '" target="_blank" rel="noopener">Open in Bible app (' + ver + ')</a>' +
        (done ? '<button class="btn sm no" data-a="yundo" data-v="' + r.part + '" data-d="' + esc(day) + '">Undo</button>' : '<button class="btn sm ok" data-a="ydone" data-v="' + r.part + '" data-d="' + esc(day) + '">Done</button>') + '</div>' +
        (open ? readText(r, day) : '') + '</div>';
    }).join('');
    var all = yo.full(day) ? '<div class="card" id="yc-all" style="text-align:center"><div style="font-size:40px" aria-hidden="true">🎉</div><b>Day ' + (yd.i + 1) + ' done.</b></div>' : '';
    return '<div style="max-width:760px;margin:0 auto">' + head + prog + wait + nav + seg + cards + all + '</div>';
  }
  function yearMark(part, day) {
    var yp = JF.yearFor(day), m = me(); if (!yp || !m || !isParent()) return;
    var yo = JF.yearOf(S, m.id, yp); if (yo.got(day, part)) return;
    ST.add('year', { plan: yp.id, m: m.id, day: day, part: part });
    var after = JF.yearOf(S, m.id, yp); // adding re-renders, so S is already fresh
    if (after.full(day)) { U.chime('big'); U.toast('Day ' + (JF.daysBetween(yp.from, day) + 1) + ' done'); }
    // Close the finished part and move on to the next one (or to the "day done" card).
    if (V.year && V.year.open) { delete V.year.open[part]; var next = JF.yearDay(yp, day).reads.filter(function (r) { return !after.got(day, r.part); })[0]; if (next) V.year.open[next.part] = 1; V.year.jump = next ? 'yc-' + next.part : 'yc-all'; }
    render();
  }
  function stampsFor(pl, kid, sel) {
    var self = V.bible && V.bible.self;
    return '<div class="strip" role="group" aria-label="Days of the plan">' + pl.days.map(function (d, i) {
      var b = JF.bibleOf(S, kid.id, d.day, pl.id), n = (b.read ? 1 : 0) + (b.pray ? 1 : 0), fut = d.day > S.today && !self;
      var lab = fmtDay(d.day, { weekday: 'long', day: 'numeric', month: 'long' }) + (n === 2 ? ', done' : n ? ', started' : fut ? ', not open yet' : '');
      return '<button class="stamp' + (n === 2 ? ' done' : n ? ' half' : '') + (d.day === S.today ? ' today' : '') + (d.day === sel ? ' on' : '') + (fut ? ' lock' : '') + '" style="--c:' + col(kid) + '"' + (fut ? ' disabled' : ' data-a="bday" data-d="' + esc(d.day) + '"') + ' aria-label="' + esc(lab) + '"' + (d.day === sel ? ' aria-current="true"' : '') + '><small>' + (i + 1) + '</small><span class="e" aria-hidden="true">' + (fut ? '🔒' : esc(d.emoji)) + '</span></button>';
    }).join('') + '</div>';
  }
  function keyVerse(d) { return '<div class="verse b"><div class="small" style="font-weight:800;opacity:.85;margin-bottom:8px">Key verse</div><q>' + esc(JF.verseText(d.verse.t)) + '</q><div class="ref">' + esc(d.verse.ref) + '</div></div>'; }
  function verseNo(p) { return String(p.v).replace(/^.*:/, ''); }
  function passageHtml(d) {
    return '<div class="passage"><div class="ph"><b>' + esc(d.ref) + '</b><span>World English Bible</span></div>' + d.passage.map(function (p) { return '<p><sup>' + esc(verseNo(p)) + '</sup>' + esc(p.t) + '</p>'; }).join('') + '</div>';
  }
  function prayerBits(young) {
    var p = JF.prayFor(S, S.today), who = p && S.byId[p.by];
    return (p ? '<div class="pwall"><span class="em" aria-hidden="true">🙏</span><div class="grow"><div class="small mute" style="font-weight:800">Pray for this today</div><div>' + esc(p.text) + (who ? ' <span class="mute small">from ' + esc(who.name) + '</span>' : '') + '</div></div></div>' : '') +
      '<button class="btn alt' + (young ? '' : ' sm') + ' wide" data-a="addpray" style="margin-top:4px' + (young ? ';min-height:56px;font-size:18px' : '') + '">＋ Add something to pray about</button>';
  }
  function enders(pl, day, young) {
    var m = me(), b = JF.bibleOf(S, m.id, day, pl.id), future = day > S.today, closed = !JF.planOpen(pl, S.today);
    function btn(what, ic, label) {
      var ev = b[what];
      if ((future || closed) && !ev) return '<div class="endbox"><button class="ender' + (young ? ' big' : '') + '" disabled><span class="em" aria-hidden="true">' + ic + '</span>' + (future ? 'Opens on ' + esc(shortDay(day)) : 'Plan finished') + '</button></div>';
      // After two undos of the same thing on the same day it stays done.
      var spent = (S.bibleUndos[pl.id + '|' + m.id + '|' + day + '|' + what] || 0) >= JF.BIBLE_UNDOS;
      return '<div class="endbox"><button class="ender' + (young ? ' big' : '') + (ev ? ' on' : '') + '" data-a="btap" data-w="' + what + '" data-d="' + esc(day) + '"' + (ev ? ' disabled' : '') + '><span class="em" aria-hidden="true">' + ic + '</span>' + (ev ? '✓ ' : '') + label + (ev ? '<small>+' + JF.BIBLE_COINS[what] + ' stars</small>' : '') + '</button>' +
        (ev && !spent && JF.canUndo(ev) ? '<button class="btn sm alt" data-a="bundo" data-e="' + esc(ev.id) + '">↩︎ Undo</button>' : ev && spent ? '<span class="small mute" style="text-align:center;font-weight:750">All set for today</span>' : '') + '</div>';
    }
    return '<div class="enders">' + btn('read', '📖', young ? 'I listened' : 'I read it') + btn('pray', '🙏', 'I prayed') + '</div>';
  }
  /* ---------- family question and everyone's answers ---------- */
  function talkOf(day) { return S.talk[day] || { by: {}, replies: {} }; }
  function replyRows(t, mid) {
    return (t.replies[mid] || []).map(function (r) { var w = S.byId[r.d.m]; return '<div class="reply"><b>' + esc(w ? w.name : 'Someone') + '</b> ' + esc(r.d.t) + '</div>'; }).join('');
  }
  function famTalk(pl, d) {
    var t = talkOf(d.day), m = me(), mine = t.by[m.id];
    var list = S.members.filter(function (x) { return t.by[x.id]; }).map(function (x) {
      return '<div class="answer">' + av(x, 'sm') + '<div class="grow"><b>' + esc(x.name) + '</b><div>' + esc(t.by[x.id].d.t || 'Shared out loud') + '</div>' + replyRows(t, x.id) +
        '<button class="link" data-a="treply" data-day="' + esc(d.day) + '" data-m="' + esc(x.id) + '">Reply</button></div></div>';
    }).join('');
    return '<div class="fam"><b>Family talk tonight</b><p>' + esc(d.family) + '</p>' + list + '<button class="btn alt wide" data-a="tanswer" data-day="' + esc(d.day) + '" data-m="' + esc(m.id) + '">' + (mine ? 'Change my answer' : 'Add my answer') + '</button></div>';
  }
  function answerSheet(day, mid) {
    var m = S.byId[mid], pl = planAt(day), pd = JF.planDay(pl, day); if (!m || !pd) return;
    var cur = talkOf(day).by[mid];
    var v = U.sheet(m.name, '<p style="font-weight:750;margin-top:0">' + esc(pd.d.family) + '</p><textarea name="t" data-day="' + esc(day) + '" id="tk-' + esc(mid) + '" maxlength="500" placeholder="You can leave this empty." aria-label="' + esc(m.name + '\'s answer') + '">' + esc(cur ? cur.d.t || '' : '') + '</textarea><div class="foot"><button class="btn" data-x="save">' + (cur ? 'Save' : 'Shared out loud') + '</button></div>');
    var box = U.$('textarea', v), btn = U.$('[data-x="save"]', v);
    box.oninput = function () { btn.textContent = box.value.trim() || cur ? 'Save' : 'Shared out loud'; };
    btn.onclick = function () {
      ST.add('talk', { plan: pl.id, day: day, m: mid, t: JF.clean(box.value, 500) }, ST.me || mid);
      U.closeSheet(); U.toast('Saved');
    };
  }
  // A reply comes from whoever holds the phone. On the board or a shared phone, pick who.
  function replySheet(day, to) {
    var t = S.byId[to], pl = planAt(day); if (!t || !pl) return;
    var from = ownerMember() && me() ? me().id : '';
    var v = U.sheet('Reply to ' + t.name, (from ? '' : '<label class="f">Who is replying?</label>' + U.chips('who', S.members.map(function (m) { return [m.id, esc(m.emoji) + ' ' + esc(m.name)]; }), ST.me || '')) +
      '<input type="text" name="t" maxlength="300" aria-label="Your reply" placeholder="Write a reply" autofocus><div class="foot"><button class="btn" data-x="save">Reply</button></div>');
    U.$('[data-x="save"]', v).onclick = function () {
      var who = from || U.readChips(v, 'who')[0], text = JF.clean(U.val(v, 't'), 300);
      if (!who) { U.toast('Pick who is replying.', true); return; }
      if (!text) { U.toast('Write a little first.', true); return; }
      ST.add('talk', { plan: pl.id, day: day, m: who, t: text, to: to }, ST.me || who);
      U.closeSheet(); U.toast('Saved');
    };
  }
  /* ---------- a kid's own answer about the passage ---------- */
  function ansKey(mid, day) { return 'jf-ans|' + mid + '|' + day; }
  function ansDraft(mid, day) { try { return localStorage.getItem(ansKey(mid, day)); } catch (e) { return null; } }
  var draftWarned = false;
  document.addEventListener('input', function (ev) {
    var t = ev.target; if (!t || t.id !== 'ans' || !me()) return;
    try { localStorage.setItem(ansKey(me().id, t.getAttribute('data-day')), t.value); }
    catch (e) { if (!draftWarned) { draftWarned = true; U.toast('This device cannot keep what you type. Tap Save before you leave.', true); } }
  });
  function bibleOlder(pl, d, day) {
    var m = me(), b = JF.bibleOf(S, m.id, day, pl.id), note = b.note ? b.note.d.note || '' : '', draft = ansDraft(m.id, day);
    var answer = '<div class="sticker think"><span class="lab">✍️ My answer</span><textarea id="ans" data-day="' + esc(day) + '" placeholder="Write what you think. Mama and Papa can read it." aria-label="My answer" maxlength="600">' + esc(draft == null ? note : draft) + '</textarea><button class="btn sm alt" data-a="bnote" style="margin-top:8px">Save my answer</button>' + (note && (draft == null || draft === note) ? '<span class="small mute" style="font-weight:700;margin-left:10px">Saved</span>' : '') + '</div>';
    return keyVerse(d) + passageHtml(d) +
      '<div class="sticker story"><span class="lab">🔎 What\'s happening</span><p>' + esc(d.older.story) + '</p></div>' +
      '<div class="sticker think"><span class="lab">💭 Think about it</span><p>' + esc(d.older.think) + '</p></div>' +
      '<div class="sticker doit"><span class="lab">🌱 Do it today</span><p>' + esc(d.older.doIt) + '</p></div>' +
      '<div class="sticker pray"><span class="lab">🙏 Pray</span><p>' + esc(d.older.pray) + '</p>' + prayerBits(false) + '</div>' + answer + famTalk(pl, d);
  }
  function youngParts(y) { return [{ key: 'story', text: y.story }, { key: 'say', text: 'Say it with me. ' + y.say }, { key: 'ask', text: y.ask }, { key: 'pray', text: 'Let us pray. ' + y.pray }]; }
  function bibleYounger(pl, d) {
    var y = d.younger, can = canSpeak();
    var btn = !can ? '<div class="frie">Read aloud does not work on this device. A grown up can read it to you.</div>' :
      SP.on ? '<button class="btn listen stop" data-a="lstop">⏹ Stop</button>' : '<button class="btn listen" data-a="listen">🔊 Listen</button>';
    return '<div class="pics" aria-hidden="true">' + esc(y.pic) + '</div>' + btn +
      '<div class="sticker story young" data-part="story"><span class="lab">📖 The story</span><p>' + esc(y.story) + '</p></div>' +
      '<div class="verse b" data-part="say"><div class="small" style="font-weight:800;opacity:.85;margin-bottom:8px">Say it with me</div><q>' + esc(y.say) + '</q><div class="ref">' + esc(d.verse.ref) + '</div>' + (can ? '<button class="hear" data-a="hear" data-t="' + esc(y.say) + '">🔊 Listen</button>' : '') + '</div>' +
      '<div class="sticker ask young" data-part="ask"><span class="lab">💬 Let\'s talk</span><p>' + esc(y.ask) + '</p></div>' +
      '<div class="sticker tiny"><span class="lab">🌱 Tiny action</span><p>' + esc(y.doIt) + '</p></div>' +
      '<div class="sticker pray young" data-part="pray"><span class="lab">🙏 Pray</span><p>' + esc(y.pray) + '</p>' + prayerBits(true) + '</div>' + famTalk(pl, d);
  }
  function bibleScreen() {
    var pl = planAt(V.bible.day), m = me();
    var head = function (t) { return '<div class="bhead"><button class="back" data-a="bback" aria-label="Back">‹ Back</button><h1>' + esc(t) + '</h1></div>'; };
    if (!pl) return '<div style="max-width:760px;margin:0 auto">' + head('Bible time') + '<div class="card"><div class="empty"><span class="big">📖</span>The Bible plan did not load on this device. Close JFam and open it again while online.</div></div></div>';
    if (V.bible.self) return selfScreen(pl, head);
    var young = JF.readVer(m, S.today) === 'younger', pn = JF.planDay(pl, S.today), day = V.bible.day, listMode = false;
    if (!day) { if (pn.state === 'after') listMode = true; else day = pn.day; }
    // The month before stays open for a week, so it can still be finished.
    var prev = V.bible.day ? null : JF.planList().filter(function (p) { return p.id !== pl.id && p.to < S.today && JF.planOpen(p, S.today); })[0];
    var catchUp = prev ? '<button class="btn alt wide" data-a="bday" data-d="' + esc(prev.to) + '" style="margin-bottom:12px">Catch up on ' + esc(JF.month(prev)) + '</button>' : '';
    if (listMode) {
      var cnt = pl.days.filter(function (d) { var b = JF.bibleOf(S, m.id, d.day, pl.id); return b.read || b.pray; }).length;
      return '<div style="max-width:760px;margin:0 auto">' + head('Bible time') + '<div class="card finished"><div class="em" aria-hidden="true">🎉</div><h2 style="margin:8px 0 4px">' + esc(JF.month(pl)) + ' plan finished</h2><p class="mute" style="font-weight:650;margin:0 0 6px">You did ' + cnt + ' of ' + pl.days.length + ' days. Thank You, Jesus, for walking with us all month.</p></div>' +
        '<div class="sec"><h2>All the days</h2></div><div class="card dlist">' + dayRows(pl, [m]) + '</div></div>';
    }
    var pd = JF.planDay(pl, day), d = pd.d, line = '';
    day = d.day;
    if (!V.bible.day && pn.state === 'before') line = 'The plan starts on ' + fmtDay(pl.from, { weekday: 'long', day: 'numeric', month: 'long' }) + '. Here is day 1 to peek at.';
    else if (day < S.today && pn.state !== 'after') line = 'Catching up on ' + fmtDay(day, { weekday: 'long', day: 'numeric', month: 'long' }) + '. It still counts!';
    else if (day < S.today && JF.planOpen(pl, S.today)) line = 'Catching up on ' + JF.month(pl) + '. It still counts!';
    else if (pn.state === 'after') line = 'The ' + JF.month(pl) + ' plan has finished. You are looking at day ' + (pd.i + 1) + '.';
    else if (day > S.today) line = 'This day is coming up. Have a look ahead.';
    var titleCard = '<div class="bt' + (young ? ' young' : '') + '" style="--c:' + col(m) + ';margin-bottom:14px"><span class="kick">📖 Day ' + (pd.i + 1) + ' of ' + pl.days.length + ' · ' + esc(shortDay(day)) + '</span><div class="main" style="margin-bottom:0"><div class="big" aria-hidden="true">' + esc(d.emoji) + '</div><div class="grow"><h2>' + esc(d.title) + '</h2>' + (young ? '' : '<div class="ref">' + esc(d.ref) + '</div>') + '</div></div></div>';
    return '<div style="max-width:760px;margin:0 auto">' + head('Bible time') + catchUp + stampsFor(pl, m, day) + (line ? '<div class="frie">' + esc(line) + '</div>' : '') + titleCard + (young ? bibleYounger(pl, d) : bibleOlder(pl, d, day)) + enders(pl, day, young) + '</div>';
  }
  function bibleTap(what, day) {
    var pl = planAt(day), m = me(); if (!pl || !m) return;
    if (day > S.today) { U.toast('That day has not come yet. It opens on ' + shortDay(day) + '.', true); return; }
    if (!JF.planOpen(pl, S.today)) { U.toast('The ' + JF.month(pl) + ' plan is finished, so it is read-only now. You can still read every day.', true); return; }
    if (JF.bibleOf(S, m.id, day, pl.id)[what]) return;
    ST.add('bible', { m: m.id, day: day, plan: pl.id, what: what });
    U.chime(); U.confetti(60); U.toast('+' + JF.BIBLE_COINS[what] + ' stars!'); afterUndo();
    setTimeout(function () { var b = U.$('.ender.on .em'); if (b) b.classList.add('pop2'); }, 30);
    var b = JF.bibleOf(S, m.id, day, pl.id);
    if (b.read && b.pray) setTimeout(function () { if (!U.$('.cele')) U.celebrate('🌟', 'Bible time done!', 'You read and prayed today. Well done!'); }, 700);
  }

  /* ================= family time: read, talk, pray ================= */
  function openFt(day) {
    var pl = planAt(day), pd = pl && JF.planDay(pl, day || S.today);
    if (!pd) { U.toast('The Bible plan did not load on this device. Close JFam and open it again while online.', true); return; }
    hush();
    V.ft = { day: pd.day, step: 1, mode: 'bible', back: V.screen === 'ft' ? V.ft.back : V.screen, ids: [], got: [] };
    V.screen = 'ft'; window.scrollTo(0, 0); render();
  }
  function closeFt() { hush(); V.screen = V.ft && V.ft.back === 'bible' && me() ? 'bible' : V.ft && V.ft.back === 'board' ? 'board' : null; V.ft = null; window.scrollTo(0, 0); render(); }
  // The youngest kid who uses the little kid version, for the story switch.
  function littleReader() { var l = S.kids.filter(function (k) { return JF.readVer(k, S.today) === 'younger'; }); return l[l.length - 1] || null; }
  function bigReader() { return S.kids.filter(function (k) { return JF.readVer(k, S.today) !== 'younger'; })[0] || null; }
  function ftScreen() {
    var pl = planAt(V.ft.day), d = JF.planDay(pl, V.ft.day).d, step = V.ft.step;
    var x = step === 1 ? ftRead(d) : step === 2 ? ftTalk(d) : step === 3 ? ftPray(pl, d) : ftDone(d);
    var head = step === 4 ? '' : '<header class="ft-head"><button class="ft-x" data-a="' + (step === 1 ? 'ftclose' : 'ftstep') + '"' + (step === 1 ? ' aria-label="Close family time">✕' : ' data-v="' + (step - 1) + '" aria-label="Back">‹') + '</button><div class="ft-bars" role="img" aria-label="Step ' + step + ' of 3">' + [1, 2, 3].map(function (i) { return '<span' + (i <= step ? ' class="on"' : '') + '></span>'; }).join('') + '</div></header>';
    return '<div class="ft"><div class="ft-in">' + head + '<div class="ft-body" data-step="' + step + '">' + x[0] + '</div><div class="ft-foot">' + x[1] + '</div></div></div>';
  }
  function ftRead(d) {
    var little = littleReader(), story = V.ft.mode === 'story' && little, big = bigReader();
    var seg = little ? '<div class="ft-seg"><button data-a="ftmode" data-v="bible" aria-pressed="' + !story + '">Bible words</button><button data-a="ftmode" data-v="story" aria-pressed="' + !!story + '">' + esc(little.name) + '\'s story</button></div>' : '';
    var text = story ? '<div class="ft-story" data-part="story"><div class="pics" aria-hidden="true">' + esc(d.younger.pic) + '</div><p class="vs" data-part="story">' + esc(d.younger.story) + '</p></div>'
      : '<p class="ft-text">' + d.passage.map(function (p, i) { return '<span class="vs" data-part="v' + i + '"><sup>' + esc(verseNo(p)) + '</sup>' + esc(p.t) + '</span>'; }).join(' ') + '</p>';
    var read = !canSpeak() ? '' : SP.on ? '<button class="ft-alt" data-a="lstop">⏹ Stop</button>' : '<button class="ft-alt" data-a="ftlisten">🔊 Read it to us</button>';
    return ['<h1 class="ft-h">Read</h1><div class="ft-sub">' + esc(d.ref + '.' + (big && !story ? ' ' + big.name + ' can read it out loud.' : '')) + '</div>' + seg + text,
      read + '<button class="ft-main" data-a="ftstep" data-v="2">Next, talk</button>'];
  }
  function ftTalk(d) {
    var t = talkOf(d.day), n = JF.talkStreak(S);
    var rows = S.members.map(function (m) {
      var ev = t.by[m.id], line = ev ? ev.d.t || 'Shared, tap to add the words' : 'Tap when they have shared';
      return '<div class="ft-row' + (ev ? ' on' : '') + '"><button class="ft-who" data-a="tanswer" data-day="' + esc(d.day) + '" data-m="' + esc(m.id) + '"><span class="ft-face" aria-hidden="true">' + esc(m.emoji || '🙂') + '</span><span class="grow">' + esc(m.name) + '<small>' + esc(line) + '</small></span><span aria-hidden="true" class="ft-mark">' + (ev ? '✓' : '🎤') + '</span></button>' +
        (ev ? replyRows(t, m.id) + '<button class="ft-reply" data-a="treply" data-day="' + esc(d.day) + '" data-m="' + esc(m.id) + '">Reply</button>' : '') + '</div>';
    }).join('');
    return ['<h1 class="ft-h sm">Talk</h1><p class="ft-q">' + esc(d.family) + '</p>' + (n >= 2 ? '<div class="ft-sub">' + n + ' nights in a row</div>' : '') + rows,
      '<div class="ft-note">Writing it down is optional. Talking is the point.</div><button class="ft-main" data-a="ftstep" data-v="3">Next, pray</button>'];
  }
  function unmarked(pl, day) { return S.kids.filter(function (k) { var b = JF.bibleOf(S, k.id, day, pl.id); return !b.read || !b.pray; }); }
  // What Amen would give one kid: only what is not marked yet.
  function amenStars(pl, day, k) { var b = JF.bibleOf(S, k.id, day, pl.id); return (b.read ? 0 : JF.BIBLE_COINS.read) + (b.pray ? 0 : JF.BIBLE_COINS.pray); }
  function ftPray(pl, d) {
    var p = JF.prayFor(S, S.today), who = p && S.byId[p.by], text = V.ft.mode === 'story' && littleReader() ? d.younger.pray : d.older.pray;
    var body = '<h1 class="ft-h sm">Pray</h1><p class="ft-pray">' + esc(text) + '</p><div class="ft-box">' +
      (p ? '<div><small>Pray for this today</small><div>' + esc(p.text) + (who ? ' <small>from ' + esc(who.name) + '</small>' : '') + '</div></div>' : '<b>Anyone else to pray for?</b>') + '<button data-a="addpray">＋ Add a name</button></div>';
    var future = d.day > S.today, open = JF.planOpen(pl, S.today), list = unmarked(pl, d.day), note = '';
    if (!future && open && list.length) {
      var same = list.every(function (k) { return amenStars(pl, d.day, k) === amenStars(pl, d.day, list[0]); });
      note = 'Marks ' + (d.day === S.today ? 'tonight' : shortDay(d.day)) + ' for ' + (list.length === S.kids.length && list.length === 2 ? 'both kids' : names(list)) + (same ? ', ' + amenStars(pl, d.day, list[0]) + ' stars' + (list.length > 1 ? ' each' : '') : '') + '.';
    } else if (!future && !open) note = 'The ' + JF.month(pl) + ' plan is finished, so Amen marks nothing.';
    else if (!future && S.kids.length) note = 'Already marked. Amen to finish.';
    return [body, '<button class="ft-main big" data-a="amen"' + (future ? ' disabled>Opens on ' + esc(shortDay(d.day)) : '>Amen 🙏') + '</button>' + (note ? '<div class="ft-note">' + esc(note) + '</div>' : '')];
  }
  function amen() {
    var pl = planAt(V.ft.day), day = V.ft.day; if (day > S.today) return;
    V.ft.ids = []; V.ft.got = [];
    if (JF.planOpen(pl, S.today)) unmarked(pl, day).forEach(function (k) {
      var b = JF.bibleOf(S, k.id, day, pl.id), n = amenStars(pl, day, k);
      ['read', 'pray'].forEach(function (what) { if (!b[what]) { var e = ST.add('bible', { m: k.id, day: day, plan: pl.id, what: what }, ST.me || k.id); if (e) V.ft.ids.push(e.id); } });
      V.ft.got.push({ name: k.name, n: n });
    });
    hush(); V.ft.step = 4; U.chime(); U.confetti(80); afterUndo(); render();
  }
  function ftDone(d) {
    var pl = planAt(d.day), got = V.ft.got, next = JF.planDay(planAt(JF.addDays(d.day, 1)), JF.addDays(d.day, 1));
    var same = got.every(function (g) { return g.n === got[0].n; });
    var line = !JF.planOpen(pl, S.today) ? 'The ' + JF.month(pl) + ' plan is finished, so nothing was marked.' :
      got.length ? (same ? got[0].n + ' stars' + (got.length > 1 ? ' each' : '') + ' for ' + got.map(function (g) { return g.name; }).join(' and ') : got.map(function (g) { return g.n + ' stars for ' + g.name; }).join(', ')) + '.' : 'This day was already marked.';
    if (next && next.state === 'in') line += (d.day === S.today ? ' See you tomorrow for ' : ' The next one is ') + next.d.title + '.';
    var evs = S.bibles.filter(function (e) { return V.ft.ids.indexOf(e.id) >= 0 && !e.undone; });
    var undo = evs.length && evs.every(function (e) { return JF.canUndo(e); });
    return ['<div class="ft-end"><div class="em" aria-hidden="true">🌟</div><h1 class="ft-h">You did it together</h1><p>' + esc(line) + '</p></div>',
      (undo ? '<button class="ft-alt" data-a="ftundo">↩︎ Undo</button>' : '') + '<button class="ft-main" data-a="ftclose">Close</button>'];
  }
  function ftListen() {
    var pl = planAt(V.ft.day), d = JF.planDay(pl, V.ft.day).d;
    listen(V.ft.mode === 'story' && littleReader() ? [{ key: 'story', text: d.younger.story }] : d.passage.map(function (p, i) { return { key: 'v' + i, text: p.t }; }));
  }

  /* ================= family board ================= */
  function boardCard() {
    var pl = planAt();
    if (!pl) return '<section class="night board-night"><h2>Family time</h2><div class="sub">The Bible plan did not load on this device. Close JFam and open it again while online.</div></section>';
    var pn = planNow(), d = pn.d, done = pn.state === 'in' && allMarked(S.today);
    return '<section class="night board-night"><div class="sub">' + (pn.state === 'before' ? 'Starts ' + esc(shortDay(pl.from)) : pn.state === 'after' ? esc(JF.month(pl)) + ' plan finished' : done ? '✓ Done tonight' : 'Family time after dinner') + '</div><span class="huge" aria-hidden="true">' + esc(d.emoji) + '</span><h1>' + esc(d.title) + '</h1>' +
      '<p>“' + esc(JF.verseText(d.verse.t)) + '”</p><div class="sub">' + esc(d.verse.ref) + '</div><button class="nbtn" data-a="ftstart">' + (done ? 'Read it again' : 'Start') + '</button></section>';
  }
  function boardKid(k) {
    var dp = JF.dayPlan(S, k, S.today), nu = JF.nextUp(dp), x = nu.list[0], body, undo = undoRows(k, dp);
    if (x) {
      var p = JF.part(x.q.part), list = dp[p];
      body = '<div class="bigpic" aria-hidden="true">' + esc(x.q.emoji || '⭐') + '</div><div class="t">' + esc(x.q.title) + '</div><div class="mute">' + (countDone(list) + 1) + ' of ' + list.length + (p === 'day' ? ' for the day' : ' this ' + p) + '</div>' +
        (x.rej && x.rej.why !== 'Undone' ? '<div class="rejnote">' + esc(x.rej.why) + '</div>' : '') +
        '<button class="btn giant" data-a="bdone" data-q="' + esc(x.q.id) + '" data-m="' + esc(k.id) + '">Done!</button>';
    } else {
      var rest = restState(k, dp, nu);
      body = '<div class="bigpic" aria-hidden="true">' + rest.e + '</div><div class="t">' + esc(rest.t) + '</div><div class="mute">' + esc(rest.s) + '</div>';
    }
    return '<section class="boardkid" style="--c:' + col(k) + '"><div class="bkhead"><span aria-hidden="true">' + esc(k.emoji) + '</span><h2>' + esc(k.name) + '</h2><span class="starchip num">⭐ ' + S.stats[k.id].stars + '</span></div>' + body + undo + '</section>';
  }
  function boardAgenda() {
    var cols = [];
    JF.agenda(S, S.today, 14).forEach(function (day) {
      if (cols.length >= 3) return;
      var now = JF.clock(Date.now());
      var items = day.items.filter(function (it) { return it.bday || (it.ev.rep !== 'daily' && (day.day !== S.today || !it.ev.time || it.ev.time >= now)); });
      var hol = JF.holiday(S, day.day) && day.day === JF.addDays(S.today, 1);
      if (!items.length && !hol) return;
      var lines = items.slice(0, 3).map(function (it) {
        return '<div>' + esc(it.bday ? '🎂 ' + it.bday.name + '\'s birthday' : (it.ev.emoji || '📅') + ' ' + it.ev.title + (it.ev.time ? ' ' + it.ev.time : '')) + '</div>';
      }).join('');
      cols.push('<div><span class="d">' + esc(dayLabel(day.day)) + '</span>' + lines + (items.length > 3 ? '<small>and ' + (items.length - 3) + ' more</small>' : '') + (hol ? '<small>School holiday</small>' : '') + '</div>');
    });
    return '<section class="boardag" aria-label="Coming up">' + (cols.join('') || '<div>Nothing planned in the next two weeks.</div>') + '</section>';
  }
  function boardView() {
    var faces = !me() ? '<div class="corner">' + S.members.map(function (m) { return '<button data-a="pick" data-v="' + esc(m.id) + '" aria-label="' + esc(m.name) + '" style="--c:' + col(m) + '">' + esc(m.emoji || '🙂') + '</button>'; }).join('') + '</div>' : '';
    var goals = reachedGoals().map(function (g) {
      return '<section class="card boardgoal"><span aria-hidden="true">' + esc(g.emoji || '🎉') + '</span><div><b>' + esc(g.title) + ', earned</b><div class="mute">' + (g.night ? esc(g.night === S.today ? 'Tonight!' : shortDay(g.night)) : 'Pick a night together') + '</div></div></section>';
    }).join('');
    var kids = S.kids.slice(0, 4);
    return '<div class="board"><div class="board-top">' + (me() ? '<button class="backlink" data-a="bdback">‹ Back</button>' : '') + syncPill() + faces + '</div>' +
      '<div class="board-left">' + boardCard() + goals + '</div><div class="board-right"><div class="board-kids" style="--n:' + Math.max(1, kids.length) + '">' + (kids.map(boardKid).join('') || '<div class="card"><div class="empty">Add a child in Family to start quests.</div></div>') + '</div>' + boardAgenda() + '</div></div>';
  }
  // Done! on the board is written for that kid, by that kid.
  function boardDone(qid, mid) {
    var q = S.recs.quest[qid]; if (!q || !S.byId[mid]) return;
    var w = JF.questOpen(q); if (!w.open) { lockToast(q, w); render(); return; }
    var kind = JF.askKind(q);
    if (kind) askSheet(q, kind, mid); else finishQuest(q, {}, mid);
  }
  // A bonus is stars (for the shop and levels) or money (into Unsorted, the kid divides it).
  function bonusSheet(id) {
    var RPS = [1000, 2000, 5000, 10000];
    var v = U.sheet('Bonus for ' + name(id), U.chips('cur', [['star', '⭐ Stars'], ['money', '💵 Money']], 'star') +
      '<div id="bs"><label class="f">Stars</label>' + U.chips('amt', [[5, '+5'], [10, '+10'], [20, '+20'], [50, '+50'], [100, '+100'], [-10, '−10'], [-20, '−20']], 10) +
      '<label class="f">Or type an amount</label><input type="number" name="amt" inputmode="numeric" placeholder="e.g. 25 or -5"></div>' +
      '<div id="bm" class="hidden"><label class="f">Money</label>' + U.chips('rp', RPS.map(function (r) { return [r, esc(JF.rp(r))]; }), 2000) +
      '<label class="f">Or type an amount (Rp)</label><input type="number" name="rp" inputmode="numeric" placeholder="e.g. 3000"><p class="small mute" style="font-weight:650;margin:6px 0 0">It goes in as money to divide into the jars.</p></div>' +
      '<label class="f">What for</label><input type="text" name="why" placeholder="e.g. Helped Mama without being asked"><div class="foot"><button class="btn" data-x="save">Give</button></div>', {
      onChip: function (g, val, root) { if (g === 'cur') { U.$('#bs', root).classList.toggle('hidden', val !== 'star'); U.$('#bm', root).classList.toggle('hidden', val !== 'money'); } }
    });
    U.$('[data-x="save"]', v).onclick = function () {
      var cur = U.readChips(v, 'cur')[0] || 'star', why = U.val(v, 'why'), st = JF.build(ST.log).stats[id];
      if (cur === 'star') {
        var n = Math.round(Number(U.val(v, 'amt')) || Number(U.readChips(v, 'amt')[0]) || 0);
        if (!n) { U.toast('Pick an amount first.', true); return; }
        if (n < 0 && st.stars + n < 0) { U.toast(name(id) + ' only has ' + st.stars + ' stars, so ' + (-n) + ' cannot be taken back.', true); return; }
        ST.add('bonus', { m: id, c: n, cur: 'star', why: why });
        U.closeSheet(); U.toast((n > 0 ? '+' : '') + n + ' stars for ' + name(id)); U.chime();
        return;
      }
      var rp = Math.round(Number(U.val(v, 'rp')) || Number(U.readChips(v, 'rp')[0]) || 0), c = rp / S.coinRp;
      if (rp > 0 && badStep(rp)) return;
      if (c <= 0) { U.toast('Type at least ' + JF.rp(S.coinRp) + '.', true); return; }
      ST.add('bonus', { m: id, c: c, cur: 'money', why: why });
      U.closeSheet(); U.toast('+' + JF.rp(c * S.coinRp) + ' for ' + name(id) + ' to divide'); U.chime();
    };
  }
  // A parent hands real money out of one jar. Give is the offering for Sunday school.
  function cashSheet(id) {
    var st = JF.build(ST.log).stats[id], j = st.jars;
    if (j.give + j.save + j.spend <= 0) { U.toast(name(id) + ' has no money in the jars yet.' + (j.unsorted ? ' ' + JF.rp(j.unsorted * S.coinRp) + ' still needs dividing first.' : ''), true); return; }
    var first = j.give > 0 ? 'give' : j.spend > 0 ? 'spend' : 'save';
    var v = U.sheet('Give money out', '<p class="mute" style="font-weight:650;margin-top:0">Give the money in real life, then record it here.</p><label class="f">From which jar</label>' +
      U.chips('jar', ['give', 'save', 'spend'].map(function (k) { return [k, JAR[k][0] + ' ' + JAR[k][1] + ' · ' + esc(rpOf(j[k]))]; }), first) +
      '<p class="small" id="jl" style="font-weight:750;margin:10px 0 0"></p><label class="f">How much (Rp)</label><input type="number" name="rp" inputmode="numeric"><div class="foot"><button class="btn" data-x="save">Record it</button></div>', {
      onChip: function (g, val, root) { if (g === 'jar') pick(val, root); }
    });
    function pick(k, root) {
      U.$('[name="rp"]', root).value = j[k] * S.coinRp;
      U.$('#jl', root).textContent = k === 'give' ? '💝 Offering for Sunday school' : k === 'save' ? '🐷 Taking money out of savings' : '🛍️ Money to spend';
    }
    pick(first, v);
    U.$('[data-x="save"]', v).onclick = function () {
      var jar = U.readChips(v, 'jar')[0], rp = Math.round(Number(U.val(v, 'rp')) || 0), c = rp / S.coinRp;
      if (rp > 0 && badStep(rp)) return;
      var err = JF.cashCheck(JF.build(ST.log).stats[id], jar, c, S.coinRp); // look again right before saving
      if (err) { U.toast(err, true); return; }
      ST.add('cash', { m: id, c: c, rp: c * S.coinRp, jar: jar, why: jar === 'give' ? 'Offering for Sunday school' : '' });
      U.closeSheet(); U.toast(jar === 'give' ? 'Recorded ' + JF.rp(c * S.coinRp) + ' as offering for Sunday school' : 'Recorded ' + JF.rp(c * S.coinRp) + ' from the ' + JF.JAR_NAMES[jar] + ' jar');
    };
  }
  // Parents reward saving with money straight into the Save jar.
  function savingSheet(id) {
    var st = JF.build(ST.log).stats[id], ten = Math.ceil(st.jars.save * 0.1);
    var v = U.sheet('Saving bonus for ' + name(id), '<p class="mute" style="font-weight:650;margin-top:0">This goes straight into the Save jar. There is ' + esc(rpOf(st.jars.save)) + ' in it now.</p>' +
      (ten > 0 ? U.chips('ten', [['1', '10% of Save jar · ' + esc(rpOf(ten))]], '1') : '') +
      '<label class="f">' + (ten > 0 ? 'Or type an amount (Rp)' : 'How much (Rp)') + '</label><input type="number" name="rp" inputmode="numeric" placeholder="e.g. 5000"><div class="foot"><button class="btn" data-x="save">Add to Save</button></div>');
    U.$('[data-x="save"]', v).onclick = function () {
      var typed = Math.round(Number(U.val(v, 'rp')) || 0), c = typed ? typed / S.coinRp : U.readChips(v, 'ten').length ? ten : 0;
      if (typed > 0 && badStep(typed)) return;
      if (c <= 0) { U.toast('Type at least ' + JF.rp(S.coinRp) + '.', true); return; }
      ST.add('bonus', { m: id, c: c, cur: 'money', jar: 'save', why: 'Saving bonus' });
      U.closeSheet(); U.toast('+' + JF.rp(c * S.coinRp) + ' in ' + name(id) + '\'s Save jar'); U.chime();
    };
  }
  // The kid divides all money that is not divided yet. Simple mode uses the family split, no nudging.
  function divideSheet(mid) {
    var kid = S.byId[mid], st = JF.build(ST.log).stats[mid], m0 = st.jars.unsorted;
    if (!kid) return;
    if (m0 <= 0) { U.toast('There is no money to divide right now.', true); return; }
    var sm = simple(kid), p = JF.splitMoney(m0, S.split), min = JF.giveMin(m0), step = Math.max(1, Math.round(1000 / S.coinRp));
    function cell(k) {
      var btns = sm ? '' : '<div class="nudge"><button type="button" class="iconbtn" data-n="' + k + '-" aria-label="Less in ' + JAR[k][1] + '">−</button><button type="button" class="iconbtn" data-n="' + k + '+" aria-label="More in ' + JAR[k][1] + '">＋</button></div>';
      return '<div class="jar ' + k + '"><div class="jic" style="--f:' + Math.round(p[k] / Math.max(1, m0) * 100) + '%"><span aria-hidden="true">' + JAR[k][0] + '</span></div><b class="num">' + esc(rpOf(p[k])) + '</b><span>' + JAR[k][1] + '</span>' + btns + '</div>';
    }
    function body() {
      return '<p style="font-weight:750;margin:0 0 12px;text-align:center">You have ' + esc(rpOf(m0)) + ' to divide.</p><div class="jars' + (sm ? ' big' : '') + '">' + cell('give') + cell('save') + cell('spend') + '</div>' +
        '<p class="small mute" style="text-align:center;font-weight:700;margin:12px 0 0">Give first, then save, then spend.</p>' +
        '<div class="foot"><button class="btn alt" data-close>Not now</button><button class="btn" data-x="ok">Divide it 🫙</button></div>';
    }
    var v = U.sheet('Divide my money', body());
    // Moves money between jars. Give never goes below 10%, nothing goes below zero.
    function move(from, to) {
      var have = from === 'give' ? p.give - min : p[from], a = Math.min(step, have);
      if (a <= 0) return false;
      p[from] -= a; p[to] += a; return true;
    }
    v.addEventListener('click', function (e) {
      var b = e.target.closest('[data-n]');
      if (b) {
        var n = b.getAttribute('data-n'), k = n.slice(0, -1), up = n.slice(-1) === '+', ok;
        if (k === 'spend') ok = up ? (move('save', 'spend') || move('give', 'spend')) : move('spend', 'save');
        else ok = up ? move('spend', k) : move(k, 'spend');
        if (!ok) U.toast(k === 'give' && !up ? 'Give needs at least 10%.' : 'That jar cannot change any more that way.', true);
        U.$('.bd', v).innerHTML = body(); U.chime('soft');
        return;
      }
      if (!e.target.closest('[data-x="ok"]')) return;
      var fresh = JF.build(ST.log).stats[mid].jars.unsorted; // look again: a sync may have changed it
      if (fresh !== m0) { U.closeSheet(); U.toast('Your money changed just now. Have another look.', true); return; }
      var err = JF.jarCheck(m0, p);
      if (err) { U.toast(err, true); return; }
      ST.add('jar', { m: mid, give: p.give, save: p.save, spend: p.spend });
      U.closeSheet(); V.jarAnim = mid; render(); setTimeout(function () { V.jarAnim = ''; }, 1500);
      U.celebrate('🫙', 'Money divided!', 'Give first, then save, then spend. Well done!');
    });
  }
  /* ================= quests actions ================= */
  // Duties count at once. A paid job a kid marks waits for a parent's OK. byKid: the kid did the tapping.
  function markDone(qid, mid, extra, byKid) {
    var q = S.recs.quest[qid], m = S.byId[mid]; if (!q || !m) return null;
    var d = { q: qid, m: mid, day: S.today, c: Number(q.c) || 0, kind: JF.questKind(q), title: q.title, emoji: q.emoji || '' };
    if (byKid && d.kind === 'job') d.need = 1;
    if (extra) for (var k in extra) d[k] = extra[k];
    return ST.add('done', d, byKid ? mid : '');
  }
  function finishQuest(q, extra, mid) {
    var m = S.byId[mid || ST.me]; if (!m || !markDone(q.id, m.id, extra, true)) return;
    U.chime(); U.confetti(40);
    V.nowId = q.id; // the next quest slides up
    U.toast(JF.questKind(q) === 'job' ? 'Sent to Mama and Papa. The money comes after their OK.' : 'Nice! +' + JF.doneStars('duty', q.c) + ' stars');
    tapAnim('#q-' + q.id); afterUndo();
  }
  function lockToast(q, w) {
    U.toast(w.state === 'late' ? (JF.part(q.part) === 'morning' ? 'Morning quests close at 12 pm. Try again tomorrow morning.' : 'This one is closed for today.') : 'This one opens at ' + JF.hourLabel(w.opens) + '. Come back then!');
  }
  // "Thank You, Jesus, for..." after Pray before bed, and "Who did you help?" after Help someone. Both can be skipped.
  function askSheet(q, kind, mid) {
    var m = S.byId[mid || ST.me];
    if (kind === 'thanks') {
      var opts = JF.THANKS.map(function (t) { return [t[0], t[1], t[2]]; }).concat(JF.littlesOf(S, m.id).map(function (l) { return ['l:' + l.id, l.emoji || '🧸', l.name]; }));
      var v = U.sheet('Thank You, Jesus, for…', '<p class="mute" style="font-weight:650;margin:0">Tap what you are thankful for.</p><div class="thanks" data-group="thanks" data-multi>' + opts.map(function (t) {
        return '<button type="button" data-chip="' + esc(t[0]) + '"><span class="em" aria-hidden="true">' + esc(t[1]) + '</span>' + esc(t[2]) + '</button>';
      }).join('') + '<button type="button" data-chip="other"><span class="em" aria-hidden="true">✏️</span>something else</button></div>' +
        '<div id="oth" class="hidden"><input type="text" name="text" maxlength="80" placeholder="Thank You, Jesus, for…" aria-label="Something else you are thankful for"></div>' +
        '<div class="foot"><button class="btn alt" data-x="skip">Skip</button><button class="btn" data-x="amen">Amen 🙏</button></div>', {
        onChip: function (g, val, root) { if (val === 'other') U.$('#oth', root).classList.toggle('hidden', !U.$('[data-chip="other"]', root).classList.contains('on')); }
      });
      U.$('[data-x="amen"]', v).onclick = function () {
        var picks = U.readChips(v, 'thanks').filter(function (x) { return x !== 'other'; }), ex = {};
        if (picks.length) ex.thanks = picks;
        var t = JF.clean(U.val(v, 'text'), 80); if (t && U.$('[data-chip="other"]', v).classList.contains('on')) ex.text = t;
        U.closeSheet(); finishQuest(q, ex, m.id);
      };
      U.$('[data-x="skip"]', v).onclick = function () { U.closeSheet(); finishQuest(q, {}, m.id); };
    } else if (kind === 'little') {
      // Only this kid's own little ones, so nobody can take care of someone else's.
      var ls = JF.littlesOf(S, m.id);
      if (!ls.length) { U.toast('Add a little one first, on the My little ones card.', true); return; }
      var lv = U.sheet('My little ones', '<p class="mute" style="font-weight:650;margin:0 0 6px">What did you do for them today?</p>' + ls.map(function (l) {
        return '<div class="lcare"><div class="row" style="margin:12px 0 6px"><span style="font-size:32px" aria-hidden="true">' + esc(l.emoji || '🧸') + '</span><b style="font-size:18px">' + esc(l.name) + '</b></div>' +
          U.chips('l-' + l.id, JF.LITTLE_DO.map(function (a) { return [a[0], a[1] + ' ' + a[2]]; }), [], true) + '</div>';
      }).join('') + '<div class="foot"><button class="btn" data-x="ok">Done 🧸</button></div>');
      U.$('[data-x="ok"]', lv).onclick = function () {
        var list = ls.map(function (l) { return { id: l.id, did: U.readChips(lv, 'l-' + l.id) }; }).filter(function (x) { return x.did.length; });
        if (!list.length) { U.toast('Tap what you did for at least one of them.', true); return; }
        U.closeSheet(); finishQuest(q, { little: list }, m.id);
      };
    } else {
      var h = U.sheet('Who did you help?', '<p class="mute" style="font-weight:650;margin:0 0 4px">You can leave this empty.</p><input type="text" name="text" maxlength="100" placeholder="e.g. I carried the bags for Grandma" aria-label="Who did you help?" autofocus>' +
        '<div class="foot"><button class="btn alt" data-x="skip">Skip</button><button class="btn" data-x="ok">Done 🤝</button></div>');
      U.$('[data-x="ok"]', h).onclick = function () { var t = JF.clean(U.val(h, 'text'), 100); U.closeSheet(); finishQuest(q, t ? { text: t } : {}, m.id); };
      U.$('[data-x="skip"]', h).onclick = function () { U.closeSheet(); finishQuest(q, {}, m.id); };
    }
  }
  // A parent says "Not yet" to a done quest, today's or yesterday's.
  function rejectSheet(eid, after) {
    var e = S.dones.filter(function (x) { return x.id === eid; })[0]; if (!e) return;
    var what = e.st === 'wait' ? ' gets no money yet for "' + e.d.title + '".' : ' loses what they got for "' + e.d.title + '".';
    var then = e.d.day === S.today ? ' It is back on the list, and they cannot undo this.' : ' They cannot undo this.';
    var v = U.sheet('Not yet', '<p class="mute" style="font-weight:650;margin-top:0">' + esc(name(e.d.m) + what + then) + '</p>' + U.chips('why', [['Not finished yet', 'Not finished yet'], ['Please do it properly', 'Please do it properly'], ['Not today', 'Not today']], 'Not finished yet') +
      '<label class="f">Or write your own</label><input type="text" name="why" id="nwhy" placeholder="Optional"><div class="foot"><button class="btn" data-x="save">Send it back</button></div>');
    U.$('[data-x="save"]', v).onclick = function () { ST.add('rev', { e: eid, ok: 0, why: U.val(v, 'why') || U.readChips(v, 'why')[0] || 'Not yet' }); U.closeSheet(); if (after) after(); };
  }

  // Kids add, rename and remove their own little ones. Parents can change anyone's.
  function littleEdit(mid, l) {
    var owner = S.byId[mid], isNew = !l;
    if (!owner) return;
    if (!isParent() && ST.me !== mid) { U.toast('Only ' + owner.name + ' can change these.', true); return; }
    l = l || { m: mid, emoji: '🧸' };
    var v = U.sheet(isNew ? 'New little one' : l.name, '<label class="f">Name</label><input type="text" name="name" maxlength="24" value="' + esc(l.name || '') + '" placeholder="e.g. Bun"' + (isNew ? ' autofocus' : '') + '>' +
      '<label class="f">Who is it</label>' + U.emojis('emoji', LITTLE_EMO, l.emoji) +
      '<div class="foot">' + (isNew ? '' : '<button class="btn no" data-x="del">Remove</button>') + '<button class="btn" data-x="save">' + (isNew ? 'Add' : 'Save') + '</button></div>');
    U.$('[data-x="save"]', v).onclick = function () {
      var n = JF.clean(U.val(v, 'name'), 24); if (!n) { U.toast('Give your little one a name.', true); return; }
      var o = copy(l); o.id = l.id || JF.uid('l'); o.m = mid; o.name = n; o.emoji = U.readChips(v, 'emoji')[0] || '🧸';
      ST.rec('little', o); U.closeSheet(); U.toast(isNew ? n + ' is here! 🧸' : 'Saved');
    };
    var d = U.$('[data-x="del"]', v);
    if (d) d.onclick = function () { U.confirm('Remove ' + l.name + '?', l.name + ' leaves the list.', 'Remove', function () { var o = copy(l); o.del = 1; ST.rec('little', o); }); };
  }
  function jarSetSheet() {
    var sp = S.split;
    var v = U.sheet('Money jars', '<p class="mute" style="font-weight:650;margin-top:0">How new money is split when a child divides it. Give is always at least 10%. Spend gets the rest. Older kids can still move a little between jars.</p>' +
      '<label class="f">💝 Give</label>' + U.chips('g', [[10, '10%'], [15, '15%'], [20, '20%']], sp.give) +
      '<label class="f">🐷 Save</label>' + U.chips('s', [[10, '10%'], [20, '20%'], [30, '30%'], [40, '40%'], [50, '50%']], sp.save) +
      '<p class="small" id="spl" style="font-weight:750;margin:12px 0 0"></p><div class="foot"><button class="btn" data-x="save">Save</button></div>', {
      onChip: function (g, val, root) { upd(root); }
    });
    function upd(root) { var g = Number(U.readChips(root, 'g')[0]) || 10, sv = Number(U.readChips(root, 's')[0]) || 0; U.$('#spl', root).textContent = g + sv > 100 ? 'That is more than 100%.' : '🛍️ Spend gets ' + (100 - g - sv) + '%'; }
    upd(v);
    U.$('[data-x="save"]', v).onclick = function () {
      var g = Number(U.readChips(v, 'g')[0]) || 10, sv = Number(U.readChips(v, 's')[0]) || 0;
      if (g + sv > 100) { U.toast('Give and Save together cannot be more than 100%.', true); return; }
      var o = copy(S.set); o.id = 'main'; o.jarGive = g; o.jarSave = sv; o.jarSpend = 100 - g - sv; ST.rec('set', o); U.closeSheet(); U.toast('Saved');
    };
  }

  /* ================= agenda ================= */
  function agItem(it, ro) {
    if (it.bday) return '<div class="ag bday"><div class="tm">🎂</div><div class="grow"><div class="t">' + esc(it.bday.name) + '\'s birthday</div><div class="small" style="font-weight:700">Turns ' + it.age + '</div></div></div>';
    var ev = it.ev, who = String(ev.who || '').split(',').filter(Boolean).map(function (id) { return S.byId[id]; }).filter(Boolean);
    return '<' + (ro ? 'div class="ag"' : 'button class="ag" data-a="editev" data-v="' + esc(ev.id) + '" data-d="' + esc(it.day) + '"') + '><div class="tm">' + (ev.time ? esc(ev.time) + (ev.end ? '<small>' + esc(ev.end) + '</small>' : '') : '<small>All day</small>') + '</div><div class="em" aria-hidden="true">' + esc(ev.emoji || '📅') + '</div><div class="grow"><div class="t">' + esc(ev.title) + '</div>' +
      (ev.place || ev.note ? '<div class="mute small" style="font-weight:600">' + esc([ev.place, ev.note].filter(Boolean).join(' · ')) + '</div>' : '') +
      (who.length ? '<div class="dots">' + who.map(function (m) { return '<i style="--c:' + col(m) + '" title="' + esc(m.name) + '"></i>'; }).join('') + '<span class="mute small" style="font-weight:700;margin-left:2px">' + esc(who.length === S.members.length ? 'Everyone' : who.map(function (m) { return m.name; }).join(', ')) + '</span></div>' : '') + '</div></' + (ro ? 'div' : 'button') + '>';
  }
  function holidayLine() {
    var a = S.set.holFrom, b = S.set.holTo; if (!a || !b || b < S.today) return '';
    var d = { day: 'numeric', month: 'short' };
    return '<div class="banner info"><span class="grow">🏖️ School holiday ' + (a <= S.today ? 'until ' + esc(fmtDay(b, d)) : esc(fmtDay(a, d) + ' to ' + fmtDay(b, d))) + '</span></div>';
  }
  function agendaView() {
    var filt = '<div class="chips" style="margin-bottom:6px">' + [['', '👨‍👩‍👧‍👦 Everyone']].concat(S.members.map(function (m) { return [m.id, esc(m.emoji) + ' ' + esc(m.name)]; })).map(function (o) {
      return '<button class="chip' + (V.agWho === o[0] ? ' on' : '') + '" data-a="agwho" data-v="' + esc(o[0]) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
    function mine(it) { return !V.agWho || it.bday || !it.ev.who || String(it.ev.who).split(',').indexOf(V.agWho) >= 0; }
    var out = '';
    JF.agenda(S, S.today, V.agDays).forEach(function (d, i) {
      // Things that happen every day are shown once at the bottom, not on every single day.
      var items = d.items.filter(function (it) { return mine(it) && !(it.ev && it.ev.rep === 'daily'); });
      if (!items.length && i > 1) return;
      out += '<div class="dayhead' + (i === 0 ? ' today' : '') + '"><b>' + esc(dayLabel(d.day)) + '</b>' + (i < 2 ? '<span class="mute small">' + esc(fmtDay(d.day, { weekday: 'long', day: 'numeric', month: 'long' })) + '</span>' : '') + '</div>' +
        (items.length ? items.map(function (it) { return agItem(it); }).join('') : '<div class="mute small" style="padding:4px 6px 8px;font-weight:650">Nothing planned.</div>');
    });
    var daily = S.events.filter(function (ev) { return ev.rep === 'daily' && JF.happens(S, ev, S.today) && mine({ ev: ev }); })
      .sort(function (a, b) { return String(a.time || '99').localeCompare(String(b.time || '99')); });
    return '<div style="margin-bottom:10px">' + filt + '</div>' + holidayLine() + '<button class="btn wide" data-a="addev" style="margin-bottom:6px">＋ Add to the agenda</button>' + out +
      (V.agDays < 42 ? '<button class="btn alt wide" data-a="agmore" style="margin-top:14px">Show ' + (V.agDays === 7 ? 'the next 3 weeks' : 'the next 6 weeks') + '</button>' : '') +
      (daily.length ? '<div class="dayhead"><b>Every day</b></div>' + daily.map(function (ev) { return agItem({ ev: ev, day: S.today }); }).join('') : '') +
      '<p class="mute small" style="text-align:center;margin-top:16px;font-weight:650">Birthdays come from each person\'s profile in Family.</p>';
  }
  function evSheet(ev, day, onSave) {
    var isNew = !ev || !S.recs.ev[ev.id] || !!S.recs.ev[ev.id].del; ev = ev || { day: day || S.today, who: ST.me, emoji: '📅', rep: 'none' };
    var rep = ev.rep || 'none', wk = /^weekly:(.*)$/.exec(rep), repKey = wk ? 'weekly' : rep;
    var body = '<label class="f">What</label><input type="text" name="title" value="' + esc(ev.title || '') + '" placeholder="e.g. Swimming lesson"' + (isNew ? ' autofocus' : '') + '>' +
      '<label class="f">Icon</label>' + U.emojis('emoji', EV_EMO, ev.emoji) +
      '<div class="row" style="gap:10px"><div class="grow"><label class="f">Date</label><input type="date" name="day" value="' + esc(ev.day || S.today) + '"></div></div>' +
      '<div class="row" style="gap:10px"><div class="grow"><label class="f">From</label><input type="time" name="time" value="' + esc(ev.time || '') + '"></div><div class="grow"><label class="f">To</label><input type="time" name="end" value="' + esc(ev.end || '') + '"></div></div>' +
      '<label class="f">Who</label>' + U.chips('who', S.members.map(function (m) { return [m.id, esc(m.emoji) + ' ' + esc(m.name)]; }), String(ev.who || '').split(','), true) +
      '<label class="f">Repeat</label>' + U.chips('rep', [['none', 'Once'], ['daily', 'Every day'], ['weekly', 'Every week'], ['monthly', 'Every month'], ['yearly', 'Every year']], repKey) +
      '<div id="wkd" class="' + (repKey === 'weekly' ? '' : 'hidden') + '" style="margin-top:10px">' + U.chips('wd', [1, 2, 3, 4, 5, 6, 7].map(function (n) { return [n, DAYN[n]]; }), wk ? wk[1].split(',') : [JF.isoDow(ev.day || S.today)], true) + '</div>' +
      '<div id="hol" class="' + (repKey === 'none' ? 'hidden' : '') + '"><label class="f">In school holidays</label>' + U.chips('hol', [['0', 'Show'], ['1', 'Hide']], JF.isSchool(ev) ? '1' : '0') + '</div>' +
      '<label class="f">Where</label><input type="text" name="place" value="' + esc(ev.place || '') + '" placeholder="Optional">' +
      '<label class="f">Note</label><input type="text" name="note" value="' + esc(ev.note || '') + '" placeholder="Optional, e.g. bring swim cap">' +
      '<div class="foot">' + (isNew ? '' : '<button class="btn no" data-x="del">' + (repKey !== 'none' ? 'Remove' : 'Delete') + '</button>') + '<button class="btn" data-x="save">' + (isNew ? 'Add' : 'Save') + '</button></div>' +
      (!isNew && repKey !== 'none' ? '<button class="btn alt wide" data-x="skip" style="margin-top:12px">Skip only ' + esc(dayLabel(day)) + '</button>' : '');
    var touched = false;
    var v = U.sheet(isNew ? 'Add to the agenda' : 'Edit', body, { onChip: function (g, val, root) {
      if (g === 'hol') { touched = true; return; }
      if (g === 'rep') { var r = U.readChips(root, 'rep')[0]; U.$('#wkd', root).classList.toggle('hidden', r !== 'weekly'); U.$('#hol', root).classList.toggle('hidden', r === 'none'); }
      if (touched || (g !== 'rep' && g !== 'wd')) return;
      var how = U.readChips(root, 'rep')[0], yes = JF.isSchool({ rep: how === 'weekly' ? 'weekly:' + U.readChips(root, 'wd').join(',') : how, school: ev.school });
      U.$$('[data-group="hol"] [data-chip]', root).forEach(function (b) { var on = (b.getAttribute('data-chip') === '1') === yes; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    } });
    U.$('[data-x="save"]', v).onclick = function () {
      var t = U.val(v, 'title'); if (!t) { U.toast('Give it a name first.', true); return; }
      var r = U.readChips(v, 'rep')[0] || 'none';
      if (r === 'weekly') { var ds = U.readChips(v, 'wd'); if (!ds.length) { U.toast('Pick at least one day of the week.', true); return; } r = 'weekly:' + ds.sort().join(','); }
      var o = { id: ev.id || JF.uid('v'), title: t, emoji: U.readChips(v, 'emoji')[0] || '📅', day: U.val(v, 'day') || S.today, time: U.val(v, 'time'), end: U.val(v, 'end'), who: U.readChips(v, 'who').join(','), rep: r, place: U.val(v, 'place'), note: U.val(v, 'note'), skip: ev.skip || '' };
      if (touched && r !== 'none') o.school = Number(U.readChips(v, 'hol')[0]) || 0; else if (ev.school != null) o.school = ev.school;
      ST.rec('ev', o); if (onSave) onSave(o); U.closeSheet(); U.toast(isNew ? 'Added to the agenda' : 'Saved');
    };
    var del = U.$('[data-x="del"]', v);
    if (del) del.onclick = function () { U.confirm(repKey !== 'none' ? 'Remove this?' : 'Delete this?', '"' + ev.title + '" goes from the agenda' + (repKey !== 'none' ? ', every time it repeats' : '') + '.', repKey !== 'none' ? 'Remove' : 'Delete', function () { var o = copy(ev); o.del = 1; ST.rec('ev', o); U.toast('Removed'); }); };
    var sk = U.$('[data-x="skip"]', v);
    if (sk) sk.onclick = function () { var o = copy(ev); o.skip = (o.skip ? o.skip + ',' : '') + day; ST.rec('ev', o); U.closeSheet(); U.toast('Skipped ' + dayLabel(day)); };
  }
  function copy(o) { var x = {}; for (var k in o) if (k[0] !== '_' && k !== 't') x[k] = o[k]; return x; }

  /* ================= lists ================= */
  function listsView() {
    var seg = '<div class="seg" role="tablist">' + [['shop', '🛒 Shopping'], ['todo', '✅ To-do'], ['info', '📌 Info']].map(function (s) { return '<button role="tab" aria-selected="' + (V.list === s[0]) + '" class="' + (V.list === s[0] ? 'on' : '') + '" data-a="list" data-v="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>';
    if (V.list === 'info') return seg + infoList();
    var items = S.items.filter(function (i) { return i.list === V.list; });
    var open = items.filter(function (i) { return !i.done; }), done = items.filter(function (i) { return i.done; });
    if (V.list === 'todo') open.sort(function (a, b) { return String(a.due || '9999').localeCompare(String(b.due || '9999')); });
    function row(i) {
      var who = i.who ? S.byId[i.who] : null, late = i.due && i.due < S.today && !i.done;
      return '<div class="li' + (i.done ? ' done' : '') + '"><button class="chk' + (i.done ? ' on' : '') + '" data-a="tick" data-v="' + esc(i.id) + '" aria-label="' + (i.done ? 'Mark not done' : 'Mark done') + ': ' + esc(i.text) + '">' + (i.done ? '✓' : '') + '</button><button class="grow" style="text-align:left;min-height:44px" data-a="edititem" data-v="' + esc(i.id) + '"><div class="txt">' + esc(i.text) + (i.qty ? ' <span class="mute">× ' + esc(i.qty) + '</span>' : '') + '</div>' +
        (i.due ? '<div class="small" style="font-weight:700;color:' + (late ? 'var(--no)' : 'var(--mute)') + '">' + (late ? 'Overdue · ' : 'Due ') + esc(dayLabel(i.due)) + '</div>' : '') + '</button>' + (who ? av(who, 'sm') : '') + '</div>';
    }
    var add = '<div class="addbar"><input type="text" id="newitem" placeholder="' + (V.list === 'shop' ? 'Add something to buy' : 'Add a to-do') + '" enterkeyhint="done" autocomplete="off"><button class="btn" data-a="additem" aria-label="Add">＋</button></div>';
    return seg + add + '<div class="card">' + (open.length ? open.map(row).join('') : '<div class="empty"><span class="big">' + (V.list === 'shop' ? '🧺' : '🎈') + '</span>' + (V.list === 'shop' ? 'Nothing to buy right now.' : 'No to-dos. Nice.') + '</div>') + '</div>' +
      (done.length ? '<div class="sec"><h2 class="mute" style="font-size:17px">' + (V.list === 'shop' ? 'In the basket' : 'Done') + '</h2><button class="link" data-a="cleardone">Clear</button></div><div class="card flat">' + done.map(row).join('') + '</div>' : '');
  }
  function infoList() {
    var notes = S.items.filter(function (i) { return i.list === 'info' && (!i.priv || isParent()); });
    return '<button class="btn wide" data-a="addnote" style="margin-bottom:14px">＋ Add a note</button>' + (notes.length ? notes.map(function (n) {
      return '<button class="card" style="display:block;width:100%;text-align:left" data-a="editnote" data-v="' + esc(n.id) + '"><div class="row"><h3 class="grow">' + esc(n.title || 'Note') + '</h3>' + (n.priv ? '<span class="tag">🔒 Parents</span>' : '') + '</div><div style="white-space:pre-wrap;margin-top:6px;font-weight:550">' + esc(n.text) + '</div></button>';
    }).join('') : '<div class="card"><div class="empty"><span class="big">📌</span>Keep things everyone needs here: school times, uniform days, emergency numbers.</div></div>');
  }
  function itemSheet(i) {
    var todo = i.list === 'todo';
    var v = U.sheet(todo ? 'To-do' : 'Shopping item', '<label class="f">' + (todo ? 'What' : 'Item') + '</label><input type="text" name="text" value="' + esc(i.text) + '">' +
      (todo ? '<label class="f">Who</label>' + U.chips('who', [['', 'Anyone']].concat(S.members.map(function (m) { return [m.id, esc(m.emoji) + ' ' + esc(m.name)]; })), i.who || '') + '<label class="f">Due</label><input type="date" name="due" value="' + esc(i.due || '') + '">'
        : '<label class="f">How many</label><input type="text" name="qty" value="' + esc(i.qty || '') + '" placeholder="Optional, e.g. 2 packs">') +
      '<div class="foot"><button class="btn no" data-x="del">Delete</button><button class="btn" data-x="save">Save</button></div>');
    U.$('[data-x="save"]', v).onclick = function () {
      var o = copy(i); o.text = U.val(v, 'text') || i.text;
      if (todo) { o.who = U.readChips(v, 'who')[0] || ''; o.due = U.val(v, 'due'); } else o.qty = U.val(v, 'qty');
      ST.rec('item', o); U.closeSheet();
    };
    U.$('[data-x="del"]', v).onclick = function () { var o = copy(i); o.del = 1; ST.rec('item', o); U.closeSheet(); U.toast('Deleted'); };
  }
  function noteSheet(n) {
    var isNew = !n; n = n || { list: 'info' };
    var v = U.sheet(isNew ? 'New note' : 'Edit note', '<label class="f">Title</label><input type="text" name="title" value="' + esc(n.title || '') + '" placeholder="e.g. School"' + (isNew ? ' autofocus' : '') + '><label class="f">Note</label><textarea name="text" placeholder="Times, numbers, reminders">' + esc(n.text || '') + '</textarea>' +
      (isParent() ? '<label class="f">Who can see it</label>' + U.chips('priv', [['0', 'Everyone'], ['1', '🔒 Parents only']], n.priv ? '1' : '0') : '') +
      '<div class="foot">' + (isNew ? '' : '<button class="btn no" data-x="del">Delete</button>') + '<button class="btn" data-x="save">Save</button></div>');
    U.$('[data-x="save"]', v).onclick = function () {
      var o = copy(n); o.id = n.id || JF.uid('n'); o.list = 'info'; o.title = U.val(v, 'title'); o.text = U.val(v, 'text');
      if (!o.title && !o.text) { U.toast('Write something first.', true); return; }
      if (isParent()) o.priv = U.readChips(v, 'priv')[0] === '1' ? 1 : 0;
      ST.rec('item', o); U.closeSheet();
    };
    var d = U.$('[data-x="del"]', v); if (d) d.onclick = function () { U.confirm('Delete this note?', 'It will be gone for everyone.', 'Delete', function () { var o = copy(n); o.del = 1; ST.rec('item', o); }); };
  }

  /* ================= shop ================= */
  // Ten sticker spots for kids who do not read numbers yet.
  function stickerRow(pct, n) {
    n = n || 10; var on = Math.floor(Math.min(1, pct) * n + 1e-9), out = '';
    for (var i = 0; i < n; i++) out += '<i class="' + (i < on ? 'on' : '') + '"></i>';
    return '<div class="stickers" aria-hidden="true">' + out + '</div>';
  }
  function shopView() {
    var m = me(), st = S.stats[m.id], sm = simple(m), have = st.stars;
    var wallet = '<div class="hero" style="--c:' + col(m) + '"><div class="wallet"><div style="font-size:46px">⭐</div><div class="grow"><div class="lvl">My stars</div><div class="big num">' + have + '</div><div class="xp">stars to spend</div></div></div></div>';
    var rs = S.rewards.filter(function (r) { return r.on !== 0; }), nxt = rs.filter(function (r) { return Number(r.c) > have; })[0];
    var prizes = rs.map(function (r) {
      var c = Number(r.c) || 0, can = have >= c, isNext = nxt && nxt.id === r.id;
      var prog = can ? '' : (sm ? stickerRow(have / c) : '<div class="bar prog"><i style="width:' + (Math.min(1, have / c) * 100).toFixed(1) + '%"></i></div>');
      return '<div class="prize' + (isNext ? ' next' : '') + '"><div class="em">' + esc(r.emoji || '🎁') + '</div><div class="grow" style="display:flex;flex-direction:column;gap:8px;flex:1;width:100%">' + (isNext ? '<div class="sub">Next up</div>' : '') + '<div class="t">' + esc(kidText(r.title)) + '</div>' + stars(c) + prog + (can ? '' : '<div class="more num">' + (c - have) + ' more' + (isNext ? '!' : '') + '</div>') +
        (can ? '<button class="btn sm" data-a="buy" data-v="' + esc(r.id) + '">Get it</button>' : '') + '</div></div>';
    }).join('');
    var mine = S.buys.filter(function (e) { return e.d.m === m.id; }).slice(-8).reverse();
    var treats = mine.length ? '<div class="sec"><h2>My treats</h2></div><div class="card">' + mine.map(function (e) {
      return '<div class="li"><span style="font-size:24px">' + esc(e.d.emoji || '🎁') + '</span><div class="grow"><div class="txt">' + esc(kidText(e.d.title)) + '</div><div class="mute small">' + esc(when(e.ts)) + '</div></div><span class="tag ' + (e.st === 'given' ? 'ok' : e.st === 'waiting' ? 'wait' : 'no') + '">' + (e.st === 'given' ? '✓ Got it' : e.st === 'waiting' ? '⏳ Coming' : 'Refunded') + '</span></div>';
    }).join('') + '</div>' : '';
    return '<div class="grid2"><div>' + wallet + '<div class="sec"><h2>Pick a reward</h2></div><div class="shop">' + (prizes || '<div class="card"><div class="empty">The shop is empty. Ask Mama or Papa to add rewards.</div></div>') + '</div></div><div>' + treats + fgoalCards() + '</div></div>';
  }
  function rewardsPage() {
    var wallets = S.kids.map(function (k) { var st = S.stats[k.id]; return '<div class="card wallet">' + av(k, 'lg') + '<div class="grow"><h3>' + esc(k.name) + '</h3><div class="mute small num">⭐ ' + st.stars + ' stars · ' + esc(rpOf(st.coins)) + ' in jars</div></div><button class="btn sm alt" data-a="kid" data-v="' + esc(k.id) + '">Open</button></div>'; }).join('');
    var all = S.rewards.map(function (r) {
      return '<button class="prize' + (r.on === 0 ? ' locked' : '') + '" data-a="editreward" data-v="' + esc(r.id) + '"><div class="em">' + esc(r.emoji || '🎁') + '</div><div class="t">' + esc(r.title) + '</div><div class="row">' + stars(r.c) + '</div>' + (r.on === 0 ? '<span class="tag">Hidden</span>' : '') + '</button>';
    }).join('');
    return '<div class="grid2"><div><div class="sec" style="margin-top:6px"><h2>Rewards in the shop</h2><button class="link" data-a="addreward">Add</button></div><div class="shop">' + all + '</div></div><div><div class="sec" style="margin-top:6px"><h2>Wallets</h2></div>' + wallets +
      '<div class="card"><div class="row"><span style="font-size:28px">⭐</span><div class="grow"><b>Rewards cost stars</b><div class="mute small">Money stays in the jars. Open a child to give money out.</div></div></div></div></div></div>';
  }
  function rewardSheet(r) {
    var isNew = !r; r = r || { c: 50, emoji: '🎁', on: 1 };
    var v = U.sheet(isNew ? 'New reward' : 'Edit reward', '<label class="f">Reward</label><input type="text" name="title" value="' + esc(r.title || '') + '" placeholder="e.g. Pick Saturday breakfast"' + (isNew ? ' autofocus' : '') + '>' +
      '<label class="f">Icon</label>' + U.emojis('emoji', REWARD_EMO, r.emoji) +
      '<label class="f">' + 'Price in stars' + '</label><input type="number" name="c" inputmode="numeric" value="' + esc(r.c) + '"><p class="small mute" style="font-weight:700;margin:6px 0 0">A day of duties and Bible time is about 40 to 50 stars.</p>' +
      '<label class="f">In the shop</label>' + U.chips('on', [['1', 'Showing'], ['0', 'Hidden']], r.on === 0 ? '0' : '1') +
      '<div class="foot">' + (isNew ? '' : '<button class="btn no" data-x="del">Delete</button>') + '<button class="btn" data-x="save">Save</button></div>');
    U.$('[data-x="save"]', v).onclick = function () {
      var t = U.val(v, 'title'), c = Math.round(Number(U.val(v, 'c')) || 0);
      if (!t || c <= 0) { U.toast('Give it a name and a price above 0.', true); return; }
      var o = copy(r); o.id = r.id || JF.uid('r'); o.title = t; o.c = c; o.emoji = U.readChips(v, 'emoji')[0] || '🎁'; o.on = U.readChips(v, 'on')[0] === '0' ? 0 : 1;
      ST.rec('reward', o); U.closeSheet();
    };
    var d = U.$('[data-x="del"]', v); if (d) d.onclick = function () { U.confirm('Delete this reward?', '"' + r.title + '" leaves the shop.', 'Delete', function () { var o = copy(r); o.del = 1; ST.rec('reward', o); }); };
  }
  // A kid gets a reward with their stars. mid is the kid; a parent can do it for them from the kid's sheet.
  function buyFor(rid, mid) {
      var kid = S.byId[mid], forKid = mid !== ST.me;
      var r = S.recs.reward[rid], st = S.stats[mid]; if (!r || !kid) return;
      var cost = Number(r.c) || 0;
      var v = U.sheet('Get this reward?', '<div style="text-align:center"><div style="font-size:64px">' + esc(r.emoji || '🎁') + '</div><h2>' + esc(kidText(r.title)) + '</h2><p class="mute" style="font-weight:700">Costs ' + cost + ' ' + starW(cost) + '. ' + (forKid ? esc(kid.name) + ' will have ' : 'You will have ') + (st.stars - cost) + ' left.</p></div><div class="foot"><button class="btn alt" data-close>Not now</button><button class="btn" data-x="yes">Yes, get it</button></div>');
      U.$('[data-x="yes"]', v).onclick = function () {
        // Look again right before saving: a sync may have changed the price or the stars since this sheet opened.
        var F = JF.build(ST.log), fr = F.recs.reward[r.id], mine = F.stats[mid];
        if (!fr || fr.del) { U.closeSheet(); U.toast('This reward is not in the shop any more.', true); return; }
        var fc = Number(fr.c) || 0;
        if (fc !== cost) { U.closeSheet(); U.toast('The price changed to ' + fc + ' ' + starW(fc) + '. Have another look.', true); return; }
        var h = mine ? mine.stars : 0;
        if (h < fc) { U.toast((forKid ? kid.name + ' needs ' : 'You need ') + (fc - h) + ' more ' + starW(fc - h) + ' for this.', true); return; }
        var bd = { r: r.id, m: mid, c: fc, title: fr.title, emoji: fr.emoji || '🎁', cur: 'star' };
        ST.add('buy', bd); U.closeSheet(); if (forKid) U.toast(fr.title + ' for ' + kid.name + '. It is on your list to hand over.'); else U.celebrate(fr.emoji || '🎁', 'It\'s yours!', 'Mama or Papa will give it to you soon.');
      };
    }
  // Parent: pick a reward from the shop for a kid, paid with the kid's stars.
  function rewardPick(mid) {
    var kid = S.byId[mid], have = S.stats[mid].stars;
    var rs = S.rewards.filter(function (r) { return r.on !== 0; });
    if (!rs.length) { U.toast('The shop is empty. Add rewards in Family > Rewards first.', true); return; }
    var v = U.sheet('Get a reward for ' + kid.name, '<p class="mute" style="font-weight:650;margin-top:0">' + esc(kid.name) + ' has ' + have + ' ' + starW(have) + '.</p><div class="shop">' + rs.map(function (r) {
      var c = Number(r.c) || 0;
      return '<button class="prize' + (c > have ? ' locked' : '') + '" data-r="' + esc(r.id) + '"><div class="em">' + esc(r.emoji || '🎁') + '</div><div class="t">' + esc(kidText(r.title)) + '</div><div class="row">' + stars(c) + '</div></button>';
    }).join('') + '</div>');
    v.addEventListener('click', function (e) {
      var b = e.target.closest('[data-r]'); if (!b) return;
      var r = S.recs.reward[b.getAttribute('data-r')], c = Number(r && r.c) || 0;
      if (c > have) { U.toast(kid.name + ' needs ' + (c - have) + ' more ' + starW(c - have) + ' for this.', true); return; }
      buyFor(r.id, mid);
    });
  }
  function goalSheet(mid, gid) {
    var list = (S.stats[mid].goals || []).map(function (x) { return x.g; });
    var g = gid && gid !== 'new' ? S.recs.goal[gid] : (!gid && list.length === 1 ? list[0] : null), isNew = !g;
    if (isNew && list.length >= JF.GOAL_MAX) { U.toast('You can have ' + JF.GOAL_MAX + ' goals at a time. Finish or remove one first.', true); return; }
    g = g || { m: mid, emoji: '🧱' };
    var first = !isNew && list.length > 1 && list[0].id !== g.id;
    var v = U.sheet(isNew ? 'New savings goal' : 'Savings goal', '<label class="f">I\'m saving for</label><input type="text" name="title" value="' + esc(g.title || '') + '" placeholder="e.g. New LEGO set"' + (isNew ? ' autofocus' : '') + '>' +
      '<label class="f">Icon</label>' + U.emojis('emoji', ['🧱', '🎮', '⚽', '🚲', '🎧', '📚', '🧸', '🎨', '🛹', '🎹', '👟', '🎁'], g.emoji) +
      '<label class="f">How much does it cost (Rp)</label><input type="number" name="rp" inputmode="numeric" value="' + esc(g.rp || '') + '" placeholder="e.g. 450000">' +
      (isNew && list.length ? '<p class="small mute" style="font-weight:650;margin:10px 0 0">It goes after your other goals. Your Save money fills them in order.</p>' : '') +
      (first ? '<div class="foot" style="margin-top:12px"><button class="btn alt" data-x="first">⬆️ Save for this one first</button></div>' : '') +
      '<div class="foot">' + (isNew ? '' : '<button class="btn no" data-x="del">Remove</button>') + '<button class="btn" data-x="save">Save</button></div>');
    U.$('[data-x="save"]', v).onclick = function () {
      var t = U.val(v, 'title'), rp = Math.round(Number(U.val(v, 'rp')) || 0);
      if (!t || rp <= 0) { U.toast('Write what it is and how much it costs.', true); return; }
      var o = copy(g); o.id = g.id || JF.uid('g'); o.m = mid; o.title = t; o.rp = rp; o.emoji = U.readChips(v, 'emoji')[0] || '🐷';
      if (isNew) o.ord = list.reduce(function (n, x) { return Math.max(n, Number(x.ord) || 0); }, 0) + 1;
      ST.rec('goal', o); U.closeSheet(); U.toast(isNew && list.length ? 'Goal added. You can do it!' : 'Goal set. You can do it!');
    };
    var f = U.$('[data-x="first"]', v); if (f) f.onclick = function () {
      var o = copy(g); o.ord = list.reduce(function (n, x) { return Math.min(n, Number(x.ord) || 0); }, 0) - 1;
      ST.rec('goal', o); U.closeSheet(); U.toast('Saving for ' + g.title + ' first now');
    };
    var d = U.$('[data-x="del"]', v); if (d) d.onclick = function () { U.confirm('Remove this goal?', '"' + g.title + '" comes off the list. The money stays in the Save jar.', 'Remove', function () { var o = copy(g); o.del = 1; ST.rec('goal', o); U.closeSheet(); }); };
  }
  // Parent: the goal was bought. Takes the price out of the Save jar and moves the goal off the list.
  function goalBuySheet(mid, gid) {
    var g = S.recs.goal[gid]; if (!g) { U.toast('That goal is gone. It may have been removed on another phone.', true); return; }
    var rp = Number(g.rp) || 0, c = Math.ceil(rp / S.coinRp);
    U.confirm('Bought ' + g.title + '?', 'This takes ' + JF.rp(c * S.coinRp) + ' out of ' + name(mid) + '\'s Save jar. Pay for it in real life first.', 'Bought it', function () {
      var err = JF.cashCheck(JF.build(ST.log).stats[mid], 'save', c, S.coinRp); // look again right before saving
      if (err) { U.toast(err, true); return; }
      ST.add('cash', { m: mid, c: c, rp: c * S.coinRp, jar: 'save', why: 'Bought ' + g.title });
      var o = copy(g); o.reached = 1; ST.rec('goal', o);
      U.closeSheet(); U.toast('🎉 ' + g.title + ' bought with ' + name(mid) + '\'s savings'); U.chime();
    });
  }

  /* ================= family team goal, offering, school holiday ================= */
  // next: the old goal was enjoyed, so this saves a new one that starts counting today.
  function fgoalSheet(next) {
    var old = S.fgoals[0], g = next || !old ? { emoji: '🍿', target: old ? old.target : 500 } : old;
    var v = U.sheet(next ? 'The next goal' : 'Family team goal', '<p class="mute" style="font-weight:650;margin-top:0">All the kids\' stars count toward it together, so they cheer each other on instead of competing.</p><label class="f">Goal</label><input type="text" name="t" id="fgt" value="' + esc(g.title || '') + '" placeholder="e.g. Family movie night"><label class="f">Icon</label>' + U.emojis('emoji', ['🍿', '🏖️', '🍕', '🎳', '🏊', '🎡', '🍦', '⛺'], g.emoji) +
      '<label class="f">Stars needed together</label><input type="number" name="n" inputmode="numeric" value="' + esc(g.target) + '">' + (g.id ? '<label class="f">Count from</label>' + U.chips('from', [['keep', 'Keep counting'], ['today', 'Start again today']], 'keep') : '') +
      '<div class="foot">' + (g.id ? '<button class="btn no" data-x="del">Remove</button>' : '') + '<button class="btn" data-x="save">Save</button></div>');
    U.$('[data-x="save"]', v).onclick = function () {
      var t = U.val(v, 't'), n = Math.round(Number(U.val(v, 'n')) || 0); if (!t || n <= 0) { U.toast('Name the goal and how many stars it needs.', true); return; }
      var o = copy(g); o.id = g.id || JF.uid('f'); o.title = t; o.target = n; o.emoji = U.readChips(v, 'emoji')[0] || '🎉'; if (!g.from || U.readChips(v, 'from')[0] === 'today') { o.from = S.today; o.night = ''; }
      ST.rec('fgoal', o);
      if (next && old) { var gone = copy(old); gone.del = 1; ST.rec('fgoal', gone); }
      U.closeSheet(); U.toast('Saved');
    };
    var dl = U.$('[data-x="del"]', v); if (dl) dl.onclick = function () { var o = copy(g); o.del = 1; ST.rec('fgoal', o); U.closeSheet(); };
  }
  // A reached goal gets a night on the agenda.
  function pickNight(gid) {
    var g = S.recs.fgoal[gid]; if (!g) return;
    var had = S.recs.ev['night_' + gid];
    var ev = had && !had.del ? had : { id: 'night_' + gid, title: g.title, emoji: g.emoji || '🎉', day: S.today, who: S.members.map(function (m) { return m.id; }).join(','), rep: 'none' };
    evSheet(ev, ev.day, function (o) { var x = copy(S.recs.fgoal[gid]); x.night = o.day; ST.rec('fgoal', x); });
  }
  function holidaySheet() {
    var v = U.sheet('School holiday', '<p class="mute" style="font-weight:650;margin-top:0">School quests and repeating school events rest on these days.</p><label class="f">From</label><input type="date" name="a" value="' + esc(S.set.holFrom || '') + '"><label class="f">To</label><input type="date" name="b" value="' + esc(S.set.holTo || '') + '"><div class="foot">' + (S.set.holFrom ? '<button class="btn no" data-x="off">Turn off</button>' : '') + '<button class="btn" data-x="save">Save</button></div>');
    function save(a, b, msg) { var o = copy(S.set); o.id = 'main'; o.holFrom = a; o.holTo = b; ST.rec('set', o); U.closeSheet(); U.toast(msg); }
    U.$('[data-x="save"]', v).onclick = function () {
      var a = U.val(v, 'a'), b = U.val(v, 'b');
      if (!a || !b) { U.toast('Pick both days.', true); return; }
      if (b < a) { U.toast('The last day cannot be before the first day.', true); return; }
      save(a, b, 'Holiday saved');
    };
    var off = U.$('[data-x="off"]', v); if (off) off.onclick = function () { save('', '', 'Holiday turned off'); };
  }

  /* ================= family ================= */
  function keyLine() { return ST.keyOld && isParent() ? 'This phone still uses the HQ code. Paste the new JFam script once, then open JFam again.' : ''; }
  function familyView() {
    var note = keyLine() ? '<div class="banner info"><span class="grow">' + keyLine() + '</span></div>' : '';
    var people = '<div class="sec"><h2>Our family</h2><button class="link" data-a="addmember">Add</button></div><div class="card">' + S.members.map(function (m) {
      return '<button class="setrow" data-a="member" data-v="' + esc(m.id) + '">' + av(m) + '<span class="grow">' + esc(m.name) + '<div class="mute small">' + (m.role === 'parent' ? 'Parent' + (m.pin ? ' · PIN on' : ' · no PIN yet') : 'Level ' + S.stats[m.id].lv.lvl + ' ' + esc(S.stats[m.id].lv.title)) + '</div></span><span class="go">›</span></button>';
    }).join('') + '</div>';
    function page(v, ic, label, n) { return row('page', ic, label, n, ' data-v="' + v + '"'); }
    var waiting = S.prayers.filter(function (p) { return !p.ans; }).length;
    var rows = '<div class="card rows">' + page('days', '📖', 'Kids\' Bible days') + page('prayer', '🙏', 'Prayer wall', waiting || '') + page('lists', '📝', 'Lists', S.items.filter(function (i) { return i.list !== 'info' && !i.done; }).length || '') +
      row('quests', '🗺️', 'Duties and jobs', S.quests.length) + page('rewards', '🎁', 'Rewards') + row('fgoal', '🍿', 'Family team goal') +
      row('jarset', '🫙', 'Money jars', S.split.give + ' · ' + S.split.save + ' · ' + S.split.spend) +
      row('holiday', '🏖️', 'School holiday', S.set.holFrom && S.set.holTo >= S.today ? shortDay(S.set.holFrom) + ' to ' + shortDay(S.set.holTo) : 'Off') +
      row('board', '🖥️', 'Family board') + row('link', '📲', 'Share a setup link') + row('setowner', '📱', 'Set this phone up for…', ownerMember() ? ownerMember().name : 'Nobody') + row('lock', '🔒', 'Lock parent mode') + '</div>';
    var dev = '<div class="sec"><h2>This device</h2></div><div class="card">' +
      '<div style="padding:6px 0 10px;border-bottom:1px solid var(--line)"><div class="mute small" style="font-weight:800;margin:0 2px 6px">Look</div>' + lookSeg() + '</div>' +
      row('sound', U.soundOn() ? '🔊' : '🔈', 'Sounds', U.soundOn() ? 'On' : 'Off') + row('syncinfo', '☁️', 'Sync and connection') + row('who', '⇄', 'Switch person') + '</div>';
    var bdays = '<div class="sec"><h2>Birthdays</h2></div><div class="card">' + JF.nextBirthdays(S, S.today).map(function (b) {
      return '<div class="li">' + av(b.m) + '<div class="grow"><div class="txt">' + esc(b.m.name) + ' turns ' + b.age + '</div><div class="mute small">' + esc(fmtDay(b.day, { day: 'numeric', month: 'long' })) + '</div></div><b class="num">' + (b.inDays === 0 ? 'Today! 🎉' : b.inDays + ' days') + '</b></div>';
    }).join('') + '</div>';
    return note + '<div class="grid2"><div>' + people + rows + '</div><div>' + dev + verseCard(true) + bdays + '<p class="mute small" style="text-align:center;font-weight:650">JFam keeps your family\'s things safe and in one place.</p></div></div>';
  }
  function memberSheet(m) {
    var isNew = !m; m = m || { role: 'kid', emoji: '🐻', color: COLORS[S.members.length % COLORS.length] };
    var par = isParent();
    var v = U.sheet(isNew ? 'Add family member' : m.name, '<label class="f">Name</label><input type="text" name="name" value="' + esc(m.name || '') + '"' + (isNew ? ' autofocus' : '') + '>' +
      '<label class="f">Face</label>' + U.emojis('emoji', MEMBER_EMO, m.emoji) +
      '<label class="f">Color</label><div class="chips" data-group="color">' + COLORS.map(function (c) { return '<button type="button" data-chip="' + c + '" class="chip' + (c === m.color ? ' on' : '') + '" style="width:44px;padding:0;background:' + c + '" aria-label="' + esc(COLORNAME[c] || 'This color') + '"></button>'; }).join('') + '</div>' +
      (par ? '<label class="f">Role</label>' + U.chips('role', [['parent', 'Parent'], ['kid', 'Child']], m.role) + '<label class="f">Birthday</label><input type="date" name="bday" value="' + esc(m.bday || '') + '">' : '') +
      (par && m.role === 'parent' && !isNew ? '<button class="btn alt wide" data-x="pin" style="margin-top:16px">' + (m.pin ? 'Change PIN' : 'Set a PIN') + '</button>' : '') +
      '<div class="foot">' + (par && !isNew && m.id !== ST.me ? '<button class="btn no" data-x="del">Remove</button>' : '') + '<button class="btn" data-x="save">Save</button></div>');
    U.$('[data-x="save"]', v).onclick = function () {
      var n = U.val(v, 'name'); if (!n) { U.toast('Type a name.', true); return; }
      var o = copy(m); o.id = m.id || JF.uid('m'); o.name = n; o.emoji = U.readChips(v, 'emoji')[0] || m.emoji; o.color = U.readChips(v, 'color')[0] || m.color;
      if (par) { o.role = U.readChips(v, 'role')[0] || m.role; o.bday = U.val(v, 'bday'); o.ord = m.ord != null ? m.ord : S.members.length; }
      ST.rec('member', o); U.closeSheet(); U.toast('Saved');
    };
    var p = U.$('[data-x="pin"]', v); if (p) p.onclick = function () { pinSheet(m, 'set'); };
    var d = U.$('[data-x="del"]', v); if (d) d.onclick = function () { U.confirm('Remove ' + m.name + '?', 'Their history stays in the Sheet.', 'Remove', function () { var o = copy(m); o.del = 1; ST.rec('member', o); }); };
  }
  function questsSheet() {
    var groups = { morning: [], day: [], evening: [] };
    S.quests.forEach(function (q) { groups[JF.part(q.part)].push(q); });
    var body = '<p class="mute" style="font-weight:650;margin-top:0">Duties give stars, because we are a family. Jobs pay money and 5 stars. Tap one to change it.</p><button class="btn wide" data-x="add">＋ New quest</button>';
    ['morning', 'day', 'evening'].forEach(function (p) {
      if (!groups[p].length) return;
      body += '<div class="part ' + p + '">' + PARTS[p][0] + ' ' + PARTS[p][1] + '</div><div class="card" style="padding:6px 14px">' + groups[p].map(function (q) {
        var job = JF.questKind(q) === 'job';
        var who = JF.isBounty(q) ? '🎯 First one' : q.who === 'all' || q.who === 'any' || !q.who ? 'All kids' : String(q.who).split(',').map(name).join(', ');
        return '<button class="setrow" data-q="' + esc(q.id) + '"' + (q.on === 0 ? ' style="opacity:.5"' : '') + '><span class="ic">' + esc(q.emoji || '⭐') + '</span><span class="grow">' + esc(q.title) + '<div class="mute small">' + esc((job ? '💵 Job · ' : 'Duty · ') + who + ' · ' + JF.repLabel(q.rep)) + (q.on === 0 ? ' · paused' : '') + '</div></span>' + (job ? money(q.c) : stars(JF.doneStars('duty', q.c))) + '</button>';
      }).join('') + '</div>';
    });
    var v = U.sheet('Duties and jobs', body);
    U.$('[data-x="add"]', v).onclick = function () { questSheet(null); };
    v.addEventListener('click', function (e) { var b = e.target.closest('[data-q]'); if (b) questSheet(S.recs.quest[b.getAttribute('data-q')]); });
  }
  function questSheet(q) {
    var isNew = !q; q = q || { c: 5, emoji: '⭐', who: 'all', rep: 'daily', part: 'day', on: 1, kind: 'duty' };
    var kind = JF.questKind(q), builtIn = JF.askKind(q) === 'little';
    var wk = /^week:(.*)$/.exec(q.rep || ''), repKey = !q.rep || q.rep === 'daily' ? 'daily' : q.rep === 'once' ? 'once' : wk && wk[1] === '1,2,3,4,5' ? 'school' : wk && wk[1] === '6,7' ? 'weekend' : 'some';
    var whoKey = JF.isBounty(q) ? ['any'] : q.who === 'all' || q.who === 'any' || !q.who ? ['all'] : String(q.who).split(',');
    var starList = [5, 10, 15], sc = JF.doneStars('duty', q.c); if (kind === 'duty' && starList.indexOf(sc) < 0) starList.push(sc);
    var RPQ = [1000, 2000, 5000, 10000];
    var touched = false;
    var v = U.sheet(isNew ? 'New quest' : 'Edit quest', (builtIn ? '' : U.chips('kind', [['duty', '⭐ Duty'], ['job', '💵 Job']], kind)) +
      '<p class="small mute" id="kh" style="font-weight:650;margin:8px 0 0"></p>' +
      '<label class="f">Quest</label><input type="text" name="title" value="' + esc(q.title || '') + '" placeholder="e.g. Put shoes on the rack"' + (isNew ? ' autofocus' : '') + '>' +
      '<label class="f">Icon</label>' + U.emojis('emoji', QUEST_EMO, q.emoji) +
      '<div id="kd"><label class="f">Stars</label>' + U.chips('st', starList.map(function (n) { return [n, '⭐ ' + n]; }), kind === 'duty' ? sc : 5) + '</div>' +
      '<div id="kj"><label class="f">Pays (Rp)</label>' + U.chips('rpq', RPQ.map(function (r) { return [r, esc(JF.rp(r))]; }), kind === 'job' ? (Number(q.c) || 0) * S.coinRp : null) +
      '<input type="number" name="rp" inputmode="numeric" value="' + (kind === 'job' ? (Number(q.c) || 0) * S.coinRp : '') + '" placeholder="Or type another amount" style="margin-top:8px"></div>' +
      '<div id="mn"><label class="f">Show it</label>' + U.chips('main', [['auto', 'Main three if there is room'], ['1', 'Always on the main list'], ['0', 'Extra only']], q.main === 1 || q.main === '1' ? '1' : q.main === 0 || q.main === '0' ? '0' : 'auto') + '</div>' +
      '<label class="f">In school holidays</label>' + U.chips('hol', [['0', 'Show'], ['1', 'Hide']], JF.isSchool(q) ? '1' : '0') +
      '<label class="f">For</label>' + U.chips('who', [['all', 'All kids'], ['any', '🎯 First one to do it']].concat(S.kids.map(function (k) { return [k.id, esc(k.emoji) + ' ' + esc(k.name)]; })), whoKey, true) +
      '<label class="f">When</label>' + U.chips('rep', [['daily', 'Every day'], ['school', 'School days'], ['weekend', 'Weekends'], ['some', 'Pick days'], ['once', 'One time']], repKey) +
      '<div id="wkd" class="' + (repKey === 'some' ? '' : 'hidden') + '" style="margin-top:10px">' + U.chips('wd', [1, 2, 3, 4, 5, 6, 7].map(function (n) { return [n, DAYN[n]]; }), wk ? wk[1].split(',') : [], true) + '</div>' +
      '<label class="f">Time of day</label>' + U.chips('part', [['morning', '🌅 Morning, 4 am to 12 pm'], ['day', '☀️ Any time'], ['evening', '🌙 Evening, from 5 pm']], JF.part(q.part)) +
      (builtIn ? '' : '<label class="f">After it is done</label>' + U.chips('ask', [['none', 'Nothing'], ['thanks', '🙏 Thank You pick'], ['help', '🤝 Who did you help']], JF.askKind(q) || 'none')) +
      '<label class="f">Status</label>' + U.chips('on', [['1', 'Active'], ['0', 'Paused']], q.on === 0 ? '0' : '1') +
      '<div class="foot">' + (isNew ? '' : '<button class="btn no" data-x="del">Delete</button>') + '<button class="btn" data-x="save">Save</button></div>', {
      onChip: function (g, val, root) {
        if (g === 'rep') U.$('#wkd', root).classList.toggle('hidden', val !== 'some');
        if (g === 'hol') touched = true;
        if (!touched && (g === 'rep' || g === 'wd')) {
          var yes = JF.isSchool({ rep: repOf(root), school: q.school });
          U.$$('[data-group="hol"] [data-chip]', root).forEach(function (b) { var on = (b.getAttribute('data-chip') === '1') === yes; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        }
        if (g === 'kind') showKind(val, root);
        if (g === 'rpq') U.$('[name="rp"]', root).value = val;
        if (g === 'who') {
          var on = U.readChips(root, 'who');
          if ((val === 'all' || val === 'any') && on.indexOf(val) >= 0) U.$$('[data-group="who"] [data-chip]', root).forEach(function (b) { if (b.getAttribute('data-chip') !== val) b.classList.remove('on'); });
          else if (val !== 'all' && val !== 'any') U.$$('[data-group="who"] [data-chip="all"], [data-group="who"] [data-chip="any"]', root).forEach(function (b) { b.classList.remove('on'); });
        }
      }
    });
    function repOf(root) {
      var r = U.readChips(root, 'rep')[0] || 'daily';
      return r === 'school' ? 'week:1,2,3,4,5' : r === 'weekend' ? 'week:6,7' : r === 'some' ? 'week:' + U.readChips(root, 'wd').sort().join(',') : r;
    }
    // "First one to do it" is only for jobs. A duty is always for each kid.
    function showKind(k, root) {
      U.$('#kd', root).classList.toggle('hidden', k !== 'duty');
      U.$('#kj', root).classList.toggle('hidden', k !== 'job');
      U.$('#mn', root).classList.toggle('hidden', k === 'job');
      var any = U.$('[data-group="who"] [data-chip="any"]', root);
      any.classList.toggle('hidden', k !== 'job');
      if (k !== 'job' && any.classList.contains('on')) { any.classList.remove('on'); U.$('[data-group="who"] [data-chip="all"]', root).classList.add('on'); }
      U.$('#kh', root).textContent = k === 'job' ? 'A job pays real money, plus 5 stars.' : 'A duty gives stars. We do it because we are a family.';
    }
    showKind(kind, v);
    U.$('[data-x="save"]', v).onclick = function () {
      var t = U.val(v, 'title'); if (!t) { U.toast('Name the quest first.', true); return; }
      var k = builtIn ? 'duty' : U.readChips(v, 'kind')[0] || 'duty', c;
      if (k === 'job') {
        var rp = Math.round(Number(U.val(v, 'rp')) || Number(U.readChips(v, 'rpq')[0]) || 0);
        if (rp > 0 && badStep(rp)) return;
        c = rp / S.coinRp;
        if (c <= 0) { U.toast('Type how much this job pays, at least ' + JF.rp(S.coinRp) + '.', true); return; }
      } else c = Number(U.readChips(v, 'st')[0]) || JF.DUTY_STARS;
      var who = U.readChips(v, 'who'); who = who.indexOf('any') >= 0 && k === 'job' ? 'any' : who.indexOf('all') >= 0 || who.indexOf('any') >= 0 || !who.length ? 'all' : who.join(',');
      if (U.readChips(v, 'rep')[0] === 'some' && !U.readChips(v, 'wd').length) { U.toast('Pick at least one day.', true); return; }
      var r = repOf(v);
      var o = copy(q); o.id = q.id || JF.uid('q'); o.title = t; o.c = c; o.kind = k; o.emoji = U.readChips(v, 'emoji')[0] || '⭐'; o.who = who; o.rep = r; o.part = U.readChips(v, 'part')[0] || 'day'; o.on = U.readChips(v, 'on')[0] === '0' ? 0 : 1;
      if (!builtIn) o.ask = U.readChips(v, 'ask')[0] || 'none';
      var main = U.readChips(v, 'main')[0];
      if (k === 'job' || main === 'auto' || !main) delete o.main; else o.main = Number(main);
      if (touched) o.school = Number(U.readChips(v, 'hol')[0]) || 0;
      if (isNew) o.from = S.today;
      ST.rec('quest', o); U.toast('Saved'); questsSheet();
    };
    var d = U.$('[data-x="del"]', v); if (d) d.onclick = function () { U.confirm('Delete this quest?', '"' + q.title + '" goes away. What was already earned stays.', 'Delete', function () { var o = copy(q); o.del = 1; ST.rec('quest', o); questsSheet(); }); };
  }
  var PINLOCK = { n: 0, until: 0 };
  function pinSheet(m, mode, after) {
    var pin = '', first = '';
    function body(msg) {
      return '<p class="mute" style="text-align:center;font-weight:700;margin:0">' + esc(msg) + '</p><div class="pindots">' + [0, 1, 2, 3].map(function (i) { return '<i class="' + (i < pin.length ? 'on' : '') + '"></i>'; }).join('') + '</div><div class="pinpad">' +
        [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(function (k) { return k === '' ? '<span></span>' : '<button type="button" data-k="' + k + '" aria-label="' + (k === '⌫' ? 'Delete' : k) + '">' + k + '</button>'; }).join('') + '</div>' +
        (mode === 'set' ? '<p class="small mute" style="text-align:center;font-weight:650">The PIN keeps the kids out of the parent buttons.</p>' : '');
    }
    var msg = mode === 'set' ? 'Choose a 4-digit PIN for ' + m.name : 'Enter ' + m.name + '\'s PIN';
    var v = U.sheet(mode === 'set' ? 'Parent PIN' : 'Hi ' + m.name, body(msg));
    function draw(t) { U.$('.bd', v).innerHTML = body(t || msg); }
    v.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return;
      var k = b.getAttribute('data-k');
      if (mode !== 'set' && Date.now() < PINLOCK.until) { pin = ''; draw('Too many tries. Wait ' + Math.ceil((PINLOCK.until - Date.now()) / 1000) + ' seconds, then try again.'); return; }
      if (k === '⌫') pin = pin.slice(0, -1); else if (pin.length < 4) pin += k;
      draw();
      if (pin.length < 4) return;
      if (mode === 'set') {
        if (!first) { first = pin; pin = ''; msg = 'Type it once more'; draw(); return; }
        if (first !== pin) { first = ''; pin = ''; msg = 'Those did not match. Choose a 4-digit PIN'; draw(); U.$('.pindots', v).classList.add('shake'); return; }
        ST.hashPin(m.id, pin).then(function (h) { var o = copy(m); o.pin = h; ST.rec('member', o); ST.unlock(m.id); U.closeSheet(); U.toast('PIN saved'); if (after) after(m); });
      } else {
        ST.hashPin(m.id, pin).then(function (h) {
          if (h === m.pin) { PINLOCK.n = 0; ST.unlock(m.id); U.closeSheet(); if (after) after(m); }
          else { pin = ''; PINLOCK.n++; if (PINLOCK.n >= 5) { PINLOCK.n = 0; PINLOCK.until = Date.now() + 30000; draw('Too many tries. Wait 30 seconds, then try again.'); } else draw('Wrong PIN. Try again'); U.$('.pindots', v).classList.add('shake'); }
        });
      }
    });
  }
  // Kids only ever see a plain status line, never the address or the secret code.
  function syncStatusSheet() {
    var st = ST.sync, n = ST.pendingCount();
    var msg = ST.demo ? 'This is a sample family. Nothing is kept.' : !ST.conn ? 'Not saved yet. It is kept on this phone for now.' : st.state === 'err' ? 'Not saved yet, will retry. ' + st.msg : n ? 'Not saved yet, will retry.' : st.state === 'busy' ? 'Saving…' : st.at ? 'Saved' : 'Connecting…';
    U.sheet('Saving', '<p style="font-weight:700;margin-top:0">' + esc(msg) + '</p><div class="foot"><button class="btn" data-close>OK</button></div>');
  }
  function syncSheet() {
    if (kidMe() || (kidOwned() && !(isParent() && ST.unlocked(me().id)))) { syncStatusSheet(); return; }
    var st = ST.sync, n = ST.pendingCount();
    var status = ST.demo ? 'This is a sample family. Nothing you do here is kept.' : !ST.conn ? 'Not connected. Everything is kept on this device only.' :
      st.state === 'err' ? st.msg : st.state === 'busy' ? 'Syncing now…' : st.at ? 'Last synced at ' + clock(st.at) + (n ? '. ' + n + ' change' + (n > 1 ? 's' : '') + ' waiting to sync.' : '. Everything is saved in your Sheet.') : 'Connecting…';
    var v = U.sheet('Sync and connection', '<div class="card flat" style="font-weight:650">' + esc(status) + '</div>' + (keyLine() ? '<div class="banner info"><span class="grow">' + keyLine() + '</span></div>' : '') +
      (ST.conn ? '<button class="btn wide" data-x="now">Sync now</button>' : '') +
      '<label class="f">Apps Script address (same as HQ)</label><input type="url" name="u" value="' + esc(ST.conn ? ST.conn.url : '') + '" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://script.google.com/...">' +
      '<label class="f">' + (ST.conn && ST.conn.own ? 'JFam key' : 'Secret code') + '</label><input type="text" name="t" value="' + esc(ST.conn ? ST.conn.token : '') + '" autocomplete="off" autocapitalize="off" spellcheck="false">' +
      '<div class="foot">' + (ST.conn ? '<button class="btn no" data-x="off">Disconnect</button>' : '') + '<button class="btn alt" data-x="save">' + (ST.conn ? 'Save' : 'Connect') + '</button></div>' +
      '<p class="small mute" style="font-weight:600">Everything lives in the "jflog" tab of your HQ Data sheet. Nothing is ever changed or removed there, so the whole history stays.</p>');
    var now = U.$('[data-x="now"]', v); if (now) now.onclick = function () { U.closeSheet(); ST.syncNow(); };
    U.$('[data-x="save"]', v).onclick = function () { doConnect(U.val(v, 'u'), U.val(v, 't')); };
    var off = U.$('[data-x="off"]', v); if (off) off.onclick = function () { U.confirm('Disconnect this device?', 'Your family data stays safe in the Sheet.', 'Disconnect', function () { ST.disconnect(); }); };
  }
  function doConnect(u, t) {
    var me0 = '', own = 0;
    var lk = /[#&]connect=([^&\s]+)/.exec(u || '');
    if (lk) {
      try { var j = JSON.parse(atob(decodeURIComponent(lk[1]))); u = j.url || ''; t = j.token || ''; me0 = j.me ? String(j.me) : ''; own = j.own ? 1 : 0; }
      catch (e) { U.toast('That connect link is damaged. Paste the address and code from HQ instead.', true); return; }
    }
    if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(u)) { U.toast('That does not look like an Apps Script address. It starts with https://script.google.com/', true); return; }
    if (!t) { U.toast('Type the secret code too.', true); return; }
    U.closeSheet(); ST.applyConn({ url: u, token: t, me: me0, own: own }); ST.syncNow().then(function () { if (ST.sync.state === 'ok') U.toast('Connected to your Sheet'); });
  }
  function closedSheet() {
    U.sheet('Parent area is closed', '<p style="font-weight:650;margin-top:0">Mama or Papa needs to set a PIN on their own phone first. On that phone, open Family, tap your name, then tap Set a PIN.</p><div class="foot"><button class="btn" data-close>OK</button></div>');
  }
  // Asks for a parent PIN (any parent who has one), then carries on.
  function parentGate(after) {
    var ps = S.parents.filter(function (p) { return p.pin; });
    if (!ps.length) { closedSheet(); return; }
    if (ps.length === 1) { pinSheet(ps[0], 'check', after); return; }
    var v = U.sheet('Which parent?', '<div class="card" style="padding:6px 14px">' + ps.map(function (p) {
      return '<button class="setrow" data-p="' + esc(p.id) + '">' + av(p) + '<span class="grow">' + esc(p.name) + '</span><span class="go">›</span></button>';
    }).join('') + '</div>');
    v.addEventListener('click', function (e) { var b = e.target.closest('[data-p]'); if (b) pinSheet(S.byId[b.getAttribute('data-p')], 'check', after); });
  }
  function ownerSheet() {
    var cur = ST.owner && S.byId[ST.owner] ? ST.owner : '';
    var v = U.sheet('Set this phone up for…', '<p class="mute" style="font-weight:650;margin-top:0">This phone opens straight to that person. To switch to someone else on a child\'s phone, a parent PIN is needed.</p>' +
      U.chips('who', [['', 'Nobody, show the faces']].concat(S.members.map(function (m) { return [m.id, esc(m.emoji) + ' ' + esc(m.name)]; })), cur) +
      '<div class="foot"><button class="btn" data-x="save">Save</button></div>');
    U.$('[data-x="save"]', v).onclick = function () {
      var id = U.readChips(v, 'who')[0] || '', m = S.byId[id];
      if (m && m.role === 'kid' && !S.parents.some(function (p) { return p.pin; })) { U.toast('Set a parent PIN first (Family, tap your name, Set a PIN). Otherwise nobody could get back into parent mode on a child\'s phone.', true); return; }
      ST.setOwner(id); U.closeSheet(); U.toast(m ? 'This phone is now ' + m.name + '\'s' : 'This phone shows the faces again');
    };
  }
  function linkSheet() {
    if (!ST.conn) { U.toast('Connect this device first, then you can share a setup link.', true); return; }
    var cur = '';
    var v = U.sheet('Share a setup link', '<p style="font-weight:650;margin-top:0">Pick who the other phone or iPad is for. Send them the link (AirDrop or WhatsApp), open it in Safari, then tap Share, then Add to Home Screen.</p>' +
      U.chips('who', [['', 'Nobody, show the faces']].concat(S.members.map(function (m) { return [m.id, esc(m.emoji) + ' ' + esc(m.name)]; })), '') +
      '<label class="f">Link</label><textarea name="lnk" readonly rows="3" style="font-size:13px" aria-label="Setup link">' + esc(ST.connLink('')) + '</textarea>' +
      '<div class="banner" style="margin-top:12px"><span class="grow">' + (ST.conn.own ? 'Anyone with this link can open JFam\'s log, nothing else in HQ. Only send it to your own family\'s devices.' : 'Anyone with this link can open your family\'s Sheet, the same as HQ. Only send it to your own family\'s devices.') + '</span></div>' +
      '<div class="foot">' + (navigator.share ? '<button class="btn" data-x="share">Share link</button>' : '') + '<button class="btn alt" data-x="copy">Copy link</button></div>', {
      onChip: function (g, val, root) { cur = val; U.$('[name="lnk"]', root).value = ST.connLink(val); }
    });
    var s = U.$('[data-x="share"]', v); if (s) s.onclick = function () { navigator.share({ title: 'JFam', url: ST.connLink(cur) }).catch(function () {}); };
    U.$('[data-x="copy"]', v).onclick = function () {
      var link = ST.connLink(cur);
      if (navigator.clipboard) navigator.clipboard.writeText(link).then(function () { U.toast('Link copied'); }, function () { U.toast('Could not copy. Select the link and copy it, or use Share.', true); });
      else { var t = U.$('[name="lnk"]', v); t.focus(); t.select(); U.toast('Copying is not available here. The link is selected, so copy it by hand.', true); }
    };
  }

  /* ================= actions ================= */
  var A = {
    tab: function (d) { hush(); V.screen = null; V.page = ''; V.tab = d.v; window.scrollTo(0, 0); render(); },
    fam: function () { V.page = ''; V.tab = 'family'; window.scrollTo(0, 0); render(); },
    page: function (d) { V.page = d.v; window.scrollTo(0, 0); render(); },
    who: function () {
      function go() { ST.lock(); hush(); V.screen = null; V.pick = true; ST.setMe(''); }
      // On a child's phone, leaving that child needs a parent PIN. A parent who is already unlocked can go on.
      if (kidOwned() && !(isParent() && ST.unlocked(me().id))) { parentGate(go); return; }
      go();
    },
    backowner: function () { var o = ownerMember(); if (!o) return; ST.lock(); hush(); V.screen = null; V.pick = false; V.tab = 'home'; ST.setMe(o.id); },
    // On a child's own phone a parent steps in with their PIN.
    parentin: function () { parentGate(function (pm) { hush(); V.screen = null; V.pick = false; V.tab = 'home'; ST.setMe(pm.id); }); },
    pick: function (d) {
      var m = S.byId[d.v], o = ownerMember(); if (!m) return;
      function go() { hush(); V.screen = null; V.tab = 'home'; V.pick = false; ST.setMe(m.id); }
      if (m.role === 'parent') {
        if (o && o.id === m.id) { go(); return; } // a parent's own phone never asks
        if (kidOwned() && !m.pin) { closedSheet(); return; }
        if (m.pin && !ST.unlocked(m.id)) { pinSheet(m, 'check', go); return; }
        go();
        if (!m.pin && !ST.demo && !kidOwned()) setTimeout(function () { pinSheet(m, 'set'); }, 300);
        return;
      }
      go();
    },
    lock: function () { ST.lock(); V.pick = false; V.screen = null; V.page = ''; ST.setMe(''); U.toast('Parent mode locked'); },
    setowner: function () { ownerSheet(); },
    done: function (d) {
      var q = S.recs.quest[d.q]; if (!q) return;
      var w = JF.questOpen(q); if (!w.open) { lockToast(q, w); render(); return; }
      var kind = JF.askKind(q);
      if (kind) askSheet(q, kind); else finishQuest(q, {});
    },
    undo: function (d) {
      var e = S.dones.filter(function (x) { return x.id === d.e; })[0]; if (!e) return;
      if (!JF.canUndo(e)) { U.toast('It is too late to undo this one. Ask Mama or Papa.', true); render(); return; }
      ST.add('rev', { e: d.e, ok: 0, why: 'Undone' }, e.by);
    },
    reject: function (d) { rejectSheet(d.e, d.k ? function () { kidSheet(d.k); } : null); },
    okjob: function (d) {
      if (!isParent()) return;
      var e = S.dones.filter(function (x) { return x.id === d.e; })[0];
      if (!e || e.st !== 'wait') { U.toast('This one is not waiting any more.', true); render(); return; }
      ST.add('rev', { e: d.e, ok: 1 }); U.chime(); U.toast(rpOf(e.d.c) + ' goes to ' + name(e.d.m));
    },
    okall: function (d) {
      if (!isParent()) return;
      var list = JF.jobsWaiting(S).filter(function (e) { return !d.v || e.d.m === d.v; });
      list.forEach(function (e) { ST.add('rev', { e: e.id, ok: 1 }); });
      if (list.length) { U.chime(); U.toast('All OK'); }
    },
    qlocked: function (d) { var q = S.recs.quest[d.q]; if (q) lockToast(q, JF.questOpen(q)); },
    divide: function (d) { divideSheet(d.m || ST.me); },
    addlittle: function (d) { littleEdit(d.m || ST.me, null); },
    editlittle: function (d) { var l = S.recs.little[d.v]; if (l) littleEdit(l.m, l); },
    jarset: function () { jarSetSheet(); },
    alldone: function () { V.allDone = true; render(); },
    hear: function (d) { sayOnce(d.t); },
    bopen: function () { openBible(null); },
    bself: function () { if (!isParent()) return; openSelf(); },
    yopen: function () { if (!isParent()) return; openYear(null); },
    yjump: function () {
      var yp = JF.yearFor(S.today), sp = yp && mySpot(yp, JF.yearOf(S, me().id, yp)); if (!sp) return;
      goSpot(sp); render();
    },
    yback: function () { flushSpot(); V.screen = null; V.year = null; window.scrollTo(0, 0); render(); },
    yday: function (d) { if (!V.year) return; V.year.day = d.d; window.scrollTo(0, 0); render(); },
    yread: function (d) { if (!V.year || !V.year.open) return; V.year.open[d.v] = V.year.open[d.v] ? 0 : 1; render(); },
    yretry: function (d) { delete BIB[d.v]; render(); },
    yver: function (d) { try { localStorage.setItem(verKey(), d.v); } catch (e) { U.toast('This device could not save your choice. Storage may be full or blocked.', true); } render(); },
    ydone: function (d) {
      var yp = JF.yearFor(d.d), loc = yp && spotLocal(yp);
      if (loc && loc.day === d.d && loc.part === d.v) spotPut(yp, null); // finishing a part clears its spot
      if (V.year && V.year.here && V.year.here.indexOf(d.v + '|') === 0) V.year.here = null;
      yearMark(d.v, d.d);
    },
    yundo: function (d) {
      var yp = JF.yearFor(d.d), m = me(); if (!yp || !m || !isParent()) return;
      var list = ((S.yearBy[yp.id + '|' + m.id] || { done: {} }).done[d.d] || {})[d.v] || [];
      list.forEach(function (e) { ST.add('rev', { e: e.id, ok: 0, why: 'Undone' }); });
    },
    yskip: function () {
      var yp = JF.yearFor(S.today), m = me(); if (!yp || !m || !isParent()) return;
      ST.add('year', { plan: yp.id, m: m.id, skip: S.today });
      V.year.day = S.today; U.toast('Starting fresh from today'); window.scrollTo(0, 0);
    },
    bselfsave: function (d) { var t = U.$('#deepnote'); noteSave(d.d, t ? t.value : '', false); },
    bback: function () { closeBible(); },
    bday: function (d) { hush(); V.bible.day = d.d; V.stripFix = true; window.scrollTo(0, 0); render(); },
    btap: function (d) { bibleTap(d.w, d.d); },
    bundo: function (d) {
      var e = S.bibles.filter(function (x) { return x.id === d.e; })[0]; if (!e) return;
      if (!JF.canUndo(e)) { U.toast('It is too late to undo this one.', true); render(); return; }
      ST.add('rev', { e: d.e, ok: 0, why: 'Undone' });
    },
    bnote: function () {
      var box = U.$('#ans'); if (!box) return;
      var t = JF.clean(box.value, 600), m = me(), day = box.getAttribute('data-day');
      if (!t) { U.toast('Write a little first, then save.', true); return; }
      box.defaultValue = box.value; // saved, so the redraw does not bring the typed text back
      try { localStorage.removeItem(ansKey(m.id, day)); } catch (e) {}
      ST.add('bible', { m: m.id, day: day, plan: planAt(day).id, what: 'note', note: t }); U.toast('Saved. Mama and Papa can read it.');
    },
    bcell: function (d) { cellSheet(d.m, d.d, d.p); },
    daysplan: function (d) { V.daysPlan = d.v; render(); },
    pickday: function () { pickDaySheet(); },
    listen: function () { var day = V.bible && V.bible.day || S.today; listen(youngParts(JF.planDay(planAt(day), day).d.younger)); },
    ftstart: function () { openFt(S.today); },
    ftclose: function () { closeFt(); },
    ftstep: function (d) { hush(); V.ft.step = Number(d.v); render(); },
    ftmode: function (d) { hush(); V.ft.mode = d.v; render(); },
    ftlisten: function () { ftListen(); },
    amen: function () { amen(); },
    ftundo: function () {
      var late = false;
      V.ft.ids.forEach(function (id) {
        var e = S.bibles.filter(function (x) { return x.id === id; })[0]; if (!e) return;
        if (!JF.canUndo(e)) { late = true; return; }
        ST.add('rev', { e: id, ok: 0, why: 'Undone' }, e.by);
      });
      if (late) { U.toast('It is too late to undo this one.', true); render(); return; }
      V.ft.ids = []; V.ft.step = 3; render();
    },
    tanswer: function (d) { answerSheet(d.day, d.m); },
    treply: function (d) { replySheet(d.day, d.m); },
    board: function () { V.screen = 'board'; window.scrollTo(0, 0); render(); },
    bdback: function () { V.screen = null; window.scrollTo(0, 0); render(); },
    bdone: function (d) { boardDone(d.q, d.m); },
    lstop: function () { hush(); render(); },
    give: function (d) { ST.add('give', { e: d.e }); U.toast('Marked as handed over'); },
    refund: function (d) { U.confirm('Refund this reward?', 'The stars go back to the child.', 'Refund', function () { ST.add('rev', { e: d.e, ok: 0, why: 'Refunded' }); }); },
    kid: function (d) { kidSheet(d.v); },
    kbonus: function (d) { bonusSheet(d.m); },
    kpay: function (d) { cashSheet(d.m); },
    ksave: function (d) { savingSheet(d.m); },
    kreward: function (d) { rewardPick(d.m); },
    offering: function () { offeringSheet(); },
    offer: function (d) { offer(d.m); },
    picknight: function (d) { pickNight(d.v); },
    nextgoal: function () { fgoalSheet(true); },
    holiday: function () { holidaySheet(); },
    wholeday: function () { daySheet(); },
    jobs: function () { jobsSheet(); },
    littles: function () { liveSheet('My little ones', function () { return littleCard(me()); }); },
    badges: function () { liveSheet(simple(me()) ? 'My stickers' : 'Badges', function () { return badgeCard(me(), simple(me())); }); },
    earned: function () { liveSheet('Everything I earned', function () { return '<div class="card">' + histRows(historyOf(me().id), 60) + '</div>'; }); },
    prayers: function () { liveSheet('Prayer wall', function () { return verseCard(false) + '<button class="btn wide" data-a="addpray" style="margin-bottom:12px">＋ Add something to pray about</button><div class="card">' + prayerRows(false) + '</div>'; }); },
    look: function () { liveSheet('Look', function () { return lookSeg(); }); },
    buy: function (d) { buyFor(d.v, ST.me); },
    goal: function (d) { goalSheet(d.m, d.g); },
    goalbuy: function (d) { goalBuySheet(d.m, d.g); },
    addreward: function () { rewardSheet(null); },
    editreward: function (d) { rewardSheet(S.recs.reward[d.v]); },
    agwho: function (d) { V.agWho = d.v; render(); },
    agmore: function () { V.agDays = V.agDays === 7 ? 21 : 42; render(); },
    addev: function () { evSheet(null, S.today); },
    editev: function (d) { var ev = S.recs.ev[d.v]; if (ev) evSheet(ev, d.d); },
    list: function (d) { V.list = d.v; render(); },
    additem: function () {
      var inp = U.$('#newitem'), t = inp && inp.value.trim(); if (!t) { if (inp) inp.focus(); return; }
      inp.value = ''; // the screen redraws and keeps what is typed, so clear the box first
      ST.rec('item', { id: JF.uid('i'), list: V.list, text: t, done: 0, by: ST.me });
      setTimeout(function () { var i = U.$('#newitem'); if (i) i.focus(); }, 30);
    },
    tick: function (d) { var i = S.recs.item[d.v]; if (!i) return; var o = copy(i); o.done = i.done ? 0 : 1; ST.rec('item', o); if (o.done) U.chime('soft'); },
    edititem: function (d) { var i = S.recs.item[d.v]; if (i) itemSheet(i); },
    cleardone: function () { S.items.filter(function (i) { return i.list === V.list && i.done; }).forEach(function (i) { var o = copy(i); o.del = 1; ST.rec('item', o); }); },
    addnote: function () { noteSheet(null); },
    editnote: function (d) { noteSheet(S.recs.item[d.v]); },
    addpray: function () {
      var v = U.sheet('Prayer request', '<label class="f">What should we pray for?</label><input type="text" name="t" autofocus placeholder="e.g. For Grandma\'s health"><div class="foot"><button class="btn" data-x="save">Add</button></div>');
      U.$('[data-x="save"]', v).onclick = function () { var t = U.val(v, 't'); if (!t) return; ST.rec('pray', { id: JF.uid('p'), text: t, by: ST.me }); U.closeSheet(); };
    },
    answered: function (d) { var p = S.recs.pray[d.v]; if (!p) return; var o = copy(p); o.ans = 1; o.ansDay = S.today; ST.rec('pray', o); U.celebrate('🙌', 'Praise God!', 'Marked as answered.'); },
    verse: function () {
      if (!isParent()) return;
      var v = U.sheet('Verse of the week', '<label class="f">Verse</label><textarea name="v">' + esc(S.set.verse || '') + '</textarea><label class="f">Reference</label><input type="text" name="r" value="' + esc(S.set.verseRef || '') + '" placeholder="e.g. Joshua 24:15"><div class="foot"><button class="btn" data-x="save">Save</button></div>');
      U.$('[data-x="save"]', v).onclick = function () { var o = copy(S.set); o.id = 'main'; o.verse = U.val(v, 'v'); o.verseRef = U.val(v, 'r'); ST.rec('set', o); U.closeSheet(); };
    },
    fgoal: function () { fgoalSheet(); },
    quests: function () { questsSheet(); },
    member: function (d) { memberSheet(S.byId[d.v]); },
    addmember: function () { memberSheet(null); },
    link: function () { linkSheet(); },
    theme: function (d) {
      var ok = window.jfTheme ? window.jfTheme.set(d.v) : false;
      render();
      if (!ok) U.toast('This phone would not save your choice, so the look will go back to Auto when you close JFam.', true);
    },
    sound: function () { try { localStorage.setItem('jf-sound', U.soundOn() ? '0' : '1'); } catch (e) {} render(); U.chime(); },
    syncinfo: function () {
      if (kidMe()) { syncStatusSheet(); return; }
      if (kidOwned() && !(isParent() && ST.unlocked(me().id))) { parentGate(syncSheet); return; }
      syncSheet();
    },
    syncnow: function () { ST.syncNow(); },
    hidenote: function () { V.hashNote = ''; render(); },
    badge: function (d) { var b = JF.BADGES.filter(function (x) { return x.id === d.v; })[0]; if (b) U.toast(b.e + ' ' + b.t + '. ' + b.h); },
    connect: function () { doConnect((U.$('#cu').value || '').trim(), (U.$('#ct').value || '').trim()); },
    demo: function () { ST.startDemo(window.JFSeed.demo(JF)); },
    enddemo: function () { ST.endDemo(); },
    markdone: function (d) { markDone(d.q, d.m); },
    setup: function () {
      var box = U.$('#setup'), fam = [];
      for (var i = 0; i < 4; i++) {
        var n = U.val(box, 'n' + i); if (!n) continue;
        fam.push({ id: JF.uid('m'), name: n, role: U.val(box, 'r' + i) || 'kid', emoji: ['🦁', '🌻', '🐉', '🦄'][i], color: COLORS[i] });
      }
      if (!fam.some(function (m) { return m.role === 'parent'; })) { U.toast('Add at least one parent.', true); return; }
      JFSeed.seed(JF, fam, S.today, fam[0].id).forEach(function (e) { ST.add(e.k, e.d); });
    }
  };
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-a]'); if (!el || (el.closest('.veil') && !el.closest('[data-live]'))) return;
    var a = A[el.getAttribute('data-a')]; if (!a) return;
    var d = {}; for (var i = 0; i < el.attributes.length; i++) { var at = el.attributes[i]; if (at.name.indexOf('data-') === 0) d[at.name.slice(5)] = at.value; }
    a(d, el);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target && e.target.id === 'newitem') { e.preventDefault(); A.additem(); }
    if (e.key === 'Enter' && e.target && e.target.getAttribute && e.target.getAttribute('data-a') === 'verse') A.verse();
  });

  /* ================= start ================= */
  ST.load();
  if (ST.owner && !ST.demo) ST.me = ST.owner; // a phone that belongs to someone opens straight to them
  var h = ST.readHash();
  if (h.ok) {
    if (!U.standalone()) V.hashNote = 'Connected. To keep JFam on this ' + (/iPad/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent)) ? 'iPad' : 'phone') + ', tap Share, then Add to Home Screen.';
  } else if (h.err) V.hashNote = h.err;
  document.addEventListener('click', function () { if (!V.onBoard) ST.touch(); }, true); // taps on the board never keep parent mode open
  render();
  var sameUrl = h.ask && ST.conn && ST.conn.url === h.ask.url;
  if (h.ask) U.confirm(sameUrl ? 'Use the code in this link?' : 'Use a different Sheet?', (sameUrl ? 'This link has a different code for your Sheet.' : 'This link points to a different Sheet script than the one this device uses now.') + ' Only continue if it came from your own family.', 'Replace it', function () { ST.applyConn(h.ask); ST.syncNow(); U.toast('Connected'); }, 'Keep what I have');
  if (ST.conn) ST.syncNow();
  // Roll over to the new day while the app stays open, and close parent mode when it has been idle.
  setInterval(function () {
    if (!S) return;
    var lapsed = me() && isParent() && me().pin && !ST.unlocked(me().id);
    // A new hour can open or close quests. The board stays fresh, and the sync pill shows after two minutes of waiting.
    if (S.today !== JF.dayOf() || lapsed || V.hour !== JF.hourOf(Date.now()) || V.onBoard || syncPill() !== V.pill) render();
  }, 60000);
  window.addEventListener('resize', function () { if (S && !me() && boardFits() !== !!V.onBoard) render(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
