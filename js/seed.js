/* Starter quests, rewards and family goal. Used for the demo and for a new family.
   No real names live in this repo: names come from the Sheet.
   Duties give stars (c is the star value). Jobs pay money (c is coins, 1 coin = coinRp) plus 5 stars.
   Rewards in the shop cost stars. A new family starts on the money system right away (econFrom). */
(function (root) {
  'use strict';
  function seed(JF, fam, today, by, econFrom) {
    var ts = Date.now() - 1000, out = [];
    econFrom = econFrom || ts - 1000;
    function ev(k, d, t, who) { out.push({ id: JF.uid('e'), ts: t || ts++, by: who || by || '', k: k, d: d }); }
    function rec(t, o) { o.t = t; ev('rec', o); }
    fam.forEach(function (m, i) { m.ord = i; rec('member', m); });
    var kids = fam.filter(function (m) { return m.role === 'kid'; });
    var little = kids.length > 1 ? kids[kids.length - 1] : null; // youngest
    // title, emoji, value, who, repeat, part of day, kind, ask
    var Q = [
      ['Make your bed', '🛏️', 5, 'all', 'daily', 'morning', 'duty'],
      ['Ready to go by 6:15', '⏰', 10, 'all', 'week:1,2,3,4,5', 'morning', 'duty'],
      ['Feed the cat', '🐱', 20, 'any', 'daily', 'morning', 'job'],
      ['Homework done', '📚', 10, 'all', 'week:1,2,3,4,5', 'day', 'duty'],
      ['Pack your bag for tomorrow', '🎒', 5, 'all', 'week:7,1,2,3,4', 'evening', 'duty'],
      ['Tidy your room', '🧸', 10, 'all', 'daily', 'evening', 'duty'],
      ['Clear your plate after dinner', '🍽️', 5, 'all', 'daily', 'evening', 'duty'],
      ['Read for 20 minutes', '📖', 10, 'all', 'daily', 'evening', 'duty'],
      ['Pray before bed', '🙏', 5, 'all', 'daily', 'evening', 'duty', 'thanks'],
      ['Fold your laundry', '🧺', 15, 'all', 'week:6,7', 'day', 'duty'],
      ['Water the plants', '🪴', 20, 'any', 'week:6,7', 'day', 'job'],
      ['Help wash the car', '🚗', 100, 'any', 'once', 'day', 'job'],
      ['Sweep the porch', '🧹', 30, 'all', 'week:6', 'day', 'job']
    ];
    if (little) Q.push(['In bed by 8 pm', '🌙', 5, little.id, 'daily', 'evening', 'duty']);
    Q.forEach(function (q, i) { var o = { id: 'q' + (i + 1), title: q[0], emoji: q[1], c: q[2], who: q[3], rep: q[4], part: q[5], kind: q[6], on: 1, ord: i }; if (q[7]) o.ask = q[7]; rec('quest', o); });
    rec('quest', JF.helpQuest(Q.length + 2));
    rec('quest', JF.littleQuest(Q.length + 3));
    // Prices in stars. A day of duties and Bible time is about 40 to 50 stars.
    var R = [
      ['30 minutes extra game time', '🎮', 100], ['Board game with a parent', '🎲', 120], ['Pick the family movie', '📺', 150],
      ['Ice cream treat', '🍦', 200], ['Stay up 30 minutes later on Saturday', '🦉', 250], ['Choose Friday dinner', '🍕', 300],
      ['Trip to the playground or pool', '🏊', 400]
    ];
    R.forEach(function (r, i) { rec('reward', { id: 'r' + (i + 1), title: r[0], emoji: r[1], c: r[2], on: 1 }); });
    rec('fgoal', { id: 'g1', title: 'Family movie night', emoji: '🍿', target: 1000, from: today });
    rec('set', { id: 'main', coinRp: 100, econFrom: econFrom, jarGive: 10, jarSave: 30, jarSpend: 60, verse: 'As for me and my household, we will serve the Lord.', verseRef: 'Joshua 24:15', sound: 1 });
    return out;
  }
  function demo(JF) {
    var today = JF.dayOf();
    var fam = [
      { id: 'dad', name: 'Papa', role: 'parent', emoji: '🦁', color: '#0F9E8E', bday: '1980-02-02' },
      { id: 'mum', name: 'Mama', role: 'parent', emoji: '🌻', color: '#E2577A', bday: '1982-09-09' },
      { id: 'leo', name: 'Leo', role: 'kid', emoji: '🐉', color: '#3E6FE0', bday: '2015-08-21', read: 'older' },
      { id: 'mia', name: 'Mia', role: 'kid', emoji: '🦄', color: '#9A5BE0', bday: JF.addDays(today, 9).replace(/^\d{4}/, '2020'), read: 'younger' }
    ];
    var base = JF.parseDay(today).getTime() - 7 * 36e5; // start of the Jakarta day
    var out = seed(JF, fam, JF.addDays(today, -6), 'dad', base - 8 * 864e5);
    function at(dayOff, h, mm) { return base + dayOff * 864e5 + (h * 60 + (mm || 0)) * 6e4; }
    // Quests count at once. notYet is a parent's "Not yet" afterwards.
    function done(m, q, c, title, emoji, dOff, h, notYet, extra) {
      var d = { q: q, m: m, day: JF.addDays(today, dOff), c: c, title: title, emoji: emoji };
      if (extra) for (var k in extra) d[k] = extra[k];
      var e = { id: JF.uid('e'), ts: at(dOff, h), by: m, k: 'done', d: d };
      out.push(e);
      if (notYet) out.push({ id: JF.uid('e'), ts: at(dOff, h + 1), by: 'dad', k: 'rev', d: { e: e.id, ok: 0, why: notYet } });
      return e;
    }
    function bible(m, what, dOff, h, note) {
      var day = JF.addDays(today, dOff), pl = JF.planFor(day); if (!pl || day < pl.from || day > pl.to) return; // only days of a plan
      var d = { m: m, day: day, plan: pl.id, what: what };
      if (note) d.note = note;
      out.push({ id: JF.uid('e'), ts: at(dOff, h), by: m, k: 'bible', d: d });
    }
    for (var d = -5; d <= -1; d++) {
      done('leo', 'q1', 5, 'Make your bed', '🛏️', d, 6);
      done('leo', 'q8', 10, 'Read for 20 minutes', '📖', d, 19);
      if (d > -3) done('mia', 'q6', 10, 'Tidy your room', '🧸', d, 18);
    }
    done('leo', 'q1', 5, 'Make your bed', '🛏️', 0, 6);
    done('leo', 'q3', 20, 'Feed the cat', '🐱', 0, 6, '', { kind: 'job' });
    done('mia', 'q1', 5, 'Make your bed', '🛏️', 0, 7, 'Not finished yet');
    done('mia', 'q9', 5, 'Pray before bed', '🙏', -1, 20, '', { thanks: ['family', 'cat', 'l:lt1'] });
    done('mia', 'qlittle', 5, 'Take care of my little ones', '🧸', -1, 8, '', { kind: 'duty', little: [{ id: 'lt1', did: ['fed', 'hug'] }, { id: 'lt2', did: ['bed'] }] });
    done('mia', 'q3', 20, 'Feed the cat', '🐱', -2, 7, '', { kind: 'job' });
    done('leo', 'q12', 100, 'Help wash the car', '🚗', -4, 10, '', { kind: 'job' });
    done('leo', 'qhelp', 10, 'Help someone today', '🤝', -1, 16, '', { text: 'Carried the shopping bags' });
    out.push({ id: JF.uid('e'), ts: at(-4, 17), by: 'leo', k: 'jar', d: { m: 'leo', give: 10, save: 30, spend: 60 } });
    out.push({ id: JF.uid('e'), ts: at(-1, 9), by: 'dad', k: 'cash', d: { m: 'leo', c: 10, rp: 1000, jar: 'give' } });
    for (var bd = -4; bd <= -1; bd++) { bible('leo', 'read', bd, 7); bible('leo', 'pray', bd, 7); }
    // A paid job that waits for a parent, and one answer to the family question.
    done('mia', 'q13', 30, 'Sweep the porch', '🧹', -1, 17, '', { kind: 'job', need: 1 });
    var tp = JF.planFor(today);
    out.push({ id: JF.uid('e'), ts: at(0, 1), by: 'leo', k: 'talk', d: { plan: tp ? tp.id : 'dec2026', day: today, m: 'leo', t: 'I want to share my snack with Mia.' } });
    bible('leo', 'note', -1, 7, 'Light helps me see where I am going. I want to be a light at school.');
    bible('leo', 'read', 0, 7);
    bible('mia', 'read', -2, 18); bible('mia', 'read', -1, 18); bible('mia', 'pray', -1, 20);
    var b = { id: JF.uid('e'), ts: at(-1, 20), by: 'leo', k: 'buy', d: { r: 'r2', m: 'leo', c: 120, cur: 'star', title: 'Board game with a parent', emoji: '🎲' } };
    out.push(b);
    out.push({ id: JF.uid('e'), ts: at(-2, 12), by: 'dad', k: 'bonus', d: { m: 'mia', c: 20, cur: 'star', why: 'Helped Grandma carry the shopping' } });
    out.push({ id: JF.uid('e'), ts: at(-3, 9), by: 'dad', k: 'bonus', d: { m: 'leo', c: 60, cur: 'star', why: 'Great school report' } });
    out.push({ id: JF.uid('e'), ts: at(-1, 10), by: 'dad', k: 'bonus', d: { m: 'leo', c: 3, cur: 'money', jar: 'save', why: 'Saving bonus' } });
    function rec(t, o) { o.t = t; out.push({ id: JF.uid('e'), ts: at(-6, 8) + out.length, by: 'mum', k: 'rec', d: o }); }
    rec('goal', { id: 'gl1', m: 'leo', title: 'New comic book', emoji: '📚', rp: 50000 });
    rec('little', { id: 'lt1', m: 'mia', name: 'Bun', emoji: '🐰' });
    rec('little', { id: 'lt2', m: 'mia', name: 'Teddy', emoji: '🧸' });
    rec('little', { id: 'lt3', m: 'leo', name: 'Rex', emoji: '🐶' });
    rec('ev', { id: 'v1', title: 'Leave for school', emoji: '🚐', day: JF.addDays(today, -30), time: '06:15', rep: 'weekly:1,2,3,4,5', who: 'leo,mia' });
    rec('ev', { id: 'v2', title: 'Swimming lesson', emoji: '🏊', day: JF.addDays(today, -30), time: '16:00', end: '17:00', rep: 'weekly:3', who: 'leo', place: 'Club pool' });
    rec('ev', { id: 'v3', title: 'Church', emoji: '⛪', day: JF.addDays(today, -30), time: '10:00', rep: 'weekly:7', who: 'dad,mum,leo,mia' });
    rec('ev', { id: 'v4', title: 'Dentist check-up', emoji: '🦷', day: JF.addDays(today, 2), time: '15:30', who: 'mia,mum', place: 'Dental clinic' });
    rec('ev', { id: 'v5', title: 'Tennis with friends', emoji: '🎾', day: JF.addDays(today, 1), time: '19:00', end: '21:00', who: 'dad' });
    rec('ev', { id: 'v6', title: 'Mia in bed', emoji: '🌙', day: JF.addDays(today, -30), time: '20:00', rep: 'daily', who: 'mia' });
    [['Eggs', 'shop'], ['Milk', 'shop'], ['Rice 5 kg', 'shop'], ['Cat food', 'shop'], ['Bananas', 'shop', 1]].forEach(function (x, i) { rec('item', { id: 'i' + i, list: 'shop', text: x[0], done: x[2] || 0 }); });
    rec('item', { id: 't1', list: 'todo', text: 'Pay school fees', who: 'mum', due: JF.addDays(today, 3) });
    rec('item', { id: 't2', list: 'todo', text: 'Fix the bathroom tap', who: 'dad' });
    rec('item', { id: 'n1', list: 'info', title: 'School', text: 'Pick-up gate opens at 2:30 pm. Uniform: batik on Fridays.' });
    rec('item', { id: 'n2', list: 'info', title: 'Doctors', text: 'Paediatrician and dentist numbers go here.', priv: 1 });
    rec('pray', { id: 'p1', text: 'For Grandma\'s knee to heal well', by: 'mia' });
    rec('pray', { id: 'p3', text: 'For our trip to the beach on Saturday', by: 'leo' });
    rec('pray', { id: 'p2', text: 'Thank You for a safe trip home', by: 'dad', ans: 1 });
    return out.map(JF.toRow);
  }
  root.JFSeed = { seed: seed, demo: demo };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.JFSeed;
})(this);
