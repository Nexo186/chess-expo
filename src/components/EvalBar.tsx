import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';

interface EvalBarProps {
  /** Static evaluation in centipawns, from White's point of view. */
  evalCp: number;
  flipped: boolean;
  height: number;
}

const CLAMP = 1500;

export default function EvalBar({ evalCp, flipped, height }: EvalBarProps) {
  const clamped = Math.max(-CLAMP, Math.min(CLAMP, evalCp));
  const whiteShare = 100 / (1 + Math.exp(-clamped / 350));
  const bottomColor = flipped ? 'w' : 'b';
  const topColor = bottomColor === 'w' ? 'b' : 'w';
  const bottomShare = bottomColor === 'w' ? whiteShare : 100 - whiteShare;
  const bottomHeight = Math.round((height * bottomShare) / 100);
  const topHeight = height - bottomHeight;

  return (
    <View
      style={[styles.bar, { height }]}
      accessibilityLabel={`Static evaluation ${(evalCp / 100).toFixed(2)}`}
    >
      <View style={{ height: topHeight, backgroundColor: topColor === 'w' ? '#e8e3d5' : '#252b35' }} />
      <View
        style={{ height: bottomHeight, backgroundColor: bottomColor === 'w' ? '#e8e3d5' : '#252b35' }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: 10,
    borderRadius: 5,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.45)',
    backgroundColor: colors.bg,
  },
});
