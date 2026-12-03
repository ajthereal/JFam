// Run: node tests/core.test.js
const JF = require('../js/core.js');
const Seed = require('../js/seed.js');
let fails = 0;
function ok(c, m) { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); }
JF.setPlan(require('../js/plan-dec2026.js')); // the demo keeps its Bible days inside the plan
const rows = Seed.demo(JF);
const log = rows.map(JF.parseRow);
ok(log.every(Boolean), 'demo rows parse');
const S = JF.build(log);
ok(S.members.length === 4 && S.kids.length === 2, '4 members, 2 kids');
const leo = S.stats.leo, mia = S.stats.mia;
ok(leo.streak === 6, 'Leo streak 6 (5 past days + today) got ' + leo.streak);
ok(leo.hits.length === 1 && leo.hits[0].n === 3, 'Leo got the 3-day streak bonus');
ok(S.dones.every(e => e.st !== 'wait'), 'nothing waits for a parent any more');
ok(S.dones.filter(e => e.st === 'no').length === 1, 'one quest was marked not yet by a parent');
ok(S.toGive.length === 1, 'one reward to hand over');
// coins: 5 days * 15 + today 10 + help 10 + bible 4 days * 10 + 5 + bonus 60 + streak 5 - 80 ice cream
ok(leo.coins === 75 + 10 + 10 + leo.bibleCoins + 60 + 5 - 80, 'Leo coins ' + leo.coins);
// 20 for two tidy days + 5 pray + 15 bible + 20 bonus; today's bed quest was marked not yet
ok(mia.coins === 20 + 5 + mia.bibleCoins + 20, 'Mia coins ' + mia.coins);
const ql = JF.questsFor(S, S.byId.leo, S.today);
ok(ql.some(x => x.q.id === 'q1' && x.st === 'ok'), 'bed made shows approved');
ok(ql.some(x => x.q.id === 'q3' && x.st === 'ok'), 'feed cat counts at once');
const qm = JF.questsFor(S, S.byId.mia, S.today);
ok(qm.some(x => x.q.id === 'q3' && x.st === 'taken'), 'bounty taken by Leo shows as taken for Mia');
ok(qm.some(x => x.q.id === 'q13'), 'youngest gets bedtime quest');
ok(!ql.some(x => x.q.id === 'q13'), 'eldest does not get bedtime quest');
ok(ql.some(x => x.q.id === 'qhelp'), 'starter quest Help someone today');
ok(qm.find(x => x.q.id === 'q1').st === 'todo' && qm.find(x => x.q.id === 'q1').rej, 'not yet puts the quest back to do, with the parent note');
// merge is a union and idempotent
const m2 = JF.merge(log, log.slice(0, 10));
ok(m2.length === log.length, 'merge dedupes');
// reject then redo
const e = S.dones.find(x => x.d.m === 'leo' && x.d.q === 'q3');
const log2 = log.concat([{ id: 'x1', ts: Date.now() + 5, by: 'dad', k: 'rev', d: { e: e.id, ok: 0, why: 'Not finished yet' } }]);
const S2 = JF.build(log2);
const l2 = JF.questsFor(S2, S2.byId[e.d.m], S2.today);
ok(l2.some(x => x.q.id === e.d.q && x.st === 'todo' && x.rej), 'rejected quest can be done again');
// agenda
const ag = JF.agenda(S, S.today, 7);
ok(ag.length === 7, 'agenda 7 days');
const wk = ag.find(d => JF.isoDow(d.day) === 3);
ok(wk.items.some(i => i.ev && i.ev.id === 'v2'), 'weekly Wednesday swim shows on Wednesday');
const bd = JF.nextBirthdays(S, S.today);
ok(bd[0].m.id === 'mia' && bd[0].inDays === 9, 'Mia birthday in 9 days');
ok(JF.occursOn({ day: '2026-01-01', rep: 'weekly:1', skip: '2026-11-30' }, '2026-11-30') === false, 'skip a repeating day');
ok(JF.rp(450000) === 'Rp 450.000', 'rupiah format');
ok(JF.level(0).lvl === 1 && JF.level(50).lvl === 2 && JF.level(2250).lvl === 10, 'levels');
// once quest finished on an earlier day disappears
const t = JF.dayOf(), y = JF.addDays(t, -1);
const L = [
  { id: 'a', ts: 1, by: '', k: 'rec', d: { t: 'member', id: 'k', name: 'K', role: 'kid' } },
  { id: 'b', ts: 2, by: '', k: 'rec', d: { t: 'quest', id: 'o', title: 'Once', c: 30, who: 'any', rep: 'once' } },
  { id: 'c', ts: 3, by: 'k', k: 'done', d: { q: 'o', m: 'k', day: y, c: 30 } },
  { id: 'd', ts: 4, by: 'p', k: 'rev', d: { e: 'c', ok: 1 } }
];
ok(JF.questsFor(JF.build(L), { id: 'k', role: 'kid' }, t).length === 0, 'one-time quest gone the day after');

/* ---------- more checks: fixed today, injected timestamps, no real clock ---------- */
const TODAY = '2026-12-03';
const T0 = Date.UTC(2026, 11, 3, 0, 0, 0); // 07:00 in Jakarta on TODAY
const H = 36e5;
let n = 0;
const ev = (k, d, ts, by) => ({ id: 'z' + (++n), ts: ts == null ? T0 + n : ts, by: by || '', k, d });
const rec = (t, o, ts) => ev('rec', Object.assign({ t }, o), ts);
const kid = (id, extra) => rec('member', Object.assign({ id, name: id, role: 'kid' }, extra || {}));
const par = (id) => rec('member', { id, name: id, role: 'parent' });
const quest = (id, o) => rec('quest', Object.assign({ id, title: id, c: 10, who: 'all', rep: 'daily', part: 'day', on: 1 }, o || {}));
const dn = (q, m, day, id, ts) => ({ id, ts: ts == null ? T0 + (++n) : ts, by: m, k: 'done', d: { q, m, day, c: 10, title: q } });
const rv = (e, ok, ts) => ev('rev', { e, ok: ok ? 1 : 0 }, ts);
const build = (L) => JF.build(L, TODAY);

// occursOn: a one-off event with an end time is only on its own day
ok(JF.occursOn({ day: '2026-12-03', time: '09:00', end: '10:00', rep: 'none' }, '2026-12-03') === true, 'one-off on its day');
ok(JF.occursOn({ day: '2026-12-03', time: '09:00', end: '10:00', rep: 'none' }, '2026-12-04') === false, 'one-off with an end time is not on the next day');
ok(JF.occursOn({ day: '2026-12-03', end: '2026-12-09', rep: 'none' }, '2026-12-05') === false, 'one-off ignores a stray end value');
ok(JF.occursOn({ day: '2026-12-03', rep: 'none' }, '2026-12-02') === false, 'one-off not before its day');
// weekly / monthly / yearly / until / skip
ok(JF.occursOn({ day: '2026-11-02', rep: 'weekly:1,3' }, '2026-12-02') === true, 'weekly Wednesday');
ok(JF.occursOn({ day: '2026-11-02', rep: 'weekly:1,3' }, '2026-12-03') === false, 'weekly not on Thursday');
ok(JF.occursOn({ day: '2026-12-10', rep: 'weekly:4' }, '2026-12-03') === false, 'weekly not before start');
ok(JF.occursOn({ day: '2026-01-15', rep: 'monthly' }, '2026-12-15') === true && JF.occursOn({ day: '2026-01-15', rep: 'monthly' }, '2026-12-16') === false, 'monthly');
ok(JF.occursOn({ day: '2020-12-03', rep: 'yearly' }, '2026-12-03') === true && JF.occursOn({ day: '2020-12-03', rep: 'yearly' }, '2026-12-04') === false, 'yearly');
ok(JF.occursOn({ day: '2026-01-01', rep: 'daily', until: '2026-12-03' }, '2026-12-03') === true, 'until is included');
ok(JF.occursOn({ day: '2026-01-01', rep: 'daily', until: '2026-12-03' }, '2026-12-04') === false, 'nothing after until');
ok(JF.occursOn({ day: '2026-01-01', rep: 'daily', skip: '2026-12-03,2026-12-05' }, '2026-12-05') === false, 'skip list');

// streak thresholds and a broken streak
function streakLog(days) {
  const L = [kid('k'), quest('q')];
  days.forEach((d, i) => { const e = dn('q', 'k', d, 'sd' + i); L.push(e, rv(e.id, 1)); });
  return L;
}
let days7 = []; for (let i = 6; i >= 0; i--) days7.push(JF.addDays(TODAY, -i));
let st7 = build(streakLog(days7)).stats.k;
ok(st7.streak === 7 && st7.hits.map(h => h.n).join() === '3,7', 'streak bonus at 3 and 7 days');
ok(st7.streakBonus === 20, 'streak bonus coins 5 + 15, got ' + st7.streakBonus);
let st2 = build(streakLog(days7.slice(5))).stats.k;
ok(st2.streak === 2 && st2.hits.length === 0, 'two days gives no bonus');
const broken = [JF.addDays(TODAY, -6), JF.addDays(TODAY, -5), JF.addDays(TODAY, -4), JF.addDays(TODAY, -1), TODAY];
let stb = build(streakLog(broken)).stats.k;
ok(stb.streak === 2 && stb.best === 3 && stb.hits.length === 1, 'broken streak: current 2, best 3');
let sty = build(streakLog([JF.addDays(TODAY, -2), JF.addDays(TODAY, -1)])).stats.k;
ok(sty.streak === 2 && !sty.doneToday, 'streak survives until the end of today');
let stz = build(streakLog([JF.addDays(TODAY, -3), JF.addDays(TODAY, -2)])).stats.k;
ok(stz.streak === 0, 'streak is gone after a missed day');

// buys, refunds, cash, bonuses
const base = [kid('k'), par('p'), quest('q', { c: 50 }), rec('reward', { id: 'r', title: 'Toy', c: 30 })];
const d1 = dn('q', 'k', TODAY, 'dd1'); base.push(d1, rv(d1.id, 1));
const c0 = build(base).stats.k.coins;
const buy = ev('buy', { r: 'r', m: 'k', c: 30, title: 'Toy' });
ok(build(base.concat([buy])).stats.k.coins === c0 - 30, 'a buy costs coins');
ok(build(base.concat([buy, rv(buy.id, 0)])).stats.k.coins === c0, 'a refunded buy gives the coins back');
ok(build(base.concat([buy, rv(buy.id, 0)])).stats.k.badges.shop === false, 'refunded buy does not count for the shop badge');
ok(build(base.concat([ev('cash', { m: 'k', c: 4, rp: 400 })])).stats.k.coins === c0 - 4, 'cash payout takes coins');
ok(build(base.concat([ev('cash', { m: 'k', c: 4, rp: 400 })])).stats.k.paidRp === 400, 'cash payout adds up in rupiah');
const sNeg = build(base.concat([ev('bonus', { m: 'k', c: -5, why: 'x' })])).stats.k;
ok(sNeg.coins === c0 - 5 && sNeg.xp === build(base).stats.k.xp, 'negative bonus lowers coins but not xp');
ok(build(base.concat([ev('bonus', { m: 'k', c: 25 })])).stats.k.xp === build(base).stats.k.xp + 25, 'positive bonus adds xp');

// del:1 records
const withDel = build([kid('a'), kid('b'), rec('member', { id: 'b', del: 1 }, T0 + 99999), quest('qq'), rec('quest', { id: 'qq', del: 1 }, T0 + 99999)]);
ok(withDel.members.length === 1 && withDel.quests.length === 0, 'del:1 hides members and quests');
const reAdd = build([rec('member', { id: 'b', name: 'B', role: 'kid', del: 1 }, 10), rec('member', { id: 'b', name: 'B2', role: 'kid' }, 20)]);
ok(reAdd.members.length === 1 && reAdd.members[0].name === 'B2', 'a later record brings a deleted one back');
const oldLate = build([rec('member', { id: 'b', name: 'New', role: 'kid' }, 20), rec('member', { id: 'b', name: 'Old', role: 'kid' }, 10)]);
ok(oldLate.members[0].name === 'New', 'latest timestamp wins even when it arrives first');

// same ts, different ids
const tie = [{ id: 'b', ts: 5, by: '', k: 'rec', d: { t: 'member', id: 'm', name: 'Second', role: 'kid' } }, { id: 'a', ts: 5, by: '', k: 'rec', d: { t: 'member', id: 'm', name: 'First', role: 'kid' } }];
ok(build(tie).members[0].name === 'Second', 'same ts: the higher id is applied last');
ok(build(tie.slice().reverse()).members[0].name === 'Second', 'same ts: order of arrival does not matter');
ok(JF.merge(tie, tie).length === 2, 'same ts, different ids are both kept');

// parseRow keeps rows it cannot read
const bad1 = JF.parseRow({ id: 'x9', ts: '5', by: 'k', k: 'done', d: '{not json' });
ok(bad1 && bad1.raw && bad1.id === 'x9', 'unreadable d is kept raw');
ok(JF.toRow(bad1).d === '{not json', 'a raw row is written back exactly as read');
const bad2 = JF.parseRow({ id: '', ts: '5', k: 'done', d: '{}' });
ok(bad2 && bad2.raw && /^raw-/.test(bad2.id), 'row without an id is kept raw with a stable id');
ok(JF.parseRow({ id: '', ts: '5', k: 'done', d: '{}' }).id === bad2.id, 'raw id is stable');
ok(JF.build([bad1, bad2, kid('k')]).members.length === 1, 'state building skips raw rows');
ok(JF.merge([bad1], [bad1]).length === 1, 'raw rows merge once');
ok(JF.parseRow(null) === null, 'null is not a row');

// Jakarta days
const late = Date.UTC(2026, 11, 2, 23, 30); // 23:30 UTC on 2 Dec = 06:30 on 3 Dec in Jakarta
ok(JF.zone(late).day === '2026-12-03' && JF.zone(late).h === 6 && JF.zone(late).mi === 30, 'Jakarta day at 23:30 UTC');
ok(JF.zoneFallback(late).day === '2026-12-03' && JF.zoneFallback(late).h === 6, 'fallback gives the same Jakarta day');
ok(JF.dayOf(late) === '2026-12-03' && JF.dayOf(late - 1) === '2026-12-03', 'dayOf uses Jakarta');
ok(JF.dayOf(Date.UTC(2026, 11, 3, 16, 59)) === '2026-12-03' && JF.dayOf(Date.UTC(2026, 11, 3, 17, 0)) === '2026-12-04', 'day changes at 17:00 UTC');
ok(JF.clock(late) === '06:30' && JF.hourOf(Date.UTC(2026, 11, 3, 17, 5)) === 0, 'clock and hour in Jakarta, midnight is 0');
ok(JF.addDays('2026-12-31', 1) === '2027-01-01' && JF.isoDow('2026-12-03') === 4 && JF.daysBetween('2026-12-03', '2026-12-10') === 7, 'calendar days are plain dates');
// early bird uses the Jakarta hour: 22:00 UTC is 05:00 in Jakarta
const eb = dn('q', 'k', TODAY, 'eb', Date.UTC(2026, 11, 2, 22, 0));
const ebS = build([kid('k'), quest('q'), eb, rv(eb.id, 1)]).stats.k;
ok(ebS.badges.early === true, 'early bird counts the Jakarta hour');
const ebL = dn('q', 'k', TODAY, 'ebl', Date.UTC(2026, 11, 3, 1, 0)); // 08:00 Jakarta
ok(build([kid('k'), quest('q'), ebL, rv(ebL.id, 1)]).stats.k.badges.early === false, 'no early bird at 08:00');

// bounty race between two kids, and a double tap
const raceL = [kid('a'), kid('b'), par('p'), quest('bq', { who: 'any', c: 20 })];
const ra = dn('bq', 'a', TODAY, 'ra', T0 + 1000), rb = dn('bq', 'b', TODAY, 'rb', T0 + 500);
raceL.push(ra, rb, rv(ra.id, 1), rv(rb.id, 1));
const SR = build(raceL);
ok(SR.stats.b.coins === 10 && SR.stats.a.coins === 0, 'bounty: only the earlier kid gets the coins');
const qa = JF.questsFor(SR, SR.byId.a, TODAY).find(x => x.q.id === 'bq');
ok(qa.st === 'taken' && qa.taken.d.m === 'b', 'bounty: the later kid sees it taken');
const raceNew = build(raceL.filter(e => e.id !== rb.id && !(e.k === 'rev' && e.d.e === rb.id)));
ok(raceNew.stats.a.coins === 10, 'bounty: without the other kid, the first still wins');
const dbl = [kid('k'), quest('q', { c: 10 })]; const x1 = dn('q', 'k', TODAY, 'x1', T0 + 1), x2 = dn('q', 'k', TODAY, 'x2', T0 + 2);
dbl.push(x1, x2, rv(x1.id, 1), rv(x2.id, 1));
ok(build(dbl).stats.k.coins === 10, 'the same quest done twice in one day pays once');
const dblRej = [kid('k'), quest('q', { c: 10 })]; const y1 = dn('q', 'k', TODAY, 'y1', T0 + 1), y2 = dn('q', 'k', TODAY, 'y2', T0 + 2);
dblRej.push(y1, y2, rv(y1.id, 0), rv(y2.id, 1));
ok(build(dblRej).stats.k.coins === 10, 'a sent-back quest can be done again and pays');

// quest parts and colors are whitelisted
ok(JF.part('evening') === 'evening' && JF.part('constructor') === 'day' && JF.part(undefined) === 'day', 'unknown part falls back to day');
ok(JF.color('#0F9E8E') === '#0F9E8E' && JF.color('red;x') === '#999999' && JF.color('url(javascript:1)', '#111') === '#111', 'colors are checked');
const oddPart = build([kid('k'), quest('q', { part: '"><img>' })]);
ok(JF.questsFor(oddPart, oddPart.byId.k, TODAY).length === 1, 'a quest with an odd part still shows');

// next birthdays across year end and 29 Feb
const bS = (bdays) => build(bdays.map((b, i) => kid('m' + i, { bday: b })));
let nb = JF.nextBirthdays(bS(['2015-01-02', '2010-12-31']), '2026-12-30');
ok(nb[0].m.id === 'm1' && nb[0].day === '2026-12-31' && nb[0].inDays === 1 && nb[0].age === 16, 'birthday tomorrow, age 16');
ok(nb[1].day === '2027-01-02' && nb[1].inDays === 3 && nb[1].age === 12, 'birthday after year end');
nb = JF.nextBirthdays(bS(['2020-02-29']), '2026-12-30');
ok(nb[0].day === '2027-02-28' && nb[0].age === 7, '29 Feb birthday is on 28 Feb in a normal year');
nb = JF.nextBirthdays(bS(['2020-02-29']), '2027-12-30');
ok(nb[0].day === '2028-02-29' && nb[0].age === 8, '29 Feb birthday is on 29 Feb in a leap year');
nb = JF.nextBirthdays(bS(['2020-02-29']), '2028-02-29');
ok(nb[0].inDays === 0, 'birthday today counts as 0 days');
const agL = JF.agenda(bS(['2020-02-29']), '2027-02-27', 3);
ok(agL[1].items.some(i => i.bday) && !agL[0].items.some(i => i.bday) && !agL[2].items.some(i => i.bday), 'agenda shows the 29 Feb birthday on 28 Feb');

// connect link rules, as used by store.js (same pattern)
const URL_RE = /^https:\/\/script\.google(usercontent)?\.com\//;
ok(URL_RE.test('https://script.google.com/macros/s/x/exec') && URL_RE.test('https://script.googleusercontent.com/macros/echo?x=1'), 'Apps Script addresses pass');
ok(!URL_RE.test('https://evil.example/script.google.com/') && !URL_RE.test('http://script.google.com/') && !URL_RE.test('https://script.google.com.evil.io/'), 'other addresses are refused');


/* ---------- Bible time ---------- */
const PLAN = require('../js/plan-dec2026.js');
JF.setPlan(PLAN);
ok(PLAN.days.length === 31 && PLAN.days[0].day === '2026-12-01' && PLAN.days[30].day === '2026-12-31', 'plan has 31 days');
ok(PLAN.days.every(d => d.passage.length && d.verse && d.older.pray && d.younger.pic && d.family), 'every plan day has both versions and a family question');
// plan date lookup
let pd = JF.planDay(PLAN, '2026-12-03');
ok(pd.state === 'in' && pd.i === 2 && pd.d.day === '2026-12-03', 'plan day for a date inside the plan');
pd = JF.planDay(PLAN, '2026-11-20');
ok(pd.state === 'before' && pd.day === '2026-12-01', 'before the plan: nearest is day 1');
pd = JF.planDay(PLAN, '2027-01-04');
ok(pd.state === 'after' && pd.day === '2026-12-31' && pd.i === 30, 'after the plan: nearest is the last day');
// version by age
ok(JF.readVer({ bday: '2016-05-20' }, '2026-12-03') === 'older', 'age 10 reads the older version');
ok(JF.readVer({ bday: '2020-12-20' }, '2026-12-03') === 'younger', 'age 5 listens');
ok(JF.readVer({ bday: '2018-12-03' }, '2026-12-03') === 'older' && JF.readVer({ bday: '2018-12-04' }, '2026-12-03') === 'younger', 'age 8 turns older on the birthday');
ok(JF.readVer({ bday: '2020-01-01', read: 'older' }, '2026-12-03') === 'older', 'a parent can set the version');
ok(JF.readVer({ bday: '2010-01-01', read: 'younger' }, '2026-12-03') === 'younger', 'a parent can set little kid for an older child');
ok(JF.simple({ bday: '2020-01-01' }, '2026-12-03') === true && JF.simple({ bday: '2020-01-01', simple: 0 }, '2026-12-03') === false && JF.simple({ bday: '2014-01-01', simple: 1 }, '2026-12-03') === true, 'simple mode follows the little kid version unless a parent sets it');
// week verse: the Sunday of the week
ok(JF.weekVerse(PLAN, '2026-12-06').ref === PLAN.days[5].verse.ref, 'Sunday 6 Dec uses its own verse');
ok(JF.weekVerse(PLAN, '2026-12-09').ref === PLAN.days[5].verse.ref, 'Wednesday uses the Sunday before');
ok(JF.weekVerse(PLAN, '2026-12-02').ref === PLAN.days[0].verse.ref, 'the first partial week uses day 1');
ok(JF.weekVerse(PLAN, '2027-01-02') === null, 'no verse of the week outside the plan');
// events, coins, one per day, undo
const bk = (what, day, id, ts, m, extra) => ({ id, ts: ts == null ? T0 + (++n) : ts, by: m || 'k', k: 'bible', d: Object.assign({ m: m || 'k', day, plan: 'dec2026', what }, extra || {}) });
const B0 = [kid('k'), par('p')];
let bs = build(B0.concat([bk('read', TODAY, 'b1')])).stats.k;
ok(bs.coins === 5 && bs.bibleDays === 1 && bs.bibleStreak === 1 && bs.xp === 5, 'read gives 5 coins at once, no approval');
bs = build(B0.concat([bk('read', TODAY, 'b1'), bk('pray', TODAY, 'b2')])).stats.k;
ok(bs.coins === 10 && bs.bibleDays === 1, 'read and prayed give 10 and count as one day');
bs = build(B0.concat([bk('read', TODAY, 'b1'), bk('read', TODAY, 'b3', T0 + 900)])).stats.k;
ok(bs.coins === 5, 'one star per thing per day');
const bsS = build(B0.concat([bk('read', TODAY, 'b1'), bk('read', TODAY, 'b3', T0 + 900)]));
ok(bsS.bibles.filter(e => e.lost).length === 1 && JF.bibleOf(bsS, 'k', TODAY).read.id === 'b1', 'the earliest tap counts');
ok(build(B0.concat([bk('note', TODAY, 'n1', T0 + 1, 'k', { note: 'first' }), bk('note', TODAY, 'n2', T0 + 2, 'k', { note: 'second' })])).bibleBy['dec2026|k|' + TODAY].note.d.note === 'second', 'the newest answer wins');
ok(build(B0.concat([bk('note', TODAY, 'n1', T0 + 1, 'k', { note: 'x' })])).stats.k.coins === 0, 'an answer alone gives no coins');
// undo window of one minute
const u1 = bk('read', TODAY, 'u1', T0 + 1000);
const undoIn = build(B0.concat([u1, { id: 'ur1', ts: T0 + 1000 + 59000, by: 'k', k: 'rev', d: { e: 'u1', ok: 0, why: 'Undone' } }]));
ok(undoIn.stats.k.coins === 0 && JF.bibleOf(undoIn, 'k', TODAY).read === undefined, 'undo within a minute takes the star back');
const undoLate = build(B0.concat([u1, { id: 'ur2', ts: T0 + 1000 + 120000, by: 'k', k: 'rev', d: { e: 'u1', ok: 0, why: 'Undone' } }]));
ok(undoLate.stats.k.coins === 5, 'an undo after two minutes does not count');
ok(JF.canUndo({ ts: 1000 }, 1000 + 59000) === true && JF.canUndo({ ts: 1000 }, 1000 + 61000) === false, 'canUndo is one minute');
const redo = build(B0.concat([u1, { id: 'ur3', ts: T0 + 2000, by: 'k', k: 'rev', d: { e: 'u1', ok: 0, why: 'Undone' } }, bk('read', TODAY, 'u2', T0 + 3000)]));
ok(redo.stats.k.coins === 5, 'after an undo the kid can tap again and earn once');
// streak counts plan days, so catching up fills the run
const TD = '2026-12-20', bt = (L) => JF.build(L, TD);
const dayN = (i) => JF.addDays(TD, -i);
let sl = B0.slice(); [0, 1, 2, 3, 4, 5, 6].forEach(i => sl.push(bk('read', dayN(i), 'sr' + i, T0 + 50 + i)));
bs = bt(sl).stats.k;
ok(bs.bibleStreak === 7 && bs.badges.b7 === true && bs.badges.b14 === false, '7 days in a row gives the 7-day badge');
let hole = B0.slice(); [0, 1, 3, 4, 5].forEach(i => hole.push(bk('read', dayN(i), 'sh' + i, T0 + 50 + i)));
bs = bt(hole).stats.k;
ok(bs.bibleStreak === 2 && bs.bibleBest === 3, 'a missed day breaks the run');
hole.push(bk('read', dayN(2), 'sh2', T0 + 9000));
bs = bt(hole).stats.k;
ok(bs.bibleStreak === 6 && bs.bibleDays === 6, 'catching up a day, even later, joins the run');
ok(bt(B0.concat([bk('read', dayN(1), 'y1')])).stats.k.bibleStreak === 1, 'yesterday still keeps the run alive');
ok(bt(B0.concat([bk('read', dayN(2), 'y2')])).stats.k.bibleStreak === 0, 'two days ago does not');
// 14 and all 31 badges
let l14 = B0.slice(); for (let i = 0; i < 14; i++) l14.push(bk('read', dayN(i), 'l' + i, T0 + 100 + i));
ok(bt(l14).stats.k.badges.b14 === true, '14 days badge');
let l31 = B0.slice(); PLAN.days.forEach((d, i) => l31.push(bk('read', d.day, 'a' + i, T0 + 200 + i)));
ok(JF.build(l31, '2026-12-31').stats.k.badges.b31 === true && JF.build(l31.filter(e => e.id !== 'a0'), '2026-12-31').stats.k.badges.b31 === false, 'all 31 days badge');
// days outside the plan, and days that have not come yet, never count
const outside = bt(B0.concat([bk('read', '2026-11-30', 'o1'), bk('read', '2027-01-02', 'o2'), bk('read', JF.addDays(TD, 1), 'o3'), bk('read', TD, 'o4')])).stats.k;
ok(outside.bibleDays === 1 && outside.coins === 5 && outside.bibleStreak === 1, 'only plan days up to today count');
ok(JF.planOpen(PLAN, '2027-01-07') === true && JF.planOpen(PLAN, '2027-01-08') === false, 'catch-up stays open until 7 Jan');
const vq = PLAN.days.map(d => JF.verseText(d.verse.t));
ok(vq.every((t, i) => { const o = (t.match(/“/g) || []).length, c = (t.match(/”/g) || []).length; return !(c > o && /”$/.test(t)) && !(o > c && /^“/.test(t)); }), 'verse text has no unmatched edge quote');
ok(JF.verseText('“Hi,” he said. “Go.”') === '“Hi,” he said. “Go.”' && JF.verseText('Go on.”') === 'Go on.', 'balanced quotes stay, a stray closing quote goes');
// chore streak and bible streak are separate
const sep = build(B0.concat([quest('q'), bk('read', TODAY, 'sp1')]));
ok(sep.stats.k.streak === 0 && sep.stats.k.bibleStreak === 1, 'bible days do not count as chore streak');
// not yet from a parent takes the coins back and the kid cannot undo it
const ny = [kid('k'), par('p'), quest('q', { c: 10 })]; const nyd = dn('q', 'k', TODAY, 'ny1', T0 + 10000);
ok(build(ny.concat([nyd])).stats.k.coins === 10, 'a done quest pays at once');
const nyRev = { id: 'nyr', ts: T0 + 20000, by: 'p', k: 'rev', d: { e: 'ny1', ok: 0, why: 'Not finished yet' } };
ok(build(ny.concat([nyd, nyRev])).stats.k.coins === 0, 'a parent can say not yet and the coins go');
const nyS = build(ny.concat([nyd, nyRev]));
ok(JF.questsFor(nyS, nyS.byId.k, TODAY)[0].st === 'todo' && JF.questsFor(nyS, nyS.byId.k, TODAY)[0].rej.why === 'Not finished yet', 'the quest is back to do with the parent note');
const lateUndo = { id: 'lu', ts: T0 + 10000 + 300000, by: 'k', k: 'rev', d: { e: 'ny1', ok: 0, why: 'Undone' } };
ok(build(ny.concat([nyd, lateUndo])).stats.k.coins === 10, 'a kid cannot undo a quest after a minute');
ok(build(ny.concat([nyd, { id: 'eu', ts: T0 + 10000 + 30000, by: 'k', k: 'rev', d: { e: 'ny1', ok: 0, why: 'Undone' } }])).stats.k.coins === 0, 'a kid can undo a quest within a minute');
// old rows from before this change: no ok flag, no review now counts at once
ok(build(ny.concat([{ id: 'old1', ts: T0 + 5, by: 'k', k: 'done', d: { q: 'q', m: 'k', day: TODAY, c: 10 } }])).stats.k.coins === 10, 'an old done row with no review counts');
// prayer rotation and quest asks
const PS = build([kid('k'), rec('pray', { id: 'a', text: 'A' }), rec('pray', { id: 'b', text: 'B' }), rec('pray', { id: 'c', text: 'C', ans: 1 })]);
ok(JF.prayFor(PS, '2026-12-03').id !== JF.prayFor(PS, '2026-12-04').id && JF.prayFor(PS, '2026-12-03').id === JF.prayFor(PS, '2026-12-03').id, 'a different request each day, never an answered one');
ok(JF.prayFor(build([kid('k')]), TODAY) === null, 'no request when the wall is empty');
ok(JF.askKind({ title: 'Pray before bed' }) === 'thanks' && JF.askKind({ title: 'Help someone today' }) === 'help' && JF.askKind({ title: 'Pray before bed', ask: 'none' }) === '' && JF.askKind({ title: 'Tidy' }) === '', 'which quests ask a follow-up');
ok(JF.clean('  hello \n  world ', 5) === 'hello', 'kid text is trimmed and shortened');
// demo has bible events and the right versions
const dS = JF.build(log);
ok(JF.readVer(dS.byId.leo) === 'older' && JF.readVer(dS.byId.mia) === 'younger' && JF.simple(dS.byId.mia) && !JF.simple(dS.byId.leo), 'demo kids: Leo reads, Mia listens in simple mode');
ok(dS.stats.leo.bibleStreak >= 1 && dS.stats.leo.bibleDays <= 31 && dS.stats.mia.bibleStreak <= dS.stats.mia.bibleDays, 'demo Bible streaks stay inside the plan');
ok(rows.map(JF.parseRow).filter(e => e.k === 'bible').every(e => e.d.day >= PLAN.from), 'demo Bible events are never before the plan');

console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
