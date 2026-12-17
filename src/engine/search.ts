import { generateLegalMoves, generateMoves, isInCheck, makeMove, opposite, sameMove, unmakeMove } from './board';
import { evaluate, PIECE_VALUE } from './eval';
import type { Color, Move, Position } from './types';

export interface SearchResult {
  move: Move | null;
  score: number;
  depth: number;
  nodes: number;
  timeMs: number;
}

const MATE = 100_000;
const MATE_BOUND = MATE - 1000;
const INF = 1_000_000;

class TimeoutError extends Error {}

interface NullUndo {
  turn: Color;
  ep: number;
}

function makeNullMove(pos: Position): NullUndo {
  const undo: NullUndo = { turn: pos.turn, ep: pos.ep };
  pos.turn = opposite(pos.turn);
  pos.ep = -1;
  return undo;
}

function unmakeNullMove(pos: Position, undo: NullUndo): void {
  pos.turn = undo.turn;
  pos.ep = undo.ep;
}

function hasNonPawnMaterial(pos: Position, color: Color): boolean {
  for (let sq = 0; sq < 64; sq++) {
    const piece = pos.board[sq];
    if (piece && piece.color === color && piece.type !== 'p' && piece.type !== 'k') return true;
  }
  return false;
}

function shuffle<T>(items: T[]): void {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
}

/** Iterative-deepening alpha-beta search. Returns the best move found within the time budget. */
export function search(position: Position, maxDepth: number, timeMs: number): SearchResult {
  return new Searcher().search(position, maxDepth, timeMs);
}

class Searcher {
  private nodes = 0;
  private deadline = 0;
  private killers: (Move | null)[][] = [];
  private history = new Map<number, number>();

  search(position: Position, maxDepth: number, timeMs: number): SearchResult {
    const start = performance.now();
    this.deadline = start + timeMs;
    this.nodes = 0;
    this.killers = Array.from({ length: 64 }, () => [null, null]);
    this.history.clear();

    const rootMoves = generateLegalMoves(position);
    if (rootMoves.length === 0) {
      return { move: null, score: 0, depth: 0, nodes: 0, timeMs: 0 };
    }

    let bestMove: Move = rootMoves[0];
    let bestScore = 0;
    let completed = 0;

    for (let depth = 1; depth <= maxDepth; depth++) {
      try {
        const result = this.searchRoot(position, depth, bestMove);
        bestMove = result.move;
        bestScore = result.score;
        completed = depth;
        if (Math.abs(bestScore) > MATE_BOUND) break;
      } catch (error) {
        if (error instanceof TimeoutError) break;
        throw error;
      }
    }

    return {
      move: bestMove,
      score: bestScore,
      depth: completed,
      nodes: this.nodes,
      timeMs: performance.now() - start,
    };
  }

  private searchRoot(position: Position, depth: number, previousBest: Move): { move: Move; score: number } {
    const moves = generateLegalMoves(position);
    // Shuffle first so that equally-scored moves vary between games; the sort is stable.
    shuffle(moves);
    this.orderMoves(moves, position, 0, previousBest);

    let bestMove = moves[0];
    let bestScore = -INF;
    let alpha = -INF;

    for (const move of moves) {
      const undo = makeMove(position, move);
      const score = -this.negamax(position, depth - 1, -INF, -alpha, 1);
      unmakeMove(position, undo);

      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
      if (score > alpha) alpha = score;
    }

    return { move: bestMove, score: bestScore };
  }

  private negamax(position: Position, depth: number, alpha: number, beta: number, ply: number): number {
    this.nodes++;
    if ((this.nodes & 1023) === 0 && performance.now() > this.deadline) throw new TimeoutError();

    if (ply > 0 && position.halfmove >= 100) return 0;

    const inCheck = isInCheck(position, position.turn);

    // Check extension: look one ply deeper on forcing lines, bounded to keep it safe.
    if (inCheck && ply < 40) depth++;

    if (depth <= 0) return this.quiesce(position, alpha, beta, 0);

    // Null-move pruning: if passing still fails high, the position is good enough to cut.
    if (!inCheck && depth >= 3 && ply > 0 && beta < MATE_BOUND && hasNonPawnMaterial(position, position.turn)) {
      const nullUndo = makeNullMove(position);
      const score = -this.negamax(position, depth - 3, -beta, -beta + 1, ply + 1);
      unmakeNullMove(position, nullUndo);
      if (score >= beta) return beta;
    }

    const moves = generateLegalMoves(position);
    if (moves.length === 0) return inCheck ? -MATE + ply : 0;

    this.orderMoves(moves, position, ply);
    let best = -INF;

    for (const move of moves) {
      const undo = makeMove(position, move);
      const score = -this.negamax(position, depth - 1, -beta, -alpha, ply + 1);
      unmakeMove(position, undo);

      if (score > best) best = score;
      if (score > alpha) alpha = score;

      if (alpha >= beta) {
        if (!undo.captured && !move.promotion) {
          const killers = this.killers[ply];
          if (!killers[0] || !sameMove(killers[0], move)) {
            killers[1] = killers[0];
            killers[0] = move;
          }
          const key = move.from * 64 + move.to;
          this.history.set(key, (this.history.get(key) ?? 0) + depth * depth);
        }
        break;
      }
    }

    return best;
  }

  private quiesce(position: Position, alpha: number, beta: number, qdepth: number): number {
    this.nodes++;
    if ((this.nodes & 1023) === 0 && performance.now() > this.deadline) throw new TimeoutError();

    const inCheck = isInCheck(position, position.turn);

    if (!inCheck) {
      const standPat = this.evalFor(position);
      if (standPat >= beta) return beta;
      if (standPat > alpha) alpha = standPat;
    }

    if (qdepth >= 8) return this.evalFor(position);

    const moves = inCheck ? generateLegalMoves(position) : generateMoves(position, true);
    if (inCheck && moves.length === 0) return -MATE + 50 + qdepth;
    moves.sort((a, b) => this.mvvLva(position, b) - this.mvvLva(position, a));

    let best = inCheck ? -INF : alpha;

    for (const move of moves) {
      const mover = position.turn;
      const undo = makeMove(position, move);
      if (!inCheck && isInCheck(position, mover)) {
        unmakeMove(position, undo);
        continue;
      }
      const score = -this.quiesce(position, -beta, -alpha, qdepth + 1);
      unmakeMove(position, undo);

      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (alpha >= beta) return beta;
    }

    return best;
  }

  private evalFor(position: Position): number {
    const score = evaluate(position);
    return position.turn === 'w' ? score : -score;
  }

  private mvvLva(position: Position, move: Move): number {
    const attacker = position.board[move.from];
    const victim = move.enPassant ? 'p' : position.board[move.to]?.type;
    let score = 0;
    if (victim) score += 10 * PIECE_VALUE[victim] - PIECE_VALUE[attacker?.type ?? 'p'];
    if (move.promotion) score += PIECE_VALUE[move.promotion] + 500;
    return score;
  }

  private orderMoves(moves: Move[], position: Position, ply: number, first?: Move): void {
    const scores = new Map<Move, number>();
    for (const move of moves) scores.set(move, this.moveScore(move, position, ply));
    moves.sort((a, b) => {
      if (first) {
        if (sameMove(a, first)) return -1;
        if (sameMove(b, first)) return 1;
      }
      return (scores.get(b) ?? 0) - (scores.get(a) ?? 0);
    });
  }

  private moveScore(move: Move, position: Position, ply: number): number {
    const attacker = position.board[move.from];
    const victim = move.enPassant ? 'p' : position.board[move.to]?.type;
    let score = 0;

    if (victim && attacker) score += 10_000 + PIECE_VALUE[victim] * 10 - PIECE_VALUE[attacker.type];
    if (move.promotion) score += 8_000 + PIECE_VALUE[move.promotion];

    const killers = this.killers[ply];
    if (killers) {
      if (killers[0] && sameMove(killers[0], move)) score += 5_000;
      else if (killers[1] && sameMove(killers[1], move)) score += 4_000;
    }

    if (!victim && !move.promotion) {
      score += Math.min(this.history.get(move.from * 64 + move.to) ?? 0, 1_000);
    }

    return score;
  }
}
