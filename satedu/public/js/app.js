// SATedu — ứng dụng một trang (SPA) chạy bằng hash routing, lưu dữ liệu trong localStorage.
(function () {
  const E = window.SATEngine;
  const Q = {}; window.QUESTIONS.forEach((q) => (Q[q.id] = q));
  const STORE_KEY = 'satedu_v1';
  const FREE_TUTOR_PER_DAY = 5;
  const PLANS = {
    monthly: { name: 'Gia sư AI · Tháng', price: 399000, days: 30, label: '399.000đ / tháng' },
    yearly:  { name: 'Gia sư AI · Năm',   price: 2000000, days: 365, label: '2.000.000đ / năm' },
  };

  // ───────── State ─────────
  const load = () => { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; } };
  let S = Object.assign({ user: null, sub: null, attempts: [], tutor: { day: '', used: 0, log: [] } }, load());
  const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(S));

  const isPremium = () => !!(S.sub && S.sub.expires > Date.now());
  const canTakeTest = (t) => t.free || isPremium();
  const freeQIds = new Set(window.TESTS.filter((t) => t.free).flatMap((t) => t.questions));

  // ───────── Helpers ─────────
  const $ = (sel, root = document) => root.querySelector(sel);
  const app = $('#app');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const vnd = (n) => n.toLocaleString('vi-VN') + 'đ';
  const fmtDate = (d) => new Date(d).toLocaleDateString('vi-VN');
  const LETTERS = ['A', 'B', 'C', 'D'];
  const toast = (msg) => {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
  };
  let cleanup = null; // gỡ timer khi rời trang

  // ───────── Router ─────────
  const routes = {
    '': home, dashboard, tests, exam, result, practice, roadmap, tutor, pricing, start, account,
  };
  const needsUser = ['dashboard', 'tests', 'exam', 'result', 'practice', 'roadmap', 'tutor', 'account'];

  function render() {
    if (cleanup) { cleanup(); cleanup = null; }
    const [name, ...args] = location.hash.replace(/^#\/?/, '').split('/');
    if (needsUser.includes(name) && !S.user) { location.hash = '#/start'; return; }
    const view = routes[name] || home;
    document.querySelectorAll('.nav a[data-route]').forEach((a) => a.classList.toggle('active', a.dataset.route === name));
    $('#nav').classList.remove('open');
    renderNavUser();
    view(...args);
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);
  $('#menuBtn').onclick = () => $('#nav').classList.toggle('open');

  function renderNavUser() {
    $('#navUser').innerHTML = S.user
      ? `<a href="#/account" data-route="account">${isPremium() ? '<span class="badge pro">PRO</span> ' : ''}${esc(S.user.name)}</a>`
      : `<a href="#/start" class="btn sm">Học thử miễn phí</a>`;
  }

  // ───────── Trang chủ ─────────
  function home() {
    const p = S.user ? E.predict(S) : null;
    app.innerHTML = `
    <section class="hero">
      <div>
        <span class="badge">Digital SAT 2026 · Ứng dụng AI</span>
        <h1>Luyện SAT thông minh hơn với <span class="hl">Gia sư AI</span> của riêng bạn</h1>
        <p class="lead">SATedu chấm điểm tức thì, dự đoán điểm SAT của bạn, chỉ ra chính xác dạng bài còn yếu và tự động lập lộ trình học theo ngày đến kỳ thi.</p>
        <div class="row">
          <a class="btn lg" href="${S.user ? '#/dashboard' : '#/start'}">${S.user ? 'Vào bảng điều khiển' : 'Bắt đầu học thử miễn phí'}</a>
          <a class="btn lg ghost" href="#/pricing">Xem bảng giá</a>
        </div>
        <div class="stats">
          <div><b>98</b><span class="muted small">câu / đề thật</span></div>
          <div><b>2h14'</b><span class="muted small">thời gian thi</span></div>
          <div><b>400–1600</b><span class="muted small">thang điểm</span></div>
          <div><b>8</b><span class="muted small">nhóm kỹ năng AI theo dõi</span></div>
        </div>
      </div>
      <div class="hero-card">
        <div class="small" style="opacity:.8">Điểm dự đoán bởi AI</div>
        <div class="big">${p ? p.total : 1340}</div>
        <div class="small" style="opacity:.8">Mục tiêu ${S.user ? S.user.target : 1500}</div>
        <div class="bar"><i style="width:${p ? Math.min(100, Math.round(((p.total - 400) / ((S.user.target || 1500) - 400)) * 100)) : 78}%"></i></div>
        <div class="row small"><span>Reading & Writing <b>${p ? p.rw : 670}</b></span><span class="spacer"></span><span>Math <b>${p ? p.math : 670}</b></span></div>
        <div class="chip">🎯 Ưu tiên tuần này: <b>${p ? E.roadmap(S).focus[0].vi : 'Toán nâng cao'}</b></div>
        <div class="chip">🤖 "Bạn hay nhầm ở câu tăng/giảm % liên tiếp. Nhớ: ×1,2 rồi ×0,8 = ×0,96 nhé!"</div>
      </div>
    </section>

    <section class="section">
      <h2>Mọi thứ bạn cần để chinh phục Digital SAT</h2>
      <p class="muted">Không chỉ là kho đề — SATedu hiểu bạn đang ở đâu và nên học gì tiếp theo.</p>
      <div class="grid g3">
        ${[
          ['📈', 'Dự đoán điểm bằng AI', 'Mô hình ước lượng năng lực theo 8 nhóm kỹ năng, có trọng số độ khó và độ gần đây, cho ra điểm dự đoán kèm khoảng tin cậy.'],
          ['🧭', 'Lộ trình học cá nhân hóa', 'Nhập điểm mục tiêu và ngày thi — AI tính số giờ cần học mỗi tuần, chia giai đoạn và lên lịch từng ngày theo điểm yếu.'],
          ['🤖', 'Gia sư AI 24/7', 'Hỏi bất cứ câu nào: giải thích từng bước, mẹo làm bài, phân tích lỗi sai — bằng tiếng Việt, dựa trên dữ liệu học của chính bạn.'],
          ['📝', 'Đề thi mô phỏng Digital SAT', 'Câu hỏi viết theo đúng 8 domain của College Board, có bấm giờ, đánh dấu câu xem lại và chấm điểm thang 200–800.'],
          ['🎯', 'Luyện theo dạng', 'Chọn đúng dạng bài còn yếu, nhận phản hồi ngay sau mỗi câu cùng lời giải chi tiết.'],
          ['📊', 'Theo dõi tiến độ', 'Biểu đồ điểm qua từng đề, mức thành thạo từng kỹ năng, tốc độ làm bài và chuỗi ngày học liên tục.'],
        ].map(([i, t, d]) => `<div class="card feature"><div class="ico">${i}</div><h3>${t}</h3><p class="muted">${d}</p></div>`).join('')}
      </div>
    </section>

    <section class="section">
      <h2>Cấu trúc đề Digital SAT</h2>
      <p class="muted">Bài thi trên máy (ứng dụng Bluebook), thích ứng theo module: kết quả module 1 quyết định độ khó module 2.</p>
      <div class="grid g2">
        <table class="tbl">
          <tr><th>Phần thi</th><th>Số câu</th><th>Thời gian</th></tr>
          <tr><td>Reading & Writing (2 module)</td><td>54</td><td>64 phút</td></tr>
          <tr><td>Math (2 module)</td><td>44</td><td>70 phút</td></tr>
          <tr><td><b>Tổng</b></td><td><b>98</b></td><td><b>2 giờ 14 phút</b></td></tr>
        </table>
        <table class="tbl">
          <tr><th>Reading & Writing</th><th>Math</th></tr>
          <tr><td>Information & Ideas (~26%)</td><td>Algebra (~35%)</td></tr>
          <tr><td>Craft & Structure (~28%)</td><td>Advanced Math (~35%)</td></tr>
          <tr><td>Expression of Ideas (~20%)</td><td>Problem-Solving & Data (~15%)</td></tr>
          <tr><td>Standard English Conventions (~26%)</td><td>Geometry & Trigonometry (~15%)</td></tr>
        </table>
      </div>
      <p class="muted small" style="margin-top:12px">Mỗi phần chấm thang 200–800, tổng 400–1600. Được dùng máy tính (Desmos tích hợp) cho toàn bộ phần Math; có bảng công thức tham khảo.</p>
    </section>

    <section class="section">
      <h2>AI của SATedu hoạt động thế nào?</h2>
      <div class="grid g4">
        ${[
          ['1', 'Làm bài', 'Mỗi câu bạn làm được ghi lại: đúng/sai, độ khó, thời gian.'],
          ['2', 'Phân tích', 'AI ước lượng mức thành thạo 8 nhóm kỹ năng, ưu tiên dữ liệu gần đây.'],
          ['3', 'Dự đoán', 'Quy đổi năng lực theo tỷ trọng đề thật thành điểm SAT dự đoán.'],
          ['4', 'Lập lộ trình', 'So với mục tiêu & ngày thi → lịch học hằng ngày, tập trung đúng chỗ yếu.'],
        ].map(([n, t, d]) => `<div class="card"><span class="badge">Bước ${n}</span><h3 style="margin-top:10px">${t}</h3><p class="muted small">${d}</p></div>`).join('')}
      </div>
    </section>

    <section class="section" id="pricing">${pricingHTML()}</section>

    <section class="section faq">
      <h2>Câu hỏi thường gặp</h2>
      ${[
        ['Học thử miễn phí gồm những gì?', 'Tài khoản miễn phí được làm 2 đề luyện, luyện theo dạng với các câu trong 2 đề đó, xem điểm dự đoán và tổng quan lộ trình, cùng 5 lượt hỏi Gia sư AI mỗi ngày. Không cần thẻ thanh toán.'],
        ['Gói Gia sư AI mở khóa những gì?', 'Toàn bộ kho đề, luyện theo dạng không giới hạn, lộ trình học chi tiết từng ngày, phân tích tốc độ làm bài và Gia sư AI không giới hạn lượt hỏi.'],
        ['Điểm dự đoán có chính xác không?', 'Đây là ước tính dựa trên bài làm của bạn trên SATedu. Càng làm nhiều câu, khoảng tin cậy càng hẹp. Điểm chính thức chỉ có từ kỳ thi của College Board.'],
        ['Tôi có thể hủy gói bất cứ lúc nào?', 'Có. Gói vẫn dùng được đến hết thời hạn đã thanh toán và sẽ không tự gia hạn.'],
      ].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}
    </section>`;
    bindPricing();
  }

  // ───────── Bảng giá ─────────
  function pricingHTML() {
    return `
      <div class="center" style="margin-bottom:26px">
        <h2>Chọn gói phù hợp với bạn</h2>
        <p class="muted">Bắt đầu miễn phí. Nâng cấp khi bạn sẵn sàng tăng tốc.</p>
      </div>
      <div class="grid g3">
        <div class="card price-card">
          <h3>Học thử</h3><div class="price">0đ</div><p class="muted small">Trải nghiệm SATedu, không cần thẻ.</p>
          <ul>
            <li>2 đề luyện có chấm điểm</li>
            <li>Luyện theo dạng (câu trong đề miễn phí)</li>
            <li>Điểm dự đoán & biểu đồ tiến độ</li>
            <li>Tổng quan lộ trình học</li>
            <li>5 lượt hỏi Gia sư AI / ngày</li>
            <li class="no">Toàn bộ kho đề</li>
            <li class="no">Lịch học chi tiết từng ngày</li>
          </ul>
          <a class="btn ghost" href="${S.user ? '#/tests' : '#/start'}">${S.user ? 'Đang sử dụng' : 'Học thử ngay'}</a>
        </div>
        <div class="card price-card featured">
          <span class="ribbon">Phổ biến</span>
          <h3>Gia sư AI · Tháng</h3><div class="price">399.000đ<small> / tháng</small></div><p class="muted small">Linh hoạt, hủy bất cứ lúc nào.</p>
          <ul>
            <li><b>Mở khóa toàn bộ kho đề</b></li>
            <li>Luyện theo dạng không giới hạn</li>
            <li>Gia sư AI không giới hạn lượt hỏi</li>
            <li>Lộ trình chi tiết từng ngày, tự cập nhật</li>
            <li>Phân tích tốc độ & lỗi sai chuyên sâu</li>
          </ul>
          <button class="btn" data-buy="monthly">Thuê Gia sư AI</button>
        </div>
        <div class="card price-card">
          <span class="ribbon" style="background:var(--good)">Tiết kiệm 58%</span>
          <h3>Gia sư AI · Năm</h3><div class="price">2.000.000đ<small> / năm</small></div><p class="muted small">≈ 167.000đ/tháng — rẻ hơn 2.788.000đ so với trả theo tháng.</p>
          <ul>
            <li>Tất cả quyền lợi gói Tháng</li>
            <li>Đồng hành trọn một mùa thi (12 tháng)</li>
            <li>Ưu tiên nhận đề mới khi cập nhật</li>
          </ul>
          <button class="btn accent" data-buy="yearly">Chọn gói Năm</button>
        </div>
      </div>`;
  }
  function bindPricing() {
    document.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => checkout(b.dataset.buy)));
  }
  function pricing() { app.innerHTML = `<div class="page">${pricingHTML()}</div>`; bindPricing(); }

  function checkout(planKey) {
    if (!S.user) { location.hash = '#/start'; return; }
    const plan = PLANS[planKey];
    const m = $('#modal');
    m.innerHTML = `<div class="modal-box">
      <h3>Thanh toán · ${plan.name}</h3>
      <p class="muted">Tổng thanh toán: <b style="color:var(--ink);font-size:20px">${vnd(plan.price)}</b></p>
      <label class="pay-opt"><input type="radio" name="pm" value="momo" checked> Ví MoMo</label>
      <label class="pay-opt"><input type="radio" name="pm" value="vnpay"> VNPay (ATM / QR ngân hàng)</label>
      <label class="pay-opt"><input type="radio" name="pm" value="card"> Thẻ quốc tế Visa / Mastercard</label>
      <p class="notice">Bản demo: chưa kết nối cổng thanh toán thật. Bấm "Xác nhận" để kích hoạt gói thử nghiệm trên trình duyệt này.</p>
      <div class="row" style="margin-top:14px"><button class="btn ghost" id="mClose">Hủy</button><span class="spacer"></span><button class="btn" id="mPay">Xác nhận thanh toán</button></div>
    </div>`;
    m.classList.remove('hidden');
    $('#mClose').onclick = () => m.classList.add('hidden');
    $('#mPay').onclick = () => {
      const base = isPremium() ? S.sub.expires : Date.now();
      S.sub = { plan: planKey, since: Date.now(), expires: base + plan.days * 864e5, method: $('input[name=pm]:checked').value };
      save(); m.classList.add('hidden');
      toast('🎉 Đã kích hoạt ' + plan.name + '!');
      location.hash = '#/dashboard'; render();
    };
  }
  function upsell(text) {
    return `<div class="lock-box center"><div style="font-size:28px">🔒</div><h3>${text}</h3>
      <p class="muted small">Thuê Gia sư AI để mở khóa toàn bộ kho đề, lộ trình chi tiết và hỏi AI không giới hạn.</p>
      <a class="btn" href="#/pricing">Xem gói từ 399.000đ/tháng</a></div>`;
  }

  // ───────── Đăng ký / hồ sơ mục tiêu ─────────
  function start() {
    const u = S.user || {};
    const defDate = new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10);
    app.innerHTML = `<div class="page" style="max-width:560px;margin:0 auto">
      <div class="card">
        <h1 style="font-size:26px">${S.user ? 'Cập nhật mục tiêu' : 'Bắt đầu học thử miễn phí'}</h1>
        <p class="muted">AI cần vài thông tin để lập lộ trình riêng cho bạn.</p>
        <form id="f">
          <div class="field"><label>Tên của bạn</label><input name="name" required value="${esc(u.name || '')}" placeholder="VD: Minh Anh"></div>
          <div class="field"><label>Email</label><input name="email" type="email" required value="${esc(u.email || '')}" placeholder="ban@email.com"></div>
          <div class="grid g2">
            <div class="field"><label>Điểm mục tiêu</label><select name="target">${[1200, 1300, 1400, 1450, 1500, 1550, 1600].map((v) => `<option ${Number(u.target || 1450) === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
            <div class="field"><label>Ngày thi dự kiến</label><input name="examDate" type="date" required value="${u.examDate || defDate}"></div>
          </div>
          <div class="field"><label>Điểm SAT hiện tại (nếu đã thi thử)</label><input name="baseline" type="number" min="400" max="1600" step="10" value="${u.baseline || ''}" placeholder="Bỏ trống nếu chưa thi — AI sẽ tự đánh giá"></div>
          <button class="btn lg" style="width:100%">${S.user ? 'Lưu thay đổi' : 'Tạo tài khoản & làm đề đầu tiên'}</button>
        </form>
      </div></div>`;
    $('#f').onsubmit = (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const isNew = !S.user;
      S.user = { ...u, name: fd.name.trim(), email: fd.email.trim(), target: Number(fd.target), examDate: fd.examDate,
        baseline: fd.baseline ? Number(fd.baseline) : null, createdAt: u.createdAt || Date.now() };
      save();
      location.hash = isNew ? '#/exam/t1' : '#/dashboard';
    };
  }

  // ───────── Tổng quan ─────────
  function dashboard() {
    const p = E.predict(S);
    const rm = E.roadmap(S);
    const hist = E.history(S);
    const answered = S.attempts.reduce((s, a) => s + a.answers.length, 0);
    const correct = S.attempts.reduce((s, a) => s + a.answers.filter((x) => x.correct).length, 0);
    const toTarget = Math.max(0, Math.min(100, Math.round(((p.total - 400) / (rm.target - 400)) * 100)));
    app.innerHTML = `<div class="page">
      <div class="page-head"><div><p class="muted" style="margin:0">Xin chào, ${esc(S.user.name)} 👋</p><h1>Bảng điều khiển học tập</h1></div><span class="spacer"></span>
        <a class="btn ghost" href="#/practice">Luyện theo dạng</a><a class="btn" href="#/tests">Làm đề mới</a></div>

      <div class="grid g4">
        <div class="card kpi"><div class="label">Điểm dự đoán (AI)</div><div class="value">${p.total}</div><div class="sub">Khoảng ${p.low}–${p.high}${p.n ? '' : ' · chưa có dữ liệu'}</div></div>
        <div class="card kpi"><div class="label">Tiến độ đến mục tiêu ${rm.target}</div><div class="value">${toTarget}%</div><div class="progress" style="margin-top:8px"><i style="width:${toTarget}%"></i></div></div>
        <div class="card kpi"><div class="label">Câu đã làm</div><div class="value">${answered}</div><div class="sub">Chính xác ${answered ? Math.round((correct / answered) * 100) : 0}%</div></div>
        <div class="card kpi"><div class="label">Còn đến ngày thi</div><div class="value">${rm.daysLeft} ngày</div><div class="sub">🔥 Chuỗi học ${E.streak(S)} ngày</div></div>
      </div>

      <div class="grid g2" style="margin-top:18px">
        <div class="card"><h3>Điểm qua các đề</h3><p class="muted small">Tổng điểm (400–1600) mỗi lần làm đề.</p>${lineChart(hist)}</div>
        <div class="card"><h3>Mức thành thạo theo kỹ năng</h3><p class="muted small">AI ước lượng từ bài làm (đúng câu khó, sai câu dễ có trọng số lớn hơn).</p>${masteryBars(p.mastery)}</div>
      </div>

      <div class="grid g2" style="margin-top:18px">
        <div class="card"><h3>🤖 Nhận xét của AI</h3>${E.insights(S).map((t) => `<div class="insight">${t}</div>`).join('')}
          <a class="btn sm ghost" href="#/tutor" style="margin-top:12px">Hỏi Gia sư AI</a></div>
        <div class="card"><h3>Hôm nay nên học gì?</h3>
          <p class="muted small">Giai đoạn hiện tại: <b>${rm.phases[rm.current].name}</b> · đề xuất ${rm.hoursPerWeek} giờ/tuần</p>
          ${rm.focus.slice(0, 3).map((f, i) => `<div class="insight"><b>${i + 1}. ${f.vi}</b> <span class="muted small">(${Math.round(f.m * 100)}%)</span><br><span class="small muted">${f.tip}</span></div>`).join('')}
          <a class="btn sm" href="#/practice/${rm.focus[0].d}" style="margin-top:12px">Luyện ngay: ${rm.focus[0].vi}</a></div>
      </div>

      ${S.attempts.length ? `<div class="card" style="margin-top:18px"><h3>Lịch sử làm bài</h3><table class="tbl">
        <tr><th>Ngày</th><th>Bài</th><th>Kết quả</th><th>Điểm</th><th></th></tr>
        ${S.attempts.slice().reverse().slice(0, 10).map((a) => `<tr><td>${fmtDate(a.date)}</td><td>${esc(a.name)}</td>
          <td>${a.answers.filter((x) => x.correct).length}/${a.answers.length}</td><td>${a.scores.total ?? '—'}</td>
          <td><a href="#/result/${a.id}">Xem lại</a></td></tr>`).join('')}</table></div>` : ''}
    </div>`;
    bindChart();
  }

  function lineChart(hist) {
    if (!hist.length) return `<div class="empty">Chưa có đề nào. <a href="#/tests">Làm đề đầu tiên →</a></div>`;
    const W = 520, H = 220, pl = 44, pr = 16, pt = 14, pb = 28;
    const vals = hist.map((h) => h.total);
    let lo = Math.max(400, Math.floor((Math.min(...vals) - 60) / 100) * 100);
    let hi = Math.min(1600, Math.ceil((Math.max(...vals) + 60) / 100) * 100);
    if (hi - lo < 200) hi = Math.min(1600, lo + 200);
    const x = (i) => (hist.length === 1 ? (pl + W - pr) / 2 : pl + (i * (W - pl - pr)) / (hist.length - 1));
    const y = (v) => pt + ((hi - v) * (H - pt - pb)) / (hi - lo);
    const ticks = []; for (let v = lo; v <= hi; v += (hi - lo) / 4) ticks.push(Math.round(v));
    const pts = hist.map((h, i) => `${x(i)},${y(h.total)}`).join(' ');
    return `<div class="chart-wrap" id="lc" data-points='${JSON.stringify(hist.map((h, i) => ({ x: x(i), y: y(h.total), t: h.total, rw: h.rw, m: h.math, d: fmtDate(h.date), n: h.name })))}' data-w="${W}">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ điểm qua các đề">
        ${ticks.map((v) => `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="#e9ebf3"/><text x="${pl - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#7a819c">${v}</text>`).join('')}
        ${hist.map((h, i) => `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#7a819c">#${i + 1}</text>`).join('')}
        <polyline points="${pts}" fill="none" stroke="#3d5afe" stroke-width="2" stroke-linejoin="round"/>
        ${hist.map((h, i) => `<circle cx="${x(i)}" cy="${y(h.total)}" r="4.5" fill="#3d5afe" stroke="#fff" stroke-width="2"/>`).join('')}
        <line id="lcCross" x1="0" x2="0" y1="${pt}" y2="${H - pb}" stroke="#141a33" stroke-opacity=".25" visibility="hidden"/>
        <rect x="${pl}" y="0" width="${W - pl - pr}" height="${H}" fill="transparent" id="lcHit"/>
      </svg><div class="tooltip hidden" id="lcTip"></div></div>`;
  }
  function bindChart() {
    const wrap = $('#lc'); if (!wrap) return;
    const pts = JSON.parse(wrap.dataset.points), W = Number(wrap.dataset.w);
    const svg = $('svg', wrap), tip = $('#lcTip'), cross = $('#lcCross');
    const move = (e) => {
      const r = svg.getBoundingClientRect(); const sx = ((e.clientX - r.left) / r.width) * W;
      let best = pts[0]; pts.forEach((p) => { if (Math.abs(p.x - sx) < Math.abs(best.x - sx)) best = p; });
      cross.setAttribute('x1', best.x); cross.setAttribute('x2', best.x); cross.setAttribute('visibility', 'visible');
      tip.classList.remove('hidden');
      tip.innerHTML = `<b>${best.t}</b> · ${esc(best.n)}<br>R&W ${best.rw} · Math ${best.m} · ${best.d}`;
      tip.style.left = (best.x / W) * r.width + 'px'; tip.style.top = (best.y / W) * r.width + 'px';
    };
    $('#lcHit').addEventListener('mousemove', move);
    $('#lcHit').addEventListener('mouseleave', () => { tip.classList.add('hidden'); cross.setAttribute('visibility', 'hidden'); });
  }
  function masteryBars(M) {
    const sec = (s, title) => `<div class="sec-label">${title}</div>` + Object.keys(E.DOMAINS).filter((d) => E.DOMAINS[d].section === s).map((d) => {
      const v = Math.round(M[d].m * 100);
      return `<div class="mbar" title="${E.DOMAINS[d].name}: ${M[d].c}/${M[d].n} câu đúng"><span>${E.DOMAINS[d].vi}</span>
        <div class="track"><div class="fill ${M[d].n ? '' : 'low'}" style="width:${v}%"></div></div><span class="val">${v}%</span></div>`;
    }).join('');
    return sec('rw', 'Reading & Writing') + sec('math', 'Math') + `<p class="muted small" style="margin-top:8px">Thanh nhạt = chưa có dữ liệu, đang dùng ước lượng ban đầu.</p>`;
  }

  // ───────── Kho đề ─────────
  function tests() {
    app.innerHTML = `<div class="page">
      <div class="page-head"><h1>Kho đề luyện</h1><span class="spacer"></span>${isPremium() ? '<span class="badge pro">Đã mở khóa toàn bộ</span>' : `<span class="muted small">Bạn đang dùng gói miễn phí · ${window.TESTS.filter((t) => t.free).length}/${window.TESTS.length} đề</span>`}</div>
      <p class="muted">Mỗi đề gồm 8 câu (4 Reading & Writing + 4 Math) phủ đủ 8 nhóm kỹ năng, bấm giờ 12 phút, chấm điểm theo thang SAT.</p>
      <div class="grid g3">${window.TESTS.map((t) => {
        const done = S.attempts.filter((a) => a.testId === t.id);
        const best = done.length ? Math.max(...done.map((a) => a.scores.total || 0)) : null;
        const ok = canTakeTest(t);
        return `<div class="card test-card ${ok ? '' : 'locked'}">
          <div class="row"><h3 style="margin:0">${t.name}</h3><span class="spacer"></span>${t.free ? '<span class="badge good">Miễn phí</span>' : '<span class="badge pro">PRO</span>'}</div>
          <div class="meta">${t.questions.length} câu · ${t.minutes} phút · ${done.length ? `Đã làm ${done.length} lần · Cao nhất ${best}` : 'Chưa làm'}</div>
          ${ok ? `<a class="btn" href="#/exam/${t.id}">${done.length ? 'Làm lại' : 'Bắt đầu làm bài'}</a>` : `<a class="btn ghost" href="#/pricing">🔒 Mở khóa với Gia sư AI</a>`}
        </div>`;
      }).join('')}</div></div>`;
  }

  // ───────── Làm bài thi ─────────
  function exam(testId) {
    const t = window.TESTS.find((x) => x.id === testId);
    if (!t) { location.hash = '#/tests'; return; }
    if (!canTakeTest(t)) { app.innerHTML = `<div class="page center">${upsell('Đề này dành cho gói Gia sư AI')}</div>`; return; }
    const qs = t.questions.map((id) => Q[id]);
    const st = { i: 0, given: {}, flags: {}, time: {}, enter: Date.now(), left: t.minutes * 60 };
    const timer = setInterval(() => { st.left--; paintTimer(); if (st.left <= 0) finish(true); }, 1000);
    cleanup = () => clearInterval(timer);

    function track() { const q = qs[st.i]; st.time[q.id] = (st.time[q.id] || 0) + (Date.now() - st.enter) / 1000; st.enter = Date.now(); }
    function paintTimer() {
      const el = $('#timer'); if (!el) return;
      const m = Math.max(0, Math.floor(st.left / 60)), s = Math.max(0, st.left % 60);
      el.textContent = `${m}:${String(s).padStart(2, '0')}`; el.classList.toggle('low', st.left < 60);
    }
    function paint() {
      const q = qs[st.i];
      app.innerHTML = `<div class="page">
        <div class="exam-bar"><h2 style="margin:0">${t.name}</h2><span class="badge">${q.section === 'rw' ? 'Reading & Writing' : 'Math'}</span><span class="spacer"></span><span class="timer" id="timer"></span></div>
        <div class="exam">
          <div class="card">
            <div class="row" style="margin-bottom:12px"><b>Câu ${st.i + 1}/${qs.length}</b><span class="spacer"></span>
              <button class="btn sm ghost" id="flag">${st.flags[q.id] ? '🚩 Bỏ đánh dấu' : '🏳️ Đánh dấu xem lại'}</button></div>
            ${questionBody(q, st.given[q.id])}
            <div class="row" style="margin-top:16px"><button class="btn ghost" id="prev" ${st.i === 0 ? 'disabled' : ''}>← Câu trước</button><span class="spacer"></span>
              ${st.i < qs.length - 1 ? '<button class="btn" id="next">Câu tiếp →</button>' : '<button class="btn accent" id="submit">Nộp bài</button>'}</div>
          </div>
          <div class="card">
            <h4>Danh sách câu</h4>
            <div class="sec-label">Reading & Writing</div>
            <div class="qnav">${qs.map((x, i) => (x.section === 'rw' ? navBtn(x, i) : '')).join('')}</div>
            <div class="sec-label">Math</div>
            <div class="qnav">${qs.map((x, i) => (x.section === 'math' ? navBtn(x, i) : '')).join('')}</div>
            <button class="btn accent" id="submit2" style="width:100%;margin-top:16px">Nộp bài</button>
            <p class="muted small" style="margin-top:10px">Phần Math được dùng máy tính. Câu điền đáp án nhận số nguyên, thập phân hoặc phân số (VD: 2/5).</p>
          </div>
        </div></div>`;
      paintTimer();
      bindQuestion(q, (v) => { st.given[q.id] = v; paintNav(); });
      $('#flag').onclick = () => { st.flags[q.id] = !st.flags[q.id]; paint(); };
      if ($('#prev')) $('#prev').onclick = () => go(st.i - 1);
      if ($('#next')) $('#next').onclick = () => go(st.i + 1);
      [$('#submit'), $('#submit2')].forEach((b) => b && (b.onclick = () => finish(false)));
      document.querySelectorAll('.qnav button').forEach((b) => (b.onclick = () => go(Number(b.dataset.i))));
    }
    function navBtn(x, i) {
      const has = st.given[x.id] !== undefined && st.given[x.id] !== '';
      return `<button data-i="${i}" class="${has ? 'done' : ''} ${i === st.i ? 'cur' : ''} ${st.flags[x.id] ? 'flag' : ''}">${i + 1}</button>`;
    }
    function paintNav() {
      document.querySelectorAll('.qnav button').forEach((b) => {
        const x = qs[Number(b.dataset.i)]; const has = st.given[x.id] !== undefined && st.given[x.id] !== '';
        b.classList.toggle('done', has);
      });
    }
    function go(i) { track(); st.i = i; paint(); }
    function finish(auto) {
      const blank = qs.filter((q) => st.given[q.id] === undefined || st.given[q.id] === '').length;
      if (!auto && blank && !confirm(`Bạn còn ${blank} câu chưa trả lời. Vẫn nộp bài?`)) return;
      track(); cleanup(); cleanup = null;
      const answers = qs.map((q) => ({ qid: q.id, given: st.given[q.id] ?? null, correct: E.isCorrect(q, st.given[q.id]), time: Math.round(st.time[q.id] || 0) }));
      const at = { id: 'a' + Date.now(), testId: t.id, name: t.name, date: Date.now(), answers, scores: E.scoreAttempt(answers) };
      S.attempts.push(at); save();
      if (auto) toast('⏰ Hết giờ! Bài đã được nộp tự động.');
      location.hash = '#/result/' + at.id;
    }
    paint();
  }

  function questionBody(q, given, reveal) {
    let html = (q.passage ? `<div class="passage">${esc(q.passage)}</div>` : '') + `<div class="qtext">${esc(q.q)}</div>`;
    if (q.type === 'mc') {
      html += q.choices.map((c, i) => {
        let cls = given === i ? 'selected' : '';
        if (reveal) cls = i === q.answer ? 'correct' : given === i ? 'wrong' : '';
        return `<button class="choice ${cls}" data-c="${i}" ${reveal ? 'disabled' : ''}><span class="letter">${LETTERS[i]}</span><span>${esc(c)}</span></button>`;
      }).join('');
    } else {
      html += `<input id="spr" placeholder="Nhập đáp án" value="${given ?? ''}" ${reveal ? 'disabled' : ''} style="max-width:220px">`;
      if (reveal) html += `<p class="small" style="margin-top:8px">Đáp án đúng: <b>${q.answer}</b></p>`;
    }
    return html;
  }
  function bindQuestion(q, onChange) {
    document.querySelectorAll('.choice').forEach((b) => (b.onclick = () => {
      document.querySelectorAll('.choice').forEach((x) => x.classList.remove('selected'));
      b.classList.add('selected'); onChange(Number(b.dataset.c));
    }));
    const inp = $('#spr'); if (inp) inp.oninput = () => onChange(inp.value.trim());
  }

  // ───────── Kết quả ─────────
  function result(id) {
    const at = S.attempts.find((a) => a.id === id);
    if (!at) { location.hash = '#/dashboard'; return; }
    const sc = at.scores, p = E.predict(S);
    const c = at.answers.filter((a) => a.correct).length;
    app.innerHTML = `<div class="page">
      <div class="card score-hero">
        <p class="muted" style="margin:0">${esc(at.name)} · ${fmtDate(at.date)}</p>
        ${sc.total !== null ? `<div class="big">${sc.total}</div><p>Reading & Writing <b>${sc.rw}</b> · Math <b>${sc.math}</b></p>` : `<div class="big">${c}/${at.answers.length}</div>`}
        <p class="muted">Đúng ${c}/${at.answers.length} câu · Điểm dự đoán hiện tại của bạn: <b>${p.total}</b> (${p.low}–${p.high})</p>
        <div class="row" style="justify-content:center"><a class="btn" href="#/roadmap">Xem lộ trình AI cập nhật</a><a class="btn ghost" href="#/tests">Về kho đề</a></div>
        <p class="muted small" style="margin-top:12px">Điểm quy đổi từ đề luyện ngắn chỉ mang tính tham khảo.</p>
      </div>
      <div class="card" style="margin-top:18px"><h3>Xem lại từng câu</h3>
        ${at.answers.map((a, i) => {
          const q = Q[a.qid];
          return `<div class="review-item"><div class="row" style="margin-bottom:10px"><b>Câu ${i + 1}</b>
            <span class="badge">${E.DOMAINS[q.domain].vi}</span><span class="badge">${['', 'Dễ', 'Trung bình', 'Khó'][q.diff]}</span>
            ${a.correct ? '<span class="badge good">Đúng</span>' : '<span class="badge bad">' + (a.given === null || a.given === '' ? 'Bỏ trống' : 'Sai') + '</span>'}
            <span class="muted small">${a.time}s</span><span class="spacer"></span>
            ${a.correct ? '' : `<a class="btn sm ghost" href="#/tutor/${q.id}">🤖 Hỏi AI câu này</a>`}</div>
            ${questionBody(q, a.given, true)}<div class="explain"><b>Lời giải:</b> ${esc(q.explain)}</div></div>`;
        }).join('')}
      </div></div>`;
  }

  // ───────── Luyện theo dạng ─────────
  function practice(domain) {
    if (!domain || !E.DOMAINS[domain]) {
      const M = E.predict(S).mastery;
      app.innerHTML = `<div class="page"><div class="page-head"><h1>Luyện theo dạng</h1></div>
        <p class="muted">Chọn nhóm kỹ năng. Bạn sẽ nhận phản hồi và lời giải ngay sau mỗi câu.${isPremium() ? '' : ' Gói miễn phí luyện được các câu thuộc đề miễn phí.'}</p>
        ${['rw', 'math'].map((s) => `<div class="sec-label">${s === 'rw' ? 'Reading & Writing' : 'Math'}</div><div class="grid g4" style="margin-bottom:12px">
          ${Object.keys(E.DOMAINS).filter((d) => E.DOMAINS[d].section === s).map((d) => {
            const all = window.QUESTIONS.filter((q) => q.domain === d);
            const avail = all.filter((q) => isPremium() || freeQIds.has(q.id)).length;
            return `<a class="card" href="#/practice/${d}" style="color:inherit"><h4>${E.DOMAINS[d].vi}</h4><p class="muted small" style="margin:0">${E.DOMAINS[d].name}</p>
              <p class="small" style="margin:8px 0 0">Thành thạo <b>${Math.round(M[d].m * 100)}%</b> · ${avail}/${all.length} câu</p></a>`;
          }).join('')}</div>`).join('')}</div>`;
      return;
    }
    const pool = window.QUESTIONS.filter((q) => q.domain === domain && (isPremium() || freeQIds.has(q.id)));
    const st = { i: 0, answers: [], enter: Date.now(), checked: false, given: undefined };
    function paint() {
      if (st.i >= pool.length) return done();
      const q = pool[st.i];
      app.innerHTML = `<div class="page" style="max-width:760px;margin:0 auto">
        <div class="page-head"><h1 style="font-size:22px">${E.DOMAINS[domain].vi}</h1><span class="spacer"></span><span class="muted">Câu ${st.i + 1}/${pool.length}</span></div>
        <div class="card" id="qc">${questionBody(q, st.given, st.checked)}
          ${st.checked ? `<div class="explain"><b>${st.answers[st.answers.length - 1].correct ? '✅ Chính xác!' : '❌ Chưa đúng.'}</b> ${esc(q.explain)}</div>` : ''}
          <div class="row" style="margin-top:16px"><a href="#/practice" class="btn ghost">Thoát</a><span class="spacer"></span>
            ${st.checked ? `<button class="btn" id="nx">${st.i < pool.length - 1 ? 'Câu tiếp →' : 'Xem kết quả'}</button>` : '<button class="btn" id="ck">Kiểm tra</button>'}</div>
        </div>
        ${!isPremium() ? `<p class="muted small center" style="margin-top:14px">Còn ${window.QUESTIONS.filter((x) => x.domain === domain).length - pool.length} câu dạng này trong kho PRO. <a href="#/pricing">Mở khóa</a></p>` : ''}
      </div>`;
      bindQuestion(q, (v) => (st.given = v));
      if ($('#ck')) $('#ck').onclick = () => {
        if (st.given === undefined || st.given === '') { toast('Hãy chọn hoặc nhập đáp án trước.'); return; }
        st.answers.push({ qid: q.id, given: st.given, correct: E.isCorrect(q, st.given), time: Math.round((Date.now() - st.enter) / 1000) });
        st.checked = true; paint();
      };
      if ($('#nx')) $('#nx').onclick = () => { st.i++; st.checked = false; st.given = undefined; st.enter = Date.now(); paint(); };
    }
    function done() {
      if (st.answers.length) {
        const at = { id: 'a' + Date.now(), testId: null, name: 'Luyện dạng: ' + E.DOMAINS[domain].vi, date: Date.now(), answers: st.answers, scores: E.scoreAttempt(st.answers) };
        at.scores.total = null; S.attempts.push(at); save();
      }
      const c = st.answers.filter((a) => a.correct).length;
      app.innerHTML = `<div class="page center"><div class="card" style="max-width:520px;margin:0 auto">
        <h2>Hoàn thành!</h2><p style="font-size:40px;font-weight:800;margin:0">${c}/${st.answers.length}</p>
        <p class="muted">Mức thành thạo ${E.DOMAINS[domain].vi} mới: <b>${Math.round(E.predict(S).mastery[domain].m * 100)}%</b></p>
        <div class="row" style="justify-content:center"><a class="btn" href="#/practice">Chọn dạng khác</a><a class="btn ghost" href="#/dashboard">Về tổng quan</a></div>
        ${!isPremium() ? `<div style="margin-top:18px">${upsell('Muốn luyện thêm dạng này?')}</div>` : ''}</div></div>`;
    }
    if (!pool.length) { app.innerHTML = `<div class="page center">${upsell('Dạng này chỉ có trong kho PRO')}</div>`; return; }
    paint();
  }

  // ───────── Lộ trình AI ─────────
  function roadmap() {
    const rm = E.roadmap(S);
    const weekHTML = `<div class="grid g4">${rm.week.map((d) => `<div class="day"><h4>${d.name}</h4><span class="muted small">${d.minutes} phút</span><ul>${d.tasks.map((t) => `<li>${t}</li>`).join('')}</ul></div>`).join('')}</div>`;
    app.innerHTML = `<div class="page">
      <div class="page-head"><h1>Lộ trình học do AI đề xuất</h1><span class="spacer"></span><a class="btn ghost sm" href="#/start">Đổi mục tiêu / ngày thi</a></div>
      <div class="grid g4">
        <div class="card kpi"><div class="label">Hiện tại (dự đoán)</div><div class="value">${rm.pred.total}</div></div>
        <div class="card kpi"><div class="label">Mục tiêu</div><div class="value">${rm.target}</div><div class="sub">${rm.gap ? 'Cần thêm ' + rm.gap + ' điểm' : '🎉 Đã đạt mục tiêu dự kiến'}</div></div>
        <div class="card kpi"><div class="label">Thời gian còn lại</div><div class="value">${rm.weeksLeft} tuần</div><div class="sub">Thi ngày ${fmtDate(rm.examDate)}</div></div>
        <div class="card kpi"><div class="label">Cường độ đề xuất</div><div class="value">${rm.hoursPerWeek}h/tuần</div><div class="sub">≈ ${rm.hoursNeeded} giờ tổng</div></div>
      </div>
      ${!rm.feasible ? `<p class="notice" style="margin-top:14px">⚠️ Khoảng cách điểm khá lớn so với thời gian còn lại. Hãy cân nhắc dời ngày thi hoặc điều chỉnh mục tiêu từng chặng.</p>` : ''}
      <p class="muted small" style="margin-top:10px">Ước tính dựa trên kinh nghiệm luyện thi (~20 giờ luyện tập có trọng tâm cho mỗi 100 điểm) và được cập nhật mỗi khi bạn làm bài.</p>

      <div class="grid g2" style="margin-top:18px">
        <div class="card"><h3>Các giai đoạn</h3>
          ${rm.phases.map((ph, i) => `<div class="phase ${i === rm.current ? 'cur' : i < rm.current ? 'past' : ''}"><div class="dot">${i < rm.current ? '✓' : i + 1}</div>
            <div><b>${ph.name}</b> <span class="muted small">${fmtDate(ph.start)} – ${fmtDate(ph.end)}</span><br><span class="small muted">${ph.desc}</span></div></div>`).join('')}
        </div>
        <div class="card"><h3>Thứ tự ưu tiên kỹ năng</h3><p class="muted small">Xếp theo (tỷ trọng trong đề thật) × (mức chưa thành thạo).</p>
          ${rm.focus.map((f, i) => `<div class="mbar"><span>${i + 1}. ${f.vi}</span><div class="track"><div class="fill" style="width:${Math.round(f.m * 100)}%"></div></div><span class="val">${Math.round(f.m * 100)}%</span></div>`).join('')}
        </div>
      </div>

      <div class="card" style="margin-top:18px"><h3>Lịch học tuần này</h3>
        ${isPremium() ? weekHTML : `<div class="locked-wrap"><div class="blur">${weekHTML}</div><div class="lock-cta">${upsell('Lịch học chi tiết từng ngày')}</div></div>`}
      </div>
      ${isPremium() ? `<div class="card" style="margin-top:18px"><h3>Chiến lược cho 3 kỹ năng ưu tiên</h3>${rm.focus.slice(0, 3).map((f) => `<div class="insight"><b>${f.vi}</b><br>${f.tip}</div>`).join('')}</div>` : ''}
    </div>`;
  }

  // ───────── Gia sư AI ─────────
  function tutorContext() {
    const p = E.predict(S), rm = E.roadmap(S);
    const wrong = S.attempts.flatMap((a) => a.answers).filter((a) => !a.correct).slice(-5).map((a) => Q[a.qid]?.id).filter(Boolean);
    return {
      name: S.user.name, target: rm.target, examDate: S.user.examDate, daysLeft: rm.daysLeft,
      predicted: { total: p.total, rw: p.rw, math: p.math, low: p.low, high: p.high },
      mastery: Object.fromEntries(Object.keys(p.mastery).map((d) => [E.DOMAINS[d].name, Math.round(p.mastery[d].m * 100) + '%'])),
      focus: rm.focus.slice(0, 3).map((f) => f.name), hoursPerWeek: rm.hoursPerWeek, recentWrongQuestionIds: wrong,
    };
  }
  function tutorUsage() {
    const today = new Date().toDateString();
    if (S.tutor.day !== today) { S.tutor.day = today; S.tutor.used = 0; }
    return S.tutor.used;
  }
  function tutor(qid) {
    if (!S.tutor.log.length) S.tutor.log.push({ role: 'assistant', content: `Chào ${S.user.name}! Mình là Gia sư AI của SATedu 🤖\nMình có thể giải thích câu hỏi, chia sẻ mẹo làm bài, hoặc phân tích lộ trình của bạn. Bạn muốn bắt đầu từ đâu?` });
    const left = () => (isPremium() ? '∞' : Math.max(0, FREE_TUTOR_PER_DAY - tutorUsage()));
    app.innerHTML = `<div class="page" style="max-width:820px;margin:0 auto">
      <div class="page-head"><h1>Gia sư AI</h1><span class="spacer"></span><span class="muted small" id="left">${isPremium() ? 'Không giới hạn' : `Còn ${left()}/${FREE_TUTOR_PER_DAY} lượt hôm nay`}</span>
        <button class="btn sm ghost" id="clr">Cuộc trò chuyện mới</button></div>
      <div class="card chat">
        <div class="chips">${['Phân tích điểm yếu của mình', 'Tuần này mình nên học gì?', 'Mẹo làm câu transition', 'Cách quản lý thời gian phần Math'].map((c) => `<button>${c}</button>`).join('')}</div>
        <div class="chat-log" id="log"></div>
        <form class="chat-input" id="cf"><textarea id="ci" placeholder="Hỏi Gia sư AI bất cứ điều gì về SAT… (Enter để gửi)"></textarea><button class="btn">Gửi</button></form>
      </div></div>`;
    const log = $('#log');
    const paintLog = () => { log.innerHTML = S.tutor.log.map((m) => `<div class="msg ${m.role === 'user' ? 'me' : 'ai'}">${esc(m.content)}</div>`).join(''); log.scrollTop = log.scrollHeight; };
    paintLog();
    async function send(text) {
      text = text.trim(); if (!text) return;
      if (!isPremium() && tutorUsage() >= FREE_TUTOR_PER_DAY) {
        log.insertAdjacentHTML('beforeend', `<div class="msg ai">Bạn đã dùng hết ${FREE_TUTOR_PER_DAY} lượt hỏi miễn phí hôm nay. Thuê Gia sư AI (399.000đ/tháng) để hỏi không giới hạn nhé! 👉 <a href="#/pricing">Xem gói</a></div>`);
        log.scrollTop = log.scrollHeight; return;
      }
      S.tutor.log.push({ role: 'user', content: text }); S.tutor.used++; save(); paintLog();
      log.insertAdjacentHTML('beforeend', '<div class="msg ai typing" id="typing">Gia sư AI đang suy nghĩ…</div>'); log.scrollTop = log.scrollHeight;
      let reply;
      try {
        const r = await fetch('/api/tutor', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: S.tutor.log.slice(-12), context: tutorContext() }) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        reply = (await r.json()).reply;
        if (!reply) throw new Error('empty');
      } catch (e) { reply = localTutor(text); }
      S.tutor.log.push({ role: 'assistant', content: reply }); save();
      paintLog(); $('#left').textContent = isPremium() ? 'Không giới hạn' : `Còn ${left()}/${FREE_TUTOR_PER_DAY} lượt hôm nay`;
    }
    $('#cf').onsubmit = (e) => { e.preventDefault(); const v = $('#ci').value; $('#ci').value = ''; send(v); };
    $('#ci').onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#cf').requestSubmit(); } };
    document.querySelectorAll('.chips button').forEach((b) => (b.onclick = () => send(b.textContent)));
    $('#clr').onclick = () => { S.tutor.log = []; save(); tutor(); };
    if (qid && Q[qid]) {
      const q = Q[qid];
      const choices = q.type === 'mc' ? '\n' + q.choices.map((c, i) => `${LETTERS[i]}. ${c}`).join('\n') : '';
      send(`Giải thích giúp mình câu này (mã ${q.id}):\n${q.passage ? q.passage + '\n' : ''}${q.q}${choices}`);
      history.replaceState(null, '', '#/tutor');
    }
  }

  // Trả lời dự phòng khi chưa kết nối máy chủ AI (chạy tĩnh).
  function localTutor(text) {
    const t = text.toLowerCase();
    const rm = E.roadmap(S);
    const idm = text.match(/mã ([a-z]\d)/i);
    if (idm && Q[idm[1]]) {
      const q = Q[idm[1]];
      return `Đáp án đúng: ${q.type === 'mc' ? LETTERS[q.answer] + '. ' + q.choices[q.answer] : q.answer}\n\n${q.explain}\n\nMẹo cho dạng ${E.DOMAINS[q.domain].vi}: ${E.TIPS[q.domain]}`;
    }
    const hit = Object.keys(E.DOMAINS).find((d) => {
      const keys = { info: ['main idea', 'ý chính', 'evidence', 'bằng chứng', 'inference', 'suy luận'], craft: ['từ vựng', 'vocab', 'words in context', 'cấu trúc', 'cross-text'],
        expr: ['transition', 'từ nối', 'synthesis', 'notes'], conv: ['ngữ pháp', 'grammar', 'dấu câu', 'punctuation', 'chủ ngữ'],
        alg: ['đại số', 'algebra', 'phương trình', 'linear', 'hệ'], adv: ['bậc hai', 'quadratic', 'hàm mũ', 'exponential', 'parabol', 'advanced'],
        psda: ['phần trăm', 'percent', 'xác suất', 'thống kê', 'trung bình', 'dữ liệu', 'data'], geo: ['hình', 'geometry', 'lượng giác', 'trig', 'đường tròn', 'tam giác'] }[d];
      return keys.some((k) => t.includes(k));
    });
    if (hit) return `Về ${E.DOMAINS[hit].vi} (${E.DOMAINS[hit].name}):\n${E.TIPS[hit]}\n\nMức thành thạo hiện tại của bạn: ${Math.round(rm.pred.mastery[hit].m * 100)}%. Vào "Luyện theo dạng" để luyện ngay nhé!`;
    if (/thời gian|time|tốc độ|nhanh/.test(t)) return 'Quản lý thời gian Digital SAT:\n• Reading & Writing: ~71 giây/câu (27 câu/32 phút mỗi module).\n• Math: ~95 giây/câu (22 câu/35 phút mỗi module).\n• Câu nào quá 2 phút → đánh dấu, đoán tạm và quay lại sau. Không bị trừ điểm khi sai, nên đừng bỏ trống câu nào!\n• Module 1 rất quan trọng: làm tốt sẽ được vào module 2 khó hơn với trần điểm cao hơn.';
    if (/yếu|phân tích|điểm|lộ trình|học gì|tuần|kế hoạch/.test(t)) {
      return `Phân tích nhanh cho ${S.user.name}:\n• Điểm dự đoán: ${rm.pred.total} (R&W ${rm.pred.rw} · Math ${rm.pred.math}), mục tiêu ${rm.target}.\n• Còn ${rm.weeksLeft} tuần → nên học khoảng ${rm.hoursPerWeek} giờ/tuần.\n• Ưu tiên: ${rm.focus.slice(0, 3).map((f) => f.vi + ' (' + Math.round(f.m * 100) + '%)').join(', ')}.\n\nGợi ý tuần này: ${rm.focus[0].tip}`;
    }
    return 'Mình đang ở chế độ ngoại tuyến nên trả lời theo kho kiến thức có sẵn. Bạn thử hỏi về một dạng bài cụ thể (VD: "mẹo transition", "hàm mũ", "phần trăm"), về quản lý thời gian, hoặc "phân tích điểm yếu của mình" nhé!';
  }

  // ───────── Tài khoản ─────────
  function account() {
    app.innerHTML = `<div class="page" style="max-width:640px;margin:0 auto">
      <div class="card"><h2>Tài khoản</h2>
        <p><b>${esc(S.user.name)}</b><br><span class="muted">${esc(S.user.email)}</span></p>
        <p>Mục tiêu <b>${S.user.target}</b> · Ngày thi <b>${fmtDate(S.user.examDate)}</b> <a href="#/start">Sửa</a></p>
        <hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
        <h3>Gói hiện tại</h3>
        ${isPremium() ? `<p><span class="badge pro">${PLANS[S.sub.plan].name}</span> — hiệu lực đến <b>${fmtDate(S.sub.expires)}</b></p>
          <button class="btn ghost" id="cancel">Hủy gói (dùng nốt đến hết hạn)</button>` : `<p><span class="badge">Học thử miễn phí</span></p><a class="btn" href="#/pricing">Nâng cấp Gia sư AI</a>`}
        ${S.sub && S.sub.cancelled ? '<p class="muted small">Đã hủy gia hạn.</p>' : ''}
        <hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
        <button class="btn ghost" id="reset">Đăng xuất & xóa dữ liệu trên máy này</button>
      </div></div>`;
    if ($('#cancel')) $('#cancel').onclick = () => { S.sub.cancelled = true; save(); toast('Đã hủy gia hạn. Gói vẫn dùng đến hết hạn.'); account(); };
    $('#reset').onclick = () => { if (confirm('Xóa toàn bộ dữ liệu học tập trên trình duyệt này?')) { localStorage.removeItem(STORE_KEY); location.hash = '#/'; location.reload(); } };
  }

  render();
})();
