// report.md: written for Claude and ChatGPT to read (Hayden gets bullet-point takeaways from us).
// Facts first, then automatic flags. Thresholds here are review prompts, not balance targets.

const pct = (x) => (x == null ? '–' : `${(x * 100).toFixed(1)}%`);
const num = (x, d = 1) => (x == null ? '–' : Number(x).toFixed(d));
const money = (x) => (x == null ? '–' : x >= 1e6 ? `$${(x / 1e6).toFixed(1)}M` : x >= 1e3 ? `$${(x / 1e3).toFixed(0)}k` : `$${x.toFixed(0)}`);

export function writeReport(S, C) {
  const L = [];
  const P = (prof, size) => S.players.find((p) => p.profile === prof && p.size === size);
  const sizes = [...new Set(S.players.map((p) => p.size))].sort((a, b) => a - b);
  const profs = [...new Set(S.players.map((p) => p.profile))];
  L.push(`# Harness report — batch ${S.batch}`, '');
  L.push(`Commit ${S.commit}. ${S.seeds} seeds × ${S.days} trading days (+${C.warmupDays} warm-up). ${C.resolved.companies} companies, ${C.resolved.sectorCount} sectors, ${C.resolved.ticksPerDay} ticks/day. Overrides: \`${JSON.stringify(C.overrides)}\`.`, '');
  L.push('Readers: Claude and ChatGPT. Summarize takeaways for Hayden as short bullet points.', '');

  // ---- checks
  L.push('## Integrity checks', '');
  for (const c of S.checks) L.push(`- ${c.pass ? 'PASS' : '**FAIL**'} ${c.name} — ${c.detail}`);
  L.push(`- Account books checked every day: ${S.invariantErrorCount ? `**${S.invariantErrorCount} accounts had errors** (see summary.json)` : 'no errors'}`, '');

  // ---- returns table per size
  L.push('## Returns by player type', '', 'Median return over the run (p10 / p90 in brackets); jackpot = reached 3× at some point; bust = fell to half.', '');
  for (const size of sizes) {
    L.push(`### Starting with ${money(size)}`, '', '| Player | Median | p10 / p90 | Jackpot 3× | 2× | Bust | Max drawdown | Trades/day | Buy limit hit |', '|---|---|---|---|---|---|---|---|---|');
    for (const prof of profs) {
      const p = P(prof, size); if (!p) continue;
      L.push(`| ${prof} | ${pct(p.return.median)} | ${pct(p.return.p10)} / ${pct(p.return.p90)} | ${pct(p.jackpot3x)} | ${pct(p.jackpot2x)} | ${pct(p.bust)} | ${pct(p.maxDrawdownMedian)} | ${num(p.tradesPerDayMedian)} | ${pct(p.limitHitRate)} |`);
    }
    L.push('');
  }

  // ---- progression for the starting account
  const start = sizes[0];
  L.push(`## Early progression (starting ${money(start)})`, '', 'Days to earn enough trading profit for each example upgrade price (median among runs that got there; reach rate in brackets). ~5 minutes of play per day.', '');
  const ms = Object.keys(S.players[0].milestones);
  L.push(`| Player | ${ms.map((m) => `$${m}`).join(' | ')} | Longest stretch without a new high (days) |`, `|---|${ms.map(() => '---').join('|')}|---|`);
  for (const prof of profs) { const p = P(prof, start); if (!p) continue; L.push(`| ${prof} | ${ms.map((m) => `${num(p.milestones[m].medianDays, 0)} (${pct(p.milestones[m].reachRate)})`).join(' | ')} | ${num(p.longestDroughtMedian, 0)} |`); }
  L.push('');

  // ---- market
  const M = S.market;
  L.push('## Market behavior', '', '| Tier | Daily move (sd) | Biggest single day | Buyable at once (median) |', '|---|---|---|---|');
  for (const [t, v] of Object.entries(M.tiers)) L.push(`| ${t} | ${pct(v.dailySdMedian)} | ${pct(v.maxAbsDaily)} | ${money(v.availableDollarsMedian)} |`);
  L.push('', `- Correlation of daily moves: within a sector ${num(M.corrWithinSector, 2)}, across sectors ${num(M.corrAcrossSectors, 2)}.`);
  L.push(`- Does mispricing correct? Correlation of today's hidden value gap with the next 20 days' return: ${num(M.valueGapPredictiveness, 2)} (positive = research has something real to find).`);
  L.push(`- Events per seed: ${Object.entries(M.eventsPerSeed).map(([k, v]) => `${k} ${v}`).join(', ')}.`);
  L.push(`- Regime days per seed: ${Object.entries(M.regimeDaysPerSeed).map(([k, v]) => `${k} ${v}`).join(', ')}. Delisted per seed: ${num(M.delistedPerSeed)}.`, '');

  // ---- flags
  L.push('## Flags (automatic, for review)', '');
  const flags = [];
  const r = (prof, size) => P(prof, size)?.return.median;
  for (const size of sizes) {
    if (P('random', size) && P('researcher', size) && r('random', size) >= r('researcher', size)) flags.push(`At ${money(size)}, random trading matched or beat the researcher (median ${pct(r('random', size))} vs ${pct(r('researcher', size))}). Research may not be worth anything.`);
    if (P('followMyAnalyst', size) && P('followAnalysts', size) && r('followMyAnalyst', size) <= r('followAnalysts', size) + 0.03) flags.push(`At ${money(size)}, the hired analyst (${pct(r('followMyAnalyst', size))}) didn't clearly beat the public analysts (${pct(r('followAnalysts', size))}). Employees wouldn't be worth hiring.`);
    if (P('followAnalysts', size) && P('passive', size) && r('followAnalysts', size) > Math.max(r('passive', size), 0) + 0.05) flags.push(`At ${money(size)}, blindly following public analysts made ${pct(r('followAnalysts', size))} median. It should break even or lose (Hayden's rule).`);
    if (P('random', size) && P('passive', size) && r('random', size) > r('passive', size) + 0.02) flags.push(`At ${money(size)}, random trading beat buy-and-hold (${pct(r('random', size))} vs ${pct(r('passive', size))}). Random clicking shouldn't be rewarded.`);
  }
  const best = S.players.filter((p) => p.profile !== 'passive' && p.profile !== 'random').map((p) => p.return.median);
  if (P('passive', start) && best.length && Math.max(...best) < r('passive', start)) flags.push('Buy-and-hold beat every active player type. Active trading may not be worth doing.');
  const anyJackpot = profs.some((pr) => (P(pr, start)?.jackpot3x || 0) > 0);
  if (!anyJackpot) flags.push(`No ${money(start)} account ever reached 3×. Big early wins may be missing.`);
  const big = sizes[sizes.length - 1];
  const bigLimit = Math.max(...profs.map((pr) => P(pr, big)?.limitHitRate || 0));
  if (bigLimit < 0.05) flags.push(`Largest accounts (${money(big)}) almost never hit the buy limit (max ${pct(bigLimit)}). Availability may be too generous to stop scaling.`);
  const startLimit = Math.max(...profs.map((pr) => P(pr, start)?.limitHitRate || 0));
  if (startLimit > 0.25) flags.push(`Starting accounts hit the buy limit often (up to ${pct(startLimit)}). Small players shouldn't feel blocked.`);
  const first = Math.min(...profs.map((pr) => P(pr, start)?.milestones[ms[0]].medianDays ?? Infinity));
  if (first > 2) flags.push(`Even the fastest player type needs ${num(first, 0)} days (~${num(first * 5, 0)} min) for the first $${ms[0]} of profit.`);
  if (M.valueGapPredictiveness != null && M.valueGapPredictiveness < 0.1) flags.push(`Hidden value barely predicts future returns (${num(M.valueGapPredictiveness, 2)}). Research would have little to find.`);
  if (M.corrWithinSector != null && M.corrWithinSector < M.corrAcrossSectors + 0.05) flags.push('Sectors barely move together. Sector news may feel meaningless.');
  for (const c of S.checks) if (!c.pass) flags.push(`Check failed: ${c.name}.`);
  if (S.invariantErrorCount) flags.push(`${S.invariantErrorCount} accounts broke the books.`);
  L.push(...(flags.length ? flags.map((f) => `- ${f}`) : ['- None.']), '');
  L.push('## Not measured yet', '', ...S.missingMetrics.map((m) => `- ${m}`), '');
  return L.join('\n');
}
