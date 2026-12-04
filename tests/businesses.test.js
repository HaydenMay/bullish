// First business v1: deterministic acceptance + smoke tests. Run: node tests/businesses.test.js
import assert from 'node:assert/strict';
import { Businesses, BUSINESS_CONFIG } from '../sim/businesses.js';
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

for (const r of results) console.log(r.join(' — '));
const failed = results.filter((r) => r[0] === 'FAIL').length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
