<!-- Repository-specific Copilot instructions -->
# Copilot instructions — Emoji Country Game

This is a small, single-page client-side web game. The goal of these instructions is to help an AI coding agent be immediately productive when changing game logic, UI, or behaviors.

1. Big picture
- Entry point: `index.html` (single-page). All assets are local: `script.js` (game logic) and `style.css` (styles).
- Runtime: no build step. The page runs in any modern browser. Use a static server for proper origin handling when testing share/navigation.

2. Key components & flow
- `DATA` (in `script.js`): an array of country objects used as the single source of puzzles. Each item has `{ country, emojis, emojiStr }` (the file generates `emojiStr`).
- Puzzle lifecycle: `newPuzzle(seed)` → `renderChoices()` → user `selectChoice()` → scoring & UI update → next puzzle.
- Modes: Quick (infinite), Timed (per-round countdown), and 60s Challenge. Mode switching is handled by `toggleMode` and `startChallengeTimer()`.
- Daily Challenge: `getSeedForToday()` computes a deterministic seed (`YYYYMMDD`) and `dailyBtn` loads the seeded puzzle so everyone sees the same puzzle for the day.

3. Run & debug (project-specific)
- Quick local test: open `index.html` in a browser.
- Run a local static server (recommended) for testing Web Share and cross-origin behaviors:
  - Python: `python -m http.server 8000`
  - Node: `npx serve .`
- Dev debugging hints:
  - Open DevTools Console to observe `alert()` outputs for Daily/Challenge end results.
  - The UI writes state to DOM elements (`#score`, `#streak`, `#round`, `#timer`). Inspect these for live state.

4. Project-specific conventions & patterns
- Minimal/no frameworks: prefer vanilla DOM APIs and small helper utilities found in `script.js` (e.g., `sample()`, `randInt()`). Follow the existing style (declarative functions, single global `DATA`).
- Global state variables are used intentionally (`score`, `streak`, `round`, etc.). When refactoring, preserve semantics (reset helpers like `resetRound()` are used to clear state).
- Accessibility & keyboard shortcuts: the project wires `keydown` for digits `1-4` and spacebar to trigger actions; maintain these when changing choice rendering.
- Timers: two kinds — per-round timer (`startTimer`, `timeLeft`) and challenge timer (`startChallengeTimer`, `challengeTimeLeft`). Make sure to clear intervals (`clearTimer`, `clearChallengeTimer`) to avoid leaks.

5. Integration points & external features
- Share: `shareResult()` uses the Web Share API with a fallback to Twitter link — test both code paths. If adding analytics or network calls, keep them optional (this repo currently has no server).

6. Examples to reference when editing
- Add a new puzzle deterministically: call `newPuzzle(seed)`; seed generation example in `getSeedForToday()`.
- To add UI state, update the corresponding DOM element (e.g., `scoreEl.textContent`) and call `updateStatus()` to sync timers.
- When changing choice rendering, preserve `aria-pressed`, `data-disabled`, and keyboard index mapping (choices are appended to `#choices` and selected by index in `keydown` handler).

7. Tests & CI
- There are no automated tests or CI configured. Keep changes small and test manually in browser. If you add a build/test pipeline, document commands here.

8. PR guidance for reviewers
- Demonstrate the manual test steps in PR description: which mode to test (Quick/Timed/60s/ Daily), keyboard checks (`1-4`, space), and share fallback.
- Include screenshots or brief recordings of challenge end alerts and any visual style changes.

If anything is missing or unclear, tell me which part of the code you'd like expanded in these instructions and I will iterate.
