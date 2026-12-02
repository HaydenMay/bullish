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
