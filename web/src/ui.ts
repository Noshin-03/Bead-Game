import { GRID_SIZE, Move, Position, samePosition } from "./board";
import { Game } from "./game";
import { Turn } from "./rules";

export interface BoardCallbacks {
  onCellClick: (position: Position) => void;
}

function getCellSize(container: HTMLElement): number {
  return container.clientWidth / GRID_SIZE;
}

/** Builds (once) the static grid of cell elements inside `container`. */
export function buildGrid(container: HTMLElement, callbacks: BoardCallbacks): void {
  container.innerHTML = "";
  container.style.position = "relative";

  const cellSize = getCellSize(container);
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const cell = document.createElement("div");
      cell.className = (row + col) % 2 === 0 ? "cell cell-a" : "cell cell-b";
      cell.dataset.row = String(row);
      cell.dataset.col = String(col);
      cell.style.left = `${col * cellSize}px`;
      cell.style.top = `${row * cellSize}px`;
      cell.style.width = `${cellSize}px`;
      cell.style.height = `${cellSize}px`;
      cell.addEventListener("click", () => callbacks.onCellClick({ row, col }));
      container.appendChild(cell);
    }
  }
}

/** Repositions existing cells/beads after a resize, without rebuilding click handlers. */
export function relayout(container: HTMLElement): void {
  const cellSize = getCellSize(container);
  container.querySelectorAll<HTMLElement>(".cell, .bead").forEach((el) => {
    const row = Number(el.dataset.row);
    const col = Number(el.dataset.col);
    el.style.left = `${col * cellSize}px`;
    el.style.top = `${row * cellSize}px`;
    if (el.classList.contains("cell")) {
      el.style.width = `${cellSize}px`;
      el.style.height = `${cellSize}px`;
    }
  });
}

function beadElement(container: HTMLElement, position: Position): HTMLElement | null {
  return container.querySelector(`.bead[data-row="${position.row}"][data-col="${position.col}"]`);
}

function positionBead(container: HTMLElement, bead: HTMLElement, position: Position): void {
  const cellSize = getCellSize(container);
  bead.style.width = `${cellSize}px`;
  bead.style.height = `${cellSize}px`;
  bead.style.left = `${position.col * cellSize}px`;
  bead.style.top = `${position.row * cellSize}px`;
  bead.dataset.row = String(position.row);
  bead.dataset.col = String(position.col);
}

/** Full (non-animated) redraw of beads and selection/legal-move highlights. */
export function renderBeadsAndHighlights(
  container: HTMLElement,
  game: Game,
  selected: Position | null,
  legalDestinations: Position[]
): void {
  container.querySelectorAll(".bead").forEach((el) => el.remove());

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const cell = game.board[row][col];
      if (cell === 0) continue;
      const bead = document.createElement("div");
      bead.className = `bead player${cell}`;
      positionBead(container, bead, { row, col });
      container.appendChild(bead);
    }
  }

  container.querySelectorAll(".cell").forEach((el) => el.classList.remove("selected", "legal-destination"));
  if (selected) {
    const cell = container.querySelector(`.cell[data-row="${selected.row}"][data-col="${selected.col}"]`);
    cell?.classList.add("selected");
  }
  for (const dest of legalDestinations) {
    const cell = container.querySelector(`.cell[data-row="${dest.row}"][data-col="${dest.col}"]`);
    cell?.classList.add("legal-destination");
  }
}

/** Animates one move (slide the bead, fade out any capture), resolving once the transition ends. */
export function animateMove(container: HTMLElement, move: Move): Promise<void> {
  return new Promise((resolve) => {
    const bead = beadElement(container, move.from);
    if (!bead) {
      resolve();
      return;
    }

    if (move.captures) {
      const captured = beadElement(container, move.captures);
      captured?.classList.add("captured");
      if (captured) {
        setTimeout(() => captured.remove(), 250);
      }
    }

    bead.classList.add("moving");
    const onEnd = () => {
      bead.removeEventListener("transitionend", onEnd);
      resolve();
    };
    bead.addEventListener("transitionend", onEnd);
    // Force a layout flush so the transition actually animates from the old position.
    void bead.getBoundingClientRect();
    positionBead(container, bead, move.to);

    // Fallback in case transitionend doesn't fire (e.g. no visual change).
    setTimeout(resolve, 300);
  });
}

/** Animates a full turn (a single move, or a chain of captures) step by step. */
export async function animateTurn(container: HTMLElement, turn: Turn): Promise<void> {
  for (const move of turn) {
    await animateMove(container, move);
  }
}

export function renderStatus(
  statusEl: HTMLElement,
  game: Game,
  mode: "pvp" | "pvc",
  aiThinking: boolean
): void {
  if (game.isGameOver()) {
    statusEl.textContent = `Player ${game.winner} wins!`;
    return;
  }
  if (aiThinking) {
    statusEl.textContent = "Computer is thinking...";
    return;
  }
  const who = mode === "pvc" && game.currentPlayer === 2 ? "Computer" : `Player ${game.currentPlayer}`;
  const chaining = game.pendingCapturer ? " — must continue capturing" : "";
  statusEl.textContent = `${who}'s turn${chaining}`;
}

/** Beads each player has captured so far, derived from the starting count minus what remains. */
export function renderScore(scoreP1El: HTMLElement, scoreP2El: HTMLElement, game: Game): void {
  const startingBeads = GRID_SIZE * 2;
  let p1Remaining = 0;
  let p2Remaining = 0;
  for (const row of game.board) {
    for (const cell of row) {
      if (cell === 1) p1Remaining++;
      else if (cell === 2) p2Remaining++;
    }
  }
  scoreP1El.textContent = String(startingBeads - p2Remaining);
  scoreP2El.textContent = String(startingBeads - p1Remaining);
}

export function findMoveTo(moves: Move[], to: Position): Move | undefined {
  return moves.find((m) => samePosition(m.to, to));
}
