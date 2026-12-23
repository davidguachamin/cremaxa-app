/* Cremaxa companion app v1 (PWA, local-first: all data stays on the phone). */
(function () {
  'use strict';

  // ---------- config ----------
  var CFG = {
    shop: 'https://cremaxa.com',
    product: 'https://cremaxa.com/products/red-light-therapy-mask',
    utm: 'utm_source=cremaxa-app&utm_medium=app',
    support: 'hello@cremaxa.com',
    // Registration sends name + email to Klaviyo (list R9E2YT) only when this is true
    // and the customer ticks the consent box. Off until David approves going live.
    klaviyoEnabled: false,
    klaviyoCompany: 'W5wTDV',
    klaviyoList: 'R9E2YT'
  };
  var COLOURS = [
    { id: 'red', name: 'Red', c: '#e0342b' },
    { id: 'blue', name: 'Blue', c: '#2f6df0' },
    { id: 'other', name: 'Another colour', c: '#b9a6ff' },
    { id: 'cycle', name: 'Auto cycle', c: 'conic-gradient(#e0342b,#f2c230,#3ac06b,#2f6df0,#9b51e0,#e0342b)' }
  ];
  var DAY = ['M', 'T', 'W', 'T', 'F', 'S', 'S']; // Monday first
  var KEY = 'cremaxa-app-v1';

  // ---------- state ----------
  var S = load();
  function blank() {
    return { v: 1, onboarded: false, name: '', mode: 'nophoto', safety: {}, safetyFlag: false,
      days: [0, 2, 4], minutes: 10, colour: 'red', sessions: [], checkins: [], notes: [],
      registered: null, created: new Date().toISOString() };
  }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) {}
    return blank();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  // ---------- helpers ----------
  var $app = document.getElementById('app');
  var $tabs = document.getElementById('tabs');
  // centre timer button in the bottom menu (23 Dec 2026): the session timer is one tap away from every main screen
  var $bar = document.getElementById('bar');
  var ICON = {
    check: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5V21h16"/>',
    truck: '<path d="M3 6h11v10H3z"/><path d="M14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>',
    clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15z"/><path d="M10 21h4"/>',
    cam: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.300"/>',
    mail: '<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="M4.500 7.500L12 13l7.500-5.500"/>',
    save: '<path d="M12 4v11M7.500 10.500L12 15l4.500-4.500"/><path d="M5 19.500h14"/>',
    restore: '<path d="M4.500 12a7.500 7.500 0 1 0 2.400-5.500"/><path d="M4.500 4v4h4"/>',
    trash: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7"/>',
    share: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>'
  };
  function I(n) { return '<svg class="i" viewBox="0 0 24 24">' + (ICON[n] || '') + '</svg>'; }
  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dkey(d) { d = new Date(d); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dow(d) { return (new Date(d).getDay() + 6) % 7; } // 0 = Monday
  function startOfWeek(d) { d = new Date(d); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - dow(d)); return d; }
  function fmtDate(d) { return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); }
  function toast(msg) {
    [].forEach.call(document.querySelectorAll('.toast'), function (x) { x.remove(); });
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600);
  }
  function link(path, content) { return CFG.shop + path + (path.indexOf('?') > -1 ? '&' : '?') + CFG.utm + (content ? '&utm_content=' + content : ''); }
  // the dark top bar lives outside #app; each view sets its right-hand side
  function top(right) {
    $bar.innerHTML = '<span></span><img src="icons/logo-dark.png" alt="Cremaxa"><span>' + (right || '') + '</span>';
    return '';
  }
  // main pages: streak on the left, weekly check-in on the right
  function topMain() {
    var n = weekStreak(), due = checkinDue();
    $bar.innerHTML = '<span><a class="chip" href="#progress" aria-label="' + n + '-week streak"><svg viewBox="0 0 24 24"><path d="M12.6 2c.5 3.6-1.4 5-3.1 7C8 10.8 6.5 12.5 6.5 15.2A5.7 5.7 0 0 0 12.2 21c3.3 0 5.800-2.500 5.800-5.800 0-2.400-1.100-4.300-2.300-5.800-.3 1.300-.9 2.100-1.800 2.700C14.400 8.500 14.300 4.700 12.600 2z"/></svg>' + n + '</a></span>' +
      '<img src="icons/logo-dark.png" alt="Cremaxa"><span><a class="rb' + (due ? ' due' : '') + '" href="#checkin" aria-label="Weekly check-in' + (due ? ', due now' : '') + '">' + I('check') + '</a></span>';
    return '';
  }
  // dark page heading that runs up behind the top bar
  function band(kicker, title) { return '<div class="band"><div class="kicker">' + kicker + '</div><h1>' + title + '</h1></div>'; }
  window.addEventListener('scroll', function () { $bar.classList.toggle('stuck', window.scrollY > 6); }, { passive: true });

  // ---------- stats ----------
  function sessionDays() { var m = {}; S.sessions.forEach(function (s) { m[dkey(s.t)] = (m[dkey(s.t)] || 0) + 1; }); return m; }
  function totalMinutes() { return S.sessions.reduce(function (a, s) { return a + (s.min || 0); }, 0); }
  function weekCount(weekStart) {
    var end = new Date(weekStart); end.setDate(end.getDate() + 7);
    var days = {};
    S.sessions.forEach(function (s) { var t = new Date(s.t); if (t >= weekStart && t < end) days[dkey(t)] = 1; });
    return Object.keys(days).length;
  }
  function target() { return Math.max(1, S.days.length); }
  // S.goals remembers the weekly goal over time, so changing the plan never rewrites past weeks
  function targetFor(w) { var n = target(); (S.goals || []).forEach(function (g, i) { if (!i || new Date(g.t) <= w) n = g.n; }); return n; }
  function setDays(days) {
    var now = startOfWeek(new Date()).toISOString(), g = S.goals || [{ t: S.created || now, n: target() }];
    if (g.length > 1 && g[g.length - 1].t === now) g.pop();
    S.days = days.sort(); g.push({ t: now, n: target() }); S.goals = g;
  }
  // Week streak with streak savers (Duolingo-style): everyone starts with 1 saver and earns 1 more
  // for every 4 weeks that meet the plan (max 2). A missed week uses a saver instead of resetting the streak.
  // The current week counts once met and never breaks the streak while it is still running.
  function streakInfo() {
    var out = { n: 0, bank: 1, savedLast: false };
    if (!S.sessions.length) return out;
    var first = S.sessions.reduce(function (a, x) { return x.t < a ? x.t : a; }, S.sessions[0].t);
    var w = startOfWeek(first), cur = startOfWeek(new Date()), met = 0;
    for (var i = 0; i < 260 && w < cur; i++) {
      if (weekCount(w) >= targetFor(w)) { out.n++; met++; if (met % 4 === 0) out.bank = Math.min(2, out.bank + 1); out.savedLast = false; }
      else if (out.n > 0 && out.bank > 0) { out.bank--; out.savedLast = true; }
      else { out.n = 0; out.savedLast = false; }
      w.setDate(w.getDate() + 7);
    }
    if (weekCount(cur) >= target()) out.n++;
    return out;
  }
  function weekStreak() { return streakInfo().n; }
  function saverLine(si) { return si.bank + ' streak saver' + (si.bank === 1 ? '' : 's'); }
  function weeksSinceStart() {
    if (!S.sessions.length) return 0;
    var first = S.sessions.reduce(function (a, s) { return s.t < a ? s.t : a; }, S.sessions[0].t);
    return Math.floor((Date.now() - new Date(first)) / 604800000);
  }
  function doneToday() { return !!sessionDays()[dkey(new Date())]; }
  function plannedToday() { return S.days.indexOf(dow(new Date())) > -1; }
  function nextPlanned() {
    for (var i = 1; i <= 7; i++) { var d = new Date(); d.setDate(d.getDate() + i); if (S.days.indexOf(dow(d)) > -1) return d; }
    return null;
  }
  function checkinDue() {
    if (!S.checkins.length) return S.sessions.length >= 1;
    var last = new Date(S.checkins[S.checkins.length - 1].t);
    return Date.now() - last > 6 * 86400000;
  }

  // ---------- router ----------
  var timerState = null;
  function route() {
    if (timerState && location.hash !== '#session') stopTimer(true);
    var r = (location.hash || '#home').slice(1);
    if (!S.onboarded) r = 'onboard';
    if (PREVIEW && LOCKED.indexOf(r) > -1) r = 'unlock';
    if (r !== 'settings') me.open = '';
    document.body.classList.toggle('sess', r === 'session');
    document.body.classList.toggle('rt-home', r === 'home');
    var showTabs = ['home', 'progress', 'learn', 'shop', 'settings'].indexOf(r) > -1;
    $tabs.hidden = !showTabs; document.body.classList.toggle('no-tabs', !showTabs);
    [].forEach.call($tabs.querySelectorAll('a'), function (a) { a.classList.toggle('on', a.dataset.tab === r); });
    if (showTabs) { document.getElementById('av').textContent = ((S.name || 'C').trim()[0] || 'C').toUpperCase(); $tabs.querySelector('.dot').hidden = !checkinDue(); }
    (VIEWS[r] || VIEWS.home)();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  function go(h) { if (location.hash === h) route(); else location.hash = h; }

  // ---------- onboarding ----------
  var ob = { step: 0 };
  var SAFETY = [
    { id: 'pregnant', q: 'Are you pregnant or breastfeeding?' },
    { id: 'epilepsy', q: 'Do you have epilepsy, or are you sensitive to flashing or bright light?' },
    { id: 'meds', q: 'Are you taking medicine or using skincare that makes skin sensitive to light (for example isotretinoin or some antibiotics)?' },
    { id: 'eyes', q: 'Do you have an eye condition?' },
    { id: 'skin', q: 'Are you being treated by a doctor for a skin condition, or do you have broken or irritated skin on your face?' }
  ];
  var VIEWS = {};
  // light sensitivity (epilepsy question): no colour-changing auto cycle, anywhere
  function lightRisk() { return S.safety && S.safety.epilepsy === true; }
  function safeColour() { if (lightRisk() && S.colour === 'cycle') { S.colour = 'red'; save(); } }
  // any "yes": a one-time "my GP says it is fine" confirmation before the first session
  function needsGp() { return S.safetyFlag && !S.gpOk; }
  VIEWS.onboard = function () {
    var steps = '<div class="steps">' + [0, 1, 2, 3, 4].map(function (i) { return '<i class="' + (i <= ob.step ? 'on' : '') + '"></i>'; }).join('') + '</div>';
    var body = '';
    if (ob.step === 0) {
      body = '<div class="kicker">Welcome</div><h1>Your Cremaxa routine starts here</h1>' +
        '<p class="lead">Guided sessions, gentle reminders and a private place to follow how your skin feels. Free with your mask.</p>' +
        '<div class="spacer"></div><label class="field"><span>What should we call you? (optional)</span><input id="nm" autocomplete="given-name" value="' + h(S.name) + '" placeholder="First name"></label>' +
        '<div class="card"><div class="row"><b>Private by default.</b></div><p class="muted">Everything you add stays on this phone. Nothing is shared unless you choose to register your mask.</p></div>' +
        '<button class="btn" id="next">Get started</button><div class="spacer"></div>' + restoreBtn('Restore a backup');
    } else if (ob.step === 1) {
      body = '<div class="kicker">Before your first session</div><h1>A few quick safety questions</h1><p class="muted">So we can let you know if it is worth checking with your GP first.</p><div class="spacer"></div>' +
        SAFETY.map(function (q) {
          var v = S.safety[q.id];
          return '<div class="card"><h3>' + q.q + '</h3><div class="yn" data-q="' + q.id + '"><button class="' + (v === false ? 'on' : '') + '" data-v="0">No</button><button class="' + (v === true ? 'on' : '') + '" data-v="1">Yes</button></div></div>';
        }).join('') +
        '<div id="sf"></div><button class="btn" id="next" ' + (SAFETY.every(function (q) { return typeof S.safety[q.id] === 'boolean'; }) ? '' : 'disabled') + '>Continue</button>';
    } else if (ob.step === 2) {
      body = '<div class="kicker">Tracking</div><h1>How would you like to follow your progress?</h1><p class="muted">You can change this at any time in Me.</p><div class="spacer"></div>' +
        choice('nophoto', 'Photo-free', 'A 30-second weekly skin check-in, notes and a session calendar. The camera is never used.') +
        choice('photo', 'Photo diary', 'Everything in photo-free, plus private selfies in the same light each time. Photos stay on this phone.') +
        '<button class="btn" id="next">Continue</button>';
    } else if (ob.step === 3) {
      body = '<div class="kicker">Your plan</div><h1>Which days suit you?</h1><p class="muted">Most people aim for 3 to 5 sessions a week.</p><div class="spacer"></div>' +
        '<div class="days" id="days">' + DAY.map(function (d, i) { return '<button data-d="' + i + '" class="' + (S.days.indexOf(i) > -1 ? 'on' : '') + '" aria-label="' + ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][i] + '">' + d + '</button>'; }).join('') + '</div>' +
        '<h2>Session length</h2><div class="seg" id="len"><button data-m="10" class="' + (S.minutes === 10 ? 'on' : '') + '">10 min</button><button data-m="15" class="' + (S.minutes === 15 ? 'on' : '') + '">15 min</button></div>' +
        '<p class="small" style="margin-top:8px">The mask guide recommends 10 to 15 minutes.</p><div class="spacer"></div>' +
        '<button class="btn" id="next" ' + (S.days.length ? '' : 'disabled') + '>Continue</button>';
    } else {
      body = '<div class="kicker">Optional</div><h1>Register your mask</h1><p class="muted">Get care tips, warranty support and member offers by email. You can skip this.</p><div class="spacer"></div>' +
        '<label class="field"><span>Email</span><input id="em" type="email" autocomplete="email" placeholder="you@example.com"></label>' +
        '<label class="field"><span>Order number (optional)</span><input id="on" inputmode="numeric" placeholder="#1012"></label>' +
        '<label class="check"><input type="checkbox" id="cons"> I agree to receive emails from Cremaxa. I can unsubscribe at any time.</label><div class="spacer"></div>' +
        '<button class="btn" id="reg">Register and finish</button><div class="spacer"></div><button class="btn ghost" id="skip">Skip for now</button>';
    }
    $app.innerHTML = top() + steps + body;
    bindOnboard();
  };
  function choice(v, t, d) { return '<button class="choice ' + (S.mode === v ? 'on' : '') + '" data-mode="' + v + '"><span class="dot"></span><span><h3>' + t + '</h3><span class="muted">' + d + '</span></span></button>'; }
  function bindOnboard() {
    var next = document.getElementById('next');
    if (ob.step === 0) bindRestore();
    if (ob.step === 0) next.onclick = function () { S.name = document.getElementById('nm').value.trim().slice(0, 40); save(); ob.step = 1; route(); };
    if (ob.step === 1) {
      [].forEach.call($app.querySelectorAll('.yn button'), function (b) {
        b.onclick = function () { S.safety[b.parentNode.dataset.q] = b.dataset.v === '1'; save(); var y = window.scrollY; VIEWS.onboard(); window.scrollTo(0, y); };
      });
      var anyYes = SAFETY.some(function (q) { return S.safety[q.id] === true; });
      if (anyYes) document.getElementById('sf').innerHTML = '<div class="warn"><b>Please check with your GP or pharmacist before using the mask.</b> One or more of your answers means LED light may not suit you right now. You can still explore the app.</div><div class="spacer"></div>';
      next.onclick = function () { S.safetyFlag = anyYes; if (anyYes) S.gpOk = false; safeColour(); save(); ob.step = 2; route(); };
    }
    if (ob.step === 2) {
      [].forEach.call($app.querySelectorAll('.choice'), function (b) { b.onclick = function () { S.mode = b.dataset.mode; save(); VIEWS.onboard(); }; });
      next.onclick = function () { ob.step = 3; route(); };
    }
    if (ob.step === 3) {
      [].forEach.call($app.querySelectorAll('#days button'), function (b) {
        b.onclick = function () { var d = +b.dataset.d, i = S.days.indexOf(d); if (i > -1) S.days.splice(i, 1); else S.days.push(d); S.days.sort(); save(); VIEWS.onboard(); };
      });
      [].forEach.call($app.querySelectorAll('#len button'), function (b) { b.onclick = function () { S.minutes = +b.dataset.m; save(); VIEWS.onboard(); }; });
      next.onclick = function () { ob.step = 4; route(); };
    }
    if (ob.step === 4) {
      document.getElementById('skip').onclick = finishOnboard;
      document.getElementById('reg').onclick = function () {
        var em = document.getElementById('em').value.trim(), on = document.getElementById('on').value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return toast('Please enter a valid email');
        if (!document.getElementById('cons').checked) return toast('Please tick the box to agree to emails');
        register(em, on).then(finishOnboard);
      };
    }
  }
  function finishOnboard() { S.onboarded = true; save(); go('#home'); toast('You are all set' + (S.name ? ', ' + S.name : '') + '!'); }
  function register(email, order) {
    S.registered = { email: email, order: order, t: new Date().toISOString(), sent: false }; save();
    if (!CFG.klaviyoEnabled) return Promise.resolve();
    var body = { data: { type: 'subscription', attributes: { custom_source: 'Cremaxa app', profile: { data: { type: 'profile', attributes: {
      email: email, first_name: S.name || undefined, properties: { app_registered: true, order_number: order || undefined } } } } },
      relationships: { list: { data: { type: 'list', id: CFG.klaviyoList } } } } };
    return fetch('https://a.klaviyo.com/client/subscriptions/?company_id=' + CFG.klaviyoCompany, {
      method: 'POST', headers: { 'Content-Type': 'application/json', revision: '2024-10-15' }, body: JSON.stringify(body)
    }).then(function (r) { S.registered.sent = r.ok; save(); }).catch(function () {});
  }

  // ---------- home ----------
  VIEWS.home = function () {
    var hr = new Date().getHours(), greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
    var wk = weekCount(startOfWeek(new Date())), np = nextPlanned();
    var title = doneToday() ? 'Lovely work' : plannedToday() ? 'Your <span style="white-space:nowrap">' + S.minutes + '-minute</span> glow' : 'Rest day';
    // home hero v1-21 (23 Dec 2026): greeting, title, one big start button, the week as M-S dots
    var days = sessionDays(), w0 = startOfWeek(new Date()), dots = '';
    for (var di = 0; di < 7; di++) {
      var dd = new Date(w0); dd.setDate(dd.getDate() + di);
      var dk = dkey(dd), isT = dk === dkey(new Date()), dn = !!days[dk];
      var pl = !dn && S.days.indexOf(di) > -1 && dk >= dkey(new Date());
      dots += '<div class="' + (dn ? 'dn' : '') + (isT ? ' td' : '') + (pl ? ' pl' : '') + '"><i>' + (dn ? '✓' : '') + '</i>' + DAY[di] + '</div>';
    }
    var si = streakInfo();
    var togo = wk >= target() ? 'Weekly goal reached' : (target() - wk) + ' to go';
    $app.innerHTML = topMain() +
      '<section class="hero h4"><div class="kicker">' + greet + (S.name ? ', ' + h(S.name) : '') + '</div><h1>' + title + '</h1>' +
      '<button class="bigstart" id="start" aria-label="Start a ' + S.minutes + '-minute session">' + I('play') + '<span>' + (doneToday() ? 'Again' : 'Start') + '<small>' + S.minutes + ' min</small></span></button>' +
      '<div class="wk" aria-label="' + wk + ' of ' + target() + ' sessions this week">' + dots + '</div>' +
      '<div class="wks">' + wk + ' of ' + target() + ' this week · ' + togo + '</div>' +
      (PREVIEW ? '<div class="pv2"><a href="#unlock">Have a code?</a><a class="buy" href="' + link('/products/red-light-therapy-mask', 'preview-home') + '" target="_blank" rel="noopener">Get the mask →</a></div>' : '') +
      '</section>' +
      (S.safetyFlag ? '<div class="warn" style="margin-bottom:12px">Reminder: please check with your GP before using the mask. <a class="link" href="#settings" data-open="safety">Review answers</a></div>' : '') +
      '<div class="tiles">' +
        '<a class="tile' + (checkinDue() ? ' hot' : '') + '" href="#checkin"><span class="ic">' + I('check') + '</span>Check-in' + (checkinDue() ? '<em>1</em>' : '') + '</a>' +
        '<a class="tile" href="#note"><span class="ic">' + I('pen') + '</span>Add note</a>' +
        '<a class="tile" href="#guide"><span class="ic">' + I('book') + '</span>How to wear</a>' +
        '<a class="tile" href="' + link('/apps/track123', 'home-track') + '" target="_blank" rel="noopener"><span class="ic">' + I('truck') + '</span>Track order</a>' +
      '</div>' +
      '<div class="grid3"><div class="stat"><small>' + I('shield') + saverLine(si) + '</small><b>' + si.n + '</b><span>Week streak</span></div><div class="stat"><b>' + S.sessions.length + '</b><span>Sessions</span></div><div class="stat"><b>' + totalMinutes() + '</b><span>Minutes</span></div></div>' +
      (si.savedLast ? '<div class="ok" style="margin-bottom:12px">' + I('shield') + ' A streak saver covered last week, so your ' + si.n + '-week streak is safe. Aim for your ' + target() + ' sessions this week.</div>' : '') +
      '<h2>Routines</h2><div class="routines">' + ROUTINES.filter(function (r) { return !(lightRisk() && r.colour === 'cycle'); }).map(function (r) {
        var c = colourOf(r.colour);
        return '<button class="rt" data-r="' + r.id + '"><i style="--c:' + (r.colour === 'cycle' ? '#e0342b' : c.c) + ';background:' + c.c + '"></i><b>' + r.name + '</b><span>' + c.name + ' · ' + r.min + ' min</span></button>';
      }).join('') + '</div>' +
      (lightRisk() ? '<p class="small" style="margin:-4px 0 12px">Colour ritual is hidden because you told us you have epilepsy or light sensitivity.</p>' : '') +
      (checkinDue() ? '<div class="card"><div class="kicker">30 seconds</div><h3 style="margin:4px 0 6px">Weekly skin check-in</h3><p class="muted">Rate how your skin looks and feels this week.</p><div class="spacer"></div><a class="btn dark" href="#checkin">Do my check-in</a></div>' : '') +
      '<div class="card"><div class="ch"><h3>This week</h3><a class="small" href="#progress" style="font-weight:700;color:var(--brand-dk)">See all</a></div>' + weekStrip() + '</div>' +
      '<div class="card"><h3 style="margin-bottom:6px">Quick tips</h3><ul class="list"><li>Cleanse and pat dry first. No make-up or sunscreen.</li><li>Hold the forehead button 3 to 5 seconds to switch on, then tap to change colour.</li><li>Wipe the inside with a soft dry cloth afterwards.</li></ul></div>';
    document.getElementById('start').onclick = startFlow;
    [].forEach.call($app.querySelectorAll('.rt'), function (b) {
      b.onclick = function () {
        var r = ROUTINES.filter(function (x) { return x.id === b.dataset.r; })[0];
        S.colour = r.colour; S.minutes = r.min; save(); toast(r.name + ' selected'); startFlow();
      };
    });
  };
  // one-tap routines (Therabody-style). Names only describe the session, no skin claims.
  var ROUTINES = [
    { id: 'morning', name: 'Morning radiance', colour: 'red', min: 10 },
    { id: 'evening', name: 'Evening calm', colour: 'blue', min: 10 },
    { id: 'deep', name: 'Deep glow', colour: 'red', min: 15 },
    { id: 'ritual', name: 'Colour ritual', colour: 'cycle', min: 15 }
  ];
  function colourOf(id) { return COLOURS.filter(function (c) { return c.id === id; })[0] || COLOURS[0]; }
  function startFlow() { if (needsGp()) { go('#gp'); return; } if (!S.guideSeen) { guide.step = 0; guide.from = 'start'; go('#guide'); } else go('#prep'); }
  // premium week badge: thin gold gradient ring on a dark disc, count in the centre
  function weekRing(done, goal) {
    var R = 24, C = 2 * Math.PI * R, f = Math.min(1, done / goal);
    return '<div class="ring-ki" aria-label="' + done + ' of ' + goal + ' sessions this week"><svg viewBox="0 0 60 60">' +
      '<defs><linearGradient id="gk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6E2B0"/><stop offset=".55" stop-color="#DEB25C"/><stop offset="1" stop-color="#A9802F"/></linearGradient></defs>' +
      '<circle cx="30" cy="30" r="' + R + '" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="3"/>' +
      '<circle cx="30" cy="30" r="' + R + '" fill="none" stroke="url(#gk)" stroke-width="3" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - f)).toFixed(1) + '" transform="rotate(-90 30 30)"/>' +
      '</svg><span><b>' + done + '</b><i>of ' + goal + '</i></span></div>';
  }
  function weekStrip() {
    var w = startOfWeek(new Date()), days = sessionDays(), out = '<div class="cal">';
    for (var i = 0; i < 7; i++) {
      var d = new Date(w); d.setDate(d.getDate() + i);
      var past = dkey(d) < dkey(new Date());
      var cls = 'd' + (days[dkey(d)] ? ' done' : '') + (S.days.indexOf(i) > -1 && !past && !days[dkey(d)] ? ' plan' : '') + (past && !days[dkey(d)] ? ' past' : '') + (dkey(d) === dkey(new Date()) ? ' today' : '');
      out += '<div><div class="h">' + DAY[i] + '</div><div class="' + cls + '">' + (days[dkey(d)] ? '✓' : d.getDate()) + '</div></div>';
    }
    return out + '</div>';
  }

  // ---------- wearing guide (NuFACE-style walkthrough before the first session) ----------
  var guide = { step: 0, from: 'learn' };
  var GUIDE = [
    { img: 'wear-1-cleanse', x: '62%', t: 'Cleanse and pat dry', d: 'Take off make-up and sunscreen, then pat your skin dry. A gentle serum underneath is optional.' },
    { img: 'wear-2-straps', x: '88%', t: 'Put it on and tighten the straps', d: 'Adjust the side straps at your ears until the mask sits snug.' },
    { img: 'wear-3-button', t: 'Switch on and choose a colour', d: 'Hold the forehead button for 3 to 5 seconds. Each tap changes the colour, and the 8th starts auto cycle, which changes colour by itself. Skip auto cycle if you have epilepsy or light sensitivity. Then close your eyes.' },
    { img: 'wear-4-relax', t: 'Lie back, eyes closed', d: 'Relax for 10 to 15 minutes. No reading or TV. The app times it and chimes at the end.' }
  ];
  function gsrc(g) { return 'img/' + g.img + '.jpg'; }
  VIEWS.guide = function (prev) {
    var i = guide.step, g = GUIDE[i], lastStep = i === GUIDE.length - 1;
    GUIDE.forEach(function (x) { new Image().src = gsrc(x); }); // ready before the next tap
    // full-screen photo story; the previous photo stays underneath so steps cross-fade
    $app.innerHTML = top() + '<section class="gd">' + (prev ? '<img class="gp" src="' + gsrc(prev) + '" style="--px:' + (prev.x || '50%') + '" alt="">' : '') + '<img class="gp in" src="' + gsrc(g) + '" style="--px:' + (g.x || '50%') + '" alt="">' +
      '<div class="gtop"><div class="gbars">' + GUIDE.map(function (_, k) { return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('') + '</div><a href="#home" id="gx">Skip</a></div>' +
      '<div class="gtxt"><div class="kicker">Step ' + (i + 1) + ' of ' + GUIDE.length + '</div><h1>' + g.t + '</h1><p>' + g.d + '</p>' +
      '<div class="gact">' + (i ? '<button class="gback" id="gb" aria-label="Back"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' : '') + '<button class="btn" id="gn">' + (lastStep ? (guide.from === 'start' ? 'I\'m ready, start' : 'Done') : 'Next') + '</button></div></div></section>';
    function finish() { S.guideSeen = true; save(); go(guide.from === 'start' ? '#prep' : '#home'); }
    document.getElementById('gn').onclick = function () { if (lastStep) return finish(); guide.step++; VIEWS.guide(g); };
    var gb = document.getElementById('gb'); if (gb) gb.onclick = function () { guide.step--; VIEWS.guide(g); };
    document.getElementById('gx').onclick = function (e) { e.preventDefault(); finish(); };
  };

  // ---------- session prep ----------
  VIEWS.prep = function () {
    if (needsGp()) return VIEWS.gp();
    safeColour();
    $app.innerHTML = top('<a class="link" href="#home">Close</a>') +
      band('Before you start', 'Get ready') + '' +
      '<div class="card stack">' +
      prepItem('Cleanse your face and pat it dry') +
      prepItem('Remove make-up and sunscreen') +
      prepItem('Optional: a gentle serum or sheet mask') +
      prepItem('Mask charged (green light when full)') + '</div>' +
      '<h2>Which colour will you use?</h2><div class="swatches">' + COLOURS.filter(function (c) { return !(lightRisk() && c.id === 'cycle'); }).map(function (c) {
        return '<button class="sw ' + (S.colour === c.id ? 'on' : '') + '" data-c="' + c.id + '"><i style="--c:' + c.c + ';background:' + c.c + '"></i>' + c.name + '</button>';
      }).join('') + '</div>' +
      (lightRisk() ? '<div class="warn" style="margin-top:10px">Auto cycle is switched off for you, because you told us you have epilepsy or light sensitivity. Choose one colour and stop after the 7th tap: the 8th tap starts the colour-changing mode.</div>'
        : '<p class="small" style="margin-top:8px">Tap the forehead button to move to the next colour. The 8th tap starts auto cycle, which changes colour by itself.</p>') +
      '<h2>How long?</h2><div class="seg" id="len"><button data-m="10" class="' + (S.minutes === 10 ? 'on' : '') + '">10 min</button><button data-m="15" class="' + (S.minutes === 15 ? 'on' : '') + '">15 min</button></div>' +
      '<div class="spacer"></div><button class="btn" id="go">Mask on, start timer</button>';
    [].forEach.call($app.querySelectorAll('.sw'), function (b) { b.onclick = function () { S.colour = b.dataset.c; save(); VIEWS.prep(); }; });
    [].forEach.call($app.querySelectorAll('#len button'), function (b) { b.onclick = function () { S.minutes = +b.dataset.m; save(); VIEWS.prep(); }; });
    [].forEach.call($app.querySelectorAll('.prep'), function (l) { l.onclick = function () { l.classList.toggle('on'); }; });
    document.getElementById('go').onclick = function () { initAudio(); go('#session'); };
  };
  // ---------- GP confirmation (any safety "yes") ----------
  VIEWS.gp = function () {
    var ep = lightRisk();
    $app.innerHTML = top('<a class="link" href="#home">Close</a>') +
      band('Before your first session', 'Please check with your GP') +
      '<div class="warn" style="margin-bottom:14px">One or more of your safety answers means LED light may not suit you. Please speak to your GP or pharmacist before using the mask.</div>' +
      (ep ? '<div class="card"><p style="margin:0">Because you told us you have <b>epilepsy or light sensitivity</b>, the colour-changing auto cycle is switched off in the app. If your GP says the mask is fine for you, use one steady colour only.</p></div>' : '') +
      '<label class="check" style="margin:14px 0"><input type="checkbox" id="gpc"> My GP or pharmacist has told me LED light is fine for me</label>' +
      '<button class="btn" id="gpgo" disabled>Continue</button><div class="spacer"></div>' +
      '<a class="btn ghost" href="#settings" data-open="safety">Review my answers</a>';
    var c = document.getElementById('gpc'), g = document.getElementById('gpgo');
    c.onchange = function () { g.disabled = !c.checked; };
    g.onclick = function () { if (!c.checked) return; S.gpOk = true; save(); startFlow(); };
  };
  function prepItem(t) { return '<label class="check prep"><input type="checkbox"> ' + t + '</label>'; }

  // ---------- timer ----------
  var audioCtx = null, wakeLock = null;
  function initAudio() { try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch (e) {} }
  function chime() {
    if (!audioCtx) return;
    [660, 880, 990].forEach(function (f, i) {
      var o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime + i * 0.35;
      o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + 1);
    });
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }
  // calm sound (23 Dec 2026): soft ocean waves + low pad, made in the browser, plays while the timer runs
  var calm = null;
  function calmStart() {
    initAudio(); if (!audioCtx || calm) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    var c = audioCtx, sr = c.sampleRate, len = sr * 8, F = Math.round(sr * 0.5), buf = c.createBuffer(2, len + F, sr);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch), last = 0;
      for (var i = 0; i < len + F; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
      for (var j = 0; j < F; j++) d[j] = d[j] * (j / F) + d[len + j] * (1 - j / F);
    }
    var now = c.currentTime, out = c.createGain(); out.gain.setValueAtTime(0.0001, now); out.gain.exponentialRampToValueAtTime(0.5, now + 4); out.connect(c.destination);
    var src = c.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = 0; src.loopEnd = len / sr;
    var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 0.4;
    var wave = c.createGain(); wave.gain.value = 0.55;
    var lfo = c.createOscillator(); lfo.frequency.value = 0.085;
    var lfoF = c.createGain(); lfoF.gain.value = 320; lfo.connect(lfoF); lfoF.connect(lp.frequency);
    var lfoG = c.createGain(); lfoG.gain.value = 0.35; lfo.connect(lfoG); lfoG.connect(wave.gain);
    src.connect(lp); lp.connect(wave); wave.connect(out);
    var pad = c.createGain(); pad.gain.value = 0.035; pad.connect(out);
    var oscs = [110, 164.81, 220.5].map(function (f) { var o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(pad); o.start(now); return o; });
    src.start(now); lfo.start(now);
    calm = { out: out, nodes: oscs.concat([src, lfo]) };
  }
  function calmStop() {
    if (!calm || !audioCtx) { calm = null; return; }
    var k = calm, t = audioCtx.currentTime; calm = null;
    try { k.out.gain.cancelScheduledValues(t); k.out.gain.setValueAtTime(Math.max(k.out.gain.value, 0.0001), t); k.out.gain.exponentialRampToValueAtTime(0.0001, t + 1.5); } catch (e) {}
    k.nodes.forEach(function (n) { try { n.stop(t + 1.6); } catch (e) {} });
  }
  function calmLabel() { return S.calm ? 'Calm sound: on' : 'Calm sound: off'; }
  function lockScreen() { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; }).catch(function () {}); } catch (e) {} }
  VIEWS.session = function () {
    if (needsGp()) { go('#gp'); return; }
    safeColour();
    var col = COLOURS.filter(function (c) { return c.id === S.colour; })[0] || COLOURS[0];
    // LED ring (option B, 2 Dec 2026): 40 lights like the LEDs inside the mask, switching off one by one
    var N = 40, total = S.minutes * 60, cyc = col.id === 'cycle';
    var glowCol = cyc ? '#e0342b' : col.c;
    timerState = { end: Date.now() + total * 1000, total: total, paused: false, left: total, colour: col.id };
    var dots = '';
    for (var i = 0; i < N; i++) {
      var an = i / N * 2 * Math.PI - Math.PI / 2, dc = cyc ? 'hsl(' + Math.round(i / N * 360) + ',85%,60%)' : col.c;
      dots += '<circle class="led" cx="' + (150 + 128 * Math.cos(an)).toFixed(1) + '" cy="' + (150 + 128 * Math.sin(an)).toFixed(1) + '" r="5.2" style="--d:' + dc + '"/>';
    }
    $app.innerHTML = top('<button class="link" id="x">End</button>') +
      '<div class="timer"><div class="ledring' + (cyc ? ' cyc' : '') + '" id="lr" style="--c:' + glowCol + '"><div class="glow"></div>' +
      '<svg viewBox="0 0 300 300" aria-hidden="true">' + dots + '</svg>' +
      '<div class="t"><b id="tm">' + mmss(total) + '</b><span>' + h(col.name) + ' light</span></div></div></div>' +
      '<p class="muted" style="text-align:center;margin:10px 0 18px" id="msg">Eyes closed. Each light goes out as time passes.</p>' +
      '<div style="text-align:center;margin:0 0 16px"><button class="calm' + (S.calm ? ' on' : '') + '" id="calm" aria-pressed="' + (S.calm ? 'true' : 'false') + '">' + I('play') + '<span>' + calmLabel() + '</span></button><div class="muted calmnote">Soft ocean waves for your session</div></div>' +
      '<div class="row"><button class="btn ghost" id="pause">Pause</button><button class="btn" id="done">Finish now</button></div>';
    lockScreen();
    if (S.calm) calmStart();
    document.getElementById('calm').onclick = function () {
      S.calm = !S.calm; save();
      if (S.calm && timerState && !timerState.paused) calmStart(); else calmStop();
      this.classList.toggle('on', S.calm); this.setAttribute('aria-pressed', S.calm ? 'true' : 'false'); this.querySelector('span').textContent = calmLabel();
    };
    var leds = $app.querySelectorAll('.led'), tm = document.getElementById('tm'), lr = document.getElementById('lr');
    function tick() {
      if (!timerState) return;
      if (!timerState.paused) {
        var left = Math.max(0, Math.round((timerState.end - Date.now()) / 1000));
        timerState.left = left;
        tm.textContent = mmss(left);
        var lit = Math.ceil(left / total * N);
        for (var k = 0; k < N; k++) leds[k].classList.toggle('off', k >= lit);
        if (left <= 0) { calmStop(); chime(); return complete(total); }
      }
      timerState.raf = setTimeout(tick, 250);
    }
    tick();
    document.getElementById('pause').onclick = function () {
      if (!timerState) return;
      timerState.paused = !timerState.paused;
      if (!timerState.paused) timerState.end = Date.now() + timerState.left * 1000;
      if (timerState.paused) calmStop(); else if (S.calm) calmStart();
      this.textContent = timerState.paused ? 'Resume' : 'Pause';
      lr.classList.toggle('paused', timerState.paused);
      document.getElementById('msg').textContent = timerState.paused ? 'Paused. Switch the mask off if you are taking a break.' : 'Eyes closed. Each light goes out as time passes.';
    };
    document.getElementById('done').onclick = function () { complete(total - timerState.left); };
    document.getElementById('x').onclick = function () { stopTimer(true); go('#home'); };
  };
  function mmss(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function stopTimer(discard) {
    if (timerState) clearTimeout(timerState.raf);
    timerState = null;
    calmStop();
    try { if (wakeLock) wakeLock.release(); } catch (e) {} wakeLock = null;
  }
  function complete(secs) {
    var colour = timerState ? timerState.colour : S.colour;
    stopTimer();
    var min = Math.round(secs / 60);
    if (min >= 1) { S.sessions.push({ t: new Date().toISOString(), min: min, colour: colour }); save(); }
    lastDone = min; go('#done');
  }
  var lastDone = 0;

  // ---------- done ----------
  VIEWS.done = function () {
    var n = S.sessions.length, ws = weeksSinceStart();
    var mile = [2, 4, 8].filter(function (w) { return ws >= w; }).pop();
    $app.innerHTML = top() +
      (lastDone >= 1 ? '<div class="kicker">Session saved</div><h1>' + lastDone + ' minutes done' + (S.name ? ', ' + h(S.name) : '') + '</h1>' +
        '<p class="lead">That is session ' + n + '. Switch the mask off, moisturise, and wipe the inside with a soft dry cloth.</p>'
        : '<div class="kicker">Not saved</div><h1>Session under a minute</h1><p class="lead">Short sessions are not counted. Try again when you are ready.</p>') +
      '<div class="spacer"></div><div class="grid3"><div class="stat"><b>' + weekCount(startOfWeek(new Date())) + '/' + target() + '</b><span>This week</span></div><div class="stat"><b>' + weekStreak() + '</b><span>Week streak</span></div><div class="stat"><b>' + totalMinutes() + '</b><span>Minutes</span></div></div>' +
      (mile ? '<div class="ok" style="margin-top:12px">Milestone: ' + mile + ' weeks with Cremaxa. See your recap in Progress.</div>' : '') +
      '<h2>Anything to remember?</h2><label class="field"><textarea id="note" placeholder="How did your skin feel? Which serum did you use?"></textarea></label>' +
      '<button class="btn" id="save">Save note and close</button><div class="spacer"></div><a class="btn ghost" href="#home">Close</a>';
    document.getElementById('save').onclick = function () {
      var t = document.getElementById('note').value.trim();
      if (t) { S.notes.push({ t: new Date().toISOString(), text: t.slice(0, 2000) }); save(); toast('Note saved'); }
      go(checkinDue() ? '#checkin' : '#home');
    };
  };

  // ---------- check-in ----------
  var CHECK = [
    { id: 'radiance', q: 'Radiance', lo: 'Dull', hi: 'Glowing', col: '#c9973f' },
    { id: 'smooth', q: 'Smoothness', lo: 'Rough', hi: 'Smooth', col: '#B0211D' },
    { id: 'comfort', q: 'Comfort', lo: 'Tight or irritated', hi: 'Comfortable', col: '#3b6e8f' },
    { id: 'confidence', q: 'How you feel about your skin', lo: 'Not great', hi: 'Really good', col: '#1e7a34' }
  ];
  var ci = {};
  VIEWS.checkin = function () {
    $app.innerHTML = top('<a class="link" href="#home">Later</a>') +
      band('Weekly check-in', 'How is your skin this week?') + '<p class="muted">Your own impressions, 1 to 5. Only you can see these.</p><div class="spacer"></div>' +
      CHECK.map(function (c) {
        return '<div class="card"><h3>' + c.q + '</h3><div class="rate" data-k="' + c.id + '">' + [1, 2, 3, 4, 5].map(function (n) { return '<button class="' + (ci[c.id] === n ? 'on' : '') + '" data-n="' + n + '">' + n + '</button>'; }).join('') +
          '</div><div class="rate-labels"><span>' + c.lo + '</span><span>' + c.hi + '</span></div></div>';
      }).join('') +
      '<button class="btn" id="save" ' + (CHECK.every(function (c) { return ci[c.id]; }) ? '' : 'disabled') + '>Save check-in</button>';
    [].forEach.call($app.querySelectorAll('.rate button'), function (b) {
      b.onclick = function () { ci[b.parentNode.dataset.k] = +b.dataset.n; var y = window.scrollY; VIEWS.checkin(); window.scrollTo(0, y); };
    });
    document.getElementById('save').onclick = function () {
      var rec = { t: new Date().toISOString() }; CHECK.forEach(function (c) { rec[c.id] = ci[c.id]; });
      S.checkins.push(rec); save(); ci = {}; toast('Check-in saved'); go('#progress');
    };
  };

  // ---------- progress ----------
  VIEWS.progress = function () {
    var ws = weeksSinceStart();
    $app.innerHTML = topMain() +
      band('Your progress', 'Consistency is everything') + '' +
      '<div class="grid3"><div class="stat"><b>' + S.sessions.length + '</b><span>Sessions</span></div><div class="stat"><b>' + weekStreak() + '</b><span>Week streak</span></div><div class="stat"><b>' + totalMinutes() + '</b><span>Minutes</span></div></div>' +
      '<div class="card" style="display:flex;gap:12px;align-items:center"><span class="ico dark">' + I('shield') + '</span><div style="flex:1"><b>' + saverLine(streakInfo()) + '</b><div class="small">A missed week uses a saver instead of resetting your streak. You earn one for every 4 weeks you complete (up to 2).</div></div></div>' +
      '<h2>Milestones</h2><div class="badges">' + [2, 4, 8].map(function (w) { return '<div class="badge ' + (ws >= w ? 'got' : '') + '"><b>' + w + '</b>weeks</div>'; }).join('') + '</div>' +
      (ws >= 4 ? recap(ws) : '') +
      '<h2>' + new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) + '</h2><div class="card">' + monthCal() + '</div>' +
      '<h2>Skin check-ins</h2>' + chart() +
      '<div class="spacer"></div><a class="btn dark" href="#checkin">New check-in</a>' +
      (S.mode === 'photo' ? '<h2>Photo diary</h2><div id="ph"><p class="muted">Loading…</p></div>' : '') +
      '<h2>Notes</h2>' + notesList() +
      '<div class="spacer"></div><a class="btn ghost" href="#note">Add a note</a>';
    if (S.mode === 'photo') renderPhotos();
    showRecapPreview();
  };
  function monthCal() {
    var now = new Date(), first = new Date(now.getFullYear(), now.getMonth(), 1), days = sessionDays();
    var n = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), out = '<div class="cal">' + DAY.map(function (d) { return '<div class="h">' + d + '</div>'; }).join('');
    for (var b = 0; b < dow(first); b++) out += '<div class="d blank"></div>';
    for (var i = 1; i <= n; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), i), k = dkey(d);
      var past = k < dkey(now), planned = S.days.indexOf(dow(d)) > -1;
      out += '<div class="d' + (days[k] ? ' done' : '') + (planned && !past ? ' plan' : '') + (past && !days[k] ? ' past' : '') + (k === dkey(now) ? ' today' : '') + '">' + i + '</div>';
    }
    return out + '</div>' + calKey();
  }
  function calKey() { return '<div class="cal-key"><span><i style="background:var(--ink)"></i>Session done</span><span><i style="background:var(--brand)"></i>Planned day</span><span><i style="background:#fff;box-shadow:0 0 0 2px var(--brand) inset"></i>Today</span></div>'; }
  function chart() {
    var list = S.checkins.slice(-12);
    if (list.length < 2) return '<div class="card"><p class="muted">' + (list.length ? 'One check-in so far. Your trend lines appear after the second week.' : 'Do your first weekly check-in to start seeing your own trend lines.') + '</p></div>';
    var W = 320, H = 150, px = 24, py = 14;
    var x = function (i) { return px + i * (W - px * 2) / (list.length - 1); }, y = function (v) { return H - py - (v - 1) * (H - py * 2) / 4; };
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Check-in trends">';
    [1, 2, 3, 4, 5].forEach(function (v) { svg += '<line x1="' + px + '" x2="' + (W - px) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#E9E1D8"/><text x="4" y="' + (y(v) + 4) + '" font-size="10" fill="#6E655E">' + v + '</text>'; });
    CHECK.forEach(function (c) {
      svg += '<polyline fill="none" stroke="' + c.col + '" stroke-width="2.2" stroke-linejoin="round" points="' + list.map(function (r, i) { return x(i) + ',' + y(r[c.id]); }).join(' ') + '"/>';
      list.forEach(function (r, i) { svg += '<circle cx="' + x(i) + '" cy="' + y(r[c.id]) + '" r="2.8" fill="' + c.col + '"/>'; });
    });
    svg += '<text x="' + px + '" y="' + (H - 1) + '" font-size="10" fill="#6E655E">' + fmtDate(list[0].t) + '</text><text x="' + (W - px) + '" y="' + (H - 1) + '" font-size="10" fill="#6E655E" text-anchor="end">' + fmtDate(list[list.length - 1].t) + '</text></svg>';
    return '<div class="card chart">' + svg + '<div class="legend">' + CHECK.map(function (c) { return '<span><i style="background:' + c.col + '"></i>' + c.q.replace('How you feel about your skin', 'Feeling') + '</span>'; }).join('') + '</div>' +
      '<p class="small" style="margin-top:8px">These are your own impressions, not measurements.</p></div>';
  }
  function recap(ws) {
    var first = S.checkins[0], last = S.checkins[S.checkins.length - 1];
    var lines = first && last && first !== last ? CHECK.map(function (c) { return '<li>' + c.q.replace('How you feel about your skin', 'Feeling') + ': ' + first[c.id] + ' → <b>' + last[c.id] + '</b></li>'; }).join('') : '';
    return '<div class="card gold" style="margin-top:12px"><div class="kicker">' + (ws >= 12 ? 12 : ws >= 8 ? 8 : 4) + '-week recap</div>' +
      '<p style="margin-top:6px">' + S.sessions.length + ' sessions · ' + totalMinutes() + ' minutes · ' + S.notes.length + (S.notes.length === 1 ? ' note' : ' notes') + '</p>' +
      (lines ? '<ul class="list" style="margin-top:6px">' + lines + '</ul>' : '') +
      '<div class="spacer"></div><img class="recap-img" id="rimg" alt="Your shareable recap card" hidden>' +
      '<div class="spacer"></div><button class="btn dark" id="share" onclick="window.__share()">' + I('share') + 'Share my recap card</button></div>';
  }
  // Strava-style recap card: 1080x1350 image (feed size). Routine numbers only: no skin claims, no before/after.
  function recapBlob() {
    var ws = weeksSinceStart(), m = ws >= 12 ? 12 : ws >= 8 ? 8 : 4, W = 1080, H = 1350;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d');
    var bg = x.createRadialGradient(W / 2, 520, 50, W / 2, 620, 900); bg.addColorStop(0, '#2a2125'); bg.addColorStop(.55, '#141114'); bg.addColorStop(1, '#070607');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    var glow = x.createRadialGradient(W / 2, 560, 0, W / 2, 560, 330); glow.addColorStop(0, 'rgba(224,52,43,.55)'); glow.addColorStop(1, 'rgba(224,52,43,0)');
    x.fillStyle = glow; x.fillRect(0, 200, W, 720);
    for (var i = 0; i < 40; i++) { var a = i / 40 * 2 * Math.PI - Math.PI / 2; x.beginPath(); x.arc(W / 2 + 300 * Math.cos(a), 560 + 300 * Math.sin(a), 11, 0, 2 * Math.PI);
      x.shadowColor = '#e0342b'; x.shadowBlur = 22; x.fillStyle = '#ff4a3f'; x.fill(); }
    x.shadowBlur = 0; x.textAlign = 'center';
    x.fillStyle = '#F4EFE8'; x.font = '700 230px Arial'; x.fillText(String(m), W / 2, 610);
    x.fillStyle = '#DEB25C'; x.font = '700 38px Arial'; x.fillText('W E E K S   O F   G L O W', W / 2, 690);
    var stats = [[S.sessions.length, 'SESSIONS'], [totalMinutes(), 'MINUTES'], [weekStreak(), 'WEEK STREAK']];
    stats.forEach(function (st, k) { var cx = W / 2 + (k - 1) * 320;
      x.fillStyle = '#F4EFE8'; x.font = '700 84px Arial'; x.fillText(String(st[0]), cx, 1010);
      x.fillStyle = '#a79e96'; x.font = '700 26px Arial'; x.fillText(st[1], cx, 1056); });
    x.strokeStyle = 'rgba(222,178,92,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(W / 2 - 160, 1130); x.lineTo(W / 2 + 160, 1130); x.stroke();
    x.fillStyle = '#a79e96'; x.font = '30px Arial'; x.fillText('My Cremaxa LED routine', W / 2, 1190);
    x.fillStyle = '#DEB25C'; x.font = '700 30px Arial'; x.fillText('cremaxa.com', W / 2, 1240);
    return new Promise(function (res) {
      var img = new Image(); img.onload = function () { var lw = 360, lh = lw * img.height / img.width; x.drawImage(img, (W - lw) / 2, 110, lw, lh); cv.toBlob(res, 'image/png'); };
      img.onerror = function () { x.fillStyle = '#F4EFE8'; x.font = '700 60px Arial'; x.fillText('C R E M A X A', W / 2, 150); cv.toBlob(res, 'image/png'); };
      img.src = 'icons/logo-dark.png';
    });
  }
  function showRecapPreview() {
    var el = document.getElementById('rimg'); if (!el) return;
    recapBlob().then(function (b) { if (!b) return; el.src = URL.createObjectURL(b); el.hidden = false; });
  }
  window.__share = function () {
    var txt = 'My Cremaxa routine: ' + S.sessions.length + ' sessions, ' + totalMinutes() + ' minutes, ' + weekStreak() + '-week streak.';
    recapBlob().then(function (b) {
      var f = b && window.File ? new File([b], 'cremaxa-recap.png', { type: 'image/png' }) : null;
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: 'My Cremaxa recap', text: txt }).catch(function () {});
      if (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'cremaxa-recap.png'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 1000); toast('Recap card saved'); }
    });
  };
  function notesList() {
    if (!S.notes.length) return '<div class="card"><p class="muted">No notes yet. Jot down how your skin feels or which products you used.</p></div>';
    return '<div class="card"><ul class="list">' + S.notes.slice().reverse().slice(0, 20).map(function (n) {
      return '<li><div class="small">' + fmtDate(n.t) + '</div>' + h(n.text) + '</li>';
    }).join('') + '</ul></div>';
  }
  VIEWS.note = function () {
    $app.innerHTML = top('<a class="link" href="#progress">Cancel</a>') + band('Journal', 'New note') + '' +
      '<label class="field"><textarea id="t" style="min-height:180px" placeholder="How does your skin feel? Products used, sleep, water…"></textarea></label><button class="btn" id="s">Save note</button>';
    document.getElementById('s').onclick = function () { var t = document.getElementById('t').value.trim(); if (!t) return; S.notes.push({ t: new Date().toISOString(), text: t.slice(0, 2000) }); save(); toast('Note saved'); go('#progress'); };
  };

  // ---------- photo diary (IndexedDB, on-device only) ----------
  function db() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('cremaxa-photos', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('p', { keyPath: 't' }); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  function photoAll() { return db().then(function (d) { return new Promise(function (res) { var q = d.transaction('p').objectStore('p').getAll(); q.onsuccess = function () { res(q.result || []); }; q.onerror = function () { res([]); }; }); }).catch(function () { return []; }); }
  function photoAdd(blob) { return db().then(function (d) { return new Promise(function (res) { var tx = d.transaction('p', 'readwrite'); tx.objectStore('p').put({ t: new Date().toISOString(), blob: blob }); tx.oncomplete = res; }); }); }
  function photoClear() { return db().then(function (d) { return new Promise(function (res) { var tx = d.transaction('p', 'readwrite'); tx.objectStore('p').clear(); tx.oncomplete = res; }); }).catch(function () {}); }
  function shrink(file) {
    return new Promise(function (res) {
      var img = new Image(); img.onload = function () {
        var s = Math.min(1, 1080 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { URL.revokeObjectURL(img.src); res(b); }, 'image/jpeg', 0.85);
      }; img.onerror = function () { res(file); }; img.src = URL.createObjectURL(file);
    });
  }
  function renderPhotos() {
    photoAll().then(function (ps) {
      var el = document.getElementById('ph'); if (!el) return;
      var url = function (p) { return URL.createObjectURL(p.blob); };
      var html = '<div class="card"><p class="muted">Tip: same spot, same light, face the window, no make-up, hair back.</p><div class="spacer"></div>' +
        '<label class="btn dark" style="cursor:pointer">Add today\'s photo<input type="file" accept="image/*" capture="user" id="cam" hidden></label></div>';
      if (ps.length >= 2) html += '<div class="compare"><figure><img src="' + url(ps[0]) + '" alt="First photo"><figcaption>' + fmtDate(ps[0].t) + '</figcaption></figure><figure><img src="' + url(ps[ps.length - 1]) + '" alt="Latest photo"><figcaption>' + fmtDate(ps[ps.length - 1].t) + '</figcaption></figure></div><div class="spacer"></div>';
      if (ps.length) html += '<div class="photos">' + ps.slice().reverse().map(function (p) { return '<img src="' + url(p) + '" alt="Photo ' + fmtDate(p.t) + '">'; }).join('') + '</div>';
      html += '<p class="small" style="margin-top:8px">Photos are stored only on this phone and are never uploaded.</p>';
      el.innerHTML = html;
      document.getElementById('cam').onchange = function (e) { var f = e.target.files[0]; if (!f) return; shrink(f).then(photoAdd).then(function () { toast('Photo saved privately'); renderPhotos(); }); };
    });
  }

  // ---------- learn ----------
  VIEWS.learn = function () {
    $app.innerHTML = topMain() + band('Learn', 'Using your Cremaxa mask') + '' +
      '<a class="card dark" href="#guide" id="lg" style="display:flex;gap:14px;align-items:center"><span class="ico dark" style="background:#2a2226">' + I('play') + '</span><span style="flex:1"><b style="display:block">Step-by-step wearing guide</b><span class="muted">4 photo steps, under a minute</span></span></a>' +
      '<img class="hero-img" src="https://cremaxa.com/cdn/shop/t/5/assets/em-xmas-hero.jpg" alt="Woman relaxing with the Cremaxa mask" loading="lazy">' +
      '<div class="card flush">' + acc('How to use it', '<ol><li>Cleanse, pat dry, remove make-up and sunscreen.</li><li>Optional: apply a gentle serum or a sheet mask.</li><li>Put the mask on and tighten the side straps at your ears.</li><li>Hold the forehead button 3 to 5 seconds to switch on.</li><li>Tap to choose a colour. The 8th tap starts auto cycle, which changes colour by itself: do not use it if you have epilepsy or light sensitivity.</li><li>Lie back, eyes closed, for 10 to 15 minutes. No reading or TV.</li><li>Switch off, moisturise, wipe the mask.</li></ol>', true) +
      acc('How often?', '<p>3 to 5 times a week works for most people. Keep it steady: a regular routine matters more than long sessions. Do not go beyond 15 minutes per session.</p>') +
      acc('Charging', '<ul><li>Charge with the USB cable and a compatible charger.</li><li>The light is red while charging and green when full.</li><li>Do not charge it wet, near heat, or while wearing it.</li><li>Stop using it if the battery looks swollen or feels hot.</li></ul>') +
      acc('Cleaning and storage', '<ul><li>Wipe the inside after each use with a soft dry cloth.</li><li>Do not rinse it or put it in water.</li><li>Store it in its box, away from direct sun.</li></ul>') +
      acc('Safety', '<ul><li>Keep your eyes closed during a session.</li><li>Do not use on broken or irritated skin.</li><li>Check with your GP first if you are pregnant, have epilepsy or light sensitivity, take medicine that makes skin sensitive to light, or have an eye condition.</li><li>Stop if you feel discomfort.</li><li>This is a cosmetic device. Results vary from person to person.</li></ul>') +
      acc('Need help?', '<p>Email <b>' + CFG.support + '</b> or reply to any Cremaxa email. A real person answers within one working day.</p><p style="margin-top:8px"><a class="link" href="' + link('/apps/track123', 'track') + '" target="_blank" rel="noopener">Track my order</a> · <a class="link" href="' + link('/pages/faq', 'faq') + '" target="_blank" rel="noopener">All FAQs</a></p>') +
      '</div><p class="small">How-to videos are coming soon.</p>';
  };
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a[href="#guide"]')) { guide.step = 0; guide.from = 'learn'; } });
  function acc(t, b, open) { return '<details class="acc"' + (open ? ' open' : '') + '><summary>' + t + '</summary><div>' + b + '</div></details>'; }

  // ---------- shop ----------
  VIEWS.shop = function () {
    $app.innerHTML = topMain() + band('Shop', 'Gift one, or add to your routine') + '' +
      '<div class="card"><img class="hero-img" style="margin-top:0" src="https://cremaxa.com/cdn/shop/t/5/assets/em-xmas-gift.jpg" alt="Cremaxa mask in its gift box" loading="lazy">' +
      '<h3>Cremaxa LED face mask</h3><p class="muted">Seven colours, cordless, ready to wrap. Free UK delivery and 30-day returns.</p><div class="spacer"></div>' +
      '<a class="btn" href="' + link('/products/red-light-therapy-mask', 'shop-mask') + '" target="_blank" rel="noopener">Shop the mask</a></div>' +
      '<div class="card"><h3>Questions about an order?</h3><p class="muted">Track your parcel or contact us.</p><div class="spacer"></div><a class="btn ghost" href="' + link('/apps/track123', 'shop-track') + '" target="_blank" rel="noopener">Track my order</a></div>' +
      '<p class="small">Serums, wipes and cases are coming soon.</p>';
  };

  // ---------- settings ----------
  // ---------- profile menu: each row says what it does and shows its current setting; tapping opens it in place ----------
  var me = { open: '' };
  var DAYN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function rowIn(icon, title, sub) { return '<span class="ico">' + I(icon) + '</span><span class="mt"><b>' + title + '</b><span>' + sub + '</span></span>'; }
  function rowOpen(id, icon, title, sub, body) {
    var on = me.open === id;
    return '<button class="mr" data-o="' + id + '" aria-expanded="' + on + '">' + rowIn(icon, title, sub) + '<svg class="i cv" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>' + (on ? '<div class="mb">' + body + '</div>' : '');
  }
  function rowLink(href, icon, title, sub, ext) { return '<a class="mr" href="' + href + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + rowIn(icon, title, sub) + '<svg class="i cv" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></a>'; }
  function group(title, rows) { return '<h2>' + title + '</h2><div class="card flush menu">' + rows + '</div>'; }
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-open]'); if (a) me.open = a.dataset.open; });

  VIEWS.settings = function () {
    var n = weekStreak(), tot = S.sessions.length, all = SAFETY.every(function (q) { return typeof S.safety[q.id] === 'boolean'; });
    $app.innerHTML = topMain() + '<div class="band prof"><span class="pav">' + h((S.name || 'C').trim()[0] || 'C').toUpperCase() + '</span><div><h1>' + (S.name ? h(S.name) : 'Your profile') + '</h1><p>' +
      (tot ? tot + ' session' + (tot === 1 ? '' : 's') + (n ? ' · ' + n + '-week streak' : '') : 'No sessions yet') + '</p></div><button data-o="name" aria-expanded="' + (me.open === 'name') + '">' + (S.name ? 'Edit' : 'Add name') + '</button></div>' +
      (me.open === 'name' ? '<div class="card"><label class="field"><span>First name</span><input id="nm" maxlength="40" autocomplete="given-name" value="' + h(S.name) + '"></label><button class="btn dark" id="nms">Save</button></div>' : '') +
      group('My routine',
        rowOpen('days', 'cal', 'Session days', S.days.map(function (d) { return DAYN[d]; }).join(', '), '<p>Tap the days you want to use your mask.</p><div class="days" id="days">' + DAY.map(function (d, i) { return '<button data-d="' + i + '" aria-label="' + DAYN[i] + '" class="' + (S.days.indexOf(i) > -1 ? 'on' : '') + '">' + d + '</button>'; }).join('') + '</div>') +
        rowOpen('len', 'clock', 'Session length', S.minutes + ' minutes', '<div class="seg" id="len"><button data-m="10" class="' + (S.minutes === 10 ? 'on' : '') + '">10 minutes</button><button data-m="15" class="' + (S.minutes === 15 ? 'on' : '') + '">15 minutes</button></div>') +
        rowOpen('rem', 'bell', 'Reminders', S.remTime ? 'Calendar alert at ' + h(S.remTime) : 'Get an alert on your session days', '<p>Pick a time. Your session days are added to your phone calendar, with an alert.</p><label class="field"><span>Time</span><input type="time" id="rt" value="' + h(S.remTime || '20:00') + '"></label><button class="btn dark" id="ics">Add to my calendar</button>')) +
      group('My progress',
        '<button class="mr" id="photo" role="switch" aria-checked="' + (S.mode === 'photo') + '">' + rowIn('cam', 'Progress photos', 'Take private selfies and see them side by side in Progress') + '<i class="tg"></i></button>') +
      group('Help and safety',
        rowLink('#guide', 'book', 'How to wear the mask', '4 quick steps') +
        rowOpen('safety', 'shield', 'Safety check', S.safetyFlag ? 'Check with your GP before using the mask' : all ? 'No concerns from your answers' : 'Answer 5 short questions',
          (S.safetyFlag ? '<div class="warn">One or more of your answers means LED light may not suit you. Please check with your GP or pharmacist first.</div>' : '<p>Update your answers if anything changes.</p>') +
          SAFETY.map(function (q) { var v = S.safety[q.id]; return '<div class="sq"><b>' + q.q + '</b><div class="yn" data-q="' + q.id + '"><button class="' + (v === false ? 'on' : '') + '" data-v="0">No</button><button class="' + (v === true ? 'on' : '') + '" data-v="1">Yes</button></div></div>'; }).join('')) +
        rowLink(link('/apps/track123', 'me-track'), 'truck', 'Track my order', 'See where your parcel is', true) +
        rowLink('mailto:' + CFG.support, 'mail', 'Contact us', CFG.support) +
        // shown once registration really reaches us (CFG.klaviyoEnabled)
        (CFG.klaviyoEnabled && !S.registered ? '<button class="mr" id="reg">' + rowIn('check', 'Register my mask', 'Get care tips by email') + '</button>' : '')) +
      group('Backup',
        '<button class="mr" id="exp">' + rowIn('save', 'Back up my data', 'Save a copy in case you lose or change your phone') + '</button>' +
        '<label class="mr">' + rowIn('restore', 'Restore a backup', 'Bring your history back from a saved copy') + '<input type="file" accept=".json,application/json" id="rst" hidden></label>' +
        rowOpen('del', 'trash', 'Delete all my data', 'Remove everything from this phone', '<div class="warn">This removes all your sessions, check-ins, notes and photos. It can\'t be undone, so back up first if you might want them.</div><div class="spacer"></div><div class="row"><button class="btn ghost" data-o="del">Cancel</button><button class="btn danger" id="dy" style="background:var(--red);color:#fff">Delete</button></div>')) +
      '<p class="small" style="margin:18px 0">Your data stays on this phone. A backup includes your photos and safety answers, so keep it private. <a class="link" href="' + link('/policies/privacy-policy', 'privacy') + '" target="_blank" rel="noopener">Privacy policy</a></p>';

    var el = function (id) { return document.getElementById(id); };
    var each = function (q, f) { [].forEach.call($app.querySelectorAll(q), f); };
    function redraw(focus) { var y = window.scrollY; save(); VIEWS.settings(); window.scrollTo(0, y); var f = focus && $app.querySelector(focus); if (f) f.focus({ preventScroll: true }); }
    each('[data-o]', function (b) { b.onclick = function () { var id = b.dataset.o; me.open = me.open === id ? '' : id; redraw('[data-o="' + id + '"]'); }; });
    each('#days button', function (b) { b.onclick = function () { var d = +b.dataset.d, i = S.days.indexOf(d); var ds = S.days.slice(); if (i > -1) { if (ds.length === 1) return toast('Keep at least one day'); ds.splice(i, 1); } else ds.push(d); setDays(ds); redraw('#days [data-d="' + d + '"]'); }; });
    each('#len button', function (b) { b.onclick = function () { S.minutes = +b.dataset.m; redraw('#len [data-m="' + b.dataset.m + '"]'); }; });
    each('.yn button', function (b) { b.onclick = function () { var q = b.parentNode.dataset.q; S.safety[q] = b.dataset.v === '1'; if (S.safety[q]) S.gpOk = false; S.safetyFlag = SAFETY.some(function (x) { return S.safety[x.id] === true; }); safeColour(); save(); redraw('[data-q="' + q + '"] .on'); }; });
    if (el('nms')) el('nms').onclick = function () { S.name = el('nm').value.trim().slice(0, 40); me.open = ''; save(); route(); toast('Saved'); };
    if (el('ics')) el('ics').onclick = function () { S.remTime = el('rt').value || '20:00'; downloadIcs(); redraw('#ics'); };
    el('photo').onclick = function () { S.mode = S.mode === 'photo' ? 'nophoto' : 'photo'; redraw('#photo'); toast(S.mode === 'photo' ? 'Progress photos are on' : 'Progress photos are off. Saved photos are kept.'); };
    if (el('reg')) el('reg').onclick = function () { S.onboarded = false; ob.step = 4; save(); route(); };
    el('exp').onclick = saveCopy; bindRestore();
    if (el('dy')) el('dy').onclick = function () { photoClear().then(function () { S = blank(); save(); ob.step = 0; me.open = ''; go('#home'); toast('All data deleted'); }); };
  };
  // ---------- safety copy: one file with everything, photos included ----------
  function restoreBtn(t) { return '<label class="btn ghost" style="cursor:pointer">' + t + '<input type="file" accept=".json,application/json" id="rst" hidden></label>'; }
  function bindRestore() {
    document.getElementById('rst').onchange = function (e) {
      var f = e.target.files[0]; e.target.value = ''; if (!f) return;
      f.text().then(function (t) { return restoreCopy(JSON.parse(t)); }).then(function (n) {
        go('#home'); toast('Restored: ' + n.sessions + ' session' + (n.sessions === 1 ? '' : 's') + (n.photos ? ' and ' + n.photos + ' photo' + (n.photos === 1 ? '' : 's') : ''));
      }).catch(function (err) { toast(err && err.full ? 'Not enough space on this phone to restore' : 'That file is not a Cremaxa backup'); });
    };
  }
  function saveCopy() {
    photoAll().then(function (ps) {
      return Promise.all(ps.map(function (p) { return new Promise(function (res, rej) {
        var fr = new FileReader(); fr.onload = function () { res({ t: p.t, data: fr.result }); }; fr.onerror = rej; fr.readAsDataURL(p.blob);
      }); }));
    }).then(function (photos) {
      var name = 'cremaxa-backup-' + dkey(new Date()) + '.json';
      var text = JSON.stringify({ app: 'cremaxa', made: new Date().toISOString(), data: S, photos: photos });
      // iPhone Home Screen apps save files through the share sheet ("Save to Files")
      if (navigator.standalone && navigator.canShare) {
        var f = new File([text], name, { type: 'application/json' });
        if (navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).catch(function (e) { if (e.name !== 'AbortError') dl(name, 'application/json', text); });
      }
      dl(name, 'application/json', text);
      toast('Backup saved' + (photos.length ? ' with ' + photos.length + ' photo' + (photos.length === 1 ? '' : 's') : ''));
    }).catch(function () { toast('Could not make the copy. Please try again.'); });
  }
  // Everything in the file is checked before use. Records are added to what is already here, never replaced;
  // plan and settings come from the file only when this phone has not been set up yet.
  function restoreCopy(file) {
    var d = file && file.app === 'cremaxa' ? file.data : file; // older downloads hold the data on its own
    if (!d || d.v !== 1 || !Array.isArray(d.sessions)) throw new Error('format');
    var num = function (x, lo, hi) { x = Math.round(+x); return x >= lo && x <= hi ? x : null; };
    var col = function (c) { return COLOURS.some(function (x) { return x.id === c; }) ? c : 'red'; };
    var when = function (t) { var x = new Date(t); return typeof t === 'string' && !isNaN(x) ? x.toISOString() : null; };
    var list = function (a, fn) { return (Array.isArray(a) ? a : []).map(function (x) { var t = x && when(x.t), o = t && fn(x); if (o) o.t = t; return o; }).filter(Boolean); };
    var merge = function (a, b) { var m = {}; b.concat(a).forEach(function (x) { m[x.t] = x; }); return Object.keys(m).sort().map(function (k) { return m[k]; }); };
    var sessions = list(d.sessions, function (x) { var m = num(x.min, 1, 60); return m && { min: m, colour: col(x.colour) }; });
    var checkins = list(d.checkins, function (x) { var o = {}; return CHECK.every(function (c) { return (o[c.id] = num(x[c.id], 1, 5)); }) && o; });
    var notes = list(d.notes, function (x) { return typeof x.text === 'string' && { text: x.text.slice(0, 2000) }; });
    var photos = list(file.photos, function (x) { return typeof x.data === 'string' && /^data:image\/[\w.+-]+;base64,/.test(x.data) && { data: x.data }; });
    var N = JSON.parse(JSON.stringify(S));
    if (!S.onboarded && !S.sessions.length) {
      N = blank();
      N.onboarded = d.onboarded === true; N.guideSeen = d.guideSeen === true;
      N.name = typeof d.name === 'string' ? d.name.slice(0, 40) : '';
      N.mode = d.mode === 'photo' ? 'photo' : 'nophoto'; N.minutes = d.minutes === 15 ? 15 : 10; N.colour = col(d.colour);
      var days = (Array.isArray(d.days) ? d.days : []).filter(function (x, i, a) { return [0, 1, 2, 3, 4, 5, 6].indexOf(x) > -1 && a.indexOf(x) === i; }).sort();
      if (days.length) N.days = days;
      var goals = list(d.goals, function (x) { var n = num(x.n, 1, 7); return n && { n: n }; }); if (goals.length) N.goals = goals;
      SAFETY.forEach(function (q) { if (d.safety && typeof d.safety[q.id] === 'boolean') N.safety[q.id] = d.safety[q.id]; });
      N.safetyFlag = d.safetyFlag === true || SAFETY.some(function (q) { return N.safety[q.id]; });
      if (/^\d\d:\d\d$/.test(d.remTime)) N.remTime = d.remTime;
      if (when(d.created)) N.created = when(d.created);
      if (d.registered && typeof d.registered.email === 'string') N.registered = { email: d.registered.email.slice(0, 200), order: String(d.registered.order || '').slice(0, 40), t: when(d.registered.t), sent: d.registered.sent === true };
    }
    N.sessions = merge(S.sessions, sessions); N.checkins = merge(S.checkins, checkins); N.notes = merge(S.notes, notes);
    return Promise.all(photos.map(function (p) { return fetch(p.data).then(function (r) { return r.blob(); }).then(function (b) { return { t: p.t, blob: b }; }); })).then(function (ps) {
      return ps.length ? db().then(function (x) { return new Promise(function (res, rej) {
        var tx = x.transaction('p', 'readwrite'); ps.forEach(function (p) { tx.objectStore('p').put(p); });
        tx.oncomplete = res; tx.onerror = tx.onabort = function () { rej({ full: true }); };
      }); }) : null;
    }).then(function () {
      try { localStorage.setItem(KEY, JSON.stringify(N)); } catch (e) { throw { full: true }; }
      S = N; return { sessions: sessions.length, photos: photos.length };
    });
  }
  function dl(name, type, text) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 60000);
  }
  function downloadIcs() {
    var by = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'], t = (S.remTime || '20:00').replace(':', '') + '00', d = new Date();
    var start = dkey(d).replace(/-/g, '') + 'T' + t;
    var end = new Date(d); var hm = (S.remTime || '20:00').split(':'); end.setHours(+hm[0], +hm[1] + S.minutes, 0);
    var endS = dkey(end).replace(/-/g, '') + 'T' + String(end.getHours()).padStart(2, '0') + String(end.getMinutes()).padStart(2, '0') + '00';
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cremaxa//App//EN', 'BEGIN:VEVENT', 'UID:cremaxa-routine-' + Date.now() + '@cremaxa.com',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z', 'DTSTART:' + start, 'DTEND:' + endS,
      'RRULE:FREQ=WEEKLY;BYDAY=' + S.days.map(function (i) { return by[i]; }).join(','),
      'SUMMARY:Cremaxa glow session (' + S.minutes + ' min)', 'DESCRIPTION:Open the Cremaxa app to start your guided session.',
      'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:Time for your Cremaxa session', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    dl('cremaxa-reminders.ics', 'text/calendar', ics);
    toast('Open the file to add it to your calendar');
  }

  // ---------- unlock code + preview mode (23 Dec 2026) ----------
  // Buyers unlock with the code from the order confirmation email or the box card
  // (app.cremaxa.com/?unlock=GLOW26). Everyone else sees a preview with sample data:
  // nothing is saved and sessions cannot start. Add new codes to CODES; never remove old ones.
  var CODES = ['GLOW26'];
  function codeOk(c) { return CODES.indexOf(String(c || '').trim().toUpperCase()) > -1; }
  var urlCode = (location.search.match(/[?&]unlock=([^&#]*)/) || [])[1];
  if (urlCode && codeOk(decodeURIComponent(urlCode))) { S.unlocked = true; save(); history.replaceState(null, '', location.pathname + location.hash); }
  var isDemo = /[?&]demo\b/.test(location.search);
  // anyone who was already using the app before codes existed keeps full access
  if (!isDemo && !S.unlocked && (S.onboarded || S.sessions.length)) { S.unlocked = true; save(); }
  var PREVIEW = !isDemo && !S.unlocked;
  // prep + session open in preview (23 Dec 2026) so visitors can try the timer; finishing leads to the unlock page
  var LOCKED = ['onboard', 'done', 'checkin', 'note', 'settings'];
  if (PREVIEW) {
    save = function () {}; // preview never writes to the phone
    S = blank(); S.onboarded = true; S.guideSeen = true; S.name = 'Sophie'; S.days = [0, 2, 4, 6];
    for (var pi = 40; pi >= 1; pi--) { var pd = new Date(); pd.setDate(pd.getDate() - pi); if ([0, 2, 4, 6].indexOf(dow(pd)) > -1 && pi !== 12) { pd.setHours(20, 10); S.sessions.push({ t: pd.toISOString(), min: pi % 3 ? 10 : 15, colour: pi % 2 ? 'red' : 'blue' }); } }
    S.checkins.push({ t: new Date(Date.now() - 2 * 864e5).toISOString() }); // keeps the check-in prompt quiet, shows no ratings
    document.body.classList.add('pv-on');
    var pv = document.createElement('div'); pv.className = 'pv';
    pv.innerHTML = '<span class="pv-t"><i></i>Preview<em>Sample data</em></span><span class="pv-a"><a href="#unlock">Have a code?</a><a class="pv-buy" href="' + link('/products/red-light-therapy-mask', 'preview-bar') + '" target="_blank" rel="noopener">Get the mask</a></span>';
    document.body.insertBefore(pv, document.body.firstChild);
  }
  VIEWS.unlock = function () {
    $app.innerHTML = top('<a class="link" href="#home">Back</a>') + band('This is a preview', 'The full app comes with your mask') +
      '<div class="card"><p style="margin:0 0 14px">Every Cremaxa mask comes with the free app: your own plan, a session timer that chimes, a step-by-step wearing guide and a private progress diary.</p>' +
      '<label class="field"><span>Bought a mask? Enter the code from your order confirmation email</span><input id="uc" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Code"></label>' +
      '<button class="btn" id="ub">Unlock my app</button><p class="small" id="ue" role="alert" style="color:#b3473a;min-height:18px;margin:8px 0 0"></p></div>' +
      '<a class="btn dark" href="' + link('/products/red-light-therapy-mask', 'preview-unlock') + '" target="_blank" rel="noopener">Shop the mask</a>' +
      '<p class="small" style="margin:14px 0 0;text-align:center">No code? Email ' + h(CFG.support) + ' with your order number.</p>';
    var uc = document.getElementById('uc'), ue = document.getElementById('ue');
    function go2() {
      if (!codeOk(uc.value)) { ue.textContent = 'That code does not match. Check your order confirmation email.'; return; }
      var N = blank(); N.unlocked = true;
      try { localStorage.setItem(KEY, JSON.stringify(N)); } catch (e) {}
      history.replaceState(null, '', location.pathname); location.reload();
    }
    document.getElementById('ub').onclick = go2;
    uc.onkeydown = function (e) { if (e.key === 'Enter') go2(); };
  };

  // ---------- demo data (?demo) for previews only ----------
  if (/[?&]demo\b/.test(location.search) && !S.sessions.length) {
    S.onboarded = true; S.name = 'Sophie'; S.days = [0, 2, 4, 6];
    for (var i = 40; i >= 1; i--) { var d = new Date(); d.setDate(d.getDate() - i); if ([0, 2, 4, 6].indexOf(dow(d)) > -1 && i !== 12) { d.setHours(20, 10); S.sessions.push({ t: d.toISOString(), min: i % 3 ? 10 : 15, colour: i % 2 ? 'red' : 'blue' }); } }
    [[3, 3, 4, 3], [3, 3, 4, 3], [4, 3, 4, 4], [4, 4, 5, 4], [4, 4, 5, 5]].forEach(function (r, j) { var d = new Date(); d.setDate(d.getDate() - (5 - j) * 7); S.checkins.push({ t: d.toISOString(), radiance: r[0], smooth: r[1], comfort: r[2], confidence: r[3] }); });
    S.notes.push({ t: new Date(Date.now() - 3 * 864e5).toISOString(), text: 'Used the hyaluronic serum first, skin felt soft afterwards.' });
  }

  // ---------- boot ----------
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(function () {});
  route();
})();
