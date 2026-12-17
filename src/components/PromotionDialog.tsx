import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Color, PieceType } from '../engine/types';
import { GLYPHS, PIECE_NAMES } from '../pieces';
import { colors } from '../theme';

const OPTIONS: PieceType[] = ['q', 'r', 'b', 'n'];

interface PromotionDialogProps {
  color: Color;
  onChoose: (type: PieceType) => void;
  onCancel: () => void;
}

export default function PromotionDialog({ color, onChoose, onCancel }: PromotionDialogProps) {
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onCancel}>
      <View style={styles.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} />
        <View style={styles.card} accessibilityRole="alert">
          <Text style={styles.title}>Promote pawn</Text>
          <View style={styles.options}>
            {OPTIONS.map(type => (
              <Pressable
                key={type}
                accessibilityRole="button"
                accessibilityLabel={`Promote to ${PIECE_NAMES[type]}`}
                onPress={() => onChoose(type)}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}
              >
                <Text style={[styles.glyph, color === 'w' ? styles.white : styles.black]}>
                  {GLYPHS[type]}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(5, 8, 12, 0.65)',
  },
  card: {
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panelAlt,
  },
  title: {
    marginBottom: 12,
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  options: {
    flexDirection: 'row',
    gap: 8,
  },
  option: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#12161d',
  },
  pressed: {
    opacity: 0.75,
  },
  glyph: {
    fontSize: 36,
    lineHeight: 42,
  },
  white: {
    color: colors.whitePiece,
  },
  black: {
    color: colors.blackPiece,
  },
});
