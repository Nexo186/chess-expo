import { START_FEN, clonePosition, makeMove, parseFEN } from './engine/board';
import { moveToSAN } from './engine/san';
import type { Move, Position } from './engine/types';

export interface Game {
  positions: Position[];
  moves: Move[];
  sans: string[];
}

export function newGame(): Game {
  return { positions: [parseFEN(START_FEN)], moves: [], sans: [] };
}

export function applyMove(game: Game, move: Move): Game {
  const position = game.positions[game.positions.length - 1];
  const san = moveToSAN(position, move);
  const next = clonePosition(position);
  makeMove(next, move);
  return {
    positions: [...game.positions, next],
    moves: [...game.moves, move],
    sans: [...game.sans, san],
  };
}

export interface PGNMeta {
  result: string;
  white: string;
  black: string;
}

/** Renders the game as a portable PGN document. */
export function buildPGN(game: Game, meta: PGNMeta): string {
  const date = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  const headers = [
    '[Event "Casual game"]',
    '[Site "Chess"]',
    `[Date "${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}"]`,
    '[Round "-"]',
    `[White "${meta.white}"]`,
    `[Black "${meta.black}"]`,
    `[Result "${meta.result}"]`,
  ];

  const body: string[] = [];
  for (let i = 0; i < game.sans.length; i += 2) {
    const number = i / 2 + 1;
    const black = game.sans[i + 1];
    body.push(`${number}. ${game.sans[i]}${black ? ` ${black}` : ''}`);
  }

  return `${headers.join('\n')}\n\n${body.join(' ')} ${meta.result}\n`;
}
