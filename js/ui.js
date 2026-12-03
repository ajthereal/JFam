/* JFam UI helpers: escaping, sheets, toasts, sound, confetti, chips. */
(function () {
  'use strict';
  var U = window.U = {};
  U.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  U.$ = function (s, el) { return (el || document).querySelector(s); };
  U.$$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  function drop(el) { if (el && el.parentNode) el.parentNode.removeChild(el); }
  U.drop = drop;

  /* toast */
  var tt;
  U.toast = function (msg, err) {
    drop(U.$('.toast'));
    var t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); clearTimeout(tt); tt = setTimeout(function () { drop(t); }, err ? 6000 : 2600);
  };

  /* bottom sheet */
  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  var ret = null, keyFn = null;
  U.sheet = function (title, body, opts) {
    opts = opts || {};
    var open = U.$('.veil');
    var from = open ? ret : document.activeElement; // keep the first opener when one sheet replaces another
    closeNow();
    ret = from;
    var v = document.createElement('div'); v.className = 'veil';
    v.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + U.esc(title) + '" tabindex="-1"><div class="grab"></div><div class="hd"><h2>' + U.esc(title) + '</h2><button class="iconbtn" data-close aria-label="Close"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="bd">' + body + '</div></div>';
    v.addEventListener('click', function (e) {
      if (e.target === v || e.target.closest('[data-close]')) { U.closeSheet(); return; }
      var c = e.target.closest('[data-chip]');
      if (c) {
        var g = c.closest('[data-group]'), multi = g && g.hasAttribute('data-multi');
        if (multi) c.classList.toggle('on');
        else { U.$$('[data-chip]', g).forEach(function (x) { x.classList.toggle('on', x === c); }); }
        if (g) U.$$('[data-chip]', g).forEach(function (x) { x.setAttribute('aria-pressed', x.classList.contains('on') ? 'true' : 'false'); });
        if (opts.onChip) opts.onChip(g ? g.getAttribute('data-group') : '', c.getAttribute('data-chip'), v);
      }
    });
    keyFn = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); U.closeSheet(); return; }
      if (e.key !== 'Tab') return;
      var list = U.$$(FOCUSABLE, v).filter(function (x) { return x.offsetParent !== null; });
      if (!list.length) { e.preventDefault(); return; }
      var first = list[0], last = list[list.length - 1], a = document.activeElement;
      if (!v.contains(a)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && (a === first || a === U.$('.sheet', v))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', keyFn);
    U.$$('[data-chip]', v).forEach(function (x) { x.setAttribute('aria-pressed', x.classList.contains('on') ? 'true' : 'false'); });
    document.body.appendChild(v);
    var sh = U.$('.sheet', v); if (sh) sh.focus({ preventScroll: true });
    var first = U.$('input[autofocus]', v); if (first) setTimeout(function () { if (document.body.contains(first)) first.focus(); }, 250);
    return v;
  };
  function closeNow() {
    U.$$('.veil').forEach(drop);
    if (keyFn) { document.removeEventListener('keydown', keyFn); keyFn = null; }
  }
  U.closeSheet = function () {
    var had = !!U.$('.veil');
    closeNow();
    if (had && ret && document.body.contains(ret) && ret.focus) { try { ret.focus({ preventScroll: true }); } catch (e) {} }
    ret = null;
  };
  // A small yes/no sheet, used instead of the browser's own confirm box.
  U.confirm = function (title, text, yes, onYes, no) {
    var v = U.sheet(title, '<p style="font-weight:650;margin-top:0">' + U.esc(text) + '</p><div class="foot"><button class="btn alt" data-close>' + U.esc(no || 'Not now') + '</button><button class="btn" data-x="yes">' + U.esc(yes || 'Yes') + '</button></div>');
    U.$('[data-x="yes"]', v).onclick = function () { U.closeSheet(); onYes(); };
    return v;
  };
  U.chips = function (group, list, sel, multi) {
    sel = [].concat(sel == null ? [] : sel).map(String);
    return '<div class="chips" data-group="' + group + '"' + (multi ? ' data-multi' : '') + '>' + list.map(function (o) {
      return '<button type="button" class="chip' + (sel.indexOf(String(o[0])) >= 0 ? ' on' : '') + '" data-chip="' + U.esc(o[0]) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  };
  U.readChips = function (root, group) { return U.$$('[data-group="' + group + '"] [data-chip].on', root).map(function (b) { return b.getAttribute('data-chip'); }); };
  // Words for the emoji pickers, so a screen reader says "Pick cat" and not the symbol.
  var NAMES = {};
  ('🛏️ bed|🪥 toothbrush|⏰ alarm clock|🎒 school bag|📚 books|✏️ pencil|🧸 teddy bear|🍽️ plate|🧺 laundry|🧹 broom|🪴 plant|🐱 cat|🚿 shower|📖 open book|🙏 praying hands|🌙 moon|🚗 car|🗑️ bin|👟 shoe|🥦 broccoli|🎹 piano|🏃 running|💧 water drop|⭐ star|' +
    '🎮 game controller|📺 television|🍦 ice cream|🍕 pizza|🎲 dice|🦉 owl|🏊 swimming|🎁 gift|🧁 cupcake|🛝 slide|🎨 paint|🍿 popcorn|🧋 bubble tea|⚽ football|🎟️ ticket|' +
    '📅 calendar|🚐 van|🏫 school|⛪ church|🎾 tennis|🦷 tooth|🩺 doctor|🎂 birthday cake|✈️ plane|🛒 shopping cart|👵 grandma|🎉 party|📝 note|' +
    '🦁 lion|🌻 sunflower|🐉 dragon|🦄 unicorn|🐻 bear|🐼 panda|🦊 fox|🐯 tiger|🐨 koala|🐸 frog|🦋 butterfly|🐬 dolphin|🦖 dinosaur|🐧 penguin|🌸 blossom|' +
    '🧱 brick|🚲 bicycle|🎧 headphones|🛹 skateboard|🏖️ beach|🎳 bowling|🎡 big wheel|⛺ tent|🐷 piggy bank|🏡 house').split('|').forEach(function (x) { var i = x.indexOf(' '); NAMES[x.slice(0, i)] = x.slice(i + 1); });
  U.emojiName = function (e) { return NAMES[e] || ''; };
  U.emojis = function (group, list, sel) {
    if (sel && list.indexOf(sel) < 0) list = [sel].concat(list);
    return '<div class="emo" data-group="' + U.esc(group) + '">' + list.map(function (e) {
      var w = NAMES[e];
      return '<button type="button" data-chip="' + U.esc(e) + '" class="' + (e === sel ? 'on' : '') + '" aria-label="' + U.esc(w ? 'Pick ' + w : 'Pick this') + '">' + U.esc(e) + '</button>';
    }).join('') + '</div>';
  };
  U.val = function (root, name) { var el = U.$('[name="' + name + '"]', root); return el ? String(el.value || '').trim() : ''; };

  /* sound: a tiny coin chime made with Web Audio, no files */
  var ac;
  U.soundOn = function () { try { return localStorage.getItem('jf-sound') !== '0'; } catch (e) { return true; } };
  U.chime = function (kind) {
    if (!U.soundOn()) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      var notes = kind === 'big' ? [784, 988, 1175, 1568] : kind === 'soft' ? [660] : [988, 1319];
      notes.forEach(function (f, i) {
        var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.09;
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
        o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.4);
      });
    } catch (e) {}
  };

  /* confetti */
  U.confetti = function (n) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var c = document.createElement('canvas'); c.className = 'confetti'; document.body.appendChild(c);
    var dpr = window.devicePixelRatio || 1, W = innerWidth, H = innerHeight; c.width = W * dpr; c.height = H * dpr;
    var x = c.getContext('2d'); x.scale(dpr, dpr);
    var cols = ['#2F6FDB', '#12A594', '#F5A524', '#E5484D', '#FFD66B', '#6C9BF2'], P = [];
    for (var i = 0; i < (n || 140); i++) P.push({ x: W / 2 + (Math.random() - .5) * 80, y: H * .45, vx: (Math.random() - .5) * 14, vy: -Math.random() * 15 - 5, r: Math.random() * 6 + 4, a: Math.random() * 6, va: (Math.random() - .5) * .3, c: cols[i % cols.length] });
    var t0 = performance.now();
    (function f(t) {
      var k = (t - t0) / 1000; x.clearRect(0, 0, W, H);
      P.forEach(function (p) { p.vy += .45; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.globalAlpha = Math.max(0, 1 - k / 2.2); x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); });
      if (k < 2.2) requestAnimationFrame(f); else drop(c);
    })(t0);
  };

  /* celebration card */
  U.celebrate = function (emoji, title, text, done) {
    var d = document.createElement('div'); d.className = 'cele';
    d.innerHTML = '<div class="box" role="alertdialog" aria-label="' + U.esc(title) + '"><div class="em">' + U.esc(emoji) + '</div><h2>' + U.esc(title) + '</h2><p class="mute" style="font-weight:650;margin:0 0 18px">' + U.esc(text) + '</p><button class="btn wide">Yay!</button></div>';
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('button')) { drop(d); if (done) done(); } });
    document.body.appendChild(d); U.confetti(); U.chime('big');
  };

  U.standalone = function () { return !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)); };
})();
