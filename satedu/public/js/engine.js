// SATedu AI Engine — tính điểm, ước lượng năng lực, dự đoán điểm và lập lộ trình.
// Chạy hoàn toàn trên trình duyệt; các con số là ƯỚC TÍNH dựa trên bài làm của học sinh.

(function () {
  const DOMAINS = {
    info:  { name: 'Information & Ideas',        vi: 'Thông tin & Ý tưởng',       section: 'rw',   share: 0.26 },
    craft: { name: 'Craft & Structure',          vi: 'Từ vựng & Cấu trúc',        section: 'rw',   share: 0.28 },
    expr:  { name: 'Expression of Ideas',        vi: 'Diễn đạt ý tưởng',          section: 'rw',   share: 0.20 },
    conv:  { name: 'Standard English Conventions', vi: 'Ngữ pháp & Dấu câu',      section: 'rw',   share: 0.26 },
    alg:   { name: 'Algebra',                    vi: 'Đại số',                    section: 'math', share: 0.35 },
    adv:   { name: 'Advanced Math',              vi: 'Toán nâng cao',             section: 'math', share: 0.35 },
    psda:  { name: 'Problem-Solving & Data Analysis', vi: 'Giải quyết vấn đề & Dữ liệu', section: 'math', share: 0.15 },
    geo:   { name: 'Geometry & Trigonometry',    vi: 'Hình học & Lượng giác',     section: 'math', share: 0.15 },
  };

  const TIPS = {
    info:  'Đọc câu hỏi trước, gạch chân luận điểm (claim) rồi tìm dữ kiện nối TRỰC TIẾP với nó. Loại đáp án quá tuyệt đối ("always", "never", "all").',
    craft: 'Với câu từ vựng, tự điền một từ của mình vào chỗ trống trước khi xem đáp án. Với câu cấu trúc, tóm tắt vai trò từng câu trong 3–4 chữ.',
    expr:  'Transition: xác định quan hệ giữa hai câu (tương phản / nhân quả / ví dụ / bổ sung) trước khi chọn. Rhetorical synthesis: đọc kỹ "goal" rồi loại mọi đáp án không phục vụ goal.',
    conv:  'Ôn 5 nhóm: hòa hợp chủ–vị, dấu câu nối mệnh đề (; , :), sở hữu cách, đại từ, bổ ngữ treo. Luôn tìm chủ ngữ chính, bỏ qua cụm giới từ.',
    alg:   'Thành thạo phương trình/bất phương trình bậc nhất, hệ phương trình và đọc hệ số góc. Dùng Desmos để kiểm tra nghiệm khi có thể.',
    adv:   'Luyện phân tích nhân tử, dạng đỉnh của parabol, biệt thức Δ và hàm mũ (tăng/giảm theo %). Nhớ: một nghiệm ⇔ Δ = 0.',
    psda:  'Ôn phần trăm (tăng/giảm liên tiếp), tỉ lệ, đổi đơn vị, trung bình/trung vị và xác suất. Viết rõ đơn vị khi tính.',
    geo:   'Thuộc công thức (đã cho trong bảng tham khảo), Pythagore, SOH-CAH-TOA, phương trình đường tròn và độ dài cung = (góc/360)·2πr.',
  };

  const qById = () => {
    const m = {};
    (window.QUESTIONS || []).forEach((q) => (m[q.id] = q));
    return m;
  };

  const round10 = (x) => Math.round(x / 10) * 10;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // Điểm thang 200–800 cho 1 phần thi từ tỷ lệ đúng có trọng số độ khó.
  function scaleSection(p) {
    return clamp(round10(200 + 600 * Math.pow(clamp(p, 0, 1), 0.92)), 200, 800);
  }

  function isCorrect(q, given) {
    if (given === null || given === undefined || given === '') return false;
    if (q.type === 'spr') {
      const s = String(given).trim().replace(',', '.');
      let v;
      if (/^-?\d+\/\d+$/.test(s)) { const [a, b] = s.split('/'); v = Number(a) / Number(b); }
      else v = Number(s);
      return Number.isFinite(v) && Math.abs(v - q.answer) < 1e-6;
    }
    return Number(given) === q.answer;
  }

  // Chấm một lượt làm bài. answers: [{qid, given, time}]
  function scoreAttempt(answers) {
    const Q = qById();
    const acc = { rw: { got: 0, max: 0, n: 0, c: 0 }, math: { got: 0, max: 0, n: 0, c: 0 } };
    answers.forEach((a) => {
      const q = Q[a.qid]; if (!q) return;
      const w = 1 + 0.25 * (q.diff - 1);
      const s = acc[q.section];
      s.max += w; s.n += 1;
      if (a.correct) { s.got += w; s.c += 1; }
    });
    const out = {};
    ['rw', 'math'].forEach((k) => {
      out[k] = acc[k].n ? scaleSection(acc[k].got / acc[k].max) : null;
      out[k + 'Correct'] = acc[k].c; out[k + 'Total'] = acc[k].n;
    });
    out.total = out.rw !== null && out.math !== null ? out.rw + out.math : null;
    return out;
  }

  function allAnswers(state) {
    const list = [];
    (state.attempts || []).forEach((at) => at.answers.forEach((a) => list.push({ ...a, date: at.date })));
    return list;
  }

  // Ước lượng mức thành thạo (0–1) mỗi domain:
  // trung bình có trọng số, prior từ điểm đầu vào, câu gần đây và đúng câu khó/sai câu dễ được tính nặng hơn.
  function mastery(state) {
    const Q = qById();
    const base = baseline(state);
    const answers = allAnswers(state);
    const now = Date.now();
    const res = {};
    Object.keys(DOMAINS).forEach((d) => {
      const sec = DOMAINS[d].section;
      const p0 = clamp((base[sec] - 200) / 600, 0.05, 0.95);
      let num = 2 * p0, den = 2, n = 0, c = 0, time = 0;
      answers.forEach((a) => {
        const q = Q[a.qid]; if (!q || q.domain !== d) return;
        const ageDays = (now - a.date) / 864e5;
        const decay = Math.pow(0.5, ageDays / 30); // bán rã 30 ngày
        const w = (a.correct ? 1 + 0.3 * (q.diff - 1) : 1 + 0.3 * (3 - q.diff)) * decay;
        num += (a.correct ? 1 : 0) * w; den += w; n += 1; if (a.correct) c += 1; time += a.time || 0;
      });
      res[d] = { m: num / den, n, c, avgTime: n ? time / n : 0 };
    });
    return res;
  }

  function baseline(state) {
    const b = Number(state.user && state.user.baseline) || 1000;
    const half = clamp(b, 400, 1600) / 2;
    return { rw: half, math: half };
  }

  // Dự đoán điểm SAT hiện tại + khoảng tin cậy.
  function predict(state) {
    const M = mastery(state);
    const out = { n: 0 };
    ['rw', 'math'].forEach((sec) => {
      let p = 0;
      Object.keys(DOMAINS).filter((d) => DOMAINS[d].section === sec).forEach((d) => {
        p += DOMAINS[d].share * M[d].m; out.n += M[d].n;
      });
      out[sec] = scaleSection(p);
    });
    out.total = out.rw + out.math;
    const band = round10(clamp(160 / Math.sqrt(1 + out.n / 4), 30, 160));
    out.low = clamp(out.total - band, 400, 1600);
    out.high = clamp(out.total + band, 400, 1600);
    out.mastery = M;
    return out;
  }

  // Lịch sử điểm theo từng đề thi (cho biểu đồ).
  function history(state) {
    return (state.attempts || []).filter((a) => a.scores && a.scores.total !== null)
      .map((a) => ({ date: a.date, total: a.scores.total, rw: a.scores.rw, math: a.scores.math, name: a.name }));
  }

  function streak(state) {
    const days = new Set((state.attempts || []).map((a) => new Date(a.date).toDateString()));
    let s = 0; const d = new Date();
    if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
    while (days.has(d.toDateString())) { s++; d.setDate(d.getDate() - 1); }
    return s;
  }

  // Lập lộ trình học cá nhân hóa.
  function roadmap(state) {
    const pred = predict(state);
    const target = Number(state.user && state.user.target) || 1400;
    const examDate = state.user && state.user.examDate ? new Date(state.user.examDate) : new Date(Date.now() + 90 * 864e5);
    const daysLeft = Math.max(1, Math.ceil((examDate - Date.now()) / 864e5));
    const weeksLeft = Math.max(1, Math.ceil(daysLeft / 7));
    const gap = Math.max(0, target - pred.total);
    // Kinh nghiệm luyện thi: ~20 giờ luyện tập có trọng tâm cho mỗi 100 điểm (ước tính thô).
    const hoursNeeded = Math.round((gap / 100) * 20);
    const hoursPerWeek = clamp(Math.ceil(hoursNeeded / weeksLeft), 3, 25);
    const feasible = hoursNeeded / weeksLeft <= 25;

    const focus = Object.keys(DOMAINS).map((d) => {
      const m = pred.mastery[d].m;
      return { d, ...DOMAINS[d], m, need: DOMAINS[d].share * (1 - m), tip: TIPS[d] };
    }).sort((a, b) => b.need - a.need);

    const phases = [
      { name: 'Nền tảng', pct: 0.3, desc: 'Ôn kiến thức gốc ở 3 dạng yếu nhất, làm bài theo dạng không giới hạn thời gian.' },
      { name: 'Tăng tốc', pct: 0.4, desc: 'Luyện theo dạng có bấm giờ, nâng dần độ khó; xem lại 100% câu sai cùng Gia sư AI.' },
      { name: 'Thi thử', pct: 0.2, desc: 'Mỗi tuần 1–2 đề đầy đủ trong điều kiện thật; phân tích lỗi sai sau mỗi đề.' },
      { name: 'Về đích', pct: 0.1, desc: 'Ôn lỗi hay gặp, chiến lược phân bổ thời gian, giữ sức khỏe trước ngày thi.' },
    ];
    const start = state.user && state.user.createdAt ? state.user.createdAt : Date.now();
    const totalSpan = Math.max(1, examDate - start);
    const elapsed = clamp((Date.now() - start) / totalSpan, 0, 1);
    let accP = 0, current = 0;
    phases.forEach((ph, i) => {
      ph.start = new Date(start + accP * totalSpan);
      accP += ph.pct;
      ph.end = new Date(start + accP * totalSpan);
      if (elapsed >= accP - ph.pct && elapsed < accP) current = i;
    });
    if (elapsed >= 1) current = phases.length - 1;

    // Lịch tuần: phân bổ phiên học theo mức "cần cải thiện" của mỗi domain.
    const dayNames = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
    const minPerDay = Math.round((hoursPerWeek * 60) / 7 / 5) * 5;
    const pool = [];
    focus.forEach((f) => {
      const slots = Math.max(1, Math.round((f.need / focus.reduce((s, x) => s + x.need, 0)) * 10));
      for (let i = 0; i < slots; i++) pool.push(f);
    });
    let pi = 0;
    const week = dayNames.map((name, i) => {
      if (i === 6) return { name, minutes: minPerDay, tasks: ['Làm 1 đề luyện có bấm giờ', 'Xem lại câu sai cùng Gia sư AI'] };
      if (i === 5) return { name, minutes: minPerDay, tasks: ['Ôn lại toàn bộ câu sai trong tuần', 'Ghi chép lỗi vào sổ tay lỗi sai'] };
      const a = pool[pi++ % pool.length]; let b = pool[pi++ % pool.length];
      if (b.d === a.d) b = pool[pi++ % pool.length];
      return { name, minutes: minPerDay, tasks: ['Luyện dạng: ' + a.vi, 'Luyện dạng: ' + b.vi] };
    });

    return { pred, target, gap, examDate, daysLeft, weeksLeft, hoursNeeded, hoursPerWeek, feasible, focus, phases, current, week };
  }

  function insights(state) {
    const pred = predict(state);
    const M = pred.mastery;
    const out = [];
    const tested = Object.keys(M).filter((d) => M[d].n > 0);
    if (!tested.length) return ['Hãy làm Đề luyện số 1 để AI có dữ liệu phân tích năng lực của bạn.'];
    const sorted = tested.slice().sort((a, b) => M[a].m - M[b].m);
    const weak = sorted[0], strong = sorted[sorted.length - 1];
    out.push(`Điểm mạnh nhất: <b>${DOMAINS[strong].vi}</b> (${Math.round(M[strong].m * 100)}% thành thạo).`);
    out.push(`Cần ưu tiên: <b>${DOMAINS[weak].vi}</b> (${Math.round(M[weak].m * 100)}%). ${TIPS[weak]}`);
    const rwT = tested.filter((d) => DOMAINS[d].section === 'rw').map((d) => M[d].avgTime);
    const mT = tested.filter((d) => DOMAINS[d].section === 'math').map((d) => M[d].avgTime);
    const avg = (arr) => (arr.length ? arr.reduce((s, x) => s + x, 0) / arr.length : 0);
    if (avg(rwT) > 71) out.push(`Tốc độ Reading & Writing: trung bình ${Math.round(avg(rwT))}s/câu, chậm hơn mức chuẩn ~71s/câu của đề thật.`);
    if (avg(mT) > 95) out.push(`Tốc độ Math: trung bình ${Math.round(avg(mT))}s/câu, chậm hơn mức chuẩn ~95s/câu của đề thật.`);
    const h = history(state);
    if (h.length >= 2) {
      const diff = h[h.length - 1].total - h[0].total;
      out.push(diff >= 0 ? `Bạn đã tăng <b>${diff} điểm</b> kể từ đề đầu tiên. Tiếp tục giữ nhịp!` : `Điểm đề gần nhất thấp hơn đề đầu ${-diff} điểm — hãy xem lại câu sai trước khi làm đề mới.`);
    }
    return out;
  }

  window.SATEngine = { DOMAINS, TIPS, isCorrect, scoreAttempt, mastery, predict, history, streak, roadmap, insights };
})();
