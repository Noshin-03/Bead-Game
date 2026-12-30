import {
  Board,
  GRID_SIZE,
  Move,
  Player,
  Position,
  applyMove,
  isEmpty,
  isValid,
  opponentOf,
  samePosition,
} from "./board";

/**
 * A simple (non-capturing) move: any of the 8 neighboring cells, one step away.
 * Mirrors `isMovable` in the original bead_gui.cpp.
 */
export function isSimpleMove(board: Board, player: Player, from: Position, to: Position): boolean {
  if (!isValid(from.row, from.col) || !isValid(to.row, to.col)) return false;
  if (board[from.row][from.col] !== player) return false;
  if (!isEmpty(board, to.row, to.col)) return false;

  const dRow = Math.abs(from.row - to.row);
  const dCol = Math.abs(from.col - to.col);
  if (dRow === 0 && dCol === 0) return false;
  return dRow <= 1 && dCol <= 1;
}

/**
 * A capturing move: a jump of exactly 2 squares, in any of the 8 directions
 * a simple move can go, over an adjacent opponent bead into an empty
 * destination.
 */
export function isCaptureMove(board: Board, player: Player, from: Position, to: Position): boolean {
  if (!isValid(from.row, from.col) || !isValid(to.row, to.col)) return false;
  if (board[from.row][from.col] !== player) return false;
  if (!isEmpty(board, to.row, to.col)) return false;

  const dRow = to.row - from.row;
  const dCol = to.col - from.col;
  if (dRow % 2 !== 0 || dCol % 2 !== 0) return false;
  const stepRow = dRow / 2;
  const stepCol = dCol / 2;
  if (Math.abs(stepRow) > 1 || Math.abs(stepCol) > 1) return false;
  if (stepRow === 0 && stepCol === 0) return false;

  const midRow = from.row + stepRow;
  const midCol = from.col + stepCol;
  return board[midRow][midCol] === opponentOf(player);
}

function captureMidpoint(from: Position, to: Position): Position {
  return { row: (from.row + to.row) / 2, col: (from.col + to.col) / 2 };
}

/** All capturing moves available to `player` anywhere on the board. */
export function getCaptureMoves(board: Board, player: Player): Move[] {
  const moves: Move[] = [];
  for (let fromRow = 0; fromRow < GRID_SIZE; fromRow++) {
    for (let fromCol = 0; fromCol < GRID_SIZE; fromCol++) {
      if (board[fromRow][fromCol] !== player) continue;
      for (let toRow = 0; toRow < GRID_SIZE; toRow++) {
        for (let toCol = 0; toCol < GRID_SIZE; toCol++) {
          const from = { row: fromRow, col: fromCol };
          const to = { row: toRow, col: toCol };
          if (isCaptureMove(board, player, from, to)) {
            moves.push({ from, to, captures: captureMidpoint(from, to) });
          }
        }
      }
    }
  }
  return moves;
}

/** All non-capturing moves available to `player` anywhere on the board. */
export function getSimpleMoves(board: Board, player: Player): Move[] {
  const moves: Move[] = [];
  for (let fromRow = 0; fromRow < GRID_SIZE; fromRow++) {
    for (let fromCol = 0; fromCol < GRID_SIZE; fromCol++) {
      if (board[fromRow][fromCol] !== player) continue;
      for (let toRow = 0; toRow < GRID_SIZE; toRow++) {
        for (let toCol = 0; toCol < GRID_SIZE; toCol++) {
          const from = { row: fromRow, col: fromCol };
          const to = { row: toRow, col: toCol };
          if (isSimpleMove(board, player, from, to)) {
            moves.push({ from, to });
          }
        }
      }
    }
  }
  return moves;
}

/**
 * All moves legal for `player` right now: captures are optional, so a bead
 * that could capture may also make a normal move instead, and any other bead
 * with a legal move may be played even while a capture is available elsewhere.
 */
export function getLegalMoves(board: Board, player: Player): Move[] {
  return [...getCaptureMoves(board, player), ...getSimpleMoves(board, player)];
}

/**
 * Further captures available to the single bead now sitting at `position`,
 * used to enforce chained multi-captures: after a capture, the same bead
 * must keep jumping while this returns a non-empty list.
 */
export function getContinuationCaptures(board: Board, player: Player, position: Position): Move[] {
  const moves: Move[] = [];
  for (let toRow = 0; toRow < GRID_SIZE; toRow++) {
    for (let toCol = 0; toCol < GRID_SIZE; toCol++) {
      const to = { row: toRow, col: toCol };
      if (isCaptureMove(board, player, position, to)) {
        moves.push({ from: position, to, captures: captureMidpoint(position, to) });
      }
    }
  }
  return moves;
}

/** Whether the opponent has a capture available that would land on `position`. */
export function isVulnerable(board: Board, player: Player, position: Position): boolean {
  return getCaptureMoves(board, opponentOf(player)).some(
    (m) => m.captures && samePosition(m.captures, position)
  );
}

/**
 * One full turn's worth of moves: either a single simple move, or a maximal
 * chain of captures with the same bead (per the mandatory chained-capture rule).
 */
export type Turn = Move[];

/**
 * All legal turns for `player`: a chain of 1+ captures for every bead that
 * can capture (once a bead starts capturing it must keep jumping while it
 * can), plus a single simple move for every bead that has one — captures are
 * optional, not mandatory.
 */
export function getLegalTurns(board: Board, player: Player): Turn[] {
  const turns: Turn[] = [];
  const extend = (currentBoard: Board, move: Move, chainSoFar: Turn) => {
    const afterBoard = applyMove(currentBoard, move);
    const chain = [...chainSoFar, move];
    const continuation = getContinuationCaptures(afterBoard, player, move.to);
    if (continuation.length === 0) {
      turns.push(chain);
    } else {
      for (const next of continuation) {
        extend(afterBoard, next, chain);
      }
    }
  };
  for (const move of getCaptureMoves(board, player)) {
    extend(board, move, []);
  }
  for (const move of getSimpleMoves(board, player)) {
    turns.push([move]);
  }
  return turns;
}

/** Applies every move in a turn (chain) in sequence, returning the resulting board. */
export function applyTurn(board: Board, turn: Turn): Board {
  return turn.reduce((current, move) => applyMove(current, move), board);
}

export type Winner = Player | null;

/**
 * The winner, if the game is over: the opponent wins if `player` (the one
 * to move) has no beads left or no legal move available.
 */
export function getWinnerIfGameOver(board: Board, playerToMove: Player): Winner {
  let hasBead = false;
  for (const row of board) {
    for (const cell of row) {
      if (cell === playerToMove) {
        hasBead = true;
        break;
      }
    }
  }
  if (!hasBead) return opponentOf(playerToMove);
  if (getLegalMoves(board, playerToMove).length === 0) return opponentOf(playerToMove);
  return null;
}
