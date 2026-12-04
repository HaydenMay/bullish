// Human-like player personas for harness v2 (pacing + strategy discovery).
// Unlike the v1 bots they:
//   - only look at the market on "checks" (a few seconds apart, with jitter), like a person glancing at a phone
//   - keep a short watchlist and mostly react to news on stocks they own or watch, a check or two late
//   - read public clues imperfectly (sometimes misjudge business health)
//   - have habits: profit targets, stop-losses (or refusing to sell losers), FOMO, panic
//   - use the side systems like players do: BoxDrop boxes and asking their analyst
// They NEVER see hidden values. Analyst answers are the only window into hidden state, same as the game.
//
// ctx (see pacing.js): day tick T rng state | list() info(id) cash() positions() avgCost(id) maxBuy(id)
//   buy(id, shares) sell(id, shares) worth() | news() → headlines since my last check
//   boxes: box.shop, box.order(id), box.openAll(), box.list(item, markup), box.dealer(item), box.owned()
//   analyst: ask(kind, id), answers() → newly ready answers (each read once)

import { healthScore } from '../sim/market.js';

const spendShares = (ctx, id, frac) => Math.floor((ctx.cash() * frac) / ctx.info(id).price);
const holdings = (ctx) => Object.entries(ctx.positions()).map(([id, n]) => ({ id: +id, n }));
const gain = (ctx, id) => { const a = ctx.avgCost(id); return a ? ctx.info(id).price / a - 1 : 0; };
const dayMove = (i) => (i.prevClose ? i.price / i.prevClose - 1 : 0);

// a person's read of "is this company healthy?" — right most of the time, not always
function seemsHealthy(ctx, i, misread = 0.15) {
  const rep = i.reported, h = rep ? healthScore(rep.margin, rep.growth, rep.runway) : 0.5;
  const good = h >= 0.55 || i.products.hits > i.products.flops;
  return ctx.rng.chance(misread) ? !good : good;
}

// shared habit: manage what I own (profit target, stop-loss, max hold)
function manage(ctx, H) {
  for (const h of holdings(ctx)) {
    const g = gain(ctx, h.id), age = ctx.day - (ctx.state.bought?.[h.id] ?? ctx.day);
    if (g >= H.takeProfit) ctx.sell(h.id, h.n, 'take profit');
    else if (H.stopLoss != null && g <= -H.stopLoss) ctx.sell(h.id, h.n, 'stop loss');
    else if (H.maxHoldDays && age >= H.maxHoldDays) ctx.sell(h.id, h.n, 'held long enough');
  }
}
function buyIt(ctx, id, frac, why) {
  const n = ctx.buy(id, Math.min(ctx.maxBuy(id), spendShares(ctx, id, frac)), why);
  if (n) (ctx.state.bought ||= {})[id] = ctx.day;
  return n;
}
// shared habit: run the box side hustle
function hustle(ctx, B) {
  const { box } = ctx;
  box.openAll();
  for (const it of box.owned()) if (it.status === 'owned') {
    if (it.stars <= B.dumpBelowStars) box.dealer(it);
    else box.list(it, B.markup);
  }
  if (ctx.cash() < B.keepCash) return;
  for (const id of B.buy) if (box.shop.stock[id] > 0 && ctx.cash() - box.shop.price(id) >= B.keepCash && ctx.rng.chance(B.buyChance)) box.order(id);
}

export const PERSONAS = {
  // Hayden's own playstyle from the playtests: launch hunter, loads up on pennies, flips boxes, hates selling small wins
  launchHunter: {
    label: 'Launch hunter (Hayden-like)', checkEvery: [3, 7],
    habits: { takeProfit: 0.25, stopLoss: 0.2, maxHoldDays: 12 },
    boxes: { buy: ['thrift', 'sneaker'], buyChance: 0.5, keepCash: 600, markup: 1.0, dumpBelowStars: 0 },
    onCheck(ctx) {
      manage(ctx, this.habits);
      for (const e of ctx.news()) {
        if (e.type === 'product' && ctx.positions()[e.company]) ctx.sell(e.company, ctx.positions()[e.company], 'sold the reveal');
        if (e.type === 'productAnnounced' && !ctx.positions()[e.company]) {
          const i = ctx.info(e.company);
          if (seemsHealthy(ctx, i)) buyIt(ctx, e.company, i.marketCap < 1e8 ? 0.35 : 0.2, 'launch looks good');
        }
      }
    },
    onDayStart(ctx) { hustle(ctx, this.boxes); },
    onCheckSide(ctx) { hustle(ctx, this.boxes); },
  },
  // plays a few minutes, trusts the analyst, holds a while, no side hustle
  casual: {
    label: 'Casual analyst fan', checkEvery: [15, 30], analystFromStart: true,
    habits: { takeProfit: 0.2, stopLoss: null, maxHoldDays: 20 },
    onDayStart(ctx) { if (ctx.day % 2 === 0) ctx.ask('ideas'); },
    onCheck(ctx) {
      manage(ctx, this.habits);
      for (const a of ctx.answers()) {
        if (a.dir === 'buy' && a.company != null && holdings(ctx).length < 4) buyIt(ctx, a.company, 0.3, 'analyst said so');
        if (a.dir === 'sell' && ctx.positions()[a.company]) ctx.sell(a.company, ctx.positions()[a.company], 'analyst said sell');
      }
    },
  },
  // lives on BoxDrop; doesn't trade stocks
  boxGrinder: {
    label: 'Box grinder', checkEvery: [3, 6],
    boxes: { buy: ['thrift', 'sneaker', 'estate'], buyChance: 0.8, keepCash: 150, markup: 1.1, dumpBelowStars: 0 },
    onDayStart(ctx) { hustle(ctx, this.boxes); },
    onCheck(ctx) { hustle(ctx, this.boxes); },
  },
  // reads the numbers weekly, buys healthy + cheap, holds
  valueInvestor: {
    label: 'Value investor', checkEvery: [20, 40],
    habits: { takeProfit: 0.4, stopLoss: 0.25, maxHoldDays: 60 },
    onCheck(ctx) {
      manage(ctx, this.habits);
      if (ctx.day % 5 !== 0 || ctx.state.shopped === ctx.day) return;   // shops for stocks once a week, at the first look of the day
      ctx.state.shopped = ctx.day;
      const picks = ctx.list().filter((i) => i.pe && i.pe > 0 && i.pe < 18 && seemsHealthy(ctx, i, 0.1) && !ctx.positions()[i.id]).sort((a, b) => a.pe - b.pe).slice(0, 2);
      for (const i of picks) if (holdings(ctx).length < 6) buyIt(ctx, i.id, 0.3, 'cheap and healthy');
    },
  },
  // FOMO into big movers, panics out of drops, loves pennies
  hypeChaser: {
    label: 'Hype chaser', checkEvery: [2, 5],
    habits: { takeProfit: 0.15, stopLoss: 0.08, maxHoldDays: 5 },
    onCheck(ctx) {
      manage(ctx, this.habits);
      if (holdings(ctx).length >= 3) return;
      const hot = ctx.list().filter((i) => dayMove(i) > 0.08 && !ctx.positions()[i.id]).sort((a, b) => dayMove(b) - dayMove(a))[0];
      if (hot && ctx.rng.chance(0.5)) buyIt(ctx, hot.id, 0.4, 'FOMO');
    },
  },
  // watches all day: chases big news that lands during the session (earnings beats, launch hits),
  // ignores small headlines (they tend to fade), flat by the close
  dayTrader: {
    label: 'Headline day trader', checkEvery: [1, 3],
    onCheck(ctx) {
      for (const h of holdings(ctx)) { const g = gain(ctx, h.id); if (g < -0.04 || ctx.tick > ctx.T - 3) ctx.sell(h.id, h.n, g > 0 ? 'closed out green' : 'cut it'); }
      if (ctx.tick > ctx.T - 8) return;
      for (const e of ctx.news()) {
        if (e.tick === 0 || e.company == null || ctx.positions()[e.company] || holdings(ctx).length >= 3) continue;
        const big = (e.type === 'earnings' && /beats/.test(e.headline)) || (e.type === 'product' && /is a hit/.test(e.headline));
        if (big) buyIt(ctx, e.company, 0.33, 'chased big news');
      }
    },
  },
  // asks the analyst all day about owned + ideas; follows them
  analystPower: {
    label: 'Analyst power user', checkEvery: [3, 8], analystFromStart: true,
    habits: { takeProfit: 0.3, stopLoss: 0.15, maxHoldDays: 15 },
    onDayStart(ctx) { ctx.ask('ideas'); for (const h of holdings(ctx)) ctx.ask('stock', h.id); },
    onCheck(ctx) {
      manage(ctx, this.habits);
      for (const a of ctx.answers()) {
        if (a.dir === 'buy' && a.company != null && holdings(ctx).length < 5) buyIt(ctx, a.company, 0.25, 'analyst idea');
        if (a.dir === 'sell' && ctx.positions()[a.company]) ctx.sell(a.company, ctx.positions()[a.company], 'analyst says sell');
      }
      if (ctx.rng.chance(0.15)) ctx.ask('ideas');
    },
  },
  // baseline for comparison: clicks around
  randomClicker: {
    label: 'Random clicker (baseline)', checkEvery: [4, 10],
    onCheck(ctx) {
      if (ctx.rng.chance(0.1)) { const L = ctx.list(); buyIt(ctx, L[ctx.rng.int(0, L.length - 1)].id, 0.2, 'why not'); }
      for (const h of holdings(ctx)) if (ctx.rng.chance(0.05)) ctx.sell(h.id, h.n, 'meh');
    },
  },
};
