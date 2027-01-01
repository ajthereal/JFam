/* JFam core: pure logic, no DOM. Works in the browser (window.JF) and in Node (module.exports).
   All data is one append-only log of events {id, ts, by, k, d}. State is rebuilt from it.
   k = 'rec'   upsert of a record: d = {t, id, ...fields, del}. Latest ts wins per t+id.
   k = 'done'  a quest was done: d = {q, m, day, c, title, emoji, thanks, text}. It counts at once.
   k = 'rev'   a review of a done, a bible event or a buy: d = {e, ok, why}. ok 0 on a done is a parent's "Not yet" (or a kid's own undo, why 'Undone', only valid for one minute)
   k = 'bible' a Bible time tap: d = {m, day, plan, what: 'read'|'pray'|'note', note}
   k = 'bonus' coins given or taken: d = {m, c, why, cur: 'star'|'money', jar}. cur 'money' with no jar goes to Unsorted.
   k = 'buy'   a kid bought a reward: d = {r, m, c, title, emoji, cur: 'star'}
   k = 'give'  a parent handed over a bought reward: d = {e}
   k = 'cash'  a parent gave real money out: d = {m, c, rp, jar: 'give'|'save'|'spend'}
   k = 'jar'   a kid divided money: d = {m, give, save, spend} (coins, taken from Unsorted)
   k = 'year'  a parent's own yearly reading: d = {plan, m, day, part: 'ot'|'nt'|'ps'} one reading done,
               or d = {plan, m, skip: day} "Skip to today": days before skip that were not done stop waiting,
               or d = {plan, m, spot: 1, day, part, b, c, v} where the parent stopped reading. Newest wins; Done on that part clears it.
               A 'rev' with ok 0 on a reading takes it back.
   k = 'talk'  family time: d = {plan, day, m, t, to}. Without 'to' it is m's own answer for that day (t may be empty,
               "shared out loud"), newest wins. With 'to' it is a reply by m to member 'to', all kept.
   A 'done' with need:1 (a paid job marked by a kid) waits for a parent's 'rev' ok 1 before it counts.
   Settings rec 'set' main may have holFrom and holTo (school holiday). Quests and events may have school: 1 or 0.
   Quests may have main: 1 (always on the main list) or 0 (extra only). The team goal may have night: the planned day.
   Money system: settings rec 'set' main has econFrom (ms). Events before it are "legacy": their coin balance
   (old formula) becomes Unsorted money. Without econFrom everything works the old way (coins only). */
(function (root) {
  'use strict';
  var JF = {};

  /* ---------- dates (Jakarta time, whatever the device clock says) ---------- */
  var TZ = 'Asia/Jakarta', OFFSET = 7 * 36e5; // Jakarta has no daylight saving, so a fixed +7 is exact
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var zoneFmt = null;
  try {
    zoneFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    zoneFmt.formatToParts(0);
  } catch (e) { zoneFmt = null; }
  // Plain arithmetic version, used when Intl cannot do time zones.
  JF.zoneFallback = function (ts) {
    var d = new Date(Number(ts) + OFFSET);
    return { day: d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()), h: d.getUTCHours(), mi: d.getUTCMinutes() };
  };
  // Day (yyyy-mm-dd), hour and minute in Jakarta for a moment in time.
  JF.zone = function (ts) {
    ts = ts == null ? Date.now() : ts instanceof Date ? ts.getTime() : Number(ts);
    if (zoneFmt) {
      try {
        var o = {}; zoneFmt.formatToParts(ts).forEach(function (p) { o[p.type] = p.value; });
        var h = +o.hour; if (h === 24) h = 0;
        if (o.year && o.month && o.day) return { day: o.year + '-' + o.month + '-' + o.day, h: h, mi: +o.minute };
      } catch (e) { /* use the fallback below */ }
    }
    return JF.zoneFallback(ts);
  };
  JF.dayOf = function (d) { return JF.zone(d).day; };
  JF.hourOf = function (ts) { return JF.zone(ts).h; };
  JF.clock = function (ts) { var z = JF.zone(ts); return pad(z.h) + ':' + pad(z.mi); };
  // Days are plain calendar dates, handled in UTC so the device time zone never shifts them.
  JF.parseDay = function (s) { var p = String(s).split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); };
  JF.fmtDay = function (d) { return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); };
  JF.addDays = function (s, n) { var d = JF.parseDay(s); d.setUTCDate(d.getUTCDate() + n); return JF.fmtDay(d); };
  JF.isoDow = function (s) { var w = JF.parseDay(s).getUTCDay(); return w === 0 ? 7 : w; }; // 1 Mon .. 7 Sun
  JF.daysBetween = function (a, b) { return Math.round((JF.parseDay(b) - JF.parseDay(a)) / 864e5); };
  // The last moment of a Jakarta day, as a timestamp (used to place day-level items in a timeline).
  JF.dayEndTs = function (s) { return JF.parseDay(s).getTime() - OFFSET + 864e5 - 1000; };
  JF.uid = function (p) { return (p || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  JF.leap = function (y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; };
  // A birthday in a given year. 29 Feb is kept on 28 Feb in years that have no 29 Feb.
  JF.bdayIn = function (bday, year) {
    var md = String(bday).slice(5);
    if (md === '02-29' && !JF.leap(year)) md = '02-28';
    return year + '-' + md;
  };
  JF.COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
  JF.color = function (c, def) { return JF.COLOR_RE.test(String(c || '')) ? String(c) : (def || '#999999'); };
  JF.PARTS = ['morning', 'day', 'evening'];
  JF.part = function (p) { return JF.PARTS.indexOf(p) >= 0 ? p : 'day'; };

  /* ---------- kids: age, reading version, simple mode ---------- */
  JF.ageOn = function (bday, day) {
    if (!bday || !/^\d{4}-\d{2}-\d{2}/.test(String(bday))) return null;
    var y = +day.slice(0, 4) - +String(bday).slice(0, 4);
    if (day.slice(5) < JF.bdayIn(bday, +day.slice(0, 4)).slice(5)) y--;
    return y;
  };
  // 'older' (reads the passage) or 'younger' (listens). A parent can set it; otherwise age 8 and up is older.
  JF.readVer = function (m, day) {
    if (m && (m.read === 'older' || m.read === 'younger')) return m.read;
    var a = m && JF.ageOn(m.bday, day || JF.dayOf());
    return a != null && a < 8 ? 'younger' : 'older';
  };
  // Simple mode: picture tiles, stars, no levels and no money. A parent can force it on or off, otherwise it follows the little-kid reading version.
  JF.simple = function (m, day) {
    if (m && (m.simple === 1 || m.simple === '1')) return true;
    if (m && (m.simple === 0 || m.simple === '0')) return false;
    return JF.readVer(m, day) === 'younger';
  };

  /* ---------- Bible plan ---------- */
  JF.BIBLE_COINS = { read: 5, pray: 5 };
  JF.UNDO_MS = 60000; // a kid can take back a tap for one minute
  JF.BIBLE_UNDOS = 2; // after two undos of the same thing on the same day it stays done
  JF.canUndo = function (e, now) { return (now == null ? Date.now() : now) - e.ts <= JF.UNDO_MS; };
  JF.plans = {};
  JF.setPlan = function (p) { if (p && p.id && p.days && p.days.length) JF.plans[p.id] = p; };
  JF.plan = function (id) { return JF.plans[id || 'dec2026'] || null; }; // events without a plan are December's
  JF.planList = function () { return Object.keys(JF.plans).map(function (k) { return JF.plans[k]; }).sort(function (a, b) { return a.from < b.from ? -1 : 1; }); };
  // The plan covering the day, else the one that ended last, else the first one to come.
  JF.planFor = function (day) {
    var list = JF.planList(), past = null;
    for (var i = 0; i < list.length; i++) {
      if (day >= list[i].from && day <= list[i].to) return list[i];
      if (list[i].to < day && (!past || list[i].to > past.to)) past = list[i];
    }
    return past || list[0] || null;
  };
  JF.month = function (plan) { return plan && plan.month || 'December'; };
  // The day to warn about: the last day of the last loaded plan, from seven days before it. '' when not yet.
  JF.planEnding = function (today) {
    var to = JF.planList().reduce(function (x, p) { return p.to > x ? p.to : x; }, '');
    return to && today >= JF.addDays(to, -6) ? to : '';
  };
  // The plan day for a date. Outside the plan it gives the nearest day, with state 'before' or 'after'.
  JF.planDay = function (plan, day) {
    if (!plan || !plan.days || !plan.days.length) return null;
    var state = day < plan.from ? 'before' : day > plan.to ? 'after' : 'in';
    var want = state === 'before' ? plan.from : state === 'after' ? plan.to : day, i = -1;
    plan.days.forEach(function (d, n) { if (d.day === want) i = n; });
    if (i < 0) { i = state === 'after' ? plan.days.length - 1 : 0; }
    return { state: state, i: i, day: plan.days[i].day, d: plan.days[i] };
  };
  // Verse text for display. The page adds its own quotation marks, so one unmatched curly quote at an edge is dropped.
  JF.verseText = function (t) {
    t = String(t || '');
    var o = (t.match(/“/g) || []).length, c = (t.match(/”/g) || []).length;
    if (c > o && /”$/.test(t)) t = t.slice(0, -1);
    if (o > c && /^“/.test(t)) t = t.slice(1);
    return t;
  };
  // Catch-up stays open for 7 days after the last plan day, then the plan is read-only.
  JF.planOpen = function (plan, today) { return !!plan && today <= JF.addDays(plan.to, 7); };
  // This week's verse (Sunday to Saturday): the key verse of the Sunday that starts the week, or of the first plan day.
  JF.weekVerse = function (plan, day) {
    if (!plan || day < plan.from || day > plan.to) return null;
    var sun = JF.addDays(day, -(JF.isoDow(day) % 7));
    var pd = JF.planDay(plan, sun < plan.from ? plan.from : sun);
    return pd && pd.d.verse ? { ref: pd.d.verse.ref, t: JF.verseText(pd.d.verse.t) } : null;
  };

  /* ---------- yearly reading (parents only) ---------- */
  // USFM code, name, chapters. The codes are the ones Bible apps use in links.
  JF.BOOKS = ('GEN Genesis 50|EXO Exodus 40|LEV Leviticus 27|NUM Numbers 36|DEU Deuteronomy 34|JOS Joshua 24|JDG Judges 21|RUT Ruth 4|1SA 1 Samuel 31|2SA 2 Samuel 24|' +
    '1KI 1 Kings 22|2KI 2 Kings 25|1CH 1 Chronicles 29|2CH 2 Chronicles 36|EZR Ezra 10|NEH Nehemiah 13|EST Esther 10|JOB Job 42|PSA Psalms 150|PRO Proverbs 31|' +
    'ECC Ecclesiastes 12|SNG Song of Songs 8|ISA Isaiah 66|JER Jeremiah 52|LAM Lamentations 5|EZK Ezekiel 48|DAN Daniel 12|HOS Hosea 14|JOL Joel 3|AMO Amos 9|' +
    'OBA Obadiah 1|JON Jonah 4|MIC Micah 7|NAM Nahum 3|HAB Habakkuk 3|ZEP Zephaniah 3|HAG Haggai 2|ZEC Zechariah 14|MAL Malachi 4|MAT Matthew 28|MRK Mark 16|' +
    'LUK Luke 24|JHN John 21|ACT Acts 28|ROM Romans 16|1CO 1 Corinthians 16|2CO 2 Corinthians 13|GAL Galatians 6|EPH Ephesians 6|PHP Philippians 4|COL Colossians 4|' +
    '1TH 1 Thessalonians 5|2TH 2 Thessalonians 3|1TI 1 Timothy 6|2TI 2 Timothy 4|TIT Titus 3|PHM Philemon 1|HEB Hebrews 13|JAS James 5|1PE 1 Peter 5|2PE 2 Peter 3|' +
    '1JN 1 John 5|2JN 2 John 1|3JN 3 John 1|JUD Jude 1|REV Revelation 22').split('|').reduce(function (o, x) {
    var m = /^(\S+) (.+) (\d+)$/.exec(x); o[m[1]] = { name: m[2], ch: +m[3] }; return o;
  }, {});
  JF.YEAR_PARTS = ['ot', 'nt', 'ps'];
  // YouVersion ids for the "Open in Bible app" link. Checked on bible.com.
  JF.BIBLE_APP = { MSG: 97, ESV: 59, NIV: 111 };
  JF.years = {};
  JF.setYear = function (p) { if (p && p.id && p.days && p.days.length) JF.years[p.id] = p; };
  JF.yearPlan = function (id) { return JF.years[id] || null; };
  JF.yearList = function () { return Object.keys(JF.years).map(function (k) { return JF.years[k]; }).sort(function (a, b) { return a.from < b.from ? -1 : 1; }); };
  // The yearly plan for a day: the one covering it, else the newest one that started.
  JF.yearFor = function (day) {
    var l = JF.yearList(), out = null;
    l.forEach(function (p) { if (p.from <= day) out = p; });
    return l.filter(function (p) { return day >= p.from && day <= p.to; })[0] || out || l[0] || null;
  };
  // 'GEN.1-3' chapters, 'GEN.50' one chapter, 'MAT.5.1-22' verses of one chapter.
  JF.yearSeg = function (s) {
    var m = /^([1-3A-Z]{3})\.(\d+)(?:-(\d+)|\.(\d+)-(\d+))?$/.exec(String(s).trim());
    if (!m || !JF.BOOKS[m[1]]) return null;
    var c = +m[2];
    if (m[4]) return { b: m[1], c1: c, c2: c, v1: +m[4], v2: +m[5] };
    return { b: m[1], c1: c, c2: m[3] ? +m[3] : c };
  };
  JF.yearParts = function (str) { return String(str || '').split(',').map(JF.yearSeg).filter(Boolean); };
  // The three readings of a plan day: [{part, segs, ref}].
  JF.yearDay = function (plan, day) {
    if (!plan || day < plan.from || day > plan.to) return null;
    var i = JF.daysBetween(plan.from, day), line = plan.days[i];
    if (!line) return null;
    var bits = String(line).split('|');
    return { i: i, day: day, reads: JF.YEAR_PARTS.map(function (p, n) { var segs = JF.yearParts(bits[n]); return { part: p, segs: segs, ref: JF.yearRef(segs) }; }) };
  };
  JF.yearRef = function (segs) {
    return segs.map(function (s) {
      var bk = JF.BOOKS[s.b], one = bk.ch === 1, nm = s.b === 'PSA' && s.c1 === s.c2 ? 'Psalm' : bk.name;
      if (s.v1) return nm + ' ' + (one ? '' : s.c1 + ':') + s.v1 + '–' + s.v2;
      if (one) return nm;
      return nm + ' ' + s.c1 + (s.c2 > s.c1 ? '–' + s.c2 : '');
    }).join(', ');
  };
  JF.yearKind = function (r) { return r.part === 'ot' ? 'Old Testament' : r.part === 'nt' ? 'New Testament' : r.segs[0] && r.segs[0].b === 'PRO' ? 'Proverbs' : 'Psalms'; };
  // The chapter where a reading starts, in the Bible app, in the chosen version.
  JF.bibleAppLink = function (seg, ver) {
    if (!seg) return '';
    var v = JF.BIBLE_APP[ver] ? ver : 'MSG';
    return 'https://www.bible.com/bible/' + JF.BIBLE_APP[v] + '/' + seg.b + '.' + seg.c1 + '.' + v;
  };
  // The newer of two saved spots (this device's copy and the synced one). Either may be null.
  JF.newerSpot = function (a, b) { if (!a) return b || null; if (!b) return a; return (Number(b.ts) || 0) > (Number(a.ts) || 0) ? b : a; };
  JF.sameSpot = function (a, b) { return !!a && !!b && a.day === b.day && a.part === b.part && a.b === b.b && +a.c === +b.c && +a.v === +b.v; };
  // "Genesis 2:4", "Psalm 23:4", "Jude 4".
  JF.spotLabel = function (sp) {
    var bk = sp && JF.BOOKS[sp.b]; if (!bk) return '';
    return (sp.b === 'PSA' ? 'Psalm' : bk.name) + ' ' + (bk.ch === 1 ? '' : sp.c + ':') + sp.v;
  };
  // A spot at the very first verse of a reading is no spot: there is nothing to pick up.
  JF.spotAtStart = function (plan, sp) {
    var yd = sp && JF.yearDay(plan, sp.day), r = yd && yd.reads.filter(function (x) { return x.part === sp.part; })[0], g = r && r.segs[0];
    return !g || (g.b === sp.b && g.c1 === +sp.c && (g.v1 || 1) === +sp.v);
  };
  // One parent's progress. 'waiting' are the plan days before today that are not done, after the last skip.
  // 'next' is the day to read now: the first waiting day, else today (or null once the plan is over and all done).
  JF.yearOf = function (S, mid, plan, today) {
    today = today || S.today;
    var y = (plan && S.yearBy[plan.id + '|' + mid]) || { done: {}, skip: '', days: {}, spot: null };
    function got(day, part) { var x = y.done[day]; return !!(x && x[part] && x[part].length); }
    // A saved spot stops counting once that part is done.
    function live(sp) { return sp && sp.day && !got(sp.day, sp.part) ? sp : null; }
    function full(day) { return JF.YEAR_PARTS.every(function (p) { return got(day, p); }); }
    var out = { got: got, full: full, done: y.done, skip: y.skip, count: 0, total: plan ? plan.days.length : 0, waiting: [], next: null, streak: 0, readToday: !!y.days[today], spot: live(y.spot), live: live };
    if (!plan) return out;
    var start = y.skip > plan.from ? y.skip : plan.from;
    for (var i = 0; i < plan.days.length; i++) {
      var day = JF.addDays(plan.from, i);
      if (full(day)) out.count++;
      else if (day >= start && day < today) out.waiting.push(day);
    }
    out.next = out.waiting[0] || (today >= plan.from && today <= plan.to ? today : today < plan.from ? plan.from : null);
    var d = y.days[today] ? today : JF.addDays(today, -1);
    while (y.days[d]) { out.streak++; d = JF.addDays(d, -1); }
    return out;
  };

  /* ---------- log ---------- */
  function hash(str) { var h = 5381; for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  // A row that cannot be understood is kept as it came (raw), never dropped, so a full write can never erase it.
  // State building skips raw rows.
  JF.parseRow = function (r) {
    if (!r || typeof r !== 'object') return null;
    var d = r.d;
    if (typeof d === 'string') { try { d = JSON.parse(d || '{}'); } catch (e) { d = null; } }
    if (!r.id || !d || typeof d !== 'object') {
      var keep = {}; for (var k in r) keep[k] = r[k];
      return { id: r.id ? String(r.id) : 'raw-' + hash(JSON.stringify(keep)), ts: Number(r.ts) || 0, by: String(r.by || ''), k: String(r.k || ''), d: {}, raw: keep };
    }
    return { id: String(r.id), ts: Number(r.ts) || 0, by: String(r.by || ''), k: String(r.k || ''), d: d };
  };
  JF.toRow = function (e) { return e.raw ? e.raw : { id: e.id, ts: String(e.ts), by: e.by || '', k: e.k, d: JSON.stringify(e.d) }; };
  JF.sortLog = function (log) { return log.slice().sort(function (a, b) { return a.ts - b.ts || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); }); };
  // Union by id. Events never change once written, so either copy is the same.
  JF.merge = function (a, b) {
    var seen = {}, out = [];
    a.concat(b).forEach(function (e) { if (e && !seen[e.id]) { seen[e.id] = 1; out.push(e); } });
    return JF.sortLog(out);
  };

  /* ---------- levels, badges ---------- */
  JF.TITLES = ['Sprout', 'Helper', 'Apprentice', 'Home Scout', 'Ranger', 'Knight', 'Captain', 'Champion', 'Legend', 'Home Hero', 'Grand Hero', 'Mythic', 'Star Keeper', 'Sky Guardian', 'Family Legend'];
  JF.xpFor = function (lvl) { return 25 * (lvl - 1) * lvl; }; // L2 50, L3 150, L4 300, L5 500, L10 2250
  JF.level = function (xp) {
    var l = 1; while (JF.xpFor(l + 1) <= xp) l++;
    var a = JF.xpFor(l), b = JF.xpFor(l + 1);
    return { lvl: l, title: JF.TITLES[Math.min(l, JF.TITLES.length) - 1], from: a, to: b, pct: Math.max(0, Math.min(1, (xp - a) / (b - a))) };
  };
  JF.STREAK_BONUS = { 3: 5, 7: 15, 14: 30, 30: 60, 60: 100, 100: 200 };
  JF.BADGES = [
    { id: 'first', e: '🌱', t: 'First quest', h: 'Finish your first quest' },
    { id: 'q10', e: '🪴', t: '10 quests', h: 'Finish 10 quests' },
    { id: 'q50', e: '🌳', t: '50 quests', h: 'Finish 50 quests' },
    { id: 'q100', e: '🏰', t: '100 quests', h: 'Finish 100 quests' },
    { id: 's3', e: '🔥', t: '3-day streak', h: 'Do a quest 3 days in a row' },
    { id: 's7', e: '☄️', t: '7-day streak', h: 'Do a quest 7 days in a row' },
    { id: 's14', e: '🌋', t: '14-day streak', h: 'Two weeks without a break' },
    { id: 's30', e: '🌞', t: '30-day streak', h: 'A whole month in a row' },
    { id: 'early', e: '🐓', t: 'Early bird', h: 'Finish a quest before 7 am' },
    { id: 'bounty', e: '🎯', t: 'Bounty hunter', h: 'Grab a bounty quest first' },
    { id: 'shop', e: '🛍️', t: 'First treat', h: 'Buy something in the shop' },
    { id: 'saver', e: '🐷', t: 'Saver', h: 'Reach a savings goal' },
    { id: 'l5', e: '🛡️', t: 'Level 5', h: 'Reach level 5' },
    { id: 'l10', e: '👑', t: 'Level 10', h: 'Reach level 10' },
    { id: 'b7', e: '📖', t: '7 Bible days', h: 'Bible time 7 days in a row' },
    { id: 'b14', e: '🕊️', t: '14 Bible days', h: 'Bible time 14 days in a row' },
    { id: 'b31', e: '🌟', t: 'All 31 days', h: 'Finish every day of the December plan' },
    { id: 'mark31', e: '👣', t: 'Walked with Jesus', h: 'Finish every day of the January plan' }
  ];

  /* ---------- quests ---------- */
  JF.repLabel = function (rep) {
    if (!rep || rep === 'daily') return 'Every day';
    if (rep === 'once') return 'One time';
    var m = /^week:(.*)$/.exec(rep); if (!m) return rep;
    var ds = m[1].split(',').map(Number).sort();
    if (ds.join() === '1,2,3,4,5') return 'School days';
    if (ds.join() === '6,7') return 'Weekends';
    var n = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return ds.map(function (x) { return n[x]; }).join(', ');
  };
  JF.repOn = function (rep, day) {
    if (!rep || rep === 'daily' || rep === 'once') return true;
    var m = /^week:(.*)$/.exec(rep); if (!m) return false;
    return m[1].split(',').map(Number).indexOf(JF.isoDow(day)) >= 0;
  };
  // Duty: part of the family, gives stars. Job: pays money (c coins) plus a flat JOB_STARS.
  JF.JOB_STARS = 5; JF.DUTY_STARS = 5;
  JF.questKind = function (q) {
    q = q || {};
    if (q.kind === 'duty' || q.kind === 'job') return q.kind;
    return q.who === 'any' || q.rep === 'once' ? 'job' : 'duty';
  };
  // "First one to do it" only exists for jobs. A duty with who 'any' counts per kid, like 'all'.
  JF.isBounty = function (q) { return !!q && q.who === 'any' && JF.questKind(q) === 'job'; };
  JF.doneKind = function (S, e) { return e.d.kind === 'duty' || e.d.kind === 'job' ? e.d.kind : JF.questKind(S.recs.quest[e.d.q]); };
  JF.doneStars = function (kind, c) { return kind === 'job' ? JF.JOB_STARS : (Number(c) || JF.DUTY_STARS); };
  // When a quest can be tapped, in Jakarta hours. Morning 04:00-12:00, day 04:00-24:00, evening 17:00-24:00.
  JF.WINDOWS = { morning: [4, 12], day: [4, 24], evening: [17, 24] };
  JF.questOpen = function (q, now) {
    var w = JF.WINDOWS[JF.part(q && q.part)], h = JF.zone(now == null ? Date.now() : now).h;
    var st = h < w[0] ? 'early' : h >= w[1] ? 'late' : 'open';
    return { open: st === 'open', state: st, opens: w[0], closes: w[1] };
  };
  JF.hourLabel = function (h) { h = h % 24; return h === 0 ? '12 am' : h === 12 ? '12 pm' : h < 12 ? h + ' am' : (h - 12) + ' pm'; };
  JF.assigned = function (q, m) {
    var w = q.who || 'all';
    if (w === 'any') return m.role === 'kid';
    if (w === 'all') return m.role === 'kid';
    return String(w).split(',').indexOf(m.id) >= 0;
  };

  /* ---------- school holiday ---------- */
  JF.holiday = function (S, day) { var a = S.set.holFrom, b = S.set.holTo; return !!(a && b && day >= a && day <= b); };
  // school: 1 or 0 decides. Otherwise a quest on Mon-Fri or Sun-Thu and an event every Mon-Fri are for school.
  JF.isSchool = function (x) {
    if (!x) return false;
    if (x.school === 1 || x.school === '1') return true;
    if (x.school === 0 || x.school === '0') return false;
    var m = /^(week|weekly):(.*)$/.exec(x.rep || ''); if (!m) return false;
    var ds = m[2].split(',').map(Number).sort().join();
    return ds === '1,2,3,4,5' || (m[1] === 'week' && ds === '1,2,3,4,7');
  };

  /* ---------- build state ---------- */
  JF.build = function (log, today) {
    today = today || JF.dayOf();
    var S = { recs: {}, dones: [], buys: [], bonuses: [], cash: [], jars: [], bibles: [], years: [], revs: {}, gives: {}, talk: {}, today: today };
    var revs = {}; // every review of one event, oldest first
    ['member', 'quest', 'reward', 'ev', 'item', 'fgoal', 'goal', 'pray', 'set', 'little'].forEach(function (t) { S.recs[t] = {}; });
    var recTs = {};
    JF.sortLog(log).forEach(function (e) {
      if (e.raw) return;
      var d = e.d;
      if (e.k === 'rec') {
        if (!d.t || !d.id) return;
        if (!S.recs[d.t]) S.recs[d.t] = {};
        var key = d.t + '|' + d.id;
        if (recTs[key] !== undefined && recTs[key] > e.ts) return;
        recTs[key] = e.ts;
        var o = {}; for (var k in d) o[k] = d[k]; o._ts = e.ts; o._by = e.by;
        S.recs[d.t][d.id] = o;
      } else if (e.k === 'done') S.dones.push(e);
      else if (e.k === 'rev') { (revs[d.e] || (revs[d.e] = [])).push(e); S.revs[d.e] = e; } // latest review wins (log is sorted)
      else if (e.k === 'bonus') S.bonuses.push(e);
      else if (e.k === 'buy') S.buys.push(e);
      else if (e.k === 'give') S.gives[d.e] = e;
      else if (e.k === 'cash') S.cash.push(e);
      else if (e.k === 'jar') S.jars.push(e);
      else if (e.k === 'bible') S.bibles.push(e);
      else if (e.k === 'year' && d.plan && d.m) S.years.push(e);
      else if (e.k === 'talk' && d.day && d.m) {
        var tk = S.talk[d.day] || (S.talk[d.day] = { by: {}, replies: {} });
        if (d.to) (tk.replies[d.to] || (tk.replies[d.to] = [])).push(e); else tk.by[d.m] = e;
      }
    });
    function live(t) { var o = S.recs[t], a = []; for (var id in o) if (!o[id].del) a.push(o[id]); return a; }
    S.members = live('member').sort(function (a, b) { return (a.role === b.role ? 0 : a.role === 'parent' ? -1 : 1) || (a.ord || 0) - (b.ord || 0) || String(a.bday || '').localeCompare(String(b.bday || '')); });
    S.kids = S.members.filter(function (m) { return m.role === 'kid'; });
    S.parents = S.members.filter(function (m) { return m.role === 'parent'; });
    S.quests = live('quest');
    S.rewards = live('reward').sort(function (a, b) { return (a.c || 0) - (b.c || 0); });
    S.events = live('ev');
    S.items = live('item');
    S.fgoals = live('fgoal');
    S.goals = live('goal');
    S.prayers = live('pray').sort(function (a, b) { return b._ts - a._ts; });
    S.set = S.recs.set.main || {};
    S.coinRp = Number(S.set.coinRp) || 100;
    S.econFrom = Number(S.set.econFrom) || 0;
    S.econ = S.econFrom > 0;
    S.split = JF.jarSplit(S.set);
    S.littles = live('little');
    S.byId = {}; S.members.forEach(function (m) { S.byId[m.id] = m; });
    for (var mid in S.recs.member) if (!S.byId[mid]) S.byId[mid] = S.recs.member[mid];

    // A kid's own undo only counts for one minute. A later "Undone" is ignored, so it never hides a parent's review.
    function review(e) {
      var list = revs[e.id] || [];
      for (var i = list.length - 1; i >= 0; i--) {
        var r = list[i];
        if (!(!r.d.ok && r.d.why === 'Undone' && r.ts - e.ts > JF.UNDO_MS + 5000)) return r;
      }
      return null;
    }
    // Duties count at once. A paid job marked by a kid (need) waits for a parent's OK.
    // A review with ok 0 (a parent's "Not yet", or a kid's undo) takes it away again.
    S.dones.forEach(function (e) {
      var r = review(e);
      e.st = r ? (r.d.ok ? 'ok' : 'no') : e.d.need ? 'wait' : 'ok';
      e.why = r && r.d.why || '';
      e.undone = !!(r && !r.d.ok && r.d.why === 'Undone');
    });
    S.buys.forEach(function (e) {
      var r = S.revs[e.id];
      e.st = r && !r.d.ok ? 'refunded' : S.gives[e.id] ? 'given' : 'waiting';
    });
    // The same quest done twice for the same slot (two devices, a double tap, two kids grabbing a bounty):
    // only the earliest counts, the rest are marked lost. Rejected ones do not hold the slot.
    var slot = {};
    S.dones.forEach(function (e) {
      if (e.st === 'no') return;
      var q = S.recs.quest[e.d.q], any = JF.isBounty(q), once = q && q.rep === 'once';
      var key = e.d.q + '|' + (once ? '' : e.d.day) + '|' + (any ? '' : e.d.m);
      if (slot[key]) e.st = 'lost'; else slot[key] = e.id;
    });
    // Bible time: one star per thing per day (the earliest tap counts). Undone taps do not count. The newest note wins.
    // A kid can undo read or pray only BIBLE_UNDOS times per day; later undos do not count.
    S.bibleBy = {}; S.bibleUndos = {};
    S.bibles.forEach(function (e) {
      var r = review(e); e.undone = !!(r && !r.d.ok); e.lost = false;
      var what = e.d.what, key = (e.d.plan || 'dec2026') + '|' + e.d.m + '|' + e.d.day;
      if (e.undone && (what === 'read' || what === 'pray')) {
        var uk = key + '|' + what;
        if ((S.bibleUndos[uk] || 0) >= JF.BIBLE_UNDOS) e.undone = false; else S.bibleUndos[uk] = (S.bibleUndos[uk] || 0) + 1;
      }
      if (e.undone) return;
      var b = S.bibleBy[key] || (S.bibleBy[key] = {});
      if (what === 'read' || what === 'pray') { if (b[what]) e.lost = true; else b[what] = e; }
      else if (what === 'note') b.note = e;
    });
    // Yearly reading: a reading is done while one of its taps is not taken back. The newest skip wins.
    S.yearBy = {};
    S.years.forEach(function (e) {
      var d = e.d, y = S.yearBy[d.plan + '|' + d.m] || (S.yearBy[d.plan + '|' + d.m] = { done: {}, skip: '', days: {}, spot: null });
      if (d.spot) { if (d.day && d.b && d.c && d.v && JF.YEAR_PARTS.indexOf(d.part) >= 0) y.spot = { day: d.day, part: d.part, b: d.b, c: +d.c, v: +d.v, ts: e.ts }; return; }
      if (d.skip) { if (String(d.skip) > y.skip) y.skip = String(d.skip); return; }
      if (!d.day || JF.YEAR_PARTS.indexOf(d.part) < 0) return;
      var r = S.revs[e.id]; if (r && !r.d.ok) return;
      var x = y.done[d.day] || (y.done[d.day] = {});
      if (!x[d.part]) x[d.part] = [];
      x[d.part].push(e); y.days[JF.dayOf(e.ts)] = 1;
    });
    S.toGive = S.buys.filter(function (e) { return e.st === 'waiting'; });

    // per kid stats
    S.stats = {};
    S.members.forEach(function (m) { S.stats[m.id] = JF.stats(S, m.id); });
    return S;
  };

  JF.stats = function (S, mid) {
    // Events before the cutover are legacy coins. Without a cutover everything is legacy, so the old math is unchanged.
    var cut = S.econ ? S.econFrom : Infinity, cutDay = S.econ ? JF.dayOf(cut) : '9999-12-31';
    var ok = S.dones.filter(function (e) { return e.d.m === mid && e.st === 'ok'; });
    var earned = 0, xp = 0, stars = 0, money = 0;
    ok.forEach(function (e) {
      var c = Number(e.d.c) || 0;
      if (e.ts < cut) { earned += c; xp += c; return; }
      var k = JF.doneKind(S, e), s = JF.doneStars(k, c);
      stars += s; xp += s; if (k === 'job') money += c;
    });
    var jarIn = { give: 0, save: 0, spend: 0 }, jarOut = { give: 0, save: 0, spend: 0 };
    var bonus = 0, plusBonus = 0;
    S.bonuses.forEach(function (e) {
      if (e.d.m !== mid) return;
      var c = Number(e.d.c) || 0;
      if (e.ts < cut) { bonus += c; if (c > 0) { plusBonus += c; xp += c; } }
      else if (e.d.cur === 'money') { if (jarIn[e.d.jar] != null) jarIn[e.d.jar] += c; else money += c; }
      else { stars += c; if (c > 0) xp += c; }
    });
    // Bible time (a day counts when the kid read or prayed that plan day, even if it was caught up later)
    var bibleC = 0, legBible = 0, bdays = {};
    for (var bk in S.bibleBy) {
      var bp = bk.split('|'); if (bp[1] !== mid) continue;
      var bpl = JF.plan(bp[0]);
      if (bpl && (bp[2] < bpl.from || bp[2] > bpl.to)) continue; // only days of the plan count
      if (bp[2] > S.today) continue; // a day that has not come yet never counts
      var bb = S.bibleBy[bk];
      ['read', 'pray'].forEach(function (w) {
        if (!bb[w]) return;
        var c = JF.BIBLE_COINS[w]; bibleC += c; xp += c; bdays[bp[2]] = 1;
        if (bb[w].ts < cut) legBible += c; else stars += c;
      });
    }
    var blist = Object.keys(bdays).sort(), bbest = 0, brun = 0, bprev = null;
    blist.forEach(function (d) { brun = bprev && JF.daysBetween(bprev, d) === 1 ? brun + 1 : 1; if (brun > bbest) bbest = brun; bprev = d; });
    var bcur = 0, bstart = bdays[S.today] ? S.today : bdays[JF.addDays(S.today, -1)] ? JF.addDays(S.today, -1) : null;
    if (bstart) { var bd0 = bstart; while (bdays[bd0]) { bcur++; bd0 = JF.addDays(bd0, -1); } }
    var spent = 0, starSpent = 0;
    S.buys.forEach(function (e) {
      if (e.d.m !== mid || e.st === 'refunded') return;
      var c = Number(e.d.c) || 0;
      if (e.ts < cut) spent += c; else starSpent += c;
    });
    var paid = 0, paidRp = 0;
    S.cash.forEach(function (e) {
      if (e.d.m !== mid) return;
      var c = Number(e.d.c) || 0; paidRp += Number(e.d.rp) || 0;
      if (e.ts < cut) paid += c; else jarOut[jarOut[e.d.jar] != null ? e.d.jar : 'spend'] += c;
    });
    var divided = 0;
    S.jars.forEach(function (e) {
      if (e.d.m !== mid || e.ts < cut) return;
      ['give', 'save', 'spend'].forEach(function (j) { var c = Math.max(0, Math.round(Number(e.d[j]) || 0)); jarIn[j] += c; divided += c; });
    });
    // streaks from days with at least one quest done; bonus days before the cutover day are legacy coins
    var days = {}; ok.forEach(function (e) { days[e.d.day] = 1; });
    var list = Object.keys(days).sort();
    var streakBonus = 0, legStreak = 0, best = 0, run = 0, prev = null, hits = [];
    list.forEach(function (d) {
      run = prev && JF.daysBetween(prev, d) === 1 ? run + 1 : 1;
      var sb = JF.STREAK_BONUS[run];
      if (sb) { streakBonus += sb; xp += sb; hits.push({ day: d, n: run, c: sb }); if (d < cutDay) legStreak += sb; else stars += sb; }
      if (run > best) best = run;
      prev = d;
    });
    var cur = 0;
    var t = S.today, y = JF.addDays(t, -1);
    var start = days[t] ? t : days[y] ? y : null;
    if (start) { var d0 = start; while (days[d0]) { cur++; d0 = JF.addDays(d0, -1); } }
    var legacy = earned + legBible + bonus + legStreak - spent - paid;
    var jars = JF.jarBalance(legacy + money - divided, jarIn, jarOut);
    var coins = S.econ ? jars.total : legacy;
    if (!S.econ) stars = coins;
    var lv = JF.level(xp);
    var early = ok.some(function (e) { var h = JF.hourOf(e.ts); return h >= 3 && h < 7; });
    var bounty = ok.some(function (e) { return JF.isBounty(S.recs.quest[e.d.q]); });
    function allDays(id) {
      var p = JF.plan(id);
      return !!p && p.days.every(function (d) { var b = S.bibleBy[id + '|' + mid + '|' + d.day]; return d.day <= S.today && !!(b && (b.read || b.pray)); });
    }
    var rp = coins * S.coinRp, goalHave = (S.econ ? jars.save : coins) * S.coinRp;
    var goals = JF.goalFill(S.goals.filter(function (g) { return g.m === mid && !g.reached; }), goalHave);
    var goal = goals.length ? goals[0].g : null;
    var badges = {
      first: ok.length >= 1, q10: ok.length >= 10, q50: ok.length >= 50, q100: ok.length >= 100,
      s3: best >= 3, s7: best >= 7, s14: best >= 14, s30: best >= 30, early: early, bounty: bounty,
      shop: S.buys.some(function (e) { return e.d.m === mid && e.st !== 'refunded'; }),
      saver: goals.some(function (x) { return x.done; }) || S.goals.some(function (g) { return g.m === mid && g.reached; }),
      l5: lv.lvl >= 5, l10: lv.lvl >= 10,
      b7: bbest >= 7, b14: bbest >= 14, b31: allDays('dec2026'), mark31: allDays('jan2027')
    };
    return {
      done: ok.length, earned: earned, bibleCoins: bibleC, bibleDays: blist.length, bibleStreak: bcur, bibleBest: bbest, xp: xp, coins: coins, rp: rp, spent: spent, paid: paid, paidRp: paidRp,
      legacy: legacy, stars: S.econ ? stars - starSpent : stars, starSpent: starSpent, jars: jars, goalHave: goalHave,
      streak: cur, doneToday: !!days[t], best: best, streakBonus: streakBonus, hits: hits, lv: lv, badges: badges, goal: goal, goals: goals,
      nextBonus: (function () { for (var k in JF.STREAK_BONUS) if (+k > cur) return { at: +k, c: JF.STREAK_BONUS[k] }; return null; })()
    };
  };

  /* ---------- savings goals ---------- */
  // A kid's goals in order (ord, then when set). The Save money fills the first goal, what is left goes on to the next.
  JF.goalOrder = function (a, b) { return (Number(a.ord) || 0) - (Number(b.ord) || 0) || (a._ts || 0) - (b._ts || 0); };
  JF.goalFill = function (goals, pot) {
    var left = Math.max(0, Number(pot) || 0);
    return goals.slice().sort(JF.goalOrder).map(function (g) {
      var need = Math.max(1, Number(g.rp) || 0), have = Math.min(left, need);
      left -= have;
      return { g: g, have: have, need: need, pct: have / need, done: have >= need };
    });
  };
  JF.GOAL_MAX = 5;

  /* ---------- jars ---------- */
  // Money in coins per jar. A jar can never be negative: a shortfall (a job sent back after dividing, for example)
  // is taken from Unsorted, then Spend, then Save, then Give.
  JF.jarBalance = function (unsorted, jarIn, jarOut) {
    var o = { unsorted: unsorted, spend: jarIn.spend - jarOut.spend, save: jarIn.save - jarOut.save, give: jarIn.give - jarOut.give };
    var order = ['unsorted', 'spend', 'save', 'give'], debt = 0;
    order.forEach(function (k) { if (o[k] < 0) { debt -= o[k]; o[k] = 0; } });
    order.forEach(function (k) { var x = Math.min(o[k], debt); o[k] -= x; debt -= x; });
    o.total = o.unsorted + o.give + o.save + o.spend;
    return o;
  };
  function num(v, def) { return v == null || v === '' || isNaN(+v) ? def : +v; }
  // Default split in percent. Give is always at least 10.
  JF.jarSplit = function (set) {
    set = set || {};
    var g = Math.round(Math.max(10, Math.min(100, num(set.jarGive, 10))));
    var s = Math.round(Math.max(0, Math.min(100 - g, num(set.jarSave, 30))));
    return { give: g, save: s, spend: 100 - g - s };
  };
  JF.giveMin = function (m) { return Math.ceil(Math.max(0, m) * 0.1); };
  // Divides m coins by a split: Give rounded up (at least 10%), Save rounded down, the rest into Spend.
  JF.splitMoney = function (m, split) {
    m = Math.max(0, Math.floor(Number(m) || 0)); split = split || JF.jarSplit({});
    var give = Math.min(m, Math.max(JF.giveMin(m), Math.ceil(m * split.give / 100)));
    var save = Math.min(m - give, Math.floor(m * split.save / 100));
    return { give: give, save: save, spend: m - give - save };
  };
  // '' when a division is fine, otherwise why not.
  JF.jarCheck = function (m, p) {
    var ks = ['give', 'save', 'spend'];
    if (!p || ks.some(function (k) { return !(Number(p[k]) >= 0) || Math.floor(p[k]) !== Number(p[k]); })) return 'Each jar needs a whole amount, zero or more.';
    if (p.give + p.save + p.spend !== m) return 'The jars must add up to all the money.';
    if (p.give < JF.giveMin(m)) return 'Give needs at least 10%.';
    return '';
  };
  JF.JAR_NAMES = { give: 'Give', save: 'Save', spend: 'Spend' };
  // '' when a parent can take c coins out of a jar, otherwise why not.
  JF.cashCheck = function (st, jar, c, coinRp) {
    if (!st || !st.jars || JF.JAR_NAMES[jar] == null) return 'Pick a jar first.';
    c = Number(c);
    if (!(c > 0) || Math.floor(c) !== c) return 'Type how much to give out.';
    if (c > st.jars[jar]) return 'The ' + JF.JAR_NAMES[jar] + ' jar only has ' + JF.rp(st.jars[jar] * (coinRp || 100)) + '.';
    return '';
  };
  JF.littlesOf = function (S, mid) { return S.littles.filter(function (l) { return l.m === mid; }).sort(function (a, b) { return a._ts - b._ts; }); };
  JF.LITTLE_DO = [['fed', '🍼', 'Fed'], ['hug', '🤗', 'Hugged'], ['bed', '🛏️', 'Tucked in']];

  // Quests for one member on one day, with status.
  JF.questsFor = function (S, m, day) {
    day = day || S.today;
    var out = [];
    S.quests.forEach(function (q) {
      if (q.on === 0 || q.on === '0' || q.on === false) return;
      if (!JF.assigned(q, m)) return;
      if (!JF.repOn(q.rep, day)) return;
      if (JF.holiday(S, day) && JF.isSchool(q)) return;
      if (q.from && day < q.from) return;
      if (JF.askKind(q) === 'little' && !JF.littlesOf(S, m.id).length) return; // only for kids who have little ones
      var any = JF.isBounty(q), mine, taken = null;
      if (q.rep === 'once') {
        mine = S.dones.filter(function (e) { return e.d.q === q.id && (any || e.d.m === m.id) && e.st !== 'no' && e.st !== 'lost'; });
        if (any && mine.length && mine[0].d.m !== m.id) taken = mine[0];
        var okd = mine.filter(function (e) { return e.st === 'ok'; });
        if (okd.length && okd[okd.length - 1].d.day !== day) return; // finished on an earlier day
      } else {
        mine = S.dones.filter(function (e) { return e.d.q === q.id && e.d.day === day && (any || e.d.m === m.id) && e.st !== 'no' && e.st !== 'lost'; });
        if (any && mine.length && mine[0].d.m !== m.id) taken = mine[0];
      }
      var rej = S.dones.filter(function (e) { return e.d.q === q.id && e.d.m === m.id && e.st === 'no' && (q.rep === 'once' || e.d.day === day); });
      var last = mine.length ? mine[mine.length - 1] : null;
      out.push({ q: q, st: taken ? 'taken' : last ? last.st : 'todo', ev: last, taken: taken, rej: rej.length ? rej[rej.length - 1] : null });
    });
    var order = { morning: 0, day: 1, evening: 2 };
    out.sort(function (a, b) { return order[JF.part(a.q.part)] - order[JF.part(b.q.part)] || (a.q.ord || 0) - (b.q.ord || 0) || String(a.q.title).localeCompare(String(b.q.title)); });
    return out;
  };

  // The quests of one day, sorted for the kid screen: three main duties per part, then extras, and the paid jobs.
  // 'main: 1' is always shown, 'main: 0' goes to extra. What is already done (or was sent back) never drops out.
  JF.dayPlan = function (S, m, day) {
    var list = JF.questsFor(S, m, day), out = { morning: [], day: [], evening: [], extra: [], jobs: [] };
    var duties = list.filter(function (x) { if (JF.questKind(x.q) !== 'job') return true; out.jobs.push(x); return false; });
    JF.PARTS.forEach(function (p) {
      var mine = duties.filter(function (x) { return JF.part(x.q.part) === p; });
      function main(x) { return x.q.main === 0 || x.q.main === '0' ? 0 : x.q.main === 1 || x.q.main === '1' ? 1 : null; }
      function kept(x) { return x.st !== 'todo' || !!x.rej; }
      var room = 3 - mine.filter(function (x) { return main(x) === 1 || (main(x) === null && kept(x)); }).length;
      mine.forEach(function (x) {
        var k = main(x);
        if (k === 1 || (k === null && (kept(x) || room-- > 0))) out[p].push(x); else out.extra.push(x);
      });
    });
    return out;
  };
  // The main quests still to do and open now, sent back ones first, then this part of the day, then the other open ones.
  // 'opens' is the hour the next closed ones open (or null), 'later' how many open then.
  JF.nextUp = function (plan, now) {
    now = now == null ? Date.now() : now;
    var h = JF.zone(now).h, part = h < 12 ? 'morning' : h < 17 ? 'day' : 'evening';
    var list = [], opens = null, later = 0;
    JF.PARTS.forEach(function (p) {
      plan[p].forEach(function (x) {
        if (x.st !== 'todo') return;
        var w = JF.questOpen(x.q, now);
        if (w.open) list.push(x);
        else if (w.state === 'early') {
          if (opens === null || w.opens < opens) { opens = w.opens; later = 1; } else if (w.opens === opens) later++;
        }
      });
    });
    function rank(x) { return x.rej && x.rej.why !== 'Undone' ? 0 : JF.part(x.q.part) === part ? 1 : 2; }
    list = list.map(function (x, i) { return [rank(x), i, x]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (a) { return a[2]; });
    return { list: list, opens: opens, later: later, part: part };
  };
  // Paid jobs waiting for a parent, from any day, oldest first.
  JF.jobsWaiting = function (S) {
    return S.dones.filter(function (e) { var m = S.byId[e.d.m]; return e.st === 'wait' && m && !m.del; }).sort(function (a, b) { return a.ts - b.ts; });
  };
  // Family time answers: days in a row, ending today or yesterday, on which at least two shared.
  JF.talkStreak = function (S) {
    function two(d) { var t = S.talk[d]; return !!t && Object.keys(t.by).length >= 2; }
    var d = two(S.today) ? S.today : JF.addDays(S.today, -1), n = 0;
    while (two(d)) { n++; d = JF.addDays(d, -1); }
    return n;
  };

  // Family co-op goal progress. With the money system: stars all kids earned from quests and Bible time since the goal started.
  // Without it: coins from quests, as before.
  JF.fgoalProgress = function (S, g) {
    var n = 0;
    S.dones.forEach(function (e) {
      if (e.st !== 'ok' || (g.from && e.d.day < g.from)) return;
      n += !S.econ || e.ts < S.econFrom ? Number(e.d.c) || 0 : JF.doneStars(JF.doneKind(S, e), e.d.c);
    });
    if (S.econ) {
      for (var k in S.bibleBy) {
        var p = k.split('|'), b = S.bibleBy[k];
        if ((g.from && p[2] < g.from) || p[2] > S.today) continue;
        if (b.read) n += JF.BIBLE_COINS.read;
        if (b.pray) n += JF.BIBLE_COINS.pray;
      }
    }
    return { n: n, pct: Math.min(1, n / Math.max(1, Number(g.target) || 1)) };
  };

  /* ---------- agenda ---------- */
  JF.occursOn = function (ev, day) {
    var rep = ev.rep || 'none';
    if (ev.until && day > ev.until) return false;
    if (ev.skip && String(ev.skip).split(',').indexOf(day) >= 0) return false;
    if (rep === 'none') return ev.day === day; // end is a time of day, not a date
    if (ev.day && day < ev.day) return false;
    if (rep === 'daily') return true;
    if (rep === 'yearly') return String(ev.day).slice(5) === day.slice(5);
    if (rep === 'monthly') return String(ev.day).slice(8) === day.slice(8);
    var m = /^weekly:(.*)$/.exec(rep);
    if (m) return m[1].split(',').map(Number).indexOf(JF.isoDow(day)) >= 0;
    return false;
  };
  // occursOn, but school events do not happen in the school holiday.
  JF.happens = function (S, ev, day) { return JF.occursOn(ev, day) && !(JF.holiday(S, day) && (ev.rep || 'none') !== 'none' && JF.isSchool(ev)); };
  JF.agenda = function (S, from, n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var day = JF.addDays(from, i), items = [];
      S.events.forEach(function (ev) { if (JF.happens(S, ev, day)) items.push({ ev: ev, day: day }); });
      S.members.forEach(function (m) {
        if (m.bday && JF.bdayIn(m.bday, +day.slice(0, 4)) === day) {
          var age = +day.slice(0, 4) - +String(m.bday).slice(0, 4);
          items.push({ bday: m, day: day, age: age });
        }
      });
      items.sort(function (a, b) { return (a.bday ? '' : (a.ev.time || '99')).localeCompare(b.bday ? '' : (b.ev.time || '99')); });
      out.push({ day: day, items: items });
    }
    return out;
  };
  JF.nextBirthdays = function (S, from) {
    return S.members.filter(function (m) { return m.bday; }).map(function (m) {
      var y = +from.slice(0, 4), d = JF.bdayIn(m.bday, y);
      if (d < from) d = JF.bdayIn(m.bday, y + 1);
      return { m: m, day: d, inDays: JF.daysBetween(from, d), age: +d.slice(0, 4) - +String(m.bday).slice(0, 4) };
    }).sort(function (a, b) { return a.inDays - b.inDays; });
  };

  /* ---------- money ---------- */
  JF.rp = function (n) {
    n = Math.round(Number(n) || 0);
    var s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (n < 0 ? '-' : '') + 'Rp\u00a0' + s;
  };

  /* ---------- bible and prayer helpers ---------- */
  JF.bibleOf = function (S, mid, day, plan) {
    var p = plan || (JF.planFor(day) || {}).id || 'dec2026';
    return S.bibleBy[p + '|' + mid + '|' + day] || {};
  };
  // One open request from the prayer wall for the day. It changes every day.
  JF.prayFor = function (S, day) {
    var open = S.prayers.filter(function (p) { return !p.ans; });
    if (!open.length) return null;
    open = open.slice().sort(function (a, b) { return String(a.id) < String(b.id) ? -1 : 1; });
    return open[JF.daysBetween('2026-01-01', day) % open.length];
  };
  // Some quests ask something after they are done: a thank-you pick or "who did you help".
  JF.askKind = function (q) {
    if (q.ask === 'thanks' || q.ask === 'help' || q.ask === 'little') return q.ask;
    if (q.id === 'qlittle') return 'little';
    if (q.ask === 'none') return '';
    var t = String(q.title || '');
    return /pray before bed/i.test(t) ? 'thanks' : /help someone/i.test(t) ? 'help' : '';
  };
  JF.THANKS = [['family', '👨‍👩‍👧‍👦', 'family'], ['food', '🍚', 'food'], ['school', '🏫', 'school'], ['friends', '🧑‍🤝‍🧑', 'friends'], ['church', '⛪', 'church'], ['cat', '🐱', 'our cat']];
  // The starter quest for helping someone. New families get it from the seed, older families get it once from a parent's phone.
  JF.helpQuest = function (ord) { return { id: 'qhelp', title: 'Help someone today', emoji: '🤝', c: 10, kind: 'duty', who: 'all', rep: 'daily', part: 'day', on: 1, ord: ord || 0, ask: 'help' }; };
  // Taking care of the kids' own plush "little ones". Always per kid, never a bounty.
  JF.littleQuest = function (ord) { return { id: 'qlittle', title: 'Take care of my little ones', emoji: '🧸', c: 5, kind: 'duty', who: 'all', rep: 'daily', part: 'morning', on: 1, ord: ord || 0, ask: 'little' }; };
  // A kid's own text for a thank-you or a note, kept short and plain.
  JF.clean = function (t, n) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, n || 200); };

  /* ---------- pin ---------- */
  JF.pinOk = function (pin) { return /^\d{4}$/.test(String(pin)); };

  if (typeof module !== 'undefined' && module.exports) module.exports = JF; else root.JF = JF;
})(this);
