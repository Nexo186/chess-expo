import { describe, expect, it } from 'vitest';
import { parseFEN, START_FEN } from './board';
import { search } from './search';

describe('search', () => {
  it('finds a mate in one', () => {
    const position = parseFEN('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1');
    const result = search(position, 3, 2000);
    expect(result.move).not.toBeNull();
    expect({ from: result.move!.from, to: result.move!.to }).toEqual({ from: 56, to: 0 });
    expect(result.score).toBeGreaterThan(90_000);
  }, 20000);

  it('wins a free queen', () => {
    const position = parseFEN('7k/8/8/7q/8/8/8/7R w - - 0 1');
    const result = search(position, 3, 2000);
    expect(result.move).not.toBeNull();
    expect({ from: result.move!.from, to: result.move!.to }).toEqual({ from: 63, to: 31 });
  }, 20000);

  it('returns a legal move from the start position', () => {
    const position = parseFEN(START_FEN);
    const result = search(position, 4, 3000);
    expect(result.move).not.toBeNull();
    console.log('start depth 4:', result.move, result.score, result.depth, result.nodes);
    expect(result.depth).toBeGreaterThanOrEqual(1);
  }, 20000);
});
