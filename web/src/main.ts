import { Move, Position, samePosition } from "./board";
import { chooseTurn } from "./ai";
import { Game } from "./game";
import {
  animateTurn,
  buildGrid,
  findMoveTo,
  relayout,
  renderBeadsAndHighlights,
  renderScore,
  renderStatus,
} from "./ui";
import { GameMode, Settings, loadSettings, saveSettings } from "./settings";
import { setMuted, sound } from "./sound";

type PageName = "home" | "game" | "howto" | "settings" | "gameover";

const pages = document.querySelectorAll<HTMLElement>(".page");

const boardEl = document.getElementById("board") as HTMLElement;
const statusEl = document.getElementById("status") as HTMLElement;
const scoreP1El = document.getElementById("score-p1") as HTMLElement;
const scoreP2El = document.getElementById("score-p2") as HTMLElement;
const pauseBtn = document.getElementById("pause-btn") as HTMLButtonElement;
const restartBtn = document.getElementById("restart-btn") as HTMLButtonElement;
const pauseOverlay = document.getElementById("pause-overlay") as HTMLElement;

const gameOverTitleEl = document.getElementById("gameover-title") as HTMLElement;
const gameOverScoreEl = document.getElementById("gameover-score") as HTMLElement;

const soundToggle = document.getElementById("sound-toggle") as HTMLButtonElement;
const modeSegmented = document.getElementById("mode-segmented") as HTMLElement;
const difficultyRow = document.getElementById("difficulty-row") as HTMLElement;
const difficultySegmented = document.getElementById("difficulty-segmented") as HTMLElement;

let settings: Settings = loadSettings();
let game = new Game();
let selected: Position | null = null;
let locked = false;
let aiThinking = false;
let paused = false;

function showPage(name: PageName): void {
  pages.forEach((page) => page.classList.toggle("active", page.dataset.page === name));
}

function click(): void {
  sound.click();
}

/* ---------- Settings page ---------- */

function applySettingsToUi(): void {
  soundToggle.setAttribute("aria-checked", String(settings.soundOn));
  setMuted(!settings.soundOn);

  modeSegmented.querySelectorAll<HTMLButtonElement>(".segment").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === settings.mode);
  });
  difficultySegmented.querySelectorAll<HTMLButtonElement>(".segment").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.difficulty === settings.difficulty);
  });
  difficultyRow.classList.toggle("hidden", settings.mode !== "pvc");
}

soundToggle.addEventListener("click", () => {
  settings.soundOn = !settings.soundOn;
  saveSettings(settings);
  applySettingsToUi();
  if (settings.soundOn) sound.click();
});

modeSegmented.addEventListener("click", (event) => {
  const btn = (event.target as HTMLElement).closest<HTMLButtonElement>(".segment");
  if (!btn?.dataset.mode) return;
  settings.mode = btn.dataset.mode as GameMode;
  saveSettings(settings);
  applySettingsToUi();
  click();
});

difficultySegmented.addEventListener("click", (event) => {
  const btn = (event.target as HTMLElement).closest<HTMLButtonElement>(".segment");
  if (!btn?.dataset.difficulty) return;
  settings.difficulty = btn.dataset.difficulty as Settings["difficulty"];
  saveSettings(settings);
  applySettingsToUi();
  click();
});

/* ---------- Navigation ---------- */

document.getElementById("play-btn")!.addEventListener("click", () => {
  click();
  startGame();
  showPage("game");
});
document.getElementById("howto-btn")!.addEventListener("click", () => {
  click();
  showPage("howto");
});
document.getElementById("settings-btn")!.addEventListener("click", () => {
  click();
  showPage("settings");
});
document.getElementById("howto-back-btn")!.addEventListener("click", () => {
  click();
  showPage("home");
});
document.getElementById("settings-back-btn")!.addEventListener("click", () => {
  click();
  showPage("home");
});
document.getElementById("game-home-btn")!.addEventListener("click", () => {
  click();
  paused = false;
  pauseOverlay.hidden = true;
  showPage("home");
});
document.getElementById("pause-home-btn")!.addEventListener("click", () => {
  click();
  paused = false;
  pauseOverlay.hidden = true;
  showPage("home");
});
document.getElementById("play-again-btn")!.addEventListener("click", () => {
  click();
  startGame();
  showPage("game");
});
document.getElementById("gameover-home-btn")!.addEventListener("click", () => {
  click();
  showPage("home");
});

pauseBtn.addEventListener("click", () => {
  if (locked) return;
  click();
  paused = true;
  pauseOverlay.hidden = false;
});
document.getElementById("resume-btn")!.addEventListener("click", () => {
  click();
  paused = false;
  pauseOverlay.hidden = true;
});
restartBtn.addEventListener("click", () => {
  if (locked) return;
  click();
  startGame();
});

window.addEventListener("resize", () => relayout(boardEl));

/* ---------- Game ---------- */

function startGame(): void {
  game = new Game();
  selected = null;
  locked = false;
  aiThinking = false;
  paused = false;
  pauseOverlay.hidden = true;

  buildGrid(boardEl, { onCellClick: handleCellClick });
  renderAll();
}

function renderAll(): void {
  const legalDestinations = selected ? game.getMovesFrom(selected).map((m) => m.to) : [];
  renderBeadsAndHighlights(boardEl, game, selected, legalDestinations);
  renderStatus(statusEl, game, settings.mode, aiThinking);
  renderScore(scoreP1El, scoreP2El, game);
  pauseBtn.disabled = locked;
  restartBtn.disabled = locked;
}

async function handleCellClick(position: Position): Promise<void> {
  if (locked || paused || game.isGameOver()) return;
  if (settings.mode === "pvc" && game.currentPlayer === 2) return;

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
  if (selected) sound.click();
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

  if (move.captures) sound.capture();
  else sound.move();

  await animateTurn(boardEl, [move]);
  if (game.pendingCapturer) {
    selected = game.pendingCapturer;
  }
  locked = false;
  renderAll();

  if (game.isGameOver()) {
    await handleGameOver();
    return;
  }

  await maybeTriggerAi();
}

async function maybeTriggerAi(): Promise<void> {
  if (settings.mode !== "pvc" || game.isGameOver() || game.currentPlayer !== 2) return;

  locked = true;
  aiThinking = true;
  renderAll();

  await new Promise((resolve) => setTimeout(resolve, 300));

  const turn = chooseTurn(game.board, 2, settings.difficulty);
  if (turn) {
    for (const step of turn) {
      game.applyMove(step);
      if (step.captures) sound.capture();
      else sound.move();
      await animateTurn(boardEl, [step]);
    }
  }

  aiThinking = false;
  locked = false;
  renderAll();

  if (game.isGameOver()) {
    await handleGameOver();
  }
}

async function handleGameOver(): Promise<void> {
  const winner = game.winner;
  const isHumanWin = settings.mode === "pvp" || winner === 1;
  if (isHumanWin) sound.win();
  else sound.lose();

  const title =
    settings.mode === "pvc"
      ? winner === 1
        ? "You win!"
        : "Computer wins!"
      : `Player ${winner} wins!`;

  const captured = winner === 1 ? Number(scoreP1El.textContent) : Number(scoreP2El.textContent);
  gameOverTitleEl.textContent = title;
  gameOverScoreEl.textContent = `${captured} bead${captured === 1 ? "" : "s"} captured`;

  await new Promise((resolve) => setTimeout(resolve, 500));
  showPage("gameover");
}

/* ---------- Boot ---------- */

applySettingsToUi();
showPage("home");
