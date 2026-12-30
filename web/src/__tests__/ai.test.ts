import { describe, expect, it } from "vitest";
import { Difficulty, chooseTurn } from "../ai";
import { Board, GRID_SIZE, createBoard } from "../board";
import { getLegalTurns } from "../rules";

function emptyBoard(): Board {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0)) as Board;
}

describe("chooseTurn", () => {
  const difficulties: Difficulty[] = ["easy", "medium", "hard"];

  it.each(difficulties)("always returns a legal turn (%s) from the starting position", (difficulty) => {
    const board = createBoard();
    const turn = chooseTurn(board, 2, difficulty);
    expect(turn).not.toBeNull();

    const legalTurns = getLegalTurns(board, 2);
    const matches = legalTurns.some(
      (legal) =>
        legal.length === turn!.length &&
        legal.every((m, i) => m.from.row === turn![i].from.row && m.from.col === turn![i].from.col && m.to.row === turn![i].to.row && m.to.col === turn![i].to.col)
    );
    expect(matches).toBe(true);
  });

  it("returns null when the player has no legal moves", () => {
    const board = emptyBoard();
    // Player 1's only bead is boxed in by opponent beads, with every jump it
    // could make (diagonal, or straight down/right) blocked by occupying all
    // three possible landing squares.
    board[0][0] = 1;
    board[0][1] = 2;
    board[1][0] = 2;
    board[1][1] = 2;
    board[0][2] = 2;
    board[2][0] = 2;
    board[2][2] = 2;
    expect(chooseTurn(board, 1, "medium")).toBeNull();
  });

  it("prefers a capture that doesn't expose the bead to an immediate recapture, at hard difficulty", () => {
    const board = emptyBoard();
    // Player 2's only bead, at (3,3), can capture in either of two directions:
    //  - -> (1,1): captures the bead at (2,2), but (0,0) can then immediately
    //    recapture at (1,1) via (0,0) -> (2,2) — since it's player 2's only
    //    bead, this loses the game outright.
    //  - -> (1,5): captures the bead at (2,4) and lands somewhere neither
    //    remaining player-1 bead can reach.
    board[3][3] = 2;
    board[2][2] = 1;
    board[2][4] = 1;
    board[0][0] = 1;

    const turn = chooseTurn(board, 2, "hard");
    expect(turn).not.toBeNull();
    const [move] = turn!;
    expect(move.from).toEqual({ row: 3, col: 3 });
    expect(move.to).toEqual({ row: 1, col: 5 });
  });

  it.each(difficulties)("completes within a reasonable time (%s)", (difficulty) => {
    const board = createBoard();
    const start = Date.now();
    chooseTurn(board, 1, difficulty);
    expect(Date.now() - start).toBeLessThan(5000);
  });
});
