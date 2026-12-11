# The Lantern Keeper's Maze

A fog-bound harbour maze game for make.fun's **best-maze-game-20261212-1200**
("Make the best maze game", $100 across 50 paid places).

You are the lantern keeper. Three stone harbours stand between you and the
lighthouse, and in each one a brass key hides in the far lanes — the gate at
the marked **WAY OUT** only opens with the key in hand.

- **A maze you can see** — braided stone lanes (loops, not just dead ends)
  under drifting fog, lit by your lantern.
- **A way out marked and worth finding** — the lighthouse gate sweeps its
  beacon across the harbour; its chain only drops for the brass key.
- **A map that fills as you go** — the keeper's chart inks in every lane you
  have seen, with the gate always marked and the key marked once found.
- **A run timed and counted** — the clock and step counter never stop;
  three harbours, par times, a charted-% bonus and a final grade.

Lamp oil drains as you walk and shrinks your light, so gather the amber
flasks. Fog wraiths patrol the lanes: a touch costs 6 seconds and throws
you back to your last junction. Three chart hints per run draw the true
path — for 8 seconds apiece.

## Play

Open `game/index.html` in a desktop browser, or serve it:

```bash
node serve.ts        # http://localhost:8080
```

Walk with **WASD / arrow keys**, or **click any lane** and the keeper
pathfinds there. `H` hint, `P`/`Esc` pause, `R` restart harbour,
`Enter` start / advance. No network, no libraries, no sound files —
every pixel is canvas paths.

## Layout

- `main.ts` — hand-in step: copies `game/` + `screenshots/` to the output
  directory and assembles `dossier.json` with the vendored kit library.
- `game/src/config.js` — board geometry, levels, palette.
- `game/src/maze.js` — seeded braided-maze generation, A*, distance fields.
- `game/src/world.js` — run rules: key/gate, oil, wraiths, chart, scoring.
- `game/src/art.js` / `figures.js` — harbour painting, keeper, wraiths, gate.
- `game/src/hud.js` / `panels.js` — chart, ledger, buttons, overlays.
- `game/src/input.js` — keyboard/mouse intent; every button dispatches here.
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=cover|play|climax|end`).
- `test.mjs` — 57 headless rule tests (`node test.mjs`): generation
  solvability across seeds, a full honest three-harbour run, oil/wraith/hint
  pressure systems, wall-hugging and spam adversarial cases, and a
  dead-button sweep over every painted control in every phase.
- `shot.mjs` — captures the four screenshots from the real game in
  headless Chromium.
- `screenshots/` — cover (harbour II, key in hand), play (harbour I, hint
  lit), climax (harbour III, gate open, oil low), end (3/3 ledger).

MIT licensed. Original code, art and names throughout.
