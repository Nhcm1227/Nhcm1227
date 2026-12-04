/* VN Invest Toolkit — bảng nổi gắn trên trang bảng giá (iboard.ssi.com.vn).
 * Chỉ ĐỌC những gì đang hiển thị trên màn hình của bạn; không đặt lệnh, không gửi dữ liệu đi đâu. */
(() => {
  'use strict';
  if (window.__vntPanel) return;
  window.__vntPanel = true;
  const V = window.VNT;
  const store = chrome.storage.local;
  const nf0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const nf2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  let board = {};
  let cfg = { nav: 0, settings: null };

  /* ---------- đọc bảng giá trên trang ---------- */
  const cellsOf = (els) => {
    const cells = [];
    els.forEach((row) => row.querySelectorAll('td, [role="gridcell"]').forEach((c) => cells.push(c)));
    if (cells.length && cells.every((c) => c.hasAttribute('aria-colindex'))) cells.sort((a, b) => a.getAttribute('aria-colindex') - b.getAttribute('aria-colindex'));
    return cells.map((c) => (c.innerText || c.textContent || '').trim());
  };
  // Bảng kiểu ag-grid tách cột ghim và cột thường thành các hàng riêng có cùng row-index → gộp lại.
  function rowGroups(root) {
    const groups = new Map();
    let n = 0;
    (root || document).querySelectorAll('tr, [role="row"]').forEach((r) => {
      const key = r.getAttribute('row-index') ?? r.getAttribute('aria-rowindex') ?? 'u' + n++;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    });
    return groups;
  }
  function scanPage() {
    const rows = [];
    rowGroups().forEach((els) => rows.push(cellsOf(els)));
    return V.parseBoardRows(rows);
  }
  function rowAt(target) {
    const r = target.closest && target.closest('tr, [role="row"]');
    if (!r) return null;
    const key = r.getAttribute('row-index') ?? r.getAttribute('aria-rowindex');
    const els = key != null ? [...document.querySelectorAll(`[role="row"][row-index="${CSS.escape(key)}"], [role="row"][aria-rowindex="${CSS.escape(key)}"]`)] : [r];
    const parsed = V.parseBoardRows([cellsOf(els.length ? els : [r])]);
    return Object.values(parsed)[0] || null;
  }

  /* ---------- giao diện (Shadow DOM để không đụng CSS của trang) ---------- */
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147483646';
  const sh = host.attachShadow({ mode: 'open' });
  sh.innerHTML = `<style>
    :host{all:initial}
    *{box-sizing:border-box;font-family:"Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
    .mono,.n,input{font-family:"JetBrains Mono",ui-monospace,Consolas,monospace}
    .fab{width:52px;height:52px;border-radius:14px;border:1px solid #22d3ee;background:linear-gradient(135deg,#0e2a33,#070b10);color:#22d3ee;font-weight:700;font-size:15px;cursor:pointer;box-shadow:0 0 22px rgb(34 211 238/.45)}
    .fab:hover{background:#0f3340}
    .pn{position:absolute;right:0;bottom:64px;width:360px;max-height:min(78vh,720px);overflow:auto;background:#0b1118;color:#e6edf5;border:1px solid #1d2733;border-radius:12px;box-shadow:0 0 0 1px rgb(34 211 238/.18),0 24px 60px rgb(0 0 0/.6);font-size:13px}
    .pn[hidden]{display:none}
    header{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid #1d2733;position:sticky;top:0;background:#0b1118}
    header b{font-size:14px}header b span{color:#22d3ee}
    .x{background:none;border:0;color:#8592a3;font-size:18px;cursor:pointer;width:32px;height:32px}
    section{padding:12px;border-bottom:1px solid #1d2733}
    h4{margin:0 0 8px;font-size:12px;color:#cfe9f1;display:flex;gap:7px;align-items:center}
    h4::before{content:"";width:6px;height:6px;border-radius:2px;background:#22d3ee;box-shadow:0 0 8px #22d3ee}
    .g{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}
    label{display:grid;gap:3px;font-size:11px;color:#8592a3}
    input{width:100%;font-size:13px;padding:7px 8px;border-radius:7px;border:1px solid #223040;background:#060a0f;color:#e6edf5;min-height:34px}
    input:focus{outline:none;border-color:#22d3ee;box-shadow:0 0 0 3px rgb(34 211 238/.15)}
    .btn{font-size:12px;font-weight:600;border-radius:7px;padding:8px 10px;cursor:pointer;border:1px solid #223040;background:#0f1822;color:#e6edf5}
    .btn.pri{background:#22d3ee;border-color:#22d3ee;color:#041016}
    .btn:disabled{opacity:.45;cursor:default}
    .row{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
    .big{font-size:30px;font-weight:600;color:#22d3ee;text-shadow:0 0 18px rgb(34 211 238/.35);line-height:1.1}
    .mute{color:#8592a3}.up{color:#22e07a}.down{color:#ff4d5e}.ceil{color:#d47bff}.floor{color:#38bdf8}.ref{color:#f5c542}
    table{width:100%;border-collapse:collapse;margin-top:6px}
    td,th{padding:4px 3px;border-bottom:1px solid #1d2733;text-align:right;font-size:12px}
    th{color:#6f7d8f;font-weight:500}td:first-child,th:first-child{text-align:left;font-weight:600}
    ul{margin:8px 0 0;padding:0;list-style:none;display:grid;gap:4px}
    li{padding:6px 8px;border-left:2px solid #f5c542;background:rgb(245 197 66/.07);border-radius:4px;font-size:12px}
    .hint{font-size:11px;color:#8592a3;margin-top:6px;line-height:1.45}
  </style>
  <div class="pn" id="pn" hidden>
    <header><b><span>VN</span> Invest Toolkit</b><button class="x" id="close" aria-label="Đóng">×</button></header>
    <section>
      <h4>Tính khối lượng theo rủi ro</h4>
      <div class="g">
        <label>Mã<input id="sym" maxlength="8" placeholder="FPT"></label>
        <label>Rủi ro %<input id="risk" type="number" step="any" value="1"></label>
        <label>Vốn (đ)<input id="cap" type="number" step="any"></label>
        <label>Giá mua<input id="entry" type="number" step="any"></label>
        <label>Cắt lỗ<input id="stop" type="number" step="any"></label>
        <label>Mục tiêu<input id="target" type="number" step="any"></label>
      </div>
      <div id="limits" class="hint">Bấm vào một dòng trên bảng giá để tự điền mã và giá.</div>
      <div id="res" style="margin-top:8px"></div>
    </section>
    <section>
      <h4>Lấy giá từ bảng</h4>
      <div class="row"><button class="btn" id="scan">Quét bảng giá đang hiện</button><button class="btn pri" id="save" disabled>Lưu vào bộ công cụ</button></div>
      <div id="scanOut" class="hint">Mở đúng nhóm mã bạn cần (VN30, danh mục của tôi…) rồi bấm quét. Kiểm tra lại vài mã trước khi lưu.</div>
    </section>
    <section><div class="row" style="margin:0"><button class="btn pri" id="openApp">Mở bộ công cụ đầy đủ ↗</button></div>
      <div class="hint">Công cụ chỉ đọc màn hình, không đặt lệnh và không phải khuyến nghị đầu tư.</div></section>
  </div>
  <button class="fab" id="fab" title="VN Invest Toolkit">VN</button>`;
  document.documentElement.appendChild(host);
  const $ = (id) => sh.getElementById(id);
  const pn = $('pn');
  $('fab').onclick = () => { pn.hidden = !pn.hidden; if (!pn.hidden) calc(); };
  $('close').onclick = () => { pn.hidden = true; };
  $('openApp').onclick = () => chrome.runtime.sendMessage({ type: 'open-app' });

  /* ---------- máy tính khối lượng ---------- */
  function calc() {
    const sym = $('sym').value.trim().toUpperCase();
    const b = board[sym] || (sym ? scanPage()[sym] : null);
    if (b) board[sym] = b;
    $('limits').innerHTML = b
      ? `${b.exchange} · trần <b class="ceil mono">${nf2.format(b.ceiling)}</b> · TC <b class="ref mono">${nf2.format(b.ref)}</b> · sàn <b class="floor mono">${nf2.format(b.floor)}</b>${b.price ? ` · khớp <b class="mono">${nf2.format(b.price)}</b>` : ''}`
      : 'Bấm vào một dòng trên bảng giá để tự điền mã và giá.';
    const r = V.positionSize({ capital: $('cap').value, riskPct: $('risk').value, entry: $('entry').value, stop: $('stop').value, target: $('target').value, exchange: b ? b.exchange : 'HOSE', ref: b ? b.ref : '' }, cfg.settings || {});
    const res = $('res');
    res.textContent = '';
    if (r.qty == null) { res.innerHTML = `<div class="hint">${r.warnings.map(esc).join('<br>')}</div>`; return; }
    res.innerHTML = `<div class="mute" style="font-size:11px">Nên mua</div><div class="big mono">${nf0.format(r.qty)} cp</div>
      <table><tr><th></th><th>Giá</th><th>Tiền</th></tr>
      ${r.rr ? `<tr><td class="up">Mục tiêu</td><td class="n">${nf2.format(+$('target').value)}</td><td class="n up">+${nf0.format(r.profitAtTarget)}</td></tr>` : ''}
      <tr><td>Mua</td><td class="n">${nf2.format(+$('entry').value)}</td><td class="n">${nf0.format(r.totalCost)}</td></tr>
      <tr><td class="down">Cắt lỗ</td><td class="n">${nf2.format(+$('stop').value)}</td><td class="n down">-${nf0.format(r.lossAtStop)}</td></tr></table>
      <div class="hint mono">${nf2.format(r.positionPct)}% vốn · mất tối đa ${nf2.format(r.lossAtStopPct)}%${r.rr ? ` · R:R 1:${nf2.format(r.rr)}` : ''}</div>
      ${r.warnings.length ? `<ul>${r.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}`;
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  ['sym', 'risk', 'cap', 'entry', 'stop', 'target'].forEach((id) => $(id).addEventListener('input', () => { store.set({ vntRisk: $('risk').value }); calc(); }));

  // Bấm vào một dòng của bảng giá → tự điền mã, giá mua (giá khớp hoặc tham chiếu), gợi ý cắt lỗ 7%
  document.addEventListener('click', (e) => {
    if (pn.hidden || e.composedPath().includes(host)) return;
    const b = rowAt(e.target);
    if (!b) return;
    board[b.symbol] = b;
    const entry = b.price || b.ref;
    $('sym').value = b.symbol; $('entry').value = entry;
    if (!$('stop').value || $('stop').dataset.auto) { $('stop').value = V.roundToTick(entry * 0.93, b.exchange, 'down'); $('stop').dataset.auto = '1'; }
    calc();
  }, true);
  $('stop').addEventListener('input', () => { delete $('stop').dataset.auto; });

  /* ---------- quét & lưu giá ---------- */
  let lastScan = {};
  $('scan').onclick = () => {
    lastScan = scanPage();
    Object.assign(board, lastScan);
    const list = Object.values(lastScan);
    $('save').disabled = !list.length;
    if (!list.length) { $('scanOut').textContent = 'Không đọc được mã nào. Bố cục trang có thể đã thay đổi — hãy dùng "Cập nhật giá nhanh" trong bộ công cụ.'; return; }
    $('scanOut').innerHTML = `Đọc được <b>${list.length}</b> mã:<table><tr><th>Mã</th><th>Khớp</th><th>TC</th><th>+/-</th></tr>` +
      list.slice(0, 12).map((b) => { const ch = b.price ? (b.price - b.ref) / b.ref * 100 : null; return `<tr><td>${esc(b.symbol)}</td><td class="n">${b.price ? nf2.format(b.price) : '—'}</td><td class="n ref">${nf2.format(b.ref)}</td><td class="n ${ch > 0 ? 'up' : ch < 0 ? 'down' : 'ref'}">${ch == null ? '' : (ch > 0 ? '+' : '') + nf2.format(ch) + '%'}</td></tr>`; }).join('') +
      '</table>' + (list.length > 12 ? `<div class="hint">…và ${list.length - 12} mã khác</div>` : '');
  };
  $('save').onclick = () => {
    const prices = {}, refs = {};
    Object.values(lastScan).forEach((b) => { prices[b.symbol] = b.price || b.ref; refs[b.symbol] = { ref: b.ref, ceiling: b.ceiling, floor: b.floor, exchange: b.exchange }; });
    store.get(['vntPrices'], (o) => {
      store.set({ vntPrices: Object.assign({}, o.vntPrices || {}, prices), vntRefs: refs, vntPriceDate: today() }, () => {
        $('scanOut').textContent = `Đã lưu giá ${Object.keys(prices).length} mã. Mở bộ công cụ để xem danh mục cập nhật.`;
        $('save').disabled = true;
      });
    });
  };

  /* ---------- cấu hình từ bộ công cụ (NAV, biểu phí) ---------- */
  store.get(['vntNav', 'vntSettings', 'vntRisk'], (o) => {
    cfg.nav = o.vntNav || 0; cfg.settings = o.vntSettings || null;
    if (cfg.nav) $('cap').value = Math.round(cfg.nav);
    $('risk').value = o.vntRisk || (cfg.settings && cfg.settings.riskPct) || 1;
  });
})();
