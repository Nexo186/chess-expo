export type Color = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface Piece {
  color: Color;
  type: PieceType;
}

export type Board = (Piece | null)[];

export interface Move {
  from: number;
  to: number;
  promotion?: PieceType;
  castle?: 'k' | 'q';
  enPassant?: boolean;
  doublePush?: boolean;
}

export interface Position {
  board: Board;
  turn: Color;
  /** Bitmask of remaining castling rights. */
  castling: number;
  /** En passant target square, or -1. */
  ep: number;
  halfmove: number;
  fullmove: number;
}

export interface Undo {
  move: Move;
  captured: Piece | null;
  capturedSq: number;
  castling: number;
  ep: number;
  halfmove: number;
  fullmove: number;
}

export const CASTLE_WK = 1;
export const CASTLE_WQ = 2;
export const CASTLE_BK = 4;
export const CASTLE_BQ = 8;
