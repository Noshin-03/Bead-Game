import { GRID_SIZE, Move, Position, samePosition } from "./board";
import { Game } from "./game";
import { Turn } from "./rules";

const CELL_SIZE = 64;

export interface BoardCallbacks {
  onCellClick: (position: Position) => void;
}

/** Builds (once) the static grid of cell elements inside `container`. */
export function buildGrid(container: HTMLElement, callbacks: BoardCallbacks): void {
  container.innerHTML = "";
  container.style.position = "relative";
  container.style.width = `${GRID_SIZE * CELL_SIZE}px`;
  container.style.height = `${GRID_SIZE * CELL_SIZE}px`;

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.row = String(row);
      cell.dataset.col = String(col);
      cell.style.left = `${col * CELL_SIZE}px`;
      cell.style.top = `${row * CELL_SIZE}px`;
      cell.style.width = `${CELL_SIZE}px`;
      cell.style.height = `${CELL_SIZE}px`;
      cell.addEventListener("click", () => callbacks.onCellClick({ row, col }));
      container.appendChild(cell);
    }
  }
}

function beadElement(container: HTMLElement, position: Position): HTMLElement | null {
  return container.querySelector(`.bead[data-row="${position.row}"][data-col="${position.col}"]`);
}

function positionBead(bead: HTMLElement, position: Position): void {
  bead.style.left = `${position.col * CELL_SIZE}px`;
  bead.style.top = `${position.row * CELL_SIZE}px`;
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
      positionBead(bead, { row, col });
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
    positionBead(bead, move.to);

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

export function findMoveTo(moves: Move[], to: Position): Move | undefined {
  return moves.find((m) => samePosition(m.to, to));
}
