// Chạy: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const V = require('../js/core.js');

test('bước giá HOSE / HNX', () => {
  assert.strictEqual(V.tickSize(9.5, 'HOSE'), 0.01);
  assert.strictEqual(V.tickSize(20.1, 'HOSE'), 0.05);
  assert.strictEqual(V.tickSize(72, 'HOSE'), 0.1);
  assert.strictEqual(V.tickSize(20.1, 'HNX'), 0.1);
  assert.strictEqual(V.roundToTick(20.12, 'HOSE'), 20.1);
});

test('trần/sàn khớp bảng giá SSI 4/12/2026', () => {
  // ACB TC 19.85 → trần 21.20 sàn 18.50 ; FPT TC 45.60 → 48.75 / 42.45 ; GAS 70.90 → 75.80 / 66.00 ; SHB 10.30 → 11.00 / 9.58
  assert.deepStrictEqual([V.priceLimits(19.85).ceiling, V.priceLimits(19.85).floor], [21.2, 18.5]);
  assert.deepStrictEqual([V.priceLimits(45.6).ceiling, V.priceLimits(45.6).floor], [48.75, 42.45]);
  assert.deepStrictEqual([V.priceLimits(70.9).ceiling, V.priceLimits(70.9).floor], [75.8, 66]);
  assert.deepStrictEqual([V.priceLimits(10.3).ceiling, V.priceLimits(10.3).floor], [11, 9.58]);
  assert.deepStrictEqual([V.priceLimits(128).ceiling, V.priceLimits(128).floor], [136.9, 119.1]);
});

test('phí & thuế', () => {
  const b = V.tradeCost('BUY', 1000, 20, {});
  assert.deepStrictEqual(b, { value: 20000000, fee: 30000, tax: 0, net: 20030000 });
  const s = V.tradeCost('SELL', 1000, 22, {});
  assert.deepStrictEqual(s, { value: 22000000, fee: 33000, tax: 22000, net: 21945000 });
});

test('danh mục: giá vốn bình quân, lãi thực hiện, bán quá số lượng', () => {
  const trades = [
    { date: '2026-01-02', type: 'BUY', symbol: 'fpt', qty: 1000, price: 40 },
    { date: '2026-01-10', type: 'BUY', symbol: 'FPT', qty: 1000, price: 44 },
    { date: '2026-02-01', type: 'SELL', symbol: 'FPT', qty: 500, price: 50, tag: 'Breakout' },
    { date: '2026-02-02', type: 'SELL', symbol: 'FPT', qty: 9999, price: 50 },
    { date: '2026-02-03', type: 'DIVIDEND', symbol: 'FPT', amount: 1500000 }
  ];
  const pf = V.buildPortfolio(trades, { initialCapital: 100000000 });
  assert.strictEqual(pf.holdings.length, 1);
  const h = pf.holdings[0];
  assert.strictEqual(h.qty, 1500);
  // giá vốn bq = (40.06M + 44.066M)/2000 = 42.063
  assert.strictEqual(h.avgPrice, 42.063);
  assert.strictEqual(pf.closed.length, 1);
  assert.strictEqual(pf.closed[0].pnl, 25000000 - 37500 - 25000 - 21031500);
  assert.strictEqual(pf.closed[0].avgCost, 42.063);
  assert.strictEqual(pf.errors.length, 1);
  const v = V.valuePortfolio(pf, { FPT: 46 }, { FPT: { stop: 47 } });
  assert.strictEqual(v.rows[0].status, 'stop');
  assert.strictEqual(v.nav, pf.cash + 1500 * 46000);
});

test('T+2: khối lượng được bán', () => {
  const pf = V.buildPortfolio([
    { date: '2026-12-01', type: 'BUY', symbol: 'HPG', qty: 1000, price: 20 },
    { date: '2026-12-03', type: 'BUY', symbol: 'HPG', qty: 500, price: 20 }
  ], {}, '2026-12-04');
  assert.strictEqual(pf.holdings[0].sellable, 1000);
});

test('tính khối lượng theo rủi ro', () => {
  const r = V.positionSize({ capital: 100000000, riskPct: 1, entry: 20, stop: 19, target: 23 }, {});
  assert.ok(r.ok);
  assert.strictEqual(r.qty % 100, 0);
  assert.ok(r.lossAtStop <= 1000000, 'lỗ khi chạm cắt lỗ không vượt 1% vốn');
  assert.ok(r.lossAtStop > 900000);
  assert.strictEqual(V.round(r.rr, 2), 3);
  const bad = V.positionSize({ capital: 1e8, entry: 20, stop: 21 }, {});
  assert.strictEqual(bad.ok, false);
  const tick = V.positionSize({ capital: 1e8, entry: 20.12, stop: 19 }, {});
  assert.ok(tick.warnings.some(w => w.includes('bước giá')));
});

test('chỉ báo', () => {
  assert.deepStrictEqual(V.sma([1, 2, 3, 4], 2), [null, 1.5, 2.5, 3.5]);
  const r = V.rsi([1, 2, 3, 4, 5, 6], 3);
  assert.strictEqual(r[5], 100);
});

test('đọc CSV tiếng Việt, ngày dd/mm/yyyy, giá theo đồng', () => {
  const csv = 'Ngày;Giá mở cửa;Giá cao nhất;Giá thấp nhất;Giá đóng cửa;Khối lượng\n04/12/2026;46.000;47.350;45.600;46.800;17.678.400\n03/12/2026;45.500;46.000;45.000;45.600;10.000.000\n';
  const bars = V.parseOHLCV(csv);
  assert.strictEqual(bars.length, 2);
  assert.strictEqual(bars[0].date, '2026-12-03');
  assert.strictEqual(bars[1].close, 46.8);
  assert.strictEqual(bars[1].volume, 17678400);
});

test('dán giá nhanh', () => {
  assert.deepStrictEqual(V.parsePriceList('FPT 46.8, hpg 20\nACB\t21.20\t18.50'), { FPT: 46.8, HPG: 20, ACB: 21.2 });
});

test('backtest: không nhìn trước, tôn trọng T+2, phí', () => {
  const bars = V.demoBars(7, 500);
  for (const k of Object.keys(V.STRATEGIES)) {
    const r = V.backtest(bars, k, {}, { capital: 1e8, stopLossPct: 7 }, {});
    assert.strictEqual(r.equity.length, bars.length);
    for (const t of r.trades) {
      assert.ok(t.qty % 100 === 0);
      if (!t.open) assert.ok(t.exitIdx - t.entryIdx >= 2, 'bán trước T+2');
      // khớp ở giá mở cửa phiên sau tín hiệu
      assert.strictEqual(t.entryPrice, bars[t.entryIdx].open);
    }
    assert.ok(Number.isFinite(r.stats.totalReturn));
  }
  // không giao dịch → không lỗ phí
  const flat = bars.map(b => ({ ...b, open: 10, high: 10, low: 10, close: 10 }));
  const r2 = V.backtest(flat, 'ma_cross', {}, { capital: 1e8 }, {});
  assert.strictEqual(r2.stats.totalReturn, 0);
});

test('đọc hàng bảng giá SSI (theo ảnh chụp 4/12/2026)', () => {
  const rows = [
    ['', 'ACB', '21.20', '18.50', '19.85', 'Closed', '19.95', '509,100', '20.00', '82,600', '20.05', '20,500', '20.10', '20,000', '0.25', '1.26%'],
    ['', 'BID º', '31.65', '27.55', '29.60', 'Closed', '29.80', '5,300', '29.85', '5,700', '29.90', '69,000', '29.90', '100', '0.30', '1.01%'],
    ['', 'SHB', '11.00', '9.58', '10.30', 'Closed', '10.10', '2,712,400', '10.15', '1,851,400', '10.20', '1,764,800', '10.20', '800', '-0.10', '-0.97%'],
    ['', 'GVR', '29.95', '26.05', '28.00', 'Closed', '', '', '', '', '', '', '', '', '', ''],
    ['CK', 'Trần', 'Sàn', 'TC'],
    ['', 'XYZ', '10', '20', '15']
  ];
  const r = V.parseBoardRows(rows);
  assert.deepStrictEqual(Object.keys(r).sort(), ['ACB', 'BID', 'GVR', 'SHB']);
  assert.strictEqual(r.ACB.price, 20.1);
  assert.strictEqual(r.BID.price, 29.9);
  assert.strictEqual(r.SHB.price, 10.2);
  assert.strictEqual(r.SHB.exchange, 'HOSE');
  assert.strictEqual(r.GVR.price, null);
  assert.strictEqual(r.GVR.ref, 28);
});
