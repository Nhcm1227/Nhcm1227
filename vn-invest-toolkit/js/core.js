/*
 * VN Invest Toolkit — lõi tính toán (không phụ thuộc giao diện).
 * Đơn vị: giá tính bằng NGHÌN ĐỒNG như trên bảng giá (20.10 = 20.100đ),
 * tiền (giá trị, phí, lãi/lỗ) tính bằng ĐỒNG.
 * Chạy được cả trong trình duyệt (window.VNT) lẫn Node (module.exports) để kiểm thử.
 */
(function (root) {
  'use strict';

  var EXCHANGES = {
    HOSE: { band: 0.07, lot: 100 },
    HNX: { band: 0.10, lot: 100 },
    UPCOM: { band: 0.15, lot: 100 }
  };

  var DEFAULT_SETTINGS = {
    initialCapital: 100000000,
    buyFeePct: 0.15,
    sellFeePct: 0.15,
    sellTaxPct: 0.1,
    riskPct: 1,
    maxPositionPct: 20,
    settlementDays: 2
  };

  function round(x, d) {
    var m = Math.pow(10, d == null ? 2 : d);
    return Math.round((x + Number.EPSILON) * m) / m;
  }

  function normExchange(ex) {
    ex = String(ex || 'HOSE').toUpperCase().replace(/[^A-Z]/g, '');
    if (ex === 'HSX') ex = 'HOSE';
    return EXCHANGES[ex] ? ex : 'HOSE';
  }

  /* Bước giá (nghìn đồng). HOSE: <10 → 0.01; 10–<50 → 0.05; ≥50 → 0.1. HNX/UPCoM: 0.1 */
  function tickSize(price, exchange) {
    exchange = normExchange(exchange);
    if (exchange !== 'HOSE') return 0.1;
    if (price < 10) return 0.01;
    if (price < 50) return 0.05;
    return 0.1;
  }

  function roundToTick(price, exchange, mode) {
    var t = tickSize(price, exchange);
    var n = price / t;
    n = mode === 'down' ? Math.floor(n + 1e-9) : mode === 'up' ? Math.ceil(n - 1e-9) : Math.round(n);
    return round(n * t, 2);
  }

  /* Giá trần / sàn từ giá tham chiếu. Trần làm tròn xuống, sàn làm tròn lên theo bước giá. */
  function priceLimits(ref, exchange) {
    exchange = normExchange(exchange);
    var band = EXCHANGES[exchange].band;
    var ceil = roundToTick(ref * (1 + band), exchange, 'down');
    var floor = roundToTick(ref * (1 - band), exchange, 'up');
    return { ceiling: ceil, floor: floor, band: band };
  }

  function lotSize(exchange) {
    return EXCHANGES[normExchange(exchange)].lot;
  }

  function settings(s) {
    var out = {};
    for (var k in DEFAULT_SETTINGS) out[k] = DEFAULT_SETTINGS[k];
    if (s) for (var j in s) if (s[j] !== undefined && s[j] !== null && s[j] !== '') out[j] = s[j];
    return out;
  }

  /* Chi phí một lệnh khớp. value, fee, tax, net (tiền thực chi khi mua / thực nhận khi bán) — đơn vị đồng. */
  function tradeCost(side, qty, price, st) {
    st = settings(st);
    var value = Math.round(qty * price * 1000);
    if (side === 'BUY') {
      var fb = Math.round(value * st.buyFeePct / 100);
      return { value: value, fee: fb, tax: 0, net: value + fb };
    }
    var fs = Math.round(value * st.sellFeePct / 100);
    var tx = Math.round(value * st.sellTaxPct / 100);
    return { value: value, fee: fs, tax: tx, net: value - fs - tx };
  }

  function dayDiff(a, b) {
    var da = new Date(a + 'T00:00:00Z'), db = new Date(b + 'T00:00:00Z');
    return Math.round((db - da) / 86400000);
  }

  /* Đếm số phiên giao dịch (bỏ T7, CN) từ a đến b. */
  function businessDays(a, b) {
    var d = new Date(a + 'T00:00:00Z'), end = new Date(b + 'T00:00:00Z'), n = 0;
    while (d < end) {
      d.setUTCDate(d.getUTCDate() + 1);
      var w = d.getUTCDay();
      if (w !== 0 && w !== 6) n++;
    }
    return n;
  }

  /*
   * Dựng danh mục từ nhật ký giao dịch (phương pháp giá vốn bình quân, đã gồm phí mua).
   * trade: {id, date:'YYYY-MM-DD', type:'BUY'|'SELL'|'DEPOSIT'|'WITHDRAW'|'DIVIDEND', symbol, exchange, qty, price, amount, tag, note}
   */
  function buildPortfolio(trades, st, asOf) {
    st = settings(st);
    var list = (trades || []).slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return (a.seq || 0) - (b.seq || 0);
    });
    var cash = Number(st.initialCapital) || 0;
    var invested = cash;
    var pos = {};
    var closed = [];
    var errors = [];
    var feesPaid = 0, taxPaid = 0, dividends = 0;

    list.forEach(function (t) {
      var sym = String(t.symbol || '').toUpperCase();
      if (t.type === 'DEPOSIT') { cash += Number(t.amount) || 0; invested += Number(t.amount) || 0; return; }
      if (t.type === 'WITHDRAW') { cash -= Number(t.amount) || 0; invested -= Number(t.amount) || 0; return; }
      if (t.type === 'DIVIDEND') {
        var amt = Number(t.amount) || 0;
        cash += amt; dividends += amt;
        if (pos[sym]) pos[sym].dividends += amt;
        return;
      }
      var qty = Number(t.qty) || 0, price = Number(t.price) || 0;
      if (qty <= 0 || price <= 0) { errors.push({ trade: t, msg: 'Khối lượng/giá không hợp lệ' }); return; }
      var p = pos[sym] || (pos[sym] = { symbol: sym, exchange: normExchange(t.exchange), qty: 0, cost: 0, realized: 0, dividends: 0, lots: [], firstDate: t.date });
      if (t.exchange) p.exchange = normExchange(t.exchange);
      if (t.type === 'BUY') {
        var cb = tradeCost('BUY', qty, price, st);
        if (p.qty === 0) { p.firstDate = t.date; p.cost = 0; }
        p.qty += qty; p.cost += cb.net; cash -= cb.net; feesPaid += cb.fee;
        p.lots.push({ date: t.date, qty: qty });
      } else if (t.type === 'SELL') {
        if (qty > p.qty) { errors.push({ trade: t, msg: 'Bán ' + qty + ' ' + sym + ' nhưng chỉ còn ' + p.qty }); return; }
        var cs = tradeCost('SELL', qty, price, st);
        var avg = p.cost / p.qty;
        var costOut = avg * qty;
        var pnl = cs.net - costOut;
        p.realized += pnl; p.cost -= costOut; p.qty -= qty;
        cash += cs.net; feesPaid += cs.fee; taxPaid += cs.tax;
        // trừ dần lô (FIFO) để biết ngày nắm giữ
        var left = qty, firstLotDate = p.lots.length ? p.lots[0].date : t.date;
        while (left > 0 && p.lots.length) {
          var l = p.lots[0];
          if (l.qty <= left) { left -= l.qty; p.lots.shift(); } else { l.qty -= left; left = 0; }
        }
        closed.push({
          id: t.id, date: t.date, symbol: sym, qty: qty, sellPrice: price,
          avgCost: round(avg / 1000, 3), pnl: Math.round(pnl),
          pnlPct: costOut ? pnl / costOut * 100 : 0, holdDays: dayDiff(firstLotDate, t.date),
          tag: t.tag || '(không nhãn)'
        });
        if (p.qty === 0) { p.cost = 0; p.lots = []; }
      }
    });

    var holdings = [];
    Object.keys(pos).forEach(function (k) {
      var p = pos[k];
      if (p.qty > 0) {
        var settled = 0;
        if (asOf) p.lots.forEach(function (l) { if (businessDays(l.date, asOf) >= st.settlementDays) settled += l.qty; });
        holdings.push({
          symbol: p.symbol, exchange: p.exchange, qty: p.qty,
          avgPrice: round(p.cost / p.qty / 1000, 3), cost: Math.round(p.cost),
          realized: Math.round(p.realized), dividends: p.dividends, firstDate: p.firstDate,
          sellable: asOf ? settled : p.qty
        });
      }
    });

    return {
      cash: Math.round(cash), invested: invested, holdings: holdings, closed: closed,
      errors: errors, feesPaid: feesPaid, taxPaid: taxPaid, dividends: dividends,
      realized: closed.reduce(function (s, c) { return s + c.pnl; }, 0)
    };
  }

  /* Định giá danh mục theo giá hiện tại: prices = {FPT: 46.8, ...} (nghìn đồng). */
  function valuePortfolio(pf, prices, levels) {
    prices = prices || {}; levels = levels || {};
    var mv = 0, cost = 0;
    var rows = pf.holdings.map(function (h) {
      var px = Number(prices[h.symbol]);
      var hasPx = px > 0;
      if (!hasPx) px = h.avgPrice;
      var value = Math.round(h.qty * px * 1000);
      var lv = levels[h.symbol] || {};
      var status = '';
      if (hasPx && lv.stop && px <= lv.stop) status = 'stop';
      else if (hasPx && lv.target && px >= lv.target) status = 'target';
      mv += value; cost += h.cost;
      return Object.assign({}, h, {
        price: px, hasPrice: hasPx, value: value, unrealized: value - h.cost,
        unrealizedPct: h.cost ? (value - h.cost) / h.cost * 100 : 0,
        stop: lv.stop || null, target: lv.target || null, status: status
      });
    });
    var nav = pf.cash + mv;
    rows.forEach(function (r) { r.weight = nav > 0 ? r.value / nav * 100 : 0; });
    rows.sort(function (a, b) { return b.value - a.value; });
    return {
      rows: rows, marketValue: mv, cost: cost, cash: pf.cash, nav: nav,
      unrealized: mv - cost, totalPnl: nav - pf.invested,
      totalPnlPct: pf.invested ? (nav - pf.invested) / pf.invested * 100 : 0,
      cashPct: nav > 0 ? pf.cash / nav * 100 : 0
    };
  }

  function maxDrawdown(series) {
    var peak = -Infinity, mdd = 0;
    for (var i = 0; i < series.length; i++) {
      if (series[i] > peak) peak = series[i];
      if (peak > 0) { var dd = (peak - series[i]) / peak; if (dd > mdd) mdd = dd; }
    }
    return mdd * 100;
  }

  /* Thống kê hiệu quả các lệnh đã đóng. */
  function journalStats(closed, startCapital) {
    var wins = closed.filter(function (c) { return c.pnl > 0; });
    var losses = closed.filter(function (c) { return c.pnl <= 0; });
    var sum = function (a) { return a.reduce(function (s, c) { return s + c.pnl; }, 0); };
    var gw = sum(wins), gl = -sum(losses);
    var n = closed.length;
    var eq = [], acc = Number(startCapital) || 0;
    var ordered = closed.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    eq.push(acc);
    ordered.forEach(function (c) { acc += c.pnl; eq.push(acc); });
    var streak = 0, maxLossStreak = 0;
    ordered.forEach(function (c) { if (c.pnl <= 0) { streak++; if (streak > maxLossStreak) maxLossStreak = streak; } else streak = 0; });
    var byTag = {};
    closed.forEach(function (c) {
      var b = byTag[c.tag] || (byTag[c.tag] = { tag: c.tag, n: 0, wins: 0, pnl: 0 });
      b.n++; b.pnl += c.pnl; if (c.pnl > 0) b.wins++;
    });
    var bySym = {};
    closed.forEach(function (c) {
      var b = bySym[c.symbol] || (bySym[c.symbol] = { symbol: c.symbol, n: 0, wins: 0, pnl: 0 });
      b.n++; b.pnl += c.pnl; if (c.pnl > 0) b.wins++;
    });
    return {
      n: n, wins: wins.length, losses: losses.length,
      winRate: n ? wins.length / n * 100 : 0,
      avgWin: wins.length ? gw / wins.length : 0,
      avgLoss: losses.length ? gl / losses.length : 0,
      avgWinPct: wins.length ? wins.reduce(function (s, c) { return s + c.pnlPct; }, 0) / wins.length : 0,
      avgLossPct: losses.length ? losses.reduce(function (s, c) { return s + c.pnlPct; }, 0) / losses.length : 0,
      profitFactor: gl > 0 ? gw / gl : (gw > 0 ? Infinity : 0),
      expectancy: n ? (gw - gl) / n : 0,
      total: gw - gl,
      best: n ? Math.max.apply(null, closed.map(function (c) { return c.pnl; })) : 0,
      worst: n ? Math.min.apply(null, closed.map(function (c) { return c.pnl; })) : 0,
      avgHoldDays: n ? closed.reduce(function (s, c) { return s + c.holdDays; }, 0) / n : 0,
      maxLossStreak: maxLossStreak,
      equity: eq, maxDrawdownPct: maxDrawdown(eq),
      byTag: Object.keys(byTag).map(function (k) { return byTag[k]; }).sort(function (a, b) { return b.pnl - a.pnl; }),
      bySymbol: Object.keys(bySym).map(function (k) { return bySym[k]; }).sort(function (a, b) { return b.pnl - a.pnl; })
    };
  }

  /*
   * Tính khối lượng mua theo rủi ro cố định.
   * p: {capital, riskPct, entry, stop, target, exchange, maxPositionPct, ref, cash}
   */
  function positionSize(p, st) {
    st = settings(st);
    var warnings = [];
    var capital = Number(p.capital) || 0;
    var entry = Number(p.entry) || 0, stop = Number(p.stop) || 0, target = Number(p.target) || 0;
    var ex = normExchange(p.exchange);
    var lot = lotSize(ex);
    if (capital <= 0 || entry <= 0 || stop <= 0) return { ok: false, warnings: ['Nhập vốn, giá mua và giá cắt lỗ'] };
    if (stop >= entry) return { ok: false, warnings: ['Giá cắt lỗ phải thấp hơn giá mua (chiến lược mua lên)'] };
    var riskPct = Number(p.riskPct) || st.riskPct;
    var maxPosPct = Number(p.maxPositionPct) || st.maxPositionPct;
    var riskBudget = capital * riskPct / 100;
    // lỗ thực tế / cổ phiếu khi chạm cắt lỗ, đã gồm phí mua + phí bán + thuế
    var perShareLoss = (entry - stop) * 1000 + entry * 1000 * st.buyFeePct / 100 + stop * 1000 * (st.sellFeePct + st.sellTaxPct) / 100;
    var qtyRisk = Math.floor(riskBudget / perShareLoss / lot) * lot;
    var qtyCap = Math.floor(capital * maxPosPct / 100 / (entry * 1000 * (1 + st.buyFeePct / 100)) / lot) * lot;
    var qty = Math.min(qtyRisk, qtyCap);
    var limitedBy = qtyRisk <= qtyCap ? 'risk' : 'cap';
    var cash = Number(p.cash);
    if (cash > 0) {
      var qtyCash = Math.floor(cash / (entry * 1000 * (1 + st.buyFeePct / 100)) / lot) * lot;
      if (qtyCash < qty) { qty = qtyCash; limitedBy = 'cash'; }
    }
    if (qtyCap < qtyRisk) warnings.push('Khối lượng bị giới hạn bởi tỷ trọng tối đa ' + maxPosPct + '% / mã');
    if (limitedBy === 'cash') warnings.push('Khối lượng bị giới hạn bởi tiền mặt hiện có');
    if (qty <= 0) warnings.push('Vốn/rủi ro quá nhỏ để mua 1 lô ' + lot + ' cổ phiếu');
    var stopPct = (entry - stop) / entry * 100;
    if (stopPct < 2) warnings.push('Cắt lỗ quá sát (' + round(stopPct, 1) + '%) — dễ bị "quét" bởi biến động bình thường');
    if (stopPct > 15) warnings.push('Cắt lỗ quá xa (' + round(stopPct, 1) + '%) — cân nhắc điểm mua tốt hơn');
    var ref = Number(p.ref);
    var limits = null;
    if (ref > 0) {
      limits = priceLimits(ref, ex);
      if (entry > limits.ceiling || entry < limits.floor) warnings.push('Giá mua ngoài biên độ trần/sàn hôm nay (' + limits.floor + ' – ' + limits.ceiling + ')');
    }
    var tickOk = Math.abs(roundToTick(entry, ex) - entry) < 1e-9;
    if (!tickOk) warnings.push('Giá mua không đúng bước giá ' + tickSize(entry, ex) + ' — sàn sẽ từ chối lệnh (gợi ý ' + roundToTick(entry, ex) + ')');
    var buy = tradeCost('BUY', qty, entry, st);
    var lossAtStop = Math.round(qty * perShareLoss);
    var res = {
      ok: qty > 0, qty: qty, lot: lot, limitedBy: limitedBy, value: buy.value, totalCost: buy.net,
      positionPct: capital ? buy.net / capital * 100 : 0, riskBudget: Math.round(riskBudget),
      lossAtStop: lossAtStop, lossAtStopPct: capital ? lossAtStop / capital * 100 : 0,
      stopPct: stopPct, limits: limits, warnings: warnings
    };
    if (target > entry) {
      var sell = tradeCost('SELL', qty, target, st);
      res.profitAtTarget = sell.net - buy.net;
      res.rr = (target - entry) / (entry - stop);
      res.breakevenWinRate = 100 / (1 + res.rr);
      if (res.rr < 1.5) warnings.push('Tỷ lệ lời/lỗ (R:R) = ' + round(res.rr, 2) + ' thấp — cần tỷ lệ thắng > ' + round(res.breakevenWinRate, 0) + '% mới có lãi');
    }
    return res;
  }

  /* ---------- Chỉ báo kỹ thuật ---------- */
  function sma(arr, n) {
    var out = new Array(arr.length).fill(null), s = 0;
    for (var i = 0; i < arr.length; i++) {
      s += arr[i];
      if (i >= n) s -= arr[i - n];
      if (i >= n - 1) out[i] = s / n;
    }
    return out;
  }
  function ema(arr, n) {
    var out = new Array(arr.length).fill(null), k = 2 / (n + 1), prev = null, s = 0;
    for (var i = 0; i < arr.length; i++) {
      if (i < n) { s += arr[i]; if (i === n - 1) { prev = s / n; out[i] = prev; } continue; }
      prev = arr[i] * k + prev * (1 - k); out[i] = prev;
    }
    return out;
  }
  function rsi(arr, n) {
    var out = new Array(arr.length).fill(null), ag = 0, al = 0;
    for (var i = 1; i < arr.length; i++) {
      var ch = arr[i] - arr[i - 1], g = ch > 0 ? ch : 0, l = ch < 0 ? -ch : 0;
      if (i <= n) {
        ag += g; al += l;
        if (i === n) { ag /= n; al /= n; out[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al); }
      } else {
        ag = (ag * (n - 1) + g) / n; al = (al * (n - 1) + l) / n;
        out[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
      }
    }
    return out;
  }
  function highest(arr, n) {
    return arr.map(function (_, i) { if (i < n - 1) return null; var m = -Infinity; for (var j = i - n + 1; j <= i; j++) if (arr[j] > m) m = arr[j]; return m; });
  }
  function lowest(arr, n) {
    return arr.map(function (_, i) { if (i < n - 1) return null; var m = Infinity; for (var j = i - n + 1; j <= i; j++) if (arr[j] < m) m = arr[j]; return m; });
  }

  var STRATEGIES = {
    ma_cross: {
      name: 'Giao cắt 2 đường MA',
      desc: 'Mua khi MA nhanh cắt lên MA chậm, bán khi cắt xuống.',
      params: [{ key: 'fast', label: 'MA nhanh', def: 10 }, { key: 'slow', label: 'MA chậm', def: 30 }],
      signals: function (b, p) {
        var c = b.map(function (x) { return x.close; });
        var f = sma(c, p.fast), s = sma(c, p.slow);
        return c.map(function (_, i) {
          if (i === 0 || f[i] == null || s[i] == null || f[i - 1] == null || s[i - 1] == null) return 0;
          if (f[i - 1] <= s[i - 1] && f[i] > s[i]) return 1;
          if (f[i - 1] >= s[i - 1] && f[i] < s[i]) return -1;
          return 0;
        });
      },
      overlays: function (b, p) { var c = b.map(function (x) { return x.close; }); return [{ label: 'MA' + p.fast, data: sma(c, p.fast) }, { label: 'MA' + p.slow, data: sma(c, p.slow) }]; }
    },
    rsi_rev: {
      name: 'RSI quá bán / quá mua',
      desc: 'Mua khi RSI cắt lên trên ngưỡng quá bán, bán khi RSI vượt ngưỡng quá mua.',
      params: [{ key: 'period', label: 'Chu kỳ RSI', def: 14 }, { key: 'low', label: 'Ngưỡng mua', def: 30 }, { key: 'high', label: 'Ngưỡng bán', def: 70 }],
      signals: function (b, p) {
        var r = rsi(b.map(function (x) { return x.close; }), p.period);
        return r.map(function (v, i) {
          if (i === 0 || v == null || r[i - 1] == null) return 0;
          if (r[i - 1] < p.low && v >= p.low) return 1;
          if (v > p.high) return -1;
          return 0;
        });
      },
      overlays: function () { return []; }
    },
    breakout: {
      name: 'Phá đỉnh N phiên (Donchian)',
      desc: 'Mua khi giá đóng cửa vượt đỉnh N phiên trước, bán khi thủng đáy M phiên.',
      params: [{ key: 'entryN', label: 'Đỉnh N phiên', def: 20 }, { key: 'exitN', label: 'Đáy M phiên', def: 10 }],
      signals: function (b, p) {
        var h = highest(b.map(function (x) { return x.high; }), p.entryN);
        var l = lowest(b.map(function (x) { return x.low; }), p.exitN);
        return b.map(function (x, i) {
          if (i === 0 || h[i - 1] == null || l[i - 1] == null) return 0;
          if (x.close > h[i - 1]) return 1;
          if (x.close < l[i - 1]) return -1;
          return 0;
        });
      },
      overlays: function (b, p) {
        var h = highest(b.map(function (x) { return x.high; }), p.entryN);
        var l = lowest(b.map(function (x) { return x.low; }), p.exitN);
        return [{ label: 'Đỉnh ' + p.entryN, data: [null].concat(h.slice(0, -1)) }, { label: 'Đáy ' + p.exitN, data: [null].concat(l.slice(0, -1)) }];
      }
    }
  };

  /*
   * Backtest một mã. Tín hiệu tính ở giá đóng cửa phiên i, khớp ở giá MỞ CỬA phiên i+1 (không nhìn trước tương lai).
   * opts: {capital, positionPct, stopLossPct, takeProfitPct, minHold (phiên, T+2), exchange}
   */
  function backtest(bars, strategyKey, params, opts, st) {
    st = settings(st);
    opts = opts || {};
    var strat = STRATEGIES[strategyKey];
    if (!strat) throw new Error('Chiến lược không tồn tại');
    var P = {};
    strat.params.forEach(function (d) { P[d.key] = Number(params && params[d.key]) || d.def; });
    var sig = strat.signals(bars, P);
    var lot = lotSize(opts.exchange);
    var capital = Number(opts.capital) || 100000000;
    var posPct = (Number(opts.positionPct) || 100) / 100;
    var slPct = Number(opts.stopLossPct) || 0, tpPct = Number(opts.takeProfitPct) || 0;
    var minHold = opts.minHold == null ? st.settlementDays : Number(opts.minHold);
    var cash = capital, qty = 0, entry = null, trades = [], equity = [], pending = 0, inBars = 0;

    function sell(i, price, reason) {
      var c = tradeCost('SELL', qty, price, st);
      cash += c.net;
      var t = entry;
      t.exitDate = bars[i].date; t.exitPrice = price; t.exitIdx = i; t.reason = reason;
      t.pnl = c.net - t.cost; t.pnlPct = t.pnl / t.cost * 100; t.bars = i - t.entryIdx;
      trades.push(t); qty = 0; entry = null;
    }

    var wantExit = false;
    for (var i = 0; i < bars.length; i++) {
      var b = bars[i];
      // 1) Khớp lệnh chờ ở giá mở cửa
      if (pending === 1 && qty === 0) {
        var px = b.open;
        var budget = cash * posPct;
        var q = Math.floor(budget / (px * 1000 * (1 + st.buyFeePct / 100)) / lot) * lot;
        if (q > 0) {
          var cb = tradeCost('BUY', q, px, st);
          cash -= cb.net; qty = q; wantExit = false;
          entry = { entryDate: b.date, entryPrice: px, entryIdx: i, qty: q, cost: cb.net };
        }
      } else if (wantExit && qty > 0 && i - entry.entryIdx >= minHold) {
        sell(i, b.open, 'Tín hiệu bán'); wantExit = false;
      }
      pending = 0;
      // 2) Cắt lỗ / chốt lời trong phiên (chỉ khi cổ phiếu đã về tài khoản — T+2)
      if (qty > 0 && i - entry.entryIdx >= minHold) {
        var sl = slPct ? entry.entryPrice * (1 - slPct / 100) : 0;
        var tp = tpPct ? entry.entryPrice * (1 + tpPct / 100) : 0;
        if (sl && b.low <= sl) { sell(i, round(Math.min(b.open, sl), 2), 'Cắt lỗ'); wantExit = false; }
        else if (tp && b.high >= tp) { sell(i, round(Math.max(b.open, tp), 2), 'Chốt lời'); wantExit = false; }
      }
      // 3) Tín hiệu cuối phiên → khớp ở phiên sau (lệnh bán chờ đến khi cổ phiếu về)
      if (sig[i] === 1 && qty === 0) pending = 1;
      else if (sig[i] === -1 && qty > 0) wantExit = true;
      if (qty > 0) inBars++;
      equity.push(cash + qty * b.close * 1000);
    }
    if (qty > 0) {
      var last = bars.length - 1;
      var openT = Object.assign({}, entry, { exitDate: bars[last].date, exitPrice: bars[last].close, open: true });
      var c2 = tradeCost('SELL', qty, bars[last].close, st);
      openT.pnl = c2.net - entry.cost; openT.pnlPct = openT.pnl / entry.cost * 100; openT.bars = last - entry.entryIdx;
      openT.reason = 'Đang nắm giữ';
      trades.push(openT);
    }

    var finalEq = equity.length ? equity[equity.length - 1] : capital;
    var days = bars.length > 1 ? dayDiff(bars[0].date, bars[bars.length - 1].date) : 0;
    var years = days / 365.25;
    var bhQty = bars.length ? Math.floor(capital / (bars[0].open * 1000 * (1 + st.buyFeePct / 100)) / lot) * lot : 0;
    var bhCost = bars.length ? tradeCost('BUY', bhQty, bars[0].open, st).net : 0;
    var bhEquity = bars.map(function (x) { return capital - bhCost + bhQty * x.close * 1000; });
    var bhFinal = bars.length ? capital - bhCost + tradeCost('SELL', bhQty, bars[bars.length - 1].close, st).net : capital;
    var closedT = trades.filter(function (t) { return !t.open; });
    var w = closedT.filter(function (t) { return t.pnl > 0; });
    var gw = w.reduce(function (s, t) { return s + t.pnl; }, 0);
    var gl = -closedT.filter(function (t) { return t.pnl <= 0; }).reduce(function (s, t) { return s + t.pnl; }, 0);
    var ret = (finalEq - capital) / capital * 100;
    return {
      params: P, trades: trades, equity: equity, bhEquity: bhEquity,
      overlays: strat.overlays(bars, P),
      stats: {
        finalEquity: Math.round(finalEq), totalReturn: ret,
        cagr: years > 0.25 && finalEq > 0 ? (Math.pow(finalEq / capital, 1 / years) - 1) * 100 : null,
        maxDrawdown: maxDrawdown(equity), trades: closedT.length,
        winRate: closedT.length ? w.length / closedT.length * 100 : 0,
        profitFactor: gl > 0 ? gw / gl : (gw > 0 ? Infinity : 0),
        avgTrade: closedT.length ? closedT.reduce(function (s, t) { return s + t.pnlPct; }, 0) / closedT.length : 0,
        exposure: bars.length ? inBars / bars.length * 100 : 0,
        bhReturn: (bhFinal - capital) / capital * 100, bhMaxDrawdown: maxDrawdown(bhEquity),
        years: years
      }
    };
  }

  /* ---------- Nhập dữ liệu ---------- */
  function parseNumber(s) {
    if (typeof s === 'number') return s;
    s = String(s == null ? '' : s).trim().replace(/\s/g, '');
    if (!s) return NaN;
    // "1.234.567" hoặc "1,234,567" (hàng nghìn) / "20,15" (thập phân kiểu VN)
    if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
    else if (/^-?\d+,\d+$/.test(s)) s = s.replace(',', '.');
    return Number(s);
  }

  function parseDate(s) {
    s = String(s || '').trim().replace(/"/g, '');
    var m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/);
    if (m) return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
    m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/);
    if (m) return m[3] + '-' + pad(m[2]) + '-' + pad(m[1]);
    return null;
    function pad(x) { return ('0' + x).slice(-2); }
  }

  var HEADER_ALIASES = {
    date: ['date', 'ngay', 'ngày', 'time', 'tradingdate', 'thoigian', 'thời gian'],
    open: ['open', 'mo', 'mở', 'giamo', 'giá mở cửa', 'mocua', 'mở cửa', 'giá mở'],
    high: ['high', 'cao', 'caonhat', 'cao nhất', 'giacao', 'giá cao nhất', 'giá cao'],
    low: ['low', 'thap', 'thấp', 'thapnhat', 'thấp nhất', 'giathap', 'giá thấp nhất', 'giá thấp'],
    close: ['close', 'dong', 'đóng', 'giadong', 'giá đóng cửa', 'dongcua', 'đóng cửa', 'giá đóng', 'adjclose', 'adj close', 'giá điều chỉnh'],
    volume: ['volume', 'vol', 'kl', 'khoiluong', 'khối lượng', 'klkhop', 'kl khớp', 'khối lượng khớp']
  };

  /* Đọc CSV giá lịch sử. Tự nhận dạng dấu phân cách, tiêu đề tiếng Việt/Anh, định dạng ngày, đơn vị đồng → nghìn đồng. */
  function parseOHLCV(text) {
    var lines = String(text || '').replace(/^﻿/, '').split(/\r?\n/).filter(function (l) { return l.trim(); });
    if (lines.length < 2) throw new Error('File không có dữ liệu');
    var first = lines[0];
    var delim = [';', '\t', ','].reduce(function (best, d) { return first.split(d).length > first.split(best).length ? d : best; }, ',');
    var split = function (l) { return l.split(delim).map(function (x) { return x.trim().replace(/^"|"$/g, ''); }); };
    var head = split(first).map(function (h) { return h.toLowerCase().trim(); });
    var idx = {};
    Object.keys(HEADER_ALIASES).forEach(function (k) {
      var al = HEADER_ALIASES[k];
      for (var i = 0; i < head.length; i++) {
        var h = head[i], hc = h.replace(/[\s_]/g, '');
        if (al.indexOf(h) >= 0 || al.indexOf(hc) >= 0) { idx[k] = i; break; }
      }
    });
    if (idx.date == null || idx.close == null) throw new Error('Không tìm thấy cột Ngày và Giá đóng cửa. Cần tiêu đề như: Date, Open, High, Low, Close, Volume');
    var bars = [];
    for (var r = 1; r < lines.length; r++) {
      var c = split(lines[r]);
      var d = parseDate(c[idx.date]);
      var close = parseNumber(c[idx.close]);
      if (!d || !(close > 0)) continue;
      var open = idx.open != null ? parseNumber(c[idx.open]) : close;
      var high = idx.high != null ? parseNumber(c[idx.high]) : Math.max(open, close);
      var low = idx.low != null ? parseNumber(c[idx.low]) : Math.min(open, close);
      bars.push({ date: d, open: open > 0 ? open : close, high: high > 0 ? high : close, low: low > 0 ? low : close, close: close, volume: idx.volume != null ? parseNumber(c[idx.volume]) || 0 : 0 });
    }
    if (bars.length < 2) throw new Error('Đọc được quá ít dòng hợp lệ');
    bars.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    // gộp ngày trùng
    bars = bars.filter(function (b, i) { return i === 0 || b.date !== bars[i - 1].date; });
    // giá theo đồng (vd 46800) → nghìn đồng
    var med = bars.map(function (b) { return b.close; }).sort(function (a, b) { return a - b; })[Math.floor(bars.length / 2)];
    if (med > 1000) bars.forEach(function (b) { b.open /= 1000; b.high /= 1000; b.low /= 1000; b.close /= 1000; });
    return bars;
  }

  /* Dán giá nhanh: "FPT 46.8, HPG 20.1" hoặc copy nhiều dòng từ bảng giá (mã + số đầu tiên hợp lệ). */
  function parsePriceList(text) {
    var out = {};
    String(text || '').split(/[\n,;]+/).forEach(function (part) {
      var m = part.trim().match(/^([A-Za-z][A-Za-z0-9]{2,7})\b[^\d\-]*(\d+(?:[.,]\d+)?)/);
      if (m) {
        var v = parseNumber(m[2]);
        if (v > 1000) v /= 1000;
        if (v > 0) out[m[1].toUpperCase()] = round(v, 2);
      }
    });
    return out;
  }

  /*
   * Đọc các hàng của bảng giá (mỗi hàng là mảng chữ trong từng ô) theo bố cục bảng giá SSI iBoard:
   * [ghim?] Mã | Trần | Sàn | TC | Phiên? | Giá3 KL3 Giá2 KL2 Giá1 KL1 | Giá khớp | KL khớp | ...
   * Tự kiểm tra: sàn < TC < trần và biên độ khớp HOSE/HNX/UPCoM; giá khớp phải nằm trong [sàn, trần].
   */
  function parseBoardRows(rows) {
    var out = {};
    (rows || []).forEach(function (cells) {
      var s = -1, sym = null;
      for (var i = 0; i < Math.min(3, cells.length); i++) {
        var m = String(cells[i] || '').trim().match(/^([A-Z][A-Z0-9]{2})(?![A-Z0-9])/);
        if (m) { s = i; sym = m[1]; break; }
      }
      if (s < 0) return;
      var num = function (k) { var v = parseNumber(cells[s + k]); return v > 0 ? v : null; };
      var ceil = num(1), floor = num(2), ref = num(3);
      if (!ceil || !floor || !ref || !(floor < ref && ref < ceil)) return;
      var band = ceil / ref - 1, ex = null;
      ['HOSE', 'HNX', 'UPCOM'].forEach(function (e) { if (!ex && Math.abs(band - EXCHANGES[e].band) < 0.012) ex = e; });
      if (!ex) return;
      var hasSession = isNaN(parseNumber(cells[s + 4]));
      var offs = hasSession ? [11, 10] : [10, 11];
      var price = null;
      for (var j = 0; j < offs.length && price == null; j++) {
        var v = num(offs[j]);
        if (v && v >= floor - 1e-9 && v <= ceil + 1e-9 && String(cells[s + offs[j]]).indexOf(',') < 0) price = v;
      }
      out[sym] = { symbol: sym, exchange: ex, ceiling: ceil, floor: floor, ref: ref, price: price };
    });
    return out;
  }

  /* Dữ liệu GIẢ LẬP để thử công cụ (không phải giá thật). */
  function demoBars(seed, n, start) {
    var s = seed || 42;
    var rnd = function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
    var gauss = function () { var u = rnd() || 1e-9, v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    var bars = [], price = start || 30, d = new Date(Date.UTC(2022, 0, 3));
    var drift = 0, i = 0;
    while (bars.length < (n || 750)) {
      var w = d.getUTCDay();
      if (w !== 0 && w !== 6) {
        if (i % 60 === 0) drift = (rnd() - 0.45) * 0.004;
        var r = drift + gauss() * 0.018;
        r = Math.max(-0.069, Math.min(0.069, r));
        var open = price * (1 + gauss() * 0.004);
        var close = price * (1 + r);
        var high = Math.max(open, close) * (1 + Math.abs(gauss()) * 0.007);
        var low = Math.min(open, close) * (1 - Math.abs(gauss()) * 0.007);
        bars.push({ date: d.toISOString().slice(0, 10), open: round(open, 2), high: round(high, 2), low: round(low, 2), close: round(close, 2), volume: Math.round(1e6 * (0.5 + rnd())) });
        price = close; i++;
      }
      d.setUTCDate(d.getUTCDate() + 1);
    }
    return bars;
  }

  var api = {
    EXCHANGES: EXCHANGES, DEFAULT_SETTINGS: DEFAULT_SETTINGS, STRATEGIES: STRATEGIES,
    round: round, normExchange: normExchange, tickSize: tickSize, roundToTick: roundToTick,
    priceLimits: priceLimits, lotSize: lotSize, settings: settings, tradeCost: tradeCost,
    dayDiff: dayDiff, businessDays: businessDays,
    buildPortfolio: buildPortfolio, valuePortfolio: valuePortfolio, journalStats: journalStats,
    maxDrawdown: maxDrawdown, positionSize: positionSize,
    sma: sma, ema: ema, rsi: rsi, highest: highest, lowest: lowest,
    backtest: backtest, parseNumber: parseNumber, parseDate: parseDate, parseOHLCV: parseOHLCV,
    parsePriceList: parsePriceList, parseBoardRows: parseBoardRows, demoBars: demoBars
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.VNT = api;
})(typeof window !== 'undefined' ? window : this);
