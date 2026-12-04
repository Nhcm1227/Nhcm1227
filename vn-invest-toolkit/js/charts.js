/* Biểu đồ đường SVG nhỏ gọn, không thư viện. VNTChart.line(el, spec) — tự vẽ lại khi đổi kích thước. */
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(function (entries) {
    entries.forEach(function (e) { if (e.target._spec) draw(e.target); });
  }) : null;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function niceTicks(min, max, n) {
    if (min === max) { min -= 1; max += 1; }
    var span = max - min, step = Math.pow(10, Math.floor(Math.log10(span / n)));
    var err = span / n / step;
    if (err >= 7.5) step *= 10; else if (err >= 3.5) step *= 5; else if (err >= 1.5) step *= 2;
    var lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step, t = [];
    for (var v = lo; v <= hi + step / 2; v += step) t.push(+v.toFixed(10));
    return t;
  }

  function line(el, spec) {
    el._spec = spec;
    if (observer && !el._obs) { observer.observe(el); el._obs = true; }
    draw(el);
  }

  function draw(el) {
    var spec = el._spec, W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    var fmt = spec.yFormat || function (v) { return v; };
    var x = spec.x || [], n = x.length;
    var narrow = W < 520;
    var m = { l: narrow ? 46 : 64, r: spec.endLabels ? (narrow ? 70 : 96) : 12, t: 12, b: 26 };
    var lo = Infinity, hi = -Infinity;
    spec.series.forEach(function (s) { s.data.forEach(function (v) { if (v != null && isFinite(v)) { if (v < lo) lo = v; if (v > hi) hi = v; } }); });
    if (spec.baseline != null) { lo = Math.min(lo, spec.baseline); hi = Math.max(hi, spec.baseline); }
    if (!isFinite(lo)) { el.innerHTML = '<div class="empty">Chưa có dữ liệu</div>'; return; }
    var pad = (hi - lo) * 0.06 || Math.abs(hi) * 0.05 || 1;
    var ticks = niceTicks(lo - pad, hi + pad, narrow ? 4 : 5);
    var y0 = ticks[0], y1 = ticks[ticks.length - 1];
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    var X = function (i) { return m.l + (n <= 1 ? iw / 2 : i / (n - 1) * iw); };
    var Y = function (v) { return m.t + (1 - (v - y0) / (y1 - y0)) * ih; };
    var out = [];
    ticks.forEach(function (t) {
      out.push('<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="var(--rule)" stroke-width="1"/>');
      out.push('<text x="' + (m.l - 8) + '" y="' + (Y(t) + 4) + '" text-anchor="end">' + esc(fmt(t, true)) + '</text>');
    });
    if (spec.baseline != null) out.push('<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(spec.baseline) + '" y2="' + Y(spec.baseline) + '" stroke="var(--ref)" stroke-dasharray="4 4"/>');
    // nhãn trục X: đầu, giữa, cuối
    if (n > 1) {
      var idx = narrow ? [0, n - 1] : [0, Math.round((n - 1) / 3), Math.round(2 * (n - 1) / 3), n - 1];
      idx.forEach(function (i, k) {
        var anchor = k === 0 ? 'start' : k === idx.length - 1 ? 'end' : 'middle';
        out.push('<text x="' + X(i) + '" y="' + (H - 6) + '" text-anchor="' + anchor + '">' + esc(spec.xFormat ? spec.xFormat(x[i]) : x[i]) + '</text>');
      });
    }
    var ends = [];
    spec.series.forEach(function (s) {
      var d = '', started = false, lastI = -1;
      s.data.forEach(function (v, i) {
        if (v == null || !isFinite(v)) { started = false; return; }
        d += (started ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1);
        started = true; lastI = i;
      });
      if (!d) return;
      if (s.fill) {
        var firstI = s.data.findIndex(function (v) { return v != null; });
        out.push('<path d="' + d + 'L' + X(lastI) + ' ' + (m.t + ih) + 'L' + X(firstI) + ' ' + (m.t + ih) + 'Z" fill="' + s.color + '" opacity=".12"/>');
      }
      out.push('<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="' + (s.width || 1.5) + '"' + (s.dash ? ' stroke-dasharray="' + s.dash + '"' : '') + ' stroke-linejoin="round"/>');
      if (spec.endLabels && s.label && lastI >= 0) ends.push({ y: Y(s.data[lastI]), x: X(lastI), s: s, v: s.data[lastI] });
    });
    // nhãn cuối đường, tránh chồng nhau
    ends.sort(function (a, b) { return a.y - b.y; });
    for (var k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 30) ends[k].y = ends[k - 1].y + 30;
    ends.forEach(function (e) {
      out.push('<text class="lbl" x="' + (e.x + 6) + '" y="' + (e.y - 2) + '" style="fill:' + e.s.color + ';font-weight:600">' + esc(e.s.label) + '</text>');
      out.push('<text class="lbl" x="' + (e.x + 6) + '" y="' + (e.y + 13) + '" style="fill:' + e.s.color + '">' + esc(fmt(e.v)) + '</text>');
    });
    (spec.markers || []).forEach(function (mk) {
      var cx = X(mk.i), cy = Y(mk.y), up = mk.type === 'buy';
      var p = up ? (cx - 5) + ',' + (cy + 14) + ' ' + (cx + 5) + ',' + (cy + 14) + ' ' + cx + ',' + (cy + 5)
                 : (cx - 5) + ',' + (cy - 14) + ' ' + (cx + 5) + ',' + (cy - 14) + ' ' + cx + ',' + (cy - 5);
      out.push('<polygon points="' + p + '" fill="var(--' + (up ? 'up' : 'down') + ')"/>');
    });
    out.push('<line class="hair" x1="0" x2="0" y1="' + m.t + '" y2="' + (m.t + ih) + '" stroke="var(--mute)" stroke-dasharray="3 3" visibility="hidden"/>');
    out.push('<rect class="hit" x="' + m.l + '" y="' + m.t + '" width="' + iw + '" height="' + ih + '" fill="transparent"/>');
    el.innerHTML = '<svg xmlns="' + NS + '" role="img" aria-label="' + esc(spec.title || 'Biểu đồ') + '">' + out.join('') + '</svg><div class="tip" hidden></div>';
    var svg = el.firstChild, hair = svg.querySelector('.hair'), tip = el.querySelector('.tip');
    tip.style.cssText = 'position:absolute;top:8px;pointer-events:none;background:var(--bg);border:1px solid var(--rule);border-radius:8px;padding:6px 10px;font-size:13px;line-height:1.45;white-space:nowrap;box-shadow:0 2px 8px rgb(0 0 0/.12)';
    var move = function (ev) {
      var r = svg.getBoundingClientRect();
      var px = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
      var i = Math.max(0, Math.min(n - 1, Math.round((px - m.l) / iw * (n - 1))));
      hair.setAttribute('x1', X(i)); hair.setAttribute('x2', X(i)); hair.setAttribute('visibility', 'visible');
      var html = '<b>' + esc(spec.xFormat ? spec.xFormat(x[i]) : x[i]) + '</b>';
      spec.series.forEach(function (s) { if (s.data[i] != null && s.label) html += '<br><span style="color:' + s.color + '">●</span> ' + esc(s.label) + ': ' + esc(fmt(s.data[i])); });
      tip.innerHTML = html; tip.hidden = false;
      var left = X(i) + 12; if (left + tip.offsetWidth > W) left = X(i) - tip.offsetWidth - 12;
      tip.style.left = Math.max(0, left) + 'px';
    };
    var leave = function () { hair.setAttribute('visibility', 'hidden'); tip.hidden = true; };
    svg.addEventListener('mousemove', move);
    svg.addEventListener('touchmove', move, { passive: true });
    svg.addEventListener('mouseleave', leave);
    svg.addEventListener('touchend', leave);
  }

  root.VNTChart = { line: line, niceTicks: niceTicks };
})(window);
