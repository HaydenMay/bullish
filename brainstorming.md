# Brainstorming

Living design notebook for **This Is Bullish!**. These are brainstorming notes, not an implementation specification. Agreed directions are distinguished from candidate mechanics and numerical values that still require design and playtesting.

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
