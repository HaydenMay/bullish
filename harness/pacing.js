// Harness v2: human-like players + pacing/boredom metrics + intraday-edge check.
// node harness/pacing.js [--seeds 16] [--days 150] [--cash 2500] [--personas a,b] [--id name]
// Writes harness/runs/<id>/pacing.md (for Claude/ChatGPT) and pacing.json.
import { mkdirSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { Market } from '../sim/market.js';
import { Account, Availability } from '../sim/trading.js';
import { Rng } from '../sim/rng.js';
import { BoxShop } from '../sim/boxes.js';
import { Analyst } from '../sim/analyst.js';
import { PERSONAS as BASE_PERSONAS } from './humans.js';
import { Businesses } from '../sim/businesses.js';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? [...a, [x.slice(2), all[i + 1]]] : a), []));
const SEEDS = +(args.seeds || 16), DAYS = +(args.days || 150), CASH = +(args.cash || 2500);
// --bizCompare: each persona runs twice — holding cash vs buying one business after the first close (first-business v1)
const PERSONAS = { ...BASE_PERSONAS };
let NAMES = args.personas ? args.personas.split(',') : Object.keys(PERSONAS);
if (args.bizCompare) {
  NAMES = NAMES.flatMap((n) => {
    PERSONAS[`${n}+biz`] = { ...BASE_PERSONAS[n], base: n, bizPlan: 'now', label: `${BASE_PERSONAS[n].label} · buys 1 business after close 1` };
    PERSONAS[n] = { ...BASE_PERSONAS[n], label: `${BASE_PERSONAS[n].label} · holds cash` };
    return [n, `${n}+biz`];
  });
}
const GOALS = [100, 1000, 10000, 100000];
// analyst is a HIRE: before hireDay, asks do nothing; from then on a signing fee + daily salary come out of cash
const HIRE = { day: +(args.hireDay ?? 0), signing: +(args.hireSigning ?? 300), salary: +(args.hireSalary ?? 25) };
const ADMIN = new Set(['list item', 'dealer', 'open box']);   // busywork vs. real choices
const OVR = args.config ? JSON.parse(args.config) : {};
if (args.companies) OVR.companies = +args.companies;
if (args.sectors) OVR.sectorCount = +args.sectors;
const SESSION_SECONDS = 180;   // real seconds per session at 1x

function runSeed(seed) {
  const m = Market.create(OVR, `pace${seed}`, { warmupDays: 20 }), T = m.cfg.ticksPerDay;
  const players = NAMES.map((name) => makePlayer(m, name, seed));
  const intraday = { first30: [], rest: [], gap: [], openToClose: [], headline: [] };
  for (let d = 0; d < DAYS; d++) {
    m.startDay();
    for (const p of players) p.beginDay(d);
    while (!m.sessionOver()) {
      m.step();
      for (const p of players) p.tick(d);
    }
    // intraday edge data (before endDay resets the day)
    for (const c of m.listed()) {
      const t = c.ticks, D = c.day; if (!t || t.length < 20 || !D) continue;
      intraday.first30.push(Math.log(t[5] / D.open)); intraday.rest.push(Math.log(t[t.length - 1] / t[5]));
      intraday.gap.push(Math.log(D.open / D.prevClose)); intraday.openToClose.push(Math.log(t[t.length - 1] / D.open));
    }
    for (const e of m.s.todayEvents) if (e.tick > 0 && e.company != null) {
      const c = m.company(e.company); if (!c || !c.ticks || !c.listed) continue;
      const i = e.tick, t = c.ticks;   // price right after the headline: the earliest a player could trade if (i < 0 || i >= t.length) continue;
      const s = sentimentOf(e); if (!s) continue;
      intraday.headline.push({ type: e.type, s, next30: Math.log(t[Math.min(t.length - 1, i + 6)] / t[i]) * s, toClose: Math.log(t[t.length - 1] / t[i]) * s });
    }
    const rec = m.endDay();
    for (const p of players) p.endDay(d, rec);
  }
  return { players: players.map((p) => p.summary()), intraday };
}

function sentimentOf(e) {
  if (e.type === 'minor') return e.good ? 1 : -1;
  if (e.type === 'story') return e.dir;
  if (e.type === 'raiseFailed') return -1;
  if (e.type === 'earnings') return e.surprise >= 0 ? 1 : -1;
  if (e.type === 'product') return e.ok && !e.overhyped ? 1 : -1;
  if (e.type === 'move') return /jumps/.test(e.headline) ? 1 : -1;
  return 0;
}

function makePlayer(m, name, seed) {
  const P = PERSONAS[name], T = m.cfg.ticksPerDay;
  const rk = P.base || name;   // variants share random streams with their base persona, so the comparison is paired
  const acct = new Account(CASH, name), avail = new Availability(m), rng = new Rng(`${seed}:${rk}:human`);
  const biz = new Businesses();
  const shop = new BoxShop(`${seed}:${rk}`), analyst = new Analyst(`${seed}:${rk}`, { name: 'Analyst', personality: 'steady', skill: 40 });
  const state = {}, unread = [];
  let nextCheck = 0, lastSeen = { day: -1e9, tick: 0 }, dayDecisionTicks = [], dayDecisions = 0, sessionOpen = false, day = 0;
  const log = { days: [], decisions: [], choices: [], admin: [], idle: [], newsOnMine: [], checks: 0, bigPulls: 0, boxesOpened: 0, reasons: {} };
  let hired = false, expenses = 0, dayChoices = 0, dayAdmin = 0;
  const boxCash = () => shop.stats.dealer + shop.stats.market - shop.stats.spent;
  const boxPaper = () => shop.collectionValue() + shop.packages.filter((p) => !p.opened).reduce((s, p) => s + shop.price(p.box), 0);
  const worth = () => acct.equity(m) + boxPaper() + biz.bookValue();
  const decide = (why) => { dayDecisions++; if (ADMIN.has(why)) dayAdmin++; else { dayChoices++; dayDecisionTicks.push(sessionOpen ? m.s.tick : 0); } log.reasons[why] = (log.reasons[why] || 0) + 1; };
  const realizedNet = () => acct.realized - acct.buyFees + boxCash() - expenses + biz.totalPaid - biz.spent;   // cash actually earned, after costs
  const ctx = {
    T, rng, state, get day() { return day; }, get tick() { return m.s.tick; },
    list: () => m.listed().map((c) => m.publicInfo(c)),
    info: (id) => m.publicInfo(m.company(id)),
    cash: () => acct.cash, positions: () => acct.positions,
    avgCost: (id) => (acct.positions[id] ? acct.cost[id] / acct.positions[id] : 0),
    maxBuy: (id) => acct.maxBuy(m, avail, id), worth,
    buy: (id, n, why = 'buy') => { if (!sessionOpen || n <= 0) return 0; const got = acct.buy(m, avail, id, n); if (got) decide(why); return got; },
    sell: (id, n, why = 'sell') => { if (!sessionOpen || n <= 0) return 0; const got = acct.sell(m, id, n); if (got) decide(why); return got; },
    news: () => { const out = (m.s.eventLog || []).filter((e) => e.day > lastSeen.day || (e.day === lastSeen.day && e.tick > lastSeen.tick)); lastSeen = { day: m.s.day, tick: m.s.tick }; return out; },
    ask: (kind, id) => { if (!hired) return; analyst.ask(m, kind, id, { sessionOpen: true }); decide('ask analyst'); },
    answers: () => unread.splice(0),
    box: {
      shop,
      order: (id) => { const o = shop.order(id, m.s.day, sessionOpen ? m.s.tick : 0, true, acct.cash); if (o.ok && acct.adjustCash(-o.cost)) decide('order box'); },
      openAll: () => { for (const p of shop.packages) if (p.arrived && !p.opened) { const got = shop.open(p.id, m.s.day), v = got.reduce((s, x) => s + shop.value(x), 0); log.boxesOpened++; if (v >= shop.price(p.box) * 3) log.bigPulls++; decide('open box'); } },
      list: (it, k) => { if (it.status === 'owned' && shop.list(it.id, shop.value(it) * k)) decide('list item'); },
      dealer: (it) => { const r = shop.sellDealer(it.id); if (r.ok) { acct.adjustCash(r.income); decide('dealer'); } },
      owned: () => shop.owned(),
    },
  };
  P.onInit?.(ctx);
  let startWorth = CASH, held = new Set(), officeDay = null;
  return {
    beginDay(d) {
      day = d; sessionOpen = false; dayDecisions = 0; dayDecisionTicks = []; dayChoices = 0; dayAdmin = 0;
      if (P.analystFromStart && !hired && d >= HIRE.day && acct.cash >= HIRE.signing) { acct.adjustCash(-HIRE.signing); expenses += HIRE.signing; hired = true; }
      if (hired) { const pay = Math.min(HIRE.salary, acct.cash); acct.adjustCash(-pay); expenses += pay; }
      shop.startDay(m.s.day);
      unread.push(...analyst.poll(m, acct.positions).map((q) => q.answer).filter(Boolean));
      held = new Set(Object.keys(acct.positions).map(Number));
      P.onDayStart?.(ctx);           // pre-market (orders wait for the bell)
      sessionOpen = true; nextCheck = rng.int(0, P.checkEvery[1]);
    },
    tick() {
      avail.refill();
      const r = shop.tick(m.s.day, m.s.tick); if (r.income) acct.adjustCash(r.income);
      unread.push(...analyst.poll(m, acct.positions).map((q) => q.answer).filter(Boolean));
      if (m.s.tick >= nextCheck) { log.checks++; P.onCheck?.(ctx); P.onCheckSide?.(ctx); nextCheck = m.s.tick + rng.int(...P.checkEvery); }
      for (const id of Object.keys(acct.positions)) held.add(+id);
    },
    endDay(d, rec) {
      sessionOpen = false;
      acct.writeOffDelisted(m); analyst.evaluate(m);
      const bizPay = biz.processClose(m.s.day); if (bizPay) acct.adjustCash(bizPay);
      if (P.bizPlan === 'now' && !biz.units.length) { const r = biz.buy('vending', m.s.day, acct.cash); if (r.ok) acct.adjustCash(-r.cost); }   // after hours of the first close
      if (officeDay == null && biz.officeStatus(acct.cash).qualifies) officeDay = d + 1;
      const w = worth(), eq = acct.equity(m);
      log.days.push({ worth: w, trading: eq - CASH - boxCash() + expenses, boxes: boxCash() + boxPaper(), realized: realizedNet(), cash: acct.cash, liquidation: acct.equity(m) + shop.collectionValue() * shop.cfg.dealerRate });
      log.decisions.push(dayDecisions); log.choices.push(dayChoices); log.admin.push(dayAdmin);
      const ticks = [0, ...dayDecisionTicks.filter((t) => t > 0).sort((a, b) => a - b), m.cfg.ticksPerDay];
      let gap = 0; for (let i = 1; i < ticks.length; i++) gap = Math.max(gap, ticks[i] - ticks[i - 1]);
      log.idle.push(gap);
      log.newsOnMine.push(rec.events.filter((e) => held.has(e.company)).length);
      const errs = acct.check(m); if (errs.length) log.errors = (log.errors || 0) + 1;
    },
    summary() {
      const D = log.days, n = D.length, last = D[n - 1];
      const goals = {}; for (const g of GOALS) { const i = D.findIndex((x) => x.worth - startWorth >= g); goals[g] = i < 0 ? null : i + 1; }
      let peak = startWorth, maxDD = 0; for (const x of D) { peak = Math.max(peak, x.worth); maxDD = Math.max(maxDD, 1 - x.worth / peak); }
      // crossover: first day the trailing 10-day trading gain beats the trailing 10-day box gain (both active)
      let cross = null; for (let i = 10; i < n; i++) { const tr = D[i].trading - D[i - 10].trading, bx = D[i].boxes - D[i - 10].boxes; if (bx > 0 && tr > bx && cross == null && D[i].boxes !== 0) cross = i + 1; }
      return { name, label: P.label, gain: last.worth - startWorth, perDay: (last.worth - startWorth) / n, trading: last.trading, boxes: last.boxes, goals, maxDD,
        decisionsPerSession: avg(log.decisions), zeroDecisionDays: log.choices.filter((x) => x === 0).length / n, idleTicks: avg(log.idle),
        newsOnMine: avg(log.newsOnMine), boxesOpened: log.boxesOpened / n, bigPullsPerWeek: (log.bigPulls / n) * 5, crossoverDay: cross, series: D.map((x) => x.worth - startWorth), realizedSeries: D.map((x) => x.realized), worthAt: [10, 30, 60].map((k) => D[Math.min(n, k) - 1].worth - startWorth), realizedAt: [10, 30, 60].map((k) => D[Math.min(n, k) - 1].realized), cashLeft: last.cash, bizIncome: biz.dailyIncome(), officeDay, realized: last.realized, cashChange: last.cash - CASH, liquidationGain: last.liquidation - CASH, expenses,
        choicesPerSession: avg(log.choices), adminPerSession: avg(log.admin), reasons: log.reasons, errors: log.errors || 0 };
    },
  };
}

const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const med = (a) => { const b = a.filter((x) => x != null).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const corr = (x, y) => { const n = x.length, mx = avg(x), my = avg(y); let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; c += (y[i] - my) ** 2; } return a / Math.sqrt(b * c); };
const money = (x) => (x == null ? '–' : `${x < 0 ? '-' : ''}$${Math.abs(x) >= 1e4 ? Math.round(Math.abs(x) / 1000) + 'k' : Math.round(Math.abs(x)).toLocaleString()}`);

// ---------------------------------------------------------------- run + report
const t0 = Date.now(), runs = [];
for (let s = 0; s < SEEDS; s++) runs.push(runSeed(s));
const secs = (ticks) => Math.round(ticks * SESSION_SECONDS / 78);
const rows = NAMES.map((name) => {
  const ps = runs.map((r) => r.players.find((p) => p.name === name));
  const g = {}; for (const k of GOALS) { const v = ps.map((p) => p.goals[k]); g[k] = { med: med(v), reach: v.filter((x) => x != null).length / v.length }; }
  const reasons = {}; for (const p of ps) for (const [k, v] of Object.entries(p.reasons)) reasons[k] = (reasons[k] || 0) + v / ps.length / DAYS;
  return { name, label: ps[0].label, gainMed: med(ps.map((p) => p.gain)), gainP10: ps.map((p) => p.gain).sort((a, b) => a - b)[Math.floor(ps.length * 0.1)], gainP90: ps.map((p) => p.gain).sort((a, b) => a - b)[Math.floor(ps.length * 0.9)],
    perDay: med(ps.map((p) => p.perDay)), trading: med(ps.map((p) => p.trading)), boxes: med(ps.map((p) => p.boxes)), goals: g, maxDD: med(ps.map((p) => p.maxDD)),
    worthAt: [0, 1, 2].map((k) => med(ps.map((p) => p.worthAt[k]))), realizedAt: [0, 1, 2].map((k) => med(ps.map((p) => p.realizedAt[k]))), cashLeft: med(ps.map((p) => p.cashLeft)), bizIncome: med(ps.map((p) => p.bizIncome)), officeDay: med(ps.map((p) => p.officeDay)), officeRate: ps.filter((p) => p.officeDay != null).length / ps.length,
    realized: med(ps.map((p) => p.realized)), cashChange: med(ps.map((p) => p.cashChange)), liq: med(ps.map((p) => p.liquidationGain)), expenses: med(ps.map((p) => p.expenses)),
    choices: avg(ps.map((p) => p.choicesPerSession)), admin: avg(ps.map((p) => p.adminPerSession)),
    dps: avg(ps.map((p) => p.decisionsPerSession)), zero: avg(ps.map((p) => p.zeroDecisionDays)), idle: avg(ps.map((p) => p.idleTicks)), news: avg(ps.map((p) => p.newsOnMine)),
    pulls: avg(ps.map((p) => p.bigPullsPerWeek)), opened: avg(ps.map((p) => p.boxesOpened)), cross: med(ps.map((p) => p.crossoverDay)), crossRate: ps.filter((p) => p.crossoverDay != null).length / ps.length, reasons, errors: ps.reduce((s, p) => s + p.errors, 0) };
});
const I = { first30: [], rest: [], gap: [], openToClose: [], headline: [] };
for (const r of runs) for (const k of Object.keys(I)) I[k].push(...r.intraday[k]);
const hl = {}; for (const h of I.headline) { const o = (hl[h.type] ||= { n: 0, next30: 0, toClose: 0 }); o.n++; o.next30 += h.next30; o.toClose += h.toClose; }
const intraday = { firstVsRest: corr(I.first30, I.rest), gapVsDay: corr(I.gap, I.openToClose), headlines: Object.fromEntries(Object.entries(hl).map(([k, o]) => [k, { n: o.n, next30: o.next30 / o.n, toClose: o.toClose / o.n }])) };

let commit = '?'; try { commit = execSync('git rev-parse --short HEAD').toString().trim(); } catch {}
const id = args.id || `pacing-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}`, dir = `harness/runs/${id}`;
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/pacing.json`, JSON.stringify({ commit, seeds: SEEDS, days: DAYS, cash: CASH, rows, intraday }, null, 1));
const L = [];
L.push(`# Pacing & strategy report — ${id}`, '', `Commit ${commit}. ${SEEDS} seeds × ${DAYS} game days, start ${money(CASH)}, overrides ${JSON.stringify(OVR)}. Human-like personas (harness/humans.js): public info only, periodic checks, habits, boxes and analyst asks. Analyst = a hire from day ${HIRE.day} ($${HIRE.signing} signing + $${HIRE.salary}/day). One session ≈ ${SESSION_SECONDS}s real time at 1x. Readers: Claude/ChatGPT; Hayden gets bullets.`, '');
L.push('## Money', '', '| Persona | Gain (median) | p10 / p90 | per game day | from trading | from boxes | worst drop |', '|---|---|---|---|---|---|---|');
for (const r of rows) L.push(`| ${r.label} | ${money(r.gainMed)} | ${money(r.gainP10)} / ${money(r.gainP90)} | ${money(r.perDay)} | ${money(r.trading)} | ${money(r.boxes)} | ${(r.maxDD * 100).toFixed(0)}% |`);
L.push('', '### Cash flow (what actually pays for hires and rent)', '', 'Realized net = closed trades + box sales − box spending − salaries/fees. Liquidation = sell everything now (collectibles at the dealer price).', '');
L.push('| Persona | realized net | per game day | cash change | if liquidated today | salaries paid |', '|---|---|---|---|---|---|');
for (const r of rows) L.push(`| ${r.label} | ${money(r.realized)} | ${money(r.realized / DAYS)} | ${money(r.cashChange)} | ${money(r.liq)} | ${money(r.expenses)} |`);
if (args.bizCompare) {
  L.push('', '### First business v1: buy one after close 1 vs hold cash (gain vs start; medians)', '', 'Worth includes businesses at cost. Realized = cash actually earned (incl. business payouts, minus business spending). Office = first day the read-only starter-office check passes (income > rent AND cash ≥ move-in) — v1 has only one business type, so this rarely passes.', '');
  L.push('| Persona | worth d10 | d30 | d60 | realized d10 | d30 | d60 | cash at end | business income/day | office check passes |', '|---|---|---|---|---|---|---|---|---|---|');
  for (const r of rows) L.push(`| ${r.label} | ${money(r.worthAt[0])} | ${money(r.worthAt[1])} | ${money(r.worthAt[2])} | ${money(r.realizedAt[0])} | ${money(r.realizedAt[1])} | ${money(r.realizedAt[2])} | ${money(r.cashLeft)} | ${money(r.bizIncome)} | ${r.officeRate ? `day ${r.officeDay} (${Math.round(r.officeRate * 100)}%)` : 'never'} |`);
}
L.push('', '## Progression: game days to gain $100 / $1k / $10k / $100k (median; reach rate)', '', `| Persona | ${GOALS.map((g) => money(g)).join(' | ')} | boxes→stocks crossover day |`, `|---|${GOALS.map(() => '---').join('|')}|---|`);
for (const r of rows) L.push(`| ${r.label} | ${GOALS.map((g) => `${r.goals[g].med ?? '–'} (${Math.round(r.goals[g].reach * 100)}%)`).join(' | ')} | ${r.crossRate ? `${r.cross} (${Math.round(r.crossRate * 100)}%)` : '–'} |`);
L.push('', '## Engagement (boredom meter)', '', 'Real choices = trades, box orders, analyst asks. Busywork = listing, dealer sales, opening boxes (opening is fun, but not a choice). Idle = longest stretch of a session with no real choice. More actions ≠ more fun; playtests decide that.', '', '| Persona | real choices / session | busywork / session | sessions with zero choices | longest stretch without a choice | news on my stocks / session | boxes opened / day | 3×+ pulls / week |', '|---|---|---|---|---|---|---|---|');
for (const r of rows) L.push(`| ${r.label} | ${r.choices.toFixed(1)} | ${r.admin.toFixed(1)} | ${(r.zero * 100).toFixed(0)}% | ${secs(r.idle)}s (${Math.round(r.idle * 5)} game-min) | ${r.news.toFixed(2)} | ${r.opened.toFixed(2)} | ${r.pulls.toFixed(2)} |`);
L.push('', '### What they spend decisions on (per session)', '');
for (const r of rows) L.push(`- **${r.label}:** ${Object.entries(r.reasons).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ') || 'nothing'}`);
L.push('', '## Intraday edge (does anything reward trading during the session?)', '');
L.push(`- First 30 min move vs rest of day: correlation ${intraday.firstVsRest.toFixed(3)} (≈0 → no intraday momentum or reversal to trade).`);
L.push(`- Overnight gap vs open→close: correlation ${intraday.gapVsDay.toFixed(3)} (negative → gaps partly fill).`);
L.push(`- Real company headlines during the session: ${(I.headline.filter((h) => h.type !== 'move').length / (SEEDS * DAYS)).toFixed(2)} per session (plus ${(I.headline.filter((h) => h.type === 'move').length / (SEEDS * DAYS)).toFixed(2)} 'XYZ jumps/slides' notes).`);
L.push('- Move AFTER the first reaction, in the headline\'s direction (avg log return; positive = chasing works, negative = fading works):', '');
L.push('| Type | count | next 30 min | to close |', '|---|---|---|---|');
for (const [k, o] of Object.entries(intraday.headlines)) L.push(`| ${k} | ${o.n} | ${(o.next30 * 100).toFixed(2)}% | ${(o.toClose * 100).toFixed(2)}% |`);
// pacing targets (Hayden, DESIGN.md): checked against the best-earning persona at each point
const TARGETS = [{ day: 1, perDay: 20 }, { day: 10, perDay: 100 }, { day: 50, perDay: 500 }, { day: 100, perDay: 5000 }];
L.push('', '## Pacing targets (Hayden) vs. best persona', '', 'Realized net income per game day (cash actually earned after costs) over the 5 days ending on each day (median across seeds), best persona. Targets assume purchases and hires that the test build does not have yet, so misses are expected until the economy exists.', '');
L.push('| Day | Target $/day | Best persona | Their $/day | |', '|---|---|---|---|---|');
for (const t of TARGETS) {
  if (t.day > DAYS) continue;
  let best = null;
  for (const name of NAMES) {
    const v = med(runs.map((r) => { const A = [0, ...r.players.find((p) => p.name === name).realizedSeries], b = Math.min(t.day, A.length - 1), a = Math.max(0, b - 5); return (A[b] - A[a]) / Math.max(1, b - a); }));
    if (!best || v > best.v) best = { name, v };
  }
  L.push(`| ${t.day} | ${money(t.perDay)} | ${PERSONAS[best.name].label} | ${money(best.v)} | ${best.v >= t.perDay ? '✅' : '❌ behind'} |`);
}
const firstHire = 10, worthAt = (d) => Math.max(...NAMES.map((n) => med(runs.map((r) => r.players.find((p) => p.name === n).realizedSeries[Math.min(DAYS, d) - 1]))));
L.push('', `- Realized cash earned by day ${firstHire} (target: enough for the first hire, ~$600–800): best persona ${money(worthAt(firstHire))}. By day 30 (target: starter office): ${money(worthAt(30))}.`);
L.push('', `Account check errors: ${rows.reduce((s, r) => s + r.errors, 0)}. Runtime ${((Date.now() - t0) / 1000).toFixed(0)}s.`);
writeFileSync(`${dir}/pacing.md`, L.join('\n'));
console.log(L.join('\n'));
