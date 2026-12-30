import { Move, Position, samePosition } from "./board";
import { Difficulty, chooseTurn } from "./ai";
import { Game } from "./game";
import { animateTurn, buildGrid, findMoveTo, renderBeadsAndHighlights, renderStatus } from "./ui";

type Mode = "pvp" | "pvc";

const menuEl = document.getElementById("menu") as HTMLElement;
const gameEl = document.getElementById("game") as HTMLElement;
const boardEl = document.getElementById("board") as HTMLElement;
const statusEl = document.getElementById("status") as HTMLElement;
const undoBtn = document.getElementById("undo-btn") as HTMLButtonElement;
const mainMenuBtn = document.getElementById("main-menu-btn") as HTMLButtonElement;
const gameOverEl = document.getElementById("game-over") as HTMLElement;
const gameOverTextEl = document.getElementById("game-over-text") as HTMLElement;
const playAgainBtn = document.getElementById("play-again-btn") as HTMLButtonElement;
const pvpBtn = document.getElementById("pvp-btn") as HTMLButtonElement;
const pvcBtn = document.getElementById("pvc-btn") as HTMLButtonElement;
const difficultySelect = document.getElementById("difficulty") as HTMLSelectElement;

let game = new Game();
let mode: Mode = "pvp";
let difficulty: Difficulty = "medium";
let selected: Position | null = null;
let locked = false;
let aiThinking = false;

function showMenu(): void {
  menuEl.hidden = false;
  gameEl.hidden = true;
}

function startGame(selectedMode: Mode): void {
  mode = selectedMode;
  difficulty = difficultySelect.value as Difficulty;
  game = new Game();
  selected = null;
  locked = false;
  aiThinking = false;

  menuEl.hidden = true;
  gameEl.hidden = false;
  gameOverEl.hidden = true;

  buildGrid(boardEl, { onCellClick: handleCellClick });
  renderAll();
}

function renderAll(): void {
  const legalDestinations = selected ? game.getMovesFrom(selected).map((m) => m.to) : [];
  renderBeadsAndHighlights(boardEl, game, selected, legalDestinations);
  renderStatus(statusEl, game, mode, aiThinking);
  undoBtn.disabled = !game.canUndo() || locked;

  if (game.isGameOver()) {
    gameOverTextEl.textContent = `Player ${game.winner} wins!`;
    gameOverEl.hidden = false;
  }
}

async function handleCellClick(position: Position): Promise<void> {
  if (locked || game.isGameOver()) return;
  if (mode === "pvc" && game.currentPlayer === 2) return;

  const movesFromSelection = selected ? game.getMovesFrom(selected) : [];
  const move = selected ? findMoveTo(movesFromSelection, position) : undefined;

  if (move) {
    await playMove(move);
    return;
  }

  if (game.pendingCapturer) {
    selected = samePosition(position, game.pendingCapturer) ? position : selected;
    renderAll();
    return;
  }

  const isOwnBeadWithMoves = game.getLegalMovesForSelection().some((m) => samePosition(m.from, position));
  if (selected && samePosition(selected, position)) {
    selected = null;
  } else {
    selected = isOwnBeadWithMoves ? position : null;
  }
  renderAll();
}

async function playMove(move: Move): Promise<void> {
  locked = true;
  selected = null;
  const applied = game.applyMove(move);
  if (!applied) {
    locked = false;
    return;
  }

  await animateTurn(boardEl, [move]);
  if (game.pendingCapturer) {
    selected = game.pendingCapturer;
  }
  renderAll();
  locked = false;

  await maybeTriggerAi();
}

async function maybeTriggerAi(): Promise<void> {
  if (mode !== "pvc" || game.isGameOver() || game.currentPlayer !== 2) return;

  locked = true;
  aiThinking = true;
  renderAll();

  await new Promise((resolve) => setTimeout(resolve, 300));

  const turn = chooseTurn(game.board, 2, difficulty);
  if (turn) {
    for (const step of turn) {
      game.applyMove(step);
      await animateTurn(boardEl, [step]);
    }
  }

  aiThinking = false;
  locked = false;
  renderAll();
}

pvpBtn.addEventListener("click", () => startGame("pvp"));
pvcBtn.addEventListener("click", () => startGame("pvc"));
mainMenuBtn.addEventListener("click", showMenu);
playAgainBtn.addEventListener("click", () => startGame(mode));
undoBtn.addEventListener("click", () => {
  if (locked) return;
  game.undo();
  selected = null;
  gameOverEl.hidden = true;
  renderAll();
});

showMenu();
