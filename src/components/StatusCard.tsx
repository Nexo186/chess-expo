import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { EngineInfo } from '../config';
import type { Status } from '../engine/status';
import type { Color } from '../engine/types';
import { colors } from '../theme';

interface StatusCardProps {
  status: Status;
  turn: Color;
  thinking: boolean;
  playerColor: Color;
  engineInfo: EngineInfo | null;
  reviewing: boolean;
  ply: number;
  totalPly: number;
}

function colorName(color: Color): string {
  return color === 'w' ? 'White' : 'Black';
}

export default function StatusCard({
  status,
  turn,
  thinking,
  playerColor,
  engineInfo,
  reviewing,
  ply,
  totalPly,
}: StatusCardProps) {
  let title: string;
  let detail: string;

  if (status.over) {
    if (status.winner) {
      title = status.winner === playerColor ? 'You win' : 'Engine wins';
      detail = status.reason ?? 'Checkmate';
    } else {
      title = 'Draw';
      detail = status.reason ?? 'Drawn position';
    }
  } else if (reviewing) {
    title = 'Reviewing';
    detail = `Move ${ply} of ${totalPly} · ${colorName(turn)} to move${status.check ? ' · Check' : ''}`;
  } else {
    title = turn === playerColor ? 'Your move' : 'Engine thinking';
    detail = `${colorName(turn)} to move${status.check ? ' · Check!' : ''}`;
  }

  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <View style={styles.mainRow}>
        <View style={[styles.turnDot, turn === 'w' ? styles.whiteDot : styles.blackDot]} />
        <Text style={styles.title}>{title}</Text>
        {thinking && !status.over && !reviewing && (
          <ActivityIndicator size="small" color={colors.accent} style={styles.spinner} />
        )}
      </View>
      <Text style={styles.detail}>{detail}</Text>
      {engineInfo && (
        <View style={styles.engineRow}>
          <Text style={styles.engineEval}>{engineInfo.evalLabel}</Text>
          <Text style={styles.engineText}>depth {engineInfo.depth}</Text>
          <Text style={styles.engineText}>{(engineInfo.nodes / 1000).toFixed(1)}k nodes</Text>
          <Text style={styles.engineText}>{(engineInfo.timeMs / 1000).toFixed(2)}s</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panel,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  turnDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
  },
  whiteDot: {
    backgroundColor: '#f4f1e8',
  },
  blackDot: {
    backgroundColor: '#262b33',
    borderWidth: 1,
    borderColor: '#3a4250',
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  spinner: {
    marginLeft: 'auto',
  },
  detail: {
    marginTop: 5,
    color: colors.muted,
    fontSize: 13,
  },
  engineRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  engineEval: {
    color: '#9dc0ff',
    fontWeight: '700',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  engineText: {
    color: colors.muted,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
});
