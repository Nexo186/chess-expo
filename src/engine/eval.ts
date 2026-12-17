import { opposite } from './board';
import type { Color, PieceType, Position } from './types';

export const PIECE_VALUE: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0,
};

// Piece-square tables are written from White's point of view, with index 0 = a8.
const PAWN_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 25, 25, 10, 5, 5,
  0, 0, 0, 20, 20, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const KNIGHT_PST = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 10, 15, 15, 10, 0, -30,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30,
  -30, 5, 10, 15, 15, 10, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

const BISHOP_PST = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 10, 10, 5, 0, -10,
  -10, 5, 5, 10, 10, 5, 5, -10,
  -10, 0, 10, 10, 10, 10, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 5, 0, 0, 0, 0, 5, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];

const ROOK_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  5, 10, 10, 10, 10, 10, 10, 5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 0, 5, 5, 0, 0, 0,
];

const QUEEN_PST = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 5, 5, 5, 0, -10,
  -5, 0, 5, 5, 5, 5, 0, -5,
  0, 0, 5, 5, 5, 5, 0, -5,
  -10, 5, 5, 5, 5, 5, 0, -10,
  -10, 0, 5, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20,
];

const KING_MIDDLE_PST = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 30, 10, 0, 0, 10, 30, 20,
];

const KING_END_PST = [
  -50, -40, -30, -20, -20, -30, -40, -50,
  -30, -20, -10, 0, 0, -10, -20, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -30, 0, 0, 0, 0, -30, -30,
  -50, -30, -30, -30, -30, -30, -30, -50,
];

const PST: Record<PieceType, number[]> = {
  p: PAWN_PST,
  n: KNIGHT_PST,
  b: BISHOP_PST,
  r: ROOK_PST,
  q: QUEEN_PST,
  k: KING_MIDDLE_PST,
};

/** Bonus for a passed pawn, indexed by how many ranks it has advanced (0-7). */
const PASSED_BONUS = [0, 5, 15, 35, 60, 100, 150, 0];

const MAX_PHASE = 24;

/**
 * Tapered static evaluation in centipawns, positive means White is better.
 * Material + piece-square tables are blended between middlegame and endgame,
 * with pawn structure, passed pawns, rook files, bishop pairs and king shields.
 */
export function evaluate(pos: Position): number {
  const { board } = pos;
  let mg = 0;
  let eg = 0;
  let phase = 0;

  const pawns: Record<Color, number[]> = { w: [], b: [] };
  const rooks: { color: Color; sq: number }[] = [];
  const kings: Record<Color, number> = { w: -1, b: -1 };
  let whiteBishops = 0;
  let blackBishops = 0;

  for (let sq = 0; sq < 64; sq++) {
    const piece = board[sq];
    if (!piece) continue;
    const sign = piece.color === 'w' ? 1 : -1;
    const index = piece.color === 'w' ? sq : sq ^ 56;
    const value = PIECE_VALUE[piece.type];

    if (piece.type === 'k') {
      kings[piece.color] = sq;
      mg += sign * (value + KING_MIDDLE_PST[index]);
      eg += sign * (value + KING_END_PST[index]);
    } else {
      const pst = PST[piece.type];
      mg += sign * (value + pst[index]);
      eg += sign * (value + pst[index]);
    }

    switch (piece.type) {
      case 'p':
        pawns[piece.color].push(sq);
        break;
      case 'n':
        phase += 1;
        break;
      case 'b':
        phase += 1;
        if (piece.color === 'w') whiteBishops++;
        else blackBishops++;
        break;
      case 'r':
        phase += 2;
        rooks.push({ color: piece.color, sq });
        break;
      case 'q':
        phase += 4;
        break;
    }
  }

  for (const color of ['w', 'b'] as const) {
    const own = pawns[color];
    const enemy = pawns[opposite(color)];
    const sign = color === 'w' ? 1 : -1;
    const fileCounts = new Array<number>(8).fill(0);
    for (const sq of own) fileCounts[sq & 7]++;

    for (let file = 0; file < 8; file++) {
      const count = fileCounts[file];
      if (count === 0) continue;
      if (count > 1) {
        mg -= sign * 12 * (count - 1);
        eg -= sign * 18 * (count - 1);
      }
      const hasNeighbor =
        (file > 0 && fileCounts[file - 1] > 0) || (file < 7 && fileCounts[file + 1] > 0);
      if (!hasNeighbor) {
        mg -= sign * 14 * count;
        eg -= sign * 20 * count;
      }
    }

    for (const sq of own) {
      const file = sq & 7;
      const rank = sq >> 3;
      let passed = true;
      for (const enemySq of enemy) {
        if (Math.abs((enemySq & 7) - file) > 1) continue;
        const enemyRank = enemySq >> 3;
        if (color === 'w' ? enemyRank < rank : enemyRank > rank) {
          passed = false;
          break;
        }
      }
      if (passed) {
        const relativeRank = color === 'w' ? 7 - rank : rank;
        const bonus = PASSED_BONUS[relativeRank];
        mg += sign * Math.round(bonus * 0.6);
        eg += sign * bonus;
      }
    }

    // King shield (middlegame only): reward pawns directly in front of the king.
    const kingSq = kings[color];
    if (kingSq >= 0) {
      const kingFile = kingSq & 7;
      const kingRank = kingSq >> 3;
      const pawnDirection = color === 'w' ? -1 : 1;
      let shield = 0;
      for (let df = -1; df <= 1; df++) {
        const file = kingFile + df;
        if (file < 0 || file > 7) continue;
        for (let step = 1; step <= 2; step++) {
          const rank = kingRank + pawnDirection * step;
          if (rank < 0 || rank > 7) break;
          const piece = board[rank * 8 + file];
          if (piece && piece.color === color && piece.type === 'p') {
            shield++;
            break;
          }
        }
      }
      mg += sign * (shield - 2) * 8;
    }
  }

  for (const rook of rooks) {
    const file = rook.sq & 7;
    const sign = rook.color === 'w' ? 1 : -1;
    const ownPawnOnFile = pawns[rook.color].some(sq => (sq & 7) === file);
    const enemyPawnOnFile = pawns[opposite(rook.color)].some(sq => (sq & 7) === file);
    if (!ownPawnOnFile && !enemyPawnOnFile) {
      mg += sign * 20;
      eg += sign * 10;
    } else if (!ownPawnOnFile) {
      mg += sign * 10;
      eg += sign * 6;
    }
  }

  if (whiteBishops >= 2) {
    mg += 30;
    eg += 45;
  }
  if (blackBishops >= 2) {
    mg -= 30;
    eg -= 45;
  }

  const blendedPhase = Math.min(phase, MAX_PHASE);
  return Math.round((mg * blendedPhase + eg * (MAX_PHASE - blendedPhase)) / MAX_PHASE);
}
