import { Pressable, StyleSheet, Text, View } from 'react-native';
import { squareName } from '../engine/board';
import type { Move, Position } from '../engine/types';
import { GLYPHS, PIECE_NAMES } from '../pieces';
import { colors } from '../theme';

interface BoardProps {
  position: Position;
  flipped: boolean;
  selected: number | null;
  targets: Map<number, Move[]>;
  lastMove: Move | null;
  hintMove: Move | null;
  checkSquare: number | null;
  interactive: boolean;
  onSquarePress: (sq: number) => void;
  size: number;
}

export default function Board({
  position,
  flipped,
  selected,
  targets,
  lastMove,
  hintMove,
  checkSquare,
  interactive,
  onSquarePress,
  size,
}: BoardProps) {
  const squareSize = size / 8;
  const squares = [];

  for (let i = 0; i < 64; i++) {
    const sq = flipped ? 63 - i : i;
    const row = sq >> 3;
    const file = sq & 7;
    const light = (row + file) % 2 === 0;
    const piece = position.board[sq];
    const destination = targets.get(sq);
    const isCapture =
      !!destination && (position.board[sq] !== null || destination.some(move => move.enPassant));
    const isSelected = sq === selected;
    const isLast = !!lastMove && (sq === lastMove.from || sq === lastMove.to);
    const isCheck = sq === checkSquare;
    const isSuggestFrom = !!hintMove && sq === hintMove.from;
    const isSuggestTo = !!hintMove && sq === hintMove.to;

    const label = [
      squareName(sq),
      piece ? `${piece.color === 'w' ? 'white' : 'black'} ${PIECE_NAMES[piece.type]}` : null,
      destination ? 'legal move' : null,
    ]
      .filter(Boolean)
      .join(', ');

    squares.push(
      <Pressable
        key={sq}
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={!interactive}
        onPress={() => onSquarePress(sq)}
        style={({ pressed }) => [
          styles.square,
          {
            width: squareSize,
            height: squareSize,
            backgroundColor: light ? colors.boardLight : colors.boardDark,
          },
          pressed && interactive ? styles.pressed : null,
        ]}
      >
        {isLast && <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.last]} />}
        {isSelected && <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.selected]} />}
        {isCheck && <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.check]} />}
        {destination && (
          <View pointerEvents="none" style={styles.hintLayer}>
            {isCapture ? (
              <View
                style={[
                  styles.captureRing,
                  {
                    width: squareSize * 0.78,
                    height: squareSize * 0.78,
                    borderRadius: squareSize * 0.39,
                    borderWidth: Math.max(3, squareSize * 0.06),
                  },
                ]}
              />
            ) : (
              <View
                style={[
                  styles.hintDot,
                  {
                    width: squareSize * 0.3,
                    height: squareSize * 0.3,
                    borderRadius: squareSize * 0.15,
                  },
                ]}
              />
            )}
          </View>
        )}
        {(isSuggestFrom || isSuggestTo) && (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.suggest]} />
        )}
        {piece && (
          <Text
            allowFontScaling={false}
            style={[
              styles.piece,
              { fontSize: squareSize * 0.72, lineHeight: squareSize },
              piece.color === 'w' ? styles.whitePiece : styles.blackPiece,
            ]}
          >
            {GLYPHS[piece.type]}
          </Text>
        )}
      </Pressable>,
    );
  }

  return (
    <View style={[styles.board, { width: size, height: size }]} accessibilityLabel="Chess board">
      {squares}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderRadius: 10,
    overflow: 'hidden',
  },
  square: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
  piece: {
    includeFontPadding: false,
    textAlign: 'center',
  },
  whitePiece: {
    color: colors.whitePiece,
    textShadowColor: 'rgba(20, 24, 18, 0.55)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 2,
  },
  blackPiece: {
    color: colors.blackPiece,
    textShadowColor: 'rgba(255, 255, 255, 0.18)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  last: {
    backgroundColor: colors.lastMove,
  },
  selected: {
    backgroundColor: colors.selected,
  },
  check: {
    backgroundColor: colors.danger,
  },
  hintLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintDot: {
    backgroundColor: colors.hint,
  },
  captureRing: {
    borderColor: colors.captureRing,
    backgroundColor: 'transparent',
  },
  suggest: {
    borderWidth: 3,
    borderColor: colors.suggest,
    borderRadius: 2,
  },
});
