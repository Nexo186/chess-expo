export type Difficulty = 'easy' | 'medium' | 'hard';

export interface DifficultyConfig {
  label: string;
  depth: number;
  timeMs: number;
  blunderChance: number;
}

// Mobile-friendly budgets: shallower than the desktop build, since the search
// runs on the JS thread.
export const DIFFICULTY: Record<Difficulty, DifficultyConfig> = {
  easy: { label: 'Easy', depth: 2, timeMs: 200, blunderChance: 0.3 },
  medium: { label: 'Medium', depth: 3, timeMs: 500, blunderChance: 0.05 },
  hard: { label: 'Hard', depth: 4, timeMs: 1000, blunderChance: 0 },
};

export interface EngineInfo {
  depth: number;
  nodes: number;
  timeMs: number;
  evalLabel: string;
}

const MATE_THRESHOLD = 90_000;

export function formatScore(score: number, forWhite: boolean): string {
  const value = forWhite ? score : -score;
  if (value > MATE_THRESHOLD) return `#${Math.max(1, Math.ceil((100_000 - value) / 2))}`;
  if (value < -MATE_THRESHOLD) return `-#${Math.max(1, Math.ceil((100_000 + value) / 2))}`;
  const pawns = value / 100;
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(2)}`;
}
