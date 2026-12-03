#!/usr/bin/env node
// Balance harness, version 1.
//   node harness/run.js --seeds 30 --days 120 [--companies 18] [--sectors 3] [--config overrides.json]
//                       [--profiles random,passive,...] [--sizes 2500,25000,...] [--detail summary|standard|full] [--out dir]
// Writes config.json, summary.json, events.jsonl and report.md (report is for Claude and ChatGPT).

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { runSeed, accountMetrics, marketMetrics, mean, quantile, MILESTONES } from './sim-run.js';
import { PROFILES } from './strategies.js';
import { makeConfig } from '../sim/config.js';
import { writeReport } from './report.js';
import { runChecks } from './checks.js';

const args = parseArgs(process.argv.slice(2));
const seeds = +(args.seeds || 20), days = +(args.days || 120);
const profiles = (args.profiles || Object.keys(PROFILES).join(',')).split(',');
const sizes = (args.sizes || '2500,25000,250000,2500000').split(',').map(Number);
const detail = args.detail || 'standard';
const overrides = args.config ? JSON.parse(fs.readFileSync(args.config, 'utf8')) : {};
if (args.companies) overrides.companies = +args.companies;
if (args.sectors) overrides.sectorCount = +args.sectors;
const batch = args.id || new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const out = args.out || path.join('harness', 'runs', batch);
fs.mkdirSync(out, { recursive: true });

let commit = 'unknown'; try { commit = execSync('git rev-parse --short HEAD').toString().trim(); } catch {}
const resolved = makeConfig(overrides);
const config = { schema: 1, batch, commit, seeds: Array.from({ length: seeds }, (_, i) => `s${i + 1}`), days, warmupDays: 20, profiles, sizes, detail, overrides, resolved };
fs.writeFileSync(path.join(out, 'config.json'), JSON.stringify(config, null, 1));

const t0 = Date.now();
const evStream = fs.createWriteStream(path.join(out, 'events.jsonl'));
const perAccount = [], perMarket = [], errors = [];
for (const seed of config.seeds) {
  const run = runSeed({ seed, days, config: overrides, profiles, sizes, detail });
  const mm = marketMetrics(run); mm.seed = seed; perMarket.push(mm);
  for (const a of run.accounts) {
    const m = accountMetrics(a); m.seed = seed; perAccount.push(m);
    if (a.errors.length) errors.push({ seed, account: a.account.name, first: a.errors[0] });
    if (detail === 'full' || (detail === 'standard' && seed === config.seeds[0])) for (const t of a.tradesLog) evStream.write(JSON.stringify({ kind: 'trade', seed, account: a.account.name, ...t }) + '\n');
  }
  if (detail !== 'summary') for (const e of run.events) evStream.write(JSON.stringify(e) + '\n');
  if (detail === 'full') for (const d of run.days) evStream.write(JSON.stringify({ kind: 'day', seed, ...d }) + '\n');
  process.stdout.write('.');
}
evStream.end();
console.log(`\n${seeds} seeds × ${days} days in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

// ------------------------------------------------------------ aggregate
const groups = {};
for (const m of perAccount) (groups[`${m.prof}@${m.size}`] ||= []).push(m);
const players = Object.entries(groups).map(([key, ms]) => {
  const r = ms.map((m) => m.ret);
  const ms_ = {};
  for (const k of MILESTONES) { const hits = ms.map((m) => m.milestones[k]).filter((x) => x != null); ms_[k] = { reachRate: hits.length / ms.length, medianDays: quantile(hits, 0.5) }; }
  return {
    key, profile: ms[0].prof, size: ms[0].size, runs: ms.length,
    return: { median: quantile(r, 0.5), p10: quantile(r, 0.1), p90: quantile(r, 0.9), mean: mean(r), best: Math.max(...r), worst: Math.min(...r) },
    bestSeed: ms[r.indexOf(Math.max(...r))].seed, worstSeed: ms[r.indexOf(Math.min(...r))].seed,
    jackpot2x: ms.filter((m) => m.maxMultiple >= 2).length / ms.length, jackpot3x: ms.filter((m) => m.maxMultiple >= 3).length / ms.length,
    bust: ms.filter((m) => m.minMultiple <= 0.5).length / ms.length,
    maxDrawdownMedian: quantile(ms.map((m) => m.maxDD), 0.5), tradesPerDayMedian: quantile(ms.map((m) => m.tradesPerDay), 0.5),
    limitHitRate: mean(ms.map((m) => m.limitHitRate)), longestDroughtMedian: quantile(ms.map((m) => m.longestDrought), 0.5), milestones: ms_,
  };
});
const market = {
  tiers: Object.fromEntries(['penny', 'small', 'mid', 'large'].map((t) => [t, {
    dailySdMedian: quantile(perMarket.map((m) => m.tiers[t]?.dailySd).filter((x) => x != null), 0.5),
    maxAbsDaily: Math.max(...perMarket.map((m) => m.tiers[t]?.maxAbsDaily ?? 0)),
    availableDollarsMedian: quantile(perMarket.map((m) => m.tiers[t]?.availableDollars).filter((x) => x != null), 0.5),
  }])),
  corrWithinSector: mean(perMarket.map((m) => m.corrWithinSector).filter((x) => x != null)),
  corrAcrossSectors: mean(perMarket.map((m) => m.corrAcrossSectors).filter((x) => x != null)),
  valueGapPredictiveness: mean(perMarket.map((m) => m.valueGapPredictiveness).filter((x) => x != null)),
  eventsPerSeed: avgCounts(perMarket.map((m) => m.events)), regimeDaysPerSeed: avgCounts(perMarket.map((m) => m.regimeDays)),
  delistedPerSeed: mean(perMarket.map((m) => m.delisted)),
};
const checks = runChecks(overrides);
const summary = { schema: 1, batch, commit, seeds, days, players, market, checks, invariantErrors: errors.slice(0, 20), invariantErrorCount: errors.length, missingMetrics: ['employee accuracy and growth (no employees yet)', 'equipment and offices (not built)', 'passive income (not built)', 'real-time playtime per day (assumes ~5 min/day)'] };
fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(summary, null, 1));
fs.writeFileSync(path.join(out, 'report.md'), writeReport(summary, config));
console.log(`wrote ${out}/ (config.json, summary.json, events.jsonl, report.md)`);

function avgCounts(list) { const s = {}; for (const o of list) for (const [k, v] of Object.entries(o)) s[k] = (s[k] || 0) + v / list.length; for (const k of Object.keys(s)) s[k] = Math.round(s[k] * 10) / 10; return s; }
function parseArgs(a) { const o = {}; for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); o[k] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; } return o; }
