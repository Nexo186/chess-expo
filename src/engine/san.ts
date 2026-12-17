import { FILES, clonePosition, generateLegalMoves, isInCheck, makeMove, squareName } from './board';
import type { Move, Position } from './types';

/** Converts a legal move to Standard Algebraic Notation. */
export function moveToSAN(pos: Position, move: Move): string {
  const piece = pos.board[move.from];
  if (!piece) return '?';

  const legal = generateLegalMoves(pos);
  let san = '';

  if (move.castle) {
    san = move.castle === 'k' ? 'O-O' : 'O-O-O';
  } else if (piece.type === 'p') {
    const isCapture = move.enPassant || pos.board[move.to] !== null;
    if (isCapture) san += FILES[move.from & 7] + 'x';
    san += squareName(move.to);
    if (move.promotion) san += '=' + move.promotion.toUpperCase();
  } else {
    san += piece.type.toUpperCase();

    const others = legal.filter(
      other => other.from !== move.from && other.to === move.to && pos.board[other.from]?.type === piece.type,
    );
    if (others.length > 0) {
      const sameFile = others.some(other => (other.from & 7) === (move.from & 7));
      const sameRank = others.some(other => (other.from >> 3) === (move.from >> 3));
      if (!sameFile) san += FILES[move.from & 7];
      else if (!sameRank) san += String(8 - (move.from >> 3));
      else san += squareName(move.from);
    }

    const isCapture = move.enPassant || pos.board[move.to] !== null;
    if (isCapture) san += 'x';
    san += squareName(move.to);
  }

  const next = clonePosition(pos);
  makeMove(next, move);
  if (isInCheck(next, next.turn)) {
    san += generateLegalMoves(next).length === 0 ? '#' : '+';
  }

  return san;
}
