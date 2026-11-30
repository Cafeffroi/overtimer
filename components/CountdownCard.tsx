import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, spacing, radii, shadows } from '../utils/theme';
import { formatMs } from '../utils/formatTime';
import { Countdown } from '../hooks/useCountdowns';
import { CircularProgress } from './CircularProgress';

interface Props {
  countdown: Countdown;
  startCount: number;
  showStartCount: boolean;
  onStart: () => void;
  onResume: () => void;
  onPause: () => void;
  onReset: () => void;
  onRestart: () => void;
  onRemove: () => void;
  onResetCounter: () => void;
}

export function CountdownCard({
  countdown,
  startCount,
  showStartCount,
  onStart,
  onResume,
  onPause,
  onReset,
  onRestart,
  onRemove,
  onResetCounter,
}: Props) {
  const { status, totalMs, remainingMs, label, savedTimerId } = countdown;
  const isFinished = status === 'finished';
  const progress = isFinished ? 1 : totalMs > 0 ? 1 - remainingMs / totalMs : 0;
  const showCounter = showStartCount && savedTimerId !== null && startCount > 0;

  return (
    <View style={[styles.card, isFinished && styles.cardFinished]}>
      <CircularProgress
        size={84}
        strokeWidth={5}
        progress={progress}
        color={isFinished ? colors.ringComplete : colors.ringActive}
      >
        <Text style={[styles.time, isFinished && styles.timeFinished]}>
          {formatMs(remainingMs)}
        </Text>
      </CircularProgress>

      <View style={styles.info}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        <View style={styles.counterRow}>
          {showCounter && (
            <View style={styles.counterBadge}>
              <Text style={styles.counterText}>×{startCount}</Text>
              <TouchableOpacity
                onPress={onResetCounter}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.counterReset}>↺</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
        <View style={styles.controls}>
          {status === 'idle' && (
            <TouchableOpacity style={styles.btnPrimary} onPress={onStart}>
              <Text style={styles.btnPrimaryText}>Start</Text>
            </TouchableOpacity>
          )}
          {status === 'running' && (
            <TouchableOpacity style={styles.btnSecondary} onPress={onPause}>
              <Text style={styles.btnSecondaryText}>Pause</Text>
            </TouchableOpacity>
          )}
          {status === 'paused' && (
            <>
              <TouchableOpacity style={styles.btnSecondary} onPress={onReset}>
                <Text style={styles.btnSecondaryText}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnPrimary} onPress={onResume}>
                <Text style={styles.btnPrimaryText}>Resume</Text>
              </TouchableOpacity>
            </>
          )}
          {isFinished && (
            <>
              <TouchableOpacity style={styles.btnSecondary} onPress={onReset}>
                <Text style={styles.btnSecondaryText}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnPrimary} onPress={onRestart}>
                <Text style={styles.btnPrimaryText}>Restart</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      <TouchableOpacity
        style={styles.removeBtn}
        onPress={onRemove}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Text style={styles.removeText}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.bgCard,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.surface,
    padding: spacing.sm + 4,
    ...shadows.card,
  },
  cardFinished: {
    borderColor: colors.success,
  },
  time: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '300',
    fontVariant: ['tabular-nums'],
  },
  timeFinished: {
    color: colors.success,
  },
  info: {
    flex: 1,
    gap: spacing.xs,
  },
  label: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  counterRow: {
    height: 22,
    justifyContent: 'center',
  },
  counterBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  counterText: {
    color: colors.secondary,
    fontSize: 13,
    fontWeight: '700',
  },
  counterReset: {
    color: colors.textDim,
    fontSize: 16,
  },
  controls: {
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: 34,
  },
  btnPrimary: {
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: radii.full,
  },
  btnPrimaryText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  btnSecondary: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: radii.full,
  },
  btnSecondaryText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  removeBtn: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.danger + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 13,
  },
});
