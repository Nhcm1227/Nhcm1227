/* Ashclock core: storage, sync with the server, the lifespan model, formatting, navigation, ads and alarms.
   Every page loads this file, then calls M.boot().then(render). */
(function () {
  "use strict";
  var DAY = 864e5, YEAR = 365.2425 * DAY;
  var $ = function (id) { return document.getElementById(id); };

  // ---------- storage ----------
  var K = { cfg: "m-cfg", tasks: "m-tasks", bought: "m-bought", owner: "m-owner" };
  var OLD = { cfg: "dhdn-cfg2", tasks: "dhdn-tasks", bought: "dhdn-bought", owner: "dhdn-owner" };
  function load(k, f) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch (e) { return f; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function drop(k) { try { localStorage.removeItem(k); } catch (e) {} }
  (function migrate() { // keep data from the earlier Vietnamese version
    Object.keys(K).forEach(function (n) {
      try { if (!localStorage.getItem(K[n]) && localStorage.getItem(OLD[n])) localStorage.setItem(K[n], localStorage.getItem(OLD[n])); } catch (e) {}
    });
  })();

  // ---------- lifespan model (same numbers as the server-side leaderboard and the earlier app) ----------
  var BASE = { m: 71.1, f: 76.3 };
  var ILLS = [
    { id: "cvd", name: "Heart disease or past stroke", y: 7, src: "Emerging Risk Factors Collab., JAMA 2015" },
    { id: "dep", name: "Long-term depression or anxiety", y: 7, src: "Chesney et al., World Psychiatry 2014" },
    { id: "dm", name: "Type 2 diabetes", y: 6, src: "Emerging Risk Factors Collab., JAMA 2015" },
    { id: "cancer", name: "Cancer under treatment", y: 6, src: "Varies widely by type; conservative average" },
    { id: "ckd", name: "Chronic kidney disease", y: 5, src: "Turin et al., JASN 2012" },
    { id: "htn", name: "High blood pressure", y: 5, src: "Franco et al., Hypertension 2005" },
    { id: "copd", name: "COPD or severe asthma", y: 4, src: "Shavelle et al., Int J COPD 2009" },
    { id: "liver", name: "Chronic hepatitis B/C or cirrhosis", y: 4, src: "Estimate from chronic hepatitis cohorts" },
    { id: "lipid", name: "High cholesterol", y: 1.5, src: "Estimate from added cardiovascular risk" }
  ];
  var DIMINISH = [1, .75, .6, .5, .4, .35, .3, .3, .3];
  var EX = [[0, 0], [75, 1.8], [150, 3.4], [300, 4.2], [450, 4.5]];
  function lerp(p, x) {
    if (x <= p[0][0]) return p[0][1];
    for (var i = 1; i < p.length; i++) if (x <= p[i][0]) { var a = p[i - 1], b = p[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
    return p[p.length - 1][1];
  }
  function sitPen(h) { return Math.min(3, Math.max(0, h - 3) * 0.33); }
  var DEFAULTS = { birth: "", sex: "m", height: 168, weight: 62, exercise: 10, sitting: 9, sleep: 6.5, smoke: "never", alcohol: "1", phone: 5, parentAge: 50, visits: 6, ills: [] };
  var WARES = [
    { id: "run", name: "Run for an hour", h: 7, cap: 2, src: "Lee et al., Prog Cardiovasc Dis 2017" },
    { id: "walk", name: "Brisk walk, 30 min", h: 2.5, cap: 4, src: "Derived from Moore et al., PLoS Med 2012" },
    { id: "stand", name: "Move instead of sitting, 1 hour", h: 22 / 60, cap: 8, src: "Veerman et al., BJSM 2012" },
    { id: "smoke", name: "One cigarette", h: -20 / 60, cap: 60, src: "Jackson et al., UCL, Addiction 2025", sell: true },
    { id: "drink", name: "One drink over the limit", h: -15 / 60, cap: 30, src: "Spiegelhalter, after Wood et al., Lancet 2018", sell: true },
    { id: "screen", name: "One more hour of screen", h: -22 / 60, cap: 16, src: "Veerman et al., BJSM 2012", sell: true }
  ];

  function birthOf(c) { var p = String(c.birth || "2000-01-01").split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function bmiOf(c) { var h = Number(c.height) / 100, w = Number(c.weight); return h > 0 && w > 0 ? w / (h * h) : 0; }

  function compute(c, boughtHours) {
    var rows = [], base = BASE[c.sex] || BASE.m;
    rows.push({ k: "Average lifespan, Vietnam (" + (c.sex === "f" ? "women" : "men") + ")", v: "", y: base, src: "General Statistics Office of Vietnam", base: true });
    var ex = Number(c.exercise) || 0;
    rows.push({ k: "Exercise", v: ex + " min/day", y: lerp(EX, ex * 7) - lerp(EX, 60), src: "Moore et al., PLoS Medicine 2012" });
    var sit = Number(c.sitting) || 0;
    rows.push({ k: "Sitting", v: sit + " h/day", y: sitPen(7) - sitPen(sit), src: "Katzmarzyk & Lee, BMJ Open 2012" });
    var bmi = bmiOf(c);
    if (bmi) rows.push({ k: "BMI", v: bmi.toFixed(1), y: bmi < 18.5 ? -1 : bmi < 25 ? 0 : bmi < 30 ? -0.5 : bmi < 35 ? -3 : bmi < 40 ? -5 : -9, src: "Prospective Studies Collab., Lancet 2009" });
    var sl = Number(c.sleep) || 0;
    rows.push({ k: "Sleep", v: sl + " h/night", y: sl < 6 ? -1 : sl > 9 ? -0.5 : 0, src: "Cappuccio et al., Sleep 2010" });
    rows.push({ k: "Smoking", v: { never: "never", quit: "quit", yes: "smoker" }[c.smoke] || "never", y: { never: 0, quit: -2, yes: -10 }[c.smoke] || 0, src: "Jha et al., NEJM 2013" });
    var ai = Math.max(0, Math.min(3, Number(c.alcohol) || 0));
    rows.push({ k: "Alcohol", v: ["<10 drinks/wk", "10–20 drinks/wk", "20–35 drinks/wk", ">35 drinks/wk"][ai], y: [0, -0.5, -1.5, -4.5][ai], src: "Wood et al., Lancet 2018" });
    ILLS.filter(function (i) { return (c.ills || []).indexOf(i.id) >= 0; }).sort(function (a, b) { return b.y - a.y; }).forEach(function (ill, i) {
      var w = DIMINISH[i] || .3;
      rows.push({ k: ill.name, v: w < 1 ? "counted at " + Math.round(w * 100) + "%" : "", y: -ill.y * w, src: ill.src });
    });
    var total = rows.reduce(function (s, r) { return s + r.y; }, 0);
    var ageNow = (Date.now() - birthOf(c)) / YEAR, floored = false;
    if (total < ageNow + 0.5) { total = ageNow + 0.5; floored = true; }
    total = Math.min(total, 105);
    if (boughtHours) {
      var extra = boughtHours / (365.2425 * 24);
      rows.push({ k: "Hours bought and sold", v: hstr(boughtHours), y: extra, src: "Your Hours ledger" });
      total = Math.min(105, Math.max(ageNow + 1 / 365, total + extra));
    }
    var worst = rows.filter(function (r) { return !r.base && r.y < 0; }).sort(function (a, b) { return a.y - b.y; })[0];
    var CAUSE = { Smoking: "Tobacco", Alcohol: "Alcohol", Sitting: "Sitting still for decades", Exercise: "A body never used", BMI: "Complications of obesity", Sleep: "Years of short sleep" };
    var cause = worst && worst.y <= -0.9 ? (CAUSE[worst.k] || "Complications of " + worst.k.toLowerCase()) : "Old age, if you are lucky";
    return { rows: rows, total: total, floored: floored, ageNow: ageNow, cause: cause };
  }

  // ---------- formatting (English) ----------
  function fmt(n, d) { return Number(n).toLocaleString("en-US", { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function hstr(h) {
    var sign = h > 0 ? "+" : h < 0 ? "−" : "", a = Math.abs(h), H = Math.floor(a), Mi = Math.round((a - H) * 60);
    if (Mi === 60) { H++; Mi = 0; }
    return sign + (H ? H + "h" : "") + (H && Mi ? " " : "") + (Mi || !H ? Mi + "m" : "");
  }
  function dur(ms) { ms = Math.abs(ms); var d = Math.floor(ms / DAY), h = Math.floor(ms % DAY / 36e5), m = Math.floor(ms % 36e5 / 6e4); return d > 0 ? d + "d " + h + "h" : h + "h " + m + "m"; }
  function date(d) { return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }); }
  function weekday(d) { return d.toLocaleDateString("en-US", { weekday: "long" }); }
  function time(d) { return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // ---------- server ----------
  function api(path, opts) {
    opts = opts || {};
    var init = { method: opts.method || "GET", credentials: "same-origin", headers: {} };
    if (opts.body !== undefined) { init.headers["content-type"] = "application/json"; init.body = JSON.stringify(opts.body); }
    if (opts.keepalive) init.keepalive = true;
    return fetch("/api/" + path, init).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, j: j }; });
    }).catch(function () { return { ok: false, status: 0, j: { error: "No connection. Check your network and try again." } }; });
  }

  var S = {
    srv: { user: null, pay: { qr: false, card: false }, price: 24000, packs: [1, 3, 6, 12], ads: null, now: Date.now() },
    cfg: null, tasks: [], bought: [], result: null, deathAt: null,
    native: !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())
  };

  function recompute() {
    S.result = compute(S.cfg, S.bought.reduce(function (s, e) { return s + (Number(e.h) || 0); }, 0));
    S.deathAt = new Date(birthOf(S.cfg).getTime() + S.result.total * YEAR);
  }

  var syncTimer = null;
  function syncBody() { return { cfg: S.cfg, tasks: S.tasks, bought: S.bought, life: S.result ? Math.round(S.result.total * 10) / 10 : undefined }; }
  function pushSync(keepalive) {
    clearTimeout(syncTimer); syncTimer = null;
    if (!S.srv.user) return Promise.resolve();
    return api("data", { method: "PUT", body: syncBody(), keepalive: keepalive }).then(function (x) { if (x.status === 401) S.srv.user = null; });
  }
  function save() {
    store(K.cfg, S.cfg); store(K.tasks, S.tasks); store(K.bought, S.bought);
    recompute();
    if (S.srv.user) { clearTimeout(syncTimer); syncTimer = setTimeout(pushSync, 1200); }
  }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden" && syncTimer) pushSync(true); });

  function plan() {
    var u = S.srv.user, now = Date.now() + (S.srv.now ? S.srv.now - bootAt : 0);
    if (!u) return { kind: "guest", left: 0 };
    if (u.paidUntil > now) return { kind: "paid", left: u.paidUntil - now };
    if (u.trialEnds > now) return { kind: "trial", left: u.trialEnds - now };
    return { kind: "free", left: 0 };
  }
  function isPro() { var k = plan().kind; return k === "trial" || k === "paid"; }
  var bootAt = Date.now();

  function boot() {
    return api("me").then(function (x) {
      if (x.ok) { S.srv = Object.assign(S.srv, x.j); bootAt = Date.now(); }
      if (!S.srv.user) return null;
      return api("data").then(function (d) {
        var data = d.ok && d.j.data, owner = load(K.owner, null);
        if (data) {
          store(K.cfg, Object.assign({}, DEFAULTS, data.cfg || {})); store(K.tasks, data.tasks || []); store(K.bought, data.bought || []);
        } else if (owner && owner !== S.srv.user.id) {
          drop(K.cfg); drop(K.tasks); drop(K.bought);
        } else {
          S.needUpload = true;
        }
        store(K.owner, S.srv.user.id);
      });
    }).then(function () {
      S.cfg = Object.assign({}, DEFAULTS, load(K.cfg, {}));
      S.tasks = load(K.tasks, null);
      if (!S.tasks) {
        var t = Date.now();
        S.tasks = [
          { id: "s1", t: "Call your mother", due: t + 2 * 36e5, done: false, created: t },
          { id: "s2", t: "Walk for 20 minutes without your phone", due: 0, done: false, created: t }
        ];
        store(K.tasks, S.tasks);
      }
      S.bought = load(K.bought, []);
      recompute();
      if (S.needUpload) pushSync();
      nav(); ads(); startAlarms();
      if ("serviceWorker" in navigator && !S.native) { try { navigator.serviceWorker.register("/sw.js").catch(function () {}); } catch (e) {} }
      return S;
    });
  }

  // ---------- navigation ----------
  var ICONS = {
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/></svg>',
    tasks: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>',
    hours: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/></svg>',
    rank: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M4 20h16M6 20v-6h3v6M10.5 20V8h3v12M15 20v-9h3v9"/></svg>',
    you: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-3.6 3.8-5.5 7-5.5s6 1.9 7 5.5"/></svg>'
  };
  var TABS = [["clock", "/", "Clock"], ["tasks", "/tasks", "Tasks"], ["hours", "/hours", "Hours"], ["rank", "/rank", "Rank"], ["you", "/account", "You"]];
  function nav() {
    var el = $("tabs"); if (!el) return;
    var cur = document.body.getAttribute("data-tab");
    el.setAttribute("aria-label", "Sections");
    el.innerHTML = TABS.map(function (t) {
      return '<a href="' + t[1] + '"' + (t[0] === cur ? ' aria-current="page"' : "") + ">" + ICONS[t[0]] + "<span>" + t[2] + "</span></a>";
    }).join("");
  }

  // ---------- toast ----------
  function toast(msg, bad) {
    var t = $("m-toast");
    if (!t) { t = document.createElement("div"); t.id = "m-toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.toggle("bad", !!bad); t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 4500);
  }

  // ---------- privacy choices + ads ----------
  // Google ads load only after an explicit "Allow". A Global Privacy Control signal counts as "No".
  function adChoice() {
    var v = load("a-consent", null);
    if (v === "yes" || v === "no") return v;
    if (navigator.globalPrivacyControl === true) return "no";
    return null;
  }
  function setAdChoice(v) { store("a-consent", v); var b = $("m-consent"); if (b) b.remove(); ads(); }
  function consentBanner() {
    if ($("m-consent")) return;
    var b = document.createElement("div");
    b.id = "m-consent"; b.className = "consent"; b.setAttribute("role", "dialog"); b.setAttribute("aria-label", "Privacy choices");
    b.innerHTML = '<p>Ads keep Ashclock free. May Google use cookies to show and measure ads? <a href="/privacy#ads">Details</a></p>' +
      '<div class="seg"><button type="button" class="btn red" data-c="yes">Allow</button><button type="button" class="btn" data-c="no">No thanks</button></div>';
    b.addEventListener("click", function (e) { var c = e.target.getAttribute("data-c"); if (c) setAdChoice(c); });
    document.body.appendChild(b);
  }
  var adsLoaded = false;
  function ads() {
    var slots = document.querySelectorAll("[data-ad]");
    slots.forEach(function (el) { el.hidden = true; el.innerHTML = ""; });
    if (isPro() || S.native) return;
    var a = S.srv.ads, choice = adChoice();
    if (a && a.client && choice === null) consentBanner();
    slots.forEach(function (el) {
      el.hidden = false;
      if (a && a.client && choice === "yes") {
        el.className = "ad";
        el.innerHTML = '<span class="label">Advertisement</span><ins class="adsbygoogle" style="display:block" data-ad-client="' + esc(a.client) + '"' +
          (a.slot ? ' data-ad-slot="' + esc(a.slot) + '"' : "") + ' data-ad-format="auto" data-full-width-responsive="true"></ins>' +
          '<a class="linkbtn" href="/premium">Remove ads</a>';
        if (!adsLoaded) {
          adsLoaded = true;
          var sc = document.createElement("script");
          sc.async = true; sc.crossOrigin = "anonymous";
          sc.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(a.client);
          document.head.appendChild(sc);
        }
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
      } else {
        el.outerHTML = '<a class="ad house row" href="/premium" data-ad><span class="grow"><span class="label">Ashclock Premium</span><span class="k">No ads. Unlimited tasks. Alarms at every deadline.</span></span></a>';
      }
    });
  }

  // ---------- deadline alarms ----------
  function startAlarms() { checkAlarm(); setInterval(checkAlarm, 10000); }
  function checkAlarm() {
    if (!isPro() || $("m-alarm")) return;
    var now = Date.now();
    var t = S.tasks.filter(function (x) { return !x.done && x.due > 0 && x.due <= now && !x.fired; })[0];
    if (!t) return;
    t.fired = true; save();
    var o = document.createElement("div");
    o.className = "overlay"; o.id = "m-alarm";
    o.innerHTML = '<div class="sheet" role="alertdialog" aria-modal="true" aria-labelledby="m-alarm-t"><span class="label">Deadline</span><h2 id="m-alarm-t">Time is up.</h2>' +
      '<p class="serif" style="font-size:22px">' + esc(t.t) + '</p><p class="dim small">Every minute you wait is a minute you do not get back.</p>' +
      '<button class="btn red" data-a="done">Done</button><button class="btn" data-a="snooze">Ten more minutes</button><button class="linkbtn" data-a="close">Dismiss</button></div>';
    document.body.appendChild(o);
    o.querySelector("[data-a=done]").focus();
    o.addEventListener("click", function (e) {
      var a = e.target.getAttribute && e.target.getAttribute("data-a"); if (!a) return;
      if (a === "done") { t.done = true; t.doneAt = Date.now(); }
      if (a === "snooze") { t.due = Date.now() + 10 * 6e4; t.fired = false; }
      save(); o.remove();
      document.dispatchEvent(new CustomEvent("m:tasks"));
    });
    try { if ("Notification" in window && Notification.permission === "granted") new Notification("Time is up: " + t.t); } catch (e) {}
    if (navigator.vibrate) { try { navigator.vibrate([200, 100, 200]); } catch (e) {} }
  }

  // native (iOS app): schedule real notifications so alarms fire with the app closed
  function scheduleNative() {
    var LN = S.native && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
    if (!LN || !isPro()) return;
    var now = Date.now();
    var list = S.tasks.filter(function (t) { return !t.done && t.due > now; }).slice(0, 60).map(function (t, i) {
      return { id: i + 1, title: "Time is up.", body: t.t, schedule: { at: new Date(t.due) } };
    });
    LN.requestPermissions().then(function () {
      return LN.getPending().then(function (p) { return p.notifications.length ? LN.cancel({ notifications: p.notifications }) : null; });
    }).then(function () { return list.length ? LN.schedule({ notifications: list }) : null; }).catch(function () {});
  }

  window.M = {
    DAY: DAY, YEAR: YEAR, BASE: BASE, ILLS: ILLS, WARES: WARES, DEFAULTS: DEFAULTS,
    S: S, $: $, boot: boot, save: save, pushSync: pushSync, api: api, plan: plan, isPro: isPro, compute: compute,
    birthOf: birthOf, bmiOf: bmiOf, fmt: fmt, pad: pad, hstr: hstr, dur: dur, date: date, weekday: weekday, time: time, esc: esc,
    toast: toast, ads: ads, scheduleNative: scheduleNative, adChoice: adChoice, setAdChoice: setAdChoice,
    clearLocal: function () { [K.cfg, K.tasks, K.bought, K.owner].forEach(drop); }
  };
})();
