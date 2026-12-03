// SATedu — ứng dụng một trang (SPA). Dữ liệu người dùng, đề thi, chấm điểm và thanh toán nằm ở máy chủ (/api/*).
(function () {
  const E = window.SATEngine;
  const FREE_TUTOR_PER_DAY = 5;
  const PLANS = {
    monthly: { name: 'Gia sư AI · Tháng', price: 399000 },
    yearly: { name: 'Gia sư AI · Năm', price: 2000000 },
  };

  // ───────── State (nạp từ /api/me) ─────────
  let S = { user: null, attempts: [], tests: [], config: {} };
  let META = {};
  const isPremium = () => !!(S.user && S.user.premium);
  const canTakeTest = (t) => t.free || isPremium();
  let freeQIds = new Set();

  // ───────── Helpers ─────────
  const $ = (sel, root = document) => root.querySelector(sel);
  const app = $('#app');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const vnd = (n) => n.toLocaleString('vi-VN') + 'đ';
  const fmtDate = (d) => new Date(d).toLocaleDateString('vi-VN');
  const LETTERS = ['A', 'B', 'C', 'D'];
  const toast = (msg) => {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 3000);
  };
  const loading = () => (app.innerHTML = '<div class="page empty">Đang tải…</div>');
  let cleanup = null;

  async function api(path, { method = 'GET', body } = {}) {
    const r = await fetch(path, {
      method, credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = {};
    try { data = await r.json(); } catch { /* không phải JSON */ }
    if (!r.ok) throw Object.assign(new Error(data.error || 'Có lỗi xảy ra, vui lòng thử lại.'), { status: r.status });
    return data;
  }

  async function boot() {
    const d = await api('/api/me');
    S = { user: d.user, attempts: d.attempts || [], tests: d.tests, config: d.config };
    window.QUESTIONS = d.meta; // engine dùng metadata (domain, độ khó) để phân tích
    META = Object.fromEntries(d.meta.map((q) => [q.id, q]));
    freeQIds = new Set(d.meta.filter((q) => q.free).map((q) => q.id));
  }
  // engine.js đọc state theo cấu trúc { user: {target, examDate, baseline, createdAt}, attempts }
  const ES = () => ({ user: S.user, attempts: S.attempts });

  // ───────── Router ─────────
  const routes = { '': home, dashboard, tests, exam, result, practice, roadmap, tutor, pricing, start, login, account };
  const needsUser = ['dashboard', 'tests', 'exam', 'result', 'practice', 'roadmap', 'tutor', 'account', 'start'];

  function render() {
    if (cleanup) { cleanup(); cleanup = null; }
    const [name, ...args] = location.hash.replace(/^#\/?/, '').split('/');
    if (needsUser.includes(name) && !S.user) { location.hash = '#/login'; return; }
    if (S.user && !S.user.target && needsUser.includes(name) && name !== 'start' && name !== 'account') { location.hash = '#/start'; return; }
    const view = routes[name] || home;
    document.querySelectorAll('.nav a[data-route]').forEach((a) => a.classList.toggle('active', a.dataset.route === name));
    $('#nav').classList.remove('open');
    renderNavUser();
    Promise.resolve(view(...args)).catch((e) => {
      if (e.status === 401) { S.user = null; location.hash = '#/login'; return; }
      if (e.status === 402) { app.innerHTML = `<div class="page center">${upsell(e.message)}</div>`; return; }
      app.innerHTML = `<div class="page center"><div class="card" style="max-width:480px;margin:0 auto"><h3>Không tải được trang</h3><p class="muted">${esc(e.message)}</p><a class="btn" href="#/">Về trang chủ</a></div></div>`;
    });
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);
  $('#menuBtn').onclick = () => $('#nav').classList.toggle('open');

  function renderNavUser() {
    $('#navUser').innerHTML = S.user
      ? `<a href="#/account" data-route="account">${isPremium() ? '<span class="badge pro">PRO</span> ' : ''}${esc(S.user.name)}</a>`
      : `<a href="#/login" class="btn sm">Đăng nhập</a>`;
  }

  // ───────── Trang chủ ─────────
  function home() {
    const p = S.user && S.user.target ? E.predict(ES()) : null;
    const target = S.user && S.user.target ? S.user.target : 1500;
    app.innerHTML = `
    <section class="hero">
      <div>
        <span class="badge">Digital SAT · Ứng dụng AI</span>
        <h1>Luyện SAT thông minh hơn với <span class="hl">Gia sư AI</span> của riêng bạn</h1>
        <p class="lead">SATedu chấm điểm tức thì, dự đoán điểm SAT của bạn, chỉ ra chính xác dạng bài còn yếu và tự động lập lộ trình học theo ngày đến kỳ thi.</p>
        <div class="row">
          <a class="btn lg" href="${S.user ? '#/dashboard' : '#/login/register'}">${S.user ? 'Vào bảng điều khiển' : 'Bắt đầu học thử miễn phí'}</a>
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
        <div class="small" style="opacity:.8">Mục tiêu ${target}</div>
        <div class="bar"><i style="width:${p ? Math.min(100, Math.round(((p.total - 400) / (target - 400)) * 100)) : 78}%"></i></div>
        <div class="row small"><span>Reading & Writing <b>${p ? p.rw : 670}</b></span><span class="spacer"></span><span>Math <b>${p ? p.math : 670}</b></span></div>
        <div class="chip">🎯 Ưu tiên tuần này: <b>${p ? E.roadmap(ES()).focus[0].vi : 'Toán nâng cao'}</b></div>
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
        ['Học thử miễn phí gồm những gì?', 'Tài khoản miễn phí được làm 2 đề luyện, luyện theo dạng với các câu trong 2 đề đó, xem điểm dự đoán và tổng quan lộ trình, cùng 5 lượt hỏi Gia sư AI mỗi ngày. Không cần thanh toán.'],
        ['Gói Gia sư AI mở khóa những gì?', 'Toàn bộ kho đề, luyện theo dạng không giới hạn, lộ trình học chi tiết từng ngày, phân tích tốc độ làm bài và hỏi Gia sư AI thoải mái.'],
        ['Thanh toán thế nào?', 'Quét mã QR bằng ứng dụng ngân hàng bất kỳ. Hệ thống tự xác nhận và mở gói trong vài giây sau khi nhận được tiền.'],
        ['Điểm dự đoán có chính xác không?', 'Đây là ước tính dựa trên bài làm của bạn trên SATedu. Càng làm nhiều câu, khoảng tin cậy càng hẹp. Điểm chính thức chỉ có từ kỳ thi của College Board.'],
        ['Gói có tự gia hạn không?', 'Không. Gói dùng đến hết thời hạn đã thanh toán; bạn chủ động gia hạn khi muốn, thời gian mới được cộng dồn.'],
      ].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}
    </section>`;
    bindPricing();
  }

  // ───────── Bảng giá & thanh toán ─────────
  function pricingHTML() {
    return `
      <div class="center" style="margin-bottom:26px">
        <h2>Chọn gói phù hợp với bạn</h2>
        <p class="muted">Bắt đầu miễn phí. Nâng cấp khi bạn sẵn sàng tăng tốc.</p>
      </div>
      <div class="grid g3">
        <div class="card price-card">
          <h3>Học thử</h3><div class="price">0đ</div><p class="muted small">Trải nghiệm SATedu, không cần thanh toán.</p>
          <ul>
            <li>2 đề luyện có chấm điểm</li>
            <li>Luyện theo dạng (câu trong đề miễn phí)</li>
            <li>Điểm dự đoán & biểu đồ tiến độ</li>
            <li>Tổng quan lộ trình học</li>
            <li>5 lượt hỏi Gia sư AI / ngày</li>
            <li class="no">Toàn bộ kho đề</li>
            <li class="no">Lịch học chi tiết từng ngày</li>
          </ul>
          <a class="btn ghost" href="${S.user ? '#/tests' : '#/login/register'}">${S.user ? 'Đang sử dụng' : 'Học thử ngay'}</a>
        </div>
        <div class="card price-card featured">
          <span class="ribbon">Phổ biến</span>
          <h3>Gia sư AI · Tháng</h3><div class="price">399.000đ<small> / tháng</small></div><p class="muted small">Linh hoạt, không tự gia hạn.</p>
          <ul>
            <li><b>Mở khóa toàn bộ kho đề</b></li>
            <li>Luyện theo dạng không giới hạn</li>
            <li>Hỏi Gia sư AI thoải mái</li>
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

  async function checkout(planKey) {
    if (!S.user) { location.hash = '#/login/register'; return; }
    const m = $('#modal');
    m.innerHTML = '<div class="modal-box center">Đang tạo mã thanh toán…</div>';
    m.classList.remove('hidden');
    let o;
    try { o = await api('/api/checkout', { method: 'POST', body: { plan: planKey } }); } catch (e) {
      m.innerHTML = `<div class="modal-box"><h3>Chưa thể thanh toán</h3><p class="muted">${esc(e.message)}</p><button class="btn ghost" id="mClose">Đóng</button></div>`;
      $('#mClose').onclick = () => m.classList.add('hidden'); return;
    }
    m.innerHTML = `<div class="modal-box">
      <h3>Thanh toán · ${esc(o.plan)}</h3>
      <p class="muted" style="margin-bottom:8px">Mở ứng dụng ngân hàng, quét mã QR bên dưới. Giữ nguyên số tiền và nội dung chuyển khoản.</p>
      <div class="center"><img src="${esc(o.qrUrl)}" alt="Mã QR thanh toán" style="width:240px;height:240px;border:1px solid var(--line);border-radius:12px"></div>
      <table class="tbl" style="margin:14px 0">
        <tr><td>Ngân hàng</td><td><b>${esc(o.bank.name)}</b></td></tr>
        <tr><td>Số tài khoản</td><td><b>${esc(o.bank.account)}</b></td></tr>
        ${o.bank.holder ? `<tr><td>Chủ tài khoản</td><td><b>${esc(o.bank.holder)}</b></td></tr>` : ''}
        <tr><td>Số tiền</td><td><b>${vnd(o.amount)}</b></td></tr>
        <tr><td>Nội dung</td><td><b style="font-size:17px;letter-spacing:.5px">${esc(o.code)}</b></td></tr>
      </table>
      <p class="notice" id="payStatus">⏳ Đang chờ thanh toán… Gói sẽ tự mở ngay khi hệ thống nhận được tiền.</p>
      <div class="row" style="margin-top:14px"><span class="spacer"></span><button class="btn ghost" id="mClose">Đóng</button></div>
    </div>`;
    let stop = false;
    const close = () => { stop = true; m.classList.add('hidden'); };
    $('#mClose').onclick = close;
    (async function poll() {
      while (!stop) {
        await new Promise((r) => setTimeout(r, 4000));
        if (stop) return;
        try {
          const s = await api('/api/checkout?code=' + encodeURIComponent(o.code));
          if (s.status === 'paid') {
            close(); await boot(); toast('🎉 Thanh toán thành công! Gói Gia sư AI đã được kích hoạt.');
            location.hash = '#/dashboard'; render(); return;
          }
          if (s.status === 'underpaid') { $('#payStatus').textContent = '⚠️ Số tiền nhận được chưa đủ. Vui lòng liên hệ hỗ trợ kèm mã ' + o.code + '.'; return; }
        } catch { /* thử lại ở vòng sau */ }
      }
    })();
  }
  function upsell(text) {
    return `<div class="lock-box center"><div style="font-size:28px">🔒</div><h3>${esc(text)}</h3>
      <p class="muted small">Thuê Gia sư AI để mở khóa toàn bộ kho đề, lộ trình chi tiết và hỏi AI thoải mái.</p>
      <a class="btn" href="#/pricing">Xem gói từ 399.000đ/tháng</a></div>`;
  }

  // ───────── Đăng nhập / Đăng ký ─────────
  function login(mode) {
    if (S.user) { location.hash = '#/dashboard'; return; }
    const reg = mode === 'register';
    app.innerHTML = `<div class="page" style="max-width:460px;margin:0 auto">
      <div class="card">
        <h1 style="font-size:26px">${reg ? 'Tạo tài khoản miễn phí' : 'Đăng nhập'}</h1>
        <p class="muted">${reg ? 'Học thử 2 đề miễn phí, không cần thanh toán.' : 'Chào mừng bạn quay lại SATedu!'}</p>
        <div id="gbtn" style="display:flex;justify-content:center;min-height:44px;margin-bottom:6px"></div>
        <p class="muted small center" id="gnote"></p>
        <div class="row muted small" style="margin:10px 0 16px"><hr style="flex:1;border:0;border-top:1px solid var(--line)">hoặc dùng email<hr style="flex:1;border:0;border-top:1px solid var(--line)"></div>
        <form id="f">
          ${reg ? '<div class="field"><label>Tên của bạn</label><input name="name" required maxlength="80" placeholder="VD: Minh Anh"></div>' : ''}
          <div class="field"><label>Email</label><input name="email" type="email" required autocomplete="email"></div>
          <div class="field"><label>Mật khẩu</label><input name="password" type="password" required minlength="${reg ? 8 : 1}" autocomplete="${reg ? 'new-password' : 'current-password'}" placeholder="${reg ? 'Ít nhất 8 ký tự' : ''}"></div>
          <p class="small" style="color:var(--bad)" id="err"></p>
          <button class="btn lg" style="width:100%">${reg ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
        </form>
        <p class="center small" style="margin-top:16px">${reg ? 'Đã có tài khoản? <a href="#/login">Đăng nhập</a>' : 'Chưa có tài khoản? <a href="#/login/register">Đăng ký miễn phí</a>'}</p>
      </div></div>`;
    const afterLogin = async () => { await boot(); location.hash = S.user.target ? '#/dashboard' : '#/start'; render(); };
    $('#f').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const btn = $('#f button'); btn.disabled = true; $('#err').textContent = '';
      try { await api('/api/auth', { method: 'POST', body: { action: reg ? 'register' : 'login', ...fd } }); await afterLogin(); }
      catch (err) { $('#err').textContent = err.message; btn.disabled = false; }
    };
    // Nút "Đăng nhập với Google" (Google Identity Services)
    const cid = S.config.googleClientId;
    if (!cid) { $('#gnote').textContent = 'Đăng nhập Google sẽ sớm có.'; return; }
    const initGoogle = () => {
      if (!window.google || !google.accounts) return setTimeout(initGoogle, 200);
      google.accounts.id.initialize({
        client_id: cid,
        callback: async (resp) => {
          try { await api('/api/auth', { method: 'POST', body: { action: 'google', credential: resp.credential } }); await afterLogin(); }
          catch (err) { $('#err').textContent = err.message; }
        },
      });
      const el = $('#gbtn'); if (el) google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', text: reg ? 'signup_with' : 'signin_with', width: 320, locale: 'vi' });
    };
    initGoogle();
  }

  // ───────── Hồ sơ mục tiêu ─────────
  function start() {
    const u = S.user;
    const defDate = new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10);
    const first = !u.target;
    app.innerHTML = `<div class="page" style="max-width:560px;margin:0 auto">
      <div class="card">
        <h1 style="font-size:26px">${first ? 'Thiết lập mục tiêu' : 'Cập nhật mục tiêu'}</h1>
        <p class="muted">AI cần vài thông tin để lập lộ trình riêng cho bạn.</p>
        <form id="f">
          <div class="field"><label>Tên của bạn</label><input name="name" required maxlength="80" value="${esc(u.name)}"></div>
          <div class="grid g2">
            <div class="field"><label>Điểm mục tiêu</label><select name="target">${[1200, 1300, 1400, 1450, 1500, 1550, 1600].map((v) => `<option ${Number(u.target || 1450) === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
            <div class="field"><label>Ngày thi dự kiến</label><input name="examDate" type="date" required value="${u.examDate || defDate}"></div>
          </div>
          <div class="field"><label>Điểm SAT hiện tại (nếu đã thi thử)</label><input name="baseline" type="number" min="400" max="1600" step="10" value="${u.baseline || ''}" placeholder="Bỏ trống nếu chưa thi — AI sẽ tự đánh giá"></div>
          <button class="btn lg" style="width:100%">${first ? 'Lưu & làm đề đầu tiên' : 'Lưu thay đổi'}</button>
        </form>
      </div></div>`;
    $('#f').onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      try { await api('/api/me', { method: 'PUT', body: fd }); await boot(); location.hash = first ? '#/exam/t1' : '#/dashboard'; }
      catch (err) { toast(err.message); }
    };
  }

  // ───────── Tổng quan ─────────
  function dashboard() {
    const st = ES();
    const p = E.predict(st), rm = E.roadmap(st), hist = E.history(st);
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
        <div class="card kpi"><div class="label">Còn đến ngày thi</div><div class="value">${rm.daysLeft} ngày</div><div class="sub">🔥 Chuỗi học ${E.streak(st)} ngày</div></div>
      </div>
      <div class="grid g2" style="margin-top:18px">
        <div class="card"><h3>Điểm qua các đề</h3><p class="muted small">Tổng điểm (400–1600) mỗi lần làm đề.</p>${lineChart(hist)}</div>
        <div class="card"><h3>Mức thành thạo theo kỹ năng</h3><p class="muted small">AI ước lượng từ bài làm (đúng câu khó, sai câu dễ có trọng số lớn hơn).</p>${masteryBars(p.mastery)}</div>
      </div>
      <div class="grid g2" style="margin-top:18px">
        <div class="card"><h3>🤖 Nhận xét của AI</h3>${E.insights(st).map((t) => `<div class="insight">${t}</div>`).join('')}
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
          <td>${a.testId ? `<a href="#/result/${a.id}">Xem lại</a>` : ''}</td></tr>`).join('')}</table></div>` : ''}
    </div>`;
    bindChart();
  }

  function lineChart(hist) {
    if (!hist.length) return `<div class="empty">Chưa có đề nào. <a href="#/tests">Làm đề đầu tiên →</a></div>`;
    const W = 520, H = 220, pl = 44, pr = 16, pt = 14, pb = 28;
    const vals = hist.map((h) => h.total);
    const lo = Math.max(400, Math.floor((Math.min(...vals) - 60) / 100) * 100);
    let hi = Math.min(1600, Math.ceil((Math.max(...vals) + 60) / 100) * 100);
    if (hi - lo < 200) hi = Math.min(1600, lo + 200);
    const x = (i) => (hist.length === 1 ? (pl + W - pr) / 2 : pl + (i * (W - pl - pr)) / (hist.length - 1));
    const y = (v) => pt + ((hi - v) * (H - pt - pb)) / (hi - lo);
    const ticks = []; for (let v = lo; v <= hi; v += (hi - lo) / 4) ticks.push(Math.round(v));
    const pts = hist.map((h, i) => `${x(i)},${y(h.total)}`).join(' ');
    const data = hist.map((h, i) => ({ x: x(i), y: y(h.total), t: h.total, rw: h.rw, m: h.math, d: fmtDate(h.date), n: h.name }));
    return `<div class="chart-wrap" id="lc" data-points="${esc(JSON.stringify(data))}" data-w="${W}">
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
    $('#lcHit').addEventListener('mousemove', (e) => {
      const r = svg.getBoundingClientRect(); const sx = ((e.clientX - r.left) / r.width) * W;
      let best = pts[0]; pts.forEach((p) => { if (Math.abs(p.x - sx) < Math.abs(best.x - sx)) best = p; });
      cross.setAttribute('x1', best.x); cross.setAttribute('x2', best.x); cross.setAttribute('visibility', 'visible');
      tip.classList.remove('hidden');
      tip.innerHTML = `<b>${best.t}</b> · ${esc(best.n)}<br>R&W ${best.rw} · Math ${best.m} · ${best.d}`;
      tip.style.left = (best.x / W) * r.width + 'px'; tip.style.top = (best.y / W) * r.width + 'px';
    });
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
      <div class="page-head"><h1>Kho đề luyện</h1><span class="spacer"></span>${isPremium() ? '<span class="badge pro">Đã mở khóa toàn bộ</span>' : `<span class="muted small">Gói miễn phí · ${S.tests.filter((t) => t.free).length}/${S.tests.length} đề</span>`}</div>
      <p class="muted">Mỗi đề phủ đủ 8 nhóm kỹ năng của Digital SAT, có bấm giờ và chấm điểm theo thang SAT.</p>
      <div class="grid g3">${S.tests.map((t) => {
        const done = S.attempts.filter((a) => a.testId === t.id);
        const best = done.length ? Math.max(...done.map((a) => a.scores.total || 0)) : null;
        const ok = canTakeTest(t);
        return `<div class="card test-card ${ok ? '' : 'locked'}">
          <div class="row"><h3 style="margin:0">${esc(t.name)}</h3><span class="spacer"></span>${t.free ? '<span class="badge good">Miễn phí</span>' : '<span class="badge pro">PRO</span>'}</div>
          <div class="meta">${t.count} câu · ${t.minutes} phút · ${done.length ? `Đã làm ${done.length} lần · Cao nhất ${best}` : 'Chưa làm'}</div>
          ${ok ? `<a class="btn" href="#/exam/${t.id}">${done.length ? 'Làm lại' : 'Bắt đầu làm bài'}</a>` : `<a class="btn ghost" href="#/pricing">🔒 Mở khóa với Gia sư AI</a>`}
        </div>`;
      }).join('')}</div></div>`;
  }

  // ───────── Làm bài thi ─────────
  async function exam(testId) {
    loading();
    const t = await api('/api/test?id=' + encodeURIComponent(testId));
    const qs = t.questions;
    const st = { i: 0, given: {}, flags: {}, time: {}, enter: Date.now(), left: t.minutes * 60, submitting: false };
    const timer = setInterval(() => { st.left--; paintTimer(); if (st.left <= 0) finish(true); }, 1000);
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    cleanup = () => { clearInterval(timer); window.removeEventListener('beforeunload', warn); };

    const track = () => { const q = qs[st.i]; st.time[q.id] = (st.time[q.id] || 0) + (Date.now() - st.enter) / 1000; st.enter = Date.now(); };
    const hasAns = (id) => st.given[id] !== undefined && st.given[id] !== '';
    function paintTimer() {
      const el = $('#timer'); if (!el) return;
      const m = Math.max(0, Math.floor(st.left / 60)), s = Math.max(0, st.left % 60);
      el.textContent = `${m}:${String(s).padStart(2, '0')}`; el.classList.toggle('low', st.left < 60);
    }
    const navBtn = (x, i) => `<button data-i="${i}" class="${hasAns(x.id) ? 'done' : ''} ${i === st.i ? 'cur' : ''} ${st.flags[x.id] ? 'flag' : ''}">${i + 1}</button>`;
    function paint() {
      const q = qs[st.i];
      app.innerHTML = `<div class="page">
        <div class="exam-bar"><h2 style="margin:0">${esc(t.name)}</h2><span class="badge">${q.section === 'rw' ? 'Reading & Writing' : 'Math'}</span><span class="spacer"></span><span class="timer" id="timer"></span></div>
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
      bindQuestion((v) => { st.given[q.id] = v; document.querySelectorAll('.qnav button').forEach((b) => b.classList.toggle('done', hasAns(qs[Number(b.dataset.i)].id))); });
      $('#flag').onclick = () => { st.flags[q.id] = !st.flags[q.id]; paint(); };
      if ($('#prev')) $('#prev').onclick = () => go(st.i - 1);
      if ($('#next')) $('#next').onclick = () => go(st.i + 1);
      [$('#submit'), $('#submit2')].forEach((b) => b && (b.onclick = () => finish(false)));
      document.querySelectorAll('.qnav button').forEach((b) => (b.onclick = () => go(Number(b.dataset.i))));
    }
    function go(i) { track(); st.i = i; paint(); }
    async function finish(auto) {
      if (st.submitting) return;
      const blank = qs.filter((q) => !hasAns(q.id)).length;
      if (!auto && blank && !confirm(`Bạn còn ${blank} câu chưa trả lời. Vẫn nộp bài?`)) return;
      st.submitting = true; track(); clearInterval(timer);
      const times = Object.fromEntries(Object.entries(st.time).map(([k, v]) => [k, Math.round(v)]));
      try {
        const r = await api('/api/test', { method: 'POST', body: { testId: t.id, answers: st.given, times } });
        cleanup(); cleanup = null; await boot();
        if (auto) toast('⏰ Hết giờ! Bài đã được nộp tự động.');
        location.hash = '#/result/' + r.id;
      } catch (e) {
        st.submitting = false; toast('Nộp bài chưa thành công: ' + e.message + ' Hãy bấm Nộp bài lại.');
      }
    }
    paint();
  }

  // q.answer chỉ có khi xem lại (reveal). given của câu trắc nghiệm có thể là số hoặc chuỗi số.
  function questionBody(q, given, reveal) {
    let html = (q.passage ? `<div class="passage">${esc(q.passage)}</div>` : '') + `<div class="qtext">${esc(q.q)}</div>`;
    if (q.type === 'mc') {
      const g = given === null || given === undefined || given === '' ? null : Number(given);
      html += q.choices.map((c, i) => {
        let cls = g === i ? 'selected' : '';
        if (reveal) cls = i === q.answer ? 'correct' : g === i ? 'wrong' : '';
        return `<button class="choice ${cls}" data-c="${i}" ${reveal ? 'disabled' : ''}><span class="letter">${LETTERS[i]}</span><span>${esc(c)}</span></button>`;
      }).join('');
    } else {
      html += `<input id="spr" placeholder="Nhập đáp án" value="${esc(given ?? '')}" ${reveal ? 'disabled' : ''} style="max-width:220px">`;
      if (reveal) html += `<p class="small" style="margin-top:8px">Đáp án đúng: <b>${esc(q.answer)}</b></p>`;
    }
    return html;
  }
  function bindQuestion(onChange) {
    document.querySelectorAll('.choice').forEach((b) => (b.onclick = () => {
      document.querySelectorAll('.choice').forEach((x) => x.classList.remove('selected'));
      b.classList.add('selected'); onChange(Number(b.dataset.c));
    }));
    const inp = $('#spr'); if (inp) inp.oninput = () => onChange(inp.value.trim());
  }

  // ───────── Kết quả ─────────
  let lastReview = {}; // câu hỏi đã xem lại, để "Hỏi AI câu này" gửi đúng nội dung
  async function result(id) {
    loading();
    const at = await api('/api/attempt?id=' + encodeURIComponent(id));
    at.items.forEach((q) => (lastReview[q.id] = q));
    const sc = at.scores, p = E.predict(ES());
    const c = at.items.filter((a) => a.correct).length;
    app.innerHTML = `<div class="page">
      <div class="card score-hero">
        <p class="muted" style="margin:0">${esc(at.name)} · ${fmtDate(at.date)}</p>
        <div class="big">${sc.total}</div><p>Reading & Writing <b>${sc.rw}</b> · Math <b>${sc.math}</b></p>
        <p class="muted">Đúng ${c}/${at.items.length} câu · Điểm dự đoán hiện tại của bạn: <b>${p.total}</b> (${p.low}–${p.high})</p>
        <div class="row" style="justify-content:center"><a class="btn" href="#/roadmap">Xem lộ trình AI cập nhật</a><a class="btn ghost" href="#/tests">Về kho đề</a></div>
        <p class="muted small" style="margin-top:12px">Điểm quy đổi từ đề luyện ngắn chỉ mang tính tham khảo.</p>
      </div>
      <div class="card" style="margin-top:18px"><h3>Xem lại từng câu</h3>
        ${at.items.map((q, i) => `<div class="review-item"><div class="row" style="margin-bottom:10px"><b>Câu ${i + 1}</b>
            <span class="badge">${E.DOMAINS[q.domain].vi}</span><span class="badge">${['', 'Dễ', 'Trung bình', 'Khó'][q.diff]}</span>
            ${q.correct ? '<span class="badge good">Đúng</span>' : '<span class="badge bad">' + (q.given === null || q.given === '' ? 'Bỏ trống' : 'Sai') + '</span>'}
            <span class="muted small">${q.time}s</span><span class="spacer"></span>
            ${q.correct ? '' : `<a class="btn sm ghost" href="#/tutor/${q.id}">🤖 Hỏi AI câu này</a>`}</div>
            ${questionBody(q, q.given, true)}<div class="explain"><b>Lời giải:</b> ${esc(q.explain)}</div></div>`).join('')}
      </div></div>`;
  }

  // ───────── Luyện theo dạng ─────────
  async function practice(domain) {
    if (!domain || !E.DOMAINS[domain]) {
      const M = E.predict(ES()).mastery;
      app.innerHTML = `<div class="page"><div class="page-head"><h1>Luyện theo dạng</h1></div>
        <p class="muted">Chọn nhóm kỹ năng. Bạn sẽ nhận phản hồi và lời giải ngay sau mỗi câu.${isPremium() ? '' : ' Gói miễn phí luyện được các câu thuộc đề miễn phí.'}</p>
        ${['rw', 'math'].map((s) => `<div class="sec-label">${s === 'rw' ? 'Reading & Writing' : 'Math'}</div><div class="grid g4" style="margin-bottom:12px">
          ${Object.keys(E.DOMAINS).filter((d) => E.DOMAINS[d].section === s).map((d) => {
            const all = Object.values(META).filter((q) => q.domain === d);
            const avail = all.filter((q) => isPremium() || freeQIds.has(q.id)).length;
            return `<a class="card" href="#/practice/${d}" style="color:inherit"><h4>${E.DOMAINS[d].vi}</h4><p class="muted small" style="margin:0">${E.DOMAINS[d].name}</p>
              <p class="small" style="margin:8px 0 0">Thành thạo <b>${Math.round(M[d].m * 100)}%</b> · ${avail}/${all.length} câu</p></a>`;
          }).join('')}</div>`).join('')}</div>`;
      return;
    }
    loading();
    const data = await api('/api/practice?domain=' + encodeURIComponent(domain));
    const pool = data.questions;
    if (!pool.length) { app.innerHTML = `<div class="page center">${upsell('Dạng này chỉ có trong kho PRO')}</div>`; return; }
    const st = { i: 0, results: [], enter: Date.now(), checked: null, given: undefined };
    function paint() {
      if (st.i >= pool.length) return done();
      const q = st.checked ? { ...pool[st.i], answer: st.checked.answer } : pool[st.i];
      app.innerHTML = `<div class="page" style="max-width:760px;margin:0 auto">
        <div class="page-head"><h1 style="font-size:22px">${E.DOMAINS[domain].vi}</h1><span class="spacer"></span><span class="muted">Câu ${st.i + 1}/${pool.length}</span></div>
        <div class="card">${questionBody(q, st.given, !!st.checked)}
          ${st.checked ? `<div class="explain"><b>${st.checked.correct ? '✅ Chính xác!' : '❌ Chưa đúng.'}</b> ${esc(st.checked.explain)}</div>` : ''}
          <div class="row" style="margin-top:16px"><a href="#/practice" class="btn ghost">Thoát</a><span class="spacer"></span>
            ${st.checked ? `<button class="btn" id="nx">${st.i < pool.length - 1 ? 'Câu tiếp →' : 'Xem kết quả'}</button>` : '<button class="btn" id="ck">Kiểm tra</button>'}</div>
        </div>
        ${!isPremium() && data.total > pool.length ? `<p class="muted small center" style="margin-top:14px">Còn ${data.total - pool.length} câu dạng này trong kho PRO. <a href="#/pricing">Mở khóa</a></p>` : ''}
      </div>`;
      bindQuestion((v) => (st.given = v));
      if ($('#ck')) $('#ck').onclick = async () => {
        if (st.given === undefined || st.given === '') { toast('Hãy chọn hoặc nhập đáp án trước.'); return; }
        $('#ck').disabled = true;
        try {
          st.checked = await api('/api/practice', { method: 'POST', body: { qid: pool[st.i].id, given: st.given, time: Math.round((Date.now() - st.enter) / 1000) } });
          st.results.push(st.checked.correct); paint();
        } catch (e) { toast(e.message); $('#ck').disabled = false; }
      };
      if ($('#nx')) $('#nx').onclick = () => { st.i++; st.checked = null; st.given = undefined; st.enter = Date.now(); paint(); };
    }
    async function done() {
      await boot();
      const c = st.results.filter(Boolean).length;
      app.innerHTML = `<div class="page center"><div class="card" style="max-width:520px;margin:0 auto">
        <h2>Hoàn thành!</h2><p style="font-size:40px;font-weight:800;margin:0">${c}/${st.results.length}</p>
        <p class="muted">Mức thành thạo ${E.DOMAINS[domain].vi} mới: <b>${Math.round(E.predict(ES()).mastery[domain].m * 100)}%</b></p>
        <div class="row" style="justify-content:center"><a class="btn" href="#/practice">Chọn dạng khác</a><a class="btn ghost" href="#/dashboard">Về tổng quan</a></div>
        ${!isPremium() ? `<div style="margin-top:18px">${upsell('Muốn luyện thêm dạng này?')}</div>` : ''}</div></div>`;
    }
    paint();
  }

  // ───────── Lộ trình AI ─────────
  function roadmap() {
    const rm = E.roadmap(ES());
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
  const chatKey = () => 'satedu_chat_' + S.user.email;
  const loadChat = () => { try { return JSON.parse(localStorage.getItem(chatKey())) || []; } catch { return []; } };
  const saveChat = (log) => localStorage.setItem(chatKey(), JSON.stringify(log.slice(-40)));
  function tutorContext() {
    const p = E.predict(ES()), rm = E.roadmap(ES());
    return {
      name: S.user.name, target: rm.target, examDate: S.user.examDate, daysLeft: rm.daysLeft,
      predicted: { total: p.total, rw: p.rw, math: p.math, low: p.low, high: p.high },
      mastery: Object.fromEntries(Object.keys(p.mastery).map((d) => [E.DOMAINS[d].name, Math.round(p.mastery[d].m * 100) + '%'])),
      focus: rm.focus.slice(0, 3).map((f) => f.name), hoursPerWeek: rm.hoursPerWeek, plan: isPremium() ? 'Gia sư AI' : 'Miễn phí',
    };
  }
  function tutor(qid) {
    const log = loadChat();
    if (!log.length) log.push({ role: 'assistant', content: `Chào ${S.user.name}! Mình là Gia sư AI của SATedu 🤖\nMình có thể giải thích câu hỏi, chia sẻ mẹo làm bài, hoặc phân tích lộ trình của bạn. Bạn muốn bắt đầu từ đâu?` });
    app.innerHTML = `<div class="page" style="max-width:820px;margin:0 auto">
      <div class="page-head"><h1>Gia sư AI</h1><span class="spacer"></span><span class="muted small" id="left">${isPremium() ? 'Gói Gia sư AI' : `Miễn phí ${FREE_TUTOR_PER_DAY} lượt/ngày`}</span>
        <button class="btn sm ghost" id="clr">Cuộc trò chuyện mới</button></div>
      <div class="card chat">
        <div class="chips">${['Phân tích điểm yếu của mình', 'Tuần này mình nên học gì?', 'Mẹo làm câu transition', 'Cách quản lý thời gian phần Math'].map((c) => `<button>${c}</button>`).join('')}</div>
        <div class="chat-log" id="logEl"></div>
        <form class="chat-input" id="cf"><textarea id="ci" maxlength="3000" placeholder="Hỏi Gia sư AI bất cứ điều gì về SAT… (Enter để gửi)"></textarea><button class="btn">Gửi</button></form>
      </div></div>`;
    const el = $('#logEl');
    const paintLog = () => { el.innerHTML = log.map((m) => `<div class="msg ${m.role === 'user' ? 'me' : 'ai'}">${esc(m.content)}</div>`).join(''); el.scrollTop = el.scrollHeight; };
    paintLog();
    let busy = false;
    async function send(text, q) {
      text = text.trim(); if (!text || busy) return;
      busy = true;
      log.push({ role: 'user', content: text }); paintLog();
      el.insertAdjacentHTML('beforeend', '<div class="msg ai typing">Gia sư AI đang suy nghĩ…</div>'); el.scrollTop = el.scrollHeight;
      try {
        const r = await api('/api/tutor', { method: 'POST', body: { messages: log.slice(-12), context: tutorContext() } });
        log.push({ role: 'assistant', content: r.reply });
        if (r.remaining !== null && r.remaining !== undefined) $('#left').textContent = `Còn ${r.remaining}/${FREE_TUTOR_PER_DAY} lượt hôm nay`;
      } catch (e) {
        if (e.status === 429) { log.pop(); paintLog(); el.insertAdjacentHTML('beforeend', `<div class="msg ai">${esc(e.message)} <a href="#/pricing">Xem gói</a></div>`); busy = false; return; }
        log.push({ role: 'assistant', content: q ? `(Gia sư AI đang bận, đây là lời giải có sẵn.)\nĐáp án đúng: ${q.type === 'mc' ? LETTERS[q.answer] + '. ' + q.choices[q.answer] : q.answer}\n\n${q.explain}\n\nMẹo: ${E.TIPS[q.domain]}` : localTutor(text) });
      }
      saveChat(log); paintLog(); busy = false;
    }
    $('#cf').onsubmit = (e) => { e.preventDefault(); const v = $('#ci').value; $('#ci').value = ''; send(v); };
    $('#ci').onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#cf').requestSubmit(); } };
    document.querySelectorAll('.chips button').forEach((b) => (b.onclick = () => send(b.textContent)));
    $('#clr').onclick = () => { localStorage.removeItem(chatKey()); tutor(); };
    const q = qid && lastReview[qid];
    if (q) {
      const choices = q.type === 'mc' ? '\n' + q.choices.map((c, i) => `${LETTERS[i]}. ${c}`).join('\n') : '';
      const mine = q.given === null || q.given === '' ? 'mình bỏ trống' : `mình chọn ${q.type === 'mc' ? LETTERS[Number(q.given)] : q.given}`;
      send(`Giải thích giúp mình câu này (${mine}, đáp án đúng là ${q.type === 'mc' ? LETTERS[q.answer] : q.answer}):\n${q.passage ? q.passage + '\n' : ''}${q.q}${choices}`, q);
      history.replaceState(null, '', '#/tutor');
    }
  }

  // Trả lời dự phòng khi dịch vụ AI tạm thời không phản hồi.
  function localTutor(text) {
    const t = text.toLowerCase();
    const rm = E.roadmap(ES());
    const keys = { info: ['main idea', 'ý chính', 'evidence', 'bằng chứng', 'inference', 'suy luận'], craft: ['từ vựng', 'vocab', 'words in context', 'cấu trúc', 'cross-text'],
      expr: ['transition', 'từ nối', 'synthesis', 'notes'], conv: ['ngữ pháp', 'grammar', 'dấu câu', 'punctuation', 'chủ ngữ'],
      alg: ['đại số', 'algebra', 'phương trình', 'linear'], adv: ['bậc hai', 'quadratic', 'hàm mũ', 'exponential', 'parabol', 'advanced'],
      psda: ['phần trăm', 'percent', 'xác suất', 'thống kê', 'trung bình', 'dữ liệu', 'data'], geo: ['hình', 'geometry', 'lượng giác', 'trig', 'đường tròn', 'tam giác'] };
    const hit = Object.keys(keys).find((d) => keys[d].some((k) => t.includes(k)));
    const note = '(Gia sư AI đang bận, đây là gợi ý nhanh.)\n';
    if (hit) return note + `Về ${E.DOMAINS[hit].vi}: ${E.TIPS[hit]}\n\nMức thành thạo hiện tại của bạn: ${Math.round(rm.pred.mastery[hit].m * 100)}%.`;
    if (/thời gian|time|tốc độ/.test(t)) return note + 'Reading & Writing ~71 giây/câu, Math ~95 giây/câu. Câu nào quá 2 phút → đánh dấu, đoán tạm và quay lại sau. Không bị trừ điểm khi sai, nên đừng bỏ trống câu nào!';
    return note + `Điểm dự đoán: ${rm.pred.total}, mục tiêu ${rm.target}. Ưu tiên: ${rm.focus.slice(0, 3).map((f) => f.vi).join(', ')}. Bạn thử hỏi lại sau ít phút nhé!`;
  }

  // ───────── Tài khoản ─────────
  function account() {
    app.innerHTML = `<div class="page" style="max-width:640px;margin:0 auto">
      <div class="card"><h2>Tài khoản</h2>
        <p><b>${esc(S.user.name)}</b><br><span class="muted">${esc(S.user.email)}${S.user.hasGoogle ? ' · đăng nhập bằng Google' : ''}</span></p>
        <p>Mục tiêu <b>${S.user.target ?? '—'}</b> · Ngày thi <b>${S.user.examDate ? fmtDate(S.user.examDate) : '—'}</b> <a href="#/start">Sửa</a></p>
        <hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
        <h3>Gói hiện tại</h3>
        ${isPremium() ? `<p><span class="badge pro">Gia sư AI</span> — hiệu lực đến <b>${fmtDate(S.user.premiumUntil)}</b></p>
          <p class="muted small">Gia hạn bất cứ lúc nào, thời gian mới được cộng dồn.</p><a class="btn ghost" href="#/pricing">Gia hạn</a>`
          : `<p><span class="badge">Học thử miễn phí</span></p><a class="btn" href="#/pricing">Nâng cấp Gia sư AI</a>`}
        <hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
        <button class="btn ghost" id="logout">Đăng xuất</button>
      </div></div>`;
    $('#logout').onclick = async () => { await api('/api/auth', { method: 'POST', body: { action: 'logout' } }).catch(() => {}); await boot(); location.hash = '#/'; render(); };
  }

  boot().then(render).catch((e) => {
    app.innerHTML = `<div class="page center"><div class="card" style="max-width:480px;margin:0 auto"><h3>SATedu đang bảo trì</h3><p class="muted">${esc(e.message)}</p></div></div>`;
  });
})();
