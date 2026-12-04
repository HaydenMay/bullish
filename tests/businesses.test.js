// First business v1: deterministic acceptance + smoke tests. Run: node tests/businesses.test.js
import assert from 'node:assert/strict';
import { Businesses, BUSINESS_CONFIG, ATM_VARIANTS, configWithATM } from '../sim/businesses.js';
import { Rng } from '../sim/rng.js';
import { Market } from '../sim/market.js';
import { Account } from '../sim/trading.js';

const results = [];
const test = (name, fn) => { try { fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, e.message]); } };
const T = BUSINESS_CONFIG.types[0], P = T.payoutPerDay;
const reload = (b) => Businesses.fromJSON(JSON.parse(JSON.stringify(b.toJSON())));

test('bought after close N pays first at close N+1, exactly once', () => {
  const b = new Businesses();
  b.processClose(5);
  assert.equal(b.buy(T.id, 5, 10_000).ok, true);      // after hours of day 5
  assert.equal(b.processClose(5), 0, 'same close again pays nothing');
  assert.equal(b.processClose(6), P, 'first payout at close 6');
  assert.equal(b.processClose(6), 0, 'repeat processing of close 6 pays nothing');
  assert.equal(b.processClose(7), P, 'pays again at the next close');
});

test('save/reload between purchase and the next close', () => {
  let b = new Businesses(); b.processClose(3); b.buy(T.id, 3, 10_000);
  b = reload(b);
  assert.equal(b.processClose(4), P);
  b = reload(b);
  assert.equal(b.processClose(4), 0, 'reloading after a paid close does not pay it again');
  assert.equal(b.owned(T.id), 1, 'ownership survives reloads');
});

test('multiple units bought on different days start paying on their own next close', () => {
  const b = new Businesses();
  b.processClose(2); b.buy(T.id, 2, 10_000);           // unit A after close 2
  assert.equal(b.processClose(3), P);                   // A only
  b.buy(T.id, 3, 10_000);                               // unit B after close 3
  assert.equal(b.processClose(4), 2 * P);               // A + B
  b.buy(T.id, 4, 10_000); b.buy(T.id, 4, 10_000);       // C, D after close 4
  assert.equal(b.processClose(5), 4 * P);
});

test('repeat prices escalate; payout per unit is fixed', () => {
  const b = new Businesses(), costs = [];
  for (let i = 0; i < 4; i++) costs.push(b.buy(T.id, 1, 1e9).cost);
  for (let i = 1; i < costs.length; i++) assert.ok(costs[i] > costs[i - 1], 'each unit costs more');
  assert.equal(costs[0], T.basePrice);
  assert.equal(costs[1], Math.round(T.basePrice * T.priceGrowth * 100) / 100);
  assert.equal(b.dailyIncome(), 4 * P);
});

test('cash is the only gate', () => {
  const b = new Businesses();
  assert.equal(b.buy(T.id, 1, T.basePrice - 0.01).ok, false);
  assert.equal(b.buy(T.id, 1, T.basePrice).ok, true);
});

test('no offline earnings: skipped days pay nothing, a later close pays one day', () => {
  const b = new Businesses(); b.processClose(4); b.buy(T.id, 4, 10_000);
  assert.equal(b.processClose(9), P, 'one close = one payout, even if days 5-8 never ran');
  assert.equal(b.totalPaid, P);
});

test('starter office: income must be strictly greater than rent, cash >= move-in', () => {
  const O = BUSINESS_CONFIG.starterOffice;
  const cfg = { ...BUSINESS_CONFIG, types: [{ ...T, payoutPerDay: O.rentPerDay, priceGrowth: 1 }] };
  const b = new Businesses(cfg); b.buy(T.id, 1, 1e9);
  let s = b.officeStatus(O.moveIn);
  assert.equal(s.incomeOk, false, 'income equal to rent does not qualify'); assert.equal(s.qualifies, false);
  b.buy(T.id, 1, 1e9);
  s = b.officeStatus(O.moveIn - 0.01);
  assert.equal(s.incomeOk, true); assert.equal(s.cashOk, false); assert.equal(s.qualifies, false);
  s = b.officeStatus(O.moveIn);
  assert.equal(s.qualifies, true);
});

test('game flow with the real market: buy after close N, paid at close N+1, books balance', () => {
  const m = Market.create({}, 'biz-flow', { warmupDays: 5 }), acct = new Account(2500, 'p'), b = new Businesses();
  const playDay = () => { m.startDay(); while (!m.sessionOver()) m.step(); m.endDay(); const pay = b.processClose(m.s.day); if (pay) acct.adjustCash(pay); return pay; };
  assert.equal(playDay(), 0);
  const N = m.s.day, r = b.buy(T.id, N, acct.cash); assert.ok(r.ok); acct.adjustCash(-r.cost);
  assert.equal(b.processClose(N), 0, 'reopening after-hours of day N pays nothing');
  assert.equal(playDay(), P, 'first payout at the next completed close');
  assert.equal(playDay(), P);
  assert.equal(acct.cash, 2500 - T.basePrice + 2 * P);
  assert.deepEqual(acct.check(m), [], 'account books reconcile');
});

// ---------------------------------------------------------------- second investment (ATM)
const V = BUSINESS_CONFIG.types.find((t) => t.id === 'vending'), A = BUSINESS_CONFIG.types.find((t) => t.id === 'atm');
const O = BUSINESS_CONFIG.starterOffice;

test('ATM exists with its own price, payout and repeat curve', () => {
  assert.ok(A, 'ATM configured');
  assert.ok(A.basePrice > V.basePrice, 'ATM ties up more cash');
  assert.notEqual(A.priceGrowth, V.priceGrowth);
  assert.notEqual(A.payoutPerDay / A.basePrice, V.payoutPerDay / V.basePrice, 'different payout per dollar');
});

test('price ladders are independent per type', () => {
  const b = new Businesses();
  b.buy('vending', 1, 1e9); b.buy('vending', 1, 1e9);
  assert.equal(b.nextCost('atm'), A.basePrice, 'buying vending does not move the ATM price');
  b.buy('atm', 1, 1e9);
  assert.equal(b.nextCost('vending'), Math.round(V.basePrice * V.priceGrowth ** 2 * 100) / 100, 'buying an ATM does not move the vending price');
  assert.equal(b.nextCost('atm'), Math.round(A.basePrice * A.priceGrowth * 100) / 100);
});

test('low / exact cash for each type', () => {
  for (const t of [V, A]) {
    const b = new Businesses();
    assert.equal(b.buy(t.id, 1, t.basePrice - 0.01).ok, false, `${t.id}: one cent short`);
    assert.equal(b.buy(t.id, 1, t.basePrice).ok, true, `${t.id}: exact cash`);
    assert.equal(b.buy(t.id, 1, 0).ok, false, `${t.id}: zero cash`);
  }
});

test('each type bought at different closes pays from its own next close', () => {
  const b = new Businesses();
  b.processClose(1); b.buy('vending', 1, 1e9);
  assert.equal(b.processClose(2), V.payoutPerDay);
  b.buy('atm', 2, 1e9);
  assert.equal(b.processClose(2), 0, 'same close again');
  assert.equal(b.processClose(3), V.payoutPerDay + A.payoutPerDay);
  b.buy('atm', 3, 1e9); b.buy('vending', 3, 1e9);
  assert.equal(b.processClose(4), 2 * V.payoutPerDay + 2 * A.payoutPerDay);
});

test('combined guaranteed income: equal to rent never qualifies; strictly greater does', () => {
  const cfg = { ...BUSINESS_CONFIG, types: [{ ...V, payoutPerDay: 15, priceGrowth: 1 }, { ...A, payoutPerDay: 20, priceGrowth: 1 }], starterOffice: { ...O, rentPerDay: 35 } };
  const b = new Businesses(cfg); b.buy('vending', 1, 1e9); b.buy('atm', 1, 1e9);
  let s = b.officeStatus(1e9);
  assert.equal(s.income, 35); assert.equal(s.incomeOk, false, '15 + 20 = rent → not enough'); assert.equal(s.qualifies, false);
  b.buy('vending', 1, 1e9);
  s = b.officeStatus(O.moveIn); assert.equal(s.incomeOk, true); assert.equal(s.qualifies, true);
  s = b.officeStatus(O.moveIn - 0.01); assert.equal(s.cashOk, false); assert.equal(s.qualifies, false, 'move-in cash is a separate condition');
});

test('legacy v1 save (vending only, no payout log) loads, keeps paying and buys ATMs fresh', () => {
  const legacy = { units: [{ type: 'vending', boughtDay: 3, price: 500 }, { type: 'vending', boughtDay: 4, price: 600 }], lastPaidDay: 6, totalPaid: 30, spent: 1100 };
  const b = Businesses.fromJSON(JSON.parse(JSON.stringify(legacy)));
  assert.equal(b.owned('vending'), 2); assert.equal(b.owned('atm'), 0);
  assert.equal(b.processClose(6), 0, 'already-paid close stays paid');
  assert.equal(b.processClose(7), 2 * V.payoutPerDay);
  assert.equal(b.nextCost('vending'), 720); assert.equal(b.nextCost('atm'), A.basePrice);
  assert.equal(Businesses.fromJSON(undefined).units.length, 0, 'save with no business data');
  const odd = Businesses.fromJSON({ units: [{ type: 'retired-type', boughtDay: 1, price: 99 }], lastPaidDay: 1, totalPaid: 0, spent: 99 });
  assert.equal(odd.dailyIncome(), 0, 'unknown type in a save pays nothing and does not crash');
  assert.equal(odd.processClose(2), 0);
});

test('repeated close processing and reloads never duplicate income (both types)', () => {
  let b = new Businesses(); b.processClose(1); b.buy('atm', 1, 1e9); b.buy('vending', 1, 1e9);
  const per = A.payoutPerDay + V.payoutPerDay;
  b = reload(b); assert.equal(b.processClose(2), per);
  for (let i = 0; i < 3; i++) { b = reload(b); assert.equal(b.processClose(2), 0); assert.equal(b.processClose(1), 0); }
  assert.equal(b.totalPaid, per);
});

test('ledger reconciles over 400 random days of buys, closes, repeats and reloads', () => {
  const r = new Rng(12345, 7); let b = new Businesses(), cash = 2500, expectPaid = 0, lastClosed = 0;
  for (let day = 1; day <= 400; day++) {
    const pay = b.processClose(day); cash += pay; lastClosed = day;
    expectPaid += b.units.filter((u) => u.boughtDay < day).reduce((s, u) => s + b.payoutOf(u), 0);
    if (r.chance(0.3)) assert.equal(b.processClose(day), 0, 'repeat close');
    if (r.chance(0.2)) b = reload(b);
    for (const id of ['vending', 'atm']) if (r.chance(0.25)) { const x = b.buy(id, day, cash); if (x.ok) cash -= x.cost; }
    assert.ok(cash >= -1e-9, 'cash never negative');
  }
  assert.ok(Math.abs(b.totalPaid - expectPaid) < 0.01, `paid ${b.totalPaid} vs expected ${expectPaid}`);
  assert.ok(Math.abs(cash - (2500 + b.totalPaid - b.spent)) < 0.01, 'cash = start + paid − spent');
  assert.deepEqual(b.ledgerErrors(), []);
  assert.ok(b.owned('vending') > 0 && b.owned('atm') > 0, 'both types exercised');
});

test('harness ATM variants keep vending unchanged and only swap ATM numbers', () => {
  for (const k of Object.keys(ATM_VARIANTS)) {
    const cfg = configWithATM(k), v = cfg.types.find((t) => t.id === 'vending'), a = cfg.types.find((t) => t.id === 'atm');
    assert.deepEqual(v, V); assert.equal(a.basePrice, ATM_VARIANTS[k].basePrice);
  }
});

test('real market + account with both types: books reconcile through 30 days', () => {
  const m = Market.create({}, 'biz-flow-2', { warmupDays: 5 }), acct = new Account(2500, 'p'), b = new Businesses();
  for (let d = 0; d < 30; d++) {
    m.startDay(); while (!m.sessionOver()) m.step(); m.endDay();
    const pay = b.processClose(m.s.day); if (pay) acct.adjustCash(pay);
    for (const id of ['atm', 'vending']) { const x = b.buy(id, m.s.day, acct.cash - 300); if (x.ok) acct.adjustCash(-x.cost); }
  }
  assert.deepEqual(acct.check(m), []); assert.deepEqual(b.ledgerErrors(), []);
  assert.ok(Math.abs(acct.cash - (2500 + b.totalPaid - b.spent)) < 0.01);
});

for (const r of results) console.log(r.join(' — '));
const failed = results.filter((r) => r[0] === 'FAIL').length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
