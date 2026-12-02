# Character test + simple customizer

The main character from the concept turnaround, built in three.js from code (no model file). It's a **base body** (head, torso, arms, hands, legs, shoes) with **layers** on top (hair, outfit, headphones). See `renders/concept_vs_built.png`.

- `index.html`: phone-friendly **customizer** (hair, hair color, skin, hoodie/T-shirt, top color, pants, headphones) plus a **Tune** drawer with sliders for proportions, face, hair and gloss. **Copy link** puts the whole look and every slider value into the link, so pasting it back reproduces exactly what you saw.
- `index.html?view=turnaround`: front / 3/4 / side / back, to compare with the concept sheet.
- `index.html?view=hair` (add `&turn=-0.55` for 3/4): every hairstyle side by side.

**Hairstyles** (reference: `docs/art/hairstyles-reference.png`): Curly mop (the hero), Short wavy, Spiked, Afro, Side part, Curly top, Buzz, Bald. Each style is a hidden base shell + soft clumps that hug the head (that's the depth on the sides) + the style's signature pieces (smooth tapered tubes for waves, swoops and spikes; balls for the afro; little curl swirls for the curly top).

What changed vs. Producers:
- **Chibi proportions:** the head is about as big as the body
- **Rounded blocks:** every box has a bevel (`STYLE.bevel`); 0 brings back the sharp cubes
- **Chunky curls:** a big mop of round curls (`curlCount`, `curlSize`, `hairPuff`)
- **Signature gear:** headphones, hoodie (pocket, drawstrings, sleeve stripes), suit and tie, cap, glasses
- **Softer look:** eye shine, cheeks, warm key light, soft shadows, ACES tone mapping

Everything is tunable at the top of `character.js` (`STYLE` and `PALETTE`), and each character is a `look` object:
`{ skin, hair, hairStyle: curls|short|swept|bald, top, topStyle: hoodie|tee|suit, pants, headphones, glasses, cap }`

Arms, legs and head are named groups (`arm_l`, `arm_r`, `leg_l`, `leg_r`, `head`), ready for walk and typing animations.

`lib/` is a vendored copy of three.js (r187), so the page runs with no build step.
