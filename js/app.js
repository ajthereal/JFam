/* JFam app: screens and actions. */
(function () {
  'use strict';
  var JF = window.JF, ST = window.ST, U = window.U, esc = U.esc;
  var V = { tab: 'home', list: 'shop', agWho: '', hashNote: '', agDays: 7 };
  var S = null;
  // The December plan is a plain script file. If it did not load, the Bible screens say so instead of staying empty.
  if (window.JFPlan) JF.setPlan(window.JFPlan);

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
  function av(m, cls) { if (!m) return ''; return '<span class="av ' + (cls || '') + '" style="--c:' + col(m) + '" aria-hidden="true">' + esc(m.emoji || '🙂') + '</span>'; }
  function coin(n) { return '<span class="coin num">' + (n > 0 ? '' : '') + esc(n) + '</span>'; }
  function col(m) { return JF.color(m && m.color, '#8A6D5A'); }
  // Calendar days are plain dates: always format them in UTC so the device time zone cannot move them.
  function fmtDay(d, o) { var x = Object.assign({ timeZone: 'UTC' }, o); return JF.parseDay(d).toLocaleDateString('en-GB', x); }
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

  /* ---------- kids, plan, reading aloud ---------- */
  function kidMe() { var m = me(); return !!(m && m.role === 'kid'); }
  function simple(m) { return !!(m && JF.simple(m, S.today)); }
  function planAll() { return JF.plan('dec2026'); }
  function planNow() { return JF.planDay(planAll(), S.today); }
  function stars(n) { return '<span class="star num" aria-label="' + esc(n) + ' stars">' + esc(n) + '</span>'; }
  // Rupiah belong in parent screens only, so kids never see "(up to Rp 50.000)" in a reward name.
  function kidText(t) { return String(t || '').replace(/\s*\((up to )?Rp[^)]*\)/i, ''); }
  /* ---------- money system ---------- */
  // With the money system on (econ), kids see money as Rp and points as stars. Before it, the old coins.
  function econ() { return !!(S && S.econ); }
  function rpOf(c) { return JF.rp((Number(c) || 0) * S.coinRp); }
  function money(c) { return '<span class="cash num">' + esc(rpOf(c)) + '</span>'; }
  function starW(n) { return n === 1 ? 'star' : 'stars'; }
  // What a kid has to spend in the shop: stars with the money system, coins before it.
  function bal(st) { return econ() ? st.stars : st.coins; }
  function unitW(m, n) { return econ() || simple(m) ? starW(n) : (n === 1 ? 'coin' : 'coins'); }
  function cost(c, m) { return econ() || simple(m) ? stars(c) : coin(c); }
  // What a quest gives, for its card.
  function qval(q, m) {
    if (!econ()) return simple(m) ? stars(q.c) : coin(q.c);
    return JF.questKind(q) === 'job' ? money(q.c) : stars(JF.doneStars('duty', q.c));
  }
  // What a done quest gave, as short text.
  function doneTxt(e) {
    if (!econ() || e.ts < S.econFrom) return '+' + (Number(e.d.c) || 0);
    var k = JF.doneKind(S, e);
    return k === 'job' ? '+' + rpOf(e.d.c) : '+' + JF.doneStars(k, e.d.c) + ' ⭐';
  }
  function doneVal(e) {
    if (!econ() || e.ts < S.econFrom) return coin(e.d.c);
    var k = JF.doneKind(S, e);
    return k === 'job' ? money(e.d.c) : stars(JF.doneStars(k, e.d.c));
  }
  function lockLine(w) { return w.state === 'late' ? 'Closed at ' + JF.hourLabel(w.closes) : 'Opens at ' + JF.hourLabel(w.opens); }
  function tapAnim(id) { setTimeout(function () { var q = U.$(id); if (q) q.classList.add('pop'); }, 30); }
  // The page uses the one-minute undo, so draw again when the minute is over.
  function afterUndo() { setTimeout(function () { render(); }, JF.UNDO_MS + 1500); }
  function ticksFor(m, day) {
    var b = JF.bibleOf(S, m.id, day), young = JF.readVer(m, S.today) === 'younger';
    return { read: !!b.read, pray: !!b.pray, note: b.note ? b.note.d.note || '' : '', readLabel: young ? 'Listened' : 'Read' };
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
    U.$$('.sticker[data-part], .verse[data-part]').forEach(function (el) { el.classList.toggle('reading', SP.on && el.getAttribute('data-part') === (SP.parts[SP.idx] || {}).key); });
    var r = U.$('.sticker.reading, .verse.reading'); if (r && r.scrollIntoView) { try { r.scrollIntoView({ block: 'center', behavior: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } catch (e) {} }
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
  var KID_TABS = ['home', 'shop', 'me'], PARENT_TABS = ['home', 'bible', 'agenda', 'lists', 'family', 'shop'];
  function render(src) {
    // A sync must not pull the screen from under someone who is typing. It shows when they leave the box.
    if (src === 'sync' && typing()) { V.dirty = true; return; }
    V.dirty = false;
    var keep = null, a = document.activeElement, root = U.$('#app'), tabs = U.$('#tabs');
    if (a && a !== document.body && root.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && (a.id || a.name)) {
      keep = { id: a.id, name: a.name, value: a.value, s: a.selectionStart, e: a.selectionEnd };
    }
    var scroll = window.pageYOffset;
    S = JF.build(ST.log);
    V.hour = JF.hourOf(Date.now());
    var o = ownerMember();
    if (o && !me() && !V.pick) { ST.me = o.id; }
    // Parent mode closes when idle (not on the phone that belongs to that parent).
    if (me() && isParent() && me().pin && !ST.unlocked(me().id) && !(o && o.id === me().id)) { ST.me = o && !V.pick ? o.id : ''; }
    root.classList.remove('full');
    if (!ST.conn && !ST.demo && !ST.log.length) { tabs.innerHTML = ''; root.innerHTML = welcomeView(); }
    else if (!S.members.length) { tabs.innerHTML = ''; root.innerHTML = (ST.sync.state === 'busy' || (!ST.sync.at && ST.sync.state !== 'err')) && ST.conn ? loadingView() : setupView(); }
    else if (!me()) { tabs.innerHTML = ''; root.innerHTML = whoView(); }
    else {
      var tabsOk = isParent() ? PARENT_TABS : KID_TABS;
      if (tabsOk.indexOf(V.tab) < 0) V.tab = 'home';
      if (V.screen === 'bible') {
        root.classList.add('full'); tabs.innerHTML = '';
        root.innerHTML = banners() + bibleScreen();
      } else {
        var views = { home: isParent() ? parentHome : todayView, bible: bibleTab, agenda: agendaView, lists: listsView, shop: shopView, family: familyView, me: meView };
        root.innerHTML = topBar() + banners() + (views[V.tab] || views.home)();
        tabs.innerHTML = tabBar();
      }
      if (!isParent()) setTimeout(checkCelebrations, 350);
      if (isParent() && !ST.demo) setTimeout(addHelpQuest, 400);
      if (isParent() && !ST.demo) setTimeout(addLittleQuest, 500);
    }
    if (keep) {
      var el = (keep.id && document.getElementById(keep.id)) || (keep.name && U.$('#app [name="' + keep.name + '"]'));
      if (el) { try { el.value = keep.value; el.focus({ preventScroll: true }); if (keep.s != null && el.setSelectionRange) el.setSelectionRange(keep.s, keep.e); } catch (e) {} }
    }
    if (V.stripFix) { V.stripFix = false; var cur = U.$('.stamp.on'), sp = U.$('.strip'); if (cur && sp) sp.scrollLeft = cur.offsetLeft - sp.clientWidth / 2 + cur.offsetWidth / 2; }
    if (SP.on) markReading();
    if (Math.abs(window.pageYOffset - scroll) > 1) window.scrollTo(0, scroll);
  }
  ST.on(render);
  document.addEventListener('focusout', function () { setTimeout(function () { if (V.dirty && !typing()) render(); }, 60); });
  // Families that started before "Help someone today" existed get it once, from a parent's phone.
  function addHelpQuest() {
    if (!S || !isParent() || ST.demo || !S.quests.length || S.recs.quest.qhelp || V.helpAdded) return;
    V.helpAdded = true; ST.rec('quest', JF.helpQuest(S.quests.length + 1));
  }
  // And "Take care of my little ones" the same way. It only shows for kids who have added a little one.
  function addLittleQuest() {
    if (!S || !isParent() || ST.demo || !S.quests.length || S.recs.quest.qlittle || V.littleAdded) return;
    V.littleAdded = true; ST.rec('quest', JF.littleQuest(S.quests.length + 1));
  }

  function topBar() {
    var m = me(), par = isParent(), titles = { home: greet() + ',', agenda: 'Family agenda', lists: 'Lists', shop: par ? 'Rewards' : 'Shop', family: 'Family', bible: 'Bible', me: 'Me' };
    var big = V.tab === 'home' ? esc(m.name) : esc(titles[V.tab]);
    var sub = V.tab === 'home' ? titles.home : fmtDay(S.today, { weekday: 'short', day: 'numeric', month: 'short' });
    // On a child's own phone the face is not a picker. A parent steps in with their PIN, and steps back out with the same button.
    var o = ownerMember(), btn;
    if (o && o.role === 'kid' && !par) btn = '<button class="me-btn lockd" style="background:color-mix(in srgb,' + col(m) + ' 22%, var(--card))" data-a="parentin" aria-label="Parent area, needs a PIN">' + esc(m.emoji) + '</button>';
    else if (o && o.role === 'kid' && par) btn = '<button class="me-btn" style="background:color-mix(in srgb,' + col(m) + ' 22%, var(--card))" data-a="backowner" aria-label="Back to ' + esc(o.name) + '">' + esc(m.emoji) + '</button>';
    else btn = '<button class="me-btn" style="background:color-mix(in srgb,' + col(m) + ' 22%, var(--card))" data-a="who" aria-label="Switch person (now ' + esc(m.name) + ')">' + esc(m.emoji) + '</button>';
    return '<header class="top">' + btn + '<div class="hello"><div class="mute">' + sub + '</div><h1>' + big + '</h1></div>' + syncPill() + '</header>';
  }

  function syncPill() {
    var cls = '', txt;
    var n = ST.pendingCount();
    if (ST.demo) { cls = 'demo'; txt = 'Sample family'; }
    else if (!ST.conn) txt = 'This device only';
    else if (ST.sync.state === 'busy') { cls = 'busy'; txt = 'Syncing'; }
    else if (ST.sync.state === 'err') { cls = 'err'; txt = 'Not synced'; }
    else if (n) { cls = 'busy'; txt = n + ' to sync'; }
    else if (ST.sync.at && ST.legacy) { cls = 'busy'; txt = 'Old save method'; }
    else if (ST.sync.at) { cls = 'ok'; txt = 'Synced'; }
    else txt = 'Connecting';
    return '<button class="pill ' + cls + '" data-a="syncinfo" aria-label="Sync status, ' + txt + '"><i class="dot"></i>' + txt + '</button>';
  }
  function banners() {
    var out = '';
    if (V.hashNote) out += '<div class="banner info"><span class="grow">' + esc(V.hashNote) + '</span><button data-a="hidenote">OK</button></div>';
    if (ST.sync.state === 'err' && ST.sync.msg) out += '<div class="banner" role="alert"><span class="grow">' + esc(ST.sync.msg) + '</span><button data-a="syncnow">Try again</button></div>';
    if (ST.storeErr) out += '<div class="banner" role="alert"><span class="grow">' + esc(ST.storeErr) + '</span></div>';
    if (ST.legacy && ST.conn && !ST.demo) out += '<div class="banner info"><span class="grow">' + esc(ST.legacyMsg) + '</span></div>';
    if (ST.demo) out += '<div class="banner info"><span class="grow">This is a sample family to look around. Nothing you do here is kept.</span><button data-a="enddemo">Leave</button></div>';
    if (isParent() && !econ() && !ST.demo && !V.econLater && S.kids.length) out += '<div class="banner info"><span class="grow">💵 New money system is ready. Duties give stars, jobs pay money, and money goes into Give, Save and Spend jars.</span><button data-a="econlater">Later</button><button data-a="econon">Switch on</button></div>';
    return out;
  }
  function tabBar() {
    var par = isParent();
    var T = par ? [['home', '🏠', 'Home', S.toGive.length], ['bible', '📖', 'Bible'], ['agenda', '📅', 'Agenda'], ['lists', '📝', 'Lists'], ['family', '💛', 'Family']]
      : [['home', '⭐', 'Today'], ['shop', '🎁', 'Shop'], ['me', me().emoji, 'Me']];
    return '<div class="in">' + T.map(function (t) {
      return '<button class="tab' + (V.tab === t[0] ? ' on' : '') + '" data-a="tab" data-v="' + t[0] + '"' + (V.tab === t[0] ? ' aria-current="page"' : '') + '><span class="ic" aria-hidden="true">' + t[1] + '</span>' + t[2] + (t[3] ? '<span class="badge num" aria-label="' + t[3] + ' waiting">' + t[3] + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }

  /* ================= first run ================= */
  function welcomeView() {
    return '<div class="welcome"><div class="logo"><svg viewBox="0 0 160 160" role="img" aria-label="JFam logo"><rect width="160" height="160" rx="40" fill="#FFFFFF"/><path d="M80 14 V44 M69 25 H91" stroke="#1C2433" stroke-width="6" stroke-linecap="round"/><circle cx="104" cy="34" r="13" fill="#FFD66B" opacity=".35"/><circle cx="104" cy="34" r="6.5" fill="#F5B841"/><circle cx="40" cy="80" r="15" fill="#2F6FDB"/><circle cx="70" cy="74" r="15" fill="#E5484D"/><circle cx="100" cy="88" r="11" fill="#12A594"/><circle cx="124" cy="94" r="9" fill="#F5A524"/><path d="M26 110 C52 142 110 144 138 114" fill="none" stroke="#1C2433" stroke-width="10" stroke-linecap="round"/></svg></div><h1>JFam</h1>' +
      '<p>Chores turn into quests, quests turn into pocket money, and the whole family\'s week sits in one place.</p>' +
      '<div class="card"><h3>Connect to your family Sheet</h3><ol class="steps"><li>Open HQ and tap Sync. It shows your Apps Script address and secret code.</li><li>Copy each one and paste it below.</li><li>Tap Connect. Your family is already waiting.</li></ol>' +
      '<p class="small" style="margin:14px 0 4px">A connect link from Worship or another JFam phone works in the address box too.</p>' +
      '<input type="url" id="cu" placeholder="Apps Script address (https://script.google.com/...)" autocomplete="off" autocapitalize="off" spellcheck="false" style="margin-bottom:8px">' +
      '<input type="text" id="ct" placeholder="Secret code" autocomplete="off" autocapitalize="off" spellcheck="false" style="margin-bottom:12px">' +
      '<button class="btn wide" data-a="connect">Connect</button></div>' +
      '<button class="btn alt wide" data-a="demo">Look around with a sample family</button></div>';
  }
  function loadingView() { return '<div class="welcome"><div class="logo"><svg viewBox="0 0 160 160" role="img" aria-label="JFam logo"><rect width="160" height="160" rx="40" fill="#FFFFFF"/><path d="M80 14 V44 M69 25 H91" stroke="#1C2433" stroke-width="6" stroke-linecap="round"/><circle cx="104" cy="34" r="13" fill="#FFD66B" opacity=".35"/><circle cx="104" cy="34" r="6.5" fill="#F5B841"/><circle cx="40" cy="80" r="15" fill="#2F6FDB"/><circle cx="70" cy="74" r="15" fill="#E5484D"/><circle cx="100" cy="88" r="11" fill="#12A594"/><circle cx="124" cy="94" r="9" fill="#F5A524"/><path d="M26 110 C52 142 110 144 138 114" fill="none" stroke="#1C2433" stroke-width="10" stroke-linecap="round"/></svg></div><h2>Opening your family…</h2><p>Reading your Sheet.</p></div>'; }
  function setupView() {
    var rows = [['parent', '🦁'], ['parent', '🌻'], ['kid', '🐉'], ['kid', '🦄']];
    return '<div class="welcome"><div class="logo"><svg viewBox="0 0 160 160" role="img" aria-label="JFam logo"><rect width="160" height="160" rx="40" fill="#FFFFFF"/><path d="M80 14 V44 M69 25 H91" stroke="#1C2433" stroke-width="6" stroke-linecap="round"/><circle cx="104" cy="34" r="13" fill="#FFD66B" opacity=".35"/><circle cx="104" cy="34" r="6.5" fill="#F5B841"/><circle cx="40" cy="80" r="15" fill="#2F6FDB"/><circle cx="70" cy="74" r="15" fill="#E5484D"/><circle cx="100" cy="88" r="11" fill="#12A594"/><circle cx="124" cy="94" r="9" fill="#F5A524"/><path d="M26 110 C52 142 110 144 138 114" fill="none" stroke="#1C2433" stroke-width="10" stroke-linecap="round"/></svg></div><h1>Who\'s in your family?</h1><p>Type the names the way you call each other at home. You can change everything later.</p>' +
      (ST.sync.state === 'err' ? '<div class="banner" role="alert">' + esc(ST.sync.msg) + '</div>' : '') +
      '<div class="card" id="setup">' + rows.map(function (r, i) {
        return '<div class="row" style="margin-bottom:10px"><span class="av" style="--c:' + COLORS[i] + '">' + r[1] + '</span><input type="text" name="n' + i + '" placeholder="' + (r[0] === 'parent' ? 'Parent' : 'Child') + ' name" autocomplete="off"><select name="r' + i + '" style="width:110px"><option value="parent"' + (r[0] === 'parent' ? ' selected' : '') + '>Parent</option><option value="kid"' + (r[0] === 'kid' ? ' selected' : '') + '>Child</option></select></div>';
      }).join('') + '<button class="btn wide" data-a="setup" style="margin-top:6px">Start with starter quests and rewards</button></div></div>';
  }
  function whoView() {
    return '<div class="welcome" style="max-width:760px"><h1>Who\'s here?</h1><p>Tap your face.</p><div class="who-grid">' + S.members.map(function (m) {
      var st = S.stats[m.id];
      var sub = m.role === 'parent' ? (m.pin ? '🔒 Parent' : 'Parent') : simple(m) ? '⭐ ' + bal(st) + ' stars' : 'Level ' + st.lv.lvl + ' · ' + st.lv.title;
      return '<button class="who-tile" style="--c:' + col(m) + '" data-a="pick" data-v="' + esc(m.id) + '"><div class="face">' + esc(m.emoji) + '</div><b>' + esc(m.name) + '</b><span>' + esc(sub) + '</span></button>';
    }).join('') + '</div>' + (ST.demo ? '<p style="margin-top:22px"><button class="btn alt" data-a="enddemo">Leave the sample family</button></p>' : '') + (ownerMember() ? '<p style="margin-top:22px"><button class="btn alt" data-a="backowner">Back to ' + esc(ownerMember().name) + '</button></p>' : '') + '</div>';
  }

  /* ================= kid screens ================= */
  function hero(m) {
    var st = S.stats[m.id], lv = st.lv;
    if (simple(m)) {
      return '<section class="hero" style="--c:' + col(m) + '"><div class="who"><div class="ring" style="--p:1"><div class="face" aria-hidden="true">' + esc(m.emoji) + '</div></div>' +
        '<div class="grow"><h2>' + esc(m.name) + '</h2><div class="xp">You are doing great!</div></div></div>' +
        '<div class="stats"><div class="stat"><b class="num">⭐ ' + bal(st) + '</b><span>stars</span></div>' +
        '<div class="stat"><b class="num"><span class="flame' + (st.streak ? ' lit' : '') + '">🔥</span> ' + st.streak + '</b><span>' + (st.streak === 1 ? 'day in a row' : 'days in a row') + '</span></div></div></section>';
    }
    return '<section class="hero" style="--c:' + col(m) + '"><div class="who"><div class="ring" style="--p:' + lv.pct.toFixed(3) + '"><div class="face" aria-hidden="true">' + esc(m.emoji) + '</div></div>' +
      '<div class="grow"><div class="lvl">Level ' + lv.lvl + '</div><h2>' + esc(lv.title) + '</h2><div class="xp num">' + (st.xp - lv.from) + ' / ' + (lv.to - lv.from) + ' XP to level ' + (lv.lvl + 1) + '</div></div></div>' +
      '<div class="stats"><div class="stat"><b class="num">' + (econ() ? '⭐ ' + st.stars + '</b><span>stars to spend</span>' : '🪙 ' + st.coins + '</b><span>coins to spend</span>') + '</div>' +
      '<div class="stat"><b class="num"><span class="flame' + (st.streak ? ' lit' : '') + '">🔥</span> ' + st.streak + '</b><span>' + (st.streak === 1 ? 'day streak' : 'days streak') + (st.best > st.streak ? ' · best ' + st.best : '') + '</span></div></div></section>';
  }
  // The note a kid sees when a parent said "Not yet". Kids cannot undo it, they just do the quest again.
  function notYet(x) {
    if (!x.rej || x.st !== 'todo' || x.rej.why === 'Undone') return '';
    var w = x.rej.why;
    return 'Mum or Dad said not yet. ' + (w && !/^not (finished )?yet$/i.test(w) ? w : 'Give it another go!');
  }
  function questRow(x, m, forParent) {
    var q = x.q, st = x.st, right = '', sub = [], ny = forParent ? '' : notYet(x);
    var w = JF.questOpen(q), lock = !forParent && st === 'todo' && !w.open;
    if (JF.isBounty(q)) sub.push('🎯 First one to do it gets it'); else sub.push(JF.repLabel(q.rep));
    if (lock) sub = ['🔒 ' + lockLine(w)];
    if (st === 'todo') right = forParent ? '<button class="btn sm ok go" data-a="markdone" data-q="' + esc(q.id) + '" data-m="' + esc(m.id) + '">Mark done</button>'
      : lock ? '<button class="btn alt go" data-a="qlocked" data-q="' + esc(q.id) + '" aria-label="' + esc(q.title + ', ' + lockLine(w)) + '">🔒</button>'
      : '<button class="btn go" data-a="done" data-q="' + esc(q.id) + '">Done!</button>';
    else if (st === 'ok') {
      right = '<span class="tag ok">✓ ' + esc(doneTxt(x.ev)) + '</span>';
      if (forParent) right += '<button class="btn sm no" data-a="reject" data-e="' + esc(x.ev.id) + '" style="margin-left:6px">Not yet</button>';
      else if (x.ev.by === m.id && JF.canUndo(x.ev)) right += '<button class="iconbtn undo" data-a="undo" data-e="' + esc(x.ev.id) + '" aria-label="Undo">↩︎</button>';
    }
    else if (st === 'taken') { right = '<span class="tag">' + av(S.byId[x.taken.d.m], 'sm') + '</span>'; sub = ['Taken by ' + name(x.taken.d.m)]; }
    return '<div class="quest ' + st + (ny ? ' again' : '') + (lock ? ' locked' : '') + '" id="q-' + esc(q.id) + '"><div class="em" aria-hidden="true">' + esc(q.emoji || '⭐') + '</div><div class="grow"><div class="t">' + esc(q.title) + '</div><div class="s">' + (forParent && !econ() ? coin(q.c) : qval(q, m)) + ' &nbsp;' + (ny ? '<span class="note">' + esc(ny) + '</span>' : esc(sub.join(' · '))) + '</div></div>' + right + '</div>';
  }
  // Little kids get big picture tiles. Tap the words to hear them, tap the sticker button when it is done.
  function questTile(x, m) {
    var q = x.q, st = x.st, ny = notYet(x), body, w = JF.questOpen(q), lock = st === 'todo' && !w.open;
    if (lock) body = '<button class="btn alt stk" data-a="qlocked" data-q="' + esc(q.id) + '" aria-label="' + esc(q.title + ', ' + lockLine(w)) + '">🔒 ' + esc(lockLine(w)) + '</button>';
    else if (st === 'todo') body = '<button class="btn stk" data-a="done" data-q="' + esc(q.id) + '" aria-label="Done, ' + esc(q.title) + '">⭐ Done</button>';
    else if (st === 'ok') body = '<span class="got">✓ ' + (econ() ? doneVal(x.ev) : stars(x.ev.d.c)) + '</span>' + (x.ev.by === m.id && JF.canUndo(x.ev) ? '<button class="undo" data-a="undo" data-e="' + esc(x.ev.id) + '" aria-label="Undo">↩︎ Undo</button>' : '');
    else body = '<span class="tag">' + av(S.byId[x.taken.d.m], 'sm') + ' ' + esc(name(x.taken.d.m)) + '</span>';
    return '<div class="tile ' + st + (ny ? ' again' : '') + (lock ? ' locked' : '') + '" id="q-' + esc(q.id) + '"><div class="pic" aria-hidden="true">' + esc(q.emoji || '⭐') + '</div>' +
      '<button class="ttl" data-a="hear" data-t="' + esc(q.title) + '" aria-label="Hear it: ' + esc(q.title) + '">' + esc(q.title) + '</button>' +
      (econ() && st === 'todo' ? '<div>' + qval(q, m) + '</div>' : '') +
      (ny ? '<div class="small" style="font-weight:800;color:var(--no-ink)">Try again 🔄</div>' : '') + body + '</div>';
  }
  function questList(m, forParent) {
    var list = JF.questsFor(S, m, S.today);
    if (!list.length) return '<div class="card"><div class="empty"><span class="big">🌤️</span>No quests today. Enjoy your day!</div></div>';
    if (forParent || !econ()) return questBlock(list, m, forParent);
    // With the money system kids see two groups: family jobs (stars) and jobs that pay (money).
    var duties = list.filter(function (x) { return JF.questKind(x.q) === 'duty'; }), jobs = list.filter(function (x) { return JF.questKind(x.q) === 'job'; });
    function left(l) { var n = l.filter(function (x) { return x.st === 'todo'; }).length; return n ? n + ' left' : 'All done'; }
    return (duties.length ? '<div class="sec" style="margin-top:6px"><h2>My family jobs</h2><span class="mute small">' + left(duties) + '</span></div><p class="mute small subline">Because we are a family ⭐</p>' + questBlock(duties, m) : '') +
      (jobs.length ? '<div class="sec"><h2>Jobs that pay</h2><span class="mute small">' + left(jobs) + '</span></div><p class="mute small subline">Extra jobs that earn real money 💵</p>' + questBlock(jobs, m) : '');
  }
  function questBlock(list, m, forParent) {
    var sm = !forParent && simple(m);
    var out = '', part = '', open = false;
    list.forEach(function (x) {
      var p = JF.part(x.q.part);
      if (p !== part) { if (open) out += '</div>'; part = p; out += '<div class="part ' + p + '">' + PARTS[p][0] + ' ' + PARTS[p][1] + '</div>' + (sm ? '<div class="tiles">' : ''); open = sm; }
      out += sm ? questTile(x, m) : questRow(x, m, forParent);
    });
    if (open) out += '</div>';
    return out;
  }

  // The card at the very top of Today.
  function bibleCard(m) {
    var pl = planAll(); if (!pl) return '';
    var pn = planNow(), young = JF.readVer(m, S.today) === 'younger', c = col(m), kick, big, title, ref = '', btn, tk = '';
    if (pn.state === 'in') {
      var t = ticksFor(m, pn.day);
      kick = '📖 Today\'s Bible time'; big = pn.d.emoji; title = pn.d.title; ref = young ? '' : pn.d.ref;
      btn = t.read && t.pray ? (young ? '▶ Again' : 'Read it again') : (young ? '▶ Start' : 'Start');
      tk = '<div class="ticks"><div class="tick' + (t.read ? ' on' : '') + '"><i aria-hidden="true">' + (young ? '👂' : '📖') + '</i>' + t.readLabel + '</div><div class="tick' + (t.pray ? ' on' : '') + '"><i aria-hidden="true">🙏</i>Prayed</div></div>';
    } else if (pn.state === 'before') {
      kick = '📖 Bible time'; big = '🎁'; title = 'Starts on ' + fmtDay(pl.from, { day: 'numeric', month: 'long' }); btn = 'Peek at day 1';
    } else {
      var all = pl.days.filter(function (d) { var b = JF.bibleOf(S, m.id, d.day); return b.read || b.pray; }).length;
      kick = '📖 Bible time'; big = '🎉'; title = 'December plan finished'; ref = all + ' of ' + pl.days.length + ' days done'; btn = 'See all days';
    }
    return '<section class="bt' + (young ? ' young' : '') + '" style="--c:' + c + '"><span class="kick">' + kick + '</span><div class="main"><div class="big" aria-hidden="true">' + esc(big) + '</div><div class="grow"><h2>' + esc(title) + '</h2>' + (ref ? '<div class="ref">' + esc(ref) + '</div>' : '') + '</div></div>' +
      '<div class="acts"><button class="btn" data-a="bopen">' + btn + '</button>' + tk + '</div></section>';
  }
  function hud(m) {
    var st = S.stats[m.id], sm = simple(m), bn = st.bibleStreak;
    return '<div class="hud"><div><b class="num">' + (econ() ? '⭐ ' + st.stars : (sm ? '⭐ ' : '🪙 ') + st.coins) + '</b><span>' + (econ() || sm ? 'stars' : 'coins') + '</span></div>' +
      '<div><b class="num"><span class="flame' + (st.streak ? ' lit' : '') + '">🔥</span> ' + st.streak + '</b><span>quest streak</span></div>' +
      '<div><b class="num">📖 ' + bn + '</b><span>Bible days in a row</span></div></div>';
  }
  function stickerRow(pct, n) {
    n = n || 10; var on = Math.floor(Math.min(1, pct) * n + 1e-9), out = '';
    for (var i = 0; i < n; i++) out += '<i class="' + (i < on ? 'on' : '') + '"></i>';
    return '<div class="stickers" aria-hidden="true">' + out + '</div>';
  }
  // The next reward the kid has not reached yet.
  function nextReward(st) {
    var rs = S.rewards.filter(function (r) { return r.on !== 0; });
    for (var i = 0; i < rs.length; i++) if (bal(st) < (Number(rs[i].c) || 0)) return rs[i];
    return null;
  }
  function nextTreatCard(m) {
    var st = S.stats[m.id], r = nextReward(st);
    if (!r) return S.rewards.length ? '<div class="card"><div class="row"><span style="font-size:40px">🎉</span><div class="grow"><h3>You can get anything in the shop!</h3></div><button class="btn sm" data-a="tab" data-v="shop">Shop</button></div></div>' : '';
    var more = r.c - bal(st);
    return '<div class="card"><div class="row" style="margin-bottom:10px"><span style="font-size:44px">' + esc(r.emoji || '🎁') + '</span><div class="grow"><div class="mute small" style="font-weight:800">Next treat</div><h3>' + esc(kidText(r.title)) + '</h3></div></div>' + stickerRow(bal(st) / r.c) +
      '<p style="margin:10px 0 0;font-weight:850;font-size:18px">' + more + ' more ' + unitW(m, more) + '!</p></div>';
  }
  function todayView() {
    var m = me(), st = S.stats[m.id], sm = simple(m), list = JF.questsFor(S, m, S.today);
    var left = list.filter(function (x) { return x.st === 'todo'; }).length;
    var nudge = '';
    if (!sm) {
      if (st.streak && !st.doneToday) nudge = '<div class="banner info"><span class="grow">🔥 Finish one quest today to keep your ' + st.streak + '-day streak going.</span></div>';
      else if (st.nextBonus && st.doneToday && st.nextBonus.at - st.streak <= 2) nudge = '<div class="banner info"><span class="grow">🔥 ' + (st.nextBonus.at - st.streak) + ' more day' + (st.nextBonus.at - st.streak > 1 ? 's' : '') + ' to a ' + st.nextBonus.at + '-day streak bonus of ' + st.nextBonus.c + ' ' + (econ() ? 'stars' : 'coins') + '.</span></div>';
    }
    var mine = myAgenda(m, 1);
    var leftCol = bibleCard(m) + hud(m) + (econ() ? jarsCard(m) : '') + goalCard(m) + nudge + (econ() ? '' : '<div class="sec" style="margin-top:6px"><h2>Today\'s quests</h2><span class="mute small">' + (left ? left + ' left' : 'All done') + '</span></div>') + questList(m);
    var right = nextTreatCard(m) + littleCard(m) + (mine && !sm ? '<div class="sec"><h2>Today for you</h2></div>' + mine : '') + fgoalCards();
    return '<div class="grid2"><div>' + leftCol + '</div><div>' + right + '</div></div>';
  }
  // Look: Auto follows the phone. Saved on this device only, never sent to the Sheet.
  function lookSeg() {
    var cur = window.jfTheme ? window.jfTheme.get() : 'auto';
    return '<div class="seg" role="radiogroup" aria-label="Look" style="margin-bottom:0">' + [['light', '☀️ Light'], ['dark', '🌙 Dark'], ['auto', '📱 Auto']].map(function (o) {
      return '<button role="radio" aria-checked="' + (cur === o[0]) + '" class="' + (cur === o[0] ? 'on' : '') + '" data-a="theme" data-v="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function lookCard() { return '<div class="sec"><h2>Look</h2></div><div class="card">' + lookSeg() + '</div>'; }
  function meView() {
    var m = me(), sm = simple(m);
    var mine = myAgenda(m, 1);
    var verse = weekVerse(), pr = S.prayers.filter(function (p) { return !p.ans; });
    var fam = '<div class="sec"><h2>Family</h2></div>' + (verse ? '<div class="verse"><div class="small" style="font-weight:800;opacity:.85;margin-bottom:8px">Verse of the week</div><q>' + esc(JF.verseText(verse.t)) + '</q><div class="ref">' + esc(verse.ref || '') + '</div></div>' : '') +
      '<div class="card"><div class="row" style="margin-bottom:6px"><h3 class="grow">Prayer wall</h3><button class="btn sm alt" data-a="addpray">Add a prayer</button></div>' +
      (pr.length ? pr.slice(0, 6).map(function (p) { var who = S.byId[p.by]; return '<div class="prayer">' + (who ? av(who, 'sm') : '<span class="av sm">🙏</span>') + '<div class="grow"><div class="txt">' + esc(p.text) + '</div></div></div>'; }).join('') : '<div class="empty">Nothing yet. Add something to pray about.</div>') + '</div>';
    var left = hero(m) + (econ() ? jarsCard(m) : '') + goalCard(m) + littleCard(m) + badgeCard(m, sm);
    var right = (econ() ? historyCard(m) : '') + (mine && !sm ? '<div class="sec"><h2>Today for you</h2></div>' + mine : '') + fam + lookCard();
    return '<div class="grid2"><div>' + left + '</div><div>' + right + '</div></div>';
  }
  function weekVerse() {
    var pv = JF.weekVerse(planAll(), S.today);
    if (pv) return pv;
    return S.set.verse ? { t: S.set.verse, ref: S.set.verseRef || '' } : null;
  }
  function myAgenda(m, days) {
    var out = '';
    JF.agenda(S, S.today, days).forEach(function (d) {
      d.items.forEach(function (it) {
        if (it.ev && it.ev.who && String(it.ev.who).split(',').indexOf(m.id) < 0) return;
        out += agItem(it, true);
      });
    });
    return out;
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
    return '<div class="card jars-card' + (sm ? ' big' : '') + '"><div class="row" style="margin-bottom:10px"><h3 class="grow">' + (forParent ? 'Money jars' : 'My money') + '</h3>' + (j.unsorted > 0 ? '<span class="tag wait">💰 ' + esc(rpOf(j.unsorted)) + ' to divide</span>' : '') + '</div><div class="jars">' + cells + '</div>' + un + '</div>';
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
    var k = S.byId[id], hist = [], E = econ(), cut = E ? S.econFrom : Infinity, cutDay = E ? JF.dayOf(cut) : '9999-12-31', old = E ? 'money' : 'coin';
    S.dones.forEach(function (e) {
      if (e.d.m !== id) return;
      var v;
      if (e.st !== 'ok') v = e.undone ? 'undone' : e.st === 'lost' ? 'taken' : 'not yet';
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
      hist.push({ ts: e.ts, t: lab, c: e.ts < cut && !E ? '-' + e.d.c : '−' + JF.rp(e.d.rp) });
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
  function historyCard(m) { return '<div class="sec"><h2>My stars and money</h2></div><div class="card">' + histRows(historyOf(m.id), 15) + '</div>'; }

  // A kid's savings goals. With the money system they are in Rp and only the Save jar counts. Before it, in coins.
  // The Save money fills the first goal, then the next. forParent is the parent's view of a kid.
  function goalCard(m, forParent) {
    var st = S.stats[m.id], list = st.goals || [], sm = simple(m) && !forParent, E = econ();
    var amt = function (rp) { return E ? JF.rp(rp) : Math.ceil(rp / S.coinRp) + (sm ? ' stars' : ' coins'); };
    var canAdd = !sm || E;
    if (!list.length) {
      if (forParent) return '<div class="card"><div class="row"><span style="font-size:30px">🐷</span><div class="grow"><h3>No savings goal yet</h3><div class="mute small">' + esc(m.name) + ' has not set one.</div></div><button class="btn sm alt" data-a="goal" data-m="' + esc(m.id) + '">Set one</button></div></div>';
      if (isParent() || !canAdd) return '';
      return '<div class="card"><div class="row"><span style="font-size:34px">🐷</span><div class="grow"><h3>Saving for something?</h3><div class="mute small">' + (E ? 'Set a goal and watch your Save jar grow toward it.' : 'Set a goal and watch your coins grow toward it.') + '</div></div><button class="btn sm alt" data-a="goal" data-m="' + esc(m.id) + '">Set goal</button></div></div>';
    }
    var rows = list.map(function (x, i) {
      var g = x.g, edit = sm ? '' : '<button class="iconbtn" data-a="goal" data-m="' + esc(m.id) + '" data-g="' + esc(g.id) + '" aria-label="Edit ' + esc(g.title) + '">✏️</button>';
      var sub = x.done ? (forParent || isParent() ? '🎉 Ready to buy' : (E ? '🎉 You reached it! Ask a parent to take it out of your Save jar.' : '🎉 You reached it! Ask a parent to cash out.'))
        : (i === 0 || x.have > 0 ? amt(x.need - x.have) + ' more to go' : 'Next, after ' + esc(list[i - 1].g.title));
      var buy = x.done && isParent() && E ? '<button class="btn sm" data-a="goalbuy" data-m="' + esc(m.id) + '" data-g="' + esc(g.id) + '">Bought it</button>' : '';
      return '<div class="goalrow"' + (i ? ' style="margin-top:14px;padding-top:14px;border-top:1px solid var(--line, rgba(0,0,0,.08))"' : '') + '>' +
        '<div class="row" style="margin-bottom:8px"><span style="font-size:' + (sm ? 40 : 30) + 'px">' + esc(g.emoji || '🐷') + '</span><div class="grow"><h3>' + esc(g.title) + '</h3>' +
        (sm ? '' : '<div class="mute small num">' + esc(amt(x.have)) + ' of ' + esc(amt(x.need)) + '</div>') + '</div>' + buy + edit + '</div>' +
        (sm ? stickerRow(x.pct) : '<div class="bar green"><i style="width:' + (x.pct * 100).toFixed(1) + '%"></i></div>') +
        '<p class="small' + (x.done ? '' : ' mute') + '" style="margin:8px 0 0;font-weight:' + (x.done ? 750 : 650) + (sm ? ';font-size:18px' : '') + '">' + sub + '</p></div>';
    }).join('');
    var add = canAdd && list.length < JF.GOAL_MAX && (forParent || !isParent()) ? '<button class="link" data-a="goal" data-m="' + esc(m.id) + '" data-g="new">Add a goal</button>' : '';
    var head = forParent ? esc(m.name) + ' is saving for' : 'Saving for';
    return '<div class="card"><div class="row" style="margin-bottom:12px"><h3 class="grow">' + head + '</h3>' + add + '</div>' + rows + '</div>';
  }
  function fgoalCards() {
    return S.fgoals.map(function (g) {
      var p = JF.fgoalProgress(S, g);
      return '<div class="card"><div class="row" style="margin-bottom:10px"><span style="font-size:34px">' + esc(g.emoji || '🎉') + '</span><div class="grow"><div class="mute small" style="font-weight:800">Family team goal</div><h3>' + esc(g.title) + '</h3></div>' + (isParent() ? '<b class="num">' + p.n + '/' + esc(g.target) + '</b>' : '') + '</div><div class="bar"><i style="width:' + (p.pct * 100).toFixed(1) + '%"></i></div>' +
        (p.pct >= 1 ? '<p class="small" style="margin:10px 0 0;font-weight:750">🎉 You did it together! Time to plan it.</p>' : '<p class="small mute" style="margin:8px 0 0;font-weight:650">' + (econ() ? 'Every star any of you earns counts.' : 'Every star or coin any of you earns counts.') + '</p>') + '</div>';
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
    var nb = ['b7', 'b14', 'b31'].filter(function (b) { return st.badges[b]; }).length;
    if (ST.seen[key + 'lvl'] == null) { ST.seen[key + 'lvl'] = st.lv.lvl; ST.seen[key + 'sb'] = st.hits.length; ST.seen[key + 'bb'] = nb; ST.saveSeen(); return; }
    var lvlUp = !sm && st.lv.lvl > (ST.seen[key + 'lvl'] || 1);
    var sb = st.hits.length > (ST.seen[key + 'sb'] || 0) ? st.hits[st.hits.length - 1] : null;
    var bb = nb > (ST.seen[key + 'bb'] || 0) ? ['b7', 'b14', 'b31'].filter(function (b) { return st.badges[b]; }).pop() : '';
    ST.seen[key + 'lvl'] = Math.max(ST.seen[key + 'lvl'] || 1, st.lv.lvl); ST.seen[key + 'sb'] = st.hits.length; ST.seen[key + 'bb'] = Math.max(ST.seen[key + 'bb'] || 0, nb); ST.saveSeen();
    var queue = [];
    if (sb) queue.push(['🔥', sb.n + '-day streak!', 'You earned ' + sb.c + ' bonus ' + (sm || econ() ? 'stars' : 'coins') + ' for keeping it going.']);
    if (bb) { var bd = JF.BADGES.filter(function (b) { return b.id === bb; })[0]; queue.push([bd.e, bd.t + '!', bb === 'b31' ? 'You did the whole December plan. God is proud of you, and so are we.' : 'You keep coming back to God\'s Word. Keep going!']); }
    if (lvlUp) queue.push([m.emoji, 'Level ' + st.lv.lvl + '!', 'You are now a ' + st.lv.title + '.']);
    (function next() { var x = queue.shift(); if (x) U.celebrate(x[0], x[1], x[2], next); })();
  }

  /* ================= parent home ================= */
  function tickChip(on, ic, label) { return '<span class="tk' + (on ? ' on' : '') + '">' + ic + ' ' + label + (on ? ' ✓' : '') + '</span>'; }
  // Today's family question and each child's Bible ticks. This is all Mum needs.
  function famCard() {
    var pl = planAll(), pn = pl ? planNow() : null;
    var rows = S.kids.map(function (k) {
      var day = pn ? pn.day : S.today, t = ticksFor(k, day), st = S.stats[k.id];
      return '<div class="glance">' + av(k) + '<b class="grow" style="min-width:90px">' + esc(k.name) + '</b>' + tickChip(t.read, JF.readVer(k, S.today) === 'younger' ? '👂' : '📖', t.readLabel) + tickChip(t.pray, '🙏', 'Prayed') + '<span class="mute small num" style="font-weight:800">📖 ' + st.bibleStreak + ' in a row</span>' +
        (t.note ? '<div style="flex-basis:100%;padding-left:50px;font-weight:600;font-size:15px"><span class="mute small" style="font-weight:800">' + esc(k.name) + '\'s answer</span><br>' + esc(t.note) + '</div>' : '') + '</div>';
    }).join('') || '<div class="empty">Add a child in Family to follow their Bible time.</div>';
    if (!pl) return '<div class="card"><h3>Bible time</h3><p class="mute" style="font-weight:600;margin:6px 0 0">The Bible plan did not load on this device. Close JFam and open it again while online.</p>' + rows + '</div>';
    var head = pn.state === 'in' ? 'Today\'s family question' : pn.state === 'before' ? 'Starts ' + fmtDay(pl.from, { day: 'numeric', month: 'long' }) : 'December plan finished';
    return '<div class="card" style="border:3px solid color-mix(in srgb,var(--pri) 40%,transparent)"><div class="row" style="margin-bottom:6px"><span style="font-size:34px" aria-hidden="true">' + esc(pn.d.emoji) + '</span><div class="grow"><div class="mute small" style="font-weight:800">' + head + '</div><h3>' + esc(pn.d.title) + '</h3></div></div>' +
      '<p style="font-size:19px;font-weight:700;line-height:1.4;margin:6px 0 12px">' + esc(pn.d.family) + '</p>' + rows +
      '<button class="btn wide" data-a="bfam" style="margin-top:12px">Read today\'s together</button>' + selfBtn(true) + '</div>';
  }
  function parentHome() {
    var needs = '';
    if (S.toGive.length) {
      needs = '<div class="sec"><h2>Needs you</h2></div><div class="card needs-card">' + S.toGive.map(function (e) {
        return '<div class="need">' + av(S.byId[e.d.m]) + '<div class="grow"><div class="t">' + esc(e.d.emoji || '🎁') + ' ' + esc(e.d.title) + '</div><div class="s">' + esc(name(e.d.m)) + ' got this ' + esc(when(e.ts)) + '</div></div><div class="acts"><button class="btn sm no" data-a="refund" data-e="' + esc(e.id) + '">Refund</button><button class="btn sm" data-a="give" data-e="' + esc(e.id) + '">Handed over</button></div></div>';
      }).join('') + '</div>';
    }
    var kids = S.kids.map(function (k) {
      var st = S.stats[k.id], list = JF.questsFor(S, k, S.today), dn = list.filter(function (x) { return x.st === 'ok'; }).length;
      return '<button class="card kidcard" data-a="kid" data-v="' + esc(k.id) + '">' + av(k, 'lg') + '<div class="grow"><h3>' + esc(k.name) + '</h3><div class="meta">Level ' + st.lv.lvl + ' ' + esc(st.lv.title) + ' · 🔥 ' + st.streak + ' · 📖 ' + st.bibleStreak + '</div><div class="meta num">' + (econ() ? '⭐ ' + st.stars + ' · ' + esc(rpOf(st.coins)) + (st.jars.unsorted ? ' · ' + esc(rpOf(st.jars.unsorted)) + ' to divide' : '') : '🪙 ' + st.coins + ' · ' + esc(JF.rp(st.rp))) + '</div></div><div style="text-align:right"><b class="num" style="font-size:22px">' + dn + '/' + list.length + '</b><div class="meta">quests done</div></div></button>';
    }).join('');
    // Quests count at once. Here a parent can say "Not yet" afterwards.
    var done = S.dones.filter(function (e) { return e.d.day === S.today && e.st === 'ok' && S.byId[e.d.m] && S.byId[e.d.m].role === 'kid'; }).sort(function (a, b) { return b.ts - a.ts; });
    var back = S.dones.filter(function (e) { return e.d.day === S.today && e.st === 'no' && !e.undone && S.byId[e.d.m]; });
    var shown = V.allDone ? done : done.slice(0, 6);
    var doneCard = '<div class="sec"><h2>Done today</h2><span class="mute small">' + done.length + ' quest' + (done.length === 1 ? '' : 's') + '</span></div><div class="card">' + (done.length || back.length ? shown.map(function (e) {
      var extra = [];
      if (e.d.thanks && e.d.thanks.length) extra.push('Thankful for ' + thanksText(e.d));
      if (e.d.text) extra.push(e.d.text);
      if (e.d.little && e.d.little.length) extra.push(littleText(e.d.little));
      return '<div class="doneitem">' + av(S.byId[e.d.m], 'sm') + '<div class="grow"><div class="t">' + esc(e.d.emoji || '') + ' ' + esc(e.d.title) + '</div><div class="s">' + esc(name(e.d.m)) + ' · ' + esc(clock(e.ts)) + ' · ' + doneVal(e) + (extra.length ? '<br>' + esc(extra.join(' · ')) : '') + '</div></div><button class="btn sm no" data-a="reject" data-e="' + esc(e.id) + '">Not yet</button></div>';
    }).join('') + (done.length > 6 && !V.allDone ? '<button class="btn alt wide" data-a="alldone" style="margin-top:8px">Show all ' + done.length + '</button>' : '') +
      back.map(function (e) { return '<div class="doneitem" style="opacity:1">' + av(S.byId[e.d.m], 'sm') + '<div class="grow"><div class="t">' + esc(e.d.emoji || '') + ' ' + esc(e.d.title) + '</div><div class="s">' + esc(name(e.d.m)) + ' · sent back' + (e.why && e.why !== 'Undone' ? ', ' + esc(e.why) : '') + '</div></div><span class="tag no2">Not yet</span></div>'; }).join('') : '<div class="empty">Nothing done yet today.</div>') + '</div>';
    var thanks = '';
    var tl = S.dones.filter(function (e) { return e.st === 'ok' && e.d.thanks && e.d.thanks.length && (e.d.day === S.today || e.d.day === JF.addDays(S.today, -1)); }).sort(function (a, b) { return b.ts - a.ts; });
    if (tl.length) thanks = '<div class="sec"><h2>Thank You, Jesus, for…</h2></div><div class="card">' + tl.map(function (e) {
      return '<div class="doneitem">' + av(S.byId[e.d.m], 'sm') + '<div class="grow"><div class="t">' + esc(thanksText(e.d)) + '</div><div class="s">' + esc(name(e.d.m)) + ' · ' + esc(dayLabel(e.d.day)) + '</div></div></div>';
    }).join('') + '</div>';
    var today = JF.agenda(S, S.today, 1)[0].items.map(agItem).join('');
    var bd = JF.nextBirthdays(S, S.today).filter(function (b) { return b.inDays <= 21; }).map(function (b) {
      return '<div class="banner info"><span class="grow">🎂 ' + esc(b.m.name) + ' turns ' + b.age + (b.inDays === 0 ? ' today!' : b.inDays === 1 ? ' tomorrow.' : ' in ' + b.inDays + ' days.') + '</span></div>';
    }).join('');
    if (!ST.demo && !S.parents.some(function (p) { return p.pin; })) bd = '<div class="banner info"><span class="grow">No parent PIN is set yet. Open Family, tap your name and choose Set a PIN, so only parents can use the parent buttons.</span></div>' + bd;
    var shopN = S.items.filter(function (i) { return i.list === 'shop' && !i.done; }).length;
    var todoN = S.items.filter(function (i) { return i.list === 'todo' && !i.done; }).length;
    var lists = '<div class="card"><button class="setrow" data-a="golist" data-v="shop"><span class="ic">🛒</span><span class="grow">Shopping list</span><b class="num">' + shopN + '</b><span class="go">›</span></button><button class="setrow" data-a="golist" data-v="todo"><span class="ic">✅</span><span class="grow">Family to-dos</span><b class="num">' + todoN + '</b><span class="go">›</span></button><button class="setrow" data-a="quests"><span class="ic">🗺️</span><span class="grow">' + (econ() ? 'Duties and jobs' : 'Quests and coin values') + '</span><span class="go">›</span></button></div>';
    var left = bd + famCard() + needs + '<div class="sec"><h2>The kids</h2></div>' + (kids || '<div class="card"><div class="empty">Add a child in Family to start quests.</div></div>') + doneCard;
    var right = thanks + '<div class="sec"><h2>Today</h2><button class="link" data-a="addev">Add</button></div>' + (today || '<div class="card"><div class="empty">Nothing on the agenda today.</div></div>') + fgoalCards() + lists;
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

  /* ================= parent: Bible tab ================= */
  function bibleTab() {
    var pl = planAll();
    if (!pl) return '<div class="card"><div class="empty"><span class="big">📖</span>The Bible plan did not load on this device. Close JFam and open it again while online.</div></div>';
    var pn = planNow(), verse = pn.d.verse;
    var top = '<div class="verse b"><div class="small" style="font-weight:800;opacity:.85;margin-bottom:8px">' + (pn.state === 'in' ? 'Today\'s verse' : pn.state === 'before' ? 'The plan starts ' + esc(fmtDay(pl.from, { day: 'numeric', month: 'long' })) : 'Last day of the plan') + ' · ' + esc(pn.d.title) + '</div><q>' + esc(JF.verseText(verse.t)) + '</q><div class="ref">' + esc(verse.ref) + '</div></div>' +
      '<div class="fam"><b>Family talk tonight</b><p>' + esc(pn.d.family) + '</p></div>' +
      '<button class="btn wide" data-a="bfam" style="margin-bottom:6px">Read today\'s together</button>' + selfBtn(false);
    var cards = S.kids.map(function (k) {
      var st = S.stats[k.id], ver = JF.readVer(k, S.today), cells = pl.days.map(function (d, i) {
        var b = JF.bibleOf(S, k.id, d.day), n = (b.read ? 1 : 0) + (b.pray ? 1 : 0), fut = d.day > S.today;
        return '<button class="bcell ' + (n === 2 ? 'full' : n ? 'part' : '') + (d.day === S.today ? ' today' : '') + (fut ? ' fut' : '') + '" data-a="bcell" data-m="' + esc(k.id) + '" data-d="' + esc(d.day) + '" aria-label="' + esc(k.name + ', ' + fmtDay(d.day, { day: 'numeric', month: 'long' }) + ': ' + (b.read ? (ver === 'younger' ? 'listened, ' : 'read, ') : '') + (b.pray ? 'prayed, ' : '') + (b.note ? 'has an answer' : n ? '' : 'nothing yet')) + '"><span class="num">' + (i + 1) + '</span><span class="ic" aria-hidden="true">' + (b.read ? (ver === 'younger' ? '👂' : '📖') : '') + (b.pray ? '🙏' : '') + (b.note ? '✍️' : '') + '</span></button>';
      }).join('');
      return '<div class="card"><div class="row" style="margin-bottom:10px">' + av(k, 'lg') + '<div class="grow"><h3>' + esc(k.name) + '</h3><div class="mute small" style="font-weight:700">' + (ver === 'younger' ? 'Little kid version, listens' : 'Big kid version, reads') + '</div></div></div>' +
        '<div class="row" style="flex-wrap:wrap;margin-bottom:12px"><span class="tk on">🔥 ' + st.bibleStreak + ' in a row</span><span class="tk">⭐ best ' + st.bibleBest + '</span><span class="tk">' + st.bibleDays + ' of ' + pl.days.length + ' days</span></div><div class="bgrid">' + cells + '</div>' +
        '<p class="mute small" style="margin:10px 0 0;font-weight:650">' + (ver === 'younger' ? '👂 listened' : '📖 read') + ' · 🙏 prayed · ✍️ wrote an answer. Tap a day to see it.</p></div>';
    }).join('') || '<div class="card"><div class="empty">Add a child in Family to follow their Bible time.</div></div>';
    return '<div class="grid2"><div>' + top + '</div><div>' + cards + '</div></div>';
  }
  function cellSheet(mid, day) {
    var k = S.byId[mid], pl = planAll(), pd = JF.planDay(pl, day); if (!k || !pd) return;
    var b = JF.bibleOf(S, mid, day), young = JF.readVer(k, S.today) === 'younger';
    function line(ok, ic, label, e) { return '<div class="li"><span style="font-size:26px">' + ic + '</span><div class="grow"><div class="txt">' + label + '</div>' + (ok ? '<div class="mute small">' + esc(when(e.ts)) + '</div>' : '') + '</div><span class="tag ' + (ok ? 'ok' : '') + '">' + (ok ? '✓ Done' : 'Not yet') + '</span></div>'; }
    var body = '<div class="row" style="margin-bottom:6px">' + av(k, 'lg') + '<div class="grow"><b style="font-size:19px">' + esc(pd.d.emoji + ' ' + pd.d.title) + '</b><div class="mute small">' + esc(pd.d.ref + ' · ' + fmtDay(day, { weekday: 'long', day: 'numeric', month: 'long' })) + '</div></div></div>' +
      '<div class="card" style="margin-top:12px">' + line(!!b.read, young ? '👂' : '📖', young ? 'Listened' : 'Read', b.read) + line(!!b.pray, '🙏', 'Prayed', b.pray) + '</div>' +
      '<label class="f">' + esc(k.name) + '\'s answer</label>' + (b.note && b.note.d.note ? '<div class="card flat" style="white-space:pre-wrap;font-weight:600;margin:0">' + esc(b.note.d.note) + '</div>' : '<p class="mute" style="font-weight:600;margin:0">No answer written for this day.</p>') +
      '<label class="f">Family talk</label><div class="fam" style="margin:0"><p>' + esc(pd.d.family) + '</p></div>' +
      '<div class="foot"><button class="btn" data-x="open">Open this day</button></div>';
    var v = U.sheet(k.name + ', ' + fmtDay(day, { day: 'numeric', month: 'short' }), body);
    U.$('[data-x="open"]', v).onclick = function () { U.closeSheet(); openBible(day, true); };
  }

  function kidSheet(id) {
    var k = S.byId[id], st = S.stats[id], E = econ();
    var hist = historyOf(id);
    var ver = JF.readVer(k, S.today), sm = JF.simple(k, S.today);
    var line1 = E ? '⭐ ' + st.stars + ' stars · ' + esc(rpOf(st.coins)) + ' in jars · 🔥 ' + st.streak + ' days · ' + st.done + ' quests done' : '🪙 ' + st.coins + ' coins = ' + esc(JF.rp(st.rp)) + ' · 🔥 ' + st.streak + ' days · ' + st.done + ' quests done';
    var body = '<div class="row" style="margin-bottom:6px">' + av(k, 'lg') + '<div class="grow"><b style="font-size:19px">Level ' + st.lv.lvl + ' ' + esc(st.lv.title) + '</b><div class="mute small num">' + line1 + '</div><div class="mute small num">📖 ' + st.bibleStreak + ' Bible days in a row · ' + st.bibleDays + ' days done</div><div class="mute small num">' + (E ? 'Given out so far ' : 'Paid out so far: ') + esc(JF.rp(st.paidRp)) + '</div></div></div>' +
      (E ? '<div style="margin-top:12px">' + jarsCard(k, true) + '</div><div class="foot" style="margin-top:0;flex-wrap:wrap"><button class="btn alt" data-x="bonus">⭐ Bonus</button><button class="btn alt" data-x="pay">💵 Give money out</button><button class="btn alt" data-x="saving">🐷 Saving bonus</button><button class="btn alt" data-x="reward">🎁 Get a reward</button></div>' + '<div style="margin-top:12px">' + goalCard(k, true) + '</div>'
        : '<div class="foot" style="margin-top:12px"><button class="btn alt" data-x="bonus">⭐ Bonus</button><button class="btn alt" data-x="pay">💵 Pay out</button></div>') +
      '<label class="f">Bible reading</label>' + U.chips('read', [['older', 'Big kid'], ['younger', 'Little kid']], ver) +
      '<label class="f">How JFam looks for ' + esc(k.name) + '</label>' + U.chips('simple', [['0', E ? 'Full, levels and jars' : 'Full, levels and coins'], ['1', 'Simple, pictures and stars']], sm ? '1' : '0') +
      '<div style="margin-top:16px">' + littleCard(k, true) + '</div>' +
      '<div class="sec" style="margin-top:18px"><h2>Today</h2></div>' + questList(k, true) +
      '<div class="sec"><h2>History</h2></div><div class="card">' + histRows(hist, 60) + '</div>';
    var v = U.sheet(k.name, body, {
      onChip: function (g, val) {
        if (g !== 'read' && g !== 'simple') return;
        var cur = S.byId[id]; if (!cur) return;
        var o = copy(cur); if (g === 'read') o.read = val; else o.simple = Number(val);
        ST.rec('member', o); U.toast('Saved');
      }
    });
    U.$('[data-x="bonus"]', v).onclick = function () { bonusSheet(id); };
    U.$('[data-x="pay"]', v).onclick = function () { paySheet(id); };
    var sv = U.$('[data-x="saving"]', v); if (sv) sv.onclick = function () { savingSheet(id); };
    var rw = U.$('[data-x="reward"]', v); if (rw) rw.onclick = function () { rewardPick(id); };
    v.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a="markdone"]'); if (b) { markDone(b.getAttribute('data-q'), b.getAttribute('data-m')); kidSheet(id); return; }
      var r = e.target.closest('[data-a="reject"]'); if (r) { rejectSheet(r.getAttribute('data-e'), function () { kidSheet(id); }); return; }
      var al = e.target.closest('[data-a="addlittle"]'); if (al) { littleEdit(id, null); return; }
      var el = e.target.closest('[data-a="editlittle"]'); if (el) { littleEdit(id, S.recs.little[el.getAttribute('data-v')]); return; }
      var dv = e.target.closest('[data-a="divide"]'); if (dv) { divideSheet(id); return; }
      var go = e.target.closest('[data-a="goal"]'); if (go) { goalSheet(id, go.getAttribute('data-g')); return; }
      var gb = e.target.closest('[data-a="goalbuy"]'); if (gb) goalBuySheet(id, gb.getAttribute('data-g'));
    });
  }
  /* ================= Bible time screen ================= */
  function openBible(day, fam) {
    hush(); V.screen = 'bible'; V.bible = { day: day || null, fam: !!fam || isParent() }; V.stripFix = true; window.scrollTo(0, 0); render();
  }
  function selfBtn(top) { return isParent() ? '<button class="btn alt wide" data-a="bself" style="margin-top:' + (top ? '8' : '0') + 'px;margin-bottom:6px">Read on my own</button>' : ''; }
  function openSelf() {
    hush(); V.screen = 'bible'; V.bible = { day: null, fam: true, self: true }; V.stripFix = true; window.scrollTo(0, 0); render();
  }
  function noteKey(day) { return 'jf-deep-note|' + day; }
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
    var pn = planNow(), day = V.bible.day || pn.day || pl.days[pn.state === 'after' ? pl.days.length - 1 : 0].day;
    var pd = JF.planDay(pl, day) || JF.planDay(pl, pl.days[0].day), d = pd.d; day = d.day;
    var strip = stampsFor(pl, [me()], day);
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
    var key = '<div class="verse b"><div class="small" style="font-weight:800;opacity:.85;margin-bottom:8px">Key verse</div><q>' + esc(JF.verseText(d.verse.t)) + '</q><div class="ref">' + esc(d.verse.ref) + '</div></div>';
    return '<div style="max-width:760px;margin:0 auto">' + head('On my own') + strip + titleCard + key + passageHtml(d) + body + mine + '</div>';
  }
  var deepTimer = null;
  document.addEventListener('input', function (ev) {
    var t = ev.target; if (!t || t.id !== 'deepnote') return;
    clearTimeout(deepTimer); var day = t.getAttribute('data-day'), val = t.value;
    deepTimer = setTimeout(function () { noteSave(day, val, true); }, 700);
  });
  function closeBible() { hush(); V.screen = null; V.bible = null; window.scrollTo(0, 0); render(); }
  function stampsFor(pl, kids, sel) {
    return '<div class="strip" role="group" aria-label="Days of the plan">' + pl.days.map(function (d, i) {
      var n = 0, full = 0;
      kids.forEach(function (k) { var b = JF.bibleOf(S, k.id, d.day), c = (b.read ? 1 : 0) + (b.pray ? 1 : 0); if (c === 2) full++; if (c) n++; });
      var all = kids.length && full === kids.length, some = n > 0;
      var fut = d.day > S.today && !V.bible.fam, lab = fmtDay(d.day, { weekday: 'long', day: 'numeric', month: 'long' }) + (all ? ', done' : some ? ', started' : fut ? ', not open yet' : '');
      return '<button class="stamp' + (all ? ' done' : some ? ' half' : '') + (d.day === S.today ? ' today' : '') + (d.day === sel ? ' on' : '') + (fut ? ' lock' : '') + '" style="--c:' + col(kids[0]) + '"' + (fut ? ' disabled' : ' data-a="bday" data-d="' + esc(d.day) + '"') + ' aria-label="' + esc(lab) + '"' + (d.day === sel ? ' aria-current="true"' : '') + '><small>' + (i + 1) + '</small><span class="e" aria-hidden="true">' + (fut ? '🔒' : esc(d.emoji)) + '</span></button>';
    }).join('') + '</div>';
  }
  function passageHtml(d) {
    return '<div class="passage"><div class="ph"><b>' + esc(d.ref) + '</b><span>World English Bible</span></div>' + d.passage.map(function (p) {
      var v = String(p.v).replace(/^.*:/, '');
      return '<p><sup>' + esc(v) + '</sup>' + esc(p.t) + '</p>';
    }).join('') + '</div>';
  }
  function prayerBits(young) {
    var p = JF.prayFor(S, S.today), who = p && S.byId[p.by];
    return (p ? '<div class="pwall"><span class="em" aria-hidden="true">🙏</span><div class="grow"><div class="small mute" style="font-weight:800">Pray for this today</div><div>' + esc(p.text) + (who ? ' <span class="mute small">from ' + esc(who.name) + '</span>' : '') + '</div></div></div>' : '') +
      '<button class="btn alt' + (young ? '' : ' sm') + ' wide" data-a="addpray" style="margin-top:4px' + (young ? ';min-height:56px;font-size:18px' : '') + '">＋ Add something to pray about</button>';
  }
  function enders(kids, day, young) {
    var fam = V.bible.fam, rd = 0, pr = 0, ids = { read: [], pray: [] }, recent = false;
    kids.forEach(function (k) {
      var b = JF.bibleOf(S, k.id, day);
      if (b.read) { rd++; ids.read.push(b.read); }
      if (b.pray) { pr++; ids.pray.push(b.pray); }
    });
    var allR = kids.length && rd === kids.length, allP = kids.length && pr === kids.length;
    var future = day > S.today, closed = !JF.planOpen(planAll(), S.today), locked = future || closed;
    function btn(what, ic, label, doneLabel, on, evs) {
      if (locked && !on) return '<div style="display:flex;flex-direction:column;gap:6px"><button class="ender' + (young ? ' big' : '') + '" disabled><span class="em" aria-hidden="true">' + ic + '</span>' + (future ? 'Opens on ' + esc(fmtDay(day, { weekday: 'short', day: 'numeric', month: 'short' })) : 'Plan finished') + '</button></div>';
      // After two undos of the same thing on the same day it stays done.
      var used = 0; kids.forEach(function (k) { used = Math.max(used, S.bibleUndos['dec2026|' + k.id + '|' + day + '|' + what] || 0); });
      var spent = used >= JF.BIBLE_UNDOS;
      var canUndo = on && !spent && evs.length && evs.every(function (e) { return JF.canUndo(e); });
      return '<div style="display:flex;flex-direction:column;gap:6px"><button class="ender' + (young ? ' big' : '') + (on ? ' on' : '') + '" data-a="btap" data-w="' + what + '" data-d="' + esc(day) + '"' + (on ? ' disabled' : '') + '><span class="em" aria-hidden="true">' + ic + '</span>' + (on ? '✓ ' + doneLabel : label) + (on ? '<small>+' + JF.BIBLE_COINS[what] + (simple(me()) || econ() ? ' stars' : ' coins') + '</small>' : '') + '</button>' +
        (canUndo ? '<button class="btn sm alt" data-a="bundo" data-e="' + evs.map(function (e) { return e.id; }).join(',') + '">↩︎ Undo</button>' : on && spent ? '<span class="small mute" style="text-align:center;font-weight:750">All set for today</span>' : '') + '</div>';
    }
    var readLabel = fam ? 'We read it' : young ? 'I listened' : 'I read it', readDone = fam ? 'We read it' : young ? 'I listened' : 'I read it';
    return '<div class="enders">' + btn('read', young ? '📖' : '📖', readLabel, readDone, allR, ids.read) + btn('pray', '🙏', fam ? 'We prayed' : 'I prayed', fam ? 'We prayed' : 'I prayed', allP, ids.pray) + '</div>' +
      (fam ? '<p class="small mute" style="text-align:center;font-weight:650;margin:0 0 10px">This marks it for ' + S.kids.map(function (k) { return esc(k.name); }).join(' and ') + '.</p>' : '');
  }
  function famTalk(d) { return '<div class="fam"><b>Family talk tonight</b><p>' + esc(d.family) + '</p></div>'; }
  function bibleOlder(d, m, day) {
    var b = m ? JF.bibleOf(S, m.id, day) : {}, note = b.note ? b.note.d.note || '' : '';
    var answer = V.bible.fam ? '' : '<div class="sticker think"><span class="lab">✍️ My answer</span><textarea id="ans" placeholder="Write what you think. Mum and Dad can read it." aria-label="My answer" maxlength="600">' + esc(note) + '</textarea><button class="btn sm alt" data-a="bnote" style="margin-top:8px">Save my answer</button>' + (note ? '<span class="small mute" style="font-weight:700;margin-left:10px">Saved</span>' : '') + '</div>';
    return '<div class="verse b"><div class="small" style="font-weight:800;opacity:.85;margin-bottom:8px">Key verse</div><q>' + esc(JF.verseText(d.verse.t)) + '</q><div class="ref">' + esc(d.verse.ref) + '</div></div>' +
      passageHtml(d) +
      '<div class="sticker story"><span class="lab">🔎 What\'s happening</span><p>' + esc(d.older.story) + '</p></div>' +
      '<div class="sticker think"><span class="lab">💭 Think about it</span><p>' + esc(d.older.think) + '</p></div>' +
      '<div class="sticker doit"><span class="lab">🌱 Do it today</span><p>' + esc(d.older.doIt) + '</p></div>' +
      '<div class="sticker pray"><span class="lab">🙏 Pray</span><p>' + esc(d.older.pray) + '</p>' + prayerBits(false) + '</div>' + answer + famTalk(d);
  }
  function bibleYounger(d) {
    var y = d.younger, can = canSpeak();
    var parts = [{ key: 'story', text: y.story }, { key: 'say', text: 'Say it with me. ' + y.say }, { key: 'ask', text: y.ask }, { key: 'pray', text: 'Let us pray. ' + y.pray }];
    V.parts = parts;
    var btn = !can ? '<div class="frie">Read aloud does not work on this device. A grown up can read it to you.</div>' :
      SP.on ? '<button class="btn listen stop" data-a="lstop">⏹ Stop</button>' : '<button class="btn listen" data-a="listen">🔊 Listen</button>';
    return '<div class="pics" aria-hidden="true">' + esc(y.pic) + '</div>' + btn +
      '<div class="sticker story young" data-part="story"><span class="lab">📖 The story</span><p>' + esc(y.story) + '</p></div>' +
      '<div class="verse b" data-part="say"><div class="small" style="font-weight:800;opacity:.85;margin-bottom:8px">Say it with me</div><q>' + esc(y.say) + '</q><div class="ref">' + esc(d.verse.ref) + '</div>' + (can ? '<button class="hear" data-a="hear" data-t="' + esc(y.say) + '">🔊 Listen</button>' : '') + '</div>' +
      '<div class="sticker ask young" data-part="ask"><span class="lab">💬 Let\'s talk</span><p>' + esc(y.ask) + '</p></div>' +
      '<div class="sticker tiny"><span class="lab">🌱 Tiny action</span><p>' + esc(y.doIt) + '</p></div>' +
      '<div class="sticker pray young" data-part="pray"><span class="lab">🙏 Pray</span><p>' + esc(y.pray) + '</p>' + prayerBits(true) + '</div>' + famTalk(d);
  }
  function bibleScreen() {
    var pl = planAll(), m = me(), fam = V.bible.fam;
    var head = function (t) { return '<div class="bhead"><button class="back" data-a="bback" aria-label="Back">‹ Back</button><h1>' + esc(t) + '</h1></div>'; };
    if (!pl) return '<div style="max-width:760px;margin:0 auto">' + head('Bible time') + '<div class="card"><div class="empty"><span class="big">📖</span>The Bible plan did not load on this device. Close JFam and open it again while online.</div></div></div>';
    if (V.bible.self) return selfScreen(pl, head);
    var kids = fam ? S.kids : [m], young = !fam && JF.readVer(m, S.today) === 'younger';
    var pn = planNow(), day = V.bible.day, listMode = false;
    if (!day) { if (pn.state === 'after') listMode = true; else day = pn.day; }
    var strip = stampsFor(pl, kids.length ? kids : [m], day);
    if (listMode) {
      var rows = pl.days.map(function (d, i) {
        var n = 0, tot = 0; kids.forEach(function (k) { var b = JF.bibleOf(S, k.id, d.day); n += (b.read ? 1 : 0) + (b.pray ? 1 : 0); tot += 2; });
        return '<button class="li" data-a="bday" data-d="' + esc(d.day) + '"><span style="font-size:28px" aria-hidden="true">' + esc(d.emoji) + '</span><div class="grow"><div class="txt">' + esc(d.title) + '</div><div class="mute small">' + esc(fmtDay(d.day, { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + d.ref) + '</div></div><span class="tag ' + (n === tot ? 'ok' : '') + '">' + (n === tot ? '✓ Done' : n ? 'Started' : 'Open') + '</span></button>';
      }).join('');
      var cnt = pl.days.filter(function (d) { return kids.some(function (k) { var b = JF.bibleOf(S, k.id, d.day); return b.read || b.pray; }); }).length;
      return '<div style="max-width:760px;margin:0 auto">' + head('Bible time') + '<div class="card finished"><div class="em" aria-hidden="true">🎉</div><h2 style="margin:8px 0 4px">December plan finished</h2><p class="mute" style="font-weight:650;margin:0 0 6px">You did ' + cnt + ' of ' + pl.days.length + ' days. Thank You, Jesus, for walking with us all month.</p></div>' +
        '<div class="sec"><h2>All the days</h2></div><div class="card dlist">' + rows + '</div></div>';
    }
    var pd = JF.planDay(pl, day), d = pd.d, line = '';
    if (!V.bible.day && pn.state === 'before') line = 'The plan starts on ' + fmtDay(pl.from, { weekday: 'long', day: 'numeric', month: 'long' }) + '. Here is day 1 to peek at.';
    else if (day < S.today && pn.state !== 'after') line = 'Catching up on ' + fmtDay(day, { weekday: 'long', day: 'numeric', month: 'long' }) + '. It still counts!';
    else if (pn.state === 'after') line = 'The December plan has finished. You are looking at day ' + (pd.i + 1) + '.';
    else if (day > S.today) line = 'This day is coming up. Have a look ahead.';
    var titleCard = '<div class="bt' + (young ? ' young' : '') + '" style="--c:' + col(kids[0] || m) + ';margin-bottom:14px"><span class="kick">' + (fam ? '👨‍👩‍👧‍👦 Together' : '📖 Day ' + (pd.i + 1) + ' of ' + pl.days.length) + ' · ' + esc(fmtDay(day, { weekday: 'short', day: 'numeric', month: 'short' })) + '</span><div class="main" style="margin-bottom:0"><div class="big" aria-hidden="true">' + esc(d.emoji) + '</div><div class="grow"><h2>' + esc(d.title) + '</h2>' + (young ? '' : '<div class="ref">' + esc(d.ref) + '</div>') + '</div></div></div>';
    return '<div style="max-width:760px;margin:0 auto">' + head('Bible time') + strip + (line ? '<div class="frie">' + esc(line) + '</div>' : '') + titleCard + (young ? bibleYounger(d) : bibleOlder(d, fam ? null : m, day)) + enders(kids, day, young) + '</div>';
  }
  function bibleTap(what, day) {
    if (day > S.today) { U.toast('That day has not come yet. It opens on ' + fmtDay(day, { weekday: 'long', day: 'numeric', month: 'short' }) + '.', true); return; }
    if (!JF.planOpen(planAll(), S.today)) { U.toast('The December plan is finished, so it is read-only now. You can still read every day.', true); return; }
    var fam = V.bible && V.bible.fam, kids = fam ? S.kids : [me()], n = 0, c = 0;
    kids.forEach(function (k) {
      if (!k || JF.bibleOf(S, k.id, day)[what]) return;
      ST.add('bible', { m: k.id, day: day, plan: 'dec2026', what: what }); n++; c += JF.BIBLE_COINS[what];
    });
    if (!n) return;
    U.chime(); U.confetti(60);
    U.toast(fam ? 'Marked for ' + S.kids.map(function (k) { return k.name; }).join(' and ') + '. +' + c + (econ() ? ' stars' : '') + ' in all' : '+' + c + (simple(me()) || econ() ? ' stars!' : ' coins!'));
    afterUndo();
    setTimeout(function () { var b = U.$('.ender.on .em'); if (b) b.classList.add('pop2'); }, 30);
    var fresh = JF.build(ST.log), ids = fam ? S.kids : [me()];
    var both = ids.length && ids.every(function (k) { var b = JF.bibleOf(fresh, k.id, day); return b.read && b.pray; });
    if (both) setTimeout(function () { if (!U.$('.cele')) U.celebrate('🌟', 'Bible time done!', fam ? 'You read and prayed together today.' : 'You read and prayed today. Well done!'); }, 700);
  }
  function bonusSheet(id) {
    if (econ()) { bonusSheet2(id); return; }
    var v = U.sheet('Bonus for ' + name(id), '<label class="f">Coins</label>' + U.chips('amt', [[5, '+5'], [10, '+10'], [20, '+20'], [50, '+50'], [100, '+100'], [-10, '−10'], [-20, '−20']], 10) +
      '<label class="f">Or type an amount</label><input type="number" name="amt" inputmode="numeric" placeholder="e.g. 25 or -5"><label class="f">What for</label><input type="text" name="why" placeholder="e.g. Helped Mum without being asked"><div class="foot"><button class="btn" data-x="save">Give</button></div>');
    U.$('[data-x="save"]', v).onclick = function () {
      var n = Number(U.val(v, 'amt')) || Number(U.readChips(v, 'amt')[0]) || 0;
      if (!n) { U.toast('Pick an amount first.', true); return; }
      var have = JF.build(ST.log).stats[id].coins;
      if (n < 0 && have + n < 0) { U.toast(name(id) + ' only has ' + have + ' coins, so ' + (-n) + ' cannot be taken back.', true); return; }
      ST.add('bonus', { m: id, c: n, why: U.val(v, 'why') });
      U.closeSheet(); U.toast((n > 0 ? '+' : '') + n + ' coins for ' + name(id)); U.chime();
    };
  }
  function paySheet(id) {
    if (econ()) { cashSheet(id); return; }
    var st = JF.build(ST.log).stats[id];
    if (st.coins <= 0) { U.toast(name(id) + ' has no coins to pay out yet.', true); return; }
    var v = U.sheet('Pay out to ' + name(id), '<p class="mute" style="font-weight:650;margin-top:0">Give the money in real life, then record it here. ' + esc(name(id)) + ' has ' + st.coins + ' coins (' + esc(JF.rp(st.rp)) + ').</p><label class="f">Coins to pay out</label><input type="number" name="c" inputmode="numeric" value="' + st.coins + '"><p class="small mute" id="rpv" style="font-weight:700"></p><div class="foot"><button class="btn" data-x="save">Record payout</button></div>');
    var inp = U.$('[name="c"]', v), out = U.$('#rpv', v);
    function upd() { out.textContent = '= ' + JF.rp((Number(inp.value) || 0) * S.coinRp) + ' at ' + JF.rp(S.coinRp) + ' per coin'; }
    inp.oninput = upd; upd();
    U.$('[data-x="save"]', v).onclick = function () {
      var c = Math.floor(Number(inp.value) || 0);
      if (c <= 0) { U.toast('Type how many coins.', true); return; }
      var have = JF.build(ST.log).stats[id].coins; // look again right before saving
      if (c > have) { U.toast(name(id) + ' only has ' + have + ' coins now.', true); return; }
      ST.add('cash', { m: id, c: c, rp: c * S.coinRp });
      U.closeSheet(); U.toast('Recorded ' + JF.rp(c * S.coinRp) + ' paid to ' + name(id));
    };
  }

  // Money system: a bonus is stars (for the shop and levels) or money (into Unsorted, the kid divides it).
  function bonusSheet2(id) {
    var RPS = [1000, 2000, 5000, 10000];
    var v = U.sheet('Bonus for ' + name(id), U.chips('cur', [['star', '⭐ Stars'], ['money', '💵 Money']], 'star') +
      '<div id="bs"><label class="f">Stars</label>' + U.chips('amt', [[5, '+5'], [10, '+10'], [20, '+20'], [50, '+50'], [100, '+100'], [-10, '−10'], [-20, '−20']], 10) +
      '<label class="f">Or type an amount</label><input type="number" name="amt" inputmode="numeric" placeholder="e.g. 25 or -5"></div>' +
      '<div id="bm" class="hidden"><label class="f">Money</label>' + U.chips('rp', RPS.map(function (r) { return [r, esc(JF.rp(r))]; }), 2000) +
      '<label class="f">Or type an amount (Rp)</label><input type="number" name="rp" inputmode="numeric" placeholder="e.g. 3000"><p class="small mute" style="font-weight:650;margin:6px 0 0">It goes in as money to divide into the jars.</p></div>' +
      '<label class="f">What for</label><input type="text" name="why" placeholder="e.g. Helped Mum without being asked"><div class="foot"><button class="btn" data-x="save">Give</button></div>', {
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
      var rp = Math.round(Number(U.val(v, 'rp')) || Number(U.readChips(v, 'rp')[0]) || 0), c = Math.floor(rp / S.coinRp);
      if (c <= 0) { U.toast('Type at least ' + JF.rp(S.coinRp) + '.', true); return; }
      ST.add('bonus', { m: id, c: c, cur: 'money', why: why });
      U.closeSheet(); U.toast('+' + JF.rp(c * S.coinRp) + ' for ' + name(id) + ' to divide'); U.chime();
    };
  }
  // Money system: a parent hands real money out of one jar. Give is the offering for Sunday school.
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
      var jar = U.readChips(v, 'jar')[0], c = Math.floor((Number(U.val(v, 'rp')) || 0) / S.coinRp);
      var err = JF.cashCheck(JF.build(ST.log).stats[id], jar, c, S.coinRp); // look again right before saving
      if (err) { U.toast(err, true); return; }
      ST.add('cash', { m: id, c: c, rp: c * S.coinRp, jar: jar, why: jar === 'give' ? 'Offering for Sunday school' : '' });
      U.closeSheet(); U.toast(jar === 'give' ? 'Recorded ' + JF.rp(c * S.coinRp) + ' as offering for Sunday school' : 'Recorded ' + JF.rp(c * S.coinRp) + ' from the ' + JF.JAR_NAMES[jar] + ' jar');
    };
  }
  // Money system: parents reward saving with money straight into the Save jar.
  function savingSheet(id) {
    var st = JF.build(ST.log).stats[id], ten = Math.ceil(st.jars.save * 0.1);
    var v = U.sheet('Saving bonus for ' + name(id), '<p class="mute" style="font-weight:650;margin-top:0">This goes straight into the Save jar. There is ' + esc(rpOf(st.jars.save)) + ' in it now.</p>' +
      (ten > 0 ? U.chips('ten', [['1', '10% of Save jar · ' + esc(rpOf(ten))]], '1') : '') +
      '<label class="f">' + (ten > 0 ? 'Or type an amount (Rp)' : 'How much (Rp)') + '</label><input type="number" name="rp" inputmode="numeric" placeholder="e.g. 5000"><div class="foot"><button class="btn" data-x="save">Add to Save</button></div>');
    U.$('[data-x="save"]', v).onclick = function () {
      var typed = Number(U.val(v, 'rp')) || 0, c = typed ? Math.floor(typed / S.coinRp) : U.readChips(v, 'ten').length ? ten : 0;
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
  // Quests count at once. A parent can say "Not yet" afterwards.
  function markDone(qid, mid, extra) {
    var q = S.recs.quest[qid], m = S.byId[mid]; if (!q || !m) return null;
    var d = { q: qid, m: mid, day: S.today, c: Number(q.c) || 0, kind: JF.questKind(q), title: q.title, emoji: q.emoji || '' };
    if (extra) for (var k in extra) d[k] = extra[k];
    return ST.add('done', d);
  }
  function finishQuest(q, extra) {
    var m = me(); if (!markDone(q.id, m.id, extra)) return;
    U.chime(); U.confetti(40);
    var c = Number(q.c) || 0;
    U.toast(!econ() ? 'Nice! +' + c + (simple(m) ? ' stars' : ' coins') : JF.questKind(q) === 'job' ? 'Nice! +' + rpOf(c) + ' and +' + JF.JOB_STARS + ' stars' : 'Nice! +' + JF.doneStars('duty', c) + ' stars');
    tapAnim('#q-' + q.id); afterUndo();
  }
  function lockToast(q, w) {
    U.toast(w.state === 'late' ? (JF.part(q.part) === 'morning' ? 'Morning quests close at 12 pm. Try again tomorrow morning.' : 'This one is closed for today.') : 'This one opens at ' + JF.hourLabel(w.opens) + '. Come back then!');
  }
  // "Thank You, Jesus, for..." after Pray before bed, and "Who did you help?" after Help someone. Both can be skipped.
  function askSheet(q, kind) {
    var m = me(), sm = simple(m);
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
        U.closeSheet(); finishQuest(q, ex);
      };
      U.$('[data-x="skip"]', v).onclick = function () { U.closeSheet(); finishQuest(q, {}); };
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
        U.closeSheet(); finishQuest(q, { little: list });
      };
    } else {
      var h = U.sheet('Who did you help?', '<p class="mute" style="font-weight:650;margin:0 0 4px">You can leave this empty.</p><input type="text" name="text" maxlength="100" placeholder="e.g. I carried the bags for Grandma" aria-label="Who did you help?" autofocus>' +
        '<div class="foot"><button class="btn alt" data-x="skip">Skip</button><button class="btn" data-x="ok">Done 🤝</button></div>');
      U.$('[data-x="ok"]', h).onclick = function () { var t = JF.clean(U.val(h, 'text'), 100); U.closeSheet(); finishQuest(q, t ? { text: t } : {}); };
      U.$('[data-x="skip"]', h).onclick = function () { U.closeSheet(); finishQuest(q, {}); };
    }
  }
  // A parent says "Not yet" to a done quest. The coins go back and the quest is back on the kid's list.
  function rejectSheet(eid, after) {
    var e = S.dones.filter(function (x) { return x.id === eid; })[0]; if (!e) return;
    var v = U.sheet('Not yet', '<p class="mute" style="font-weight:650;margin-top:0">' + esc(name(e.d.m)) + ' loses ' + (econ() ? 'what they got' : 'the coins') + ' for "' + esc(e.d.title) + '" and sees it again on the list. They cannot undo this.</p>' + U.chips('why', [['Not finished yet', 'Not finished yet'], ['Please do it properly', 'Please do it properly'], ['Not today', 'Not today']], 'Not finished yet') +
      '<label class="f">Or write your own</label><input type="text" name="why" placeholder="Optional"><div class="foot"><button class="btn" data-x="save">Send it back</button></div>');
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
  function econOn() {
    U.confirm('Switch on the new money system?', 'Duties give stars, jobs pay money, and money goes into Give, Save and Spend jars. The coins the kids have now become money they divide into jars. Shop prices become stars, so check them after.', 'Switch on', function () {
      var o = copy(S.set); o.id = 'main'; o.econFrom = Date.now();
      if (o.jarGive == null) { o.jarGive = 10; o.jarSave = 30; o.jarSpend = 60; }
      ST.rec('set', o); U.toast('The new money system is on');
      setTimeout(questsSheet, 600);
    });
  }

  /* ================= agenda ================= */
  function agItem(it, ro) {
    if (it.bday) return '<div class="ag bday"><div class="tm">🎂</div><div class="grow"><div class="t">' + esc(it.bday.name) + '\'s birthday</div><div class="small" style="font-weight:700">Turns ' + it.age + '</div></div></div>';
    var ev = it.ev, who = String(ev.who || '').split(',').filter(Boolean).map(function (id) { return S.byId[id]; }).filter(Boolean);
    return '<' + (ro ? 'div class="ag"' : 'button class="ag" data-a="editev" data-v="' + esc(ev.id) + '" data-d="' + esc(it.day) + '"') + '><div class="tm">' + (ev.time ? esc(ev.time) + (ev.end ? '<small>' + esc(ev.end) + '</small>' : '') : '<small>All day</small>') + '</div><div class="em" aria-hidden="true">' + esc(ev.emoji || '📅') + '</div><div class="grow"><div class="t">' + esc(ev.title) + '</div>' +
      (ev.place || ev.note ? '<div class="mute small" style="font-weight:600">' + esc([ev.place, ev.note].filter(Boolean).join(' · ')) + '</div>' : '') +
      (who.length ? '<div class="dots">' + who.map(function (m) { return '<i style="--c:' + col(m) + '" title="' + esc(m.name) + '"></i>'; }).join('') + '<span class="mute small" style="font-weight:700;margin-left:2px">' + esc(who.length === S.members.length ? 'Everyone' : who.map(function (m) { return m.name; }).join(', ')) + '</span></div>' : '') + '</div></' + (ro ? 'div' : 'button') + '>';
  }
  function agendaView() {
    var filt = '<div class="chips" style="margin-bottom:6px">' + [['', '👨‍👩‍👧‍👦 Everyone']].concat(S.members.map(function (m) { return [m.id, esc(m.emoji) + ' ' + esc(m.name)]; })).map(function (o) {
      return '<button class="chip' + (V.agWho === o[0] ? ' on' : '') + '" data-a="agwho" data-v="' + esc(o[0]) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
    function mine(it) { return !V.agWho || it.bday || !it.ev.who || String(it.ev.who).split(',').indexOf(V.agWho) >= 0; }
    // Things that happen every day are shown once at the top, not on every single day.
    var daily = S.events.filter(function (ev) { return ev.rep === 'daily' && JF.occursOn(ev, S.today) && mine({ ev: ev }); })
      .sort(function (a, b) { return String(a.time || '99').localeCompare(String(b.time || '99')); });
    var out = daily.length ? '<div class="dayhead"><b>Every day</b></div>' + daily.map(function (ev) { return agItem({ ev: ev, day: S.today }); }).join('') : '';
    var days = JF.agenda(S, S.today, V.agDays);
    days.forEach(function (d, i) {
      var items = d.items.filter(function (it) { return mine(it) && !(it.ev && it.ev.rep === 'daily'); });
      if (!items.length && i > 1) return;
      out += '<div class="dayhead' + (i === 0 ? ' today' : '') + '"><b>' + esc(dayLabel(d.day)) + '</b>' + (i < 2 ? '<span class="mute small">' + esc(fmtDay(d.day, { weekday: 'long', day: 'numeric', month: 'long' })) + '</span>' : '') + '</div>' +
        (items.length ? items.map(agItem).join('') : '<div class="mute small" style="padding:4px 6px 8px;font-weight:650">Nothing planned.</div>');
    });
    return '<div style="margin-bottom:10px">' + filt + '</div><button class="btn wide" data-a="addev" style="margin-bottom:6px">＋ Add to the agenda</button>' + out +
      (V.agDays < 42 ? '<button class="btn alt wide" data-a="agmore" style="margin-top:14px">Show ' + (V.agDays === 7 ? 'the next 3 weeks' : 'the next 6 weeks') + '</button>' : '') +
      '<p class="mute small" style="text-align:center;margin-top:16px;font-weight:650">Birthdays come from each person\'s profile in Family.</p>';
  }
  function evSheet(ev, day) {
    var isNew = !ev; ev = ev || { day: day || S.today, who: ST.me, emoji: '📅', rep: 'none' };
    var rep = ev.rep || 'none', wk = /^weekly:(.*)$/.exec(rep), repKey = wk ? 'weekly' : rep;
    var body = '<label class="f">What</label><input type="text" name="title" value="' + esc(ev.title || '') + '" placeholder="e.g. Swimming lesson"' + (isNew ? ' autofocus' : '') + '>' +
      '<label class="f">Icon</label>' + U.emojis('emoji', EV_EMO, ev.emoji) +
      '<div class="row" style="gap:10px"><div class="grow"><label class="f">Date</label><input type="date" name="day" value="' + esc(ev.day || S.today) + '"></div></div>' +
      '<div class="row" style="gap:10px"><div class="grow"><label class="f">From</label><input type="time" name="time" value="' + esc(ev.time || '') + '"></div><div class="grow"><label class="f">To</label><input type="time" name="end" value="' + esc(ev.end || '') + '"></div></div>' +
      '<label class="f">Who</label>' + U.chips('who', S.members.map(function (m) { return [m.id, esc(m.emoji) + ' ' + esc(m.name)]; }), String(ev.who || '').split(','), true) +
      '<label class="f">Repeat</label>' + U.chips('rep', [['none', 'Once'], ['daily', 'Every day'], ['weekly', 'Every week'], ['monthly', 'Every month'], ['yearly', 'Every year']], repKey) +
      '<div id="wkd" class="' + (repKey === 'weekly' ? '' : 'hidden') + '" style="margin-top:10px">' + U.chips('wd', [1, 2, 3, 4, 5, 6, 7].map(function (n) { return [n, DAYN[n]]; }), wk ? wk[1].split(',') : [JF.isoDow(ev.day || S.today)], true) + '</div>' +
      '<label class="f">Where</label><input type="text" name="place" value="' + esc(ev.place || '') + '" placeholder="Optional">' +
      '<label class="f">Note</label><input type="text" name="note" value="' + esc(ev.note || '') + '" placeholder="Optional, e.g. bring swim cap">' +
      '<div class="foot">' + (isNew ? '' : '<button class="btn no" data-x="del">' + (repKey !== 'none' ? 'Remove' : 'Delete') + '</button>') + '<button class="btn" data-x="save">' + (isNew ? 'Add' : 'Save') + '</button></div>' +
      (!isNew && repKey !== 'none' ? '<button class="btn alt wide" data-x="skip" style="margin-top:12px">Skip only ' + esc(dayLabel(day)) + '</button>' : '');
    var v = U.sheet(isNew ? 'Add to the agenda' : 'Edit', body, { onChip: function (g, val, root) { if (g === 'rep') U.$('#wkd', root).classList.toggle('hidden', val !== 'weekly'); } });
    U.$('[data-x="save"]', v).onclick = function () {
      var t = U.val(v, 'title'); if (!t) { U.toast('Give it a name first.', true); return; }
      var r = U.readChips(v, 'rep')[0] || 'none';
      if (r === 'weekly') { var ds = U.readChips(v, 'wd'); if (!ds.length) { U.toast('Pick at least one day of the week.', true); return; } r = 'weekly:' + ds.sort().join(','); }
      var o = { id: ev.id || JF.uid('v'), title: t, emoji: U.readChips(v, 'emoji')[0] || '📅', day: U.val(v, 'day') || S.today, time: U.val(v, 'time'), end: U.val(v, 'end'), who: U.readChips(v, 'who').join(','), rep: r, place: U.val(v, 'place'), note: U.val(v, 'note'), skip: ev.skip || '' };
      ST.rec('ev', o); U.closeSheet(); U.toast(isNew ? 'Added to the agenda' : 'Saved');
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
  function shopView() {
    var m = me();
    if (isParent()) {
      var wallets = S.kids.map(function (k) { var st = S.stats[k.id]; return '<div class="card wallet">' + av(k, 'lg') + '<div class="grow"><h3>' + esc(k.name) + '</h3><div class="mute small num">' + (econ() ? '⭐ ' + st.stars + ' stars · ' + esc(rpOf(st.coins)) + ' in jars' : esc(JF.rp(st.rp)) + ' · ' + st.coins + ' coins') + '</div></div><button class="btn sm alt" data-a="kid" data-v="' + esc(k.id) + '">Open</button></div>'; }).join('');
      var all = S.rewards.map(function (r) {
        return '<button class="prize' + (r.on === 0 ? ' locked' : '') + '" data-a="editreward" data-v="' + esc(r.id) + '"><div class="em">' + esc(r.emoji || '🎁') + '</div><div class="t">' + esc(r.title) + '</div><div class="row">' + (econ() ? stars(r.c) : coin(r.c) + '<span class="mute small num">' + esc(JF.rp(r.c * S.coinRp)) + '</span>') + '</div>' + (r.on === 0 ? '<span class="tag">Hidden</span>' : '') + '</button>';
      }).join('');
      return '<button class="link pri-text" data-a="tab" data-v="family" style="font-weight:800;min-height:44px;margin-bottom:6px">‹ Family</button><div class="grid2"><div><div class="sec" style="margin-top:6px"><h2>Rewards in the shop</h2><button class="link" data-a="addreward">Add</button></div><div class="shop">' + all + '</div></div><div><div class="sec" style="margin-top:6px"><h2>Wallets</h2></div>' + wallets +
        (econ() ? '<div class="card"><div class="row"><span style="font-size:28px">⭐</span><div class="grow"><b>Rewards cost stars</b><div class="mute small">Money stays in the jars. Open a child to give money out.</div></div></div></div></div></div>'
          : '<div class="card"><div class="row"><span style="font-size:28px">🪙</span><div class="grow"><b>1 coin = ' + esc(JF.rp(S.coinRp)) + '</b><div class="mute small">Change it in Family, Settings.</div></div></div></div></div></div>');
    }
    var st = S.stats[m.id], sm = simple(m), have = bal(st), starry = sm || econ();
    var wallet = '<div class="hero" style="--c:' + col(m) + '"><div class="wallet"><div style="font-size:46px">' + (econ() ? '⭐' : '👛') + '</div><div class="grow"><div class="lvl">' + (econ() ? 'My stars' : 'My wallet') + '</div><div class="big num">' + (starry ? '⭐ ' : '🪙 ') + have + '</div><div class="xp">' + (starry ? 'stars to spend' : 'coins to spend') + '</div></div></div></div>';
    var rs = S.rewards.filter(function (r) { return r.on !== 0; }), nxt = nextReward(st);
    var prizes = rs.map(function (r) {
      var c = Number(r.c) || 0, can = have >= c, more = c - have, isNext = nxt && nxt.id === r.id;
      var price = cost(c, m);
      var prog = can ? '' : (sm ? stickerRow(have / c) : '<div class="bar prog"><i style="width:' + (Math.min(1, have / c) * 100).toFixed(1) + '%"></i></div>');
      var moreTxt = can ? '' : '<div class="more num">' + more + ' more' + (isNext ? '!' : '') + '</div>';
      return '<div class="prize' + (isNext ? ' next' : '') + '"><div class="em">' + esc(r.emoji || '🎁') + '</div><div class="grow" style="display:flex;flex-direction:column;gap:8px;flex:1;width:100%">' + (isNext ? '<div class="sub">Next up</div>' : '') + '<div class="t">' + esc(kidText(r.title)) + '</div>' + price + prog + moreTxt +
        (can ? '<button class="btn sm" data-a="buy" data-v="' + esc(r.id) + '">Get it</button>' : '') + '</div></div>';
    }).join('');
    var mine = S.buys.filter(function (e) { return e.d.m === m.id; }).slice(-8).reverse();
    var treats = mine.length ? '<div class="sec"><h2>My treats</h2></div><div class="card">' + mine.map(function (e) {
      return '<div class="li"><span style="font-size:24px">' + esc(e.d.emoji || '🎁') + '</span><div class="grow"><div class="txt">' + esc(kidText(e.d.title)) + '</div><div class="mute small">' + esc(when(e.ts)) + '</div></div><span class="tag ' + (e.st === 'given' ? 'ok' : e.st === 'waiting' ? 'wait' : 'no') + '">' + (e.st === 'given' ? '✓ Got it' : e.st === 'waiting' ? '⏳ Coming' : 'Refunded') + '</span></div>';
    }).join('') + '</div>' : '';
    return '<div class="grid2"><div>' + wallet + '<div class="sec"><h2>Pick a reward</h2></div><div class="shop">' + (prizes || '<div class="card"><div class="empty">The shop is empty. Ask a parent to add rewards.</div></div>') + '</div></div><div>' + (econ() ? jarsCard(m) : '') + goalCard(m) + treats + '</div></div>';
  }
  function rewardSheet(r) {
    var isNew = !r; r = r || { c: 50, emoji: '🎁', on: 1 };
    var v = U.sheet(isNew ? 'New reward' : 'Edit reward', '<label class="f">Reward</label><input type="text" name="title" value="' + esc(r.title || '') + '" placeholder="e.g. Pick Saturday breakfast"' + (isNew ? ' autofocus' : '') + '>' +
      '<label class="f">Icon</label>' + U.emojis('emoji', REWARD_EMO, r.emoji) +
      '<label class="f">' + (econ() ? 'Price in stars' : 'Price in coins') + '</label><input type="number" name="c" inputmode="numeric" value="' + esc(r.c) + '"><p class="small mute" id="rpv" style="font-weight:700;margin:6px 0 0"></p>' +
      '<label class="f">In the shop</label>' + U.chips('on', [['1', 'Showing'], ['0', 'Hidden']], r.on === 0 ? '0' : '1') +
      '<div class="foot">' + (isNew ? '' : '<button class="btn no" data-x="del">Delete</button>') + '<button class="btn" data-x="save">Save</button></div>');
    var inp = U.$('[name="c"]', v), out = U.$('#rpv', v);
    function upd() { out.textContent = econ() ? 'A day of duties and Bible time is about 40 to 50 stars.' : 'Worth ' + JF.rp((Number(inp.value) || 0) * S.coinRp); }
    inp.oninput = upd; upd();
    U.$('[data-x="save"]', v).onclick = function () {
      var t = U.val(v, 'title'), c = Math.round(Number(inp.value) || 0);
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
      var cost = Number(r.c) || 0, E = econ();
      var v = U.sheet('Get this reward?', '<div style="text-align:center"><div style="font-size:64px">' + esc(r.emoji || '🎁') + '</div><h2>' + esc(kidText(r.title)) + '</h2><p class="mute" style="font-weight:700">Costs ' + cost + ' ' + unitW(kid, cost) + '. ' + (forKid ? esc(kid.name) + ' will have ' : 'You will have ') + (bal(st) - cost) + ' left.</p></div><div class="foot"><button class="btn alt" data-close>Not now</button><button class="btn" data-x="yes">Yes, get it</button></div>');
      U.$('[data-x="yes"]', v).onclick = function () {
        // Look again right before saving: a sync may have changed the price or the coins since this sheet opened.
        var F = JF.build(ST.log), fr = F.recs.reward[r.id], mine = F.stats[mid];
        if (!fr || fr.del) { U.closeSheet(); U.toast('This reward is not in the shop any more.', true); return; }
        var fc = Number(fr.c) || 0;
        if (fc !== cost) { U.closeSheet(); U.toast('The price changed to ' + fc + ' ' + unitW(kid, fc) + '. Have another look.', true); return; }
        var h = mine ? (F.econ ? mine.stars : mine.coins) : 0;
        if (h < fc) { U.toast((forKid ? kid.name + ' needs ' : 'You need ') + (fc - h) + ' more ' + unitW(kid, fc - h) + ' for this.', true); return; }
        var bd = { r: r.id, m: mid, c: fc, title: fr.title, emoji: fr.emoji || '🎁' }; if (F.econ) bd.cur = 'star';
        ST.add('buy', bd); U.closeSheet(); if (forKid) U.toast(fr.title + ' for ' + kid.name + '. It is on your list to hand over.'); else U.celebrate(fr.emoji || '🎁', 'It\'s yours!', 'A parent will give it to you soon.');
      };
    }
  // Parent: pick a reward from the shop for a kid, paid with the kid's stars.
  function rewardPick(mid) {
    var kid = S.byId[mid], st = S.stats[mid], have = bal(st);
    var rs = S.rewards.filter(function (r) { return r.on !== 0; });
    if (!rs.length) { U.toast('The shop is empty. Add rewards in the Shop tab first.', true); return; }
    var v = U.sheet('Get a reward for ' + kid.name, '<p class="mute" style="font-weight:650;margin-top:0">' + esc(kid.name) + ' has ' + have + ' ' + unitW(kid, have) + '.</p><div class="shop">' + rs.map(function (r) {
      var c = Number(r.c) || 0;
      return '<button class="prize' + (c > have ? ' locked' : '') + '" data-r="' + esc(r.id) + '"><div class="em">' + esc(r.emoji || '🎁') + '</div><div class="t">' + esc(kidText(r.title)) + '</div><div class="row">' + cost(c, kid) + '</div></button>';
    }).join('') + '</div>');
    v.addEventListener('click', function (e) {
      var b = e.target.closest('[data-r]'); if (!b) return;
      var r = S.recs.reward[b.getAttribute('data-r')], c = Number(r && r.c) || 0;
      if (c > have) { U.toast(kid.name + ' needs ' + (c - have) + ' more ' + unitW(kid, c - have) + ' for this.', true); return; }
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
      (isParent() || econ() ? '<label class="f">How much does it cost (Rp)</label><input type="number" name="rp" inputmode="numeric" value="' + esc(g.rp || '') + '" placeholder="e.g. 450000">' : '<label class="f">How many coins does it cost</label><input type="number" name="coins" inputmode="numeric" value="' + esc(g.rp ? Math.ceil(g.rp / S.coinRp) : '') + '" placeholder="e.g. 200">') +
      (isNew && list.length ? '<p class="small mute" style="font-weight:650;margin:10px 0 0">It goes after your other goals. Your Save money fills them in order.</p>' : '') +
      (first ? '<div class="foot" style="margin-top:12px"><button class="btn alt" data-x="first">⬆️ Save for this one first</button></div>' : '') +
      '<div class="foot">' + (isNew ? '' : '<button class="btn no" data-x="del">Remove</button>') + '<button class="btn" data-x="save">Save</button></div>');
    U.$('[data-x="save"]', v).onclick = function () {
      var t = U.val(v, 'title'), rp = isParent() || econ() ? Math.round(Number(U.val(v, 'rp')) || 0) : Math.round((Number(U.val(v, 'coins')) || 0) * S.coinRp);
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

  /* ================= family ================= */
  function familyView() {
    var par = isParent();
    var wv = weekVerse(), fromPlan = !!JF.weekVerse(planAll(), S.today), edit = par && !fromPlan;
    var verse = wv ? '<div class="verse"' + (edit ? ' data-a="verse" role="button" tabindex="0"' : '') + '><div class="small" style="font-weight:800;opacity:.85;margin-bottom:8px">Verse of the week' + (fromPlan ? ' · from the Bible plan' : '') + '</div><q>' + esc(wv.t) + '</q><div class="ref">' + esc(wv.ref || '') + '</div></div>' : (par ? '<button class="card" style="width:100%" data-a="verse">＋ Add a verse of the week</button>' : '');
    var pr = S.prayers.filter(function (p) { return !p.ans; }), ans = S.prayers.filter(function (p) { return p.ans; }).slice(0, 5);
    function prow(p) { var who = S.byId[p.by]; return '<div class="prayer' + (p.ans ? ' ans' : '') + '">' + (who ? av(who, 'sm') : '<span class="av sm">🙏</span>') + '<div class="grow"><div class="txt">' + esc(p.text) + '</div>' + (p.ans ? '<div class="amen">🙌 Answered</div>' : '') + '</div>' + (p.ans ? '' : '<button class="btn sm alt" data-a="answered" data-v="' + esc(p.id) + '" aria-label="Mark as answered">🙌</button>') + '</div>'; }
    var prayer = '<div class="sec"><h2>Prayer wall</h2><button class="link" data-a="addpray">Add</button></div><div class="card">' + (pr.length ? pr.map(prow).join('') : '<div class="empty">Add something to pray for together.</div>') + (ans.length ? '<div class="small mute" style="font-weight:800;margin:12px 0 2px">Answered</div>' + ans.map(prow).join('') : '') + '</div>';
    var bdays = '<div class="sec"><h2>Birthdays</h2></div><div class="card">' + JF.nextBirthdays(S, S.today).map(function (b) {
      return '<div class="li">' + av(b.m) + '<div class="grow"><div class="txt">' + esc(b.m.name) + ' turns ' + b.age + '</div><div class="mute small">' + esc(fmtDay(b.day, { day: 'numeric', month: 'long' })) + '</div></div><b class="num">' + (b.inDays === 0 ? 'Today! 🎉' : b.inDays + ' days') + '</b></div>';
    }).join('') + '</div>';
    var people = '<div class="sec"><h2>Our family</h2>' + (par ? '<button class="link" data-a="addmember">Add</button>' : '') + '</div><div class="card">' + S.members.map(function (m) {
      return '<button class="setrow"' + (par || m.id === ST.me ? ' data-a="member" data-v="' + esc(m.id) + '"' : '') + '>' + av(m) + '<span class="grow">' + esc(m.name) + '<div class="mute small">' + (m.role === 'parent' ? 'Parent' + (m.pin ? ' · PIN on' : ' · no PIN yet') : 'Level ' + S.stats[m.id].lv.lvl + ' ' + esc(S.stats[m.id].lv.title)) + '</div></span>' + (par || m.id === ST.me ? '<span class="go">›</span>' : '') + '</button>';
    }).join('') + '</div>';
    var tools = par ? '<div class="sec"><h2>Parent tools</h2></div><div class="card">' +
      '<button class="setrow" data-a="quests"><span class="ic">🗺️</span><span class="grow">' + (econ() ? 'Duties and jobs' : 'Quests') + '</span><span class="mute small">' + S.quests.length + '</span><span class="go">›</span></button>' +
      '<button class="setrow" data-a="tab" data-v="shop"><span class="ic">🎁</span><span class="grow">Rewards and wallets</span><span class="go">›</span></button>' +
      '<button class="setrow" data-a="fgoal"><span class="ic">🍿</span><span class="grow">Family team goal</span><span class="go">›</span></button>' +
      (econ() ? '<button class="setrow" data-a="jarset"><span class="ic">🫙</span><span class="grow">Money jars</span><span class="mute small num">' + S.split.give + ' · ' + S.split.save + ' · ' + S.split.spend + '</span><span class="go">›</span></button>'
        : '<button class="setrow" data-a="econon"><span class="ic">💵</span><span class="grow">Switch on the new money system</span><span class="go">›</span></button>') +
      '<button class="setrow" data-a="coinval"><span class="ic">🪙</span><span class="grow">Coin value</span><span class="mute small num">' + esc(JF.rp(S.coinRp)) + '</span><span class="go">›</span></button>' +
      '<button class="setrow" data-a="link"><span class="ic">📲</span><span class="grow">Share a setup link</span><span class="go">›</span></button>' +
      '<button class="setrow" data-a="setowner"><span class="ic">📱</span><span class="grow">Set this phone up for…</span><span class="mute small">' + esc(ownerMember() ? ownerMember().name : 'Nobody') + '</span><span class="go">›</span></button>' +
      '<button class="setrow" data-a="lock"><span class="ic">🔒</span><span class="grow">Lock parent mode now</span><span class="go">›</span></button></div>' : '';
    var dev = '<div class="sec"><h2>This device</h2></div><div class="card">' +
      '<div style="padding:6px 0 10px;border-bottom:1px solid var(--line)"><div class="mute small" style="font-weight:800;margin:0 2px 6px">Look</div>' + lookSeg() + '</div>' +
      '<button class="setrow" data-a="sound"><span class="ic">' + (U.soundOn() ? '🔊' : '🔈') + '</span><span class="grow">Sounds</span><span class="mute small">' + (U.soundOn() ? 'On' : 'Off') + '</span></button>' +
      '<button class="setrow" data-a="syncinfo"><span class="ic">☁️</span><span class="grow">Sync and connection</span><span class="go">›</span></button>' +
      '<button class="setrow" data-a="who"><span class="ic">⇄</span><span class="grow">Switch person</span><span class="go">›</span></button></div>';
    return '<div class="grid2"><div>' + verse + prayer + bdays + '</div><div>' + people + tools + dev + '<p class="mute small" style="text-align:center;font-weight:650">JFam keeps your family\'s things safe and in one place.</p></div></div>';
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
    var body = '<p class="mute" style="font-weight:650;margin-top:0">Duties give stars, because we are a family. Jobs pay money and 5 stars.' + (econ() ? '' : ' Until the new money system is on, every quest still pays coins (1 coin = ' + esc(JF.rp(S.coinRp)) + ').') + ' Tap one to change it.</p><button class="btn wide" data-x="add">＋ New quest</button>';
    ['morning', 'day', 'evening'].forEach(function (p) {
      if (!groups[p].length) return;
      body += '<div class="part ' + p + '">' + PARTS[p][0] + ' ' + PARTS[p][1] + '</div><div class="card" style="padding:6px 14px">' + groups[p].map(function (q) {
        var job = JF.questKind(q) === 'job';
        var who = JF.isBounty(q) ? '🎯 First one' : q.who === 'all' || q.who === 'any' || !q.who ? 'All kids' : String(q.who).split(',').map(name).join(', ');
        return '<button class="setrow" data-q="' + esc(q.id) + '"' + (q.on === 0 ? ' style="opacity:.5"' : '') + '><span class="ic">' + esc(q.emoji || '⭐') + '</span><span class="grow">' + esc(q.title) + '<div class="mute small">' + esc((job ? '💵 Job · ' : 'Duty · ') + who + ' · ' + JF.repLabel(q.rep)) + (q.on === 0 ? ' · paused' : '') + '</div></span>' + (job ? money(q.c) : stars(JF.doneStars('duty', q.c))) + '</button>';
      }).join('') + '</div>';
    });
    var v = U.sheet(econ() ? 'Duties and jobs' : 'Quests', body);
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
    var v = U.sheet(isNew ? 'New quest' : 'Edit quest', (builtIn ? '' : U.chips('kind', [['duty', '⭐ Duty'], ['job', '💵 Job']], kind)) +
      '<p class="small mute" id="kh" style="font-weight:650;margin:8px 0 0"></p>' +
      '<label class="f">Quest</label><input type="text" name="title" value="' + esc(q.title || '') + '" placeholder="e.g. Put shoes on the rack"' + (isNew ? ' autofocus' : '') + '>' +
      '<label class="f">Icon</label>' + U.emojis('emoji', QUEST_EMO, q.emoji) +
      '<div id="kd"><label class="f">Stars</label>' + U.chips('st', starList.map(function (n) { return [n, '⭐ ' + n]; }), kind === 'duty' ? sc : 5) + '</div>' +
      '<div id="kj"><label class="f">Pays (Rp)</label>' + U.chips('rpq', RPQ.map(function (r) { return [r, esc(JF.rp(r))]; }), kind === 'job' ? (Number(q.c) || 0) * S.coinRp : null) +
      '<input type="number" name="rp" inputmode="numeric" value="' + (kind === 'job' ? (Number(q.c) || 0) * S.coinRp : '') + '" placeholder="Or type another amount" style="margin-top:8px"></div>' +
      '<label class="f">For</label>' + U.chips('who', [['all', 'All kids'], ['any', '🎯 First one to do it']].concat(S.kids.map(function (k) { return [k.id, esc(k.emoji) + ' ' + esc(k.name)]; })), whoKey, true) +
      '<label class="f">When</label>' + U.chips('rep', [['daily', 'Every day'], ['school', 'School days'], ['weekend', 'Weekends'], ['some', 'Pick days'], ['once', 'One time']], repKey) +
      '<div id="wkd" class="' + (repKey === 'some' ? '' : 'hidden') + '" style="margin-top:10px">' + U.chips('wd', [1, 2, 3, 4, 5, 6, 7].map(function (n) { return [n, DAYN[n]]; }), wk ? wk[1].split(',') : [], true) + '</div>' +
      '<label class="f">Time of day</label>' + U.chips('part', [['morning', '🌅 Morning, 4 am to 12 pm'], ['day', '☀️ Any time'], ['evening', '🌙 Evening, from 5 pm']], JF.part(q.part)) +
      (builtIn ? '' : '<label class="f">After it is done</label>' + U.chips('ask', [['none', 'Nothing'], ['thanks', '🙏 Thank You pick'], ['help', '🤝 Who did you help']], JF.askKind(q) || 'none')) +
      '<label class="f">Status</label>' + U.chips('on', [['1', 'Active'], ['0', 'Paused']], q.on === 0 ? '0' : '1') +
      '<div class="foot">' + (isNew ? '' : '<button class="btn no" data-x="del">Delete</button>') + '<button class="btn" data-x="save">Save</button></div>', {
      onChip: function (g, val, root) {
        if (g === 'rep') U.$('#wkd', root).classList.toggle('hidden', val !== 'some');
        if (g === 'kind') showKind(val, root);
        if (g === 'rpq') U.$('[name="rp"]', root).value = val;
        if (g === 'who') {
          var on = U.readChips(root, 'who');
          if ((val === 'all' || val === 'any') && on.indexOf(val) >= 0) U.$$('[data-group="who"] [data-chip]', root).forEach(function (b) { if (b.getAttribute('data-chip') !== val) b.classList.remove('on'); });
          else if (val !== 'all' && val !== 'any') U.$$('[data-group="who"] [data-chip="all"], [data-group="who"] [data-chip="any"]', root).forEach(function (b) { b.classList.remove('on'); });
        }
      }
    });
    // "First one to do it" is only for jobs. A duty is always for each kid.
    function showKind(k, root) {
      U.$('#kd', root).classList.toggle('hidden', k !== 'duty');
      U.$('#kj', root).classList.toggle('hidden', k !== 'job');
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
        c = Math.round(rp / S.coinRp);
        if (c <= 0) { U.toast('Type how much this job pays, at least ' + JF.rp(S.coinRp) + '.', true); return; }
      } else c = Number(U.readChips(v, 'st')[0]) || JF.DUTY_STARS;
      var who = U.readChips(v, 'who'); who = who.indexOf('any') >= 0 && k === 'job' ? 'any' : who.indexOf('all') >= 0 || who.indexOf('any') >= 0 || !who.length ? 'all' : who.join(',');
      var r = U.readChips(v, 'rep')[0] || 'daily';
      if (r === 'school') r = 'week:1,2,3,4,5'; else if (r === 'weekend') r = 'week:6,7';
      else if (r === 'some') { var ds = U.readChips(v, 'wd'); if (!ds.length) { U.toast('Pick at least one day.', true); return; } r = 'week:' + ds.sort().join(','); }
      var o = copy(q); o.id = q.id || JF.uid('q'); o.title = t; o.c = c; o.kind = k; o.emoji = U.readChips(v, 'emoji')[0] || '⭐'; o.who = who; o.rep = r; o.part = U.readChips(v, 'part')[0] || 'day'; o.on = U.readChips(v, 'on')[0] === '0' ? 0 : 1;
      if (!builtIn) o.ask = U.readChips(v, 'ask')[0] || 'none';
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
    var v = U.sheet('Sync', '<div class="card flat" style="font-weight:650">' + esc(status) + '</div>' +
      (ST.conn ? '<button class="btn wide" data-x="now">Sync now</button>' : '') +
      '<label class="f">Apps Script address (same as HQ)</label><input type="url" name="u" value="' + esc(ST.conn ? ST.conn.url : '') + '" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://script.google.com/...">' +
      '<label class="f">Secret code</label><input type="text" name="t" value="' + esc(ST.conn ? ST.conn.token : '') + '" autocomplete="off" autocapitalize="off" spellcheck="false">' +
      '<div class="foot">' + (ST.conn ? '<button class="btn no" data-x="off">Disconnect</button>' : '') + '<button class="btn alt" data-x="save">' + (ST.conn ? 'Save' : 'Connect') + '</button></div>' +
      '<p class="small mute" style="font-weight:600">Everything lives in the "jflog" tab of your HQ Data sheet. Nothing is ever changed or removed there, so the whole history stays.</p>');
    var now = U.$('[data-x="now"]', v); if (now) now.onclick = function () { U.closeSheet(); ST.syncNow(); };
    U.$('[data-x="save"]', v).onclick = function () { doConnect(U.val(v, 'u'), U.val(v, 't')); };
    var off = U.$('[data-x="off"]', v); if (off) off.onclick = function () { U.confirm('Disconnect this device?', 'Your family data stays safe in the Sheet.', 'Disconnect', function () { ST.disconnect(); }); };
  }
  function doConnect(u, t) {
    var me0 = '';
    var lk = /[#&]connect=([^&\s]+)/.exec(u || '');
    if (lk) {
      try { var j = JSON.parse(atob(decodeURIComponent(lk[1]))); u = j.url || ''; t = j.token || ''; me0 = j.me ? String(j.me) : ''; }
      catch (e) { U.toast('That connect link is damaged. Paste the address and code from HQ instead.', true); return; }
    }
    if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(u)) { U.toast('That does not look like an Apps Script address. It starts with https://script.google.com/', true); return; }
    if (!t) { U.toast('Type the secret code too.', true); return; }
    U.closeSheet(); ST.applyConn({ url: u, token: t, me: me0 }); ST.syncNow().then(function () { if (ST.sync.state === 'ok') U.toast('Connected to your Sheet'); });
  }
  function closedSheet() {
    U.sheet('Parent area is closed', '<p style="font-weight:650;margin-top:0">A parent needs to set a PIN on their own phone first. On that phone, open Family, tap your name, then tap Set a PIN.</p><div class="foot"><button class="btn" data-close>OK</button></div>');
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
      '<div class="banner" style="margin-top:12px"><span class="grow">Anyone with this link can open your family\'s Sheet, the same as HQ. Only send it to your own family\'s devices.</span></div>' +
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
    tab: function (d) { hush(); V.screen = null; V.tab = d.v; window.scrollTo(0, 0); render(); },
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
    lock: function () { ST.lock(); V.pick = false; ST.setMe(''); U.toast('Parent mode locked'); },
    setowner: function () { ownerSheet(); },
    done: function (d) {
      var q = S.recs.quest[d.q]; if (!q) return;
      var w = JF.questOpen(q); if (!w.open) { lockToast(q, w); render(); return; }
      var kind = JF.askKind(q);
      if (kind) askSheet(q, kind); else finishQuest(q, {});
    },
    undo: function (d) {
      var e = S.dones.filter(function (x) { return x.id === d.e; })[0]; if (!e) return;
      if (!JF.canUndo(e)) { U.toast('It is too late to undo this one. Ask Mum or Dad.', true); render(); return; }
      ST.add('rev', { e: d.e, ok: 0, why: 'Undone' });
    },
    reject: function (d) { rejectSheet(d.e); },
    qlocked: function (d) { var q = S.recs.quest[d.q]; if (q) lockToast(q, JF.questOpen(q)); },
    divide: function (d) { divideSheet(d.m || ST.me); },
    addlittle: function (d) { littleEdit(d.m || ST.me, null); },
    editlittle: function (d) { var l = S.recs.little[d.v]; if (l) littleEdit(l.m, l); },
    econon: function () { econOn(); },
    econlater: function () { V.econLater = true; render(); },
    jarset: function () { jarSetSheet(); },
    alldone: function () { V.allDone = true; render(); },
    hear: function (d) { sayOnce(d.t); },
    bopen: function () { openBible(null, false); },
    bfam: function () { openBible(null, true); },
    bself: function () { if (!isParent()) return; openSelf(); },
    bselfsave: function (d) { var t = U.$('#deepnote'); noteSave(d.d, t ? t.value : '', false); },
    bback: function () { closeBible(); },
    bday: function (d) { hush(); V.bible.day = d.d; V.stripFix = true; window.scrollTo(0, 0); render(); },
    btap: function (d) { bibleTap(d.w, d.d); },
    bundo: function (d) {
      var ok = 0, late = false;
      String(d.e).split(',').forEach(function (id) {
        var e = S.bibles.filter(function (x) { return x.id === id; })[0];
        if (!e) return;
        if (!JF.canUndo(e)) { late = true; return; }
        ST.add('rev', { e: id, ok: 0, why: 'Undone' }); ok++;
      });
      if (late && !ok) { U.toast('It is too late to undo this one.', true); render(); }
    },
    bnote: function () {
      var t = JF.clean((U.$('#ans') || {}).value, 600), m = me(), day = V.bible && (V.bible.day || planNow().day);
      if (!t) { U.toast('Write a little first, then save.', true); return; }
      ST.add('bible', { m: m.id, day: day, plan: 'dec2026', what: 'note', note: t }); U.toast('Saved. Mum and Dad can read it.');
    },
    bcell: function (d) { cellSheet(d.m, d.d); },
    listen: function () {
      var pd = JF.planDay(planAll(), (V.bible && V.bible.day) || planNow().day), y = pd.d.younger;
      listen([{ key: 'story', text: y.story }, { key: 'say', text: 'Say it with me. ' + y.say }, { key: 'ask', text: y.ask }, { key: 'pray', text: 'Let us pray. ' + y.pray }]);
    },
    lstop: function () { hush(); render(); },
    give: function (d) { ST.add('give', { e: d.e }); U.toast('Marked as handed over'); },
    refund: function (d) { U.confirm('Refund this reward?', econ() ? 'The stars go back to the child.' : 'The coins go back to the child.', 'Refund', function () { ST.add('rev', { e: d.e, ok: 0, why: 'Refunded' }); }); },
    kid: function (d) { kidSheet(d.v); },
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
    golist: function (d) { V.list = d.v; V.tab = 'lists'; window.scrollTo(0, 0); render(); },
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
    fgoal: function () {
      var g = S.fgoals[0] || { emoji: '🍿', target: 500 };
      var v = U.sheet('Family team goal', '<p class="mute" style="font-weight:650;margin-top:0">All the kids\' ' + (econ() ? 'stars' : 'coins') + ' count toward it together, so they cheer each other on instead of competing.</p><label class="f">Goal</label><input type="text" name="t" value="' + esc(g.title || '') + '" placeholder="e.g. Family movie night"><label class="f">Icon</label>' + U.emojis('emoji', ['🍿', '🏖️', '🍕', '🎳', '🏊', '🎡', '🍦', '⛺'], g.emoji) +
        '<label class="f">' + (econ() ? 'Stars needed together' : 'Coins needed together') + '</label><input type="number" name="n" inputmode="numeric" value="' + esc(g.target) + '"><label class="f">Count from</label>' + U.chips('from', [['keep', g.from ? 'Keep counting' : 'Today'], ['today', 'Start again today']], 'keep') +
        '<div class="foot">' + (g.id ? '<button class="btn no" data-x="del">Remove</button>' : '') + '<button class="btn" data-x="save">Save</button></div>');
      U.$('[data-x="save"]', v).onclick = function () {
        var t = U.val(v, 't'), n = Math.round(Number(U.val(v, 'n')) || 0); if (!t || n <= 0) { U.toast('Name the goal and how many ' + (econ() ? 'stars' : 'coins') + ' it needs.', true); return; }
        var o = copy(g); o.id = g.id || JF.uid('f'); o.title = t; o.target = n; o.emoji = U.readChips(v, 'emoji')[0] || '🎉'; if (!g.from || U.readChips(v, 'from')[0] === 'today') o.from = S.today;
        ST.rec('fgoal', o); U.closeSheet();
      };
      var dl = U.$('[data-x="del"]', v); if (dl) dl.onclick = function () { var o = copy(g); o.del = 1; ST.rec('fgoal', o); U.closeSheet(); };
    },
    coinval: function () {
      var v = U.sheet('Coin value', '<p class="mute" style="font-weight:650;margin-top:0">' + (econ() ? 'Money is counted in coins behind the scenes, and this is what one coin is worth. Changing it changes the money already in the jars.' : 'How much real money one coin is worth when you pay out. Changing it changes the value of coins the kids already have.') + '</p>' + U.chips('rp', [[50, 'Rp 50'], [100, 'Rp 100'], [200, 'Rp 200'], [250, 'Rp 250'], [500, 'Rp 500'], [1000, 'Rp 1.000']], S.coinRp) + '<div class="foot"><button class="btn" data-x="save">Save</button></div>');
      U.$('[data-x="save"]', v).onclick = function () { var o = copy(S.set); o.id = 'main'; o.coinRp = Number(U.readChips(v, 'rp')[0]) || 100; ST.rec('set', o); U.closeSheet(); };
    },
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
    var el = e.target.closest('[data-a]'); if (!el || el.closest('.veil')) return;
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
  document.addEventListener('click', function () { ST.touch(); }, true);
  render();
  if (h.ask) U.confirm('Use a different Sheet?', 'This link points to a different Sheet script than the one this device uses now. Only continue if it came from your own family.', 'Replace it', function () { ST.applyConn(h.ask); ST.syncNow(); U.toast('Connected to the new Sheet'); }, 'Keep what I have');
  if (ST.conn) ST.syncNow();
  // Roll over to the new day while the app stays open, and close parent mode when it has been idle.
  setInterval(function () {
    if (!S) return;
    var lapsed = me() && isParent() && me().pin && !ST.unlocked(me().id);
    if (S.today !== JF.dayOf() || lapsed || V.hour !== JF.hourOf(Date.now())) render(); // a new hour can open or close quests
  }, 60000);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
