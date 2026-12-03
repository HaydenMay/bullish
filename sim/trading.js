// Trading rules (Hayden's model):
//  - Buying: each stock has "shares available now" at exactly the listed price. Buys are capped
//    by that and by cash. Availability refills during the session from the stock's own trading
//    volume, so busy stocks effectively never run out and tiny ones do. Each player (account)
//    has their own availability, and refills come from simulation time only (never clicks,
//    pausing, screen changes or save/load).
//  - Selling: unlimited, at the listed price.
//  - Player orders never move the public price.

export class Availability {
  constructor(market) {
    this.m = market; this.pool = {};
    for (const c of market.listed()) this.pool[c.id] = this.max(c);
  }
  max(c) { return c.volEma * this.m.cfg.availability.poolTicksOfVolume; }
  available(id) {
    const c = this.m.company(id);
    if (!c || !c.listed) return 0;
    if (this.pool[id] == null) this.pool[id] = this.max(c);
    return Math.max(0, Math.floor(Math.min(this.pool[id], this.max(c))));
  }
  refill() {   // call once per simulation tick
    const A = this.m.cfg.availability;
    for (const c of this.m.listed()) {
      const cur = this.pool[c.id] == null ? this.max(c) : this.pool[c.id];
      this.pool[c.id] = Math.min(this.max(c), cur + c.tickVolume * A.refillTicksOfVolume);
    }
  }
  consume(id, shares) { this.pool[id] = Math.max(0, (this.pool[id] ?? 0) - shares); }
  toJSON() { return { pool: { ...this.pool } }; }
  static fromJSON(market, o) { const a = new Availability(market); a.pool = { ...o.pool }; return a; }
}

export class Account {
  constructor(cash, name = 'player') {
    this.name = name; this.startCash = cash; this.cash = cash; this.positions = {}; this.cost = {};
    this.fees = 0; this.buyFees = 0; this.realized = 0; this.trades = 0; this.buys = 0; this.sells = 0; this.limitHits = 0; this.rejected = 0;
    this.otherNet = 0;   // money in/out from outside trading (side hustle, later rent etc.)
  }

  // cash moved by non-trading systems; refuses to go negative
  adjustCash(amount) {
    if (this.cash + amount < -1e-9) return false;
    this.cash += amount; this.otherNet = (this.otherNet || 0) + amount; return true;
  }

  // largest buy right now: cash after the fee, capped by availability
  maxBuy(market, avail, id) {
    const p = market.quote(id);
    if (p <= 0) return 0;
    const fee = market.cfg.trading.feePerTrade;
    return Math.max(0, Math.min(Math.floor((this.cash - fee) / p), avail.available(id)));
  }

  buy(market, avail, id, shares) {
    shares = Math.floor(shares);
    const p = market.quote(id), fee = market.cfg.trading.feePerTrade;
    if (shares <= 0 || p <= 0) { this.rejected++; return 0; }
    const affordable = Math.max(0, Math.floor((this.cash - fee) / p)), av = avail.available(id);
    const n = Math.min(shares, affordable, av);
    if (shares > av && av < affordable) this.limitHits++;      // the availability limit is what stopped them
    if (n <= 0) { this.rejected++; return 0; }
    this.cash -= n * p + fee; this.fees += fee; this.buyFees += fee;
    this.positions[id] = (this.positions[id] || 0) + n; this.cost[id] = (this.cost[id] || 0) + n * p;
    avail.consume(id, n); this.trades++; this.buys++;
    return n;
  }

  sell(market, id, shares) {
    const have = this.positions[id] || 0; shares = Math.min(Math.floor(shares), have);
    const p = market.quote(id);
    if (shares <= 0) { this.rejected++; return 0; }
    const fee = Math.min(market.cfg.trading.feePerTrade, shares * p);   // a fee never exceeds what the sale brings in
    const avgCost = this.cost[id] / have;
    this.cash += shares * p - fee; this.fees += fee;
    this.realized += shares * (p - avgCost) - fee;
    this.positions[id] = have - shares; this.cost[id] -= avgCost * shares;
    if (this.positions[id] <= 0) { delete this.positions[id]; delete this.cost[id]; }
    this.trades++; this.sells++;
    return shares;
  }

  // delisted (bankrupt) holdings are worth nothing; write them off
  writeOffDelisted(market) {
    for (const id of Object.keys(this.positions)) {
      const c = market.company(+id);
      if (!c.listed) { this.realized -= this.cost[id]; delete this.positions[id]; delete this.cost[id]; }
    }
  }

  holdingsValue(market) { let v = 0; for (const [id, n] of Object.entries(this.positions)) v += n * market.quote(+id); return v; }
  equity(market) { return this.cash + this.holdingsValue(market); }

  // invariants: never negative, and the books reconcile
  check(market) {
    const errs = [];
    if (this.cash < -1e-6) errs.push(`negative cash ${this.cash}`);
    for (const [id, n] of Object.entries(this.positions)) if (n < 0 || !Number.isInteger(n)) errs.push(`bad shares ${id}:${n}`);
    let unreal = 0; for (const [id, n] of Object.entries(this.positions)) unreal += n * market.quote(+id) - this.cost[id];
    const expected = this.startCash + this.realized + unreal - this.buyFees + (this.otherNet || 0);   // buy fees aren't in cost basis
    const eq = this.equity(market);
    if (Math.abs(expected - eq) > 1e-6 * Math.max(1, Math.abs(eq)) + 0.01) errs.push(`books don't reconcile: equity ${eq.toFixed(2)} vs ${expected.toFixed(2)}`);
    return errs;
  }
}

// Research: noisy estimates of hidden state, better with skill. Uses only the present
// (never future events or rolls). Personality bias is added on top by the caller.
export function research(market, id, skill, rng) {
  const R = market.cfg.research, c = market.company(id), k = Math.max(0, Math.min(100, skill)) / 100;
  const lerp = (a, b) => a + (b - a) * k;
  const p = market.quote(id);
  const gap = Math.log(c.value / p) + rng.normal() * lerp(R.valueGapNoiseAtZero, R.valueGapNoiseAtFull);
  const trendRight = rng.chance(lerp(R.trendReadAtZero, R.trendReadAtFull));
  const trend = trendRight ? c.trend : rng.pick(['improving', 'stable', 'declining'].filter((t) => t !== c.trend));
  const warnings = [];
  const catchP = lerp(R.warningCatchAtZero, R.warningCatchAtFull);
  if (c.margin < 0 && c.runway < 8 && rng.chance(catchP)) warnings.push('cash running low');
  if (c.sentiment > 0.3 && rng.chance(catchP)) warnings.push('price far ahead of the business');
  if (c.quality < 0.3 && rng.chance(catchP * 0.6)) warnings.push('weak management');
  return { id, day: market.s.day, valueGap: gap, trend, warnings };
}
