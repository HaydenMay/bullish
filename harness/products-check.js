// Product launches and breakout stories: is "buy every announcement" free money, do clues help, do hits stick?
// node harness/products-check.js [seeds=60] [days=200]
import { Market, healthScore } from '../sim/market.js';

const SEEDS = +(process.argv[2] || 60), DAYS = +(process.argv[3] || 200);
const R = { blind: [], picky: [], avoided: [], preReveal: [], hold10: [], control: [] }, stick = [], tiers = {}, stories = { up: [], down: [] }, outcomes = { hit: 0, overhyped: 0, flop: 0 };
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
        const pend = m.s.pending.find((p) => p.type === 'product' && p.id === c.id);
        { const others = m.listed().filter((x) => x.id !== c.id && x.tier === c.tier && !m.s.pending.some((p) => p.id === x.id)); if (others.length) { const o2 = others[(s * 31 + d) % others.length]; open.push({ id: o2.id, link: c.id, tier: o2.tier, buy: m.price(o2), control: true, done: false, sellDay: null, revealDay: pend ? pend.day : null, preDone: true, h10Day: null, h10: true }); } }
        open.push({ id: c.id, tier: c.tier, buy: m.price(c), good, done: false, sellDay: null, revealDay: pend ? pend.day : null, preDone: false, h10Day: null });   // buys at the open of announcement day
      }
    }
    for (const c of m.listed()) if (c.story && !storyStart[c.id]) storyStart[c.id] = { p0: m.price(c), dir: c.story.dir };
    while (!m.sessionOver()) m.step();
    for (const e of m.s.todayEvents) if (e.type === 'product') {   // reveals can land during the session now
      const c = m.company(e.company);
      for (const o of open) if ((o.control ? o.link : o.id) === e.company && o.sellDay == null) { o.sellDay = m.s.day + 2; o.h10Day = m.s.day + 10; }
      outcomes[e.overhyped ? 'overhyped' : e.ok ? 'hit' : 'flop']++;
      if (e.ok && c.listed) watch.push({ id: c.id, p0: m.price(c), until: m.s.day + 10 });
    }
    for (const o of open) if (!o.preDone && o.revealDay != null && m.s.day >= o.revealDay - 1) { const c = m.company(o.id); R.preReveal.push((c.listed ? m.price(c) : 0) / o.buy - 1); o.preDone = true; }   // sell at the close before the reveal
    for (const o of open) if (!o.h10 && o.h10Day != null && m.s.day >= o.h10Day) { const c = m.company(o.id); R.hold10.push((c.listed ? m.price(c) : 0) / o.buy - 1); o.h10 = true; }
    for (const o of open) if (!o.done && o.sellDay != null && m.s.day >= o.sellDay) {
      const c = m.company(o.id); o.ret = (c.listed ? m.price(c) : 0) / o.buy - 1; o.done = true;
      if (o.control) { R.control.push(o.ret); continue; }
      R.blind.push(o.ret); (o.good ? R.picky : R.avoided).push(o.ret); (tiers[o.tier] ||= []).push(o.ret);
    }
    for (const w of watch) if (!w.done && m.s.day >= w.until) { const c = m.company(w.id); stick.push(c.listed ? m.price(c) / w.p0 - 1 : -1); w.done = true; }
    for (const c of m.s.companies) { const st = storyStart[c.id]; if (st && !c.story && !st.done) { st.done = true; stories[st.dir > 0 ? 'up' : 'down'].push(c.listed ? m.price(c) / st.p0 - 1 : -1); } }
    m.endDay();
  }
}
const avg = (a) => a.length ? `${(100 * a.reduce((x, y) => x + y, 0) / a.length).toFixed(1)}% (n ${a.length})` : '–';
const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? `${(100 * b[Math.floor(b.length / 2)]).toFixed(1)}%` : '–'; };
console.log('Outcomes:', outcomes);
console.log('Control: a random same-size company with no launch, same dates:', avg(R.control), '← compare against this (averages of volatile stocks drift up from math alone)');
console.log('Buy at the open on announcement day (before fees):');
console.log('  sell at the close before the reveal (ride the buzz only):', avg(R.preReveal));
console.log('  hold until 10 days after the reveal:', avg(R.hold10));
console.log('  sell 2 days after the reveal:');
console.log('  blind, every announcement:', avg(R.blind));
console.log('  only "Strong" health or more hits than flops:', avg(R.picky), ' | the rest:', avg(R.avoided));
for (const [t, a] of Object.entries(tiers)) console.log(`  ${t.padEnd(6)} blind ${avg(a)}`);
console.log('Hit reveal → 10 days later (does a hit stick?): median', med(stick), 'avg', avg(stick));
console.log('Breakouts over their run: median', med(stories.up), 'avg', avg(stories.up), '| slow slides: median', med(stories.down), 'avg', avg(stories.down));
