import { describe, expect, it } from "vitest";
import { Board, GRID_SIZE, cloneBoard } from "../board";
import { Game } from "../game";
import {
  getContinuationCaptures,
  getLegalMoves,
  getWinnerIfGameOver,
  isCaptureMove,
  isSimpleMove,
} from "../rules";

function emptyBoard(): Board {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0)) as Board;
}

describe("isSimpleMove", () => {
  it("allows a one-step move in any of the 8 directions", () => {
    const board = emptyBoard();
    board[2][2] = 1;
    expect(isSimpleMove(board, 1, { row: 2, col: 2 }, { row: 1, col: 1 })).toBe(true);
    expect(isSimpleMove(board, 1, { row: 2, col: 2 }, { row: 3, col: 2 })).toBe(true);
    expect(isSimpleMove(board, 1, { row: 2, col: 2 }, { row: 2, col: 3 })).toBe(true);
  });

  it("rejects moves further than one step", () => {
    const board = emptyBoard();
    board[2][2] = 1;
    expect(isSimpleMove(board, 1, { row: 2, col: 2 }, { row: 4, col: 2 })).toBe(false);
  });

  it("rejects moving onto an occupied cell", () => {
    const board = emptyBoard();
    board[2][2] = 1;
    board[2][3] = 2;
    expect(isSimpleMove(board, 1, { row: 2, col: 2 }, { row: 2, col: 3 })).toBe(false);
  });
});

describe("isCaptureMove", () => {
  it("allows a diagonal jump over an adjacent opponent bead", () => {
    const board = emptyBoard();
    board[2][2] = 1;
    board[3][3] = 2;
    expect(isCaptureMove(board, 1, { row: 2, col: 2 }, { row: 4, col: 4 })).toBe(true);
  });

  it("allows an orthogonal jump over an adjacent opponent bead", () => {
    const board = emptyBoard();
    board[2][2] = 1;
    board[3][2] = 2;
    expect(isCaptureMove(board, 1, { row: 2, col: 2 }, { row: 4, col: 2 })).toBe(true);
  });

  it("rejects a jump further than 2 squares away", () => {
    const board = emptyBoard();
    board[2][2] = 1;
    board[3][2] = 2;
    expect(isCaptureMove(board, 1, { row: 2, col: 2 }, { row: 6, col: 2 })).toBe(false);
  });

  it("rejects jumping when there is no opponent bead at the midpoint", () => {
    const board = emptyBoard();
    board[2][2] = 1;
    expect(isCaptureMove(board, 1, { row: 2, col: 2 }, { row: 4, col: 4 })).toBe(false);
  });
});

describe("getLegalMoves (capture is optional)", () => {
  it("still offers a simple move for a bead that could capture instead", () => {
    const board = emptyBoard();
    board[2][2] = 1; // can capture...
    board[3][3] = 2;
    // ...but (2,2) also has empty neighboring cells it could step to instead.

    const moves = getLegalMoves(board, 1);
    const fromCapturer = moves.filter((m) => m.from.row === 2 && m.from.col === 2);
    expect(fromCapturer.some((m) => m.captures)).toBe(true);
    expect(fromCapturer.some((m) => !m.captures)).toBe(true);
  });

  it("lets a different bead move even while another bead has a capture available", () => {
    const board = emptyBoard();
    board[2][2] = 1; // can capture
    board[3][3] = 2;
    board[0][0] = 1; // just wants to make a simple move instead

    const moves = getLegalMoves(board, 1);
    expect(moves.some((m) => m.from.row === 0 && m.from.col === 0 && !m.captures)).toBe(true);
  });

  it("returns simple moves when no capture is available", () => {
    const board = emptyBoard();
    board[2][2] = 1;
    const moves = getLegalMoves(board, 1);
    expect(moves.length).toBeGreaterThan(0);
    expect(moves.every((m) => !m.captures)).toBe(true);
  });
});

describe("getContinuationCaptures (chained captures)", () => {
  it("finds a further capture available to the same bead after it lands", () => {
    const board = emptyBoard();
    board[2][2] = 1; // the bead that just landed here after an earlier jump
    board[3][3] = 2; // a further capture is available from this square

    const continuation = getContinuationCaptures(board, 1, { row: 2, col: 2 });
    expect(continuation.some((m) => m.to.row === 4 && m.to.col === 4)).toBe(true);
  });
});

describe("Game chained-capture enforcement", () => {
  it("keeps the turn with the same bead while more captures are available", () => {
    const game = new Game();
    const board = emptyBoard();
    board[0][0] = 1;
    board[1][1] = 2;
    board[3][3] = 2;
    board[5][5] = 2; // keeps player 2 on the board so the game doesn't end mid-test
    game.board = cloneBoard(board);
    game.currentPlayer = 1;

    const applied = game.applyMove({ from: { row: 0, col: 0 }, to: { row: 2, col: 2 }, captures: { row: 1, col: 1 } });
    expect(applied).toBe(true);
    expect(game.currentPlayer).toBe(1); // turn has not passed
    expect(game.pendingCapturer).toEqual({ row: 2, col: 2 });

    const onlyLegal = game.getLegalMovesForSelection();
    expect(onlyLegal.every((m) => m.from.row === 2 && m.from.col === 2)).toBe(true);

    const chained = game.applyMove({ from: { row: 2, col: 2 }, to: { row: 4, col: 4 }, captures: { row: 3, col: 3 } });
    expect(chained).toBe(true);
    expect(game.pendingCapturer).toBeNull();
    expect(game.currentPlayer).toBe(2); // turn passes once the chain ends
  });
});

describe("getWinnerIfGameOver", () => {
  it("declares the opponent the winner when a player has no beads left", () => {
    const board = emptyBoard();
    board[0][0] = 2;
    expect(getWinnerIfGameOver(board, 1)).toBe(2);
  });

  it("declares the opponent the winner when a player has no legal moves", () => {
    const board = emptyBoard();
    // Player 1's only bead, at the corner, is boxed in by opponent beads on
    // every neighboring cell, and every jump it could otherwise make
    // (diagonal, or straight down/right) is blocked by occupying the three
    // possible landing squares too.
    board[0][0] = 1;
    board[0][1] = 2;
    board[1][0] = 2;
    board[1][1] = 2;
    board[0][2] = 2;
    board[2][0] = 2;
    board[2][2] = 2;
    expect(getWinnerIfGameOver(board, 1)).toBe(2);
  });

  it("returns null when the game is still in progress", () => {
    const board = emptyBoard();
    board[0][0] = 1;
    board[5][5] = 2;
    expect(getWinnerIfGameOver(board, 1)).toBeNull();
  });
});
