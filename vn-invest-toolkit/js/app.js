/* VN Invest Toolkit — giao diện. Dữ liệu lưu trong localStorage của trình duyệt. */
{
  'use strict';
  const V = window.VNT, C = window.VNTChart;
  const VERSION = '1.0.0';
  const KEY = 'vnt.v1';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  /* ---------- định dạng ---------- */
  const nf0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const nf2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = (v) => nf0.format(Math.round(v || 0));
  const px = (v) => (v == null || !isFinite(v) ? '—' : nf2.format(v));
  const pct = (v, sign) => (v == null || !isFinite(v) ? '—' : (sign && v > 0 ? '+' : '') + nf2.format(v) + '%');
  const short = (v) => {
    const a = Math.abs(v), s = v < 0 ? '-' : '';
    if (a >= 1e9) return s + nf2.format(a / 1e9) + ' tỷ';
    if (a >= 1e6) return s + new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(a / 1e6) + ' tr';
    return s + nf0.format(a);
  };
  const signed = (v, f) => (v > 0 ? '+' : '') + (f || short)(v);
  const cls = (v) => (v > 0 ? 'up' : v < 0 ? 'down' : 'ref');
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const dmy = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '');
  const dm = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(2, 4) : '');
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const TYPE_LABEL = { BUY: 'Mua', SELL: 'Bán', DIVIDEND: 'Cổ tức', DEPOSIT: 'Nạp tiền', WITHDRAW: 'Rút tiền' };

  /* ---------- dữ liệu mẫu ---------- */
  function demoState() {
    let seq = 0;
    const t = (date, type, symbol, qty, price, tag, note, amount) => ({ id: uid(), seq: seq++, date, type, symbol, exchange: 'HOSE', qty, price, tag, note, amount });
    return {
      demo: true,
      settings: Object.assign({}, V.DEFAULT_SETTINGS, { initialCapital: 300000000 }),
      trades: [
        t('2026-08-05', 'BUY', 'FPT', 1000, 41.2, 'Tích lũy nền', 'Nền giá 3 tháng, KQKD quý tăng trưởng'),
        t('2026-08-12', 'BUY', 'HPG', 3000, 24.5, 'Phá đỉnh', 'Vượt đỉnh với khối lượng lớn'),
        t('2026-09-02', 'BUY', 'MBB', 4000, 16.8, 'Phá đỉnh', 'Ngân hàng dẫn sóng'),
        t('2026-09-20', 'SELL', 'MBB', 2000, 18.9, 'Phá đỉnh', 'Chốt một nửa khi lãi 12%'),
        t('2026-09-25', 'BUY', 'ACB', 2000, 21.4, 'Bắt đáy', 'Mua vì thấy giảm nhiều — không có tín hiệu'),
        t('2026-10-14', 'SELL', 'ACB', 2000, 20.3, 'Bắt đáy', 'Cắt lỗ đúng kế hoạch'),
        t('2026-10-20', 'BUY', 'MWG', 1000, 63.5, 'Tích lũy nền', ''),
        t('2026-10-28', 'DIVIDEND', 'FPT', 0, 0, '', 'Cổ tức tiền mặt 1.000đ/cp', 1000000),
        t('2026-11-05', 'BUY', 'SSB', 3000, 14.2, 'Phá đỉnh', ''),
        t('2026-11-18', 'SELL', 'SSB', 3000, 15.6, 'Phá đỉnh', 'Đạt mục tiêu'),
        t('2026-11-25', 'BUY', 'GAS', 500, 74.0, 'Bắt đáy', 'Giá dầu hồi phục'),
        t('2026-12-03', 'BUY', 'FPT', 500, 45.8, 'Tích lũy nền', 'Mua thêm khi khối ngoại mua ròng')
      ],
      prices: { FPT: 46.8, HPG: 20.0, MBB: 18.5, MWG: 69.1, GAS: 72.0, ACB: 20.1, SSB: 15.45, MCH: 133.0, SHB: 10.2 },
      priceDate: '2026-12-04',
      levels: { FPT: { stop: 42, target: 52 }, HPG: { stop: 22, target: 30 }, MBB: { stop: 17, target: 21 }, MWG: { stop: 60, target: 75 }, GAS: { stop: 68, target: 82 } },
      watch: [
        { id: uid(), symbol: 'MCH', exchange: 'UPCOM', below: 125, above: 140, note: 'Chờ chỉnh về vùng 125' },
        { id: uid(), symbol: 'ACB', exchange: 'HOSE', below: 19.5, above: 0, note: 'Mua lại nếu về hỗ trợ' },
        { id: uid(), symbol: 'SHB', exchange: 'HOSE', below: 0, above: 11, note: 'Báo khi vượt 11' }
      ],
      seq: seq
    };
  }
  const emptyState = () => ({ demo: false, settings: Object.assign({}, V.DEFAULT_SETTINGS), trades: [], prices: {}, levels: {}, watch: [], seq: 0, priceDate: '' });

  /* ---------- lưu trữ ---------- */
  let S;
  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) { S = normalize(JSON.parse(raw)); return; } } catch (e) { /* không có localStorage */ }
    S = demoState();
  }
  function normalize(o) {
    const e = emptyState();
    if (!o || typeof o !== 'object') throw new Error('Dữ liệu không hợp lệ');
    return {
      demo: !!o.demo, settings: V.settings(o.settings), trades: Array.isArray(o.trades) ? o.trades : [],
      prices: o.prices && typeof o.prices === 'object' ? o.prices : {}, levels: o.levels && typeof o.levels === 'object' ? o.levels : {},
      watch: Array.isArray(o.watch) ? o.watch : [], seq: Number(o.seq) || (Array.isArray(o.trades) ? o.trades.length : 0), priceDate: o.priceDate || e.priceDate
    };
  }
  let saveWarned = false;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { if (!saveWarned) { toast('Trình duyệt không cho lưu — hãy dùng “Tải file sao lưu”'); saveWarned = true; } }
  }
  function commit() { save(); renderAll(); }

  /* ---------- tiện ích UI ---------- */
  let toastT;
  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
  function confirmBox(title, msg) {
    return new Promise((res) => {
      const d = $('confirmDlg'); $('confirmTitle').textContent = title; $('confirmMsg').textContent = msg;
      d.returnValue = ''; d.showModal();
      d.addEventListener('close', () => res(d.returnValue === 'yes'), { once: true });
    });
  }
  const fig = (label, value, sub, extra) => `<div class="fig1 ${extra || ''}"><small>${label}</small><strong>${value}</strong>${sub ? `<em>${sub}</em>` : ''}</div>`;
  function download(name, text, type) {
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: type || 'application/json' }));
      a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) { toast('Không tải được file ở đây — dùng “Sao chép dữ liệu”'); }
  }
  async function copy(text, okMsg) {
    try { await navigator.clipboard.writeText(text); toast(okMsg || 'Đã sao chép'); } catch (e) { toast('Trình duyệt chặn sao chép'); }
  }

  /* ---------- tính toán chung ---------- */
  function compute() {
    const pf = V.buildPortfolio(S.trades, S.settings, today());
    const val = V.valuePortfolio(pf, S.prices, S.levels);
    const st = V.journalStats(pf.closed, S.settings.initialCapital);
    return { pf, val, st };
  }

  /* ---------- TỔNG QUAN ---------- */
  function renderOverview(D) {
    const { pf, val, st } = D;
    $('ovTitle').textContent = 'Tài sản ròng ' + short(val.nav) + ' đ';
    $('ovSub').textContent = (val.totalPnl >= 0 ? 'Lãi ' : 'Lỗ ') + short(Math.abs(val.totalPnl)) + ' đ (' + pct(val.totalPnlPct, true) + ') so với vốn đã nạp ' + short(pf.invested) + ' đ' + (S.priceDate ? ' · giá cập nhật ' + dmy(S.priceDate) : '');
    $('ovFigs').innerHTML = [
      fig('Tài sản ròng (NAV)', money(val.nav), `<span class="${cls(val.totalPnl)}">${signed(val.totalPnl)} · ${pct(val.totalPnlPct, true)}</span>`, 'big'),
      fig('Lãi/lỗ chưa chốt', `<span class="${cls(val.unrealized)}">${signed(val.unrealized)}</span>`, val.cost ? pct(val.unrealized / val.cost * 100, true) + ' trên giá vốn' : ''),
      fig('Lãi/lỗ đã chốt', `<span class="${cls(pf.realized)}">${signed(pf.realized)}</span>`, st.n + ' lệnh bán · thắng ' + pct(st.winRate)),
      fig('Cổ tức đã nhận', short(pf.dividends), ''),
      fig('Tiền mặt', short(val.cash), pct(val.cashPct) + ' tài sản'),
      fig('Phí + thuế đã trả', short(pf.feesPaid + pf.taxPaid), pf.invested ? pct((pf.feesPaid + pf.taxPaid) / pf.invested * 100) + ' vốn' : '')
    ].join('');

    const dates = ['Vốn'].concat(pf.closed.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).map((c) => c.date));
    C.line($('ovChart'), {
      title: 'Đường vốn đã chốt', x: dates, xFormat: (d) => (d === 'Vốn' ? 'Bắt đầu' : dm(d)),
      series: [{ data: st.equity, color: 'var(--accent)', width: 2.2, fill: true, label: 'Vốn đã chốt' }],
      baseline: S.settings.initialCapital, yFormat: short, endLabels: true
    });

    const rows = val.rows.map((r) => ({ k: r.symbol, w: r.weight, v: r.value, c: r.unrealized }));
    rows.push({ k: 'Tiền', w: val.cashPct, v: val.cash, cash: true });
    $('ovAlloc').innerHTML = rows.length > 1 || val.cash ? rows.map((r) => `<div class="row"><b>${esc(r.k)}</b><div class="track"><div class="fill${r.cash ? ' cash' : ''}" style="width:${Math.max(0, Math.min(100, r.w)).toFixed(1)}%"></div></div><span class="num">${pct(r.w)}</span></div>`).join('') : '<div class="empty">Chưa có tài sản</div>';

    const al = [];
    val.rows.forEach((r) => {
      if (r.status === 'stop') al.push(['bad', `<b>${esc(r.symbol)}</b> ${px(r.price)} đã chạm cắt lỗ ${px(r.stop)} — làm đúng kế hoạch, đừng hy vọng.`]);
      if (r.status === 'target') al.push(['', `<b>${esc(r.symbol)}</b> ${px(r.price)} đã đạt mục tiêu ${px(r.target)} — cân nhắc chốt lời hoặc nâng cắt lỗ.`]);
      if (!r.stop) al.push(['', `<b>${esc(r.symbol)}</b> chưa đặt giá cắt lỗ.`]);
      if (r.weight > S.settings.maxPositionPct) al.push(['', `<b>${esc(r.symbol)}</b> chiếm ${pct(r.weight)} tài sản, vượt giới hạn ${S.settings.maxPositionPct}%.`]);
      if (!r.hasPrice) al.push(['', `<b>${esc(r.symbol)}</b> chưa có giá thị trường — đang tạm tính bằng giá vốn.`]);
    });
    S.watch.forEach((w) => {
      const p = Number(S.prices[w.symbol]);
      if (!(p > 0)) return;
      if (w.below && p <= w.below) al.push(['', `Theo dõi <b>${esc(w.symbol)}</b> ${px(p)} ≤ ${px(w.below)}${w.note ? ' — ' + esc(w.note) : ''}`]);
      if (w.above && p >= w.above) al.push(['', `Theo dõi <b>${esc(w.symbol)}</b> ${px(p)} ≥ ${px(w.above)}${w.note ? ' — ' + esc(w.note) : ''}`]);
    });
    if (val.cash < 0) al.push(['bad', 'Tiền mặt âm — kiểm tra lại vốn ban đầu (Cài đặt) hoặc ghi lệnh nạp tiền.']);
    pf.errors.forEach((e) => al.push(['bad', `Lệnh ${dmy(e.trade.date)} ${esc(e.trade.symbol)}: ${esc(e.msg)}`]));
    if (st.maxLossStreak >= 3) al.push(['', `Bạn từng thua ${st.maxLossStreak} lệnh liên tiếp — sau 3 lệnh thua, hãy giảm khối lượng và xem lại nhật ký.`]);
    $('ovAlerts').innerHTML = al.length ? al.map(([c, h]) => `<li class="${c}">${h}</li>`).join('') : '<li>Không có cảnh báo nào.</li>';
  }

  /* ---------- DANH MỤC ---------- */
  function renderPortfolio(D) {
    const { val } = D;
    $('pfFigs').innerHTML = [
      fig('Giá trị cổ phiếu', money(val.marketValue), short(val.cost) + ' giá vốn'),
      fig('Lãi/lỗ chưa chốt', `<span class="${cls(val.unrealized)}">${signed(val.unrealized)}</span>`, val.cost ? pct(val.unrealized / val.cost * 100, true) : ''),
      fig('Số mã', String(val.rows.length), ''),
      fig('Rủi ro nếu chạm hết cắt lỗ', (() => { let r = 0, miss = 0; val.rows.forEach((x) => { if (x.stop) r += Math.max(0, (x.price - x.stop) * x.qty * 1000); else miss++; }); return '<span class="down">-' + short(r) + '</span>' + (miss ? ` <em class="mute">(${miss} mã chưa đặt)</em>` : ''); })(), val.nav ? 'tính từ giá hiện tại' : '')
    ].join('');
    if (!val.rows.length) { $('pfTable').innerHTML = '<tbody><tr><td><div class="empty">Chưa có cổ phiếu. Ghi lệnh mua ở mục Nhật ký lệnh.</div></td></tr></tbody>'; $('pfNote').textContent = ''; }
    else {
      $('pfTable').innerHTML = `<thead><tr><th>Mã</th><th class="n">KL</th><th class="n">Bán được</th><th class="n">Giá vốn</th><th class="n">Giá TT</th><th class="n">Giá trị</th><th class="n">Lãi/lỗ</th><th class="n">%</th><th class="n">Tỷ trọng</th><th class="n">Cắt lỗ</th><th class="n">Chốt lời</th><th></th></tr></thead><tbody>` +
        val.rows.map((r) => `<tr>
          <td class="sym">${esc(r.symbol)} <span class="mute" style="font-weight:400;font-size:12px">${esc(r.exchange)}</span></td>
          <td class="n">${money(r.qty)}</td>
          <td class="n${r.sellable < r.qty ? ' ref' : ''}">${money(r.sellable)}</td>
          <td class="n">${px(r.avgPrice)}</td>
          <td class="n"><input class="num" style="width:6.5em;min-height:36px;padding:4px 6px" type="number" step="0.01" min="0" data-px="${esc(r.symbol)}" value="${r.hasPrice ? r.price : ''}" aria-label="Giá thị trường ${esc(r.symbol)}"></td>
          <td class="n">${money(r.value)}</td>
          <td class="n ${cls(r.unrealized)}">${signed(r.unrealized, money)}</td>
          <td class="n ${cls(r.unrealized)}">${pct(r.unrealizedPct, true)}</td>
          <td class="n">${pct(r.weight)}</td>
          <td class="n"><input class="num" style="width:6em;min-height:36px;padding:4px 6px" type="number" step="0.01" min="0" data-lv="stop" data-sym="${esc(r.symbol)}" value="${r.stop || ''}" aria-label="Cắt lỗ ${esc(r.symbol)}"></td>
          <td class="n"><input class="num" style="width:6em;min-height:36px;padding:4px 6px" type="number" step="0.01" min="0" data-lv="target" data-sym="${esc(r.symbol)}" value="${r.target || ''}" aria-label="Chốt lời ${esc(r.symbol)}"></td>
          <td>${r.status === 'stop' ? '<span class="pill stop">Chạm cắt lỗ</span>' : r.status === 'target' ? '<span class="pill target">Đạt mục tiêu</span>' : ''}</td>
        </tr>`).join('') + '</tbody>';
      $('pfNote').textContent = 'Cột “Bán được”: cổ phiếu đã về tài khoản theo T+' + S.settings.settlementDays + ' (tính theo ngày làm việc, chưa trừ ngày lễ).';
    }
    renderWatch();
  }
  function renderWatch() {
    if (!S.watch.length) { $('wlTable').innerHTML = '<tbody><tr><td><div class="empty">Chưa theo dõi mã nào.</div></td></tr></tbody>'; return; }
    $('wlTable').innerHTML = '<thead><tr><th>Mã</th><th class="n">Giá</th><th class="n">Trần / Sàn</th><th class="n">Báo khi ≤</th><th class="n">Báo khi ≥</th><th>Ghi chú</th><th></th><th></th></tr></thead><tbody>' +
      S.watch.map((w) => {
        const p = Number(S.prices[w.symbol]);
        const hit = p > 0 && ((w.below && p <= w.below) || (w.above && p >= w.above));
        const lim = p > 0 ? V.priceLimits(p, w.exchange) : null;
        return `<tr><td class="sym">${esc(w.symbol)} <span class="mute" style="font-weight:400;font-size:12px">${esc(w.exchange)}</span></td>
          <td class="n"><input class="num" style="width:6.5em;min-height:36px;padding:4px 6px" type="number" step="0.01" min="0" data-px="${esc(w.symbol)}" value="${p > 0 ? p : ''}" aria-label="Giá ${esc(w.symbol)}"></td>
          <td class="n">${lim ? `<span class="ceil">${px(lim.ceiling)}</span> / <span class="floor">${px(lim.floor)}</span>` : '—'}</td>
          <td class="n">${w.below ? px(w.below) : '—'}</td><td class="n">${w.above ? px(w.above) : '—'}</td>
          <td>${esc(w.note)}</td><td>${hit ? '<span class="pill warn">Chạm mức</span>' : ''}</td>
          <td><button class="btn x" type="button" data-delw="${esc(w.id)}" aria-label="Xoá ${esc(w.symbol)}">Xoá</button></td></tr>`;
      }).join('') + '</tbody>';
  }

  /* ---------- NHẬT KÝ ---------- */
  let trType = 'BUY', editingId = null;
  function setType(t) {
    trType = t;
    document.querySelectorAll('#trType button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === t)));
    const stock = t === 'BUY' || t === 'SELL';
    document.querySelectorAll('#trForm [data-k]').forEach((l) => {
      const k = l.dataset.k;
      l.hidden = stock ? k === 'amt' : !(k === 'amt' || (t === 'DIVIDEND' && k === 'sym'));
    });
    const b = $('trSubmit');
    b.className = 'btn ' + (t === 'BUY' ? 'buy' : t === 'SELL' ? 'sell' : 'pri');
    b.textContent = (editingId ? 'Lưu ' : 'Ghi ') + TYPE_LABEL[t].toLowerCase();
    previewTrade();
  }
  function previewTrade() {
    const q = Number($('trQty').value), p = Number($('trPx').value), sym = $('trSym').value.trim().toUpperCase();
    let msg = '';
    if ((trType === 'BUY' || trType === 'SELL') && q > 0 && p > 0) {
      const c = V.tradeCost(trType, q, p, S.settings);
      msg = `Giá trị ${money(c.value)} đ · phí ${money(c.fee)} đ` + (c.tax ? ` · thuế ${money(c.tax)} đ` : '') + ` · ${trType === 'BUY' ? 'tổng chi' : 'thực nhận'} ${money(c.net)} đ`;
      if (q % 100) msg += ' · Lưu ý: khối lượng lô chẵn là bội số của 100';
      const ex = $('trEx').value;
      if (Math.abs(V.roundToTick(p, ex) - p) > 1e-9) msg += ` · Giá sai bước giá (gợi ý ${px(V.roundToTick(p, ex))})`;
      if (trType === 'SELL' && sym) {
        const h = V.buildPortfolio(S.trades.filter((t) => t.id !== editingId), S.settings, $('trDate').value || today()).holdings.find((x) => x.symbol === sym);
        if (!h) msg += ` · Bạn không nắm giữ ${sym}`;
        else {
          msg += ` · Đang có ${money(h.qty)} cp (giá vốn ${px(h.avgPrice)}) → lãi/lỗ ước tính ${signed(Math.round(c.net - h.avgPrice * 1000 * q), money)} đ`;
          if (q > h.sellable) msg += ` · Chỉ ${money(h.sellable)} cp đã về tài khoản`;
        }
      }
    }
    $('trPreview').textContent = msg;
  }
  function renderJournal(D) {
    const { pf, st } = D;
    const pf2 = (v) => (v === Infinity ? '∞' : nf2.format(v));
    $('jnFigs').innerHTML = [
      fig('Lệnh đã đóng', String(st.n), `${st.wins} thắng · ${st.losses} thua`),
      fig('Tỷ lệ thắng', pct(st.winRate), ''),
      fig('Lãi TB / Lỗ TB', `<span class="up">${pct(st.avgWinPct, true)}</span> / <span class="down">${pct(st.avgLossPct)}</span>`, st.avgLoss ? 'tỷ lệ ' + nf2.format(st.avgWin / st.avgLoss) + ' lần' : ''),
      fig('Hệ số lợi nhuận', pf2(st.profitFactor), 'tổng lãi ÷ tổng lỗ; > 1,5 là tốt'),
      fig('Kỳ vọng mỗi lệnh', `<span class="${cls(st.expectancy)}">${signed(st.expectancy)}</span>`, 'TB nắm giữ ' + nf0.format(st.avgHoldDays) + ' ngày'),
      fig('Sụt giảm lớn nhất', `<span class="down">${pct(-st.maxDrawdownPct)}</span>`, 'chuỗi thua dài nhất: ' + st.maxLossStreak)
    ].join('');
    const groupT = (arr, key, head) => arr.length ? `<thead><tr><th>${head}</th><th class="n">Lệnh</th><th class="n">Thắng</th><th class="n">Lãi/lỗ</th></tr></thead><tbody>` +
      arr.map((g) => `<tr><td>${key === 'tag' ? `<span class="tag">${esc(g.tag)}</span>` : `<b>${esc(g.symbol)}</b>`}</td><td class="n">${g.n}</td><td class="n">${pct(g.wins / g.n * 100)}</td><td class="n ${cls(g.pnl)}">${signed(g.pnl, money)}</td></tr>`).join('') + '</tbody>'
      : '<tbody><tr><td><div class="empty">Chưa có lệnh bán nào</div></td></tr></tbody>';
    $('jnTag').innerHTML = groupT(st.byTag, 'tag', 'Nhãn');
    $('jnSym').innerHTML = groupT(st.bySymbol, 'symbol', 'Mã');

    const tags = [...new Set(S.trades.map((t) => t.tag).filter(Boolean))];
    $('tagList').innerHTML = tags.map((t) => `<option value="${esc(t)}">`).join('');

    const q = $('trSearch').value.trim().toLowerCase();
    const closedBy = {}; pf.closed.forEach((c) => { if (c.id) closedBy[c.id] = c; });
    const errBy = {}; pf.errors.forEach((e) => { errBy[e.trade.id] = e.msg; });
    const list = S.trades.slice().sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : (b.seq || 0) - (a.seq || 0)))
      .filter((t) => !q || [t.symbol, t.tag, t.note, TYPE_LABEL[t.type]].join(' ').toLowerCase().includes(q));
    $('trTable').innerHTML = list.length ? '<thead><tr><th>Ngày</th><th>Loại</th><th>Mã</th><th class="n">KL</th><th class="n">Giá</th><th class="n">Giá trị / Số tiền</th><th class="n">Lãi/lỗ chốt</th><th>Nhãn</th><th>Ghi chú</th><th></th></tr></thead><tbody>' +
      list.map((t) => {
        const stock = t.type === 'BUY' || t.type === 'SELL';
        const c = closedBy[t.id];
        return `<tr><td style="white-space:nowrap">${dmy(t.date)}</td>
          <td class="${t.type === 'BUY' ? 'up' : t.type === 'SELL' ? 'down' : 'ref'}" style="font-weight:600">${TYPE_LABEL[t.type] || esc(t.type)}</td>
          <td class="sym">${esc(t.symbol || '')}</td>
          <td class="n">${stock ? money(t.qty) : ''}</td><td class="n">${stock ? px(t.price) : ''}</td>
          <td class="n">${stock ? money(t.qty * t.price * 1000) : money(t.amount)}</td>
          <td class="n ${c ? cls(c.pnl) : ''}">${c ? signed(c.pnl, money) + ' (' + pct(c.pnlPct, true) + ')' : ''}</td>
          <td>${t.tag ? `<span class="tag">${esc(t.tag)}</span>` : ''}</td>
          <td>${esc(t.note || '')}${errBy[t.id] ? ` <span class="pill stop">${esc(errBy[t.id])}</span>` : ''}</td>
          <td style="white-space:nowrap"><button class="btn x" type="button" data-edit="${esc(t.id)}">Sửa</button><button class="btn x" type="button" data-del="${esc(t.id)}">Xoá</button></td></tr>`;
      }).join('') + '</tbody>'
      : '<tbody><tr><td><div class="empty">' + (q ? 'Không có giao dịch khớp bộ lọc' : 'Chưa có giao dịch. Ghi lệnh đầu tiên ở form phía trên.') + '</div></td></tr></tbody>';
  }
  function resetTradeForm() {
    editingId = null; $('trEditing').hidden = true;
    ['trSym', 'trQty', 'trPx', 'trAmt', 'trNote'].forEach((id) => { $(id).value = ''; });
    $('trDate').value = today();
    setType(trType);
  }

  /* ---------- KHỐI LƯỢNG ---------- */
  let psTouched = false;
  function renderSizing(D) {
    if (!psTouched) {
      $('psCap').value = Math.max(0, Math.round(D.val.nav));
      $('psRisk').value = S.settings.riskPct; $('psMax').value = S.settings.maxPositionPct;
      if (!$('psEntry').value) { $('psSym').value = 'FPT'; $('psRef').value = 45.6; $('psEntry').value = 46.8; $('psStop').value = 44.2; $('psTarget').value = 52.5; }
    }
    const inp = {
      capital: $('psCap').value, riskPct: $('psRisk').value, maxPositionPct: $('psMax').value, exchange: $('psEx').value,
      ref: $('psRef').value, entry: $('psEntry').value, stop: $('psStop').value, target: $('psTarget').value
    };
    const ref = Number(inp.ref);
    if (ref > 0) { const l = V.priceLimits(ref, inp.exchange); $('psLimits').innerHTML = `Hôm nay: trần <b class="ceil">${px(l.ceiling)}</b> · tham chiếu <b class="ref">${px(ref)}</b> · sàn <b class="floor">${px(l.floor)}</b> · bước giá ${V.tickSize(Number(inp.entry) || ref, inp.exchange)} · biên độ ±${Math.round(l.band * 100)}%`; }
    else $('psLimits').textContent = 'Nhập giá tham chiếu để kiểm tra trần/sàn.';
    const r = V.positionSize(inp, S.settings);
    const sym = $('psSym').value.trim().toUpperCase();
    if (!r.ok && r.qty == null) { $('psOut').innerHTML = '<div class="empty">' + r.warnings.map(esc).join('<br>') + '</div>'; return; }
    const entry = Number(inp.entry), stop = Number(inp.stop), target = Number(inp.target);
    $('psOut').innerHTML = `
      <small class="mute">Khối lượng nên mua${sym ? ' ' + esc(sym) : ''}</small>
      <div class="result">${money(r.qty)} <span style="font-size:.4em;font-weight:600">cổ phiếu</span></div>
      <p class="mute" style="margin:6px 0 14px">${money(r.totalCost)} đ (${pct(r.positionPct)} vốn) · giới hạn bởi ${r.limitedBy === 'risk' ? 'mức rủi ro' : r.limitedBy === 'cap' ? 'tỷ trọng tối đa' : 'tiền mặt'}</p>
      <div class="ladder">
        ${target > entry ? `<div><span class="up">Mục tiêu</span><b class="num">${px(target)}</b><span class="num up">+${money(r.profitAtTarget)} đ</span></div>` : ''}
        <div><span>Giá mua</span><b class="num">${px(entry)}</b><span class="num mute">${money(r.value)} đ</span></div>
        <div><span class="down">Cắt lỗ</span><b class="num">${px(stop)} <span class="mute" style="font-size:13px;font-weight:400">(-${nf2.format(r.stopPct)}%)</span></b><span class="num down">-${money(r.lossAtStop)} đ</span></div>
      </div>
      <div class="figs" style="margin:14px 0 0">
        ${fig('Mất tối đa', pct(r.lossAtStopPct), 'ngân sách ' + short(r.riskBudget))}
        ${r.rr ? fig('Lời : Lỗ', '1 : ' + nf2.format(r.rr), 'cần thắng > ' + nf0.format(r.breakevenWinRate) + '% lệnh') : ''}
      </div>
      <ul class="warns">${r.warnings.map((w) => `<li class="${/bước giá|biên độ|quá nhỏ/.test(w) ? 'bad' : ''}">${esc(w)}</li>`).join('')}</ul>
      <div class="acts" style="margin-top:14px">
        <button class="btn buy" type="button" id="psToJournal" ${r.qty > 0 && sym ? '' : 'disabled'}>Ghi lệnh mua vào nhật ký</button>
        <button class="btn" type="button" id="psToLevels" ${sym ? '' : 'disabled'}>Lưu cắt lỗ/chốt lời cho ${esc(sym || 'mã')}</button>
      </div>`;
    $('psToJournal').onclick = () => {
      location.hash = 'nhat-ky'; resetTradeForm(); setType('BUY');
      $('trSym').value = sym; $('trEx').value = inp.exchange; $('trQty').value = r.qty; $('trPx').value = entry;
      $('trNote').value = `Cắt lỗ ${px(stop)}${target ? ', mục tiêu ' + px(target) : ''}, rủi ro ${inp.riskPct}% vốn`;
      previewTrade(); $('trTag').focus();
    };
    $('psToLevels').onclick = () => { S.levels[sym] = { stop: stop || null, target: target || null }; commit(); toast('Đã lưu mức cắt lỗ/chốt lời cho ' + sym); };
  }

  /* ---------- BACKTEST ---------- */
  let bars = null, barsName = 'DEMO';
  function fillStrategies() {
    $('btStrat').innerHTML = Object.keys(V.STRATEGIES).map((k) => `<option value="${k}">${esc(V.STRATEGIES[k].name)}</option>`).join('');
    renderParams();
  }
  function renderParams() {
    const s = V.STRATEGIES[$('btStrat').value];
    $('btParams').innerHTML = s.params.map((p) => `<label>${esc(p.label)}<input type="number" min="1" step="1" data-param="${p.key}" value="${p.def}"></label>`).join('');
  }
  function btInputs() {
    const params = {}; document.querySelectorAll('[data-param]').forEach((i) => { params[i.dataset.param] = Number(i.value); });
    return {
      key: $('btStrat').value, params,
      opts: { capital: Number($('btCap').value), positionPct: Number($('btPos').value), stopLossPct: Number($('btSL').value), takeProfitPct: Number($('btTP').value), minHold: Number($('btHold').value), exchange: $('btEx').value }
    };
  }
  function runBacktest() {
    if ($('btSrc').value === 'demo' || !bars) { if ($('btSrc').value === 'demo') { bars = V.demoBars(11, 750, 30); barsName = 'DEMO'; } }
    if (!bars) { $('btInfo').textContent = 'Chọn file CSV giá lịch sử để chạy.'; return; }
    const I = btInputs();
    let r;
    try { r = V.backtest(bars, I.key, I.params, I.opts, S.settings); } catch (e) { $('btInfo').textContent = e.message; return; }
    const s = r.stats, sym = $('btSym').value.trim().toUpperCase() || barsName;
    $('btInfo').textContent = `${bars.length} phiên từ ${dmy(bars[0].date)} đến ${dmy(bars[bars.length - 1].date)}` + ($('btSrc').value === 'demo' ? ' · dữ liệu giả lập, chỉ để thử công cụ' : '') + ' · ' + V.STRATEGIES[I.key].desc;
    const beat = s.totalReturn - s.bhReturn;
    $('btTitle').textContent = `${V.STRATEGIES[I.key].name} trên ${sym}: ${pct(s.totalReturn, true)}, ${beat >= 0 ? 'hơn' : 'kém'} mua & giữ ${nf2.format(Math.abs(beat))} điểm %`;
    const pf2 = (v) => (v === Infinity ? '∞' : nf2.format(v));
    $('btFigs').innerHTML = [
      fig('Lợi nhuận chiến lược', `<span class="${cls(s.totalReturn)}">${pct(s.totalReturn, true)}</span>`, s.cagr != null ? 'mỗi năm ' + pct(s.cagr, true) : '', 'big'),
      fig('Mua & giữ', `<span class="${cls(s.bhReturn)}">${pct(s.bhReturn, true)}</span>`, 'sụt giảm tối đa ' + pct(-s.bhMaxDrawdown)),
      fig('Sụt giảm tối đa', `<span class="down">${pct(-s.maxDrawdown)}</span>`, 'thời gian cầm cổ phiếu ' + pct(s.exposure)),
      fig('Số lệnh', String(s.trades), 'thắng ' + pct(s.winRate)),
      fig('Hệ số lợi nhuận', pf2(s.profitFactor), 'TB mỗi lệnh ' + pct(s.avgTrade, true))
    ].join('');
    const x = bars.map((b) => b.date);
    C.line($('btEq'), {
      title: 'Giá trị tài khoản', x, xFormat: dm, yFormat: short, endLabels: true, baseline: I.opts.capital,
      series: [{ data: r.bhEquity, color: 'var(--mute)', width: 1.2, label: 'Mua & giữ' }, { data: r.equity, color: 'var(--accent)', width: 2.2, label: 'Chiến lược' }]
    });
    const ovColors = ['var(--ceil)', 'var(--floor)'];
    const markers = [];
    r.trades.forEach((t) => { markers.push({ i: t.entryIdx, y: bars[t.entryIdx].low, type: 'buy' }); if (!t.open) markers.push({ i: t.exitIdx, y: bars[t.exitIdx].high, type: 'sell' }); });
    $('btPxTitle').textContent = `Giá ${sym} và điểm mua (▲) / bán (▼)`;
    C.line($('btPx'), {
      title: 'Giá', x, xFormat: dm, yFormat: (v) => nf2.format(v),
      series: [{ data: bars.map((b) => b.close), color: 'var(--accent)', width: 1.4, label: 'Đóng cửa' }].concat(r.overlays.map((o, i) => ({ data: o.data, color: ovColors[i % 2], width: 1.2, label: o.label }))),
      markers
    });
    const tr = r.trades.slice().reverse();
    $('btTrades').innerHTML = tr.length ? '<thead><tr><th>Mua</th><th class="n">Giá mua</th><th>Bán</th><th class="n">Giá bán</th><th class="n">KL</th><th class="n">Phiên</th><th class="n">Lãi/lỗ</th><th class="n">%</th><th>Lý do</th></tr></thead><tbody>' +
      tr.map((t) => `<tr><td>${dmy(t.entryDate)}</td><td class="n">${px(t.entryPrice)}</td><td>${t.open ? '—' : dmy(t.exitDate)}</td><td class="n">${px(t.exitPrice)}</td><td class="n">${money(t.qty)}</td><td class="n">${t.bars}</td><td class="n ${cls(t.pnl)}">${signed(t.pnl, money)}</td><td class="n ${cls(t.pnl)}">${pct(t.pnlPct, true)}</td><td>${esc(t.reason)}</td></tr>`).join('') + '</tbody>'
      : '<tbody><tr><td><div class="empty">Chiến lược không phát sinh lệnh nào với tham số này.</div></td></tr></tbody>';
  }
  function scanParams() {
    if (!bars) return;
    const I = btInputs(), strat = V.STRATEGIES[I.key];
    const grids = strat.params.map((p) => {
      const base = I.params[p.key] || p.def;
      return [...new Set([0.5, 0.75, 1, 1.5, 2].map((m) => Math.max(1, Math.round(base * m))))];
    });
    const combos = grids.reduce((acc, g, k) => acc.flatMap((c) => g.map((v) => Object.assign({}, c, { [strat.params[k].key]: v }))), [{}]);
    const res = combos.map((p) => {
      if (I.key === 'ma_cross' && p.fast >= p.slow) return null;
      if (I.key === 'rsi_rev' && p.low >= p.high) return null;
      const r = V.backtest(bars, I.key, p, I.opts, S.settings);
      return { p, s: r.stats };
    }).filter(Boolean).sort((a, b) => b.s.totalReturn - a.s.totalReturn);
    $('btScanT').innerHTML = '<thead><tr>' + strat.params.map((p) => `<th class="n">${esc(p.label)}</th>`).join('') + '<th class="n">Lợi nhuận</th><th class="n">Sụt giảm</th><th class="n">Lệnh</th><th class="n">Thắng</th><th></th></tr></thead><tbody>' +
      res.slice(0, 12).map((x, i) => `<tr>${strat.params.map((p) => `<td class="n">${x.p[p.key]}</td>`).join('')}<td class="n ${cls(x.s.totalReturn)}">${pct(x.s.totalReturn, true)}</td><td class="n down">${pct(-x.s.maxDrawdown)}</td><td class="n">${x.s.trades}</td><td class="n">${pct(x.s.winRate)}</td><td><button class="btn x" type="button" data-apply="${i}">Dùng</button></td></tr>`).join('') + '</tbody>';
    $('btScanT').onclick = (e) => {
      const b = e.target.closest('[data-apply]'); if (!b) return;
      const p = res[Number(b.dataset.apply)].p;
      document.querySelectorAll('[data-param]').forEach((i) => { i.value = p[i.dataset.param]; });
      runBacktest(); toast('Đã áp dụng bộ tham số');
    };
    toast(`Đã thử ${res.length} bộ tham số`);
  }

  /* ---------- CÀI ĐẶT ---------- */
  const ST_MAP = { stCap: 'initialCapital', stBuy: 'buyFeePct', stSell: 'sellFeePct', stTax: 'sellTaxPct', stRisk: 'riskPct', stMax: 'maxPositionPct', stT: 'settlementDays' };
  function renderSettings() {
    Object.keys(ST_MAP).forEach((id) => { if (document.activeElement !== $(id)) $(id).value = S.settings[ST_MAP[id]]; });
    $('verNote').textContent = `Phiên bản ${VERSION} · ${S.trades.length} giao dịch · ${S.watch.length} mã theo dõi`;
  }
  const backupText = () => JSON.stringify(Object.assign({ app: 'vn-invest-toolkit', version: VERSION, exportedAt: new Date().toISOString() }, S), null, 1);

  /* ---------- điều hướng ---------- */
  const VIEWS = ['tong-quan', 'danh-muc', 'nhat-ky', 'khoi-luong', 'backtest', 'cai-dat'];
  let current = 'tong-quan';
  function route() {
    const h = location.hash.slice(1);
    current = VIEWS.includes(h) ? h : 'tong-quan';
    VIEWS.forEach((v) => $('v-' + v).classList.toggle('on', v === current));
    document.querySelectorAll('.tabs a').forEach((a) => { if (a.getAttribute('href') === '#' + current) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    renderAll();
    if (current === 'backtest') runBacktest();
  }
  function renderTicker(D) {
    const cost = {}; D.val.rows.forEach((r) => { cost[r.symbol] = r.avgPrice; });
    const syms = Object.keys(S.prices).sort();
    if (!syms.length) { $('ticker').hidden = true; return; }
    $('ticker').hidden = false;
    const item = (k) => {
      const p = Number(S.prices[k]), c = cost[k];
      const ch = c ? (p - c) / c * 100 : null;
      return `<span class="tick"><b>${esc(k)}</b>${px(p)}${ch != null ? ` <span class="${cls(ch)}">${ch >= 0 ? '▲' : '▼'} ${pct(Math.abs(ch))}</span>` : ''}</span>`;
    };
    const one = syms.map(item).join('') + `<span class="tick mute">Giá ${S.priceDate ? dmy(S.priceDate) : ''} · % so với giá vốn</span>`;
    $('ticker').innerHTML = `<div class="run">${one}${one}</div>`;
  }
  function renderAll() {
    $('demoBanner').hidden = !S.demo;
    const D = compute();
    renderTicker(D);
    if (EXT) EXT.set({ vntNav: Math.round(D.val.nav), vntSettings: S.settings });
    if (current === 'tong-quan') renderOverview(D);
    if (current === 'danh-muc') renderPortfolio(D);
    if (current === 'nhat-ky') renderJournal(D);
    if (current === 'khoi-luong') renderSizing(D);
    if (current === 'cai-dat') renderSettings();
  }

  /* ---------- sự kiện ---------- */
  function bind() {
    window.addEventListener('hashchange', route);
    $('clearDemo').onclick = async () => { if (await confirmBox('Xoá dữ liệu mẫu?', 'Toàn bộ giao dịch mẫu sẽ bị xoá để bạn nhập dữ liệu thật.')) { S = emptyState(); psTouched = false; $('psEntry').value = ''; commit(); toast('Sẵn sàng — hãy nhập vốn ban đầu ở Cài đặt'); location.hash = 'cai-dat'; } };
    document.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => { const d = $(b.dataset.open); d.returnValue = ''; d.showModal(); }; });

    // cập nhật giá nhanh
    $('priceText').oninput = () => { const p = V.parsePriceList($('priceText').value); const k = Object.keys(p); $('pricePreview').textContent = k.length ? 'Đọc được: ' + k.map((s) => s + ' ' + px(p[s])).join(', ') : ''; };
    $('priceDlg').addEventListener('close', () => {
      if ($('priceDlg').returnValue !== 'ok') return;
      const p = V.parsePriceList($('priceText').value), n = Object.keys(p).length;
      if (!n) return toast('Không đọc được giá nào');
      Object.assign(S.prices, p); S.priceDate = today(); $('priceText').value = ''; $('pricePreview').textContent = '';
      commit(); toast('Đã cập nhật giá ' + n + ' mã');
    });

    // sửa giá / mức cắt lỗ trong bảng
    document.addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset.px) { const v = Number(t.value); if (v > 0) S.prices[t.dataset.px] = v; else delete S.prices[t.dataset.px]; S.priceDate = today(); commit(); }
      else if (t.dataset.lv) { const s = t.dataset.sym; S.levels[s] = S.levels[s] || {}; S.levels[s][t.dataset.lv] = Number(t.value) > 0 ? Number(t.value) : null; commit(); }
    });

    // danh sách theo dõi
    $('wlForm').onsubmit = (e) => {
      e.preventDefault();
      const sym = $('wlSym').value.trim().toUpperCase();
      if (!/^[A-Z0-9]{2,8}$/.test(sym)) return toast('Mã không hợp lệ');
      const p = Number($('wlPx').value); if (p > 0) S.prices[sym] = p;
      S.watch = S.watch.filter((w) => w.symbol !== sym);
      S.watch.push({ id: uid(), symbol: sym, exchange: $('wlEx').value, below: Number($('wlBelow').value) || 0, above: Number($('wlAbove').value) || 0, note: $('wlNote').value.trim() });
      $('wlForm').reset(); commit(); toast('Đã thêm ' + sym + ' vào theo dõi');
    };
    $('wlTable').onclick = (e) => { const b = e.target.closest('[data-delw]'); if (b) { S.watch = S.watch.filter((w) => w.id !== b.dataset.delw); commit(); } };

    // nhật ký
    document.querySelectorAll('#trType button').forEach((b) => { b.onclick = () => setType(b.dataset.v); });
    ['trQty', 'trPx', 'trSym', 'trEx', 'trDate'].forEach((id) => $(id).addEventListener('input', previewTrade));
    $('trForm').onsubmit = (e) => {
      e.preventDefault();
      const stock = trType === 'BUY' || trType === 'SELL';
      const sym = $('trSym').value.trim().toUpperCase();
      const t = { id: editingId || uid(), date: $('trDate').value || today(), type: trType, tag: $('trTag').value.trim(), note: $('trNote').value.trim() };
      if (stock) {
        if (!/^[A-Z0-9]{2,8}$/.test(sym)) return toast('Nhập mã chứng khoán');
        const q = Math.round(Number($('trQty').value)), p = Number($('trPx').value);
        if (!(q > 0) || !(p > 0)) return toast('Nhập khối lượng và giá');
        Object.assign(t, { symbol: sym, exchange: $('trEx').value, qty: q, price: p });
        if (!S.prices[sym]) S.prices[sym] = p;
      } else {
        const a = Math.round(Number($('trAmt').value));
        if (!(a > 0)) return toast('Nhập số tiền');
        if (trType === 'DIVIDEND' && !sym) return toast('Nhập mã trả cổ tức');
        Object.assign(t, { symbol: trType === 'DIVIDEND' ? sym : '', amount: a });
      }
      if (editingId) { const i = S.trades.findIndex((x) => x.id === editingId); t.seq = S.trades[i].seq; S.trades[i] = t; }
      else { t.seq = S.seq = (S.seq || 0) + 1; S.trades.push(t); }
      const wasEdit = !!editingId;
      if (S.demo) S.demo = false;
      resetTradeForm(); commit(); toast(wasEdit ? 'Đã lưu thay đổi' : 'Đã ghi ' + TYPE_LABEL[t.type].toLowerCase() + (t.symbol ? ' ' + t.symbol : ''));
    };
    $('trCancel').onclick = resetTradeForm;
    $('trSearch').oninput = () => renderJournal(compute());
    $('trTable').onclick = async (e) => {
      const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
      if (del) {
        const t = S.trades.find((x) => x.id === del.dataset.del);
        if (t && await confirmBox('Xoá giao dịch?', `${TYPE_LABEL[t.type]} ${t.symbol || ''} ngày ${dmy(t.date)}`)) { S.trades = S.trades.filter((x) => x.id !== t.id); commit(); toast('Đã xoá'); }
      } else if (ed) {
        const t = S.trades.find((x) => x.id === ed.dataset.edit); if (!t) return;
        editingId = t.id; $('trEditing').hidden = false;
        $('trDate').value = t.date; $('trSym').value = t.symbol || ''; $('trEx').value = t.exchange || 'HOSE';
        $('trQty').value = t.qty || ''; $('trPx').value = t.price || ''; $('trAmt').value = t.amount || ''; $('trTag').value = t.tag || ''; $('trNote').value = t.note || '';
        setType(t.type); $('trForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    $('exportCsv').onclick = () => {
      const q = (s) => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
      const rows = [['Ngay', 'Loai', 'Ma', 'San', 'KhoiLuong', 'Gia', 'SoTien', 'Nhan', 'GhiChu']].concat(
        S.trades.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).map((t) => [t.date, TYPE_LABEL[t.type], t.symbol, t.exchange, t.qty, t.price, t.amount, t.tag, t.note]));
      download('nhat-ky-giao-dich-' + today() + '.csv', '﻿' + rows.map((r) => r.map(q).join(',')).join('\n'), 'text/csv');
    };

    // tính khối lượng
    $('psForm').addEventListener('input', () => { psTouched = true; renderSizing(compute()); });

    // backtest
    $('btStrat').onchange = () => { renderParams(); runBacktest(); };
    $('btForm').addEventListener('input', (e) => { if (e.target.id !== 'btFile' && e.target.id !== 'btSrc' && e.target.id !== 'btStrat') runBacktest(); });
    $('btSrc').onchange = () => { $('btFileL').hidden = $('btSrc').value !== 'file'; if ($('btSrc').value === 'file') { bars = null; $('btSym').value = ''; $('btFile').click?.(); } runBacktest(); };
    $('btFile').onchange = () => {
      const f = $('btFile').files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try { bars = V.parseOHLCV(rd.result); barsName = f.name.replace(/\.[^.]+$/, '').slice(0, 12).toUpperCase(); if (!$('btSym').value) $('btSym').value = barsName; runBacktest(); toast('Đã đọc ' + bars.length + ' phiên'); }
        catch (err) { bars = null; $('btInfo').textContent = 'Lỗi đọc file: ' + err.message; }
      };
      rd.readAsText(f);
    };
    $('btPasteGo').onclick = () => {
      try { bars = V.parseOHLCV($('btPaste').value); $('btSrc').value = 'file'; $('btFileL').hidden = false; barsName = 'CSV'; runBacktest(); toast('Đã đọc ' + bars.length + ' phiên'); }
      catch (err) { $('btInfo').textContent = 'Lỗi dữ liệu: ' + err.message; }
    };
    $('btScan').onclick = scanParams;

    // cài đặt
    $('stForm').addEventListener('change', () => {
      Object.keys(ST_MAP).forEach((id) => { const v = Number($(id).value); if ($(id).value !== '' && v >= 0) S.settings[ST_MAP[id]] = v; });
      if (S.demo) S.demo = false;
      commit(); toast('Đã lưu cài đặt');
    });
    $('bkDown').onclick = () => download('vn-invest-sao-luu-' + today() + '.json', backupText());
    $('bkCopy').onclick = () => copy(backupText(), 'Đã sao chép — dán vào ghi chú hoặc email để lưu');
    $('importFile').onchange = () => { const f = $('importFile').files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { $('importText').value = rd.result; }; rd.readAsText(f); };
    $('importDlg').addEventListener('close', () => {
      if ($('importDlg').returnValue !== 'ok') return;
      try { const o = JSON.parse($('importText').value); S = normalize(o); S.demo = false; commit(); toast('Đã khôi phục ' + S.trades.length + ' giao dịch'); $('importText').value = ''; }
      catch (err) { toast('File sao lưu không hợp lệ'); }
    });
    $('loadDemo').onclick = async () => { if (await confirmBox('Nạp dữ liệu mẫu?', 'Dữ liệu hiện tại sẽ bị thay thế bằng dữ liệu mẫu.')) { S = demoState(); psTouched = false; commit(); location.hash = 'tong-quan'; } };
    $('wipe').onclick = async () => { if (await confirmBox('Xoá toàn bộ dữ liệu?', 'Không thể hoàn tác. Hãy tải file sao lưu trước.')) { S = emptyState(); psTouched = false; commit(); toast('Đã xoá toàn bộ'); } };
  }

  /* nhãn cột cho bảng dạng thẻ trên điện thoại */
  const stackObs = new MutationObserver(() => {
    document.querySelectorAll('table.stack td:not([data-l])').forEach((c) => {
      const t = c.closest('table'), head = t.tHead && t.tHead.rows[0];
      let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan;
      c.dataset.l = head && head.cells[i] ? head.cells[i].textContent : '';
    });
  });
  stackObs.observe(document.body, { childList: true, subtree: true });

  /* ---------- đồng bộ với tiện ích trình duyệt (khi chạy như extension) ---------- */
  const EXT = window.chrome && chrome.storage && chrome.storage.local ? chrome.storage.local : null;
  function pullExtPrices(o, silent) {
    const p = o.vntPrices || {}, n = Object.keys(p).length;
    if (!n) return;
    Object.assign(S.prices, p);
    if (o.vntPriceDate) S.priceDate = o.vntPriceDate;
    EXT.remove(['vntPrices']);
    commit();
    if (!silent) toast('Đã nhận giá ' + n + ' mã từ bảng giá');
  }

  /* ---------- khởi động ---------- */
  load();
  if (EXT) {
    EXT.get(['vntPrices', 'vntPriceDate'], (o) => pullExtPrices(o));
    chrome.storage.onChanged.addListener((ch) => { if (ch.vntPrices && ch.vntPrices.newValue) pullExtPrices({ vntPrices: ch.vntPrices.newValue, vntPriceDate: ch.vntPriceDate && ch.vntPriceDate.newValue }); });
  }
  fillStrategies();
  $('trDate').value = today();
  setType('BUY');
  bind();
  route();
}
