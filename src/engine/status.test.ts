import { describe, expect, it } from 'vitest';
import { generateLegalMoves, parseFEN } from './board';
import { getStatus, insufficientMaterial } from './status';

function statusOf(fen: string, historyFens: string[] = [fen]) {
  const pos = parseFEN(fen);
  const history = historyFens.map(parseFEN);
  return getStatus(pos, history, generateLegalMoves(pos));
}

describe('game status', () => {
  it('reports an ongoing game', () => {
    const status = statusOf('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    expect(status.over).toBe(false);
    expect(status.check).toBe(false);
  });

  it('detects checkmate', () => {
    const status = statusOf('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3');
    expect(status.over).toBe(true);
    expect(status.reason).toBe('Checkmate');
    expect(status.winner).toBe('b');
    expect(status.check).toBe(true);
  });

  it('detects stalemate', () => {
    const status = statusOf('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    expect(status.over).toBe(true);
    expect(status.reason).toBe('Stalemate');
    expect(status.winner).toBeUndefined();
  });

  it('detects threefold repetition', () => {
    const fen = '4k3/8/8/8/8/8/8/4K3 w - - 0 1';
    const status = statusOf(fen, [fen, fen, fen]);
    expect(status.over).toBe(true);
    expect(status.reason).toBe('Threefold repetition');
  });

  it('detects the 50-move rule', () => {
    const status = statusOf('4k3/8/8/8/8/8/4R3/4K3 w - - 100 80');
    expect(status.over).toBe(true);
    expect(status.reason).toBe('50-move rule');
  });

  it('detects insufficient material', () => {
    expect(insufficientMaterial(parseFEN('4k3/8/8/8/8/8/8/4K3 w - - 0 1').board)).toBe(true);
    expect(insufficientMaterial(parseFEN('4k3/8/8/8/8/8/8/4KB2 w - - 0 1').board)).toBe(true);
    expect(insufficientMaterial(parseFEN('4k3/8/8/8/8/8/8/4KRR1 w - - 0 1').board)).toBe(false);
    const status = statusOf('4k3/8/8/8/8/8/8/4KB2 w - - 0 1');
    expect(status.over).toBe(true);
    expect(status.reason).toBe('Insufficient material');
  });
});
