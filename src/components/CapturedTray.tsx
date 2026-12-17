import { StyleSheet, Text, View } from 'react-native';
import { PIECE_VALUE } from '../engine/eval';
import type { PieceType } from '../engine/types';
import { GLYPHS } from '../pieces';
import { colors } from '../theme';

interface CapturedTrayProps {
  capturedByWhite: PieceType[];
  capturedByBlack: PieceType[];
  whiteAdvantage: number;
}

function sortedByValue(pieces: PieceType[]): PieceType[] {
  return [...pieces].sort((a, b) => PIECE_VALUE[b] - PIECE_VALUE[a]);
}

export default function CapturedTray({
  capturedByWhite,
  capturedByBlack,
  whiteAdvantage,
}: CapturedTrayProps) {
  const byWhite = sortedByValue(capturedByWhite);
  const byBlack = sortedByValue(capturedByBlack);

  return (
    <View style={styles.row} accessibilityLabel="Captured pieces">
      <View style={styles.group}>
        <View style={[styles.dot, styles.whiteDot]} />
        {byWhite.map((type, index) => (
          <Text key={index} style={[styles.glyph, styles.whiteGlyph]}>
            {GLYPHS[type]}
          </Text>
        ))}
        {whiteAdvantage > 0 && <Text style={styles.score}>+{Math.round(whiteAdvantage / 100)}</Text>}
      </View>
      <View style={styles.group}>
        <View style={[styles.dot, styles.blackDot]} />
        {byBlack.map((type, index) => (
          <Text key={index} style={[styles.glyph, styles.blackGlyph]}>
            {GLYPHS[type]}
          </Text>
        ))}
        {whiteAdvantage < 0 && <Text style={styles.score}>+{Math.round(-whiteAdvantage / 100)}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 26,
    gap: 12,
  },
  group: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    flexShrink: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 5,
  },
  whiteDot: {
    backgroundColor: '#f2efe6',
  },
  blackDot: {
    backgroundColor: '#262b33',
    borderWidth: 1,
    borderColor: '#3a4250',
  },
  glyph: {
    fontSize: 17,
    lineHeight: 22,
  },
  whiteGlyph: {
    color: colors.whitePiece,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  blackGlyph: {
    color: colors.blackPiece,
  },
  score: {
    marginLeft: 4,
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
  },
});
