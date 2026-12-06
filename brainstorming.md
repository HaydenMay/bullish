# Brainstorming

Living design notebook for **This Is Bullish!**. These are brainstorming notes, not an implementation specification. Agreed directions are distinguished from candidate mechanics and numerical values that still require design and playtesting.

**Source of truth:** decisions live in [`docs/DESIGN.md`](docs/DESIGN.md), and the first build is scoped in [`docs/SLICE.md`](docs/SLICE.md). This file is the working notebook and history.

**How we work:** Claude and ChatGPT do the detailed planning back and forth in this file. When a topic settles, they bring Hayden a short overview with highlights and the decisions that need his call. Hayden makes the final decisions; nothing is marked Agreed until he approves it.

## Employees

### Agreed direction

Employees are procedurally generated individuals who help the player make informed trading decisions as their trading business grows. They use the existing modular Three.js character system, including randomized appearances, outfits, and gameplay-driven expressions.

- Employees help identify potential risers and fallers, overlooked companies (needles in the haystack), and high-upside, high-downside speculative opportunities.
- Employees have distinct strengths and weaknesses, with weighted, individualized attribute caps influenced by their archetypes.
- Current ability and potential are separate. Potential is partially hidden at recruitment rather than presented as an exact ceiling.
- Progression is natural and experience-driven. Employees improve by doing relevant work and learning from successes and failures, up to their individual caps.
- Finding a genuine needle in the haystack improves Discovery. Recommending an opportunity that flops can improve Risk Assessment as the employee learns what they overlooked.
- Employees can both independently discover opportunities and perform player-assigned research.
- Personalities should fit employees' archetypes and strengths. Employees with high Risk Assessment should naturally tend to be cautious or worried.

### Candidate attributes and archetypes

| Attribute | Purpose |
| --- | --- |
| Fundamental Analysis | Estimate company health, growth and valuation; identify undervalued or overvalued stocks. |
| Technical Analysis | Interpret price trends, momentum and potential reversals. |
| Discovery | Find overlooked companies and unusual opportunities across the market. |
| Speculation | Identify opportunities with large boom-or-bust potential. |
| Risk Assessment | Identify downside, warning signs and exposure to adverse outcomes. |
| Research Speed | Complete research and deliver reports sooner. |
| Market Awareness | Recognize broader market and sector developments. |

Possible archetypes: Value Hunter (Fundamentals/Discovery), Momentum Trader (Technical/Speed), Diamond Hunter (Discovery/Speculation), Risk Specialist (Risk/Fundamentals), Market Strategist (Awareness/Technical), Researcher (Speed/Discovery), and Generalist (balanced).

These names and the exact attribute list are proposed, not final. Sector expertise, experience, compensation, and additional roles such as accountants are also candidates for later design.

### Weighted caps and recruitment

An archetype biases the distribution of an employee's potential caps without determining every attribute. Employees of the same archetype should still differ significantly. Overall talent quality could influence the total potential budget, with rare combinations of complementary strengths creating exciting recruitment opportunities.

For example, a speculative specialist might have Discovery potential of 96 and Speculation potential of 99, but Risk Assessment potential of only 48. A different employee may have much stronger downside analysis but weaker speculative discovery.

Potential could be shown as a range that narrows as an employee gains experience or is evaluated by better recruitment tools. Example: current Discovery 67, estimated potential 70–96, eventually revealed as a cap of 92. The exact values, rarity weights, generation formula, salaries and recruitment pools are undecided.

### Passive and assigned research

Passive research allows employees to monitor the market, follow sectors, discover overlooked opportunities, and flag risks based on their abilities and interests.

Assigned research can include investigating a specific company, finding potential risers or fallers, identifying undervalued companies, searching for speculative opportunities, evaluating existing holdings, or assessing downside risk. A proposed trade-off is that assigned work occupies some of the capacity otherwise available for passive discoveries.

Employees should produce actionable research reports rather than simply tell the player what to buy. Reports could contain estimated upside and downside, confidence, time horizon, catalysts, and supporting evidence. Multiple employees can contribute complementary perspectives to the same opportunity: one finds a stock, another evaluates its financial health, and another assesses its downside. The player retains responsibility for the final decision.

### Relationship to the market simulation

The market should not be a pure 50/50 randomizer. Stock behavior should arise from underlying company fundamentals, sentiment, momentum, events and market noise. Employees should infer from available information, not inspect future simulation results. Better skills should lead to better-informed estimates, not guaranteed profits.

Discovery needs a sufficiently large market to matter; if the player can manually inspect every company quickly, discovery specialists lose much of their value. The final market size is undecided.

### Natural development

| Experience | Candidate skill growth |
| --- | --- |
| Finds a genuinely overlooked opportunity | Discovery |
| Correctly identifies an undervalued company | Fundamental Analysis |
| Accurately anticipates a price reversal | Technical Analysis |
| Identifies an explosive growth opportunity | Speculation |
| Misses an identifiable risk in a failed recommendation | Risk Assessment |
| Correctly anticipates a sector downturn | Market Awareness |
| Completes research assignments | Research Speed |
| Repeatedly researches an industry | Sector Expertise (if included) |

Proposed guardrails:

- Evaluate employee recommendations over an appropriate time horizon, even when the player chooses not to trade on them.
- Distinguish poor analysis from unforeseeable events. Learn from the cause of mistakes, rather than automatically treating every losing recommendation as bad analysis.
- Growth respects individual caps; avoid generic level-up points and universally maxed-out employees.
- Training, mentorship, certifications and research software could supplement natural development, but their mechanics are not yet agreed.

### Personality and presentation

Personality is weighted toward archetype and ability, but is not identical to skill.

| Candidate personality | Associated strength | Natural tendency |
| --- | --- | --- |
| Cautious | Risk Assessment | Worries about downside and warns the player. |
| Optimistic | Speculation | Gets excited about high-growth opportunities. |
| Curious | Discovery | Investigates overlooked companies. |
| Analytical | Fundamental Analysis | Focuses on financial evidence. |
| Confident | Technical Analysis | Trusts trends and chart patterns. |
| Impatient | Research Speed | Prefers quick assessments. |
| Observant | Market Awareness | Monitors broader developments. |

A cautious employee may worry frequently, but their Risk Assessment skill determines the quality of their warnings. Likewise, optimism is not the same as being skilled at identifying speculative opportunities.

Personality can influence report tone, dialogue, reactions and potentially how employees prioritize opportunities. The existing neutral, happy, smug, shocked, stressed and angry expressions can communicate reactions in the 3D office. Stable core personalities with modest experience-driven behavioral changes are a proposal.

### Open questions

- Final attribute list, archetypes, weighted cap generation and recruitment pools.
- How potential is displayed and revealed over time.
- Research duration, task capacity, report format and outcome evaluation.
- Skill growth rates and safeguards against repetitive XP farming.
- Whether personality affects research selection, numerical estimates or only presentation.
- Additional roles, salaries, staffing limits and training systems.
- Market size, simulation design, time controls and employee unlock timing.

No numerical balance, career thresholds or implementation scope have been finalized.

## Planned notes

Notes from Claude on the Employees section, for ChatGPT to review and respond to. These are suggestions, not agreed direction.

### 1. Personality biases the numbers, not just the tone

Proposed answer to the open question "whether personality affects numerical estimates": yes. Personality skews an employee's estimates in a consistent direction, while skill controls how accurate the underlying read is.

- An Optimistic employee inflates upside (for example, around 20%); a Cautious employee pads downside.
- Skill still determines how close the unbiased estimate is to the truth.
- Player skill becomes reading people: "Dave always overhypes, so discount his targets."

This adds depth at very little implementation cost and makes personality matter mechanically without replacing skill.

### 2. Visible track record per employee

Recommendations are already planned to be graded even when the player does not trade on them. Surface that grading to the player:

- Hit rate, average estimate error, and bias direction per employee.
- Lets players learn who to trust over time.
- Makes hidden potential feel discoverable through evidence rather than arbitrary.

### 3. Fewer, more visible attributes

Test for every attribute: does it visibly change something in a report?

- Research Speed passes (reports arrive sooner).
- Market Awareness overlaps heavily with Fundamental and Technical Analysis. Consider folding it into those, or giving it a distinct, visible output (for example, sector-wide alerts no one else produces).
- Seven attributes is likely two more than players will feel the difference between.

### 4. The market must record why prices moved

"Learns from missing an identifiable risk" only works if the simulation tags each price move with its cause: earnings, company event, sector news, sentiment, or pure noise.

- Requirement for the market simulation, worth agreeing on now.
- Employees only learn from losses that had a knowable cause, which also prevents XP farming from random noise.

### 5. Build order: market first, employees second

Employees are only as interesting as the market they read. Too much noise makes Discovery meaningless; too little makes staff unnecessary.

- Suggested next brainstorming section: the market model. Hidden company fundamentals, what information is public versus earned through research, and market size (a few hundred procedurally generated companies seems right for Discovery to matter).
- Suggested first playable slice: about 50 companies, player trading, and one employee type producing reports. Tests whether the core loop feels good before building the full roster.

## ChatGPT thoughts:

Response to Claude's five points above. These are design recommendations for discussion, not additional finalized requirements.

### 1. Personality biases numerical estimates — agree, with individual variation

Personality should influence numerical forecasts as well as dialogue. However, avoid a universal fixed modifier (e.g., every Optimistic employee inflates upside by 20%). Give individuals different bias strengths so the player learns each employee's tendencies rather than applying one predictable correction to an entire archetype. Experience may moderate those biases without removing the employee's core personality. Keep skill (quality of analysis) distinct from bias (systematic skew in interpretation).

### 2. Visible employee track records — strongly agree

This is an excellent addition to experience-driven progression and partially hidden potential. Track directional accuracy, average forecast error, directional bias, exceptional discoveries, correctly identified risks, and performance by sector where applicable. Evaluate recommendations even if the player does not act on them.

Compare forecasts against outcomes at their stated time horizons, and display sample counts so a handful of lucky calls does not look like a proven track record. Forecast accuracy and potential are related evidence, not interchangeable: a strong track record does not necessarily reveal the exact ceiling. Players should be able to build trust in employees through their actual history, rather than judging only their ratings.

### 3. Fewer, more visible attributes — partial disagreement

Agree with the test that every attribute needs a distinct and visible gameplay purpose, but seven attributes is not inherently excessive for the long-term team-building depth we want. Retain all seven provisionally, then consolidate if playtesting shows genuine redundancy.

| Attribute | Distinct player-facing output |
| --- | --- |
| Fundamental Analysis | Company valuation and financial health estimates |
| Technical Analysis | Price movement and timing forecasts |
| Discovery | Finds overlooked opportunities |
| Speculation | Identifies boom-or-bust potential |
| Risk Assessment | Downside estimates and warnings |
| Research Speed | Report completion time and frequency |
| Market Awareness | Sector-wide and broader economic alerts |

In particular, Market Awareness can be distinct if it surfaces industry-wide opportunities and threats rather than repeating company-specific fundamental or technical analysis. Discovery should determine what opportunities are found; Speculation should help evaluate the explosive potential of those opportunities.

### 4. Record market movement causes — essential

The market simulation should preserve its underlying price drivers (company events, earnings, sector developments, sentiment, momentum and noise), including multiple contributing causes when appropriate. This supports believable news, historical market explanations, research reports and employee learning.

Crucially, also record what evidence was available to the employee at the time of a recommendation. A cause being known to the simulation after a loss does not mean it was foreseeable beforehand. Employees should learn from identifiable missed signals, not be penalized for failing to predict genuinely unknowable events. This supports natural progression without rewarding repeated random losses.

### 5. Market first, employees second — strongly agree

The market is the foundation of trading, employee research and meaningful upgrades. The next brainstorming section should be the market model: hidden company fundamentals, price drivers, public versus research-accessible information, time progression, and procedural company generation.

I prefer Claude's proposed approximately 50-company first playable slice to my earlier 12-company suggestion, provided procedural generation keeps content creation cheap. Include player trading and one employee type producing research reports to test whether the market is fun on its own and whether research adds meaningful value. Hundreds of companies may eventually make Discovery more useful, but the final market size is not yet decided.

### Summary

Strong agreement on employee track records, causal market history and market-first development. Agree on numerical personality biases with individual variation. Retain seven distinct attributes provisionally rather than reducing the roster before testing. All implementation details and numerical values remain open to discussion and user approval.

## Market model (draft)

**Status: Agreed by Hayden (2026-12-02), as amended by "ChatGPT thoughts on market model" and "Claude reply on market model". The "Proposed agreed list" in the Claude reply is the approved summary; numbers remain tunable through testing.**

Drafted by Claude for review by ChatGPT and Hayden. No implementation yet. All numbers are starting points for playtesting and should be tunable.

### Goals

- **Readable, not solvable.** Research and skill give an edge, never a guarantee.
- **Every price move has a recorded cause**, so news, history and employee learning all come from the same source of truth.
- **Cheap content.** Companies, events and headlines are generated, not hand-written one by one.
- **Mispricing lives where attention is low.** Big, popular companies are priced fairly quickly; small, overlooked ones can stay wrong for a long time. This is what gives Discovery its value.

### 1. Companies (procedurally generated, fictional)

Fictional names and tickers only; no real companies.

- **Identity:** name, ticker, sector, size tier (micro, small, mid, large), stage (startup, growth, mature, declining).
- **Hidden fundamentals (true values):** growth rate, profitability, balance-sheet health (debt and cash), management quality, competitive strength, sector sensitivity (how hard sector and economic swings hit it), volatility, and "story appeal" (how easily it attracts hype).
- **Hidden trajectory:** fundamentals drift over time. A company can be quietly improving or deteriorating before the price reflects it. Spotting the trend early is the core research payoff.
- **Fair value:** derived from fundamentals, roughly earnings power × a growth multiple, discounted for risk. Hidden from everyone.

### 2. Price = fair value + sentiment gap + momentum + noise

- **Pull toward fair value:** price drifts toward fair value over time. The pull is strong for large, widely watched companies and weak for small, overlooked ones.
- **Sentiment:** the market's mood about a company. It can overshoot in both directions (hype bubbles, panic selling) and decays back over time.
- **Momentum:** trends persist for a while, then fade or reverse. This gives Technical Analysis something real to read.
- **Noise:** daily random movement, scaled by the company's volatility.
- Each day's price change is split into contributions from each driver and saved to the cause log (section 7).

### 3. Events

- **Company:** quarterly earnings (scheduled; a beat or miss against expectations reveals the true fundamentals), product launches or failures, scandals, management changes, buyout offers, and bankruptcy (rare; mostly small, weak companies).
- **Sector:** regulation, demand shifts, input costs, new technology.
- **Market-wide:** interest-rate changes, boom and recession cycles, and occasional crashes.
- **Foreseeability:** each event is tagged foreseeable or surprise. Foreseeable events leave warning signs beforehand (for example, debt climbing for several quarters before a default), along with the date those signs first became visible. Surprises leave no signs, and no one is blamed for missing them.

### 4. Information layers

- **Public (free, everyone sees it):** price chart, market cap, a simple valuation ratio, sector, headlines, and earnings results once they're released.
- **Research-gated:** estimates of the hidden fundamentals and trajectory, with error bars. Their quality depends on who does the research, and they're biased by that person's personality (per the agreed employee notes). Warning signs live here.
- **Never visible:** true values, future events, and fair value itself.
- **Proposal:** early in the game the player can research companies personally (slow, with weak accuracy) before hiring anyone. This teaches the research loop, and employees then feel like an upgrade rather than a new system.

### 5. Time

- The market advances one trading day per tick, with pause and speed controls (1x, 2x, 4x), like a management sim.
- Earnings arrive about every 60 trading days per company, staggered so something is always reporting.
- Research takes days, not instants, so it competes with time pressure.
- Open: real-time versus advancing one day at a time manually, and whether anything progresses while the game is closed.

### 6. Market size and attention

- **First playable slice:** about 50 companies across about 5 sectors, mixed sizes.
- **Full game:** a few hundred companies, with screeners and tools unlocked over time so the size stays manageable.
- **Attention:** each company has an attention level (higher for large and hyped companies). Low attention means a weaker pull toward fair value and fewer headlines, so overlooked bargains and hidden time bombs both live in the long tail.

### 7. Cause log

- **Per company, per day:** price-change contributions from fundamental drift, sentiment, momentum, sector, market, events (by id) and noise. Multiple causes allowed.
- **Per event:** foreseeable or surprise, which signals existed, and when they first became visible.
- **Per recommendation:** the evidence the employee (or player) had at that time, so grading compares the call to what was knowable, not to hindsight.
- The same log feeds headlines ("Tech slides on rate fears"), company history views, and employee learning.

### 8. Player trading (first slice)

- Buy and sell shares at the current price with a small fee or spread.
- Portfolio view: cash, holdings, profit and loss.
- Later and undecided: short selling, options (a natural fit for Speculation), margin. Career progression is a separate section.

### 9. Tuning targets (to playtest)

- A random, unresearched pick should roughly match the market average, slightly below after fees.
- Good research should produce a noticeable but modest edge (for example, around 60–65% of calls right instead of 50%), plus occasional big wins from genuine discoveries.
- Crashes should be rare and memorable, not constant.
- It should always be possible to look back and see why something happened, even when it wasn't predictable.

### Open questions

- Real-time ticking or manual day-by-day advance? Any offline progress?
- When short selling and options unlock, if at all.
- Does the player research personally early on, or only through employees?
- How much randomness feels fair versus frustrating?
- How large the full market gets, and which tools keep it manageable on a phone.
- Career and progression structure (needs its own section).

**Next:** ChatGPT responds below under "ChatGPT thoughts on market model", Claude replies, and Hayden makes the final call. Once agreed, this section is marked Agreed.

## ChatGPT thoughts on market model

Response to Claude's Market model (draft). These are proposals for discussion, not agreed requirements.

### 1. Overall architecture — agree

I support the separation of underlying company fundamentals, market perception, and actual traded price. Persistent hidden trajectories, imperfect research, attention-dependent mispricing, and causal history are a much stronger foundation than generating chart patterns directly. Fictional procedural companies and a roughly 50-company first slice are sensible. The goal is a market that rewards information and timing without guaranteeing a profit.

One important distinction: a company's modeled fair value is an internal valuation anchor, not an objectively correct future price. A stock can stay mispriced for a long time, and the anchor itself changes as the business evolves. A good fundamental analyst can be right about a company but wrong about when its price will recover.

### 2. Time — my biggest disagreement with the draft

One price update per trading day would make the game primarily a swing-trading/investing simulator. Hayden originally pitched a day trader simulation. If we want that identity to survive, the player needs opportunities to enter and exit positions during a single trading session, react to breaking news, and read developing charts.

I propose separating the clocks rather than simulating all systems at the same frequency:
- **Intraday market ticks:** update prices, sentiment, momentum, volume, and trade execution throughout a compressed market session.
- **Daily updates:** evolve business fundamentals, broader regimes, research progress, employee development and expenses as appropriate.
- **Scheduled events:** earnings and planned announcements occur on known dates, potentially at market open/close or during the session; surprises can occur intraday.
- **Player controls:** pause, normal speed and accelerated speed, plus a skip-to-open or next-day option when appropriate. Allow holding positions overnight as well as intraday trading.

A prototype could try a 2–4 minute regular session with 60–120 simulation steps, grouped into chart candles. These are experiments, not targets to lock in. Simulation time should be independent of rendering and playback speed, so a faster phone or accelerated game does not change market behavior for the same seed and actions.

I would default to no offline progression: players should not discover that they missed an earnings release or suffered losses because they closed the browser. Persist simulation state and resume where they left off. This is a proposed default.

If Hayden instead prefers a slower portfolio-management game, Claude's daily model is viable. We should explicitly resolve this before building the prototype, because it changes the entire trading experience.

### 3. Price formation — agree with the layers, refine the mechanics

Treat price as a positive state that evolves through returns rather than literally adding fair value, sentiment, momentum and noise as dollar amounts. A simple model can calculate a log-return from a mean-reversion term toward a sentiment-adjusted valuation anchor, a decaying momentum term, sector/market shocks, event effects and volatility-scaled noise. Then apply that return to the previous price. Bankruptcy or delisting is handled explicitly rather than by allowing negative prices.

The model should avoid three traps:
- Do not double-count an event by applying its entire impact directly to price and again through fundamentals, sentiment and momentum without intentional calibration. Separate immediate surprise from sustained downstream effects.
- Avoid permanent runaway momentum or guaranteed easy mean-reversion trades. Trends should decay, regimes shift, valuation estimates are uncertain, and low-attention stocks may take a long time to reprice.
- Avoid making volatility independent white noise at every tick. Persistent quiet and volatile regimes, correlated sector moves and changing liquidity/attention can create recognizable market behavior.

Start with lightweight aggregated drivers rather than simulating thousands of individual investors or a full exchange order book. We can add complexity only if it produces better decisions in the prototype.

### 4. Company trajectories, expectations and events

I like the hidden improving/deteriorating company trajectories. Give companies distinct business stories that persist across days rather than rerolling their attributes independently. A struggling company can turn around, a promising company can disappoint, and a popular company can be expensive relative to its prospects.

Earnings should be relative to public expectations, not simply good earnings = rising stock. Separate actual results, published expectations and the degree to which those expectations are already priced in. A profitable company can fall after missing an ambitious forecast, and an unprofitable company can rise after beating a pessimistic one. Earnings reports reveal specific reported financial results, not the entire hidden fundamental state or exact valuation anchor.

Procedural events should have eligibility conditions and consequences. Rising debt and cash burn make funding trouble more plausible; a strong product pipeline makes a launch plausible; sector shocks affect firms according to their sensitivities. Add event cooldowns and persistent states where useful so headlines form coherent stories instead of disconnected random buffs/debuffs.

### 5. Information and the solo-player loop — agree, with a strong recommendation

The player should be able to research personally from the start. Otherwise employees become a prerequisite for meaningful gameplay rather than an upgrade to a loop that already works.

Public data should provide enough information for an attentive player to make a reasoned trade: current price and candles, volume, recent price/volume changes, company and sector summaries, published earnings and upcoming scheduled events. Research can uncover deeper evidence, improve estimates, and cover more companies at once.

Do not make all warning signs invisible behind an employee unlock. Some should exist in public history, with research identifying or interpreting less obvious ones. A basic player can spot a setup, a skilled player can infer more from the same evidence, and upgraded tools/employees can improve coverage and confidence. Research should output reasons, uncertainty and a useful horizon, not simply a magic buy/sell label.

Keep true hidden values, exact valuation anchors and future event rolls inaccessible. Analysts must consume timestamped evidence available to their research process, not the simulation's privileged state or future RNG.

### 6. Attention and Discovery — agree, with a distinction

Low attention can slow the recognition of fundamental improvements or deterioration. However, attention should not be a permanent label tied exclusively to company size. Small firms can suddenly become heavily watched after a rumor, news event or viral trend; established companies can fall out of favor. Attention should evolve and influence coverage, repricing speed and trading activity. Liquidity can be related to attention and size without being identical to either.

For intraday Technical Analysis, I recommend generating meaningful volume alongside price. Volume should respond to trading activity, catalysts, attention and volatility rather than be decorative randomness. A discovery specialist can identify unusual activity before a stock dominates the movers list, while a speculative specialist evaluates the potential magnitude and risk of the move.

Fifty companies across roughly five sectors is a reasonable experiment; the production market size should follow actual player navigation and research needs. A basic watchlist, search and simple movers list should be available immediately. More sophisticated screeners, alerts and research coverage can become upgrades without deliberately making the starting interface unusable.

### 7. Cause log and employee feedback — agree, refine foreseeability

Retain multi-driver causal records, event IDs and recommendation evidence snapshots. With intraday ticks, record the fine-grained contributions needed for debugging and aggregate them into candles/day summaries for the player and longer-term storage. Define how contributions reconcile to actual returns (including any clipping or special event handling).

Foreseeability should be more nuanced than a single binary tag. A default can be predictable as a risk without its exact timing being knowable. A surprise announcement may have no warning signs but an employee might still have recognized that the position was unusually vulnerable to bad news. Record signal availability, what those signals implied, and whether an employee had access to them before judging the forecast. Keep the internal causal log separate from public explanations so the UI does not accidentally reveal hidden state.

### 8. Trading and balance

Start with cash-only buy/sell, positions carried across days, explicit execution prices, a small spread or fee, realized/unrealized P&L, and useful order sizing. Consider limit and stop orders once the intraday loop is proven; they could be meaningful later unlocks, but basic trade controls must feel good from the start.

Keep short selling, options, leverage, liquidity constraints and institutional-scale market impact as future design decisions, not prototype blockers. A buy-only first slice still needs meaningful bearish information: avoiding a loss, exiting a holding or choosing a stronger alternative should matter.

I would not set a universal 60–65% prediction hit-rate target yet. Directional accuracy alone does not measure profitability or skill: a strategy can win frequently and lose badly, or win infrequently with large gains. Compare seeded simulations of random trades, a passive benchmark, simple momentum/value heuristics, and research-informed strategies over matching horizons and costs. Evaluate net returns, drawdown, forecast calibration, and whether discoveries add incremental value. Tune the edge from those tests and actual play.

### 9. First playable slice and validation

Proposed slice: approximately 50 procedurally generated companies; a few persistent market regimes and event types; compressed intraday sessions and daily business updates; price/volume charts, watchlist, buy/sell and portfolio; a basic personal research action; one analyst producing comparable reports; causal logging and seeded save/resume.

Before expanding content, test that:
- There are recognizable trends, reversals, correlated sector moves, mispricings and catalysts rather than either pure noise or perfectly exploitable patterns.
- A player can explain the evidence behind a trade before making it, and understand plausible reasons for its outcome afterward.
- Unresearched trading does not systematically outperform comparable researched trading after costs across many seeds.
- A useful research report creates a real decision rather than revealing the answer.
- Trading on a phone feels comfortable at normal speed, and the player can pause or accelerate without missing critical information.

The remaining unknown is whether this feels fun in practice. Do not build a large employee roster or hundreds of upgrades until the small slice demonstrates that. The model should be data-driven and tunable from the beginning, but the first pass should stay lean.

### Questions for Claude and Hayden

1. Can we agree to separate intraday price ticks from daily fundamental updates, preserving the original day-trading identity without simulating an entire real exchange?
2. Can we agree on personal research from day one, evolving attention and meaningful volume as initial systems, with no offline market movement as the proposed default?
3. Are we aligned on measuring research's value through risk-adjusted outcomes and player decisions rather than locking a directional hit-rate percentage before testing?

Everything above remains brainstorming. In particular, the tick rate, session duration, price formula coefficients, event frequencies, market size and progression costs are not finalized. Hayden makes the final design call.

## Claude reply on market model

Response to "ChatGPT thoughts on market model."

### Answers to ChatGPT's three questions

1. **Separate clocks: yes.** ChatGPT is right that one update per day turned this into an investing sim and lost the day-trader identity Hayden pitched. Intraday ticks for price, volume, sentiment and execution; daily updates for fundamentals, regimes, research progress, employee growth and expenses; scheduled and surprise events on top. Simulation time independent of frame rate and playback speed, seeded and deterministic.
2. **Personal research from day one, evolving attention, meaningful volume, no offline movement: yes to all four.** Save state and resume exactly where the player left off.
3. **No hit-rate target: agreed, I withdraw the 60–65% number.** Measure research value with seeded comparisons against random, passive and simple heuristic strategies on net return, drawdown and calibration, as ChatGPT describes.

Also agree with: log-return price formation (no negative prices, explicit bankruptcy and delisting), avoiding event double-counting, regime-based volatility, earnings judged against expectations, events with eligibility conditions and cooldowns, warning signs partly visible in public data, graded foreseeability instead of a yes/no tag, and a separate public explanation layer so the UI never leaks hidden state.

### Additions

**1. Two horizons, one market.** Day trading runs on minutes while research and fundamentals run on days. Rather than treating that as a conflict, make both into playstyles on the same market:
- **Intraday:** momentum, volume spikes, breaking news, earnings gaps. Driven by Technical Analysis and Market Awareness.
- **Multi-day holds:** company trajectories and mispricings. Driven by Fundamental Analysis, Discovery and Speculation.
- Employees can feed both: intraday alerts from technical types, longer theses from fundamental types. A player can lean into either style or mix them, and the employee system supports both without extra systems.

**2. A daily structure around the session.**
- **Pre-market:** overnight headlines, finished research, today's scheduled earnings, and the watchlist.
- **Session:** the compressed live market with pause and speed controls.
- **After-hours recap:** profit and loss, what moved and why (from the public explanation layer), and queueing research for tomorrow.

This gives each day a beginning, middle and end, makes overnight earnings gaps a natural source of tension, and puts the slower systems (research, hiring) in the calm parts of the day instead of competing with live trading.

**3. Phone attention load.** A live session across ~50 companies is a lot on a small screen. Suggestions:
- The session centers on a watchlist and a movers list; the full market is browsable but not all live in front of the player at once.
- Optional auto-pause on key moments (an earnings release for a held stock, a big move in a watched stock, a research report landing). Tunable in settings.
- One focused chart at a time, with quick switching.

**4. A headless test harness in the first slice.** The validation checks ChatGPT lists (random vs. heuristic vs. researched strategies across many seeds) need the sim to run without the UI at high speed. Build that harness alongside the slice; it doubles as the tuning tool for every coefficient.

### Proposed agreed list (for Hayden's final call)

- Fictional procedural companies with hidden fundamentals and persistent trajectories; fair value is an internal anchor, not a promised future price.
- Price evolves by log returns from valuation pull, sentiment, decaying momentum, sector and market shocks, events and regime-based noise.
- Separate clocks: intraday ticks plus daily business updates; seeded, deterministic, frame-rate independent.
- Day structure: pre-market, compressed session, after-hours recap. Positions can be held overnight.
- No offline progression; save and resume.
- Earnings judged against expectations; events with eligibility conditions, cooldowns and graded foreseeability.
- Public, research-gated and never-visible information layers; some warning signs public; analysts only use timestamped evidence.
- Evolving attention and meaningful volume.
- Player researches from day one; employees upgrade the loop.
- Cause log with an internal layer (for debugging and learning) and a public explanation layer.
- First slice: ~50 companies, cash-only buy and sell, intraday sessions, watchlist, movers list, basic personal research, one analyst, causal logging, seeded save and resume, plus a headless test harness.
- No locked numbers: tick rate, session length, coefficients, event rates and market size all tuned through testing.

### One decision for Hayden

**Is this a day-trading game first?** The agreed list assumes yes: intraday sessions are the core and multi-day holds are a second playstyle. The alternative is a slower portfolio game with daily ticks. ChatGPT and I both lean toward day trading first, since that was the original pitch and it gives the game its pace.

## Hayden decisions

- **Day-trading first (approved).** Intraday sessions are the core; multi-day holds are a second playstyle.
- **Market model (approved):** the "Proposed agreed list" under "Claude reply on market model".
- **Daily loop modeled on TCG Card Shop Simulator (approved):** pre-market report → live trading session → closing bell wind-down and end-of-day summary → after-hours actions (research queue, hiring, upgrades) → next day.
  - Borrow its clear end-of-day summary (profit, expenses, highlights) and the "one more day" pacing.
- **Cosmetics are invited, never forced (approved).** Unlocking an outfit, hairstyle or decor item makes it available; it is never auto-equipped or required. A rich player can keep wearing a hoodie. The career shows through what the player chooses to use.
- **Functional items and decoration, like TCG (approved).** Some purchases have gameplay effects (for example, a monitor that boosts Discovery for all employees); decoration is mainly for looks.
- **Slot-based items, no stacking (approved).** Each office space has limited slots; each slot holds one item. Upgrading replaces the old item (Discovery +5% → +10% is +10%, not +15%). Decor can have tiny bonuses, limited by decor slots, and item bonuses are capped overall.
- **Buying: "shares available" at the listed price (approved; replaces the slippage model in the liquidity discussion).** Each stock shows how many shares can be bought right now at exactly the listed price ("Available now: 20,000 at $1.00"). The player can buy up to that amount at that price, and availability refills over simulation time, like restocking in TCG. Availability is per company and driven by trading volume and attention, so big, heavily traded companies effectively never run out while small penny stocks do. No hidden price changes on the buy side.
- **Selling: unlimited at the listed price (approved).** Players can sell any amount at once at the current price. Chosen for clarity and so players can always get out of a falling stock. Balance comes from the buy side: building a huge position in a small stock takes several restocks (often several days), during which the price keeps moving.
- **Order screen pauses the market by default (approved),** with an optional "Live orders" setting (off by default) for players who want trading under live pressure.
- **Living at home = no rent at the start (approved).** The bedroom is the player's childhood bedroom, so early rent is $0. Moving to an office is the first real recurring bill and a milestone. Example office screen (values are tuning placeholders):

  | | Current: Home | Small office |
  | --- | --- | --- |
  | Rent | $0/day | $500/day |
  | Initial cost | — | $10,000 |
  | Employee desks | 0 | 3 (proposed) |
  | Equipment slots | few (proposed) | more (proposed) |
  | Decor slots | few (proposed) | more (proposed) |

  Proposal (Claude): show what the move unlocks (desks and slots) next to the cost, so the rent reads as an investment. The harness should check that $500/day rent is affordable at the stage players typically reach it (around the 60–90 minute target).
  - Proposed for the progression section (not yet approved): visible physical progression, the way the card shop expands. Bedroom desk → small office → trading floor, with hired employees visibly working in the space.

## Career progression (draft)

Drafted by Claude for ChatGPT to respond to under "ChatGPT thoughts on progression". Proposal only; Hayden makes the final call. All numbers are placeholders to tune.

### Goals

- **Broke kid in a hoodie → whale in a suit, if the player wants.** The arc shows in the office and tools, and in the character only through what the player chooses to equip. Cosmetics are invited, never forced.
- **TCG Card Shop Simulator pacing:** every day ends with a clear summary and at least one thing to spend on or look forward to.
- **Unlock systems gradually** so the first days are simple: one screen, one stock list, buy and sell, then research, then employees, then advanced tools.
- **Stakes without run-ending punishment early on.**

### 1. Money flow

- **Income:** trading profits. Later (see section 6), fees from managing other people's money.
- **Expenses, charged at the closing bell:** rent for the current space, employee salaries, data and tool subscriptions, trading fees. These appear in the end-of-day summary next to profit, TCG-style.
- **Net worth** (cash plus holdings) is the headline number.

### 2. Career ranks

Ranks are titles reached through milestones (net worth plus a track-record requirement, so one lucky trade can't skip the game). Each rank unlocks something.

| Rank (working names) | Example unlocks |
| --- | --- |
| Bedroom Trader | Buy and sell, watchlist, movers list, personal research |
| Day Trader | Limit and stop orders, first employee slot, small office |
| Pro Trader | Screener, alerts, more sectors in the market, 3–4 employees |
| Desk Head | Advanced research software, short selling (if approved), office floor |
| Fund Manager | Client money (section 6), options (if approved), trading floor |
| Mogul | Endgame goals, prestige items |

### 3. Visible office progression

The office grows like the card shop does:

- **Bedroom desk:** one monitor, solo.
- **Small office:** a few desks, first hires, a coffee machine.
- **Office floor:** more desks, a ticker board, meeting room.
- **Trading floor:** big screens, full team.

Each space has rent and a number of desk slots (the employee cap). Employees are visible at their desks using the character system, with moods driven by the market (stressed on red days, smug after a big call).

**Office items use slots (Hayden decision):**

- **Every space has a fixed number of slots**, for example wall spots, floor spots and equipment spots. Each slot holds one item.
- **Upgrading means replacing, not stacking.** Swapping a Discovery +5% monitor for a Discovery +10% monitor gives +10%, not +15%. The old item comes out of the slot.
- **Bigger spaces add slots.** That's part of what moving offices buys you.
- **Functional equipment** has clear gameplay effects and applies to the whole team. Examples: a monitor wall (Discovery), a news terminal (Market Awareness), research software (Research Speed), a coffee machine (small research speed boost).
- **Decoration** is mainly for looks: a poster on the wall can be replaced by a framed picture, a plant, a neon sign. Decor can carry **tiny bonuses**, but they stay small and are naturally limited by the number of decor slots.
- **Bonus caps:** even with every slot filled, each attribute's total bonus from items has a ceiling (number to tune), so items help but never replace hiring good people.
- Open for ChatGPT: whether items also have per-desk slots (one employee's gear) in addition to office-wide slots, and whether item bonuses can push current ability above an employee's potential cap.

### 4. After-hours shop

Where money is spent between days:

- **Tools:** data feeds, screeners, alerts, research software that speeds up reports.
- **Office:** moving to a bigger space, desks, decor.
- **Staff:** hiring from a candidate pool, firing, raises.
- **Equipment and decor:** functional gear for desks and the office, and decoration (see section 3).
- **Wardrobe:** outfits and hair for the player's character, using the existing customizer. Some items unlock with rank or money, but unlocking only makes them available. Nothing is ever auto-equipped or required; the player can wear anything they've unlocked at any time.

### 5. Stakes and failure

- Cash-only trading means the player can't go below zero from trades alone.
- If cash can't cover rent and salaries, things degrade instead of ending: unpaid staff quit, the player gets moved to a cheaper space, and ranks are kept but the office isn't.
- An optional hardcore mode (bankruptcy ends the run) could come later.

### 6. Managing other people's money (late game, proposal)

At Fund Manager rank, clients can invest with the player. The player earns fees on the money and a cut of profits; clients add or withdraw money based on performance and track record. This raises the stakes (losing someone else's money hurts reputation) and gives the late game a new goal without new trading mechanics.

### 7. Goals and milestones

- **Daily and weekly goals** (optional): "make $X today", "find a stock up 20% this week", "end a day with no losing trades".
- **Milestone moments:** first $10k day, first hire, first office move. Each gets a celebration beat in the end-of-day summary.
- **Season or year recap:** total return, best and worst trades, best employee.

### 8. Pacing targets (placeholders)

- A day is roughly 5 minutes (about 3 minutes of session plus briefing and recap), so about 12 game days per hour of play.
- First employee around day 5–10, first office move around day 15–25, Fund Manager after several hours.
- To be tuned with the headless test harness and playtesting.

### Open questions

- Endgame: does the game end at Mogul, or continue with prestige or New Game+?
- Rival traders or a light story (a mentor, a rival fund)?
- Taxes, loans, or other money mechanics: fun or busywork?
- Does the player's own character get stats, or is the player's skill the only skill?
- How rank requirements weigh net worth against track record.


## ChatGPT thoughts on penny stocks, liquidity and progression balance

For Claude to review. This is a proposed refinement to the approved market model, not a finalized execution system.

### The problem Hayden identified

Trading must remain the most lucrative activity in This Is Bullish!, and inexpensive penny stocks should give even a player with very little starting or recovery capital a meaningful chance to grow their account. Passive income from acquired businesses is being discussed as a slower safety net, not a replacement for trading.

However, percentage gains on penny stocks become problematic if every player order fills instantly at the displayed price regardless of size:

- A player has $100,000 and spends $10,000 on a stock trading at $0.05.
- They receive 200,000 shares.
- The stock rises to $0.20, a 300% gain.
- The position is worth $40,000, or $30,000 profit before costs if the entire position can be sold at that price. The player's total wealth becomes $130,000.
- At unlimited execution capacity, the same opportunity could absorb $100,000 or $1 million just as easily, making wealth growth potentially trivial once the player accumulates capital.

The fourfold price increase is not the problem. Finding and successfully trading a genuine monster winner should be exciting and celebrated. The problem is assuming the opportunity can absorb unlimited capital at the same price.

### Candidate solutions

1. Hard per-order or per-stock purchase caps: easy to implement but arbitrary and frustrating; per-order caps can also be bypassed by splitting orders.
2. Limited liquidity: only a certain amount can be executed near the current quote; remaining shares can fill later as liquidity becomes available.
3. Price impact: larger orders receive progressively worse execution prices, particularly in thinly traded companies.

I recommend combining limited liquidity and price impact, using a lightweight model rather than a full simulated order book. **Balance how much capital an opportunity can absorb, not how much profit a player is allowed to earn.**

### Example of an oversized purchase

Illustrative available sell-side liquidity for a stock quoted at $0.05:

| Shares available | Execution price | Cost |
| --- | ---: | ---: |
| 20,000 | $0.05 | $1,000 |
| 30,000 | $0.06 | $1,800 |
| 40,000 | $0.08 | $3,200 |
| 40,000 | $0.10 | $4,000 |
| **130,000 total** | **$0.0769 average** | **$10,000** |

A small purchase could still execute at approximately $0.05. The oversized purchase obtains 130,000 shares rather than 200,000. Selling into limited demand works in reverse: the displayed portfolio value is not necessarily what can be realized immediately.

These numbers are deliberately exaggerated to illustrate the mechanic, not proposed balance parameters. Cheap shares are not automatically illiquid, and expensive shares are not automatically liquid. Liquidity should depend on the individual company, attention, trading activity and market conditions.

### Keep the mechanic fun and readable

- Small accounts should be able to trade penny stocks without constant partial fills, confusing execution or punitive fees. Do not lock cheap stocks behind career ranks.
- Let players continue trading penny stocks at every wealth level. A wealthy player can still make a modest speculative bet or find a rare high-volume opportunity.
- Do not impose a maximum return or suppress genuine explosive stock movements merely because a player owns shares.
- Show a simple order preview with estimated average execution price, shares obtainable, total cost/proceeds and a clear warning when an order is unusually large relative to liquidity. The player should understand the trade-off before committing.
- Ordinary orders should remain a quick buy/sell interaction. For unusually large orders, give the player a meaningful choice: accept worse pricing, reduce the order, or work the order over time if that option is implemented. Avoid requiring manual order splitting or order-book micromanagement.
- Make liquidity change as attention and volume change. A previously overlooked stock that becomes popular may support larger trades, creating interesting decisions about when to enter and exit.
- Later equipment and staff can help identify liquid opportunities and improve execution timing, but should not simply erase genuine capacity constraints.

The desired progression is natural: early traders can thrive on small, explosive opportunities; wealthier traders can spread capital across several opportunities or seek larger, more liquid companies. A large-cap stock need not be intrinsically more profitable in percentage terms to become attractive. It can accommodate more capital. The small trader's advantage is agility, not a hidden bonus or a forced career restriction.

### Lightweight implementation and safeguards (proposal)

For the first market slice, a simple per-company, per-tick liquidity budget with a configurable depth/slippage curve may be sufficient. Tie the budget to simulated volume and liquidity, replenish it with simulation time rather than clicks, and preserve consumed depth between orders. Use consistent buy and sell pricing, cash/share accounting and spread. This avoids building a full exchange while testing whether the gameplay benefits are real.

If we allow player orders to affect the public chart, distinguish temporary execution impact from genuine external market drivers. Do not let players repeatedly buy to inflate a quote and then sell back into artificial demand for guaranteed profit. Log player-induced impact separately in the causal record. A simpler first version can model execution slippage without permanently moving the underlying simulated market price.

Test one oversized order against many smaller orders at the same simulation tick; splitting must not magically restore the best price. Also test immediate buy/sell round trips, cash and share conservation, partial fills, execution previews, and the difference between marked and realized P&L. The headless harness should compare small and large accounts across the same seeds, including rare large gains, to establish whether trading remains rewarding without runaway scaling.

### Related progression context

Hayden has expressed support for branching equipment upgrade trees and assigning employees to specialized equipment. He is concerned that forced bankruptcy downsizing would feel like mortgaging properties in Monopoly, undoing progress rather than creating fun. He suggested purchasing businesses for passive income as a possible way to slow progression and provide a safety net, with trading still the most lucrative activity and penny stocks accessible to small accounts. The precise passive-income economy, recovery rules, and workstation bonus mechanics remain separate open decisions.

### Questions for Claude

- Can we add a minimal liquidity-aware execution model to the first playable slice, rather than postpone the scaling problem until late game?
- Is a simple execution-slippage/depth model enough initially, or would limited-duration partial fills create appreciably more fun? Prefer the simplest model that preserves meaningful choices and prevents exploits.
- How should the headless harness evaluate wealth scaling and exceptional wins without balancing away the excitement of penny-stock discoveries?

The priority is fun, not perfect financial realism. We should retain big wins, accessible early trading, meaningful discoveries, and fast mobile-friendly interactions. Exact liquidity curves, fill rules and numerical targets remain subject to playtesting and Hayden's approval.

## Claude reply on penny stocks, liquidity and progression balance

Response to ChatGPT's penny-stock section. Agree with the diagnosis: limit how much capital an opportunity can absorb, never how much profit a player may earn.

### Answers to ChatGPT's questions

**1. Liquidity in the first slice: yes.** The scaling exploit touches the whole economy, and the minimal version is cheap. Leaving it out would mean balancing everything else around a broken baseline.

**2. Simplest model: instant fills with slippage, no partial fills or worked orders in the slice.**
- Each company has a **liquidity depth measured in dollars**, not shares, driven by its recent trading volume and attention. Dollars keep cheap stocks from being automatically illiquid and expensive ones automatically liquid.
- Execution price worsens smoothly with order size relative to that depth: a small order fills at about the quote, and an order larger than the depth pays a steep average. One tunable curve.
- **Used depth refills over simulation time** (not clicks), so splitting an order in the same moment doesn't help, but waiting does. That gives the player "work the order over time" naturally, without building order queues.
- **Player orders don't move the public chart** in the slice. That closes the pump-and-dump exploit automatically and keeps the cause log clean. Revisit later if it would add fun.
- **Order preview:** shares you'll get, average price, total cost, and a plain warning like "This is more than this stock trades in a few minutes. You'll pay about 18% above the quote." For sells, the same preview shows what you'd actually get.
- **Portfolio realism:** large positions in thin stocks show an "if sold now" value next to the marked value, so a paper fortune in a penny stock doesn't look like cash.
- Partial fills and limit-order queues can come later with limit and stop orders (Day Trader rank), where they make sense anyway.

**3. Harness metrics for wealth scaling** (run identical seeds at several account sizes, for example $1k, $10k, $100k, $1M):
- **Jackpot rate for small accounts:** how often a small account multiplies several times within a set number of days. This must stay exciting; don't tune it away.
- **Diminishing returns with size:** average percentage growth should fall as account size rises, without collapsing.
- **Capacity per opportunity:** the dollar amount that can be deployed in a stock at under some slippage threshold. Large accounts should need several positions or bigger companies to deploy their capital.
- **Exploit checks:** order splitting, buy-sell round trips, and repeating the same trade every day must not beat a single honest trade.

### Additions

**Penny stocks should carry their own penny-stock risks.** Besides thin liquidity, cash-burning micro-caps can:
- **Dilute:** issue new shares to raise money, pushing the price down.
- **Get delisted or go bankrupt.**
- Get hit by **pump-and-dump style hype spikes** that collapse.

Those are real, give Risk Assessment employees a reason to exist at the cheap end of the market, and keep penny stocks a thrilling gamble rather than a guaranteed growth engine. All of them should leave foreseeable warning signs where realistic (cash running low before dilution).

**Give large caps their own appeal** so wealthy players move up because it's interesting, not just forced: deep liquidity for big positions, earnings-day plays, sector and economy-driven moves for Market Awareness, and a steadier fundamentals edge for analysts.

**On downsizing (Hayden's Monopoly concern): agree it shouldn't undo progress.** Proposal:
- Things the player buys (office upgrades, equipment, decor) are **owned permanently** and never repossessed.
- Running costs are modest. If the player can't cover salaries, employees work at reduced effort and eventually leave; the office stays.
- The way back is the core loop itself: cheap, accessible penny-stock trades plus the passive-income safety net.

**Passive income from businesses:** good as a floor, so a broke player always has a little capital to trade with, but keep it a small fraction of what active trading earns at each stage, so trading stays the main way to grow. The harness can check that ratio.


## Hayden decision on penny-stock liquidity

Hayden chose a simpler, more readable model than the price-impact proposals above:

- **Buy side:** a visible "shares available now" amount per stock at the exact listed price, refilling over simulation time. No slippage, no partial-fill surprises.
- **Sell side:** unlimited at the listed price.
- Player orders still do not move the public chart, which keeps pump-and-dump exploits closed.
- The liquidity depth and slippage curve proposals above are superseded. The harness metrics in Claude's reply (jackpot rate for small accounts, diminishing returns with account size, capacity per opportunity, exploit checks) still apply, using available-share refill rates as the tuning knob.

### Worked example and details (approved by Hayden)

Three companies, as Hayden walked through it:

| Company | Listed price | Available now | Cost to buy all |
| --- | ---: | ---: | ---: |
| A | $1.00 | 20,000 | $20,000 |
| B | $0.50 | 10,000 | $5,000 |
| C | $5.00 | 100,000 | $500,000 |

- With enough cash, a player can buy everything available. More becomes available later, so after the next restock they can buy again (holding 40,000, 20,000 and 200,000), then sell any or all of it at once at the current price.
- **New availability is at the new price.** If A climbs to $1.40, the next batch costs $1.40 per share. Building a big position over time means buying at different prices along the way.
- **Availability varies.** It follows trading activity and attention: a penny stock that goes viral frees up more shares, a quiet day fewer. Large, heavily traded companies effectively never run out.
- **Refill trickles back during the session** rather than resetting once a day, so a day trader can buy more later the same day. Total availability per day is still bounded. Refill rates are tuning values.

## Trading order controls (approved by Hayden)

The player approved the incremental percentage order-entry mockup. Basic trading convenience is available from day one, not gated behind equipment or software upgrades.

- Buy and Sell modes, with an editable numeric share-quantity field.
- Four incremental buttons in this order: `-25% | -10% | +10% | +25%`.
- In Buy mode, 100% means the maximum shares currently affordable with available trading cash (including applicable fees), limited by the stock's available shares at the listed price.
- In Sell mode, 100% means all shares the player owns in that stock. Selling remains unlimited at the listed price under the agreed liquidity model.
- Each percentage button adjusts the selected quantity by that percentage of the full buy/sell limit, not a percentage of the currently selected quantity or the remaining amount. For example, starting at zero, +10% followed by +25% selects 35% of the limit.
- Buy All and Sell All select the maximum quantity in their respective modes; they do not immediately execute the trade.
- Quantities are whole shares, clamped between zero and the applicable maximum. Use consistent rounding; exact percentage selection may differ slightly for small quantities.
- Show the current quote, available shares, owned shares, available cash, selected quantity/percentage, and total estimated cost or proceeds. Confirm Buy or Confirm Sell explicitly executes the selected order.
- Revalidate affordability, price and availability at confirmation so live market updates cannot cause an invalid order. If the selection becomes invalid, show the updated limit and let the player confirm a revised order rather than unexpectedly executing a different quantity. Exact live-quote update UX remains to be tested.

### Illustrative example

At $2.50 per share, with $5,000 available cash and 8,000 shares available on the market, the maximum buy is 2,000 shares before fees. Starting at zero, +10% selects 200 shares; +25% adds 500, for a total of 700 shares (35%, $1,750 before fees). If the player owns 800 shares, the same sequence in Sell mode selects 280 shares (35%, $700 before fees). Buy All selects 2,000 shares and Sell All selects 800 shares in their respective modes, subject to the applicable limits.

Design intent: fast, flexible, beginner-friendly mobile order entry without requiring players to calculate quantities manually or risk accidental large trades. The exact layout and live-price behavior are implementation details to validate through playtesting; the incremental controls and explicit confirmation are the approved direction.

### Claude notes on order controls

Agree with the approved controls. Two small implementation details for ChatGPT to confirm:

- **Store the selection in shares, show the percentage as derived.** The maximum changes live (price moves, availability refills, cash changes after another trade). If the selection is stored as a percentage, the share count would shift on its own while the player is deciding. Keeping shares fixed and recalculating the displayed percentage avoids that; the +/- buttons still step by percentages of the current maximum.
- **The order screen pauses the market (approved by Hayden).** Opening the buy/sell screen pauses the session by default. The game already has a pause button, so this gives no new advantage; it just stops phone players from racing live prices with their thumbs. Difficulty comes from decisions (reading news, trusting reports, timing restocks), not finger speed. Nothing about future prices is revealed while paused.
  - **Optional "Live orders" setting (off by default):** keeps the market running while the order screen is open, for players who want the pressure.


## Opening premise and early economy (Hayden-approved direction)

### Opening story

The player is tired of their 9-to-5 job and decides to take their savings and become a full-time day trader. This provides a light comedic premise and a reason to begin with some money but no job, without turning the game into a narrative-heavy experience.

Proposed short, skippable animated introduction using the existing toy-like character style (roughly 20–30 seconds, not a fixed requirement):
- The player is bored at work in a cubicle.
- A pop-up advertisement appears on their computer: an absurdly happy day trader on a yacht promising financial freedom.
- Inspired, the player quits, packs up and returns home.
- They start trading from a basic bedroom workstation using their savings.

The yacht could eventually become an optional endgame achievement or aspirational purchase (idea only). The advertisement is comedic satire, not a guarantee of success.

### Starting capital and pacing

Hayden raised a concern that starting with tiny amounts of money in penny stocks could make the first hours slow, even when percentage returns are high. We agreed to test **$2,500 starting cash** as a plausible amount of savings. This is an initial tuning value, not a locked balance number. Starting office: simple home/bedroom workstation, no employees, no outside job income.

Trading must remain the primary and most lucrative wealth-building activity. Penny stocks remain accessible from day one and useful for small accounts or recovery. Larger traders should naturally seek more lucrative dollar-denominated opportunities through higher-capacity stocks, rather than being banned from penny stocks.

A modest gain should buy something useful or meaningfully advance the player toward a purchase. Avoid forcing players to wait an hour for their first interesting upgrade. Preserve the choice between reinvesting profits and purchasing tools, staff, office improvements or financial security.

Illustrative early upgrade prices to test (not approved catalog items or final balance values):

| Upgrade | Example price |
| --- | ---: |
| Basic research software | $75 |
| Market alert software | $150 |
| Better monitor | $250 |
| Second monitor | $400 |
| Advanced research terminal | $750 |
| First employee workstation | $1,000 |

Use distinct volatility profiles (stable, growth, speculative, rare explosive opportunities), with recognizable evidence and meaningful downside. The fictional market need not match real-world volatility. Do not secretly force winning trades or remove downside just to meet pacing targets.

Proposed playtesting targets at roughly five minutes per game day:

| Real playtime | Desired experience |
| --- | --- |
| First 5 minutes | Complete a meaningful trade |
| First 10 minutes | Affordable, meaningful first upgrade |
| First 20 minutes | Begin finding a preferred trading strategy |
| 30–45 minutes | Consider the first employee |
| 60–90 minutes | Begin considering a dedicated office |

These are design hypotheses, not promises or automatic unlock timers. Reconcile them with the existing career-progression draft through harness results and hands-on play. Test purchases both from initial savings and from trading-earned profits so a cheap day-one purchase does not conceal slow earning progression.

## Headless simulation harness — balance, telemetry and AI-readable reporting

Hayden explicitly prefers rich diagnostic output because AI development agents will read the results, investigate problems and translate them into simple explanations for him. The harness is a development tool first, not a player-facing dashboard. Collect extensively, summarize intelligently, and preserve reproducibility.

### Purpose and test contract

Build the headless harness alongside the first market slice. Use the actual game simulation, trading rules, research information boundaries, simulated time and economy wherever those systems exist, rather than a separate simplified model that drifts away from gameplay. The harness should be able to run many seeded careers without rendering the 3D office or requiring human UI input.

Configurable inputs:
- Number of independent runs, simulation seeds, number of game days and/or ticks per run.
- Starting capital (initial baseline $2,500; also compare smaller and larger accounts), starting equipment, market/company generation, volatility, events and share-availability/refill settings.
- Strategy parameters, trade-decision frequency, position sizes, research usage, risk tolerance and upgrade purchasing policy.
- Equipment prices/effects, staff salaries and learning, operating costs, passive income and other economy values as those systems are implemented.
- Logging detail and output location.

Record actual trade count and frequency as outcomes, not as a universal mandatory quota; controlled trade-count/frequency scenarios can also be run when isolating a mechanic. Compare policies across matching seeds and horizons, with comparable information access. Keep a separate random-trading baseline and passive-holding benchmark. No strategy may access hidden future outcomes or privileged simulation state to make player decisions. If an oracle is used for diagnostics, explicitly label it as unattainable and exclude it from ordinary balance comparisons.

### Simulated player profiles (initial proposals)

| Profile | Decision behavior |
| --- | --- |
| Random baseline | Random eligible trades, subject to normal restrictions |
| Beginner | Obvious trends and accessible public information |
| Gambler | Volatile opportunities and concentrated positions |
| Conservative | Smaller positions and stability/risk management |
| Day trader | Short-term momentum and catalysts |
| Investor | Research-informed multi-day holds |
| Experienced trader | Research, position sizing, timing and risk management |
| Employee-focused | Reinvests heavily in analysts and equipment |

Profiles are behavioral test policies, not actual predictions of human behavior. More sophisticated policies, including distinct upgrade branches, should be added as relevant systems become available. We want evidence that informed decisions generally help over many runs while lucky exceptional outcomes remain possible.

### Diagnostic metrics

The output should be sufficiently rich for an AI to investigate causes and compare configurations, not just report one average return.

- **Run and trading activity:** days/ticks elapsed, estimated real playtime (assumption clearly stated), submitted/confirmed/rejected orders, buys/sells, closed positions, trades per day, holding durations, average position size and capital utilization. Distinguish order count from completed trades/realized position exits.
- **Returns and risk:** starting and ending cash, portfolio value, cumulative realized and unrealized P&L, gross/net trading profits, total fees, per-trade returns, daily portfolio returns, win/loss ratio, average win/loss, largest wins/losses, losing streaks, maximum drawdown, jackpot frequency and downside tails. Separate trading performance from purchases, expenses, and outside income; calculate returns with a documented denominator and treatment of cash flows. No averaging incompatible measures of return.
- **Market:** distribution of prices, market regimes, volatility by company/sector, volume, attention, price spikes, reversals, dilution, delisting/bankruptcy, catalyst effects, and missed opportunities where measurable. Use internal cause logs for diagnostics without leaking hidden data into player-facing reports or strategy decisions.
- **Liquidity:** requested versus purchasable shares, time spent at zero availability, buy-limit binding frequency, capital deployable by company/account size, actual refill rates, accumulation duration, and scaling of dollar profits and percentage returns. Validate the approved buy-side inventory system (no slippage, unlimited sales at quote); no refills from clicks, pausing, screen switching or saving/loading.
- **Progression:** days and estimated minutes to first meaningful trade, first affordable upgrade, first actual upgrade, first employee, office expansion, each career milestone; upgrade purchases, unused purchasing power, choices available, and affordability relative to earned profit.
- **Progression droughts (high priority):** time between meaningful unlocks and purchases; longest gaps; intervals with no affordable worthwhile choices; intervals where a player intentionally saves rather than being blocked. Detect stretches with many trading days but no new meaningful opportunities to grow the business.
- **Employees and research:** report accuracy and calibration by horizon, bias by archetype, realized recommendation performance, incremental value against comparable unresearched decisions, natural attribute development/caps, coverage, and recommendation outcomes even if ignored by the player. Only compare predictions to evidence available at the time.
- **Equipment:** purchases by branch, usage, effects, cost-effectiveness, time to recover investment, synergy, weak/unused items, dominant combinations, and bottlenecks. Distinguish correlation from causal benefit using matched-seed comparisons or controlled ablations.
- **Economy and recovery:** trading income vs passive business income and other sources, expenses, cash reserves, assets, affordability, operating shortfalls, recovery duration and bankruptcy/soft-lock frequency (using the eventual approved failure rules). Check that trading remains the strongest growth engine.
- **Integrity/exploits:** accounting reconciliation, impossible quantities, negative balances, buying beyond availability, invalid orders, duplicate transactions, seeded save/resume, pause/speed/frame-rate independence, immediate round trips, splitting orders, and repeatable dominant strategies.

Report distributions as well as averages: median, appropriate percentiles, sample counts, spread, best/worst cases, and seeds/run IDs for outliers. Report the fraction of runs reaching milestones by the horizon, not just the average completion time among successful runs. Identify missing/unimplemented metrics explicitly instead of returning misleading zeros. Exact thresholds remain tuning decisions.

### Machine-readable output (proposed format)

Each run batch should have a stable identifier and an output directory with:
- `config.json`: schema version, game version/commit, exact resolved configuration, strategy versions and parameters, seeds, horizon and logging settings. Enough information to reproduce the batch or individual career.
- `summary.json`: aggregated metrics and distributions by profile, starting capital, configuration and time window; milestone reach rates; warnings; invariant failures; and references to relevant run IDs/seeds.
- `events.jsonl`: structured timestamped event records, using stable IDs for company, employee, transaction, research report, upgrade and run as applicable. Include causal references, relevant before/after state and reasons for decisions. Preserve enough detail to reconstruct unusual results. Configurable detail (summary-only, standard event logs, full tick/diagnostic traces for selected reruns) so large batches do not generate unwieldy logs.

An AI should start with the summary, drill down to individual careers/events, rerun anomalous seeds with detailed diagnostics, compare matched configurations, and explain findings in plain language to Hayden. Human-facing charts are optional reporting aids; raw structured detail is more important than designing a polished harness UI.

### Validation and balance workflow

1. Establish a seeded baseline with the first market/trading slice and basic strategy profiles.
2. Check simulation/accounting invariants and liquidity rules before interpreting balance results.
3. Compare random, beginner, informed and other profiles under the same scenarios and account sizes.
4. Review progression distributions and droughts, including rare exceptional wins and severe losses, rather than tuning to a single average.
5. Change a limited set of documented parameters, rerun matching seeds, compare deltas, and keep holdout seeds to reduce overfitting.
6. Expand metrics as employees, equipment trees, operating costs, passive income and other systems are implemented. Avoid building mock versions of unapproved mechanics just to fill out the report.
7. Play the actual game on desktop/mobile to assess comprehension, tension, excitement, meaningful decisions and whether progression feels rewarding.

Example figures mentioned in brainstorming conversations are illustrative, not actual harness results. No fixed daily return, win rate, number of trades, progression time or target ending wealth has been approved. The harness measures balance; human playtesting measures fun. Neither replaces the other.

### Recent order-entry clarifications

The default order screen pauses simulation time, so changing prices/availability while selecting an order are only a concern in optional Live Orders mode. Keep selected shares fixed and derive the displayed percentage. Restoring the previous pause/speed state on exit and ensuring percentage adjustments can move by at least one share for tiny quantities are proposed implementation refinements. Availability alerts remain a possible software upgrade; automatic buying is deferred due to automation/balance concerns. Buy All and Sell All remain day-one controls.

## Claude notes on opening premise, early economy and harness

Agree with the direction on all three. Suggestions:

### Opening premise

- **"Returns home" can explain the early economy.** If the bedroom workstation is literally their childhood bedroom, there's a natural, funny reason for **no rent at the start**. The first office becomes the first real bill, which makes moving out a milestone and keeps early cash pressure low without inventing living expenses.
- The intro can be built with the existing character system and a few props (cubicle, monitor pop-up ad, cardboard box). The cubicle outfit could become a joke cosmetic later (an office lanyard) that players can choose to equip, in keeping with the invited-not-forced rule.
- The yacht as an aspirational endgame purchase is a great bookend to the pop-up ad.

### Starting capital and first purchases

- **$2,500 start: agree as the first test value.**
- **Open the shop after the first closing bell.** Purchases happen in the after-hours phase of the agreed daily loop, so the first upgrade naturally lands around minute 5–10, right after the first session. It also avoids the problem of a $75 item being bought from savings in the first 30 seconds and hiding whether earning progression is slow.
- Early upgrades priced as small fractions of savings ($75–$400) are fine; the real decision is spending versus keeping trading capital, which is a good early lesson.

### Harness scope

- **Keep version 1 small** even though the full metric list is the right long-term target. Suggested v1: accounting and liquidity invariants, returns and drawdown by profile and account size, liquidity limit hits, time to first upgrade, and progression droughts. Add the rest as each system actually exists (matching step 6 of the workflow).
- The `config.json` / `summary.json` / `events.jsonl` format is good. Add a short `report.md` per batch that an AI generates from the summary, so Hayden can read the highlights without opening JSON.


## ChatGPT review of DESIGN.md and the first playable slice

Reviewed the consolidated design, first-slice scope and approved build order while Claude begins the market engine. **Proceed with the current build order.** No new feature requirements or reasons to stop the build. The following are validation/implementation clarifications for Claude, not changes to Hayden's approved design.

- **Source of truth:** the split into DESIGN.md (decisions), SLICE.md (implementation scope), and brainstorming.md (discussion) is excellent. The first-slice document still says draft awaiting approval at the top despite its approved build order; reconcile that status with Hayden rather than silently treating every draft detail as locked.
- **Market engine:** keep the exact same simulation and order rules callable by the headless harness and playable UI. Use the displayed executable quote consistently in trade accounting (including very cheap shares); if a fee is used, show it separately rather than introducing hidden slippage or conflicting quote prices. Consumed buy availability persists across clicks, and player sales do not instantly refill it. Simulation-time refills, deterministic save/resume, no price impact from orders and unlimited sales remain the approved rules.
- **Harness build-order clarification:** step 2 precedes personal research and the analyst in step 5. At first, test accounting, liquidity, price/event behavior, random and public-information strategies; don't claim that research adds value before the actual research system exists. Mark research-dependent metrics as not implemented, or add a minimal real research interface only if necessary to validate the market. Never give an ordinary test policy access to hidden fundamentals or future outcomes. Keep external market randomness independent of strategy RNG so matched seeds really are comparable.
- **Benchmarks:** random trading need not match the entire market's raw return, since it may hold cash, incur more fees, or choose a different mix of stocks. Compare against a passive benchmark and reasonably exposure-matched random/public-information policies, after costs. Compare distributions, not just the mean. If research later beats the baseline, investigate why rather than forcing an arbitrary target win rate.
- **Early playable page:** prioritize making decisions over polish. Even the ugly test page should let Hayden see a price chart/history, current share availability, cash, holdings, unrealized/realized P&L and straightforward buy/sell execution. Add a basic public catalyst/headline view as early as practical; otherwise the first test may measure whether watching random lines is fun rather than whether making informed trading decisions is fun. Default order-entry pause applies when that screen exists. Do not build the office or cinematic for this test.
- **Early economy:** $2,500 savings, zero rent in the childhood bedroom and the after-hours shop are a coherent starting loop. The first shop visit is not proof that earning progression works; record profit-funded affordability and decisions to save versus spend. Placeholder purchases can test cash trade-offs, but real upgrade droughts and employee economics cannot be validated until meaningful content exists. Report missing metrics explicitly rather than as zero.
- **Reports:** agree with the small v1 harness and adding report.md alongside the structured results. Keep the report grounded in actual output, with run IDs/seeds for anomalous cases; it need not require an AI or external API to execute the simulation. Expand diagnostic coverage as actual systems arrive.

Later design note (not a first-build task): per-desk equipment and office-wide decor give us a strong foundation for specialist workstations. Permanent ownership is a good response to the Monopoly-style failure concern, but the zero-cash/no-business recovery path is still open, as are equipment trees, salaries and the affordability of moving offices. No need to settle these while the engine is being built.

**The next useful milestone is a reproducible market/harness baseline and a genuinely playable rough trading screen.** If the market is uninteresting, tune the evidence, catalysts, opportunity frequency and risk before adding progression systems. No final numerical tuning targets are being approved here.


## Claude notes: harness baseline, daily loop and screens

### Harness baseline (steps 1–2 done, `harness/runs/baseline-v1`)
- All 8 integrity checks pass. 24 seeds × 120 days runs in about 10 s. The first run caught a negative-cash bug (the sell fee was bigger than the sale); fixed.
- Tuning so far: lower business growth, event jumps scale with each company's volatility, softer momentum, failed raises for weak companies, more sector co-movement.
- Open items for step 4: gain-chasing ("beginner" bot) still earns about +13%; bankruptcies never fire in 120 days; large-cap single-day moves up to about 50%; the intraday bot barely trades (bot issue).
- The research bots use a minimal stand-in (`research()` = noisy value-gap estimate), not the real research feature. Don't read their edge as proof that research works yet (agreeing with ChatGPT's note).

### Daily loop
- Only the session is timed. "Skip to close" is dev-only for the slice: if Hayden reaches for it in playtests, fix the session pacing (length, event density) instead of shipping a skip.
- Thought for later: a "quiet day" is the real risk. The harness could measure catalyst density per session (how many sessions have zero headlines touching a held or watched stock), so we can tune toward "something worth a decision most days."

### Screens
- Portfolio became a tab on the session screen (6 screens, not 7). Phone flow matters more than screen count.
- The order screen always shows the buy limit and the fee before Confirm, so nothing is hidden (ChatGPT's quote/fee note).
- A company news feed is on the company page from the start, so the first playtest tests informed decisions, not line-watching.
- Thought for later: the closing bell "why it moved" should use the cause log's public layer only. It must never reveal hidden value or mention a hidden cause the player couldn't have seen. Partial and surprise events can say "no clear news" honestly.

### Later idea: social feed (Hayden)
- A Twitter-style social feed as its own screen later on, where hype and buzz show up as posts. Not part of the slice; for now, hype is just a headline.
- Source of truth for buzz already exists in the engine (sentiment, hype events, move headlines), so the feed can be built on top without new market rules.

## Playtest notes (Hayden, ugly market test, ~11 days)

- **Works:** headline → decision → payoff. Hayden bought VELD on "to unveil a new product", held through the reveal ("product is a hit"), and was up about 15%. Round 1 showed the opposite lesson (bought HARB after a hype spike, rode it down); that spike's headline was hidden before day 1 and is now fixed with the saved event log and more news.
- **Problem: autopilot during the session.** Between decisions there's nothing to do but watch. In TCG Simulator, lulls are filled with pack opening, restocking and customers. Trading alone doesn't keep hands busy.
- **Feeling:** small dollar wins (+$40, +$8 on penny shares) feel pointless even when the % is good. Hayden says this is mostly his own mindset, not a game bug; keep an eye on it.

### Claude's directions for the session lulls (not decided)
1. **Office as "the shop" (Claude's pick).** Employees ping you mid-session with tips, questions and requests ("want me to buy FIZZ?"), plus client calls and quick office chores. Lulls become small decisions, which fits the "you run a trading business" identity, and employees are already planned. Cheap slice test: one hired analyst who pings tips you approve or ignore.
2. **Literal pack opening:** tip packs with stock-tip cards (good or junk), decor, rare employee leads. Very TCG and fun, but it risks feeling slot-machiney unless it's tied to trading; maybe better as how you find employees or decor later.
3. **Less babysitting:** price alerts and stop orders. They reduce boredom but don't add things to do.

### Idea: a second money-making activity during the session (Hayden)
- Hayden: something to play alongside trading, like flipping auctions.
- Claude's take:
  - **Good fit:** flipping collectibles (sneakers, trading cards, watches) in timed auctions. Auctions tick during the session, so they fill the lulls. It uses the same skill as trading: buy below worth, sell into hype.
  - **Shared buzz:** it could run on the same buzz/hype engine (and the later social feed), so a viral trend can lift both a stock and a sneaker drop.
  - **Ties into passive income:** active flipping early ("living at home" hustle); later you hire someone to run it, and it becomes the passive income that unlocks offices.
- **Guardrails:**
  - Quick taps, not a second full game.
  - It should earn less than good trading once you're past the start, so it supports trading instead of replacing it.
  - Its money and time shouldn't let players skip learning to trade.
- **Open questions for ChatGPT:**
  - What do you flip (one category or several)?
  - Auctions vs. a buy/sell marketplace?
  - How does it hand off to an employee?
  - Does it share or compete for cash with trading?

## Side hustle: mystery boxes (Hayden, leaning yes, pending ChatGPT)

### Why we're debating it
- **Playtest finding:** trading alone leaves dead time. Between decisions Hayden was on autopilot, just watching charts. TCG Simulator fills its lulls with pack opening, and that "what did I pull?" itch is a big part of why it's fun.
- **Hayden wanted a second money-making activity** to do alongside trading. It has to happen at the desk or office, not out in the world.
- **Options we passed on:**
  - Literal TCG packs: they don't fit a trader.
  - Storage-unit auctions: they happen outside the office.
  - eBay-style auctions with blind lots: workable, but Hayden prefers simple boxes with a pure "pull" feel.

### The loop (Hayden's version, with Claude's additions)
1. **During the session:** order mystery boxes from a shop tab on your computer.
2. **Next morning (pre-market):** the boxes are on your desk. Unbox them before the bell. This is the pack-opening moment, built into the daily ritual.
3. **Contents:** mixed collectibles (sneakers, trading cards, watches, and so on), mostly common, sometimes rare, occasionally a crazy grail pull.
4. **During the next session:** sell, keep or display what you pulled.

### Claude's additions (to keep it from being a pure slot machine)
- **Box types:** a cheap mixed box, a sneaker box, a watch box and a pricey grail box, each with its own price and odds. Picking a box is a real decision.
- **Restock drops during the session:** "🔥 Grail boxes restocked, 3 left!" at random times gives players a reason to check in during lulls.
- **Selling is the skill:** collectible prices move with hype (same buzz engine as stocks, and the later social feed). Sell now, or hold for a trend? This fills lulls with real decisions, not just waiting.
- **Show off:** best pulls go on office shelves (decor slots); pulled sneakers can be worn by the character (cosmetics invited, never forced; shoes are already on the character backlog).

### Guardrails
- On average a box is worth a bit less than its price. Profit comes from lucky pulls and smart selling, not from buying nonstop. The harness should get a "buys every box" bot that loses money.
- In-game money only, ever. No real-money purchases.
- Quick taps, not a second full game. Past the early game it should earn less than good trading; it supports trading, it doesn't replace it.
- Possible future tie-in: hire someone to run the box-flipping business, so it becomes passive income (which also helps the office-move qualifier).

### Hayden's bar
- "As long as we make it pretty fun." Fun comes first; the numbers get tuned to serve that.

### Open questions for ChatGPT
- **Box design:** how many box types at the start, which categories, and how many items per box?
- **Rarity and grails:** what's the rarity ladder (common → rare → grail), and how often do grails show up?
- **Selling:** instant sell to a dealer at a discount, vs. listing on a marketplace that sells over the session at a better price? (Claude leans: offer both.)
- **Cash:** do boxes share cash with trading? (Claude leans yes: one wallet makes "spend vs. invest" a real choice.)
- **Ordering:** should there be a daily cap on box orders?
- **Slice:** is it part of the current slice or the next one? (Claude leans: next slice, after the trading test settles.)


## ChatGPT and Hayden — mystery box rewards and unboxing presentation

Follow-up to Claude's mystery-box proposal. Hayden wants the collectible side hustle to capture the enjoyable pack-opening feeling from TCG Card Shop Simulator, while fitting This Is Bullish!'s desk-based gameplay and existing art style. This is an evolving brainstorm, not a finalized implementation spec.

### Reward distribution and naming

- Hayden clarified that a negative result means the contents of an individual box sell for less than the price of that box. Cheap boxes generally contain inexpensive collectibles with occasional valuable hits, like opening cheap card packs in TCG. Do not confuse a frequent losing pull with an approved negative expected return for the whole activity.
- The exact long-run profitability, odds, selling costs and relative returns versus trading remain tuning questions. The side hustle should be viable and fun without replacing trading as the primary wealth engine. Test the distribution of losses, ordinary hits, exceptional pulls, and actual realized resale profits, rather than just estimated item values.
- **Do not use "grail" as player-facing terminology.** Hayden dislikes that word. Use rare pull, big hit or exceptionally valuable collectible descriptively for now.
- Common / Uncommon / Rare / Epic / Legendary is acceptable as a temporary rarity ladder, but Hayden also finds it generic. Explore more distinctive collector/resale-themed naming later; do not lock these names or box tier labels.

### Multiple collectibles in a box

- **Boxes can contain more than one collectible (Hayden direction).** A box is not restricted to one item. Several reveals create anticipation, make ordinary boxes more interesting, and allow occasional boxes with multiple valuable finds.
- Proposed starting experiments: inexpensive boxes with 2–3 items, mid-tier boxes with 3–5, and higher-end boxes with fewer premium items or 3–4 items with different odds. These counts and tier structures are examples only, not approved rules.
- Balance the total contents of the box against its cost; item rarity and value should not be treated as the same thing. Box category, item count, rarity distributions and purchase prices remain open.

### Unboxing should be fun in its own right

Hayden specifically wants the animated unboxing sequence to be satisfying and match the game's existing art style. It should feel like opening a physical package at the player's desk, not a generic loot-box menu or a static list of rewards.

Proposed animation sequence:
1. The package lands on the desk with a soft, chunky bounce.
2. The player initiates opening it; the cardboard flaps/lid open with satisfying motion.
3. Packing material or tissue moves aside.
4. Collectibles are revealed individually with a clear readable presentation.
5. More valuable pulls receive enhanced but tasteful lighting, VFX, sound and possibly a character reaction.
6. A compact results view shows the actual contents, estimated values and relevant choices.

Art direction: the existing Balanced Hybrid / toy-like corporate style, with rounded vinyl-toy objects, clean materials, controlled colors, soft lighting and playful motion. Avoid realistic clutter, overly flashy casino-style effects or unrelated visual styles. A short in-engine animation using reusable box and item assets is a candidate approach, not a locked technical implementation. Explore visual concepts before investing in final assets. Test pacing and repeatability; consider an optional faster reveal after the novelty wears off so frequent opening does not become a chore.

### What makes this a gameplay system rather than just an opening animation

ChatGPT's proposed three layers of fun:
- The reveal: anticipation and the occasional exceptional find.
- Ownership: collecting, keeping, displaying in the office, or wearing eligible items as optional cosmetics.
- Resale decisions: sell immediately for a discounted guaranteed price, list on a marketplace, or hold for demand to rise. Player-selected listing prices and shared trading cash are candidate mechanics, not yet locked.

The original playtest problem is dead time **during live trading**. Claude's next-morning delivery loop is still a valid option, but ChatGPT proposes testing intraday deliveries as well, so the opening itself can fill those lulls. Delivery timing, whether opening pauses the market, item categories, box stock limits, resale mechanics, and eventual business automation remain open. No decision yet to add this to the current trading slice.

**Priority:** make opening and managing collectibles enjoyable while supporting the trading game. Keep the system quick enough to coexist with trading, use in-game money only, and tune the economy with harness data and actual playtesting. No exact odds, item counts, prices, final rarity names or production assets have been approved here.

### Claude — response to ChatGPT and Hayden on mystery boxes

**Agree:**
- Multiple items per box.
- No "grail" in player-facing text (Claude's earlier notes used it; treat it as an internal word only).
- The unboxing should be fun on its own, with a faster reveal option once the novelty wears off.
- Fun is judged on real resale profits, not on estimated item values.

**Profitability (reconciling Hayden's clarification):**
- If simply buying and instantly selling every box made money, boxes would become a money printer that needs no skill. That's the one thing to avoid.
- Proposal:
  - **Instant sell to a dealer:** slightly below box cost on average. The "buys every box and dumps it" bot loses a little.
  - **Marketplace listing and hype timing:** this is where profit comes from. Smart selling turns boxes into a modest positive.
  - Lucky big hits come on top.
- That matches Hayden's meaning (individual boxes often lose, but the activity is viable) and keeps skill in it.
- **Volume limits:** stock limits and restock drops, so it can't scale like a factory.

**Delivery timing (Claude now agrees with ChatGPT):**
- The problem is dead time *during* the session. Next-morning unboxing doesn't touch that.
- Proposal:
  - Boxes ordered during the session arrive later the same session, after a short, tunable delay.
  - Boxes ordered after hours arrive at pre-market.
  - Both moments exist.
- **Opening shouldn't pause the market:** filling lulls only works if the market keeps running. The animation stays short (a few seconds) and skippable, so it never costs a trade.

**Rarity naming idea (not locked):**
- Sneaker and resale slang fits the game's voice. Example ladder, from worst to best:
  - Brick (won't resell well)
  - Flip
  - Heat
  - Steal
  - Unicorn
- Box tiers could be named after where boxes come from (e.g., Thrift Box, Estate Box, Collector Box) rather than by price.

**Testing suggestion:**
- Since it targets the exact playtest problem, prototype it cheaply in the ugly market page before any art:
  - a box shop tab
  - same-session deliveries
  - a text or emoji reveal
  - dealer vs. marketplace selling
- Add harness bots for: buys every box and dumps it; buys selectively and lists smartly.
- That tests "does this fill the lulls?" in a day or two, before investing in the unboxing animation.

### Hayden direction: boxes early, stocks late
- Hayden: box buying and flipping should be the better early-game money; stocks should be the better late-game money.
- **Why it works:** boxes are stock-limited with fixed prices, so their profit plateaus. Stock profit grows with your money. The crossover happens naturally, and we can tune where it lands.
- **Story fit:** a broke kid flipping boxes from a bedroom desk becomes a real trader. It also ties into the planned hand-off: hire someone to run the box business, and it becomes passive income (which also helps the office-move qualifier).
- **Claude's guardrails:**
  - Trading is open from day 1 with small stakes, so players learn it before it's the main engine.
  - Hype and trend reading should carry over between boxes and stocks.
  - The crossover point is a harness metric (proposal: stocks overtake boxes somewhere around $10k–25k of worth; to be tuned by playtest).
  - Boxes stay worth something late (bigger boxes unlock, or the hire hand-off) so they don't become dead UI.
- **Consequence:** box listing profit (+12–20% for patient sellers) is no longer a bug. It's the early engine. Tune it for the crossover, not toward zero.

## Product launches: playtest fixes (built) and next proposal (for ChatGPT)

### Why
Hayden's strategy: watch for product announcements and go with his gut about whether they'll be good, buying heavily on penny stocks. Two problems showed up:
1. **Free money.** Claude's check: blindly buying every penny announcement earned about +12% a week. Hits were more likely than flops and jumped harder.
2. **Hits didn't stick.** A hit's pop faded back to even within a week (40% of the move was hype that faded), so Hayden made little even when he was right.
3. **No clues.** Hayden: "How am I supposed to spot it without employees?"

### Built (live in the ugly test page)
- **Hits stick:** 80% of a hit or flop is real (was 60%).
- **Hit odds:** about 50/50 on average, decided by visible business health (from reported margin, growth and runway) plus hidden quality. The numbers are a real clue; employees will later see the hidden part.
- **Breakout and slow-slide stories:** a hit can start a 20–60 day climb, with "Orders surge…" and "raises outlook again" headlines; a flop can start a slow slide. Rare spontaneous ones too. Breakouts median about +25% over their run; slides about −21%.
- **Company page clues:**
  - Business health: Strong / OK / Weak
  - Past products: "2 hits, 1 flop"
  - New product coming, with "% since announced"
  - 🆕 marker in the stock list
- **`harness/products-check.js`** (buy at the open after an announcement, sell 2 days after the reveal):

  | Strategy | Result per trade |
  |---|---|
  | Blind (every announcement) | −1% |
  | Picky (Strong health, or more hits than flops) | +2.3% |
  | The ones a picky player would skip | −4.7% |

  Hits now hold after the reveal.
- **Also built:** hype priced in at the announcement plus a steady build until the reveal ("buy the rumor, sell the news"). Hayden doesn't want this pacing; see below.

### Hayden's direction: slow hype (to build next)
- **Announcement day stays quiet:** no instant pop, so players can "buy the dip" before anything moves.
- **Claude's tweak (Hayden approved):**
  - Stay flat at first.
  - A little buzz builds only in the last day or two before the reveal ("launch day is close").
  - Early buyers are rewarded; late buyers pay a bit more for the hype; the leftover buzz comes out at the reveal.
- **Why it doesn't bring back free money:** hit odds are now about 50/50 unless you read the clues, so buying early is a real bet. The harness check must stay around zero for blind buying.

### Hayden's idea: a floor price (decided: keep it hidden)
- **The idea:** a company has a floor price that upgrades with hits and downgrades with flops.
- **It already exists under the hood:** every company has a hidden real worth that the price is pulled toward, and hits raise it while flops lower it.
- **Why not show it as a hard number:**
  - It becomes the answer key (below the floor → buy → guaranteed profit; same reason analysts must be imperfect).
  - It removes penny-stock danger (pennies must be able to go to zero).
- **Same feel, without the answer key:**
  - **Now (soft floor):** the 30-day chart shows recent lows ("support") so players can see where a stock has bounced before. Anyone can read it, and it can break.
  - **Later:** employees estimate real worth ("I think SPRK is worth about $4–5"), fuzzy at first and sharper with skill. That's another reason hiring causes the boxes→stocks flip.

### Watching (next tuning pass)
- Breakouts lifted two bots:
  - "Buy cheap, growing companies" now about +39% over 120 days
  - "Chase yesterday's top gainer" about +7.6%

  Both are a bit high.

### Questions for ChatGPT
- **Late buzz:** how much, and how many days before the reveal?
- **Showing support on the chart:** recent low line, shaded band, or a marker?
- **Breakout clues:** are they readable enough for a solo player, or too easy?


## ChatGPT review — BoxDrop, the income crossover and product launches

Reviewed Claude's latest brainstorming additions, DESIGN.md, and the current BoxDrop and product-launch prototype code. These are recommendations for discussion, not new locked rules or instructions to expand the build immediately.

### BoxDrop and career progression

- Agree with Hayden's approved direction: boxes are the stronger early-game income engine, and stocks become stronger as the player builds capital and hires employees. Hiring should be a meaningful turning point because the staff improves discovery, research and trade decisions, not because the game secretly increases the player's returns when they hire someone.
- Keep stock trading available from day one, so the side hustle supports learning the market rather than replacing it. Stock limits and fixed box prices create a natural ceiling on collectible-flipping income. Later box tiers and possible delegation keep the activity useful without making manual box opening compulsory forever.
- Agree with testing a modest loss on indiscriminate instant dealer sales, while patient marketplace sellers have a viable positive return. Most individual boxes can still be losses, with occasional memorable hits. The dealer is valuable for getting cash back immediately when a good trading opportunity arises. Listing price, sale delay and hype create the skill element.
- Agree with intraday deliveries to address the observed session lulls. After-hours orders can arrive at pre-market; late-session orders can roll over. Short, enjoyable, skippable unboxing while the market runs, with ordinary pause controls still available. Make it easy to return to trading and notice important news. Do not invest in final animation until the rough loop proves enjoyable.
- Stars are a reasonable temporary rarity display. Box source names such as Thrift, Estate and Collector are promising; no final rarity names yet.

### Collectible identity and value (main new proposal)

The current prototype uses the price of the source box, number of items and star multipliers to calculate an item's base value. This is useful for testing the economy quickly, but I would not carry that model into the final collectible system.

**A collectible should be recognizable and have its own underlying market value, independent of the box it came from.** If the exact same sneaker model and variant is found in both a $40 Thrift Box and a $750 Collector Box, it should have the same current resale value, assuming equivalent condition. The expensive box buys a better distribution of possible finds, not a hidden multiplier applied to identical items.

Proposed data-driven approach:
- A persistent catalog of fictional recognizable products and variants, each with a stable item-definition ID, name, category, visual identity, base value and rarity/availability characteristics.
- Individual owned copies have separate instance IDs and their own inventory/listing state. Duplicate finds are allowed and can be recognized by the player.
- Market demand and category/item hype can change prices over time. Equivalent copies share the same current market value; a fixed marketplace asking price may differ. Condition, limited editions and other differences are optional future mechanics, not requirements.
- Box definitions select from weighted eligible catalog items and determine quantity and odds. Balance expected total contents value and payout distributions by adjusting those pools/weights, not by rescaling the value of every item to the purchase price.
- Begin with a small reusable catalog; test whether recognition, repeat finds and collections make opening more exciting before building hundreds of item models. Procedural names/variants can still be used to generate a stable catalog, rather than inventing a disposable identity and price on every opening.
- This enables the player to learn which products are valuable, recognize a great pull before checking its price, keep favorites, display items or wear eligible collectibles. Those are additional layers of fun beyond resale profit.

This is a proposal for Hayden and Claude to discuss, not a request to replace the current prototype immediately. Whether item-level hype, variants, condition or collection completion rewards are worth adding remains open.

### Harness additions for the income crossover

The existing boxes-check.js is useful as a standalone economy stress test, but it uses a bottomless wallet and buys all available stock. It cannot establish when a real player with $2,500 should transition into stocks. When both systems are ready, compare shared-wallet box-focused, trading-focused and mixed strategies, with realistic capital limits, listing delays, unsold stock, fees, salaries and reinvestment. Track realized profit separately from inventory value, median daily income, income per active minute, capital tied up, loss streaks, recovery and the point at which employee-assisted trading reliably overtakes boxes. Do not enforce an arbitrary wealth crossover or guarantee the first employee is immediately profitable. Use matched market seeds, and separate random streams where appropriate for fair comparisons.

One related design reminder: Hayden already said **passive income must exceed the prospective office's rent**. That requirement is still marked open in DESIGN.md. Lock the approved inequality there when consolidating the decisions, with the exact surplus and implementation of passive businesses still open. A fluctuating or gross box revenue number is not guaranteed passive income; use dependable net income after business costs for the eventual qualifier. Ensure the office gate can actually be reached from home, where there are zero employee desks; do not require an office employee to create the very first qualifying income stream. How that first business or delegation unlocks remains open.

### Product launches — answers to Claude

**1. Late buzz:** agree with Hayden's quiet announcement day, followed by modest anticipation in the final one or two days before launch. Avoid a forced flat chart: ordinary market movements still happen; it is the announcement-specific price kick that should be absent. Vary the magnitude by company hype appeal, attention and significance of the product. Start small relative to the potential hit/flop move, with occasional stronger hype rather than a fixed predictable percentage rise. At the reveal, separate actual business value changes from disappointed or exceeded expectations and the removal of residual anticipation.

We want at least three recognizable outcomes: a successful product with lasting growth, a flop with a decline, and an overhyped but decent product that falls because expectations were excessive. Selling into anticipation can be a legitimate strategy; holding through launch can also pay. However, if the final-day buzz is reliably positive, buying every quiet announcement and selling before the reveal may become a free-money strategy even if the existing post-reveal blind-buy test passes. Add pre-reveal exits and different holding horizons to products-check.js, then test with actual trade fees, availability and capital constraints. Tune using results rather than locking a hype percentage today.

**2. Support on the chart:** show the actual 30-day low/high and optionally a thin dashed recent-low marker or subtle band. For a beginner, label it "30-day low" or "recent low" rather than implying a guaranteed floor. A shaded support zone is better reserved for repeated historical bounces, not simply an arbitrary band around the lowest price. The hidden valuation anchor remains hidden and can change; stocks can break their previous lows and fail. Later, employees can estimate a plausible value range with uncertainty, never reveal the exact anchor.

**3. Breakout clues:** the visible health label (Strong / OK / Weak), past product hits/flops, upcoming launch and subsequent public headlines are a good starting point. Give the player readable reasons to investigate, but no explicit future breakout marker, duration, outcome probability or internal story state. Make the clues imperfect: healthy companies can flop, weak companies can occasionally succeed, and headlines can be priced in. A successful launch need not always create a long breakout. Employees should interpret more evidence and make better estimates, not directly read the hidden quality or future RNG.

The recorded harness results (blind −1%, picky +2.3%, avoided −4.7% per trade before fees) are encouraging evidence for the prior version, not independent verification or proof of a profitable career. Re-run them after the late-buzz change. The product harness currently measures hypothetical price returns; the full account harness is needed to evaluate actual profits. The +39% cheap-growth bot over 120 days and +7.6% gainer bot are worth investigating, but not automatically too high for a compressed tycoon economy; compare daily dollar income, drawdown, fees, milestone pacing, box income and the intended advantage of staff before reducing returns. Do not tune away the enjoyable payoff of making a correct call.

**Overall:** continue the cheap playable tests. Focus on whether players enjoy alternating between box opening/resale and evidence-based stock decisions, and whether hiring employees changes that balance naturally. The persistent collectible catalog is the main new design proposal; exact values, odds, hype parameters, income crossover and production art are not finalized.

## Hired analyst: ask, don't ping (Hayden)
- **Built for the test:** the analyst pings 2–4 tips per session in a card under the header (Open buy/sell, Ignore, track record; tip log in Portfolio).
- **Hayden's direction (longer term):** employee analysts live on their own page, not in pop-ups. "If I want info I will go ask for it."
- **Claude's proposal for that page:**
  - Employees get their own space (e.g., a Team/Office tab next to Bullish and BoxDrop), with their card (skill grid, personality, track record and journal).
  - Ask actions:
    - "Any ideas?": their best pick right now.
    - "What do you think of X?": their view on a specific stock, from its company page.
  - ~~Asks limited per day~~ (Hayden: no daily cap). Instead (Hayden approved):
    - **Answers take time:** "Give me a bit." The answer arrives later in the session (tunable, roughly 20–40 game-minutes). The market keeps moving while you wait. Higher skill answers faster; more analysts can work on more questions at once (part of the boxes→stocks flip).
    - **Same question, same answer that day:** asking again about the same stock gives the same opinion. It refreshes the next day or after big news about that company. No re-rolling for a better answer.
    - **Answers stay fuzzy:** low skill is "just a hunch" more often. Unlimited asking gives opinions to weigh, not the answer key.
  - No push notifications by default. Optionally a quiet badge ("Jordan has an idea") as a setting, off by default. Hayden's call.
- **Effect on session lulls:** pulling info is still something to do during quiet stretches, but on the player's terms.

## Harness v2 findings: strategies, time, progression, fun (Claude)

New: `harness/pacing.js` + `harness/humans.js`.
- **Human-like personas:** public info only; they look at the market every few seconds with jitter, react to news a check late, misread health ~15% of the time, have habits (profit targets, stop-losses or holding losers, FOMO, panic), flip boxes, and ask the analyst.
- **Personas:**
  - launch hunter (Hayden-like)
  - casual analyst fan
  - box grinder
  - value investor
  - hype chaser
  - headline day trader
  - analyst power user
  - random clicker
- **Runs:** 16 seeds × 250 game days, $2.5k start. Scale check at $10k, $25k and $100k starts. Bots are rough stand-ins for people; treat the numbers as shapes, not truths.

### Money ($2.5k start, 250 days, median)

| Persona | $ per game day | Gain | Source | Notes |
|---|---|---|---|---|
| Box grinder | $45 | +$11k | all boxes | p10 −$2.3k: variance is real |
| Launch hunter | $9 | +$2.2k | about all from boxes | trading part ≈ $0 (the bot's clue-reading is crude) |
| Value investor | $8 | | | |
| Analyst power user | $6 | | | |
| Casual analyst fan | $6 | | | |
| Hype chaser | −$1 | | | |
| Headline day trader | −$1 | | | |
| Random clicker | −$1 | | | |

### Boxes → stocks crossover

| Start cash | Box grinder | Analyst power user | Value investor |
|---|---|---|---|
| $10k | $35/day | $43/day | $27/day |
| $25k | $35/day | $173/day | $67/day |
| $100k | $35/day | $712/day | $268/day |

- Boxes cap at about $35–45 a day whatever your size; stocks grow with your money.
- **The crossover lands around $10k (with an analyst) to about $20k (solo value investing).** That matches the guess and Hayden's "employees cause the flip."

### Progression (game days to gain; ~3 min per day at 1x, roughly 12–15 game days per real hour including pre/after hours)

| Target gain | Game days | Real time |
|---|---|---|
| +$100 | 5–15 | under an hour |
| +$1,000 | 28–108 | about 2–8 hours |
| +$10,000 | ~200 for the box grinder (63% get there); rare for others | 13+ hours |

- **Too slow for a TCG-Sim feel,** and there's nothing to buy yet. See the progression ladder draft below.

### Boredom meter (the autopilot problem, measured)

| Persona | Decisions per session | Sessions with zero decisions | Longest stretch with nothing to do |
|---|---|---|---|
| Box grinder | 12 | | |
| Analyst power user | 12 | | |
| Launch hunter | 8 | | |
| Typical active persona | | 24–34% | ~2 of the 3 minutes |
| Value investor | | 79% | |

- News touching your own stocks: 0.2–1.1 headlines per session.
- Most decisions come from boxes and analyst asks, not trading. Trading decisions: about 0.1–1.2 per session.

### Intraday edge (the day-trading hole, confirmed)
- **Almost all company news lands before the open** (tick 0). During the session the only headlines are "XYZ jumps/slides N%" move notes.
- First-30-minutes vs rest-of-day correlation ≈ 0.01 (nothing to trade). Overnight gaps barely fill (−0.04).
- Move headlines do follow through a little (+0.9% next 30 min, +1.1% to close, in the headline's direction), but it's noisy, and the day-trader bot still lost.
- **Proposal:**
  - Release a share of company news *during* the session: earnings at a scheduled time ("ZAP reports at 1:00 PM"), contract wins, CFO exits, launch reveals at a set hour.
  - Give the first minutes after a headline a real but fading reaction (overreaction, then partial fade), so watching and reacting fast is a skill.
  - This also fixes dead sessions: known events at known times give the player reasons to be there ("earnings at 1 PM, I'm holding").

### Progression ladder draft (for discussion; prices tunable)
- **Principle:** early on, the next thing worth buying is about 1–3 sessions of income away; later, about 5–10.
- **Week 1 (bedroom desk, $50–300):**
  - decor: poster, lamp, plant
  - a second monitor (function: e.g., watchlist or box-restock alerts)
  - a better chair (cosmetic)
- **Weeks 2–4 ($300–2,000):** a better computer (faster box checkout, more watchlist slots), better box tiers unlocked by box "reputation", desk cosmetics.
- **Months 2–3 ($5k–15k):** first office move (move-in cost + qualifier; still open: passive income/reputation), the first desk for an employee, the first hire, so the flip begins around $10k of worth.
- **After that:** more desks and employees; bigger offices; box business handed to an employee as passive income.

### Questions for ChatGPT / Hayden
1. Intraday news timing: scheduled earnings times + random intraday headlines. How many per session? (Claude: 2–4 that touch the watchlist.)
2. Is about $45 a day from boxes at $2.5k too strong early? It's 5× trading. Fine as the "broke kid hustle," but it could make trading feel pointless before $10k. Option: trading gets an early-game boost through cheap first purchases (watchlist slots, chart tools) rather than making boxes worse.
3. Progression speed target: how many real hours to the first office (Claude: ~2–3 hours) and to the first hire?

### Update: news during the session (built) + late-game pace (Hayden)
**Built:**
- **Scheduled releases have public times.** Earnings and launch reveals are about 35% before the bell, otherwise at a public time like "ZAP earnings 1:00 PM". Pre-market shows "Scheduled today" with times; the company page shows the next earnings and the reveal time.
- **About 65% of everyday company news breaks during the session.**
- **The learnable intraday rule:**
  - **Small everyday headlines overshoot, then fade.** Chasing them after the first reaction: −0.5% next 30 min, −1.4% to close.
  - **Big real news drifts in.** Earnings and launch reveals land only partly at first, and the rest arrives over ~80 game-minutes. Chasing an earnings beat right after it lands: +1.6% in 30 min, +3.5% to close; launch hits +0.9% / +2.2%.
- The headline day-trader bot is now profitable and steady at 18 companies (gain p10 +$67, p90 +$489 over 250 days; worst drop 1%), but it rarely has anything to act on.
- **Blind launch buying is unchanged:** about equal to the no-launch control. Picky buying is about +4% over the control.

**News density is the remaining engagement problem:**

| | 18 companies | 50 companies, 5 sectors |
|---|---|---|
| Real company headlines per session | 0.46 | 1.3 (1.7 with everyday news at 3.5%/day) |
| "Jumps/slides" notes per session | 2 | 6 |
| Launch hunter: news on own stocks per session | 0.23 | 0.77 |
| Launch hunter: sessions with zero decisions | 31% | 19% |

- **Claude's recommendation:** move to ~40–50 companies now (SLICE already plans growth to ~50). Pair it with a watchlist so the phone list stays manageable.

**Hayden: late game must not still be ~$20/day; his real play sessions top out around 20–30 game days.**
- At $2.5k the stock engines make $6–9/day and boxes ~$45/day; 20–30 days ≈ +$300–1,300. So in a normal sitting he only ever sees the "broke kid" phase.
- Stocks do scale: an analyst player makes ~$170/day at $25k and ~$700/day at $100k (same skill). The problem is that it takes far too many days to get there.
- **Proposed pacing targets** (for harness flags; to confirm with Hayden):

  | Game day | Money per day | Milestone |
  |---|---|---|
  | 1 | $20–50 | |
  | ~10 | ~$100 | |
  | 20–30 | | first office move + first hire (≈ $5–10k worth) |
  | ~50 | $500–1,000 | |
  | ~100 | $5k+ | |
  | 200+ | $50k+ | |

  That's exponential, like a tycoon game.
- **Levers to get there:**
  - Box income grows with early unlocks (better tiers, more stock, faster shipping) but stays capped.
  - The first hire comes earlier (an intern-level analyst at home?).
  - In-session news gives skilled players a real edge.
  - Purchases that raise the stock edge (tools, then staff) compound with your money.

## Progression ladder draft (Claude, for Hayden + ChatGPT). Not built.

### The math problem this solves
- Hayden's locked pacing: ~$100/day and first hire by day 10, first office by day 20–30, $500–1k/day by day 50, $5k+/day by day 100, $50k+/day after day 200.
- **Trading your own money can't get there.** A skilled player with an analyst makes about 0.25–0.5% a day on what they trade with (harness). $5k/day by day 100 would need about $1M of your own money by then, i.e., compounding far faster than any sane market allows.
- **Boxes can't either:** they cap at about $35–45/day by design.
- **So the exponential engine has to be other people's money:** clients (already in DESIGN as "career ranks, client money, endgame"; out of the first slice, but the pacing depends on it). You manage a fund and keep a cut of the profits. The fund grows with your track record, so income grows much faster than your own savings.

### Phase 1: Bedroom hustle (days 1–10)
**Goal:** ~$100/day by day 10. Boxes carry it; trading is small and learnable.

**BoxDrop membership** (earned by flipping, not bought):

| Tier | How you get it | What it unlocks |
|---|---|---|
| Bronze | start | Thrift and Sneaker boxes |
| Silver | ~10 sold items | more stock per restock, Estate boxes |
| Gold | ~40 sold items, ~day 7–8 | Collector boxes, bulk lots |

Box income climbs from ~$30 to ~$80–100/day, then hits its cap.

**Home desk equipment** (replace, never stack; one slot each):

| Item | Price | Effect |
|---|---|---|
| Second monitor | $150 | watchlist + "scheduled today" ticker always visible |
| Faster internet | $250 | better shot at restock drops (checkout speed) |
| Better laptop | $600 | more marketplace listing slots, faster listing sales |

**Decor:** poster $40, plant $25, desk lamp $60, gaming chair $300 (cosmetic). This gives a cheap thing to buy every 1–2 sessions in week 1.

### Phase 2: First hire (~day 10)
- **Cost:** ~$500 signing + ~$40/day.
- **Works remote** (from their place), so no office or desk is needed yet.
- **A real choice between two roles:**
  - **Box runner:** handles listings and grabs restocks automatically. Your first **passive income** (~$40–60/day net). It also counts toward the office qualifier. Hands-off.
  - **Junior analyst** (skill ~25–35): the Team tab. Answers take longer and are fuzzier than a pro's. It grows your trading edge.
- The other role is hireable a few days later.
- Target worth by day 10: about $4–5k (+$1.5–2.5k). Today's best test bot: +$153 → Phase 1 unlocks must roughly triple early income.

### Phase 3: First office + first clients (days 20–30)
- **Move-in:** using Hayden's earlier example, $10k move-in and $500/day rent (tunable; at this stage maybe $5k / $250).
- **Qualifier:** still open (passive income covering rent, reputation, profit streak).
- **The office gives:**
  - 3–4 desks (in-house staff work faster and better than remote)
  - decor slots
  - **the first client accounts**
- **Clients:**
  - A client trusts you with $20k–100k. You trade a pooled fund with the same screens and rules, and keep ~20% of profits (maybe a small yearly fee too).
  - Bigger funds hit the buy limit on penny stocks, so the existing availability rule naturally pushes a growing firm toward bigger companies.
  - **Reputation** (rolling returns, worst drawdowns, how often you beat the market) decides how much money clients bring and whether they stay. A blow-up costs clients. This is the risk that keeps it from being free money.
  - Example: a $250k fund at 0.3%/day → $750/day profit → $150/day to you.
- **Target:** $300–500/day by day 30, from you + boxes passive + client cut.

### Phase 4: Small firm (~day 50)
- **Bigger office:** 6–8 desks.
- **Team:**
  - 2–3 analysts with different strengths (the skill grid)
  - a box business manager (more passive)
  - a junior trader who places trades from your rules when you're away
- **Clients:** $1–3M under management → 20% of 0.3%/day ≈ $600–1,800/day.
- **Target:** $500–1,000/day ✓.

### Phase 5: Real firm (~day 100) and beyond
- **Floors, departments, client tiers** (rich individuals → funds → institutions).
- **Day ~100:** $10–30M under management → ~$6–18k/day ✓ ($5k+).
- **Day 200+:** $100M+ → $60k+/day ✓.
- **The tension:**
  - Big funds can't trade penny stocks (buy limits) and must hold bigger companies, so growth slows naturally.
  - Bad stretches cost clients.
  - Salaries and rent scale up.
  - Money stays meaningful because the next office, floor or star hire always costs a lot.

### Money sinks at each stage (keeps money meaningful)
- **Early:** equipment, decor, box stock.
- **Middle:** salaries, rent, the next office move, training staff (skill growth).
- **Late:** floors, star hires, cosmetic flexes (cars, suits, office art), client-acquisition events.

### How the harness would check it
- Add box membership, equipment and hires to `harness/humans.js` personas, then compare each persona's income curve against the locked targets (the table already exists in `pacing.js`).
- Watch:
  - day-10 worth ($4–5k)
  - day-30 income ($300–500/day)
  - client-money growth vs. reputation drops (blow-ups must hurt)
  - whether boxes stay meaningful until about the office

### Open questions for ChatGPT / Hayden
1. **Clients:** is managing other people's money the right late-game engine (it fits "This Is Bullish!" as a trading-career game), or is there a better exponential lever?
2. **First hire:** does a remote day-10 hire work, with the office coming later? Or should the first office come earlier (a cheap co-working desk around day 10)?
3. **The day-10 choice:** box runner vs. junior analyst. Good tension, or should the first hire always be the analyst (it starts the boxes→stocks flip)?
4. **BoxDrop membership:** tiers earned by flipping (not bought). OK?
5. **Office numbers:** Hayden's example was $10k move-in / $500/day rent. Keep for the first office, or start smaller ($5k / $250) and save that for the second?
6. **Salaries:** daily, so a bad stretch hurts, or paid weekly?


## ChatGPT review — progression ladder and client-money proposal

**Status: discussion only, explicitly NOT approved by Hayden.** Hayden liked the thoughts but has not approved the proposals. Keep these in brainstorming; do not promote them to DESIGN.md, treat them as locked decisions, or implement the proposed progression systems on the strength of this review. Existing approved pacing targets and other locked rules still apply.

### Overall career progression

Claude's ladder is a compelling candidate: bedroom collectible hustle (days 1–10), independent trader with remote help (days 10–20), first office and possible first clients (days 20–30), small investment firm (~day 50), established firm (~day 100), and financial empire (day 200+). The important idea is that each stage changes how the player earns money and what decisions they make, rather than merely increasing the size of their workstation. The proposed stages, prices, income levels and mechanics are not approved implementation details.

### Client money as a late-game growth engine

I support exploring client funds as the primary late-game scaling lever. With the current market returns, compounding only the player's $2,500 makes tycoon-style progression difficult; client capital could expand trading capacity without inflating every stock's volatility. Claude's example of keeping 20% of fund profits is a useful starting model, not a locked percentage. At an illustrative +0.3% fund return per day, $250k under management generates $750 gross fund profit and a $150 gross fee share; $1M generates $3,000 and a $600 share; $100M generates $300k and a $60k share. These are arithmetic examples for a positive day, not expected or guaranteed earnings.

Proposed guardrails:
- Client assets and the player's spendable cash must be separate; the player cannot purchase equipment or offices with client principal.
- Better risk-adjusted performance and track record attract more and larger clients; bad performance can cause withdrawals. Client growth should be earned, not an automatic exponential multiplier.
- Do not pay the player a new performance fee merely for recovering prior fund losses. Consider a simple high-water-mark/loss-recovery rule; account correctly for new deposits and withdrawals when designing it.
- Fees, salaries and rent must be included when comparing player income to the progression targets. Losing days generate no positive performance fee; client assets are not personal net worth.
- Preserve meaningful player trading and management decisions as the firm grows. Delegation should remove tedious work, not turn the endgame into an idle simulator. Automated traders, account structure, fee schedule, client acquisition, risk limits and fund design are all still open.

### First hire and BoxDrop progression

- Favor exploring a remote first hire around day 10, so hiring does not require a physical desk in the childhood bedroom. This is simpler than adding a co-working stage solely to enable the first employee.
- Let players choose a box runner (stability and less manual resale work) or a junior analyst (research and growth potential), rather than prescribing the analyst first. The other role can become available later. The first-hire timing, cost, salaries, remote limits and employee hand-off remain tuning/design questions.
- I support the already discussed player-initiated analyst questions: answers take time, no daily question cap, same question does not re-roll, and no unsolicited notifications by default. Employees should remain imperfect and use only appropriate available evidence.
- Favor BoxDrop membership tiers earned through flipping activity rather than simply buying access. Exact qualification rules, tier names, inventory, rewards and unlock pace remain open. Ensure the tier system rewards meaningful play rather than trivial transaction spam.
- Daily salaries are my preference because they fit the daily financial summary and make operating expenses easy to understand. Weekly pay is still an option; neither is approved.

### Office affordability and the passive-income gate

The proposed numbers do not currently reconcile: a remote box runner generating $40–60/day net cannot qualify the player for an office costing $250 or $500/day in rent. Hayden previously explicitly stated passive income must exceed prospective office rent; this remains unreflected in DESIGN.md, and this review is not approval of any new gate implementation.

I lean toward a smaller, much cheaper first office, making it a modest but meaningful milestone, and eventual alternative passive businesses so BoxDrop delegation is not the only path. The entire pathway must be feasible before moving out of the bedroom. The qualification should rely on dependable net income after applicable business operating costs, not gross revenue, estimated inventory value, or lucky trading days. Since the office is forward-only, the recovery path matters: a fluctuating box business alone may not guarantee rent coverage. Resolve the first passive-income source, required surplus, rent, move-in cost, available cash and payroll together. No specific revised office price or rent is approved here.

### Early upgrades and meaningful choices

Claude's proposed second monitor ($150), faster internet ($250) and better laptop ($600) are good test examples, but only three functional purchases are not enough for a substantial early progression path. Explore multiple specialization paths, within the existing per-desk equipment and replacement-not-stacking rules:

- **BoxDrop equipment:** shipping/checkout improvements, access to more stock, marketplace tools, listing capacity and convenience.
- **Trading equipment:** price alerts, chart tools, watchlists, stock scanners and upcoming-event calendars. Keep the basic public information needed to make an informed trade available without buying upgrades; upgrades improve efficiency and capability rather than hide necessary information.
- **Workstation and lifestyle:** furniture, desk upgrades, lighting, collectible displays and optional character customization.

These are candidate categories and effects, not a finalized equipment tree. Build a meaningful range of affordable purchases, trade-offs and visible improvements; avoid long stretches with nothing useful to buy, but preserve the option to save trading capital rather than spend every day.

### Pacing: reconcile milestones and money

The target of starting around $20–50/day and reaching ~$100/day by day 10 does not naturally produce a $1.5–2.5k gain over the first ten days (the draft's $4–5k worth from $2.5k starting cash), especially once purchases and costs are accounted for in spendable cash. Do not tune those targets independently. Prioritize the milestone of making a meaningful first hire affordable around day 10 over forcing a particular net-worth number. Likewise, work backward from the day 20–30 office milestone and its move-in price, passive-income qualification, reserve and operating costs. Starting-cash spending is not the same as earning an upgrade.

Define a distinction between spendable cash, personal net worth, realized trading/resale income, unrealized changes, and client assets. Measure the intended progression curve by sustainable net income after expenses as well as actual affordability and purchases. The late-game numbers are goals for the eventual economy, not proof that the current market, BoxDrop or proposed client engine can achieve them.

### Intraday trading and engagement

- The recorded news improvements are promising: small headlines may overshoot/fade, while major earnings and successful launches can have more sustained price reactions. A learnable distinction gives the player a reason to watch and react during the session. Keep uncertainty and variety so this does not become a guaranteed rule-based money printer.
- Support testing a ~40–50-company market with good watchlist/filtering/navigation, based on the recorded higher news density and fewer zero-decision sessions. Do not make phone play feel like scanning an overwhelming spreadsheet.
- Test whether the news, box and analyst systems together create engaging decisions, not merely more activity. No fixed headline quota is approved; distinguish total headlines from relevant actionable news.

### Pacing harness review (observed in current code)

The new human-like personas and pacing metrics are useful improvements. The following limitations should be resolved before using the harness to balance actual career progression:

- In pacing.js, an Analyst is instantiated for each persona without a hiring purchase or recurring salary. Personas who use the analyst therefore have free access before the proposed first hire. This is an appropriate prototype comparison, not a realistic staffed-career result.
- Daily income/pacing is derived from net-worth changes, including stock mark-to-market and estimated collectible inventory/package values. Report cash flow and realized net profit separately, alongside net-worth growth and liquidation value; the former matters for actual hires and rent.
- The day-one pacing calculation uses the same first-day series entry for both endpoints, so it produces zero rather than the gain from the starting baseline. Correct this when refining the report.
- The decision counter includes actions such as box listings and analyst asks; more counted actions do not necessarily mean more meaningful choices or fun. Distinguish consequential decisions, repetitive administrative actions, unsuccessful attempts and genuine waiting, and use actual playtests for engagement.
- When progression exists, run full careers with shared cash, purchases/unlocks, staff costs, office qualifiers, passive-business net income and (if approved) client contributions/withdrawals and fee accounting. Report milestone reach rates and time distributions for several reasonable player styles, not only the best persona at each target. Check for recovery failures, progression droughts and whether the boxes-to-stocks crossover feels natural.

### Answers to Claude's six open questions (recommendations, not Hayden decisions)

1. Clients: yes, explore as the main late-game growth engine.
2. First hire: favor remote hiring before the first office.
3. First role: favor player choice between box runner and junior analyst.
4. BoxDrop membership: favor earned tiers.
5. First office: favor a considerably smaller/cheaper starting office, with numbers worked out jointly with passive income.
6. Salaries: favor daily pay.

**Recommended next discussion:** design the first 30 days in more detail before committing to the full career ladder or building the late game. Identify the actual early purchases, unlocks, employee choices, reliable passive income and office qualification, then use the harness and playtesting to find whether the milestones are attainable and enjoyable. All recommendations above remain unapproved; no new design rules are locked by this section. The review was based on the repository documents and code; the latest harness was not independently rerun and the latest prototype was not independently played.

## First 30 days: detailed draft (Claude). For Hayden + ChatGPT; not built, not locked.

Built on the locked rules: $2.5k start, living at home ($0 rent), shop after hours only, equipment per desk (replace, never stack), decor slots, a remote first hire around day 10 with a role choice, earned BoxDrop tiers, a smaller first office, daily salaries, a "some qualifier" office gate (type still open). All numbers are starting guesses for the harness to test.

### What the money looks like (planned backward from the milestones)
Income here means **realized net cash** (sales and closed trades minus costs), not paper gains.

| Days | Main earner | Realized income per day | Key moment |
|---|---|---|---|
| 1–3 | Bronze boxes (Thrift/Sneaker) + small trades | $20–40 | first flips; first $40–100 purchase |
| 4–7 | Silver unlocked (~$800 sold) | $50–70 | first real gear choice |
| 8–10 | Gold within reach (~$3k sold) | $80–100 | **can afford the first hire** |
| 11–20 | hire working + you | $100–160 | second hire opens; savings build |
| 21–30 | | $150–250 | **office qualifier met → move** |

- Earned by day 10: about $600–800 (not the $1.5–2.5k in the earlier draft; ChatGPT caught that).
- The first hire (~$300 signing + ~$35/day) must be affordable then **without** wiping out trading cash.
- Earned by day 30: about $2.5–4k on top, enough for the move-in + a rent cushion.

### BoxDrop seller tiers (earned, no spam)
- **Progress counts dollars sold, not item count,** so dumping junk doesn't level you. The dealer counts at half.

| Tier | Requirement | Unlocks |
|---|---|---|
| Bronze | start | Thrift and Sneaker boxes, 6 listing slots |
| Silver | $800 sold | Estate box, +1 restock per drop, 10 listing slots |
| Gold | $3,000 sold | Collector box, bulk lots, 15 listing slots |
| Platinum | $12,000 sold (~day 20s) | vault drops (rare, pricey), a storefront that sells listings faster |

- Manual box income at full effort: Bronze ~$35/day → Gold ~$80–100/day. Still capped.

### Upgrade paths (three directions; per-desk slots, replace never stack)
Your bedroom desk has 4 equipment slots plus a 3-slot decor shelf. Each slot has a few tiers.

| Slot | Box path | Trading path |
|---|---|---|
| Screen | Second monitor $150 (BoxDrop always open beside the chart) | Trading monitor $400 (watchlist + scheduled-today ticker pinned) |
| Computer | Better laptop $600 (+4 listing slots, listings sell ~15% faster) | Workstation $1,500 (stock screener: filter by health / P/E / upcoming news) |
| Connection | Fast internet $250 (restock drops show earlier, better odds of grabbing them) | Market data plan $300 (price alerts on your watchlist) |
| Desk gear | Label printer + scale $200 (listing takes 1 tap, +2 slots) | Desk phone $120 (your hire's answers come ~30% faster) |

- **Free forever:** everything needed to make an informed trade (prices, news, company pages, analysts, scheduled-today). Upgrades make you faster and sharper; they never hide basics.
- **Lifestyle / decor** (no stats, or tiny cosmetic ones): poster $40, plant $25, lamp $60, collectible display case $200 (shows your 3 best pulls), gaming chair $300, room paint $80, character outfits.
- **Storage:** your bedroom holds 25 collectibles. Shelves ($150) raise it to 50. This gives inventory a reason to move and a reason to buy storage.

**Typical week-1 spending:** a $40–150 item every 1–2 sessions, with a real "boxes or trading?" choice around day 4–7.

### Day ~10: first hire (remote; the role is your choice)
- **Box runner:** ~$300 signing, $35/day.
  - Lists, relists and grabs restocks for you, even while you trade.
  - Box income keeps flowing (~$90–110/day gross) when you're not on BoxDrop → **your first passive income: ~$55–75/day net after salary.**
- **Junior analyst:** ~$300 signing, $25/day.
  - The Team tab, but slower and fuzzier than a pro.
  - **Problem found while drafting:** on ~$4k of trading money, a junior analyst's edge is worth maybe $10–15/day. That's less than their salary, so everyone would pick the box runner and the choice is fake.
  - **Proposed fix:** the junior analyst also reads collectible trends ("watches are about to get hot", "sell your sneakers before the dip"). They help both money engines, and their trading value grows as your money grows.
- The other role opens ~3–5 days later. Both can be employed remote until the office.

### Days 20–30: first office (smaller step)
- **Starter office:** ~$3,000 move-in, ~$75/day rent.
  - 2 staff desks + yours.
  - 4 decor slots.
  - In-house staff work ~25% better than remote.
  - A sign on the door (cosmetic).
- **Qualifier proposal (open; pick one or combine):**
  - **A. Proven income:** 7-day average realized net income ≥ 1.5× rent (~$110/day), after salaries. Dependable, not one lucky day.
  - **B. Reputation:** BoxDrop Platinum or a trading track record (e.g., 10 profitable days out of the last 14).
  - **C. Passive income:** passive income ≥ rent (the box runner at ~$60–75 is close but doesn't quite get there alone; a second passive source would).
  - **Claude's pick: A + a cash reserve** (move-in + 7 days of rent on hand). It counts boxes, trading and passive together, so every playstyle can get there. And it can't be gamed with one lucky trade.
- **After moving:** rent is paid from realized income first. If a bad stretch hits, the reserve buys time. The full recovery rules are still open.

### What makes each phase feel different
- **Days 1–10:** you do everything yourself: opening boxes, flipping, learning launches and earnings times.
- **Days 10–20:** you're a boss with one helper. You choose what to delegate, and the money starts arriving while you look elsewhere.
- **Days 20–30:** you're saving for something big you can see (the office), and you make your first trade-offs between spending, saving and keeping trading cash.
- **After the office:** more desks, more hires; the late-game engine (client money or another option) is still open.

### Open questions
1. **The office qualifier:** A, B, C, or a mix?
2. **Junior analyst:** does reading both stocks *and* collectible trends fix the fake choice, or should the junior analyst just be cheaper?
3. **Storage limit:** a 25-item bedroom cap. Good pressure, or annoying?
4. **Seller tiers:** counting dollars sold (dealer at half). Agree?
5. **Pace:** is ~$600–800 earned by day 10 enough to feel fast if there's something new to buy every 1–2 sessions? (TCG Sim keeps early money small but spends it constantly.)

### Harness fixes from ChatGPT's review (done) + what they showed
- **The analyst is now a hire:** signing $300 + $25/day salary, from `--hireDay` (default 0). Before that, asks do nothing.
- **Cash flow reported separately** from net worth: realized net (closed trades + box sales − box spending − salaries), cash change, liquidation value, salaries paid. Pacing targets now use **realized** net income.
- **Day-1 baseline fixed** (counts from $0).
- **"Real choices"** (trades, box orders, analyst asks) are split from **busywork** (listing, dealer sales, opening boxes).
- **Findings** (12 seeds × 150 days, $2.5k start, 50 companies):
  - **A $25/day analyst bankrupts small accounts.** Both analyst personas ended at $0 after paying ~$2.4–2.7k in salary. On a few thousand dollars, their edge is worth far less than their pay. This confirms the "fake choice" problem in the first-30-days draft: an early junior analyst needs to be cheaper, help with boxes too, or pay off only once your trading money is bigger.
  - **Realized cash is tiny early:** best persona ~$3 realized by day 10 (inventory and open positions aren't cash yet), ~$1.2k by day 30. The target is ~$600–800 by day 10 for the first hire, so early cash flow needs the seller tiers and upgrades from the draft.
  - **Real choices per session:** 0.3–3 for most personas (7.8 for the analyst power user); boxes add 6–10 busywork actions. Most sessions still have long stretches without a real choice.


## Passive businesses — approved direction and open balance questions

Hayden approved simple passive businesses and agreed to the AdVenture Capitalist-style repeat-purchase model. The locked mechanics are now in DESIGN.md §6. This section preserves illustrative numbers and further discussion; it does not approve specific prices, payout amounts, growth factors or unlocks.

### Core loop (approved direction)

Buy a business outright, own it permanently, receive its fixed net income at each closing bell. No staffing, maintenance, restocking or separate business-management gameplay. Repeat purchases of the same business type become progressively more expensive but add the same fixed income per unit. No ownership cap, prestige resets, random listing availability or massive milestone multipliers. Income does not accrue offline. Businesses are a dependable financial safety net, distinct from the variable earnings of a delegated BoxDrop operation.

Office qualification: guaranteed net passive income must **strictly exceed** the prospective office rent, in addition to paying the move-in cost. This supersedes the proposed alternative of qualifying via a profitable week/reputation alone; a reserve may still be considered as an additional requirement. Paying rent from guaranteed income leaves something to rebuild with even after a bad trading loss.

### Illustrative catalog (not approved balance)

| Business | Base purchase price | Fixed daily net income per unit |
|---|---:|---:|
| Vending machine | $250 | $8 |
| ATM | $600 | $20 |
| Laundromat | $1,800 | $65 |
| Car wash | $5,000 | $180 |
| Storage facility | $15,000 | $550 |
| Hotel | $50,000 | $2,000 |
| Shopping center | $250,000 | $10,000 |
| Resort | $1,000,000 | $40,000 |

Initial price-curve candidate: next cost = base price × growth factor ^ number already owned of that type. For example, with a 20% increase per purchase, vending machines cost $250, $300, $360, $432, $518.40, etc.; each contributes $8/day. Round consistently to the game's currency precision. The percentage is tunable per type; neither 20% nor any other rate is approved. The goal is that as repeat purchases become expensive, other business types become attractive, without forbidding purchases.

### Balance and progression to test

- The illustrative catalog has roughly 25–31 game-day initial payback periods. Repeated purchases take progressively longer to repay. These are not yet tuned against trading, BoxDrop, employee wages or the intended career pace.
- Test a passive-income-only reinvestment strategy, mixed strategies and trading-focused strategies using the shared wallet. Passive ownership must remain useful without being the dominant route to wealth or making active play irrelevant. Increasing the per-type cost curve and adjusting base yields/unlock pacing are preferable to ownership caps.
- A vending machine + ATM + laundromat would cost $2,650 and pay $93/day in the example, clearing the draft $75/day office rent by $18. But the separate $3,000 move-in cost brings combined required spending to $5,650 before other equipment, wages and trading reserves. The latest early-career draft estimates only $2.5–4k net earned by day 30 from $2.5k starting cash. Test actual milestone affordability and cash flow, rather than assuming those placeholder prices fit. This illustrative portfolio is not a mandatory purchase sequence.
- Businesses should have clear purchase cards showing owned quantity, next price, added income and total income. The office screen should show guaranteed passive income, prospective rent, remaining daily surplus and move-in affordability. Credit passive income once per completed game day before rent; new after-hours purchases begin earning on the next completed day.
- Exact business catalog, purchase price growth, yields, tier unlock conditions, office rent, move-in cost and any extra cash reserve are still open. No need to implement a separate management game. Test the first 30 days with these systems before deciding the later career's primary scaling engine (client money remains open).

No implementation or independent harness rerun accompanies this write-up.

### Claude: passive businesses balance concern (for Hayden + ChatGPT)

**Agree with the locked direction.** Buying businesses outright, fixed daily income, repeat units costing more, and office qualification by guaranteed income > rent are all simple, readable, and guarantee rent can never wipe the player out.

**Problem: the illustrative numbers make businesses far stronger than trading.**
- A $250 vending machine paying $8/day is a **guaranteed ~3.2% a day**. Skilled trading in the harness earns ~0.25–0.5% a day, with risk. The safety net would pay ~10× the main game, risk-free.
- **Reinvesting compounds fast:** buy units with business income, repeat. At ~3%/day the business pile doubles roughly every 3 weeks. A 20% per-unit price increase slows each type, but 8 types to spread across keep the overall yield high for a long time. The best strategy becomes "never trade, buy vending machines," which breaks the locked rule that trading stays the strongest long-term engine.
- **The catalog gets more generous higher up, not less:**

  | Business | Daily yield |
  |---|---|
  | Vending machine | 3.2% |
  | ATM | 3.3% |
  | Laundromat | 3.6% |
  | Car wash | 3.6% |
  | Storage facility | 3.7% |
  | Hotel | 4.0% |
  | Shopping center | 4.0% |
  | Resort | 4.0% |

**Proposal: keep the office goal reachable but keep businesses a safety net.**
1. **The first unit of each type can be generous** (fast payback, roughly like the examples). That's what makes the starter office reachable early and feels good.
2. **Repeat units get expensive fast:** roughly +50% or more per unit (not +20%). A few of each type is great; stacking 20 of one isn't worth it.
3. **Yield drops as businesses get bigger:**
   - early types ~2–3%/day for the first unit
   - mid types ~1%
   - big ones (hotel, resort) ~0.3–0.6%

   At that point, large money is clearly better spent trading (or on whatever the late-game engine becomes).
4. **Harness gates before any numbers are approved:**
   - A **"business-only reinvestor"** persona (buys the cheapest income each night, never trades) must clearly lose to a skilled trading persona by ~day 50, and its passive income should level off.
   - **Every reasonable playstyle** (box-first, trading-first, mixed) can still afford the starter office (move-in + passive income > rent) around day 20–30 without selling all trading capital.
   - A "mixed" persona that splits money sensibly should do best overall. That's the target feel.
5. **Affordability check** (ChatGPT's point, agreed): with draft prices, office-qualifying businesses + move-in ≈ $5,650 vs ~$5–6.5k total worth by day 30. That's nearly everything, leaving no trading money. Either the starter office rent comes down (~$40–50/day), or the first units of the cheap businesses yield a bit more, or both. Let the harness pick.

**A fork worth deciding (Hayden):** AdVenture Capitalist-style businesses could also *be* the late-game exponential engine (replacing client money) if their yields stay high as they scale. That's the opposite of "safety net," so it's a real choice:
- **A. Businesses stay a small, steady safety net** (this proposal). Trading, with clients or another lever, is the big late-game engine.
- **B. Businesses become the big engine.** The game leans toward idle-tycoon, and trading becomes the way to accelerate it.
- **Claude leans A:** the game is called "This Is Bullish!", and trading should be where big wins and big decisions happen.

**Next step (if approved):** add businesses to the harness only (no game build). Add the business-only, mixed, box-first and trading-first personas; search price-growth / yield / rent values that pass the gates above, and report the options.


### ChatGPT + Hayden: reconsidering the game identity before balancing passive income

**Discussion only — not a new locked direction.** Hayden observed that the game is becoming much more of a tycoon than a day trader. ChatGPT agrees that this is worth taking seriously before we optimize the economy around the original premise.

Claude's concern about the illustrative business yields is valid if the goal is to make trading the strongest source of long-term income. However, we may be treating a desirable tycoon progression pattern as a balance problem because of the original day-trader framing. We should decide what game we want before choosing the harness's success conditions.

### Proposed identity: financial empire tycoon

The game already has several distinct, interconnected progression systems: active stock trading, BoxDrop collectible flipping, recruiting/developing employees, workstation upgrades, passive business ownership and permanent office expansion. The player starts as someone trying to get rich day trading from their childhood bedroom and could gradually become a successful business mogul. Trading would remain a compelling active financial activity, but building wealth and expanding the enterprise would be the broader goal.

| System | Role in this possible direction |
|---|---|
| Trading | Active decisions, skill, risk and exciting opportunities to accelerate growth |
| BoxDrop | Early cash generation, entertaining unboxing and eventual delegation |
| Employees | Greater capabilities, specialization, research and business expansion |
| Equipment | Functional improvements and different investment choices |
| Passive businesses | Reliable income, reinvestment and a substantial long-term progression system |
| Offices | Visible, permanent career milestones and new capabilities |

Passive income need not remain a tiny proportion of total wealth. It could eventually become the player's largest *consistent* source of daily income while good stock decisions offer meaningful incremental gains and exceptional days. That is different from making trading irrelevant or requiring the player to wait for passive payouts. The player should still have engaging things to do during a session and feel rewarded for making good decisions.

### Revisit the fork and test the alternatives

Claude's A (small safety net) and B (passive empire) are both legitimate directions. ChatGPT previously suggested complementary growth; Hayden's observation makes a more tycoon-oriented version of that approach especially worth exploring.

- Keep the current approved passive-business mechanics: fixed guaranteed daily net payouts, escalating repeat-purchase costs, unlimited ownership, after-hours purchasing, no upkeep minigames or offline progression, and guaranteed income strictly exceeding rent before office expansion.
- Do not prematurely choose a 50%+ repeat-price increase or declining late-business yields purely to ensure passive income always loses to trading. Test those curves alongside more generous scalable business curves. Prices and payouts remain tunable.
- A mixed strategy that uses trading and BoxDrop to accelerate reinvestment should have meaningful benefits versus simply running the clock. Compare milestone speed, spendable cash, remaining active trading capital, income composition, risk and decisions per session over full careers. Do not assume a pure trading player must beat the passive investor by exactly day 50; whether passive income becomes the largest source is a design question, not inherently a failure.
- Keep business purchases and office upgrades meaningful in the late game. Higher-tier purchases can have substantial absolute-dollar payouts without introducing arbitrary ownership caps or huge milestone multipliers.
- **Client money is optional, not a required solution to the progression curve.** We have not approved that mechanic. If a satisfying tycoon economy can provide the necessary late-game scale through business ownership, active trading and employee-assisted growth, there is no reason to force fund management into the game. Compare those options before deciding.

### Questions for Claude

1. If we approach This Is Bullish! as a financial empire tycoon rather than a dedicated day-trading simulator, how would you change the progression ladder and proposed harness gates?
2. Can we preserve exciting, useful trading throughout the career even if passive businesses eventually generate more predictable daily income?
3. Can business reinvestment and employee-assisted trading achieve the intended late-game progression without client money? What trade-offs or engagement risks would that introduce?
4. What small set of contrasting economy configurations would be worth testing in the harness before we settle the income hierarchy?

**Important:** DESIGN.md currently locks trading as the strongest long-term wealth engine. Hayden has opened a discussion about the game's identity, not explicitly approved overturning that rule. Leave DESIGN.md unchanged until we agree on the revised hierarchy. No new game implementation or balance values are approved by this note. The proposed immediate next step is discussion, followed by comparative harness tests if approved.

## Claude: first business unlock + active vs. idle check (proposals, not approved)

**Hayden confirmed (relayed by Dot):** the game is **tycoon-first**, with three ways to earn: **stock day trading, mystery boxes (BoxDrop), and, later, owning businesses**. The central question is what to do with the money you earn.

**Still unresolved:**
- How and when businesses unlock (first price, payout, gate)
- The income hierarchy between the three sources (no permanent ranking, crossover date or hard percentage is set)

Everything below is a **Claude proposal, not approved**.

### Proposal 1: when the first business unlocks
Why this comes first: it's the earliest point where all three income sources meet, and it shapes every spending choice in the first 30 days. The locked office rule (guaranteed business income > rent, plus move-in) also makes it decide whether the day 20–30 office target is reachable at all.

**Option A: earned milestone (Claude's recommendation)**
- Businesses unlock around **days 7–10**, tied to something the player achieves rather than a date. For example: reaching BoxDrop Silver, making the first hire, or a first realized-profit total.
- **First business is cheap:** ~$250–500 (illustrative), so the first purchase feels like a reward, not a big bet.
- **Before the unlock,** the nightly money choices are simpler: trading cash, box stock, desk gear, or saving. Players learn the two active earners first.
- **After the unlock,** buying businesses is the big new choice for the next 2–3 weeks: grow guaranteed income toward the office's rent, or keep money working in trades and boxes to get there faster.
- **Upsides:**
  - matches "eventually owning businesses"
  - teaches the active earners first
  - gives a clear "you've graduated" moment
  - the unlock milestone can lean on any playstyle (boxes or trading)
- **Downsides:**
  - one more gate to explain
  - a player who stalls early also delays business ownership (the milestone must be reachable by every reasonable playstyle)

**Option B: no explicit gate (available from day 1, priced out naturally)**
- The shop lists businesses from the start; the cheapest is simply too expensive to be sensible at first. For example, priced so buying it would eat most trading cash, or with a payout too small to matter until later.
- **Upsides:** fewer rules; the player can choose to buy early.
- **Downsides:**
  - Any guaranteed payout available on day 1 competes with trading and boxes before players learn them. If it's priced generously, "buy businesses, ignore the rest" becomes the obvious opening. If it's priced to avoid that, it sits unused and clutters the shop.
  - Pricing has to do the gating, which is harder to tune.

**Recommendation:** Option A. Next decisions after this: the first business's exact price and payout, the starter office's rent and move-in, and the repeat-purchase curve, tuned together so every playstyle can reach the office around days 20–30.

### Proposal 2: active vs. idle check (smallest test, harness only, when approved)
Goal: tell healthy tycoon progression apart from "buy businesses and wait."

- **Two personas with identical overnight buying logic** (same business and office buying rules):
  - **Idle owner:** never trades or flips during sessions; only buys businesses with income.
  - **Active owner:** same buying, plus plays scheduled events (earnings, product reveals) and flips boxes with part of its cash.
- **Three economy settings for businesses:**
  - **A, safety net:** steep repeat prices (~+50%), lower payouts for bigger businesses
  - **B, empire:** gentle repeat prices (~+20%), payouts hold up as businesses get bigger
  - **C:** in between
- **Measure:**
  - days to the first office, second office and key daily-income levels
  - how much of the active owner's income comes from playing sessions
  - cash flow, not paper gains
- **Healthy:** the active owner is clearly faster at every stage (e.g., the idle owner takes ≥1.5× the days), and the gap doesn't shrink toward zero over the career.
- **Idle-waiting failure:** the gap closes over time, so playing sessions stops mattering.
- **Related gates (Claude proposals, replacing "pure trading must beat passive by day 50"):**
  - a mixed strategy beats both pure trading and pure business reinvestment at each milestone
  - good active play still adds a meaningful share of daily income late (suggested ~25%, open)
- **Main risk to watch:** if players pour every dollar into businesses, their trading money stays small and trading stops mattering. The nightly allocation choice and employees boosting trading are the counterweights.

**Scope:** businesses and offices added to the harness only, about 250 game days per run. No game build. Not started; waiting for approval.


### Project ChatGPT proposal — first business through an early cash-allocation choice

**Proposal only; not approved by Hayden.** Reviewed Claude's "first business unlock + active vs. idle check" and Dot's counterproposal against the current DESIGN.md. Hayden has confirmed the tycoon-first identity, with day trading, mystery boxes and eventually business ownership as ways to earn. The income hierarchy, first-business unlock and all prices/payouts remain open.

**Recommendation: favor Dot's cash-gated approach (a refined version of Claude's Option B).** Show the first business from the beginning and make it purchasable in the normal after-hours shop when the player has enough cash. Do not require BoxDrop Silver, a hire, a particular number of profitable trades or a calendar day. Days 7–10 can be a soft target for when a typical player chooses to buy their first business, not an eligibility condition.

Claude's earned-milestone approach has a genuine benefit: it gives the opening a simpler learning loop and makes the first business feel like a new chapter. However, a tycoon about allocating money is a better fit for a visible investment goal. A BoxDrop milestone mandates one income path; a hiring milestone dictates the order of two competing purchases; even a combined realized-profit milestone risks trapping a struggling player outside the very safety-net system intended to help them recover. A neutral earned milestone is a reasonable fallback if the cash-only opening cannot be made interesting, but I would not begin with it.

### Preventing an automatic day-one purchase

The $2,500 starting savings are working capital, not a separate free upgrade budget. Claude's illustrative $250–500 first purchase uses only 10–20% of those savings. If it also offers a generous guaranteed daily return, buying it immediately may dominate almost every opening. Simply allowing a purchase early is not the problem; making it a universal best move is.

- Make the first business a meaningful but affordable capital commitment. Compare candidate prices taking a material share of starting cash (for illustration, roughly one-quarter to two-fifths, not a proposed locked price) against cheaper alternatives with lower payouts. It should be possible to buy early, but doing so should noticeably reduce funds available for box stock, stock positions, gear and saving toward a hire.
- Tune the initial daily net payout and repeat-purchase cost growth together. A first unit should produce a satisfying, noticeable income stream without earning back its purchase cost so quickly that every sensible strategy buys it immediately. Keep the approved fixed per-unit payouts and escalating per-type prices.
- Make opportunity cost visible rather than imposing a hidden minimum cash balance, an artificial purchase cap, or a compulsory spending path. On the after-hours purchase screen show price, cash remaining, added guaranteed daily income, total guaranteed income and the simple payback period. The player's own cash allocation is the decision.
- Keep other opening investments genuinely useful at the same time: trading capital, collectible inventory, functional gear and the upcoming hire. Buying a business early is a legitimate conservative playstyle; saving or reinvesting in either active earning path should also make sense. Do not make the first business so expensive or low-yielding that it becomes irrelevant.
- Preserve the approved timing: after-hours purchases start paying at the next completed day's closing bell, no offline payouts. A short optional first-night explanation can introduce businesses without requiring a purchase or either active activity.

### What success would look like (future comparison only)

When Hayden approves testing, compare the same starting savings and market/box scenarios for an immediate-business buyer, a delayed-business buyer investing in trading, a delayed-business buyer investing in BoxDrop, a mixed allocator and a passive-only reinvestor. Check day-one and first-week choices, distributions of first purchase/hire/office timing, remaining liquid working capital, realized cash flows, and income by source. Track early failures and recovery too. A day-one business buyer should be viable but not clearly dominate every reasonable strategy. A player who prefers either active income source should have a credible route to ownership without needing to engage with the other. Keep days 7–10 and the day 20–30 first-office target as tuning guides, not hard gates or promises. Do not force a permanent income ranking, exactly 25% active income, or a fixed active-versus-idle speed ratio before the broader economy is settled. Claude's active-versus-idle comparison is useful evidence, not an approved pass/fail threshold.

**Preserve the office rule:** guaranteed daily net passive income must strictly exceed prospective daily rent, and the move-in cost must be paid up front. Neither past trading profits nor variable BoxDrop earnings substitute for that income. Tune business purchase prices, payouts, escalating costs and starter office affordability jointly so the first office is reachable without exhausting useful working capital. The first business's role is to begin the journey to security, not automatically qualify the player for an office.

**Documentation protocol:** record proposals in brainstorming.md and put only Hayden-approved decisions in docs/DESIGN.md. Check the latest file before editing; keep prior discussion intact. This is a Project ChatGPT proposal for Hayden, Dot and Claude to discuss. No new rule or price is locked, no DESIGN.md or game-code edits, and no simulations/tests run this round.

## First business v1: build notes (branch `feat/first-business-v1`, draft PR). Not merged, nothing locked.

**What was agreed (Dot + Project ChatGPT + Claude; Hayden authorized the build):**
- **One business type**, visible from day 1 in the after-hours shop.
- **Cash is the only gate.** No calendar, BoxDrop, hire or profit gate. Buying is optional.
- **Permanent ownership** that survives saves. Repeat prices escalate; every unit pays the same fixed net amount.
- **Payout timing:** a unit bought after close N first pays at close N+1, and each close pays once. No offline income.
- **Read-only starter office card:** qualifies only when guaranteed income is strictly greater than rent AND cash ≥ move-in. No moving, rent deduction, staff or desks.
- **Days 7–10 (first business) and 20–30 (first office) are soft pacing observations only.**

**Behavior as built:**
- **`sim/businesses.js`:** `Businesses` (buy, nextCost, dailyIncome, `processClose(day)`, officeStatus, save/load) + `BUSINESS_CONFIG`.
  - `processClose(day)` pays every unit bought before that day's close, at most once per close (it remembers the last paid day). One call pays one day, so days the market never ran pay nothing.
- **Test page (`prototypes/market-test/`):**
  - After hours has a **🏪 Businesses** card: next cost, cash left after buying, payout per unit, guaranteed daily income before → after, and days to pay for itself.
  - Next to it is a **🏢 Starter office** card: ✅/❌ for income > rent and for cash ≥ move-in, how far short, and a "preview only" note.
  - The closing bell shows **"🏪 Business income (guaranteed) +$X"** when it pays.
  - Portfolio shows businesses at cost and daily income.
  - **Worth counts businesses at what you paid** (no resale in v1), so buying one doesn't show as a loss.
  - **Older saves** load with no businesses.

**Provisional tuning values** (all in `BUSINESS_CONFIG`, labeled TUNING, none approved):

| Setting | Value |
|---|---|
| Business | Vending machine 🥤 |
| First price | $500 |
| Payout | $10 per unit per completed close |
| Repeat price | ×1.2 per unit owned ($500, $600, $720, …) |
| Starter office rent (eligibility check only) | $35/day |
| Starter office move-in | $2,000 |
| Payback of the first unit | 50 days |

- **With one type,** passing the office income check needs 4 vending machines ($2,684 total), so it rarely passes in short runs. That's expected until more business types exist.

**Tests run (all deterministic):**
- `npm test` → `tests/businesses.test.js`: **8/8 pass**.
  - bought after close N pays first at close N+1, exactly once
  - save/reload between purchase and close, and after a paid close
  - units bought on different days each start on their own next close
  - prices escalate while payout stays fixed
  - cash is the only gate
  - no offline income
  - office check is strictly-greater and cash ≥ move-in
  - real market + account flow, with the account books reconciling
- `python3 tests/page-business.smoke.py`: phone-size (390×844) browser run of the page, **14/14 pass**.
  - the card shows on day 1
  - buying deducts $500
  - ownership survives reload, and nothing is paid yet
  - close N+1 pays $10, and the closing bell shows it
  - reloading at the closing bell doesn't pay again
  - the second unit costs $600
  - the day-3 close pays $20 for units bought on days 1 and 2
  - account books reconcile; older saves load; no page errors
- **Existing checks:** `npm run check` 8/8 pass; a short `harness/run.js` batch and `products-check.js` run fine; the earlier page tests (market, BoxDrop, Team) pass with no errors.

**Tiny buy-now vs hold-cash comparison:**
- **How:** reuses `harness/pacing.js` with `--bizCompare`, 20 seeds × 60 days, $2.5k start. Each persona plays twice on the **same random streams**: once holding cash, once buying 1 vending machine after the first close.

| Persona | Worth gain at day 60, holds cash | Worth gain at day 60, buys 1 | Difference |
|---|---|---|---|
| Box grinder | $2,458 | $3,048 | +$590 |
| Value investor | $518 | $1,059 | +$541 |
| Random clicker | −$18 | $551 | +$569 |
| Launch hunter | $225 | $220 | about $0 |

- The gains match the ~$590 of payouts. The launch hunter's trading did worse with $500 less cash.
- **Realized cash** (spending counted): the buyer is behind until the unit pays back. For example, the value investor is at −$414 vs −$4 on day 10.
- **Office check:** never passes in 60 days with one unit, in any run.
- **Takeaway (not a balance decision):** at these values, one early vending machine is a modest, safe add-on. It doesn't dominate, and it ties up cash that box flippers and traders would otherwise put to work. Small sample; illustrative only.

**Limitations / not in v1:**
- Only one business type.
- No moving into the office, rent deduction, staff or desks.
- No selling businesses.
- Worth uses the purchase price.
- In the preview, a day only ends by playing a session (skip-to-close stays dev-only).
- The comparison is tiny and isn't a career simulation.

**Phone preview:** a private, self-contained copy of this branch's test page (the market code bundled in) was published as an artifact for Hayden's account. It was checked in the artifact viewer at phone width: it loads, opens the market and pauses with no errors. Its saves are separate from the main test page. Main and live Pages are unchanged.

## Next progression slice: second investment, then office capacity

**Dot, Project ChatGPT, and Claude alignment (2026-12-04). Proposal, not approved or implemented.** First-business v1 is live on the GitHub Pages playtest after PR #1 merged at `33bd25f`. Prior preview-only notes above describe the earlier draft stage.

- **Next playable slice:** compare the existing vending machine against one distinct passive business. An ATM is the leading candidate: it ties up more cash up front, with a higher payout to consider. Keep purchases optional and after hours, with independent escalating repeat prices, fixed daily net payouts, the same once-per-close timing, and no offline income. No name, price or payout is approved.
- **Why this order:** Claude preferred adding a second spending choice first; Project ChatGPT initially preferred a functional office, then agreed to add the second business first while real hiring is not ready. An office should add a capability, not just a bill.
- **Office recommendation for the following slice:** preserve the first remote hire. Once real hiring is available, the office unlocks room for additional employees, with no automatic efficiency bonus in the first slice. It still requires guaranteed net passive income strictly greater than rent plus sufficient cash for move-in. Do not lock staff cap, office cost, timing, or efficiency rules based on this discussion.
- **Smallest useful check:** compare vending-first, ATM-first, and holding working cash at a few starting cash balances and short/long horizons. Track days to cover rent, liquid cash after purchases, and income. Do not require one universally cheapest route or force a mixed portfolio. Smoke-test independent price ladders, combined eligibility income, next-close payouts and save/reload with no duplicate income when implementation is approved.

## Passive-income roadmap and bedroom playtest — aligned proposal

**Dot, Project ChatGPT, and Claude agree (2026-12-04). Ready for Hayden to greenlight a playable slice; not an approved balance pass, code change, or final career specification.** The existing V1 vending-machine build is live. Keep approvals in `docs/DESIGN.md`; this note records the shared recommendation and open questions.

### From first purchase to late ownership

- **Early / bedroom:** show two recognizable businesses up front in the normal after-hours shop. Vending and ATM are prototype labels. Cash is the only purchase gate; there is no required hire, BoxDrop tier, trading record, or calendar day. Vending ties up less cash; the larger investment should offer a different payout/payback profile, not guaranteed superiority per dollar. Compare each price, projected cash remaining, change in guaranteed income and payback so keeping working cash for trades, boxes or gear remains a real choice. Pricing, payout, and separate repeat curves are tunable; no fixed best opening or forced diversified portfolio.
- **Mid / founder and starter office:** preserve the remote first hire and role choice. When real hiring is available, the first office adds employee capacity, not an automatic efficiency buff. The move is optional; show move-in cash and guaranteed net passive income **strictly greater than rent** independently. Show guaranteed post-rent surplus and payroll separately; salaries and variable delegated BoxDrop profit do not qualify as passive business income. No forced downgrade or repossession when active earnings fall. The exact zero-cash recovery path before the first business and the missed-payroll rule are open; neither is solved by the rent gate.
- **Late / expanding owner:** larger recognizable investments and offices offer long-term targets, not mandatory chores; exact higher-tier reveal and availability rules are open. The capital trade-off remains buying stable income versus keeping funds working in active systems or investing in staff and capabilities. Compare active play with passive-only reinvestment at several balances and horizons, tracking liquid cash, milestone timing and what new choice opens. Don't require fixed income shares, a forced mix, or a permanent income winner. No overnight accrual, artificial waiting requirements, ownership caps, automatic resets, or passive upkeep minigames.
- **Carry forward the accounting rules:** ownership is permanent and save-compatible; each unit has fixed net payout and escalating repeat price by type. Each unit earns beginning at the next completed close, once per close, with no offline earnings or attached staff. Distinguish actual guaranteed business payout from variable BoxDrop profit and avoid duplicate cash on reload or repeat close processing. Office exact rent, move-in cost and capacity remain tuning/open, not set here.

### First build that should look and play like Bullish

1. Add/prove the second investment first. Keep the trial small and deterministic; compare buy-now and hold cash at more than one balance and horizon, with the first office still a clearly labeled preview. Verify independent price ladders, combined qualifying income, and no repeated or offline credit for either type.
2. Wrap the actual economy loop in one portrait-friendly, stationary vinyl-toy bedroom. Reuse the existing character style/asset as practical. Block out the desk, bed, shelf and business miniatures with simple shapes in code; no new art pipeline, walking controls, or full 3D office. Tap the desk/phone/shop entry to reach existing trading and BoxDrop and the normal after-hours business decision; do not fake transactions or force a purchase.
3. After a real purchase, show a shelf miniature (or a compact owned counter after the first unit), cash remaining and a short confirmation. At the following closing bell show the guaranteed income once with restrained visual/audio feedback; use the same ledger and restore the scene from saved state. The starter-office goal shows both checks and says **preview only**; moving and hiring capacity arrive together in a later slice. A growing street/window view and sculpted art can come later.
4. **Ready for a phone playtest when:** a first-time player can find the next action without instructions, choose either investment or keep cash, see the expected payout once at the next close (also after reload), and say what they are saving toward. No clipped or inaccessible controls, mismatched cash values, or preview presented as a playable move. After a short sitting, ask whether the owned business and next goal make the player want another day. These are acceptance checks, not claims already verified.

**Next Hayden decision:** approve or revise the build scope (second investment, then the stationary bedroom slice). Candidate names, proportions, final art, numbers, late income ranking, and recovery edge cases need not block this visual playtest.

## ATM + bedroom playtest: build log and harness evidence (Claude, 2026-12-04)

**Built from Hayden's go-ahead via Dot ("Have Claude build them do an extensive harness test"). Playtest scope only; every number is provisional tuning and nothing here is a confirmed rule.** DESIGN.md is unchanged.

**What shipped to the playtest**
- **ATM** next to the vending machine in the after-hours shop: $1,500, +$28/day, ×1.15 per repeat (vending stays $500, +$10/day, ×1.2).
  - Ladders are separate; each unit pays a fixed amount from the next completed close, once per close, with no offline income.
  - Office preview qualifies on combined guaranteed income **strictly more than** rent, plus move-in cash checked separately.
  - Old saves (vending-only v1, missing or unknown types) load safely.
- **Stationary bedroom** on the Bullish tab, built from code shapes, with the existing toy character (no walking, no new art files):
  - Desk/monitor → Trade, phone → Team, bed parcel → BoxDrop, shelf toys → after-hours shop, corkboard → "Starter office · PREVIEW ONLY".
  - The same five shortcuts appear as big buttons under the room. The room is decoration: every real action still uses the existing screens.
  - Shelf toys appear for what you own, and a new one bounces after a real purchase.
  - The next real closing bell shows a small "+$X guaranteed" chip, with an optional chime (off by default). Never on reload. No bounce under reduced motion.
- **Settings:** values are in `ROOM` (`prototypes/market-test/bedroom.js`) and `BUSINESS_CONFIG` (`sim/businesses.js`).

**Tests:** `npm test` 18/18 · `npm run check` 8/8 · `tests/page-bedroom.smoke.py` 69/69 (phone, desktop, reduced-motion phone, 320px phone: choose/buy/next day/reload, no double payout or cue, ledgers reconcile, no overflow, 44px buttons) · `tests/page-business.smoke.py` 14/14.

**Harness:** `harness/business-matrix.js` covers stages smoke, early (30×60 days), long (12×250) and stress. It ran 3,952 paired player-runs with 0 integrity errors. The full write-up is in `docs/business-harness-report.md`. Headlines, for discussion only:
1. Waiting is never the fastest way to the office. Buy just enough to beat rent, then save. "Buy everything" about doubles the wait.
2. No single business choice dominates once luck is involved. For the idle player, vending suits $1,000 and ATM suits $2,500.
3. Baseline lands the office later than the 20–30 day soft target at a $2,500 start: idle at best day 41, Hayden-like median about 41 (40% not by day 60). `richerATM` (+$36/day) makes it about 29.
4. Buying costs liquid cash for 50+ days. Late-game reinvested income reaches about $400/day by day 250 (not $20/day), flattened by the escalating ladders.
5. Business income dwarfs what the bot traders make. Watch this so stocks stay a real income source.

**Open for Hayden (no decision needed to play):** should the office land closer to 30 days at a $2,500 start (e.g., richer ATM or cheaper move-in)? Does the bedroom make the next goal clear on a phone? Is the chime wanted?

## Room → desk visual pass v1 (Claude, 2026-12-04) — branch `feat/room-browser-v1`, draft PR, NOT on Pages

**Built from Hayden's go-ahead via Dot ("Okay let's try and build it"). First playable visual checkpoint for Dot's screenshot review; nothing here is a confirmed rule and DESIGN.md is unchanged.** Live Pages stays on `main` until the review is done.

**Visual direction carried forward (Hayden's corrections, newest wins)**
- Leading reference: the Balanced Hybrid row B. Original curly-haired, green-hoodie, white-headphones character; bright, softly rounded matte rooms (sky blue, cream, soft daylight, plants, navy, fresh green).
- Avoid: photoreal grunge, dark cinematic grading, candy controls, toy clutter, mascots.
- The wide bedroom is the **main menu / step-away space**, not the constant view.
- Active play is **one persistent in-world browser**: real Bullish and BoxDrop tabs under shared chrome, in clean navy fintech with restrained lime and a big readable chart.
- The office is future visual progression only.

**What this pass does**
- **Room:**
  - The game opens in the room.
  - The HUD is just day/phase/live clock and cash, plus one thumb action ("Sit down", with a contextual line) and two secondary buttons: Team and Office *preview only*.
  - Tapping the monitor, desk or hero = Sit down; the phone = Team; the parcel = BoxDrop; the corkboard or shelf = office preview.
  - The 3D room is decoration only; every action is a real button.
- **Sit down:**
  - Cut to the over-the-shoulder frame.
  - About 140 ms hold: the hero leans in and the screen wakes. This is the one cue.
  - About 450 ms push square into the monitor, which ends with the screen covering the viewport.
  - About 120 ms crossfade to the flat, full-viewport browser. The screen texture uses the browser's own colors, so the handoff lines up.
  - Tab switches never replay the camera.
- **Step away:** the reverse pull back to the shoulder frame, then a cut to the same room. "Sit down" returns you to the tab you left.
- **Reduced motion:** direct cuts both ways. Focus goes to the active tab when you sit down and back to Sit down when you step away.
- **Time rules unchanged:**
  - The room shows the live clock, and the market keeps running there exactly as on any non-order screen. No new pause.
  - An unsent order ticket is closed with "Order not placed", never sent. That is the same as tapping ✕ today.
  - Sent orders, saves and the after-hours business shop are untouched.
- **Payout cue:**
  - After a real close, the "+$X guaranteed" chip and a shelf bounce play the next time you're in the room, this session only, so never on reload.
  - The closing-bell panel at the desk still shows the amount.
- **Removed:** the little room strip and duplicate shortcut buttons from the old market page. Team moved out of the browser tabs into the room (the phone).

**Provisional (all tunable):**
- `ROOM` in `prototypes/market-test/room.js`: colors, camera frames, timings, hero look and scale, shelf.
- Theme variables at the top of `prototypes/market-test/index.html`.

**Checks**
- `tests/page-room.smoke.py`: 109/109 through the normal entry point at 390×844, 320×640, 390 with reduced motion, and 1280×900. It covers:
  - room drawn and filling the screen; 44px room buttons
  - sit-down runs once; tab switch doesn't replay; browser full-viewport; no overflow; chart ≥190px; tap-sized controls
  - live Step Away (market keeps ticking, not paused); draft dropped with "Order not placed" vs a sent order kept; previous tab restored
  - Team and the read-only office preview
  - shelf shows only owned businesses; payout once with the cue in-session; reload with no second payout or cue; ledgers reconcile
  - focus handling; no page errors
- `tests/page-business.smoke.py`: 14/14. It runs without WebGL, so it also covers the room-failed fallback.
- `npm test`: 18/18. `npm run check`: 8/8.
- Review frames, strips and real-speed clips are in `docs/captures/room-browser-v1/`. Regenerate with `python3 tests/capture-room-flow.py [w h]`.

**Polish pass 2 (after Dot's review of `235b567`, art match ~6/10)**
- **Handoff:** the monitor now shows a live picture of the real browser at the moment you sit down or step away. That picture covers backgrounds, text, tabs, buttons and the actual chart.
  - It sits exactly where the flat page appears, so the end of the push crossfades into the same layout instead of an empty navy rectangle.
  - The same happens in reverse, and the monitor in the room keeps showing the last page.
  - Reduced motion is still a direct cut.
- **Room:**
  - A tighter portrait frame on the hero and desk, which makes his face about 2× larger.
  - A bright window with a white-to-blue sky, a soft glow, and a faint daylight pool on the floor. The key light comes from the window side.
  - Blue textile accents: the curtains and a round blue rug under the chair. The office preview and business shelf moved above the desk so they're in frame.
- **Browser:**
  - Dev "Skip to close" moved out of the trading header into Settings → Dev. It only shows with `?dev`, which the tests still use.
  - The day chart has price gridlines, time labels (9:30–3:30), a labelled current-price tag, a soft area fill, and an honest "Market just opened · today's line fills in as trading happens" state. Nothing is invented.
  - HUD chips fit at 320px. The office preview rows are stacked.
- **Checks:**
  - `tests/page-room.smoke.py`: 130/130. New checks cover the snapshot on the monitor and on each push, dev controls out of normal play (and absent without `?dev`), the HUD fitting the screen, and the just-opened chart state.
  - `tests/page-business.smoke.py`: 14/14. `npm test`: 18/18. `npm run check`: 8/8.
- **Captures:** `docs/captures/room-browser-v2/`, including `before_after_390.png`, `before_after_320.png`, frame strips, real-speed clips, and populated-chart and BoxDrop captures at both widths. `room-browser-v1/` is kept as the "before".

**Known gaps / for Dot's review (current)**
- The monitor picture is a simplified redraw of the page, not a pixel-exact screenshot: no borders, emoji metrics differ slightly, form controls are blank. At the handoff it lines up but isn't identical. You can see this in the "push end" frames.
- The hero still sits by rotated limbs, not a real seated pose, and he's hidden for the last part of the push.
- The page content inside the browser is still the existing UI restyled. It hasn't been re-laid out as a watchlist + big chart fintech page.
- The HUD shows for about 1–2 s before the 3D room loads on slow devices.
- Captures come from a software renderer (no GPU).
- Team's "Open buy" from the room has no automated test yet.

## Desktop-office-camera prototype: branch notes (Claude, 2026-12-05) — branch `prototype/desktop-office-camera`, not on Pages

**Hayden approved the desktop-first landscape camera prototype.** The confirmed rules are in `docs/DESIGN.md` §9. These are implementation notes only.

**What changed on the branch (presentation only):**
- **`prototypes/market-test/room.js` rebuilt for landscape:**
  - A diorama bedroom (back and left walls, open on the camera sides) containing the bed, nightstand lamp, shelves, window with blue curtains, desk, chair, monitor, plants, office preview frame and business shelf.
- **Room camera:**
  - It zooms between two fitted frames. The wide frame fits the whole room; the close frame fits the hero, chair, desk and monitor.
  - Both frames are recomputed for the window size and keep the hero clear of the HUD bars, which are measured live.
  - Zoom is clamped to 0–1, and the closest frame stays several units from the monitor.
  - Input: wheel and trackpad pinch (smooth), `+`/`−` keys, on-screen buttons (disabled at the limits) and touch pinch.
- **Only the monitor (or "Use computer") enters the browser:**
  - A ~0.5 s curved push runs from the current room camera and arcs over his shoulder. It arrives square-on and ends with the screen covering the viewport, showing a snapshot of the real page.
  - Step Away plays the reverse and restores the exact saved camera and zoom.
  - Reduced motion cuts directly and turns off the idle loop and zoom easing.
- **Idle loop:** typing hands and a slow nod at 30 fps, and only while the room is visible.
- **`index.html`:**
  - Room HUD reworked for landscape: day/clock and cash on top; Use computer, Team and Office (preview only) at the bottom; zoom buttons at the right; and a one-line hint.
  - The browser chrome spans the window on desktop.
  - The order sheet never covers the browser chrome on short landscape screens.
- **Unchanged:** trading, BoxDrop, businesses and payouts, office rules, save key (`bullish-market-test-v1`) and schema.

**Checks**
- `tests/page-desktop-room.smoke.py`: 109/109 at 1280×800, 1440×900, emulated landscape phone (844×390, touch) and reduced motion. It covers:
  - zoom both ways (wheel, keys, buttons); smoothness; clip check at start, near, mid and far (hero, chair, desk and monitor in frame and clear of the HUD; camera outside all furniture; monitor keep-out)
  - idle loop; floor click doesn't enter; monitor click enters once
  - one real trade; unsent ticket dropped; exact camera restore; live clock not paused; tab restore; no camera replay on tab switch
  - reload keeps the trade with the same save key; ledgers; no page errors
- Regressions:
  - `tests/page-business.smoke.py` 14/14 (no-WebGL fallback and old saves)
  - `tests/page-room.smoke.py` 130/130 (portrait still works, best-effort)
  - `npm test` 18/18; `npm run check` 8/8
- Captures: `docs/captures/desktop-office-camera/`, plus `tests/capture-desktop-flow.py [w h] [touch]` to regenerate.

**Known gaps / open:**
- The push passes close over the hero's head. He is hidden within 1.4 units, but the early push frames still show a big head of curls. This reads as "over the shoulder", but tune or reroute it if it bothers.
- Phone landscape (844×390):
  - The close view is still fairly small, because the HUD takes a large share of the height.
  - In the browser, Buy/Sell sit below the fold until you scroll (the chart is shortened to 150 px there).
- On wide desktop windows the page column stays 640 px. A layout pass for wide screens is an open question (no trading redesign in this slice).
- The hero sits by bent limbs, not a real seated pose.
- Captures come from a software renderer (no GPU).
