import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { colors, spacing, radii, shadows } from '../utils/theme';
import { formatMs } from '../utils/formatTime';
import { Countdown } from '../hooks/useCountdowns';
import { useBlinkLoop } from '../hooks/useBlinkLoop';
import { t } from '../i18n';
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
  onAcknowledge: () => void;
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
  onAcknowledge,
  onRemove,
  onResetCounter,
}: Props) {
  const { status, totalMs, remainingMs, label, savedTimerId, alerting } = countdown;
  const isFinished = status === 'finished';
  const progress = isFinished ? 1 : totalMs > 0 ? 1 - remainingMs / totalMs : 0;
  const showCounter = showStartCount && savedTimerId !== null && startCount > 0;
  const blink = useBlinkLoop(isFinished && alerting);

  return (
    <View style={[styles.card, isFinished && styles.cardFinished]}>
      <TouchableOpacity
        onPress={onAcknowledge}
        disabled={!(isFinished && alerting)}
        activeOpacity={0.7}
      >
        <Animated.View style={{ opacity: blink }}>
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
        </Animated.View>
      </TouchableOpacity>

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
              <Text style={styles.btnPrimaryText}>{t.start}</Text>
            </TouchableOpacity>
          )}
          {status === 'running' && (
            <TouchableOpacity style={styles.btnSecondary} onPress={onPause}>
              <Text style={styles.btnSecondaryText}>{t.pause}</Text>
            </TouchableOpacity>
          )}
          {status === 'paused' && (
            <>
              <TouchableOpacity style={styles.btnSecondary} onPress={onReset}>
                <Text style={styles.btnSecondaryText}>{t.reset}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnPrimary} onPress={onResume}>
                <Text style={styles.btnPrimaryText}>{t.resume}</Text>
              </TouchableOpacity>
            </>
          )}
          {isFinished && (
            <>
              <TouchableOpacity style={styles.btnSecondary} onPress={onReset}>
                <Text style={styles.btnSecondaryText}>{t.reset}</Text>
              </TouchableOpacity>
              {!alerting && (
                <TouchableOpacity style={styles.btnPrimary} onPress={onRestart}>
                  <Text style={styles.btnPrimaryText}>{t.restart}</Text>
                </TouchableOpacity>
              )}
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
    color: colors.secondaryLight,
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
