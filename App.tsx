import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import Board from './src/components/Board';
import CapturedTray from './src/components/CapturedTray';
import Controls from './src/components/Controls';
import EvalBar from './src/components/EvalBar';
import MoveList from './src/components/MoveList';
import PromotionDialog from './src/components/PromotionDialog';
import StatusCard from './src/components/StatusCard';
import { DIFFICULTY, formatScore } from './src/config';
import type { Difficulty, EngineInfo } from './src/config';
import { clonePosition, findKing, generateLegalMoves, isInCheck, makeMove } from './src/engine/board';
import { evaluate, PIECE_VALUE } from './src/engine/eval';
import { search } from './src/engine/search';
import { getStatus } from './src/engine/status';
import type { Color, Move, PieceType, Position } from './src/engine/types';
import { applyMove, buildPGN, newGame } from './src/game';
import type { Game } from './src/game';
import { APP_VERSION, colors } from './src/theme';

type HapticKind = 'move' | 'capture' | 'check' | 'end';

function haptic(kind: HapticKind) {
  if (Platform.OS === 'web') return;
  const run =
    kind === 'end'
      ? () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : kind === 'check'
        ? () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
        : () =>
            Haptics.impactAsync(
              kind === 'capture'
                ? Haptics.ImpactFeedbackStyle.Medium
                : Haptics.ImpactFeedbackStyle.Light,
            );
  void run().catch(() => {
    // Haptics are unavailable on some devices; ignore.
  });
}

function ChessApp() {
  const { width } = useWindowDimensions();
  const [playerColor, setPlayerColor] = useState<Color>('w');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [flipped, setFlipped] = useState(false);
  const [game, setGame] = useState<Game>(newGame);
  const [selected, setSelected] = useState<number | null>(null);
  const [promotion, setPromotion] = useState<{ from: number; to: number } | null>(null);
  const [thinking, setThinking] = useState(false);
  const [engineInfo, setEngineInfo] = useState<EngineInfo | null>(null);
  const [viewPly, setViewPly] = useState<number | null>(null);
  const [hint, setHint] = useState<Move | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const gameRef = useRef(game);
  const shareTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    gameRef.current = game;
  }, [game]);

  useEffect(
    () => () => {
      if (shareTimer.current) clearTimeout(shareTimer.current);
    },
    [],
  );

  const lastPly = game.positions.length - 1;
  const ply = viewPly === null ? lastPly : Math.min(viewPly, lastPly);
  const position = game.positions[ply];
  const livePosition = game.positions[lastPly];
  const reviewing = ply !== lastPly;

  const legalMoves = useMemo(() => generateLegalMoves(position), [position]);
  const status = useMemo(
    () => getStatus(position, game.positions.slice(0, ply + 1), legalMoves),
    [position, game.positions, ply, legalMoves],
  );
  const liveLegalMoves = useMemo(
    () => (reviewing ? generateLegalMoves(livePosition) : legalMoves),
    [reviewing, livePosition, legalMoves],
  );
  const liveStatus = useMemo(
    () => (reviewing ? getStatus(livePosition, game.positions, liveLegalMoves) : status),
    [reviewing, livePosition, game.positions, liveLegalMoves, status],
  );

  const lastMove = ply > 0 ? game.moves[ply - 1] : null;
  const checkSquare = status.check ? findKing(position.board, position.turn) : null;
  const playerTurn = !reviewing && !liveStatus.over && livePosition.turn === playerColor;
  const staticEval = useMemo(() => evaluate(position), [position]);

  const boardSize = useMemo(() => {
    const available = Math.min(width - 32, 520) - 18;
    return Math.max(240, Math.floor(available / 8) * 8);
  }, [width]);

  const captured = useMemo(() => {
    const byWhite: PieceType[] = [];
    const byBlack: PieceType[] = [];
    let whiteValue = 0;
    let blackValue = 0;

    for (let i = 0; i < ply; i++) {
      const before = game.positions[i];
      const move = game.moves[i];
      if (move.castle) continue;
      const piece = move.enPassant
        ? before.board[move.to + (before.turn === 'w' ? 8 : -8)]
        : before.board[move.to];
      if (!piece) continue;
      if (before.turn === 'w') {
        byWhite.push(piece.type);
        whiteValue += PIECE_VALUE[piece.type];
      } else {
        byBlack.push(piece.type);
        blackValue += PIECE_VALUE[piece.type];
      }
    }

    return { byWhite, byBlack, advantage: whiteValue - blackValue };
  }, [game, ply]);

  const note = useCallback((message: string) => {
    setShareNote(message);
    if (shareTimer.current) clearTimeout(shareTimer.current);
    shareTimer.current = setTimeout(() => setShareNote(null), 2500);
  }, []);

  const announceMove = useCallback((before: Position, move: Move) => {
    const next = clonePosition(before);
    makeMove(next, move);
    const check = isInCheck(next, next.turn);
    const replies = generateLegalMoves(next);
    const capture = !!move.enPassant || before.board[move.to] !== null;
    haptic(replies.length === 0 ? 'end' : check ? 'check' : capture ? 'capture' : 'move');
  }, []);

  // Engine turn: wait one tick so the player's move paints before the search blocks the JS thread.
  useEffect(() => {
    if (liveStatus.over || livePosition.turn === playerColor) return;
    setThinking(true);
    const config = DIFFICULTY[difficulty];
    const timer = setTimeout(() => {
      const result = search(livePosition, config.depth, config.timeMs);
      let move = result.move;
      if (move && config.blunderChance > 0 && Math.random() < config.blunderChance) {
        const legal = generateLegalMoves(livePosition);
        if (legal.length > 0) move = legal[Math.floor(Math.random() * legal.length)];
      }
      setThinking(false);
      if (!move) return;
      const chosen = move;

      const engineColor: Color = playerColor === 'w' ? 'b' : 'w';
      setEngineInfo({
        depth: result.depth,
        nodes: result.nodes,
        timeMs: result.timeMs,
        evalLabel: formatScore(result.score, engineColor === 'w'),
      });
      announceMove(livePosition, chosen);
      setGame(current => {
        const latest = current.positions[current.positions.length - 1];
        const legal = generateLegalMoves(latest);
        const match = legal.find(
          candidate =>
            candidate.from === chosen.from &&
            candidate.to === chosen.to &&
            candidate.promotion === chosen.promotion,
        );
        return match ? applyMove(current, match) : current;
      });
    }, 200);

    return () => clearTimeout(timer);
  }, [livePosition, liveStatus.over, playerColor, difficulty, announceMove]);

  const commit = useCallback(
    (move: Move) => {
      const before = gameRef.current.positions[gameRef.current.positions.length - 1];
      announceMove(before, move);
      setGame(current => applyMove(current, move));
      setSelected(null);
      setPromotion(null);
      setHint(null);
    },
    [announceMove],
  );

  const startNewGame = useCallback((color: Color) => {
    setThinking(false);
    setEngineInfo(null);
    setSelected(null);
    setPromotion(null);
    setHint(null);
    setViewPly(null);
    setGame(newGame());
    setPlayerColor(color);
    setFlipped(color === 'b');
  }, []);

  const changePlayerColor = useCallback(
    (color: Color) => {
      if (color !== playerColor) startNewGame(color);
    },
    [playerColor, startNewGame],
  );

  const undo = useCallback(() => {
    setThinking(false);
    setEngineInfo(null);
    setSelected(null);
    setPromotion(null);
    setHint(null);
    setViewPly(null);
    setGame(current => {
      if (current.moves.length === 0) return current;
      const latest = current.positions[current.positions.length - 1];
      const drop = latest.turn === playerColor && current.moves.length >= 2 ? 2 : 1;
      return {
        positions: current.positions.slice(0, -drop),
        moves: current.moves.slice(0, -drop),
        sans: current.sans.slice(0, -drop),
      };
    });
  }, [playerColor]);

  const goToPly = useCallback((target: number) => {
    const last = gameRef.current.positions.length - 1;
    const clamped = Math.max(0, Math.min(target, last));
    setViewPly(clamped === last ? null : clamped);
    setSelected(null);
    setHint(null);
  }, []);

  const requestHint = useCallback(() => {
    if (!playerTurn || thinking) return;
    const result = search(livePosition, DIFFICULTY[difficulty].depth + 1, 500);
    if (result.move) setHint(result.move);
  }, [playerTurn, thinking, livePosition, difficulty]);

  const onSquarePress = useCallback(
    (sq: number) => {
      if (!playerTurn) return;
      const piece = position.board[sq];

      if (selected !== null && selected !== sq) {
        const candidates = legalMoves.filter(move => move.from === selected && move.to === sq);
        if (candidates.length > 0) {
          if (candidates[0].promotion) setPromotion({ from: selected, to: sq });
          else commit(candidates[0]);
          return;
        }
      }

      if (piece && piece.color === playerColor) {
        setSelected(current => (current === sq ? null : sq));
      } else {
        setSelected(null);
      }
    },
    [playerTurn, position, selected, legalMoves, playerColor, commit],
  );

  const choosePromotion = useCallback(
    (type: PieceType) => {
      if (!promotion) return;
      const move = legalMoves.find(
        candidate =>
          candidate.from === promotion.from &&
          candidate.to === promotion.to &&
          candidate.promotion === type,
      );
      if (move) commit(move);
      else setPromotion(null);
    },
    [promotion, legalMoves, commit],
  );

  const targets = useMemo(() => {
    const map = new Map<number, Move[]>();
    if (selected === null) return map;
    for (const move of legalMoves) {
      if (move.from !== selected) continue;
      const existing = map.get(move.to);
      if (existing) existing.push(move);
      else map.set(move.to, [move]);
    }
    return map;
  }, [selected, legalMoves]);

  const sharePGN = useCallback(async () => {
    if (game.moves.length === 0) return;
    const result = liveStatus.over
      ? liveStatus.winner
        ? liveStatus.winner === 'w'
          ? '1-0'
          : '0-1'
        : '1/2-1/2'
      : '*';
    const engineName = `Engine (${DIFFICULTY[difficulty].label})`;
    const pgn = buildPGN(game, {
      result,
      white: playerColor === 'w' ? 'Player' : engineName,
      black: playerColor === 'b' ? 'Player' : engineName,
    });

    try {
      if (Platform.OS === 'web') {
        const clipboard = (
          globalThis as {
            navigator?: { clipboard?: { writeText: (text: string) => Promise<void> } };
          }
        ).navigator?.clipboard;
        if (!clipboard) throw new Error('clipboard unavailable');
        await clipboard.writeText(pgn);
        note('PGN copied to clipboard');
      } else {
        await Share.share({ message: pgn, title: 'Chess game' });
        note('PGN shared');
      }
    } catch {
      note('Could not share the PGN');
    }
  }, [game, liveStatus, difficulty, playerColor, note]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={styles.logo}>
              <Text style={styles.logoGlyph}>♞</Text>
            </View>
            <View style={styles.brandText}>
              <View style={styles.titleRow}>
                <Text style={styles.title}>Chess</Text>
                <Text style={styles.version}>v{APP_VERSION}</Text>
              </View>
              <Text style={styles.subtitle}>Expo · React Native · TypeScript</Text>
            </View>
          </View>

          <StatusCard
            status={status}
            turn={position.turn}
            thinking={thinking}
            playerColor={playerColor}
            engineInfo={engineInfo}
            reviewing={reviewing}
            ply={ply}
            totalPly={lastPly}
          />

          <View style={styles.boardRow}>
            <EvalBar evalCp={staticEval} flipped={flipped} height={boardSize} />
            <Board
              position={position}
              flipped={flipped}
              selected={selected}
              targets={targets}
              lastMove={lastMove}
              hintMove={reviewing ? null : hint}
              checkSquare={checkSquare}
              interactive={playerTurn}
              onSquarePress={onSquarePress}
              size={boardSize}
            />
          </View>

          <CapturedTray
            capturedByWhite={captured.byWhite}
            capturedByBlack={captured.byBlack}
            whiteAdvantage={captured.advantage}
          />

          <Controls
            difficulty={difficulty}
            onDifficulty={setDifficulty}
            playerColor={playerColor}
            onPlayerColor={changePlayerColor}
            onNewGame={() => startNewGame(playerColor)}
            onUndo={undo}
            onFlip={() => setFlipped(value => !value)}
            onHint={requestHint}
            canUndo={game.moves.length > 0}
            hintDisabled={!playerTurn || thinking}
          />

          <MoveList
            sans={game.sans}
            ply={ply}
            onSelectPly={goToPly}
            onShare={sharePGN}
            canShare={game.moves.length > 0}
            shareNote={shareNote}
          />
        </View>
      </ScrollView>

      {promotion && (
        <PromotionDialog
          color={playerColor}
          onChoose={choosePromotion}
          onCancel={() => setPromotion(null)}
        />
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ChessApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 28,
  },
  container: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  logo: {
    width: 46,
    height: 46,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.panelAlt,
    borderWidth: 1,
    borderColor: '#33425a',
  },
  logoGlyph: {
    fontSize: 27,
    lineHeight: 32,
    color: '#f4efe2',
  },
  brandText: {
    flexShrink: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  title: {
    color: colors.text,
    fontSize: 21,
    fontWeight: '800',
  },
  version: {
    color: '#9dc0ff',
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'rgba(110, 160, 255, 0.10)',
    overflow: 'hidden',
  },
  subtitle: {
    marginTop: 2,
    color: colors.muted,
    fontSize: 12.5,
  },
  boardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
