// components/CountdownTimer.tsx
import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Platform,
  Alert,
  Vibration,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { colors, spacing, radii, shadows } from '../utils/theme';
import { durationLabel } from '../utils/formatTime';
import { useCountdowns, Countdown } from '../hooks/useCountdowns';
import { MIN_BUBBLE_OPACITY, useTimerStore, SavedTimer } from '../store/timerStore';
import { CountdownCard } from './CountdownCard';
import { TimerForm } from './TimerForm';
import { SavedTimersList } from './SavedTimersList';
import { FloatingWidget } from './FloatingWidget';
import { QuickTimePicker } from './QuickTimePicker';
import { useSystemOverlay } from '../hooks/useSystemOverlay';
import { t } from '../i18n';
// import * as Haptics from 'expo-haptics'; // Uncomment after install
// import { useKeepAwake } from 'expo-keep-awake'; // Uncomment after install

export const MAX_ACTIVE_TIMERS = 4;
const SHOW_QUICK_START = false;
const VIBRATION_PATTERN = [0, 800, 600];

const webActiveThumb = (color: string): object =>
  Platform.OS === 'web' ? { activeThumbColor: color } : {};

const notify = (title: string, message: string) => {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
};

export function CountdownTimer() {
  const [formVisible, setFormVisible] = useState(false);

  const bubbleOpacity = useTimerStore((s) => s.bubbleOpacity);
  const setBubbleOpacity = useTimerStore((s) => s.setBubbleOpacity);
  const showStartCount = useTimerStore((s) => s.showStartCount);
  const toggleShowStartCount = useTimerStore((s) => s.toggleShowStartCount);
  const vibrateOnFinish = useTimerStore((s) => s.vibrateOnFinish);
  const toggleVibrateOnFinish = useTimerStore((s) => s.toggleVibrateOnFinish);
  const addTimer = useTimerStore((s) => s.addTimer);
  const incrementStartCount = useTimerStore((s) => s.incrementStartCount);
  const resetStartCount = useTimerStore((s) => s.resetStartCount);
  const savedTimers = useTimerStore((s) => s.savedTimers);

  const onFinish = useCallback((_c: Countdown) => {
    // Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const {
    countdowns,
    add,
    start,
    pause,
    reset,
    rewind,
    restart,
    acknowledge,
    applyExternal,
    remove,
    setFloatVisible,
  } = useCountdowns({ onFinish, alertOnFinish: vibrateOnFinish });
  // useKeepAwake();

  const startCountOf = useCallback(
    (c: Countdown) => savedTimers.find((t) => t.id === c.savedTimerId)?.startCount ?? 0,
    [savedTimers],
  );

  const { overlaySupported, floatOverApps, toggleFloatOverApps } = useSystemOverlay({
    countdowns,
    applyExternal,
    onExternalRestart: (c) => {
      if (c.savedTimerId) incrementStartCount(c.savedTimerId);
    },
    onExternalResetCounter: (c) => {
      if (c.savedTimerId) resetStartCount(c.savedTimerId);
    },
    startCountOf,
  });

  const anyAlerting = countdowns.some((c) => c.alerting);

  useEffect(() => {
    if (!anyAlerting) return;
    Vibration.vibrate(VIBRATION_PATTERN, true);
    return () => Vibration.cancel();
  }, [anyAlerting]);

  const handleToggleVibrate = () => {
    if (vibrateOnFinish) {
      countdowns.filter((c) => c.alerting).forEach((c) => acknowledge(c.key));
    }
    toggleVibrateOnFinish();
  };

  const canAdd = countdowns.length < MAX_ACTIVE_TIMERS;
  const openSavedIds = countdowns
    .map((c) => c.savedTimerId)
    .filter((id): id is string => id !== null);

  const notifyLimit = () =>
    notify(t.limitTitle, t.limitMessage(MAX_ACTIVE_TIMERS));

  const handleSelectTimer = (timer: SavedTimer) => {
    if (openSavedIds.includes(timer.id)) return;
    if (!canAdd) return notifyLimit();
    add({ savedTimerId: timer.id, label: timer.title, durationMs: timer.durationMs });
  };

  const handleStart = (c: Countdown) => {
    start(c.key);
    if (c.savedTimerId) incrementStartCount(c.savedTimerId);
  };

  const handleRestart = (c: Countdown) => {
    restart(c.key);
    if (c.savedTimerId) incrementStartCount(c.savedTimerId);
  };

  const handleResetCounter = (c: Countdown) => {
    if (c.savedTimerId) resetStartCount(c.savedTimerId);
  };

  const handleRemove = (c: Countdown) => {
    remove(c.key);
    handleResetCounter(c);
  };

  const handleSaveNew = (title: string, durationMs: number) => {
    const id = addTimer(title, durationMs);
    if (canAdd) add({ savedTimerId: id, label: title, durationMs });
  };

  const handleQuickStart = (durationMs: number) => {
    if (!canAdd) return notifyLimit();
    add({ savedTimerId: null, label: t.quickLabel(durationLabel(durationMs)), durationMs, autoStart: true });
  };

  return (
    <View style={styles.container}>
      {countdowns.length > 0 && (
        <View style={styles.activeList}>
          {countdowns.map((c) => (
            <CountdownCard
              key={c.key}
              countdown={c}
              startCount={startCountOf(c)}
              showStartCount={showStartCount}
              onStart={() => handleStart(c)}
              onResume={() => start(c.key)}
              onPause={() => pause(c.key)}
              onReset={() => reset(c.key)}
              onRestart={() => handleRestart(c)}
              onAcknowledge={() => acknowledge(c.key)}
              onRemove={() => handleRemove(c)}
              onResetCounter={() => handleResetCounter(c)}
            />
          ))}
        </View>
      )}

      {SHOW_QUICK_START && (
        <View style={styles.controls}>
          {canAdd ? (
            <QuickTimePicker onStart={handleQuickStart} />
          ) : (
            <Text style={styles.limitText}>
              {t.limitInline(MAX_ACTIVE_TIMERS)}
            </Text>
          )}
        </View>
      )}

      {/* ── Saved Timers ────────────────────────────────────── */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t.savedTimers}</Text>
          <TouchableOpacity onPress={() => setFormVisible(true)}>
            <Text style={styles.addBtn}>{t.addNew}</Text>
          </TouchableOpacity>
        </View>
        <SavedTimersList onSelectTimer={handleSelectTimer} activeIds={openSavedIds} />
      </View>

      {/* ── Options ─────────────────────────────────────────── */}
      <View style={styles.options}>
        <View style={styles.optionColumn}>
          <View style={styles.sliderHeader}>
            <Text style={styles.optionLabel}>{t.bubbleOpacity}</Text>
            <Text style={styles.sliderValue}>{Math.round(bubbleOpacity * 100)}%</Text>
          </View>
          <Slider
            style={styles.slider}
            minimumValue={MIN_BUBBLE_OPACITY}
            maximumValue={1}
            step={0.05}
            value={bubbleOpacity}
            onValueChange={setBubbleOpacity}
            minimumTrackTintColor={colors.accent}
            maximumTrackTintColor={colors.textDim}
            thumbTintColor={colors.accent}
            accessibilityLabel={t.bubbleOpacity}
          />
        </View>
        <View style={styles.optionRow}>
          <Text style={styles.optionLabel}>{t.showStartCount}</Text>
          <Switch
            value={showStartCount}
            onValueChange={toggleShowStartCount}
            trackColor={{ false: colors.surface, true: colors.accentDim }}
            thumbColor={showStartCount ? colors.accent : colors.textDim}
            {...webActiveThumb(colors.accent)}
          />
        </View>
        <View style={styles.optionRow}>
          <Text style={styles.optionLabel}>{t.vibrateOnFinish}</Text>
          <Switch
            value={vibrateOnFinish}
            onValueChange={handleToggleVibrate}
            trackColor={{ false: colors.surface, true: colors.accentDim }}
            thumbColor={vibrateOnFinish ? colors.accent : colors.textDim}
            {...webActiveThumb(colors.accent)}
          />
        </View>
        {overlaySupported && (
          <View style={styles.optionRow}>
            <Text style={styles.optionLabel}>{t.floatOverApps}</Text>
            <Switch
              value={floatOverApps}
              onValueChange={toggleFloatOverApps}
              trackColor={{ false: colors.surface, true: colors.accentDim }}
              thumbColor={floatOverApps ? colors.accent : colors.textDim}
            />
          </View>
        )}
      </View>

      <TimerForm
        visible={formVisible}
        onClose={() => setFormVisible(false)}
        onSave={handleSaveNew}
      />

      {countdowns.map((c, index) =>
        c.floatVisible && c.status !== 'idle' ? (
          <FloatingWidget
            key={c.key}
            label={c.label}
            startCount={startCountOf(c)}
            initialY={120 + index * 92}
            remainingMs={c.remainingMs}
            isRunning={c.status === 'running'}
            isFinished={c.status === 'finished'}
            isAlerting={c.alerting}
            bubbleOpacity={bubbleOpacity}
            onReset={() => reset(c.key)}
            onDoubleTap={() => rewind(c.key)}
            onTap={() => {
              if (c.status === 'running') pause(c.key);
              else if (c.status === 'paused') start(c.key);
            }}
            onRestart={() => handleRestart(c)}
            onAcknowledge={() => acknowledge(c.key)}
            onResetCounter={() => handleResetCounter(c)}
            onDismiss={() => setFloatVisible(c.key, false)}
          />
        ) : null,
      )}
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  section: {
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  addBtn: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '700',
  },
  activeList: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  controls: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
    minHeight: 120,
  },
  limitText: {
    color: colors.textDim,
    fontSize: 13,
    textAlign: 'center',
  },
  options: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.bgCard,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  optionColumn: {
    backgroundColor: colors.bgCard,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sliderValue: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  slider: {
    height: 36,
    marginTop: spacing.xs,
  },
  optionLabel: {
    color: colors.textSecondary,
    fontSize: 15,
  },
});
