# This Is Bullish!

A cozy stock-trading career game with a customizable toy-style character, room progression and a long-term career journey.

- **Art direction:** concept B, "Balanced Hybrid": navy, blue, green and cream; clean fintech UI with warm, toy-like 3D characters and rooms.
- **Tech (planned):** three.js in the browser, phone-first.

## Layout
- `docs/`: design docs (the plan goes in `docs/DESIGN.md`)
- `docs/art/`: concept art (style concepts + main character turnaround)
- `prototypes/character-test/`: the main character built in three.js + a simple customizer

## Run the character test
Serve the folder and open it in a browser:

```
cd prototypes/character-test
python3 -m http.server 8000
# http://localhost:8000/   (customizer)   ·   ?view=turnaround
```
