import { isInCheck, positionKey } from './board';
import type { Board, Color, Move, PieceType, Position } from './types';

export interface Status {
  over: boolean;
  check: boolean;
  reason?: string;
  winner?: Color;
}

export function insufficientMaterial(board: Board): boolean {
  const pieces: { type: PieceType; color: Color; sq: number }[] = [];
  for (let sq = 0; sq < 64; sq++) {
    const piece = board[sq];
    if (piece && piece.type !== 'k') pieces.push({ ...piece, sq });
  }

  if (pieces.length === 0) return true;
  if (pieces.length === 1) return pieces[0].type === 'b' || pieces[0].type === 'n';
  if (
    pieces.length === 2 &&
    pieces.every(piece => piece.type === 'b') &&
    pieces[0].color !== pieces[1].color
  ) {
    const squareColor = (sq: number) => ((sq >> 3) + (sq & 7)) & 1;
    return squareColor(pieces[0].sq) === squareColor(pieces[1].sq);
  }

  return false;
}

export function getStatus(pos: Position, history: Position[], legalMoves: Move[]): Status {
  const check = isInCheck(pos, pos.turn);

  if (legalMoves.length === 0) {
    if (check) {
      return { over: true, check, reason: 'Checkmate', winner: pos.turn === 'w' ? 'b' : 'w' };
    }
    return { over: true, check, reason: 'Stalemate' };
  }

  if (pos.halfmove >= 100) return { over: true, check, reason: '50-move rule' };

  const key = positionKey(pos);
  let repetitions = 0;
  for (const past of history) {
    if (positionKey(past) === key) repetitions++;
  }
  if (repetitions >= 3) return { over: true, check, reason: 'Threefold repetition' };

  if (insufficientMaterial(pos.board)) return { over: true, check, reason: 'Insufficient material' };

  return { over: false, check };
}
