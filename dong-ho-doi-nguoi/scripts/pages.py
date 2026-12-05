"""Builds every page in public/ from one shared template. Run: python3 scripts/pages.py"""
import os
OUT = os.path.join(os.path.dirname(__file__), '..', 'public')

HEAD = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#0a0a0a">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icon-192.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Ashclock">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="/icon-512.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=IBM+Plex+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="/assets/app.css">
</head>
<body data-tab="{tab}">
<div class="col">
<header class="top"><h1>{heading}</h1><a class="brand" href="/">Ashclock</a></header>
'''
FOOT = '''</div>
<nav class="tabs" id="tabs"></nav>
<script src="/assets/core.js"></script>
<script>
{script}
</script>
</body>
</html>
'''

def page(file, title, heading, tab, desc, main, script):
    html = HEAD.format(title=title, heading=heading, tab=tab, desc=desc) + main.strip('\n') + '\n' + FOOT.format(script=script.strip('\n'))
    open(os.path.join(OUT, file), 'w').write(html)

# ------------------------------------------------------------------ Clock
page('index.html', 'Ashclock', 'Clock', 'clock',
 'How many days you have left, counted to the second.',
 '''
<main>
  <a class="note" id="sample" href="/profile" hidden>This is a sample life. Enter your birth date and habits →</a>
  <section aria-live="off">
    <span class="label flick">Time you have left</span>
    <div class="huge num" id="days">0</div>
    <span class="label">days</span>
    <div class="clockline num" id="hms">&nbsp;</div>
    <p class="dim small" id="beats">&nbsp;</p>
  </section>
  <nav class="rows" aria-label="More">
    <a class="row" href="/certificate"><span class="grow"><span class="k">Death certificate</span><span class="v" id="r-cert">&nbsp;</span></span></a>
    <a class="row" href="/weeks"><span class="grow"><span class="k">What is left</span><span class="v" id="r-left">&nbsp;</span></span></a>
    <a class="row" href="/profile"><span class="grow"><span class="k">Health profile</span><span class="v" id="r-prof">&nbsp;</span></span></a>
  </nav>
  <div data-ad hidden></div>
  <section>
    <p class="serif" style="font-size:22px;font-style:italic;line-height:1.3" id="quote"></p>
    <span class="dim small" id="quoteBy"></span>
  </section>
</main>
''', '''
M.boot().then(function (S) {
  var $ = M.$;
  var Q = [
    ["It is not that we have a short time to live, but that we waste a lot of it.", "Seneca"],
    ["If today were the last day of my life, would I want to do what I am about to do today?", "Steve Jobs, 2005"],
    ["Do not act as if you were going to live ten thousand years. Death hangs over you.", "Marcus Aurelius"],
    ["Here lies someone who meant to start tomorrow.", "An epitaph nobody wants"],
    ["Tomorrow is the most beautiful excuse laziness ever invented.", "Ashclock"]
  ];
  var q = Q[new Date().getDate() % Q.length];
  $("quote").textContent = "\\u201c" + q[0] + "\\u201d"; $("quoteBy").textContent = q[1];
  $("sample").hidden = !!S.cfg.birth;
  $("r-cert").textContent = M.weekday(S.deathAt) + ", " + M.date(S.deathAt) + " · age " + M.fmt(S.result.total, 1);
  var weeks = Math.max(0, (S.deathAt - Date.now()) / (7 * M.DAY));
  $("r-left").textContent = M.fmt(Math.floor(weeks)) + " weekends";
  $("r-prof").textContent = S.result.cause;
  function tick() {
    var now = new Date(), left = Math.max(0, S.deathAt - now);
    var y = 0, cur = new Date(now);
    while (y < 200) { var nx = new Date(cur); nx.setFullYear(nx.getFullYear() + 1); if (nx > S.deathAt) break; cur = nx; y++; }
    var r = Math.max(0, S.deathAt - cur);
    $("days").textContent = M.fmt(Math.floor(left / M.DAY));
    $("hms").innerHTML = y + "y " + Math.floor(r / M.DAY) + "d " + M.pad(Math.floor(r % M.DAY / 36e5)) + ":" + M.pad(Math.floor(r % 36e5 / 6e4)) + ':<span class="s">' + M.pad(Math.floor(r % 6e4 / 1e3)) + "</span>";
    $("beats").textContent = "About " + M.fmt(left / 6e4 * 72) + " heartbeats left.";
  }
  tick(); setInterval(tick, 1000);
});
''')

# ------------------------------------------------------------------ Certificate
page('certificate.html', 'Death Certificate · Ashclock', 'Certificate', 'clock',
 'Your expected date of death, based on your habits.',
 '''
<main>
  <article class="paper" aria-label="Death certificate">
    <div class="frame">
      <div class="label" style="text-align:center;color:#5a544a">Register of remaining days · No. <span id="no">000000</span></div>
      <h3>Certificate of Death</h3>
      <dl>
        <dt>Name</dt><dd>You, the person reading this</dd>
        <dt>Born</dt><dd id="born">&nbsp;</dd>
        <dt>Expected death</dt><dd id="died" style="font-weight:500">&nbsp;</dd>
        <dt>Age at death</dt><dd id="age">&nbsp;</dd>
        <dt>Primary cause</dt><dd id="cause">&nbsp;</dd>
        <dt>Life used so far</dt><dd id="used">&nbsp;</dd>
      </dl>
      <p style="margin-top:16px;font:italic 12px var(--serif)">This document has no legal force. It can still be amended by the deceased, starting today.</p>
    </div>
    <div class="stamp" id="stamp">Not yet<br>too late</div>
  </article>
  <section>
    <button class="btn red block" id="share" type="button">Share your date</button>
    <a class="btn block" href="/profile">Change the outcome</a>
    <p class="dim small">The date moves when your habits move. Exercise, sleep and the Hours ledger all push it.</p>
  </section>
</main>
''', '''
M.boot().then(function (S) {
  var $ = M.$, r = S.result, b = M.birthOf(S.cfg), used = Math.max(0, r.ageNow / r.total);
  $("no").textContent = String(Math.abs(Math.floor(b.getTime() / M.DAY * 7919 + r.total * 1000) % 1000000)).padStart(6, "0");
  $("born").textContent = M.date(b) + (S.cfg.birth ? "" : " (sample)");
  $("died").textContent = M.weekday(S.deathAt) + ", " + M.date(S.deathAt);
  $("age").textContent = M.fmt(r.total, 1) + " years";
  $("cause").textContent = r.cause;
  $("used").textContent = M.fmt(used * 100, 1) + "%";
  $("stamp").innerHTML = r.floored ? "Living on<br>borrowed time" : used > .75 ? "Running<br>out" : "Not yet<br>too late";
  $("share").addEventListener("click", function () {
    var text = "Ashclock says I die on " + M.date(S.deathAt) + ", aged " + M.fmt(r.total, 1) + ". How long do you have?";
    var data = { title: "My death certificate", text: text, url: location.origin };
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    try { navigator.clipboard.writeText(text + " " + location.origin).then(function () { M.toast("Copied. Paste it anywhere."); }, function () { M.toast(text); }); }
    catch (e) { M.toast(text); }
  });
});
''')

# ------------------------------------------------------------------ What is left
page('weeks.html', 'What Is Left · Ashclock', 'What is left', 'clock',
 'Your remaining life, counted in things you can picture.',
 '''
<main>
  <section>
    <p class="dim">"Decades" sounds like a lot. Counted one by one, it is not.</p>
    <div class="rows" id="counts"></div>
  </section>
  <section>
    <span class="label">Your life in weeks</span>
    <p class="dim small">One row is a year. × is a week already gone. The red mark is this week.</p>
    <canvas class="weeks" id="grid" role="img" aria-label="Every week of your life"></canvas>
    <p class="dim small num" id="legend">&nbsp;</p>
  </section>
  <div data-ad hidden></div>
</main>
''', '''
M.boot().then(function (S) {
  var $ = M.$, c = S.cfg;
  var yearsLeft = Math.max(0, (S.deathAt - Date.now()) / M.YEAR), daysLeft = yearsLeft * 365.2425;
  var parentLife = M.BASE.f - 1.5, parentYears = Math.min(yearsLeft, Math.max(0, parentLife - (Number(c.parentAge) || 0)));
  var items = [
    [M.fmt(parentYears * (Number(c.visits) || 0)), "more visits with your parents", "If they live to about " + Math.round(parentLife) + " and you see them " + (c.visits || 0) + " times a year.", true],
    [M.fmt(Math.floor(yearsLeft)), "more New Years", "What did you do with the last one?"],
    [M.fmt(Math.floor(daysLeft / 7)), "more weekends", "Each one spent in bed is crossed off here."],
    [M.fmt(yearsLeft * 12.37), "more full moons", "When did you last look up?"],
    [M.fmt(daysLeft * (Number(c.phone) || 0) / 365.2425 / 24, 1), "years looking at a screen", "Around the clock, at " + (c.phone || 0) + " hours a day.", true],
    [M.fmt(daysLeft * (Number(c.sitting) || 0) / 365.2425 / 24, 1), "years sitting still", "The chair gets the rest of you.", true]
  ];
  $("counts").innerHTML = items.map(function (it) {
    return '<div class="row"><span class="grow"><span class="k"><span class="serif' + (it[3] ? " red" : "") + '" style="font-size:30px">' + it[0] + "</span> " + it[1] + '</span><span class="v">' + it[2] + "</span></span></div>";
  }).join("");
  var cv = $("grid"), ctx = cv.getContext("2d");
  function draw() {
    var years = Math.ceil(S.result.total), cols = 52, w = cv.clientWidth || 320, cell = Math.min(10, w / cols), h = Math.ceil(years * cell), dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    var lived = Math.floor((Date.now() - M.birthOf(c)) / (7 * M.DAY)), total = Math.floor(S.result.total * 52.1775);
    for (var i = 0; i < total; i++) {
      var x = (i % cols) * cell + cell / 2, y = Math.floor(i / cols) * cell + cell / 2, r = cell * .28;
      if (i < lived) { ctx.strokeStyle = "#5d5a55"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke(); }
      else if (i === lived) { ctx.fillStyle = "#e01b12"; ctx.fillRect(x - cell * .4, y - cell * .4, cell * .8, cell * .8); }
      else { ctx.fillStyle = "#3a3835"; ctx.beginPath(); ctx.arc(x, y, Math.max(.8, cell * .12), 0, 7); ctx.fill(); }
    }
    $("legend").textContent = M.fmt(Math.min(lived, total)) + " weeks gone · " + M.fmt(Math.max(0, total - lived - 1)) + " left";
  }
  draw(); addEventListener("resize", draw);
});
''')

# ------------------------------------------------------------------ Tasks
page('tasks.html', 'Tasks · Ashclock', 'Tasks', 'tasks',
 'Things to finish before it is too late, with an alarm at every deadline.',
 '''
<main>
  <form class="col" id="add" autocomplete="off" style="display:flex;flex-direction:column;gap:12px">
    <div class="field"><label class="label" for="title">Before it is too late</label><input type="text" id="title" maxlength="140" placeholder="Call your mother" required></div>
    <div class="field"><label class="label" for="due">Deadline (optional)</label><input type="datetime-local" id="due"></div>
    <button class="btn red" type="submit" id="addBtn">Add</button>
    <p class="dim small" id="limit">&nbsp;</p>
  </form>
  <section>
    <p class="num small" id="stats">&nbsp;</p>
    <div class="seg" role="group" aria-label="Filter">
      <button type="button" id="fOpen" aria-pressed="true">Open</button>
      <button type="button" id="fDone" aria-pressed="false">Done</button>
    </div>
    <div class="rows" id="list"></div>
  </section>
  <section id="notifyBox" hidden>
    <button class="btn" type="button" id="notify">Allow notifications</button>
    <p class="dim small">Alarms also show on screen while Ashclock is open.</p>
  </section>
  <div data-ad hidden></div>
</main>
''', '''
M.boot().then(function (S) {
  var $ = M.$, showDone = false, LIMIT = 3;
  function openTasks() { return S.tasks.filter(function (t) { return !t.done; }); }
  function render() {
    var now = Date.now(), pro = M.isPro();
    var list = S.tasks.filter(function (t) { return !!t.done === showDone; });
    list.sort(showDone ? function (a, b) { return (b.doneAt || 0) - (a.doneAt || 0); } : function (a, b) { return (a.due || 9e15) - (b.due || 9e15); });
    $("list").innerHTML = list.length ? list.map(function (t) {
      var over = !t.done && t.due && t.due < now, d = t.due ? new Date(t.due) : null;
      var sub = t.done ? "Done " + (t.doneAt ? M.date(new Date(t.doneAt)) : "") : !d ? "No deadline" : over ? "OVERDUE " + M.dur(now - t.due) : "Due in " + M.dur(t.due - now) + " · " + M.time(d) + ", " + M.date(d);
      return '<div class="row" data-id="' + M.esc(t.id) + '"><input type="checkbox" class="tick" aria-label="Done" ' + (t.done ? "checked" : "") + ' style="width:20px;height:20px;accent-color:#b3140d">' +
        '<span class="grow"><span class="k" style="' + (t.done ? "text-decoration:line-through;color:var(--dim)" : "") + '">' + M.esc(t.t) + '</span><span class="v' + (over ? " red" : "") + '">' + sub + "</span></span>" +
        '<button class="linkbtn del" type="button" aria-label="Delete" style="text-decoration:none;font-size:16px">×</button></div>';
    }).join("") : '<p class="empty">' + (showDone ? "Nothing finished yet." : "Nothing left. Either you did it all, or you have not dared to write it down.") + "</p>";
    var sod = new Date(); sod.setHours(0, 0, 0, 0);
    var doneToday = S.tasks.filter(function (t) { return t.done && t.doneAt >= sod.getTime(); }).length;
    var overdue = openTasks().filter(function (t) { return t.due && t.due < now; }).length;
    $("stats").innerHTML = "Done today " + doneToday + " · " + (overdue ? '<span class="red">Overdue ' + overdue + "</span>" : "Overdue 0");
    var n = openTasks().length;
    $("limit").innerHTML = pro ? "Unlimited tasks. Alarms on." : 'Free plan: ' + n + "/" + LIMIT + ' open tasks, no alarms. <a href="/premium">Premium</a>';
    $("addBtn").disabled = !pro && n >= LIMIT;
    $("notifyBox").hidden = !pro || S.native || !("Notification" in window) || Notification.permission !== "default";
    M.scheduleNative();
  }
  $("add").addEventListener("submit", function (e) {
    e.preventDefault();
    var title = $("title").value.trim(); if (!title) return;
    if (!M.isPro() && openTasks().length >= LIMIT) { location.href = "/premium"; return; }
    var due = 0, v = $("due").value;
    if (v) { var p = v.split(/[-T:]/).map(Number); due = new Date(p[0], p[1] - 1, p[2], p[3], p[4]).getTime(); }
    S.tasks.push({ id: "t" + Date.now().toString(36), t: title, due: due, done: false, created: Date.now() });
    $("title").value = ""; $("due").value = ""; showDone = false; setFilter(); M.save(); render();
  });
  $("list").addEventListener("click", function (e) {
    var row = e.target.closest(".row"); if (!row) return;
    var t = S.tasks.filter(function (x) { return x.id === row.getAttribute("data-id"); })[0]; if (!t) return;
    if (e.target.classList.contains("tick")) { t.done = e.target.checked; t.doneAt = t.done ? Date.now() : 0; }
    else if (e.target.classList.contains("del")) { S.tasks = S.tasks.filter(function (x) { return x !== t; }); }
    else return;
    M.save(); render();
  });
  function setFilter() { $("fOpen").setAttribute("aria-pressed", String(!showDone)); $("fDone").setAttribute("aria-pressed", String(showDone)); }
  $("fOpen").addEventListener("click", function () { showDone = false; setFilter(); render(); });
  $("fDone").addEventListener("click", function () { showDone = true; setFilter(); render(); });
  $("notify").addEventListener("click", function () { try { Notification.requestPermission().then(render); } catch (e) {} });
  document.addEventListener("m:tasks", render);
  render(); setInterval(render, 30000);
});
''')

# ------------------------------------------------------------------ Hours
page('hours.html', 'Hours · Ashclock', 'Hours', 'hours',
 'Buy hours of life with things that are good for you. Lose them to the rest.',
 '''
<main>
  <section>
    <span class="label">Balance</span>
    <div class="num" style="font-size:44px;line-height:1.1" id="bal">0m</div>
    <p class="dim small" id="today">&nbsp;</p>
    <p class="dim small">Every hour lands on your clock. Nobody sells life for money. Here you pay in effort.</p>
  </section>
  <section><span class="label">Earn</span><div class="rows" id="earn"></div></section>
  <section><span class="label">Lose</span><div class="rows" id="lose"></div></section>
  <section><span class="label">Recent</span><div class="rows" id="log"></div></section>
  <p class="note">Population averages from large studies, not promises to one person. Each item has a daily cap.</p>
  <div data-ad hidden></div>
</main>
''', '''
M.boot().then(function (S) {
  var $ = M.$;
  function sod() { var d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function count(id) { var s = sod(); return S.bought.filter(function (e) { return e.id === id && e.at >= s; }).length; }
  function row(w) {
    var n = count(w.id), full = n >= w.cap;
    return '<div class="row"><span class="grow"><span class="k">' + w.name + '</span><span class="v">' + w.src + " · today " + n + "/" + w.cap + "</span></span>" +
      '<span class="num ' + (w.sell ? "red" : "") + '" style="min-width:70px;text-align:right">' + M.hstr(w.h) + "</span>" +
      '<button class="btn" type="button" data-w="' + w.id + '"' + (full ? " disabled" : "") + ">" + (w.sell ? "Did it" : "Earn") + "</button></div>";
  }
  function render() {
    var total = S.bought.reduce(function (s, e) { return s + e.h; }, 0), s0 = sod();
    var today = S.bought.filter(function (e) { return e.at >= s0; }).reduce(function (s, e) { return s + e.h; }, 0);
    $("bal").textContent = M.hstr(total); $("bal").className = "num" + (total < 0 ? " red" : "");
    $("today").textContent = "Today " + M.hstr(today);
    $("earn").innerHTML = M.WARES.filter(function (w) { return !w.sell; }).map(row).join("");
    $("lose").innerHTML = M.WARES.filter(function (w) { return w.sell; }).map(row).join("");
    var recent = S.bought.slice(-6).reverse();
    $("log").innerHTML = recent.length ? recent.map(function (e) {
      var w = M.WARES.filter(function (x) { return x.id === e.id; })[0] || { name: e.id };
      return '<div class="row"><span class="grow"><span class="k">' + w.name + '</span><span class="v">' + M.time(new Date(e.at)) + ", " + M.date(new Date(e.at)) + '</span></span><span class="num">' + M.hstr(e.h) + '</span><button class="linkbtn" type="button" data-undo="' + e.at + '">Undo</button></div>';
    }).join("") : '<p class="empty">No entries yet.</p>';
  }
  document.querySelector("main").addEventListener("click", function (e) {
    var id = e.target.getAttribute("data-w"), undo = e.target.getAttribute("data-undo");
    if (id) {
      var w = M.WARES.filter(function (x) { return x.id === id; })[0];
      if (!w || count(id) >= w.cap) return;
      S.bought.push({ id: id, h: w.h, at: Date.now() }); M.save(); render();
      M.toast((w.sell ? "Lost " : "Earned ") + M.hstr(Math.abs(w.h)).replace(/^[+\\u2212]/, "") + ".");
    } else if (undo) {
      S.bought = S.bought.filter(function (x) { return String(x.at) !== undo; }); M.save(); render();
    }
  });
  render();
});
''')

# ------------------------------------------------------------------ Rank
page('rank.html', 'Rank · Ashclock', 'Rank', 'rank',
 'Compare your expected lifespan, hours earned and tasks finished with everyone else.',
 '''
<main>
  <section>
    <span class="label">Your expected lifespan</span>
    <div><span class="serif num" style="font-size:64px;line-height:1" id="life">0</span> <span class="dim">years</span></div>
    <p id="vs">&nbsp;</p>
    <p class="dim small" id="pos">&nbsp;</p>
  </section>
  <section>
    <div class="seg" role="group" aria-label="Board">
      <button type="button" data-b="life" aria-pressed="true">Longest life</button>
      <button type="button" data-b="hours" aria-pressed="false">Hours this week</button>
      <button type="button" data-b="done" aria-pressed="false">Tasks this week</button>
    </div>
    <ol class="board" id="board"><li class="empty">Loading…</li></ol>
  </section>
  <section>
    <span class="label" id="joinLabel">Join the board</span>
    <p class="dim small">Only your display name and the final numbers are shown. Never your health details.</p>
    <form class="seg" id="join" style="flex-wrap:nowrap;gap:10px" novalidate>
      <input type="text" id="nick" maxlength="24" placeholder="Display name" aria-label="Display name" autocomplete="nickname">
      <button class="btn red" type="submit" id="joinBtn">Join</button>
    </form>
    <button class="linkbtn" type="button" id="leave" hidden>Leave the board</button>
    <p class="err" id="err" role="alert"></p>
  </section>
  <div data-ad hidden></div>
</main>
''', '''
M.boot().then(function (S) {
  var $ = M.$, key = "life", board = null;
  var base = M.BASE[S.cfg.sex] || M.BASE.m, diff = S.result.total - base;
  $("life").textContent = M.fmt(S.result.total, 1);
  $("vs").innerHTML = '<span class="' + (diff >= 0 ? "" : "red") + '">' + (diff >= 0 ? "+" : "\\u2212") + M.fmt(Math.abs(diff), 1) + " years</span> " + '<span class="dim">against the average (' + M.fmt(base, 1) + ").</span>";
  function val(v) { return key === "life" ? M.fmt(v, 1) : key === "hours" ? M.hstr(v) : v + (v === 1 ? " task" : " tasks"); }
  function render() {
    document.querySelectorAll("[data-b]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-b") === key)); });
    if (!board) return;
    var rows = board[key] || [];
    $("board").innerHTML = rows.length ? rows.map(function (r) {
      return '<li class="' + (r.me ? "me" : "") + '"><span class="rk">' + r.rank + "</span><span>" + M.esc(r.nick) + (r.me ? " (you)" : "") + '</span><span class="vl">' + val(r.value) + "</span></li>";
    }).join("") : '<li class="empty">Nobody here yet. Be the first.</li>';
    var me = board[key + "Me"];
    $("pos").textContent = board.joined && me ? "You are #" + me.rank + " of " + board.total + "." : board.total ? board.total + " people on the board." : "";
    $("joinLabel").textContent = board.joined ? "You are on the board" : "Join the board";
    $("joinBtn").textContent = board.joined ? "Rename" : "Join";
    $("leave").hidden = !board.joined;
    if (!$("nick").value) $("nick").value = board.nick || "";
  }
  function loadBoard() { M.api("board").then(function (x) { if (x.ok) { board = x.j; render(); } else $("board").innerHTML = '<li class="empty">Could not load the board. Check your connection.</li>'; }); }
  document.querySelector("[data-b]").parentNode.addEventListener("click", function (e) { var k = e.target.getAttribute("data-b"); if (k) { key = k; render(); } });
  $("join").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!S.srv.user) { location.href = "/account?next=/rank"; return; }
    var nick = $("nick").value.trim();
    if (nick.length < 2) { $("err").textContent = "Your display name needs at least 2 characters."; return; }
    $("err").textContent = "";
    M.pushSync().then(function () { return M.api("board", { method: "POST", body: { nick: nick, life: Math.round(S.result.total * 10) / 10 } }); })
      .then(function (x) { if (!x.ok) { $("err").textContent = x.j.error || "Could not join."; return; } M.toast("You are on the board."); loadBoard(); });
  });
  $("leave").addEventListener("click", function () { M.api("board", { method: "POST", body: { leave: true } }).then(function () { M.toast("You left the board."); loadBoard(); }); });
  render(); loadBoard();
});
''')

# ------------------------------------------------------------------ Profile
page('profile.html', 'Health Profile · Ashclock', 'Profile', 'you',
 'Your habits and conditions. They decide the date on your certificate.',
 '''
<main>
  <section>
    <p class="dim" id="sampleNote">Every change moves your date immediately.</p>
    <div class="field"><label class="label" for="birth">Date of birth</label><input type="date" id="birth"></div>
    <div class="field"><span class="label">Sex</span><div class="seg" data-key="sex"><button type="button" data-v="m">Male</button><button type="button" data-v="f">Female</button></div></div>
  </section>
  <section class="rows" id="steps"></section>
  <section>
    <div class="field"><span class="label">Smoking</span><div class="seg" data-key="smoke"><button type="button" data-v="never">Never</button><button type="button" data-v="quit">Quit</button><button type="button" data-v="yes">Smoker</button></div></div>
    <div class="field"><span class="label">Alcohol per week</span><div class="seg" data-key="alcohol"><button type="button" data-v="0">Under 10</button><button type="button" data-v="1">10–20</button><button type="button" data-v="2">20–35</button><button type="button" data-v="3">Over 35</button></div><span class="dim small">One drink = one beer or one small glass of spirits.</span></div>
  </section>
  <section>
    <span class="label">Conditions</span>
    <div id="ills"></div>
    <p class="note">A statistical estimate from large studies, not a diagnosis. If you are ill, the number that matters is the one your doctor gives you.</p>
    <p class="dim small" id="where">&nbsp;</p>
    <button class="linkbtn" type="button" id="clear">Clear my health profile</button>
  </section>
  <section>
    <span class="label">Result</span>
    <p><span class="serif" style="font-size:40px" id="total">0</span> <span class="dim">years · <a href="/certificate">certificate</a></span></p>
    <details>
      <summary class="label" style="cursor:pointer;padding:8px 0">How this is calculated</summary>
      <div class="rows" id="ledger"></div>
    </details>
  </section>
</main>
''', '''
M.boot().then(function (S) {
  var $ = M.$, c = S.cfg;
  var STEPS = [
    ["height", "Height", "cm", 1, 100, 230], ["weight", "Weight", "kg", 1, 25, 250], ["exercise", "Exercise", "min/day", 5, 0, 300],
    ["sitting", "Sitting", "h/day", .5, 0, 20], ["sleep", "Sleep", "h/night", .5, 2, 14], ["phone", "Screen time", "h/day", .5, 0, 20],
    ["parentAge", "Your parents' age", "years", 1, 20, 110], ["visits", "Visits to your parents", "/year", 1, 0, 365]
  ];
  function show(v) { return String(Math.round(v * 10) / 10); }
  $("steps").innerHTML = STEPS.map(function (s) {
    return '<div class="row"><span class="grow"><span class="k">' + s[1] + '</span><span class="v" id="h-' + s[0] + '"></span></span><span class="step"><button type="button" data-k="' + s[0] + '" data-d="-1" aria-label="Less">−</button><output id="o-' + s[0] + '"></output><button type="button" data-k="' + s[0] + '" data-d="1" aria-label="More">+</button></span></div>';
  }).join("");
  $("ills").innerHTML = M.ILLS.map(function (i) {
    return '<label class="check"><input type="checkbox" value="' + i.id + '"><span class="grow">' + i.name + '</span><span class="red small num">−' + i.y + "y</span></label>";
  }).join("");
  function render() {
    $("birth").value = c.birth || "";
    $("sampleNote").textContent = c.birth ? "Every change moves your date immediately." : "This is a sample person born on Jan 1, 2000. Enter your own date of birth.";
    STEPS.forEach(function (s) { $("o-" + s[0]).textContent = show(Number(c[s[0]]) || 0) + " " + s[2]; });
    var bmi = M.bmiOf(c); $("h-weight").textContent = bmi ? "BMI " + bmi.toFixed(1) : "";
    document.querySelectorAll(".seg[data-key]").forEach(function (g) {
      var k = g.getAttribute("data-key");
      g.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(String(c[k]) === b.getAttribute("data-v"))); });
    });
    document.querySelectorAll("#ills input").forEach(function (x) { x.checked = (c.ills || []).indexOf(x.value) >= 0; });
    $("total").textContent = M.fmt(S.result.total, 1);
    $("ledger").innerHTML = S.result.rows.map(function (r) {
      var y = r.base ? M.fmt(r.y, 1) : (r.y > .05 ? "+" : r.y < -.05 ? "\\u2212" : "\\u00b1") + M.fmt(Math.abs(r.y), 1);
      return '<div class="row"><span class="grow"><span class="k">' + r.k + (r.v ? " · " + r.v : "") + '</span><span class="v">' + r.src + '</span></span><span class="num ' + (!r.base && r.y < -.05 ? "red" : "") + '">' + y + "</span></div>";
    }).join("");
  }
  function changed() { M.save(); render(); }
  $("birth").addEventListener("change", function () { c.birth = $("birth").value; changed(); });
  $("steps").addEventListener("click", function (e) {
    var k = e.target.getAttribute("data-k"); if (!k) return;
    var s = STEPS.filter(function (x) { return x[0] === k; })[0];
    c[k] = Math.max(s[4], Math.min(s[5], Math.round(((Number(c[k]) || 0) + s[3] * Number(e.target.getAttribute("data-d"))) * 10) / 10)); changed();
  });
  document.querySelectorAll(".seg[data-key]").forEach(function (g) {
    g.addEventListener("click", function (e) { var v = e.target.getAttribute("data-v"); if (v === null) return; c[g.getAttribute("data-key")] = v; changed(); });
  });
  $("where").textContent = S.srv.user ? "Health details are sensitive data. They are stored encrypted in your account, used only for this estimate, and never shown on the leaderboard." : "Without an account, these details never leave this device.";
  $("clear").addEventListener("click", function () {
    Object.keys(M.DEFAULTS).forEach(function (k) { c[k] = Array.isArray(M.DEFAULTS[k]) ? [] : M.DEFAULTS[k]; });
    changed(); M.toast("Health profile cleared.");
  });
  $("ills").addEventListener("change", function (e) {
    c.ills = (c.ills || []).filter(function (x) { return x !== e.target.value; });
    if (e.target.checked) c.ills.push(e.target.value);
    changed();
  });
  render();
});
''')

# ------------------------------------------------------------------ Account
page('account.html', 'You · Ashclock', 'You', 'you',
 'Your account, plan and settings.',
 '''
<main>
  <section id="out" hidden>
    <div class="seg" role="group" aria-label="Mode"><button type="button" id="mUp" aria-pressed="true">Create account</button><button type="button" id="mIn" aria-pressed="false">Sign in</button></div>
    <form id="auth" novalidate style="display:flex;flex-direction:column;gap:12px">
      <div class="field" id="nameF"><label class="label" for="name">Name (optional)</label><input type="text" id="name" maxlength="60" autocomplete="nickname"></div>
      <div class="field"><label class="label" for="email">Email</label><input type="email" id="email" autocomplete="email" required></div>
      <div class="field"><label class="label" for="pass">Password, 8+ characters</label><input type="password" id="pass" autocomplete="new-password" required></div>
      <label class="check" id="consentF"><input type="checkbox" id="consent"><span class="grow small">I am 16 or older. I accept the <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>, and I agree that Ashclock stores my health profile to calculate my estimate.</span></label>
      <p class="err" id="authErr" role="alert"></p>
      <button class="btn red" type="submit" id="authBtn">Create account · 3 days free</button>
      <p class="dim small" id="authNote">Everything you entered on this device moves into your account.</p>
    </form>
  </section>
  <section id="in" hidden>
    <span class="label">Signed in</span>
    <p class="serif" style="font-size:26px" id="who">&nbsp;</p>
    <p class="dim small" id="email2">&nbsp;</p>
  </section>
  <nav class="rows" aria-label="Settings">
    <a class="row" href="/premium"><span class="grow"><span class="k">Premium</span><span class="v" id="planV">&nbsp;</span></span></a>
    <a class="row" href="/profile"><span class="grow"><span class="k">Health profile</span><span class="v">Habits and conditions</span></span></a>
    <a class="row" href="/certificate"><span class="grow"><span class="k">Death certificate</span><span class="v">Share your date</span></span></a>
    <a class="row" href="/privacy"><span class="grow"><span class="k">Privacy policy</span><span class="v">What we keep, why, and your rights</span></span></a>
    <a class="row" href="/terms"><span class="grow"><span class="k">Terms of service</span><span class="v">Including refunds and complaints</span></span></a>
    <a class="row" href="/contact"><span class="grow"><span class="k">Contact and complaints</span><span class="v">Support, refunds, privacy requests</span></span></a>
    <a class="row" href="/licenses"><span class="grow"><span class="k">Licenses</span><span class="v">Fonts and open-source software</span></span></a>
    <a class="row" href="/admin" id="adminRow" hidden><span class="grow"><span class="k">Admin</span><span class="v">Users, revenue, orders</span></span></a>
  </nav>
  <section id="install" hidden>
    <span class="label">Install</span>
    <p class="dim small" id="installText">Add Ashclock to your home screen to use it like an app.</p>
    <button class="btn" type="button" id="installBtn" hidden>Install</button>
  </section>
  <section>
    <span class="label">Your data</span>
    <button class="btn" type="button" id="export">Download my data</button>
    <button class="btn" type="button" id="adPrefs">Ad privacy choices</button>
    <p class="dim small" id="adPrefsNote">&nbsp;</p>
  </section>
  <section id="danger" hidden>
    <button class="btn" type="button" id="logout">Sign out</button>
    <details>
      <summary class="linkbtn" style="list-style:none;padding:8px 0">Delete account</summary>
      <form id="del" novalidate style="display:flex;flex-direction:column;gap:10px;padding-top:8px">
        <p class="dim small">Deletes your profile, tasks, hours and leaderboard entry. This cannot be undone.</p>
        <input type="password" id="delPass" autocomplete="current-password" placeholder="Your password" aria-label="Password">
        <button class="btn" type="submit">Delete forever</button>
        <p class="err" id="delErr" role="alert"></p>
      </form>
    </details>
  </section>
</main>
''', '''
M.boot().then(function (S) {
  var $ = M.$, u = S.srv.user, mode = "up", p = M.plan();
  var next = new URLSearchParams(location.search).get("next");
  $("out").hidden = !!u; $("in").hidden = !u; $("danger").hidden = !u; $("adminRow").hidden = !(u && u.role === "admin");
  if (u) { $("who").textContent = u.name || u.email; $("email2").textContent = u.email; }
  $("planV").textContent = p.kind === "paid" ? "Active, " + M.dur(p.left) + " left" : p.kind === "trial" ? "Free trial, " + M.dur(p.left) + " left" : p.kind === "free" ? "Trial ended" : "3 days free with an account";
  function setMode(m) {
    mode = m; $("mUp").setAttribute("aria-pressed", String(m === "up")); $("mIn").setAttribute("aria-pressed", String(m === "in"));
    $("nameF").hidden = m !== "up"; $("authNote").hidden = m !== "up"; $("consentF").hidden = m !== "up"; $("authErr").textContent = "";
    $("authBtn").textContent = m === "up" ? "Create account \\u00b7 3 days free" : "Sign in";
    $("pass").setAttribute("autocomplete", m === "up" ? "new-password" : "current-password");
  }
  $("mUp").addEventListener("click", function () { setMode("up"); });
  $("mIn").addEventListener("click", function () { setMode("in"); });
  $("auth").addEventListener("submit", function (e) {
    e.preventDefault();
    var email = $("email").value.trim(), pass = $("pass").value;
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)) { $("authErr").textContent = "That email does not look right."; return; }
    if (pass.length < 8) { $("authErr").textContent = "Password needs at least 8 characters."; return; }
    if (mode === "up" && !$("consent").checked) { $("authErr").textContent = "Please tick the box to continue."; return; }
    $("authBtn").disabled = true;
    var body = { email: email, password: pass }; if (mode === "up") { body.name = $("name").value.trim(); body.consent = true; }
    M.api(mode === "up" ? "auth/register" : "auth/login", { method: "POST", body: body }).then(function (x) {
      if (!x.ok) { $("authBtn").disabled = false; $("authErr").textContent = x.j.error || "That did not work. Try again."; return; }
      var go = function () { location.href = next && next.charAt(0) === "/" ? next : "/"; };
      if (mode === "up") { S.srv.user = x.j.user; try { localStorage.setItem("m-owner", JSON.stringify(x.j.user.id)); } catch (er) {} M.pushSync().then(go); } else go();
    });
  });
  $("logout").addEventListener("click", function () {
    M.pushSync().then(function () { return M.api("auth/logout", { method: "POST", body: {} }); }).then(function () { M.clearLocal(); location.href = "/"; });
  });
  $("del").addEventListener("submit", function (e) {
    e.preventDefault();
    M.api("account/delete", { method: "POST", body: { password: $("delPass").value } }).then(function (x) {
      if (!x.ok) { $("delErr").textContent = x.j.error || "Could not delete."; return; }
      M.clearLocal(); location.href = "/";
    });
  });
  var standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if (!standalone && !S.native) {
    if (/iphone|ipad|ipod/i.test(navigator.userAgent)) { $("install").hidden = false; $("installText").textContent = "In Safari, tap Share, then \\u201cAdd to Home Screen\\u201d."; }
    var deferred;
    addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; $("install").hidden = false; $("installBtn").hidden = false; });
    $("installBtn").addEventListener("click", function () { if (deferred) { deferred.prompt(); deferred = null; } });
  }
  function adNote() { var c = M.adChoice(); $("adPrefsNote").textContent = c === "yes" ? "Google ads: allowed." : c === "no" ? "Google ads: off. You see our own notice instead." : "Not chosen yet."; }
  adNote();
  $("adPrefs").addEventListener("click", function () { M.setAdChoice(M.adChoice() === "yes" ? "no" : "yes"); adNote(); M.toast(M.adChoice() === "yes" ? "Ads allowed." : "Google ads turned off."); });
  $("export").addEventListener("click", function () {
    var pack = { exportedAt: new Date().toISOString(), account: S.srv.user, profile: S.cfg, tasks: S.tasks, hours: S.bought, estimate: { lifespan: S.result.total, expectedDeath: S.deathAt.toISOString() } };
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(pack, null, 2)], { type: "application/json" })); a.download = "ashclock-data.json";
    document.body.appendChild(a); a.click(); a.remove();
  });
  setMode(next ? "in" : "up");
});
''')

# ------------------------------------------------------------------ Premium
page('premium.html', 'Premium · Ashclock', 'Premium', 'you',
 'No ads, unlimited tasks and an alarm at every deadline.',
 '''
<main>
  <section>
    <p class="serif" style="font-size:30px;line-height:1.15">Buy back your attention.</p>
    <div class="rows">
      <div class="row"><span class="grow"><span class="k">No ads</span></span></div>
      <div class="row"><span class="grow"><span class="k">Unlimited tasks</span><span class="v">Free plan keeps 3 open tasks</span></span></div>
      <div class="row"><span class="grow"><span class="k">An alarm at every deadline</span><span class="v">On screen, and as a notification where allowed</span></span></div>
      <div class="row"><span class="grow"><span class="k">Your data on every device</span></span></div>
    </div>
    <p class="dim small" id="status">&nbsp;</p>
  </section>
  <section id="buy">
    <span class="label">Choose a period</span>
    <div class="seg" id="packs" role="radiogroup" aria-label="Period"></div>
    <p class="num" id="price">&nbsp;</p>
    <button class="btn red block" type="button" id="qr">Pay by bank QR</button>
    <button class="btn block" type="button" id="card">Pay by Visa / Mastercard</button>
    <p class="err" id="err" role="alert"></p>
    <p class="dim small">Payments are handled by payOS (QR) and VNPAY (cards). Ashclock never sees your card. No automatic renewal: you pay for the period you choose.</p>
  </section>
  <section id="nativeNote" hidden>
    <p class="dim">Premium can't be purchased inside the app yet.</p>
  </section>
</main>
''', '''
M.boot().then(function (S) {
  var $ = M.$, months = 1, q = new URLSearchParams(location.search), p = M.plan();
  $("status").textContent = p.kind === "paid" ? "Premium is active for " + M.dur(p.left) + "." : p.kind === "trial" ? "Free trial: " + M.dur(p.left) + " left." : p.kind === "free" ? "Your trial has ended." : "Create an account to start 3 free days.";
  if (S.native) { $("buy").hidden = true; $("nativeNote").hidden = false; }
  $("packs").innerHTML = (S.srv.packs || [1, 3, 6, 12]).map(function (m) { return '<button type="button" data-m="' + m + '">' + m + (m === 1 ? " month" : " months") + "</button>"; }).join("");
  function render() {
    document.querySelectorAll("#packs button").forEach(function (b) { b.setAttribute("aria-pressed", String(Number(b.getAttribute("data-m")) === months)); });
    $("price").textContent = M.fmt(S.srv.price * months) + " VND" + (months > 1 ? " · " + M.fmt(S.srv.price) + " VND a month" : "");
    $("qr").disabled = !S.srv.pay.qr; $("card").disabled = !S.srv.pay.card;
    if (!S.srv.pay.qr && !S.srv.pay.card) $("err").textContent = "Checkout opens soon.";
  }
  $("packs").addEventListener("click", function (e) { var m = e.target.getAttribute("data-m"); if (m) { months = Number(m); render(); } });
  function pay(method) {
    if (!S.srv.user) { location.href = "/account?next=/premium"; return; }
    $("err").textContent = "Opening checkout\\u2026"; $("qr").disabled = $("card").disabled = true;
    M.api("pay/create", { method: "POST", body: { months: months, method: method } }).then(function (x) {
      if (x.ok && x.j.url) { location.href = x.j.url; return; }
      $("err").textContent = x.j.error || "Could not open checkout."; render();
    });
  }
  $("qr").addEventListener("click", function () { pay("qr"); });
  $("card").addEventListener("click", function () { pay("card"); });
  render();
  var st = q.get("pay"), order = q.get("order");
  if (st) {
    history.replaceState(null, "", "/premium");
    if (st === "cancel" || st === "fail") { M.toast(st === "cancel" ? "Payment cancelled. You were not charged." : "Payment failed. You were not charged.", true); return; }
    var tries = 0;
    (function check() {
      M.api("pay/check?order=" + encodeURIComponent(order)).then(function (x) {
        var o = x.j.order;
        if (o && o.status === "PAID") { S.srv.user = x.j.user; M.toast("Paid. Premium until " + M.date(new Date(x.j.user.paidUntil)) + "."); $("status").textContent = "Premium is active."; M.ads(); }
        else if (o && o.status === "PENDING" && ++tries < 10) { M.toast("Waiting for the payment to confirm\\u2026"); setTimeout(check, 3000); }
        else if (o) M.toast("No payment received for this order yet. If you were charged, Premium activates within minutes.", true);
      });
    })();
  }
});
''')

import sys; sys.path.insert(0, os.path.dirname(__file__))
import legal_pages
legal_pages.build(page)
print('pages built')
