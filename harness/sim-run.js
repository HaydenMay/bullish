// Runs one seeded market with many simulated players trading it side by side.
// Player orders never move prices, so every account sees the same market; each account
// has its own buy-side availability and its own random stream.

import { Market } from '../sim/market.js';
import { Account, Availability, research } from '../sim/trading.js';
import { Rng } from '../sim/rng.js';
import { PROFILES } from './strategies.js';
import { Analyst } from '../sim/analyst.js';

export const MILESTONES = [75, 150, 250, 400, 750, 1000, 10000];   // illustrative upgrade prices (trading profit needed)

export function runSeed({ seed, days, config, profiles, sizes, detail = 'standard', warmupDays = 20 }) {
  const market = Market.create(config, seed, { warmupDays });
  const T = market.cfg.ticksPerDay;
  const accounts = [];
  for (const prof of profiles) for (const size of sizes) {
    const P = PROFILES[prof];
    const acc = { prof, size, P, account: new Account(size, `${prof}@${size}`), avail: new Availability(market), rng: new Rng(`${seed}:${prof}:${size}`), state: {},
      equity: [], researchLeft: 0, errors: [], tradesLog: [] };
    if (P.analyst) acc.analyst = new Analyst(`${seed}:${prof}:${size}`, P.analyst);
    acc.ctx = makeCtx(market, acc, T);
    P.onInit?.(acc.ctx);
    accounts.push(acc);
  }
  const days_ = [], events = [], gapSnap = [];
  for (let d = 0; d < days; d++) {
    market.startDay();
    for (const a of accounts) { a.researchLeft = a.P.researchPerDay || 0; a.ctx.day = d; a.ctx.tick = 0; a.analyst?.startDay(); a.P.onDayStart?.(a.ctx); }
    while (!market.sessionOver()) {
      market.step();
      for (const a of accounts) { a.avail.refill(); a.ctx.tick = market.s.tick; a.ctx.tip = a.analyst ? a.analyst.tick(market, a.account.positions) : null; a.P.onTick?.(a.ctx); }
    }
    const rec = market.endDay();
    for (const a of accounts) {
      a.account.writeOffDelisted(market);
      a.analyst?.evaluate(market);
      a.equity.push(a.account.equity(market));
      const errs = a.account.check(market); if (errs.length) a.errors.push({ day: d, errs });
    }
    days_.push(rec);
    const snap = {}; for (const c of market.listed()) snap[c.id] = [Math.log(c.value / market.price(c)), market.price(c)]; gapSnap.push(snap);
    if (detail !== 'summary') for (const e of rec.events) events.push({ kind: 'event', seed, ...e, day: d });
  }
  // value gap today vs. price change over the next 20 days (does mispricing correct?)
  const gapSamples = [];
  for (let d = 0; d + 20 < gapSnap.length; d += 5) for (const [id, [gap, p0]] of Object.entries(gapSnap[d])) {
    const later = gapSnap[d + 20][id]; if (later) gapSamples.push([gap, Math.log(later[1] / p0)]);
  }
  return { seed, market, accounts, days: days_, events, gapSamples };
}

function makeCtx(market, acc, T) {
  const A = acc.account;
  const ctx = {
    T, day: 0, tick: 0, rng: acc.rng, state: acc.state,
    list: () => market.listed().map((c) => market.publicInfo(c)),
    info: (id) => market.publicInfo(market.company(id)),
    cash: () => A.cash, positions: () => A.positions,
    avgCost: (id) => (A.positions[id] ? A.cost[id] / A.positions[id] : 0),
    available: (id) => acc.avail.available(id), maxBuy: (id) => A.maxBuy(market, acc.avail, id),
    buy: (id, n) => { const got = A.buy(market, acc.avail, id, n); if (got) acc.tradesLog.push({ d: ctx.day, t: ctx.tick, side: 'buy', id, n: got, p: market.quote(id), asked: Math.floor(n) }); return got; },
    sell: (id, n) => { const got = A.sell(market, id, n); if (got) acc.tradesLog.push({ d: ctx.day, t: ctx.tick, side: 'sell', id, n: got, p: market.quote(id) }); return got; },
    research: (id) => {
      if (acc.researchLeft <= 0) return null;
      acc.researchLeft -= 1;
      return research(market, id, acc.P.skill ?? 30, acc.rng);
    },
  };
  return ctx;
}

// ------------------------------------------------------------ per-account metrics
export function accountMetrics(a) {
  const eq = a.equity, start = a.account.startCash, n = eq.length;
  let peak = start, maxDD = 0, maxEq = start, minEq = start;
  for (const v of eq) { peak = Math.max(peak, v); maxDD = Math.max(maxDD, 1 - v / peak); maxEq = Math.max(maxEq, v); minEq = Math.min(minEq, v); }
  const final = eq[n - 1] ?? start;
  const milestones = {};
  for (const m of MILESTONES) { const i = eq.findIndex((v) => v - start >= m); milestones[m] = i < 0 ? null : i + 1; }
  // progression drought: longest stretch of days without reaching a new profit high (as a share of the run)
  let best = start, lastNew = 0, longest = 0;
  eq.forEach((v, i) => { if (v > best * 1.01) { best = v; longest = Math.max(longest, i - lastNew); lastNew = i; } });
  longest = Math.max(longest, n - 1 - lastNew);
  const buysAsked = a.tradesLog.filter((t) => t.side === 'buy').length;
  return {
    prof: a.prof, size: a.size, final, ret: final / start - 1, maxDD, maxMultiple: maxEq / start, minMultiple: minEq / start,
    trades: a.account.trades, tradesPerDay: a.account.trades / n, fees: a.account.fees,
    limitHits: a.account.limitHits, limitHitRate: buysAsked ? a.account.limitHits / (buysAsked + a.account.rejected) : 0,
    milestones, longestDrought: longest, errors: a.errors.length,
  };
}

// ------------------------------------------------------------ market sanity metrics
export function marketMetrics(run) {
  const byTier = {}, rets = {}, sectorOf = {}, tierOf = {};
  for (const c of run.market.s.companies) { sectorOf[c.id] = c.sector; tierOf[c.id] = c.tier; }
  for (const d of run.days) for (const c of d.companies) {
    if (!c.listed && !c.events.length) continue;
    (byTier[tierOf[c.id]] ||= []).push(c.ret);
    (rets[c.id] ||= {})[d.day] = c.ret;
  }
  const tiers = {};
  for (const [t, arr] of Object.entries(byTier)) tiers[t] = { dailySd: sd(arr), maxAbsDaily: Math.max(...arr.map(Math.abs)), up: arr.filter((x) => x > 0).length / arr.length };
  // sector co-movement: average correlation within vs across sectors
  const ids = Object.keys(rets).filter((id) => Object.keys(rets[id]).length > 20);
  let wi = [], ac = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const r = corr(rets[ids[i]], rets[ids[j]]); if (r == null) continue;
    (sectorOf[ids[i]] === sectorOf[ids[j]] ? wi : ac).push(r);
  }
  const ev = {}; for (const d of run.days) for (const e of d.events) ev[e.type] = (ev[e.type] || 0) + 1;
  const regimes = {}; for (const d of run.days) regimes[d.regime] = (regimes[d.regime] || 0) + 1;
  // does mispricing correct over time? (the thing research is supposed to exploit)
  const gapPred = valueGapPredictiveness(run);
  const pool = {}; for (const c of run.market.listed()) (pool[c.tier] ||= []).push(c.volEma * run.market.cfg.availability.poolTicksOfVolume * run.market.price(c));
  for (const [t, arr] of Object.entries(pool)) if (tiers[t]) tiers[t].availableDollars = quantile(arr, 0.5);
  return { tiers, corrWithinSector: mean(wi), corrAcrossSectors: mean(ac), events: ev, regimeDays: regimes, delisted: run.market.s.companies.filter((c) => !c.listed).length, valueGapPredictiveness: gapPred };
}

function valueGapPredictiveness(run) { return run.gapSamples ? corrArr(run.gapSamples.map((s) => s[0]), run.gapSamples.map((s) => s[1])) : null; }

export const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
export const sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
export function quantile(a, q) { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const i = (s.length - 1) * q, lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); }
function corr(a, b) { const ks = Object.keys(a).filter((k) => k in b); if (ks.length < 20) return null; return corrArr(ks.map((k) => a[k]), ks.map((k) => b[k])); }
function corrArr(x, y) { const mx = mean(x), my = mean(y); let n = 0, dx = 0, dy = 0; for (let i = 0; i < x.length; i++) { n += (x[i] - mx) * (y[i] - my); dx += (x[i] - mx) ** 2; dy += (y[i] - my) ** 2; } return dx && dy ? n / Math.sqrt(dx * dy) : null; }
