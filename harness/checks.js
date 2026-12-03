// Integrity and exploit checks. Run on their own (`node harness/checks.js`) or inside every batch.
import { Market } from '../sim/market.js';
import { Account, Availability } from '../sim/trading.js';
import { fileURLToPath } from 'node:url';

function runDays(m, n, onTick) { for (let i = 0; i < n; i++) { m.startDay(); while (!m.sessionOver()) { m.step(); onTick?.(); } m.endDay(); } }
function fingerprint(m) { let h = 0; for (const c of m.s.companies) for (const k of c.history) h = (h * 31 + Math.round(k.c * 1e5) + k.v) % 2147483647; return `${h}:${m.s.day}:${m.s.companies.length}`; }

export function runChecks(overrides = {}) {
  const results = [];
  const add = (name, pass, detail) => results.push({ name, pass, detail });

  // 1. determinism: same seed, same market
  { const a = Market.create(overrides, 'det', { warmupDays: 5 }), b = Market.create(overrides, 'det', { warmupDays: 5 });
    runDays(a, 30); runDays(b, 30);
    add('Same seed gives the same market', fingerprint(a) === fingerprint(b), `${fingerprint(a)} vs ${fingerprint(b)}`); }

  // 2. save/resume between days and mid-session gives identical results
  { const straight = Market.create(overrides, 'save', { warmupDays: 5 }); runDays(straight, 40);
    let m = Market.create(overrides, 'save', { warmupDays: 5 }); runDays(m, 20);
    m = Market.fromJSON(JSON.parse(JSON.stringify(m.toJSON())));
    m.startDay(); for (let i = 0; i < 30; i++) m.step();
    m = Market.fromJSON(JSON.parse(JSON.stringify(m.toJSON())));          // save in the middle of a session
    while (!m.sessionOver()) m.step(); m.endDay(); runDays(m, 19);
    add('Save and resume (between days and mid-session) changes nothing', fingerprint(m) === fingerprint(straight), `${fingerprint(m)} vs ${fingerprint(straight)}`); }

  // 3. splitting a buy in the same moment can't beat the availability limit
  { const m = Market.create(overrides, 'split', { warmupDays: 5 }); m.startDay(); m.step();
    const penny = m.listed().find((c) => c.tier === 'penny') || m.listed()[0];
    const a1 = new Account(1e9), v1 = new Availability(m), a2 = new Account(1e9), v2 = Availability.fromJSON(m, v1.toJSON());
    const one = a1.buy(m, v1, penny.id, 1e12);
    let many = 0; for (let i = 0; i < 50; i++) many += a2.buy(m, v2, penny.id, 1e12 / 50);
    add('Splitting an order in the same moment gets no extra shares', many === one, `one order ${one} vs 50 small orders ${many}`); }

  // 4. buy then sell in the same moment only loses the fees
  { const m = Market.create(overrides, 'trip', { warmupDays: 5 }); m.startDay(); m.step();
    const c = m.listed()[0], a = new Account(10000), v = new Availability(m);
    const n = a.buy(m, v, c.id, 50); a.sell(m, c.id, n);
    const loss = 10000 - a.cash, fees = 2 * m.cfg.trading.feePerTrade;
    add('Instant buy-and-sell only costs the fees', Math.abs(loss - fees) < 1e-6, `lost $${loss.toFixed(4)}, fees $${fees.toFixed(2)}`); }

  // 5. availability refills from simulation time only (not from clicks/pausing/save-load)
  { const m = Market.create(overrides, 'refill', { warmupDays: 5 }); m.startDay(); m.step();
    const c = m.listed().find((x) => x.tier === 'penny') || m.listed()[0], a = new Account(1e9), v = new Availability(m);
    a.buy(m, v, c.id, 1e12); const after = v.available(c.id);
    const reloaded = Availability.fromJSON(m, JSON.parse(JSON.stringify(v.toJSON())));
    const noTime = reloaded.available(c.id);
    m.step(); v.refill(); const later = v.available(c.id);
    add('Availability only refills as simulation time passes', after === 0 && noTime === 0 && later > 0, `after buy ${after}, after save/load ${noTime}, after one tick ${later}`); }

  // 6. selling is unlimited
  { const m = Market.create(overrides, 'sell', { warmupDays: 5 }); m.startDay(); m.step();
    const c = m.listed()[0], a = new Account(1e9), v = new Availability(m);
    let held = 0; for (let i = 0; i < 40; i++) { m.step(); v.refill(); held += a.buy(m, v, c.id, 1e12); }
    const sold = a.sell(m, c.id, held);
    add('A huge position sells all at once', sold === held && held > 0, `held ${held}, sold ${sold}`); }

  // 7. cause log adds up to the actual moves
  { const m = Market.create(overrides, 'cause', { warmupDays: 0 }); let worst = 0;
    for (let i = 0; i < 30; i++) { m.startDay(); while (!m.sessionOver()) m.step(); const r = m.endDay();
      for (const c of r.companies) { const s = Object.values(c.cause).reduce((x, y) => x + y, 0); worst = Math.max(worst, Math.abs(s - c.ret)); } }
    add('"Why it moved" adds up to the actual move', worst < 1e-3, `largest gap ${worst.toExponential(2)} (rounding)`); }

  // 8. player orders don't move the public price
  { const a = Market.create(overrides, 'impact', { warmupDays: 5 }), b = Market.create(overrides, 'impact', { warmupDays: 5 });
    const acc = new Account(1e9), v = new Availability(a);
    a.startDay(); b.startDay();
    while (!a.sessionOver()) { a.step(); b.step(); v.refill(); for (const c of a.listed()) acc.buy(a, v, c.id, 1e9); }
    a.endDay(); b.endDay();
    add('Player trades never move prices', fingerprint(a) === fingerprint(b), 'bought everything available all day in one copy of the market'); }

  return results;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = runChecks();
  for (const x of r) console.log(`${x.pass ? 'PASS' : 'FAIL'}  ${x.name}  (${x.detail})`);
  process.exit(r.every((x) => x.pass) ? 0 : 1);
}
