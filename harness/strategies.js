// Simulated player types. They are test policies, not predictions of real players.
// They only see public info (plus their own research results); never hidden values or
// future events. Each gets a ctx:
//   ctx.list()  public info for listed companies     ctx.info(id)
//   ctx.day ctx.tick ctx.T (ticks per day)           ctx.rng (own seeded stream)
//   ctx.cash() ctx.positions() ctx.avgCost(id)       ctx.maxBuy(id) ctx.available(id)
//   ctx.buy(id, shares) ctx.sell(id, shares)         ctx.research(id) -> estimate or null (capacity-limited)

const pct = (a, b) => (b > 0 ? a / b - 1 : 0);
const spend = (ctx, id, frac) => { const p = ctx.info(id).price; return Math.floor((ctx.cash() * frac) / p); };
const holdings = (ctx) => Object.entries(ctx.positions()).map(([id, n]) => ({ id: +id, n }));

function myAnalystProfile(analyst) {
  return {
    analyst,
    onInit(ctx) { ctx.state.boughtDay = {}; },
    onTick(ctx) {
      for (const h of holdings(ctx)) if (ctx.day - (ctx.state.boughtDay[h.id] ?? ctx.day) >= 15) ctx.sell(h.id, h.n);
      const t = ctx.tip; if (!t) return;
      if (t.dir === 'sell' && ctx.positions()[t.company]) ctx.sell(t.company, ctx.positions()[t.company]);
      if (t.dir === 'buy' && holdings(ctx).length < 5) { const n = ctx.buy(t.company, spend(ctx, t.company, 0.25)); if (n) ctx.state.boughtDay[t.company] = ctx.day; }
    },
  };
}

export const PROFILES = {
  // baseline: random trades
  random: {
    onTick(ctx) {
      if (ctx.tick === ctx.state.buyAt && ctx.rng.chance(0.5)) {
        const c = ctx.rng.pick(ctx.list());
        if (c) ctx.buy(c.id, spend(ctx, c.id, ctx.rng.range(0.1, 0.4)));
      }
      if (ctx.tick === ctx.state.sellAt) for (const h of holdings(ctx)) if (ctx.rng.chance(0.25)) ctx.sell(h.id, h.n);
    },
    onDayStart(ctx) { ctx.state.buyAt = ctx.rng.int(1, ctx.T - 2); ctx.state.sellAt = ctx.rng.int(1, ctx.T - 2); },
  },

  // benchmark: buy the big companies on day one and hold
  passive: {
    onTick(ctx) {
      if (ctx.state.done || ctx.tick !== 1) return;
      const big = ctx.list().filter((c) => c.marketCap >= 2e9);
      for (const c of big) ctx.buy(c.id, spend(ctx, c.id, 1 / (big.length - big.indexOf(c))));
      ctx.state.done = true;
    },
  },

  // chases today's biggest gainer, simple take-profit / stop-loss
  beginner: {
    onTick(ctx) {
      if (ctx.tick % 6 === 0) for (const h of holdings(ctx)) {
        const ch = pct(ctx.info(h.id).price, ctx.avgCost(h.id));
        if (ch > 0.12 || ch < -0.1) ctx.sell(h.id, h.n);
      }
      if (ctx.tick === Math.floor(ctx.T / 3) && holdings(ctx).length < 3) {
        const top = ctx.list().map((c) => ({ c, ch: pct(c.price, c.prevClose) })).filter((x) => x.ch > 0.03).sort((a, b) => b.ch - a.ch)[0];
        if (top) ctx.buy(top.c.id, spend(ctx, top.c.id, 0.3));
      }
    },
  },

  // intraday momentum: buy strength with volume, tight exits, flat by the close
  dayTrader: {
    onDayStart(ctx) { ctx.state.peak = {}; },
    onTick(ctx) {
      for (const h of holdings(ctx)) {
        const p = ctx.info(h.id).price, pk = (ctx.state.peak[h.id] = Math.max(ctx.state.peak[h.id] || 0, p));
        if (p < pk * 0.985 || pct(p, ctx.avgCost(h.id)) > 0.04 || ctx.tick >= ctx.T - 2) ctx.sell(h.id, h.n);
      }
      if (ctx.tick < 10 || ctx.tick > ctx.T - 8 || ctx.tick % 6 !== 0 || holdings(ctx).length >= 3) return;
      const pick = ctx.list().map((c) => {
        const volRatio = c.volume / Math.max(1, c.avgTickVolume * (ctx.tick + 1));
        return { c, ch: pct(c.price, c.open), volRatio };
      }).filter((x) => x.ch > 0.02 && x.volRatio > 1.2 && !ctx.positions()[x.c.id]).sort((a, b) => b.ch - a.ch)[0];
      if (pick) ctx.buy(pick.c.id, spend(ctx, pick.c.id, 0.25));
    },
  },

  // public value: cheap on reported earnings, growing, not running out of cash; weekly rebalance
  investor: {
    onTick(ctx) {
      if (ctx.tick !== 10 || ctx.day % 5 !== 0) return;
      const ok = ctx.list().filter((c) => c.pe && c.pe > 0 && c.reported && c.reported.growth > 0 && (c.reported.runway == null || c.reported.runway > 8));
      const ranked = ok.sort((a, b) => a.pe - b.pe), keep = new Set(ranked.slice(0, 8).map((c) => c.id)), buy = ranked.slice(0, 4);
      for (const h of holdings(ctx)) if (!keep.has(h.id)) ctx.sell(h.id, h.n);
      const want = buy.filter((c) => !ctx.positions()[c.id]);
      want.forEach((c, i) => ctx.buy(c.id, spend(ctx, c.id, 1 / (want.length - i))));
    },
  },

  // follows the player's own hired analyst (tips arrive as ctx.tip); exits on a sell tip or after 15 days
  followMyAnalyst: myAnalystProfile({ name: 'Jordan', personality: 'optimist', skill: 40 }),
  followMyAnalystPro: myAnalystProfile({ name: 'Sam', personality: 'steady', skill: 80 }),

  // blindly follows the public analysts: holds the 4 most-loved stocks with room to their price target; checks every 2 days
  followAnalysts: {
    onTick(ctx) {
      if (ctx.tick !== 5 || ctx.day % 2 !== 0) return;
      const score = (c) => c.analysts.buyShare + 0.5 * Math.log(c.analysts.avgTarget / c.price);
      const ok = ctx.list().filter((c) => c.analysts && c.analysts.count > 0 && c.analysts.buyShare >= 0.6 && c.analysts.avgTarget > c.price * 1.05);
      const ranked = ok.sort((a, b) => score(b) - score(a)), keep = new Set(ranked.slice(0, 6).map((c) => c.id)), buy = ranked.slice(0, 4);
      for (const h of holdings(ctx)) if (!keep.has(h.id)) ctx.sell(h.id, h.n);
      const want = buy.filter((c) => !ctx.positions()[c.id]);
      want.forEach((c, i) => ctx.buy(c.id, spend(ctx, c.id, 1 / (want.length - i))));
    },
  },

  // research-informed (an analyst-level skill): uses noisy estimates of value gap, trend and warnings
  researcher: researchProfile({ skill: 60, perDay: 3, label: 'analyst' }),
  // the player's own research early in the game: weaker and slower
  selfResearch: researchProfile({ skill: 30, perDay: 2, label: 'self' }),

  // concentrated bets on hot small stocks
  gambler: {
    onTick(ctx) {
      for (const h of holdings(ctx)) {
        const ch = pct(ctx.info(h.id).price, ctx.avgCost(h.id)), age = ctx.day - (ctx.state.boughtDay[h.id] ?? ctx.day);
        if (ch > 0.3 || ch < -0.25 || age >= 5) ctx.sell(h.id, h.n);
      }
      if (ctx.tick !== 20 || holdings(ctx).length >= 2) return;
      const hot = ctx.list().filter((c) => c.marketCap < 2e9).map((c) => ({ c, s: pct(c.price, c.prevClose) * (c.volume / Math.max(1, c.avgTickVolume * 21)) }))
        .sort((a, b) => b.s - a.s)[0];
      if (hot && hot.s > 0) { const n = ctx.buy(hot.c.id, spend(ctx, hot.c.id, 0.6)); if (n) ctx.state.boughtDay[hot.c.id] = ctx.day; }
    },
    onInit(ctx) { ctx.state.boughtDay = {}; },
  },
};

function researchProfile({ skill, perDay, label }) {
  return {
    skill, researchPerDay: perDay, label,
    onInit(ctx) { ctx.state.notes = {}; ctx.state.cursor = 0; },
    onDayStart(ctx) {
      // research a few companies a day: rotate through the market, prioritizing big movers and holdings
      const list = ctx.list(), held = new Set(holdings(ctx).map((h) => h.id));
      const movers = [...list].sort((a, b) => Math.abs(pct(b.price, b.prevClose)) - Math.abs(pct(a.price, a.prevClose))).slice(0, 2).map((c) => c.id);
      const queue = [...held, ...movers];
      for (let i = 0; i < list.length && queue.length < perDay * 2; i++) queue.push(list[(ctx.state.cursor + i) % list.length].id);
      ctx.state.cursor = (ctx.state.cursor + perDay) % Math.max(1, list.length);
      for (const id of [...new Set(queue)]) { const est = ctx.research(id); if (est) ctx.state.notes[id] = est; }
    },
    onTick(ctx) {
      if (ctx.tick !== 12) return;
      const notes = ctx.state.notes, fresh = (n) => n && ctx.day - n.day <= 15;
      for (const h of holdings(ctx)) {
        const n = notes[h.id];
        if (!fresh(n) || n.valueGap < 0.03 || n.warnings.length || n.trend === 'declining') ctx.sell(h.id, h.n);
      }
      const picks = ctx.list().map((c) => ({ c, n: notes[c.id] }))
        .filter(({ c, n }) => fresh(n) && n.valueGap > 0.15 && !n.warnings.length && n.trend !== 'declining' && !ctx.positions()[c.id])
        .sort((a, b) => (b.n.valueGap + (b.n.trend === 'improving' ? 0.1 : 0)) - (a.n.valueGap + (a.n.trend === 'improving' ? 0.1 : 0)));
      const slots = Math.max(0, 5 - holdings(ctx).length);
      picks.slice(0, slots).forEach((x, i, arr) => ctx.buy(x.c.id, spend(ctx, x.c.id, 1 / (slots - i))));
    },
  };
}
