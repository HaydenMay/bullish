# Character polish test

A polish pass on the Producers blocky crew, aimed at art concept B. Built procedurally in three.js (no model file needed). See `renders/before_after.png`.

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
