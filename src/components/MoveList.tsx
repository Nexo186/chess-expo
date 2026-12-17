import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { colors } from '../theme';

interface MoveListProps {
  sans: string[];
  /** Currently viewed ply (0 = starting position). */
  ply: number;
  onSelectPly: (ply: number) => void;
  onShare: () => void;
  canShare: boolean;
  shareNote: string | null;
}

export default function MoveList({ sans, ply, onSelectPly, onShare, canShare, shareNote }: MoveListProps) {
  const scroller = useRef<ScrollViewInstance | null>(null);

  useEffect(() => {
    if (sans.length > 0) scroller.current?.scrollToEnd({ animated: true });
  }, [sans.length]);

  const tokens = [];
  for (let i = 0; i < sans.length; i += 2) {
    const number = i / 2 + 1;
    tokens.push(
      <Text key={`n${i}`} style={styles.number}>
        {number}.
      </Text>,
    );
    tokens.push(
      <Pressable key={`w${i}`} onPress={() => onSelectPly(i + 1)}>
        <Text style={[styles.san, ply === i + 1 && styles.current]}>{sans[i]}</Text>
      </Pressable>,
    );
    if (sans[i + 1]) {
      tokens.push(
        <Pressable key={`b${i}`} onPress={() => onSelectPly(i + 2)}>
          <Text style={[styles.san, ply === i + 2 && styles.current]}>{sans[i + 1]}</Text>
        </Pressable>,
      );
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>Moves</Text>
        <View style={styles.headerActions}>
          {ply < sans.length && (
            <Pressable onPress={() => onSelectPly(sans.length)} style={styles.liveButton}>
              <Text style={styles.liveText}>Back to live</Text>
            </Pressable>
          )}
          <Pressable
            onPress={onShare}
            disabled={!canShare}
            style={({ pressed }) => [
              styles.shareButton,
              !canShare && styles.disabled,
              pressed && canShare && styles.pressed,
            ]}
          >
            <Text style={styles.shareText}>Share PGN</Text>
          </Pressable>
        </View>
      </View>

      {shareNote && <Text style={styles.shareNote}>{shareNote}</Text>}

      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tokens}
      >
        {sans.length === 0 ? <Text style={styles.empty}>No moves yet.</Text> : tokens}
      </ScrollView>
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  label: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  liveButton: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(91, 210, 139, 0.35)',
  },
  liveText: {
    color: '#9fe0b8',
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  shareButton: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  shareText: {
    color: colors.muted,
    fontSize: 10.5,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.7,
  },
  shareNote: {
    color: '#9fe0b8',
    fontSize: 11.5,
    marginBottom: 6,
  },
  tokens: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 8,
    minHeight: 30,
  },
  number: {
    color: colors.muted,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  san: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  current: {
    backgroundColor: colors.accentSoft,
    color: '#bcd4ff',
  },
  empty: {
    color: colors.muted,
    fontSize: 13,
  },
});
