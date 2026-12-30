import { Board, Move, Player, Position, applyMove, cloneBoard, createBoard, opponentOf, samePosition } from "./board";
import { Winner, getContinuationCaptures, getLegalMoves, getWinnerIfGameOver } from "./rules";

function sameMove(a: Move, b: Move): boolean {
  return samePosition(a.from, b.from) && samePosition(a.to, b.to);
}

interface HistoryEntry {
  board: Board;
  currentPlayer: Player;
  pendingCapturer: Position | null;
}

/**
 * Turn/state machine for a game of Bead: owns the board, whose turn it is,
 * mandatory chained-capture enforcement, undo history, and win detection.
 */
export class Game {
  board: Board = createBoard();
  currentPlayer: Player = 1;
  winner: Winner = null;
  /** The bead that must keep capturing before the turn can pass, if any. */
  pendingCapturer: Position | null = null;

  private history: HistoryEntry[] = [];

  /** Moves the current player may legally make right now. */
  getLegalMovesForSelection(): Move[] {
    if (this.pendingCapturer) {
      return getContinuationCaptures(this.board, this.currentPlayer, this.pendingCapturer);
    }
    return getLegalMoves(this.board, this.currentPlayer);
  }

  /** Legal moves starting from a specific square, for UI highlighting. */
  getMovesFrom(position: Position): Move[] {
    return this.getLegalMovesForSelection().filter((m) => samePosition(m.from, position));
  }

  isGameOver(): boolean {
    return this.winner !== null;
  }

  canUndo(): boolean {
    return this.history.length > 0;
  }

  /** Attempts to play `move`; returns false if it isn't currently legal. */
  applyMove(move: Move): boolean {
    if (this.isGameOver()) return false;

    const legal = this.getLegalMovesForSelection();
    const match = legal.find((m) => sameMove(m, move));
    if (!match) return false;

    this.history.push({
      board: cloneBoard(this.board),
      currentPlayer: this.currentPlayer,
      pendingCapturer: this.pendingCapturer,
    });

    this.board = applyMove(this.board, match);

    if (match.captures) {
      const continuation = getContinuationCaptures(this.board, this.currentPlayer, match.to);
      if (continuation.length > 0) {
        this.pendingCapturer = match.to;
        return true; // turn does not pass; must keep jumping with this bead
      }
    }

    this.pendingCapturer = null;
    const nextPlayer = opponentOf(this.currentPlayer);
    const winner = getWinnerIfGameOver(this.board, nextPlayer);
    if (winner) {
      this.winner = winner;
    } else {
      this.currentPlayer = nextPlayer;
    }
    return true;
  }

  /** Reverts the last applied move (one jump, or one simple move). */
  undo(): boolean {
    const last = this.history.pop();
    if (!last) return false;
    this.board = last.board;
    this.currentPlayer = last.currentPlayer;
    this.pendingCapturer = last.pendingCapturer;
    this.winner = null;
    return true;
  }
}
