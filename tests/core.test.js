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
ok(S.dones.filter(e => e.st === 'wait').length === 1, 'one paid job waits for a parent');
ok(S.dones.filter(e => e.st === 'no').length === 1, 'one quest was marked not yet by a parent');
ok(S.toGive.length === 1, 'one reward to hand over');
// the demo runs on the money system
ok(S.econ && S.split.give === 10, 'demo has the money system on');
// stars: beds 6*5 + reading 5*10 + two jobs 2*5 + help 10 + bible + streak 5 + bonus 60 - board game 120
ok(leo.stars === 30 + 50 + 10 + 10 + leo.bibleCoins + 5 + 60 - 120, 'Leo stars ' + leo.stars);
// money: car wash 100 divided 10/30/60, Give taken to Sunday school, saving bonus 3, cat today 20 unsorted
ok(leo.jars.unsorted === 20 && leo.jars.give === 0 && leo.jars.save === 33 && leo.jars.spend === 60, 'Leo jars ' + JSON.stringify(leo.jars));
// two tidy days 20 + pray 5 + little ones 5 + cat job 5 + bible + bonus 20; today's bed quest was marked not yet
ok(mia.stars === 20 + 5 + 5 + 5 + mia.bibleCoins + 20 && mia.jars.unsorted === 20, 'Mia stars ' + mia.stars);
ok(JF.littlesOf(S, 'mia').length === 2 && JF.questsFor(S, S.byId.mia, S.today).some(x => x.q.id === 'qlittle'), 'Mia has two little ones and the care quest');
const ql = JF.questsFor(S, S.byId.leo, S.today);
ok(ql.some(x => x.q.id === 'q1' && x.st === 'ok'), 'bed made shows approved');
ok(ql.some(x => x.q.id === 'q3' && x.st === 'ok'), 'feed cat counts at once');
const qm = JF.questsFor(S, S.byId.mia, S.today);
ok(qm.some(x => x.q.id === 'q3' && x.st === 'taken'), 'bounty taken by Leo shows as taken for Mia');
ok(qm.some(x => x.q.id === 'q14'), 'youngest gets bedtime quest');
ok(!ql.some(x => x.q.id === 'q14'), 'eldest does not get bedtime quest');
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
ok(JF.rp(450000) === 'Rp\u00a0450.000', 'rupiah format');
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


/* ---------- Duty and Job, stars and money, jars, little ones, time windows ---------- */
const dc = (c, q, m, day, id, ts) => Object.assign(dn(q, m, day, id, ts), {}, { d: { q, m, day, c, title: q } });
ok(JF.questKind({ who: 'all', rep: 'daily' }) === 'duty' && JF.questKind({ who: 'any', rep: 'daily' }) === 'job' && JF.questKind({ who: 'all', rep: 'once' }) === 'job', 'kind is derived when missing');
ok(JF.questKind({ who: 'any', kind: 'duty' }) === 'duty' && JF.questKind({ who: 'all', kind: 'job' }) === 'job' && JF.questKind(undefined) === 'duty', 'a set kind wins');
ok(JF.isBounty({ who: 'any' }) && !JF.isBounty({ who: 'any', kind: 'duty' }) && !JF.isBounty({ who: 'all', kind: 'job' }), 'bounty only for jobs');
// a duty with who 'any' counts per kid: both kids can do it, neither sees it taken
const dutyAny = [kid('a'), kid('b'), quest('feed', { who: 'any', kind: 'duty', c: 5 })];
dutyAny.push(dn('feed', 'a', TODAY, 'fa', T0 + 10), dn('feed', 'b', TODAY, 'fb', T0 + 20));
const SDA = build(dutyAny);
ok(SDA.dones.every(e => e.st === 'ok'), 'duty with any: both dones count');
ok(JF.questsFor(SDA, SDA.byId.b, TODAY)[0].st === 'ok' && JF.questsFor(SDA, SDA.byId.a, TODAY)[0].st === 'ok', 'duty with any: nobody sees it taken');
ok(JF.assigned({ who: 'any', kind: 'duty' }, { id: 'a', role: 'kid' }) && !JF.assigned({ who: 'any' }, { id: 'p', role: 'parent' }), 'assigned: any goes to every kid, never a parent');
// time windows in Jakarta
const at = (h, mi) => Date.UTC(2026, 11, 3, h - 7, mi || 0); // Jakarta hour h on TODAY
ok(JF.questOpen({ part: 'morning' }, at(3, 59)).state === 'early' && JF.questOpen({ part: 'morning' }, at(4)).open && JF.questOpen({ part: 'morning' }, at(11, 59)).open, 'morning opens at 4');
ok(JF.questOpen({ part: 'morning' }, at(12)).state === 'late' && JF.questOpen({ part: 'morning' }, at(12)).closes === 12, 'morning closes at 12');
ok(!JF.questOpen({ part: 'evening' }, at(11)).open && JF.questOpen({ part: 'evening' }, at(11)).opens === 17 && JF.questOpen({ part: 'evening' }, at(17)).open && JF.questOpen({ part: 'evening' }, at(23, 59)).open, 'evening only from 5 pm');
ok(JF.questOpen({ part: 'day' }, at(4)).open && JF.questOpen({ part: 'day' }, at(23, 30)).open && !JF.questOpen({ part: 'day' }, at(2)).open, 'day quests 4 am to midnight');
ok(JF.questOpen({}, at(10)).open && JF.hourLabel(17) === '5 pm' && JF.hourLabel(12) === '12 pm' && JF.hourLabel(4) === '4 am', 'no part means day, hour labels');

// money system on: econFrom before everything
const ON = (ms) => rec('set', { id: 'main', coinRp: 100, econFrom: ms == null ? T0 - 1e6 : ms }, 1);
const E0 = [ON(), kid('k'), par('p'), quest('bed', { c: 10, kind: 'duty' }), quest('car', { c: 30, kind: 'job' }), quest('old', { c: 7 })];
let es = build(E0.concat([dn('bed', 'k', TODAY, 'e1')])).stats.k;
ok(es.stars === 10 && es.coins === 0 && es.xp === 10, 'a duty gives stars, no money');
es = build(E0.concat([dc(30, 'car', 'k', TODAY, 'e2')])).stats.k;
ok(es.stars === 5 && es.jars.unsorted === 30 && es.coins === 30 && es.xp === 5, 'a job gives money into Unsorted and 5 stars');
es = build(E0.concat([quest('z', { c: 0, kind: 'duty' }), { id: 'e3', ts: T0 + 5, by: 'k', k: 'done', d: { q: 'z', m: 'k', day: TODAY } }])).stats.k;
ok(es.stars === 5, 'a duty with no value gives 5 stars');
es = build(E0.concat([dc(7, 'old', 'k', TODAY, 'e4')])).stats.k;
ok(es.stars === 7 && es.coins === 0, 'a done of a quest without kind (all, daily) is a duty');
es = build(E0.concat([bk('read', TODAY, 'eb1'), bk('pray', TODAY, 'eb2')])).stats.k;
ok(es.stars === 10 && es.coins === 0, 'Bible time gives stars, never money');
es = build(E0.concat([ev('bonus', { m: 'k', c: 20, cur: 'star', why: 'x' }), ev('bonus', { m: 'k', c: 50, cur: 'money', why: 'y' })])).stats.k;
ok(es.stars === 20 && es.jars.unsorted === 50 && es.xp === 20, 'star bonus and money bonus are separate');
es = build(E0.concat([ev('bonus', { m: 'k', c: 40, cur: 'money', jar: 'save', why: 'Saving bonus' })])).stats.k;
ok(es.jars.save === 40 && es.jars.unsorted === 0, 'saving bonus goes straight to Save');
// stars buy rewards
const sb = ev('buy', { r: 'r', m: 'k', c: 6, cur: 'star', title: 'T' });
es = build(E0.concat([dn('bed', 'k', TODAY, 'e5'), sb])).stats.k;
ok(es.stars === 4 && es.xp === 10, 'a shop buy spends stars, XP stays');
ok(build(E0.concat([dn('bed', 'k', TODAY, 'e5'), sb, rv(sb.id, 0)])).stats.k.stars === 10, 'a refund gives the stars back');
// jars
ok(JSON.stringify(JF.jarSplit({})) === '{"give":10,"save":30,"spend":60}', 'default split 10 30 60');
ok(JF.jarSplit({ jarGive: 5, jarSave: 30 }).give === 10 && JF.jarSplit({ jarGive: 20, jarSave: 90 }).save === 80 && JF.jarSplit({ jarGive: 20, jarSave: 90 }).spend === 0, 'split keeps Give at 10 or more and adds up to 100');
let sp = JF.splitMoney(35, JF.jarSplit({}));
ok(sp.give === 4 && sp.save === 10 && sp.spend === 21, 'divide 35: give rounds up to 4, save 10, spend 21');
sp = JF.splitMoney(1, JF.jarSplit({}));
ok(sp.give === 1 && sp.save === 0 && sp.spend === 0, 'divide 1: it all goes to Give');
sp = JF.splitMoney(100, { give: 10, save: 30, spend: 60 });
ok(sp.give === 10 && sp.save === 30 && sp.spend === 60, 'divide 100 exactly');
ok(JF.jarCheck(35, { give: 4, save: 10, spend: 21 }) === '' && JF.jarCheck(35, { give: 3, save: 10, spend: 22 }) !== '' && JF.jarCheck(35, { give: 4, save: 10, spend: 20 }) !== '' && JF.jarCheck(10, { give: 1, save: -1, spend: 10 }) !== '', 'jar check: 10% Give, all money, no negatives');
const J0 = E0.concat([dc(30, 'car', 'k', TODAY, 'j1'), ev('jar', { m: 'k', give: 3, save: 9, spend: 18 })]);
es = build(J0).stats.k;
ok(es.jars.unsorted === 0 && es.jars.give === 3 && es.jars.save === 9 && es.jars.spend === 18 && es.coins === 30, 'dividing moves money from Unsorted into jars');
es = build(J0.concat([ev('cash', { m: 'k', c: 3, rp: 300, jar: 'give' })])).stats.k;
ok(es.jars.give === 0 && es.coins === 27 && es.paidRp === 300, 'giving out the Give jar for Sunday school');
ok(JF.cashCheck(es, 'save', 10, 100) !== '' && JF.cashCheck(es, 'save', 9, 100) === '' && JF.cashCheck(es, 'nope', 1, 100) !== '' && JF.cashCheck(es, 'spend', 0, 100) !== '', 'cash from a jar is checked');
ok(/Rp\u00a0900/.test(JF.cashCheck(es, 'save', 10, 100)), 'the cash error says how much is in the jar');
// a job sent back after dividing never makes a jar negative
const nyJob = build(J0.concat([rv('j1', 0, T0 + 1e7)])).stats.k;
ok(['unsorted', 'give', 'save', 'spend'].every(j => nyJob.jars[j] >= 0) && nyJob.coins === 0, 'a job sent back after dividing empties jars, never below zero');
ok(JSON.stringify(JF.jarBalance(-5, { give: 3, save: 9, spend: 2 }, { give: 0, save: 0, spend: 0 })) === JSON.stringify({ unsorted: 0, spend: 0, save: 6, give: 3, total: 9 }), 'shortfall comes from Spend first, then Save');
// goal measures the Save jar
const G = build(J0.concat([rec('goal', { id: 'g', m: 'k', title: 'Book', rp: 900 })])).stats.k;
ok(G.goalHave === 900 && G.badges.saver === true, 'goal is reached from the Save jar only');
ok(build(J0.concat([rec('goal', { id: 'g', m: 'k', title: 'Book', rp: 1000 })])).stats.k.badges.saver === false, 'Unsorted and Spend do not count for the goal');
// several goals: the Save jar fills them in order, bought ones leave the list
const MG = build(J0.concat([rec('goal', { id: 'g1', m: 'k', title: 'Ball', rp: 600, ord: 1 }), rec('goal', { id: 'g2', m: 'k', title: 'Lego', rp: 1000, ord: 2 }), rec('goal', { id: 'g0', m: 'k', title: 'Old', rp: 100, reached: 1 })])).stats.k;
ok(MG.goals.length === 2 && MG.goals[0].g.id === 'g1' && MG.goals[0].done && MG.goals[1].have === 300 && !MG.goals[1].done && MG.goal.id === 'g1', 'Save money fills the first goal, the rest goes to the next');
const MG2 = build(J0.concat([rec('goal', { id: 'g1', m: 'k', title: 'Ball', rp: 600, ord: 1 }), rec('goal', { id: 'g2', m: 'k', title: 'Lego', rp: 1000, ord: 0 })])).stats.k;
ok(MG2.goals[0].g.id === 'g2' && MG2.goals[0].have === 900 && MG2.goals[1].have === 0, 'moving a goal first changes which one fills');

// legacy cutover: old coins become Unsorted, XP keeps counting
const CUT = T0 + 5000;
const LG = [ON(CUT), kid('k'), par('p'), quest('bed', { c: 10 }), quest('car', { c: 30, who: 'any' })];
LG.push(dn('bed', 'k', JF.addDays(TODAY, -1), 'l1', T0 - 864e5), dc(30, 'car', 'k', JF.addDays(TODAY, -1), 'l2', T0 - 864e5 + 10));
LG.push(bk('read', JF.addDays(TODAY, -1), 'l3', T0 - 864e5 + 20));
LG.push({ id: 'l4', ts: T0 - 1000, by: 'p', k: 'bonus', d: { m: 'k', c: 15, why: 'old' } });
LG.push({ id: 'l5', ts: T0 - 500, by: 'k', k: 'buy', d: { r: 'r', m: 'k', c: 20, title: 'Old treat' } });
LG.push({ id: 'l6', ts: T0 - 400, by: 'p', k: 'cash', d: { m: 'k', c: 5, rp: 500 } });
const before = JF.build(LG.slice(1).concat([rec('set', { id: 'main', coinRp: 100 }, 1)]), TODAY).stats.k;
const after = build(LG).stats.k;
ok(before.coins === 10 + 30 + 5 + 15 - 20 - 5, 'without econFrom the old coins work as before, got ' + before.coins);
ok(after.legacy === before.coins && after.jars.unsorted === before.coins && after.stars === 0, 'after the switch old coins wait in Unsorted, stars start at 0');
ok(after.xp === before.xp && after.lv.lvl === before.lv.lvl, 'levels do not drop at the switch');
const after2 = build(LG.concat([dn('bed', 'k', TODAY, 'l7', CUT + 10), dc(30, 'car', 'k', TODAY, 'l8', CUT + 20)])).stats.k;
ok(after2.stars === 10 + 5 && after2.jars.unsorted === before.coins + 30 && after2.xp === before.xp + 15, 'after the switch: duty stars, job money and 5 stars');
const nb2 = build(LG.concat([{ id: 'l9', ts: CUT + 30, by: 'p', k: 'bonus', d: { m: 'k', c: 8, why: 'new, no cur' } }])).stats.k;
ok(nb2.stars === 8 && nb2.jars.unsorted === before.coins, 'a bonus without cur after the switch is stars');
// the family goal counts stars after the switch
const FG = build(E0.concat([rec('fgoal', { id: 'f', title: 'Movie', target: 100, from: TODAY }), dn('bed', 'k', TODAY, 'f1'), dc(30, 'car', 'k', TODAY, 'f2'), bk('read', TODAY, 'f3')]));
ok(JF.fgoalProgress(FG, FG.fgoals[0]).n === 10 + 5 + 5, 'family goal counts stars, not money');
// Bible undo: only two undos per thing per day
const bu = [kid('k')];
const bu1 = bk('read', TODAY, 'bu1', T0 + 100), bu2 = bk('read', TODAY, 'bu2', T0 + 200), bu3 = bk('read', TODAY, 'bu3', T0 + 300);
bu.push(bu1, { id: 'bur1', ts: T0 + 110, by: 'k', k: 'rev', d: { e: 'bu1', ok: 0, why: 'Undone' } });
bu.push(bu2, { id: 'bur2', ts: T0 + 210, by: 'k', k: 'rev', d: { e: 'bu2', ok: 0, why: 'Undone' } });
bu.push(bu3, { id: 'bur3', ts: T0 + 310, by: 'k', k: 'rev', d: { e: 'bu3', ok: 0, why: 'Undone' } });
const BU = build(bu);
ok(BU.stats.k.coins === 5 && JF.bibleOf(BU, 'k', TODAY).read.id === 'bu3' && BU.bibleUndos['dec2026|k|' + TODAY + '|read'] === 2, 'a third undo of Bible time does not count');

// little ones: per kid
const LT = [kid('a'), kid('b'), rec('little', { id: 'l1', m: 'b', name: 'Bun', emoji: '🐰' }), rec('little', { id: 'l2', m: 'b', name: 'Teddy', emoji: '🧸' }), rec('little', { id: 'l3', m: 'b', name: 'Gone', emoji: '🐱', del: 1 }), rec('quest', JF.littleQuest(1))];
const SL = build(LT);
ok(JF.littlesOf(SL, 'b').length === 2 && JF.littlesOf(SL, 'a').length === 0, 'little ones belong to one kid, removed ones go');
ok(JF.questsFor(SL, SL.byId.b, TODAY).some(x => x.q.id === 'qlittle') && !JF.questsFor(SL, SL.byId.a, TODAY).some(x => x.q.id === 'qlittle'), 'little ones quest only for kids who have some');
ok(JF.questKind(JF.littleQuest()) === 'duty' && !JF.isBounty(JF.littleQuest()) && JF.askKind(JF.littleQuest()) === 'little', 'little ones quest is a duty, never a bounty');
const SL2 = build(LT.concat([rec('little', { id: 'l4', m: 'a', name: 'Rex', emoji: '🐶' }), dn('qlittle', 'b', TODAY, 'lb'), dn('qlittle', 'a', TODAY, 'la')]));
ok(SL2.dones.every(e => e.st === 'ok') && JF.questsFor(SL2, SL2.byId.a, TODAY)[0].st === 'ok', 'each kid cares for their own, nobody takes it');

/* ---------- version 19 rules ---------- */
const money = JF.build([ON(1), kid('k'), par('p'), quest('car', { c: 20, kind: 'job' })].concat([dn('car', 'k', TODAY, 'o1')]), TODAY);
ok(money.dones[0].st === 'ok' && money.stats.k.jars.unsorted === 10, 'a paid job from before (no need) counts as it did');
const jobBase = [ON(1), kid('k'), kid('j'), par('p'), quest('car', { c: 10, kind: 'job', who: 'any' })];
const jw = { id: 'w1', ts: T0, by: 'k', k: 'done', d: { q: 'car', m: 'k', day: TODAY, c: 10, kind: 'job', title: 'car', need: 1 } };
const W = build(jobBase.concat([jw]));
ok(W.dones[0].st === 'wait' && W.stats.k.jars.unsorted === 0 && W.stats.k.stars === 0, 'a waiting job gives no money and no stars');
ok(JF.questsFor(W, W.byId.j, TODAY)[0].st === 'taken' && JF.jobsWaiting(W).length === 1, 'a waiting job holds its slot');
const WO = build(jobBase.concat([jw, rv('w1', 1, T0 + 5 * 864e5)]));
ok(WO.dones[0].st === 'ok' && WO.stats.k.jars.unsorted === 10 && WO.stats.k.stars === 5 && !JF.jobsWaiting(WO).length, 'a later OK pays the job');
const WL = build(jobBase.concat([jw, rv('w1', 1, T0 + 1000), { id: 'late', ts: T0 + 2 * 36e5, by: 'k', k: 'rev', d: { e: 'w1', ok: 0, why: 'Undone' } }]));
ok(WL.dones[0].st === 'ok' && WL.stats.k.jars.unsorted === 10, 'a late Undone after the parent OK is ignored');
// main three
const many = [kid('k')];
for (let i = 1; i <= 6; i++) many.push(quest('m' + i, { ord: i }));
let P = JF.dayPlan(build(many), { id: 'k', role: 'kid' }, TODAY);
ok(P.day.map(x => x.q.id).join() === 'm1,m2,m3' && P.extra.length === 3, 'three main quests in a part, the rest extra');
P = JF.dayPlan(build(many.concat([dn('m5', 'k', TODAY, 'mm5'), dn('m6', 'k', TODAY, 'mm6')])), { id: 'k', role: 'kid' }, TODAY);
ok(P.day.map(x => x.q.id).sort().join() === 'm1,m5,m6' && P.extra.length === 3, 'done ones never drop out of the main list');
P = JF.dayPlan(build(many.concat([quest('z', { ord: 9, main: 1 }), quest('x', { ord: 0, main: 0 })])), { id: 'k', role: 'kid' }, TODAY);
ok(P.day.some(x => x.q.id === 'z') && P.extra.some(x => x.q.id === 'x') && P.day.length === 3, 'main: 1 always shown, main: 0 is extra');
// school holiday
ok(JF.isSchool({ rep: 'week:1,2,3,4,5' }) && JF.isSchool({ rep: 'week:7,1,2,3,4' }) && JF.isSchool({ rep: 'weekly:1,2,3,4,5' }), 'school days are school');
ok(!JF.isSchool({ rep: 'weekly:1' }) && !JF.isSchool({ rep: 'daily' }) && !JF.isSchool({ rep: 'week:1,2,3,4,5', school: 0 }) && JF.isSchool({ rep: 'daily', school: 1 }), 'school 1 or 0 decides');
const hol = build([kid('k'), rec('set', { id: 'main', holFrom: TODAY, holTo: TODAY }), quest('sch', { rep: 'week:1,2,3,4,5' }), quest('home'),
  rec('ev', { id: 'bus', title: 'Bus', day: '2026-11-02', rep: 'weekly:1,2,3,4,5' }), rec('ev', { id: 'once', title: 'Play', day: TODAY, rep: 'none', school: 1 })]);
ok(JF.questsFor(hol, hol.byId.k, TODAY).map(x => x.q.id).join() === 'home', 'school quests rest in the holiday');
ok(JF.questsFor(hol, hol.byId.k, JF.addDays(TODAY, 1)).length === 2, 'and come back after it');
ok(JF.agenda(hol, TODAY, 1)[0].items.map(i => i.ev.id).join() === 'once' && JF.agenda(hol, TODAY, 2)[1].items.some(i => i.ev.id === 'bus'), 'repeating school events rest, one-off events stay');
// Bible streak across the new year, and two plans
const days = n => { const out = []; for (let i = 0; i < n; i++) out.push(JF.addDays('2026-12-01', i)); return out; };
const fake = (id, from, len, month) => ({ id, month, from, to: JF.addDays(from, len - 1), days: days(len).map((x, i) => ({ day: JF.addDays(from, i) })) });
const keep = Object.assign({}, JF.plans);
JF.setPlan(fake('jan2027', '2027-01-01', 31, 'January'));
const rd = (day, plan, id) => ({ id, ts: JF.dayEndTs(day) - 36e5, by: 'k', k: 'bible', d: { m: 'k', day, plan, what: 'read' } });
const NY = JF.build([kid('k'), rd('2026-12-31', 'dec2026', 'ny1'), rd('2027-01-01', 'jan2027', 'ny2')], '2027-01-01');
ok(NY.stats.k.bibleStreak === 2, 'Bible streak goes across 31 Dec to 1 Jan, got ' + NY.stats.k.bibleStreak);
ok(JF.planFor('2026-12-31').id === 'dec2026' && JF.planFor('2027-01-01').id === 'jan2027' && JF.planFor('2027-03-01').id === 'jan2027', 'the plan follows the day');
const decAll = days(31).map((d, i) => rd(d, 'dec2026', 'dd' + i)), pr = x => ({ id: x.id + 'p', ts: x.ts + 1, by: 'k', k: 'bible', d: Object.assign({}, x.d, { what: 'pray' }) });
const DEC = JF.build([kid('k')].concat(decAll, decAll.map(pr)), '2027-01-01').stats.k;
ok(DEC.badges.b31 && !DEC.badges.mark31, 'b31 is December only');
const janAll = days(31).map((d, i) => rd(JF.addDays('2027-01-01', i), 'jan2027', 'jj' + i));
const JAN = JF.build([kid('k')].concat(janAll, janAll.map(pr)), '2027-01-31').stats.k;
ok(JAN.badges.mark31 && !JAN.badges.b31, 'January gives its own badge');
delete JF.plans.jan2027; Object.assign(JF.plans, keep);
// talk
const tk = (day, m, t, to) => ({ id: 'tk' + (++n), ts: T0 + n, by: m, k: 'talk', d: { plan: 'dec2026', day, m, t, to } });
const t1 = JF.addDays(TODAY, -1), t2 = JF.addDays(TODAY, -2), t4 = JF.addDays(TODAY, -4);
const TK = build([kid('k'), par('p'), tk(t4, 'k', ''), tk(t4, 'p', ''), tk(t2, 'k', ''), tk(t2, 'p', 'x'), tk(t1, 'k', 'first'), tk(t1, 'k', 'second'), tk(t1, 'p', ''), tk(t1, 'p', 'nice', 'k'), tk(TODAY, 'k', 'only me')]);
ok(TK.talk[t1].by.k.d.t === 'second' && TK.talk[t1].replies.k.length === 1, 'newest answer wins, replies are kept');
ok(JF.talkStreak(TK) === 2, 'talk streak counts nights with two sharing, ending yesterday or today, got ' + JF.talkStreak(TK));
// yearly reading (parents)
{
  const W = {}; require('vm').runInNewContext(require('fs').readFileSync(__dirname + '/../js/plan-bible2027.js', 'utf8'), { window: W });
  JF.setYear(W.JFYears[0]);
  const yp = JF.yearFor('2027-03-10');
  ok(yp && yp.id === 'bible2027' && yp.days.length === 365 && JF.addDays(yp.from, 364) === yp.to, 'yearly plan has 365 days, 1 Jan to 31 Dec');
  // every chapter of the Bible is read, each verse once, in order within its track
  const seen = {}; let dup = 0, badSeg = 0;
  yp.days.forEach((line, i) => {
    const yd = JF.yearDay(yp, JF.addDays(yp.from, i));
    if (!yd || yd.reads.length !== 3 || yd.reads.some(r => !r.segs.length)) badSeg++;
    yd.reads.forEach(r => r.segs.forEach(g => { for (let c = g.c1; c <= g.c2; c++) { const k = g.b + c + (g.v1 ? ':' + g.v1 : ''); if (seen[k]) dup++; seen[k] = 1; } }));
    if (yd.reads[0].segs.some(g => g.b === 'PSA' || g.b === 'PRO' || Object.keys(JF.BOOKS).indexOf(g.b) >= 39)) badSeg++;
    if (yd.reads[1].segs.some(g => Object.keys(JF.BOOKS).indexOf(g.b) < 39)) badSeg++;
    if (yd.reads[2].segs.some(g => g.b !== 'PSA' && g.b !== 'PRO')) badSeg++;
  });
  const chs = {}; Object.keys(seen).forEach(k => { chs[k.replace(/:.*$/, '')] = 1; });
  const want = Object.keys(JF.BOOKS).reduce((n, b) => n + JF.BOOKS[b].ch, 0);
  ok(badSeg === 0 && dup === 0, 'each day has an Old Testament, a New Testament and a Psalms or Proverbs reading, nothing twice');
  ok(Object.keys(chs).length === want && want === 1189, 'all 1189 chapters are in the plan, got ' + Object.keys(chs).length);
  ok(JF.yearRef(JF.yearParts('GEN.1-2')) === 'Genesis 1–2' && JF.yearRef(JF.yearParts('PSA.119.1-8')) === 'Psalm 119:1–8' && JF.yearRef(JF.yearParts('AMO.8-9,OBA.1')) === 'Amos 8–9, Obadiah' && JF.yearRef(JF.yearParts('JUD.1.1-12')) === 'Jude 1–12', 'reading names read well');
  ok(JF.bibleAppLink(JF.yearSeg('1CO.13'), 'ESV') === 'https://www.bible.com/bible/59/1CO.13.ESV' && JF.bibleAppLink(JF.yearSeg('MAT.5.1-22'), 'NIV') === 'https://www.bible.com/bible/111/MAT.5.NIV' && JF.bibleAppLink(JF.yearSeg('PSA.1'), 'XYZ').indexOf('/97/PSA.1.MSG') > 0, 'Bible app link opens the chapter in MSG, ESV or NIV (MSG by default)');
  let yn = 0;
  const yr = (m, day, part, dayTs) => ({ id: 'y' + (++yn), ts: JF.parseDay(dayTs || day).getTime() + 3 * 36e5, by: m, k: 'year', d: { plan: 'bible2027', m, day, part } });
  const full = (m, day, dayTs) => ['ot', 'nt', 'ps'].map(p => yr(m, day, p, dayTs));
  const pp = id => ({ id: 'r' + id, ts: 1, by: '', k: 'rec', d: { t: 'member', id, name: id, role: 'parent' } });
  // AJ reads 1 and 2 Jan on time, misses 3 Jan, reads only two parts of 4 Jan; today is 5 Jan
  const a1 = full('a', '2027-01-01'), a2 = full('a', '2027-01-02'), a4 = [yr('a', '2027-01-04', 'ot'), yr('a', '2027-01-04', 'nt')];
  let Y = JF.build([pp('a'), pp('b')].concat(a1, a2, a4), '2027-01-05');
  let A = JF.yearOf(Y, 'a', yp), B = JF.yearOf(Y, 'b', yp);
  ok(A.count === 2 && A.waiting.join() === '2027-01-03,2027-01-04' && A.next === '2027-01-03', 'missed days wait, the first one is next');
  ok(A.streak === 1 && !A.readToday, 'read yesterday, not yet today: streak 1');
  ok(B.count === 0 && B.next === '2027-01-01' && B.waiting.length === 4, 'each parent has their own progress');
  // AJ catches up on 3 Jan today: it counts for day 3, and today counts for the streak
  Y = JF.build([pp('a'), pp('b')].concat(a1, a2, a4, full('a', '2027-01-03', '2027-01-05')), '2027-01-05');
  A = JF.yearOf(Y, 'a', yp);
  ok(A.count === 3 && A.next === '2027-01-04' && A.readToday && A.streak === 2, 'catching up counts for that day and for today');
  // undo a part: 4 Jan is back to one part
  const undo = { id: 'u1', ts: JF.parseDay('2027-01-05').getTime(), by: 'a', k: 'rev', d: { e: a4[1].id, ok: 0, why: 'Undone' } };
  Y = JF.build([pp('a')].concat(a1, a2, a4, [undo]), '2027-01-05');
  ok(!JF.yearOf(Y, 'a', yp).got('2027-01-04', 'nt') && JF.yearOf(Y, 'a', yp).got('2027-01-04', 'ot'), 'a reading can be taken back');
  // skip to today: nothing waits, earlier days still count when read later
  const skip = { id: 's1', ts: JF.parseDay('2027-01-05').getTime(), by: 'a', k: 'year', d: { plan: 'bible2027', m: 'a', skip: '2027-01-05' } };
  Y = JF.build([pp('a')].concat(a1, a2, a4, [skip]), '2027-01-05');
  A = JF.yearOf(Y, 'a', yp);
  ok(A.waiting.length === 0 && A.next === '2027-01-05' && A.count === 2, 'skip to today: nothing waits, done days still count');
  // streak over calendar days on which something was read
  Y = JF.build([pp('b')].concat(full('b', '2027-01-01'), full('b', '2027-01-02'), full('b', '2027-01-03')), '2027-01-04');
  ok(JF.yearOf(Y, 'b', yp).streak === 3 && !JF.yearOf(Y, 'b', yp).readToday, 'streak runs up to yesterday');
  // pick up where you left off
  const sp = (m, day, part, b, c, v, t) => ({ id: 'sp' + (++yn), ts: t, by: m, k: 'year', d: { plan: 'bible2027', m, spot: 1, day, part, b, c, v } });
  const t0 = JF.parseDay('2027-01-05').getTime();
  Y = JF.build([pp('a'), sp('a', '2027-01-05', 'ot', 'GEN', 12, 3, t0 + 1000), sp('a', '2027-01-05', 'ot', 'GEN', 11, 20, t0 + 500)], '2027-01-05');
  A = JF.yearOf(Y, 'a', yp);
  ok(A.spot && A.spot.c === 12 && A.spot.v === 3 && JF.spotLabel(A.spot) === 'Genesis 12:3', 'the newest spot wins, got ' + JSON.stringify(A.spot));
  ok(!JF.yearOf(Y, 'b', yp).spot, 'a spot is per parent');
  Y = JF.build([pp('a'), sp('a', '2027-01-05', 'ot', 'GEN', 12, 3, t0 + 1000), yr('a', '2027-01-05', 'ot')], '2027-01-05');
  ok(!JF.yearOf(Y, 'a', yp).spot, 'Done on that part clears the spot');
  ok(JF.newerSpot({ ts: 5, v: 1 }, { ts: 9, v: 2 }).v === 2 && JF.newerSpot(null, { ts: 1, v: 3 }).v === 3 && JF.newerSpot({ ts: 9, v: 4 }, { ts: 2, v: 5 }).v === 4, 'the newer of this device and the synced spot wins');
  ok(JF.spotAtStart(yp, { day: '2027-01-05', part: 'ot', b: 'GEN', c: 11, v: 1 }) && !JF.spotAtStart(yp, { day: '2027-01-05', part: 'ot', b: 'GEN', c: 11, v: 2 }) && !JF.spotAtStart(yp, { day: '2027-01-05', part: 'nt', b: 'MAT', c: 5, v: 9 }), 'the first verse of a reading is no spot');
  ok(JF.spotLabel({ b: 'PSA', c: 23, v: 4 }) === 'Psalm 23:4' && JF.spotLabel({ b: 'JUD', c: 1, v: 4 }) === 'Jude 4', 'spot names read well');
}
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
