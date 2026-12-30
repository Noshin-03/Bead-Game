export const GRID_SIZE = 6;

export type Cell = 0 | 1 | 2;
export type Player = 1 | 2;
export type Board = Cell[][];

export interface Position {
  row: number;
  col: number;
}

export interface Move {
  from: Position;
  to: Position;
  /** Set when this move captures a bead, at the jumped-over midpoint. */
  captures?: Position;
}

export function createBoard(): Board {
  const board: Board = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, (): Cell => 0)
  );
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      if (row < 2) {
        board[row][col] = 1;
      } else if (row >= GRID_SIZE - 2) {
        board[row][col] = 2;
      }
    }
  }
  return board;
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.slice()) as Board;
}

export function isValid(row: number, col: number): boolean {
  return row >= 0 && col >= 0 && row < GRID_SIZE && col < GRID_SIZE;
}

export function isEmpty(board: Board, row: number, col: number): boolean {
  return board[row][col] === 0;
}

export function opponentOf(player: Player): Player {
  return player === 1 ? 2 : 1;
}

export function samePosition(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

export function countBeads(board: Board, player: Player): number {
  let count = 0;
  for (const row of board) {
    for (const cell of row) {
      if (cell === player) count++;
    }
  }
  return count;
}

/** Applies a move to a copy of the board and returns the new board. Does not validate the move. */
export function applyMove(board: Board, move: Move): Board {
  const next = cloneBoard(board);
  next[move.to.row][move.to.col] = next[move.from.row][move.from.col];
  next[move.from.row][move.from.col] = 0;
  if (move.captures) {
    next[move.captures.row][move.captures.col] = 0;
  }
  return next;
}
