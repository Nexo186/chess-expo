import { describe, expect, it } from 'vitest';
import { generateLegalMoves, makeMove, parseFEN, unmakeMove, START_FEN } from './board';
import type { Position } from './types';

function perft(pos: Position, depth: number): number {
  if (depth === 0) return 1;
  const moves = generateLegalMoves(pos);
  if (depth === 1) return moves.length;
  let nodes = 0;
  for (const move of moves) {
    const undo = makeMove(pos, move);
    nodes += perft(pos, depth - 1);
    unmakeMove(pos, undo);
  }
  return nodes;
}

const CASES: { name: string; fen: string; depth: number; nodes: number }[] = [
  { name: 'start position', fen: START_FEN, depth: 3, nodes: 8902 },
  { name: 'start position (deep)', fen: START_FEN, depth: 4, nodes: 197281 },
  {
    name: 'kiwipete',
    fen: 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
    depth: 2,
    nodes: 2039,
  },
  {
    name: 'position 3',
    fen: '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1',
    depth: 4,
    nodes: 43238,
  },
  {
    name: 'position 4',
    fen: 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1',
    depth: 3,
    nodes: 9467,
  },
  {
    name: 'position 5',
    fen: 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8',
    depth: 3,
    nodes: 62379,
  },
];

describe('move generation (perft)', () => {
  for (const testCase of CASES) {
    it(`${testCase.name} · depth ${testCase.depth} = ${testCase.nodes}`, () => {
      expect(perft(parseFEN(testCase.fen), testCase.depth)).toBe(testCase.nodes);
    }, 60000);
  }
});
