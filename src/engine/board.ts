import type { Board, Color, Move, PieceType, Position, Undo } from './types';
import { CASTLE_BK, CASTLE_BQ, CASTLE_WK, CASTLE_WQ } from './types';

export const FILES = 'abcdefgh';
export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const PROMOTIONS: PieceType[] = ['q', 'r', 'b', 'n'];

const KNIGHT_DELTAS = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
] as const;
const BISHOP_DIRS = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;
const ROOK_DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const KING_DIRS = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

export function opposite(color: Color): Color {
  return color === 'w' ? 'b' : 'w';
}

export function squareName(sq: number): string {
  return FILES[sq & 7] + (8 - (sq >> 3));
}

export function squareIndex(name: string): number {
  const file = FILES.indexOf(name[0]);
  const rank = Number(name[1]);
  return (8 - rank) * 8 + file;
}

export function parseFEN(fen: string): Position {
  const [placement = '', turnPart = 'w', castlePart = '-', epPart = '-', halfPart = '0', fullPart = '1'] =
    fen.trim().split(/\s+/);

  const board: Board = Array.from({ length: 64 }, () => null);
  let sq = 0;
  for (const ch of placement) {
    if (ch === '/') continue;
    const code = ch.charCodeAt(0);
    if (code >= 49 && code <= 56) {
      sq += code - 48;
    } else {
      const lower = ch.toLowerCase() as PieceType;
      board[sq] = { color: ch === lower ? 'b' : 'w', type: lower };
      sq++;
    }
  }

  let castling = 0;
  if (castlePart.includes('K')) castling |= CASTLE_WK;
  if (castlePart.includes('Q')) castling |= CASTLE_WQ;
  if (castlePart.includes('k')) castling |= CASTLE_BK;
  if (castlePart.includes('q')) castling |= CASTLE_BQ;

  return {
    board,
    turn: turnPart === 'b' ? 'b' : 'w',
    castling,
    ep: epPart !== '-' ? squareIndex(epPart) : -1,
    halfmove: Number(halfPart) || 0,
    fullmove: Number(fullPart) || 1,
  };
}

export function clonePosition(pos: Position): Position {
  return {
    board: pos.board.map(piece => (piece ? { ...piece } : null)),
    turn: pos.turn,
    castling: pos.castling,
    ep: pos.ep,
    halfmove: pos.halfmove,
    fullmove: pos.fullmove,
  };
}

export function positionKey(pos: Position): string {
  let key = '';
  for (let sq = 0; sq < 64; sq++) {
    const piece = pos.board[sq];
    key += piece ? (piece.color === 'w' ? piece.type.toUpperCase() : piece.type) : '.';
  }
  return `${key} ${pos.turn} ${pos.castling} ${pos.ep}`;
}

export function sameMove(a: Move, b: Move): boolean {
  return a.from === b.from && a.to === b.to && a.promotion === b.promotion;
}

export function findKing(board: Board, color: Color): number {
  for (let sq = 0; sq < 64; sq++) {
    const piece = board[sq];
    if (piece && piece.type === 'k' && piece.color === color) return sq;
  }
  return -1;
}

export function isSquareAttacked(board: Board, sq: number, by: Color): boolean {
  const file = sq & 7;
  const rank = sq >> 3;

  // Pawns
  const pawnRank = by === 'w' ? rank + 1 : rank - 1;
  if (pawnRank >= 0 && pawnRank < 8) {
    for (const df of [-1, 1]) {
      const nf = file + df;
      if (nf < 0 || nf > 7) continue;
      const piece = board[pawnRank * 8 + nf];
      if (piece && piece.color === by && piece.type === 'p') return true;
    }
  }

  // Knights
  for (const [df, dr] of KNIGHT_DELTAS) {
    const nf = file + df;
    const nr = rank + dr;
    if (nf < 0 || nf > 7 || nr < 0 || nr > 7) continue;
    const piece = board[nr * 8 + nf];
    if (piece && piece.color === by && piece.type === 'n') return true;
  }

  // King
  for (const [df, dr] of KING_DIRS) {
    const nf = file + df;
    const nr = rank + dr;
    if (nf < 0 || nf > 7 || nr < 0 || nr > 7) continue;
    const piece = board[nr * 8 + nf];
    if (piece && piece.color === by && piece.type === 'k') return true;
  }

  // Diagonal sliders (bishops / queens)
  for (const [df, dr] of BISHOP_DIRS) {
    let nf = file + df;
    let nr = rank + dr;
    while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
      const piece = board[nr * 8 + nf];
      if (piece) {
        if (piece.color === by && (piece.type === 'b' || piece.type === 'q')) return true;
        break;
      }
      nf += df;
      nr += dr;
    }
  }

  // Straight sliders (rooks / queens)
  for (const [df, dr] of ROOK_DIRS) {
    let nf = file + df;
    let nr = rank + dr;
    while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
      const piece = board[nr * 8 + nf];
      if (piece) {
        if (piece.color === by && (piece.type === 'r' || piece.type === 'q')) return true;
        break;
      }
      nf += df;
      nr += dr;
    }
  }

  return false;
}

export function isInCheck(pos: Position, color: Color): boolean {
  const king = findKing(pos.board, color);
  if (king < 0) return false;
  return isSquareAttacked(pos.board, king, opposite(color));
}

/** Generates pseudo-legal moves. With capturesOnly, only captures and promotions are produced. */
export function generateMoves(pos: Position, capturesOnly = false): Move[] {
  const { board, turn } = pos;
  const moves: Move[] = [];
  const forward = turn === 'w' ? -8 : 8;
  const startRank = turn === 'w' ? 6 : 1;
  const promoRank = turn === 'w' ? 0 : 7;

  for (let from = 0; from < 64; from++) {
    const piece = board[from];
    if (!piece || piece.color !== turn) continue;
    const file = from & 7;
    const rank = from >> 3;

    if (piece.type === 'p') {
      const one = from + forward;
      if (!capturesOnly && one >= 0 && one < 64 && !board[one]) {
        if (one >> 3 === promoRank) {
          for (const promotion of PROMOTIONS) moves.push({ from, to: one, promotion });
        } else {
          moves.push({ from, to: one });
          if (rank === startRank) {
            const two = from + forward * 2;
            if (!board[two]) moves.push({ from, to: two, doublePush: true });
          }
        }
      }

      const captureRank = rank + (turn === 'w' ? -1 : 1);
      if (captureRank < 0 || captureRank > 7) continue;
      for (const df of [-1, 1]) {
        const nf = file + df;
        if (nf < 0 || nf > 7) continue;
        const to = captureRank * 8 + nf;
        const target = board[to];
        if (target && target.color !== turn) {
          if (captureRank === promoRank) {
            for (const promotion of PROMOTIONS) moves.push({ from, to, promotion });
          } else {
            moves.push({ from, to });
          }
        } else if (to === pos.ep) {
          moves.push({ from, to, enPassant: true });
        }
      }
    } else if (piece.type === 'n' || piece.type === 'k') {
      const deltas = piece.type === 'n' ? KNIGHT_DELTAS : KING_DIRS;
      for (const [df, dr] of deltas) {
        const nf = file + df;
        const nr = rank + dr;
        if (nf < 0 || nf > 7 || nr < 0 || nr > 7) continue;
        const to = nr * 8 + nf;
        const target = board[to];
        if (target && target.color === turn) continue;
        if (capturesOnly && !target) continue;
        moves.push({ from, to });
      }
    } else {
      const dirs = piece.type === 'b' ? BISHOP_DIRS : piece.type === 'r' ? ROOK_DIRS : KING_DIRS;
      for (const [df, dr] of dirs) {
        let nf = file + df;
        let nr = rank + dr;
        while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
          const to = nr * 8 + nf;
          const target = board[to];
          if (!target) {
            if (!capturesOnly) moves.push({ from, to });
          } else {
            if (target.color !== turn) moves.push({ from, to });
            break;
          }
          nf += df;
          nr += dr;
        }
      }
    }
  }

  if (!capturesOnly) addCastlingMoves(pos, moves);
  return moves;
}

function addCastlingMoves(pos: Position, moves: Move[]): void {
  const { board, turn, castling } = pos;
  const kingSq = turn === 'w' ? 60 : 4;
  const king = board[kingSq];
  if (!king || king.type !== 'k' || king.color !== turn) return;

  const enemy = opposite(turn);
  const kingSide = turn === 'w' ? CASTLE_WK : CASTLE_BK;
  const queenSide = turn === 'w' ? CASTLE_WQ : CASTLE_BQ;
  const rookKingSq = turn === 'w' ? 63 : 7;
  const rookQueenSq = turn === 'w' ? 56 : 0;

  if (castling & kingSide) {
    const rook = board[rookKingSq];
    if (
      rook &&
      rook.type === 'r' &&
      rook.color === turn &&
      !board[kingSq + 1] &&
      !board[kingSq + 2] &&
      !isSquareAttacked(board, kingSq, enemy) &&
      !isSquareAttacked(board, kingSq + 1, enemy) &&
      !isSquareAttacked(board, kingSq + 2, enemy)
    ) {
      moves.push({ from: kingSq, to: kingSq + 2, castle: 'k' });
    }
  }

  if (castling & queenSide) {
    const rook = board[rookQueenSq];
    if (
      rook &&
      rook.type === 'r' &&
      rook.color === turn &&
      !board[kingSq - 1] &&
      !board[kingSq - 2] &&
      !board[kingSq - 3] &&
      !isSquareAttacked(board, kingSq, enemy) &&
      !isSquareAttacked(board, kingSq - 1, enemy) &&
      !isSquareAttacked(board, kingSq - 2, enemy)
    ) {
      moves.push({ from: kingSq, to: kingSq - 2, castle: 'q' });
    }
  }
}

export function generateLegalMoves(pos: Position): Move[] {
  const mover = pos.turn;
  const pseudo = generateMoves(pos);
  const legal: Move[] = [];
  for (const move of pseudo) {
    const undo = makeMove(pos, move);
    if (!isInCheck(pos, mover)) legal.push(move);
    unmakeMove(pos, undo);
  }
  return legal;
}

export function makeMove(pos: Position, move: Move): Undo {
  const { board } = pos;
  const piece = board[move.from];
  if (!piece) throw new Error(`No piece on ${squareName(move.from)}`);

  const capturedSq = move.enPassant ? move.to + (pos.turn === 'w' ? 8 : -8) : move.to;
  const captured = board[capturedSq] ?? null;

  const undo: Undo = {
    move,
    captured,
    capturedSq,
    castling: pos.castling,
    ep: pos.ep,
    halfmove: pos.halfmove,
    fullmove: pos.fullmove,
  };

  board[move.from] = null;
  board[move.to] = move.promotion ? { color: piece.color, type: move.promotion } : piece;
  if (move.enPassant) board[capturedSq] = null;
  if (move.castle) {
    const rookFrom = move.castle === 'k' ? move.to + 1 : move.to - 2;
    const rookTo = move.castle === 'k' ? move.to - 1 : move.to + 1;
    board[rookTo] = board[rookFrom];
    board[rookFrom] = null;
  }

  let castling = pos.castling;
  if (piece.type === 'k') {
    castling &= piece.color === 'w' ? ~(CASTLE_WK | CASTLE_WQ) : ~(CASTLE_BK | CASTLE_BQ);
  }
  if (piece.type === 'r') {
    if (move.from === 63) castling &= ~CASTLE_WK;
    else if (move.from === 56) castling &= ~CASTLE_WQ;
    else if (move.from === 7) castling &= ~CASTLE_BK;
    else if (move.from === 0) castling &= ~CASTLE_BQ;
  }
  if (captured && captured.type === 'r') {
    if (capturedSq === 63) castling &= ~CASTLE_WK;
    else if (capturedSq === 56) castling &= ~CASTLE_WQ;
    else if (capturedSq === 7) castling &= ~CASTLE_BK;
    else if (capturedSq === 0) castling &= ~CASTLE_BQ;
  }

  pos.castling = castling;
  pos.ep = move.doublePush ? (move.from + move.to) / 2 : -1;
  pos.halfmove = piece.type === 'p' || captured ? 0 : pos.halfmove + 1;
  if (pos.turn === 'b') pos.fullmove++;
  pos.turn = opposite(pos.turn);

  return undo;
}

export function unmakeMove(pos: Position, undo: Undo): void {
  const { board } = pos;
  const { move, captured, capturedSq } = undo;

  pos.turn = opposite(pos.turn);
  const moved = board[move.to];
  board[move.from] = move.promotion && moved ? { color: moved.color, type: 'p' } : moved;
  board[move.to] = null;
  if (move.enPassant) board[capturedSq] = captured;
  else board[move.to] = captured;
  if (move.castle) {
    const rookFrom = move.castle === 'k' ? move.to + 1 : move.to - 2;
    const rookTo = move.castle === 'k' ? move.to - 1 : move.to + 1;
    board[rookFrom] = board[rookTo];
    board[rookTo] = null;
  }

  pos.castling = undo.castling;
  pos.ep = undo.ep;
  pos.halfmove = undo.halfmove;
  pos.fullmove = undo.fullmove;
}
