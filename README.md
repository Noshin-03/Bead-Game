# Bead

A checkers-style strategy board game implemented in C++, with two versions:

- **GUI version** (`bead12.cpp`) — a 6x6 graphical game built with SFML, supporting Player vs Player and Player vs Computer modes.
- **Console version** (`BEAD12.cpp`) — a 4x4 text-based version playable in the terminal.

## Rules

- Each player's beads start on opposite sides of the board (Player 1 = Red, Player 2 = Blue).
- On your turn, move a bead to an adjacent empty cell, or jump over an adjacent opponent bead into an empty cell beyond it to capture it.
- Each turn has a 30-second time limit; running out of time passes the turn to the opponent.
- A player loses when they have no beads left, or when they have no valid moves.

## GUI Version (`bead12.cpp`)

Built with [SFML](https://www.sfml-dev.org/). Features:

- 6x6 board rendered as a window, with mouse-driven bead selection and movement.
- Main menu to choose **Player vs Player** or **Player vs Computer**.
- A simple computer AI that prioritizes capturing moves, falling back to random valid moves.
- Save/Load buttons that persist the board to `board_save.txt`.
- On-screen turn timer and a win screen with a button to return to the main menu.
- Requires `arial.ttf` in the working directory to render text.

### Build (Linux/macOS, with SFML installed)

```bash
g++ bead12.cpp -o bead -lsfml-graphics -lsfml-window -lsfml-system
./bead
```

### Build (Windows)

Compile with a toolchain linked against SFML (e.g. via MinGW or Visual Studio), then run the resulting executable. A prebuilt Windows binary is provided as `BEAD12.exe`.

## Console Version (`BEAD12.cpp`)

A lightweight 4x4 text-based variant with no external dependencies.

```bash
g++ BEAD12.cpp -o bead_console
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
| `bead12.cpp` | SFML-based GUI game (6x6 board, PvP/PvC) |
| `BEAD12.cpp` | Console-based game (4x4 board) |
| `BEAD12.exe` | Prebuilt Windows executable of the GUI version |
| `arial.ttf` | Font used by the GUI version |
| `saved_game.txt` | Save file for the console version |
| `BEAD 12 mine.pptx` | Project presentation |
