// Product launches and breakout stories: is "buy every announcement" free money, do clues help, do hits stick?
// node harness/products-check.js [seeds=60] [days=200]
import { Market, healthScore } from '../sim/market.js';

const SEEDS = +(process.argv[2] || 60), DAYS = +(process.argv[3] || 200);
const R = { blind: [], picky: [], avoided: [] }, stick = [], tiers = {}, stories = { up: [], down: [] };
for (let s = 0; s < SEEDS; s++) {
  const m = Market.create({}, 'prod' + s, { warmupDays: 20 });
  const open = [], watch = [], storyStart = {};
  for (let d = 0; d < DAYS; d++) {
    m.startDay();
    for (const e of m.s.todayEvents) {
      const c = m.company(e.company);
      if (e.type === 'productAnnounced') {
        const i = m.publicInfo(c), rep = i.reported, h = rep ? healthScore(rep.margin, rep.growth, rep.runway) : 0.5;
        const good = h >= 0.6 || i.products.hits > i.products.flops;   // what a careful solo player can see
        open.push({ id: c.id, tier: c.tier, buy: m.price(c), good, done: false, sellDay: null });   // buys at the open, after the first pop
      }
      if (e.type === 'product') {
        for (const o of open) if (o.id === e.company && o.sellDay == null) o.sellDay = m.s.day + 2;
        if (e.ok) watch.push({ id: c.id, p0: m.price(c), until: m.s.day + 10 });
      }
    }
    for (const c of m.listed()) if (c.story && !storyStart[c.id]) storyStart[c.id] = { p0: m.price(c), dir: c.story.dir };
    while (!m.sessionOver()) m.step();
    for (const o of open) if (!o.done && o.sellDay != null && m.s.day >= o.sellDay) {
      const c = m.company(o.id); o.ret = (c.listed ? m.price(c) : 0) / o.buy - 1; o.done = true;
      R.blind.push(o.ret); (o.good ? R.picky : R.avoided).push(o.ret); (tiers[o.tier] ||= []).push(o.ret);
    }
    for (const w of watch) if (!w.done && m.s.day >= w.until) { const c = m.company(w.id); stick.push(c.listed ? m.price(c) / w.p0 - 1 : -1); w.done = true; }
    for (const c of m.s.companies) { const st = storyStart[c.id]; if (st && !c.story && !st.done) { st.done = true; stories[st.dir > 0 ? 'up' : 'down'].push(c.listed ? m.price(c) / st.p0 - 1 : -1); } }
    m.endDay();
  }
}
const avg = (a) => a.length ? `${(100 * a.reduce((x, y) => x + y, 0) / a.length).toFixed(1)}% (n ${a.length})` : '–';
const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? `${(100 * b[Math.floor(b.length / 2)]).toFixed(1)}%` : '–'; };
console.log('Buy at the open after an announcement, sell 2 days after the reveal (before fees):');
console.log('  blind, every announcement:', avg(R.blind));
console.log('  only "Strong" health or more hits than flops:', avg(R.picky), ' | the rest:', avg(R.avoided));
for (const [t, a] of Object.entries(tiers)) console.log(`  ${t.padEnd(6)} blind ${avg(a)}`);
console.log('Hit reveal → 10 days later (does a hit stick?): median', med(stick), 'avg', avg(stick));
console.log('Breakouts over their run: median', med(stories.up), 'avg', avg(stories.up), '| slow slides: median', med(stories.down), 'avg', avg(stories.down));
