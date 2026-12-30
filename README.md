# Bead

A checkers-style strategy board game, in three versions:

- **Web version** (`web/`) — the actively developed version: TypeScript + Vite, with a minimax (alpha-beta) computer AI and optional chained captures. Runs in any browser.
- **GUI version** (`bead_gui.cpp`, legacy) — the original 6x6 graphical coursework version, built with SFML.
- **Console version** (`bead_console.cpp`, legacy) — the original 4x4 text-based coursework version, no external libraries.

## Web version (`web/`)

```bash
cd web
npm install
npm run dev       # starts a local dev server; open the printed URL
npm test          # runs the unit tests (Vitest)
npm run build     # type-checks and builds a static production bundle into web/dist/
```

### Rules

- Each player's beads start on opposite sides of a 6x6 board.
- A simple move is one step to any of the 8 neighboring cells.
- A capture is a jump of 2 squares, in any of the 8 directions, over an adjacent opponent bead into an empty cell beyond it.
- **Capturing is optional**: on your turn you may move any of your beads that has a legal move, even if a different bead could capture instead, and a bead that could capture may make a simple move instead.
- **Chained captures**: once a bead captures, if that same bead has another capture available from its new square, it must keep jumping with that bead before the turn passes.
- A player loses when they have no beads left, or no legal move available.

### Features

- Five screens: **Home**, **Game**, **How to Play**, **Settings** and **Game Over**, with crossfade transitions between them. Clicking Play opens a popup to choose **Human vs Computer** or **Human vs Human** before the game starts.
- **Light** / **Dark** theme and **Easy** / **Medium** / **Hard** AI difficulty, set in Settings (persisted in `localStorage`).
- Computer AI: minimax search with alpha-beta pruning and iterative deepening (time-boxed per move).
- In-game score (beads captured by each player), whose turn it is, Pause (with a Resume/Home overlay), Restart and Home controls.
- Undo.
- Click-to-select-and-move with legal-move highlighting, a short slide animation on each move, and small synthesized sound effects (no audio files — just a couple of oscillators).
- Responsive layout: the board sizes itself to the viewport, usable on both mobile and desktop.

### Code layout

| File | Responsibility |
|---|---|
| `src/board.ts` | Board representation: grid state, cloning, applying a move |
| `src/rules.ts` | Move generation: simple/capture moves, mandatory capture, chained captures, win detection |
| `src/game.ts` | Turn/state machine: current player, chain-capture tracking, undo history |
| `src/ai.ts` | Minimax + alpha-beta search, position evaluation, difficulty presets |
| `src/ui.ts` | Board rendering, move highlighting, move animation, score display |
| `src/settings.ts` | Loads/saves mode, difficulty and sound preference (`localStorage`) |
| `src/sound.ts` | Tiny Web Audio synthesized sound effects, respecting the mute setting |
| `src/main.ts` | Page routing, menu wiring, game loop, AI turns, pause/restart/game-over flow |
| `src/__tests__/` | Vitest unit tests for the rules engine and the AI |

## Legacy C++ versions

These are the original university coursework submission and are no longer actively developed.

### GUI version (`bead_gui.cpp`)

Built with [SFML](https://www.sfml-dev.org/). Features:

- 6x6 board rendered as a window, with mouse-driven bead selection and movement.
- Main menu to choose **Player vs Player** or **Player vs Computer**.
- A computer AI that prefers safe captures (avoiding immediate recapture) and scores simple moves by safety, future captures and advancement.
- Save/Load buttons that persist the board to `board_save.txt`.
- On-screen turn timer and a win screen with a button to return to the main menu.
- Requires `arial.ttf` in the working directory to render text.

```bash
g++ bead_gui.cpp -o bead -lsfml-graphics -lsfml-window -lsfml-system
./bead
```

On Windows, compile with a toolchain linked against SFML (e.g. MinGW or Visual Studio).

### Console version (`bead_console.cpp`)

A lightweight 4x4 text-based variant with no external dependencies — this was the no-external-libraries submission.

```bash
g++ bead_console.cpp -o bead_console
./bead_console
```

On start, you can choose to load a previously saved game (`saved_game.txt`). On each turn, enter the source and destination coordinates:

```
Enter source(row, col) and destination(row, col) (or -1 -1 -1 -1 to quit): 1 0 2 0
```

Enter `-1 -1 -1 -1` to quit, with an option to save your progress first.

## Files

| File | Description |
|---|---|
| `web/` | Web version — TypeScript, Vite, minimax AI (actively developed) |
| `bead_gui.cpp` | Legacy SFML-based GUI game (6x6 board, PvP/PvC) |
| `bead_console.cpp` | Legacy console-based game (4x4 board), no external libraries |
| `arial.ttf` | Font used by the legacy GUI version |
| `BEAD 12 mine.pptx` | Original project presentation |
