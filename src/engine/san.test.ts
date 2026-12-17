import { describe, expect, it } from 'vitest';
import { generateLegalMoves, parseFEN, squareIndex } from './board';
import { moveToSAN } from './san';
import type { Move, PieceType, Position } from './types';

function findMove(pos: Position, from: string, to: string, promotion?: PieceType): Move {
  const fromSq = squareIndex(from);
  const toSq = squareIndex(to);
  const move = generateLegalMoves(pos).find(
    candidate => candidate.from === fromSq && candidate.to === toSq && candidate.promotion === promotion,
  );
  if (!move) throw new Error(`No legal move ${from}-${to}`);
  return move;
}

describe('SAN', () => {
  it('writes simple pawn moves', () => {
    const pos = parseFEN('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    expect(moveToSAN(pos, findMove(pos, 'e2', 'e4'))).toBe('e4');
  });

  it('writes castling', () => {
    const pos = parseFEN('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    expect(moveToSAN(pos, findMove(pos, 'e1', 'g1'))).toBe('O-O');
    expect(moveToSAN(pos, findMove(pos, 'e1', 'c1'))).toBe('O-O-O');
  });

  it('disambiguates by rank when two pieces share a file', () => {
    const pos = parseFEN('8/8/8/8/8/1N6/8/1N2K3 w - - 0 1');
    expect(moveToSAN(pos, findMove(pos, 'b1', 'd2'))).toBe('N1d2');
    expect(moveToSAN(pos, findMove(pos, 'b3', 'd2'))).toBe('N3d2');
  });

  it('disambiguates by file when two pieces share a rank', () => {
    const pos = parseFEN('8/8/8/8/8/8/8/1N1NK3 w - - 0 1');
    expect(moveToSAN(pos, findMove(pos, 'b1', 'c3'))).toBe('Nbc3');
    expect(moveToSAN(pos, findMove(pos, 'd1', 'c3'))).toBe('Ndc3');
  });

  it('writes en passant captures', () => {
    const pos = parseFEN('rnbqkbnr/1pp1pppp/p7/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3');
    expect(moveToSAN(pos, findMove(pos, 'e5', 'd6'))).toBe('exd6');
  });

  it('writes promotions with check and mate markers', () => {
    const pos = parseFEN('7k/P7/8/8/8/8/8/K7 w - - 0 1');
    expect(moveToSAN(pos, findMove(pos, 'a7', 'a8', 'q'))).toBe('a8=Q+');
    expect(moveToSAN(pos, findMove(pos, 'a7', 'a8', 'n'))).toBe('a8=N');
  });

  it('marks checkmate', () => {
    const pos = parseFEN('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1');
    expect(moveToSAN(pos, findMove(pos, 'a1', 'a8'))).toBe('Ra8#');
  });
});
