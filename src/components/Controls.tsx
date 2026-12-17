import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DIFFICULTY } from '../config';
import type { Difficulty } from '../config';
import type { Color } from '../engine/types';
import { colors } from '../theme';

const LEVELS: Difficulty[] = ['easy', 'medium', 'hard'];

interface ControlsProps {
  difficulty: Difficulty;
  onDifficulty: (difficulty: Difficulty) => void;
  playerColor: Color;
  onPlayerColor: (color: Color) => void;
  onNewGame: () => void;
  onUndo: () => void;
  onFlip: () => void;
  onHint: () => void;
  canUndo: boolean;
  hintDisabled: boolean;
}

function ActionButton({
  label,
  onPress,
  disabled,
  primary,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        primary && styles.primaryButton,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text style={[styles.buttonText, primary && styles.primaryText]}>{label}</Text>
    </Pressable>
  );
}

function Segmented({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View style={styles.seg}>
      {options.map(option => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            style={[styles.segButton, active && styles.segButtonActive]}
          >
            <Text style={[styles.segText, active && styles.segTextActive]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Controls({
  difficulty,
  onDifficulty,
  playerColor,
  onPlayerColor,
  onNewGame,
  onUndo,
  onFlip,
  onHint,
  canUndo,
  hintDisabled,
}: ControlsProps) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.label}>Difficulty</Text>
        <Segmented
          options={LEVELS.map(level => ({ value: level, label: DIFFICULTY[level].label }))}
          value={difficulty}
          onChange={value => onDifficulty(value as Difficulty)}
        />
      </View>

      <View style={styles.row}>
        <Text style={styles.label}>Play as</Text>
        <Segmented
          options={[
            { value: 'w', label: 'White' },
            { value: 'b', label: 'Black' },
          ]}
          value={playerColor}
          onChange={value => onPlayerColor(value as Color)}
        />
      </View>

      <View style={styles.buttonRow}>
        <ActionButton label="New game" onPress={onNewGame} primary />
        <ActionButton label="Undo" onPress={onUndo} disabled={!canUndo} />
      </View>
      <View style={styles.buttonRow}>
        <ActionButton label="Hint" onPress={onHint} disabled={hintDisabled} />
        <ActionButton label="Flip" onPress={onFlip} />
      </View>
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
    gap: 11,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  label: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  seg: {
    flexDirection: 'row',
    gap: 3,
    padding: 3,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#10141b',
  },
  segButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  segButtonActive: {
    backgroundColor: '#2a3549',
  },
  segText: {
    color: colors.muted,
    fontSize: 12.5,
    fontWeight: '600',
  },
  segTextActive: {
    color: '#fff',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#1a2130',
  },
  primaryButton: {
    backgroundColor: '#3f68c8',
    borderColor: '#5f8bf0',
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.8,
  },
  buttonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  primaryText: {
    color: '#fff',
  },
});
