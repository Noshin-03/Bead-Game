import { Board, GRID_SIZE, Player, countBeads, opponentOf } from "./board";
import { Turn, applyTurn, getLegalTurns, getWinnerIfGameOver, isVulnerable } from "./rules";

export type Difficulty = "easy" | "medium" | "hard";

interface DifficultySettings {
  /** Upper bound on search depth (plies); the time budget usually cuts in first. */
  maxDepth: number;
  /** Wall-clock budget for the whole search, in milliseconds. */
  timeBudgetMs: number;
  /** If true, pick randomly among turns within `randomMargin` of the best score. */
  randomize: boolean;
  randomMargin: number;
}

const DIFFICULTY_SETTINGS: Record<Difficulty, DifficultySettings> = {
  easy: { maxDepth: 2, timeBudgetMs: 150, randomize: true, randomMargin: 15 },
  medium: { maxDepth: 6, timeBudgetMs: 400, randomize: false, randomMargin: 0 },
  hard: { maxDepth: 10, timeBudgetMs: 1500, randomize: false, randomMargin: 0 },
};

const WIN_SCORE = 100_000;

/** Static evaluation of `board`, from `perspective`'s point of view (higher is better for them). */
function evaluate(board: Board, perspective: Player): number {
  const opponent = opponentOf(perspective);
  const beadDiff = countBeads(board, perspective) - countBeads(board, opponent);
  const mobility = getLegalTurns(board, perspective).length - getLegalTurns(board, opponent).length;

  let advancement = 0;
  let vulnerability = 0;
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const cell = board[row][col];
      if (cell === 0) continue;
      const owner = cell as Player;
      const sign = owner === perspective ? 1 : -1;

      // Player 1 starts at the top and advances downward; player 2 the reverse.
      const progress = owner === 1 ? row : GRID_SIZE - 1 - row;
      advancement += sign * progress;

      if (isVulnerable(board, owner, { row, col })) {
        vulnerability += -sign; // bad if it's my bead, good if it's the opponent's
      }
    }
  }

  return beadDiff * 10 + mobility * 1 + advancement * 0.5 + vulnerability * 2;
}

/**
 * Minimax with alpha-beta pruning. `deadline` (a Date.now() timestamp) bounds
 * the search's wall-clock time: once passed, remaining nodes are scored with
 * the static `evaluate` instead of being searched further, so a search never
 * runs long regardless of branching factor.
 */
function minimax(
  board: Board,
  playerToMove: Player,
  perspective: Player,
  depth: number,
  alpha: number,
  beta: number,
  deadline: number
): number {
  const winner = getWinnerIfGameOver(board, playerToMove);
  if (winner) {
    const sign = winner === perspective ? 1 : -1;
    return sign * (WIN_SCORE + depth); // prefer a faster win / slower loss
  }
  if (depth === 0 || Date.now() >= deadline) {
    return evaluate(board, perspective);
  }

  const turns = getLegalTurns(board, playerToMove);
  const nextPlayer = opponentOf(playerToMove);
  const maximizing = playerToMove === perspective;

  let best = maximizing ? -Infinity : Infinity;
  for (const turn of turns) {
    const nextBoard = applyTurn(board, turn);
    const value = minimax(nextBoard, nextPlayer, perspective, depth - 1, alpha, beta, deadline);
    if (maximizing) {
      best = Math.max(best, value);
      alpha = Math.max(alpha, best);
    } else {
      best = Math.min(best, value);
      beta = Math.min(beta, best);
    }
    if (beta <= alpha || Date.now() >= deadline) break;
  }
  return best;
}

/**
 * Picks a turn for `player` to play. Searches iteratively deepening plies
 * (reusing each depth's move ordering for the next, so alpha-beta prunes
 * better as it goes) until `difficulty`'s time budget or max depth is hit.
 * Returns null if no legal turn exists.
 */
export function chooseTurn(board: Board, player: Player, difficulty: Difficulty): Turn | null {
  const turns = getLegalTurns(board, player);
  if (turns.length === 0) return null;
  if (turns.length === 1) return turns[0];

  const { maxDepth, timeBudgetMs, randomize, randomMargin } = DIFFICULTY_SETTINGS[difficulty];
  const opponent = opponentOf(player);
  const deadline = Date.now() + timeBudgetMs;

  let orderedTurns = turns;
  let scored = turns.map((turn) => ({ turn, score: 0 }));

  // Each depth is only ever accepted as a whole: if the deadline is hit partway
  // through evaluating one depth's root moves, the remaining (unevaluated)
  // moves would otherwise fall back to a shallow, overly rosy score and wrongly
  // outrank moves that were fully searched earlier in the same pass. So a
  // depth that doesn't finish in time is discarded entirely, keeping the last
  // depth that *did* finish for every move.
  for (let depth = 1; depth <= maxDepth && Date.now() < deadline; depth++) {
    const results: { turn: Turn; score: number }[] = [];
    let timedOut = false;
    for (const turn of orderedTurns) {
      if (Date.now() >= deadline) {
        timedOut = true;
        break;
      }
      const nextBoard = applyTurn(board, turn);
      const score = minimax(nextBoard, opponent, player, depth - 1, -Infinity, Infinity, deadline);
      results.push({ turn, score });
    }
    if (timedOut) break;

    results.sort((a, b) => b.score - a.score);
    scored = results;
    orderedTurns = results.map((r) => r.turn);
  }

  const best = scored[0].score;
  const margin = randomize ? randomMargin : 0;
  const candidates = scored.filter((s) => best - s.score <= margin);
  return candidates[Math.floor(Math.random() * candidates.length)].turn;
}
