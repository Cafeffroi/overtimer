// components/CountdownTimer.tsx
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Platform,
  Alert,
} from 'react-native';
import { colors, spacing, radii, shadows } from '../utils/theme';
import { durationLabel } from '../utils/formatTime';
import { useCountdowns, Countdown } from '../hooks/useCountdowns';
import { useTimerStore, SavedTimer } from '../store/timerStore';
import { CountdownCard } from './CountdownCard';
import { TimerForm } from './TimerForm';
import { SavedTimersList } from './SavedTimersList';
import { FloatingWidget } from './FloatingWidget';
import { QuickTimePicker } from './QuickTimePicker';
// import * as Haptics from 'expo-haptics'; // Uncomment after install
// import { useKeepAwake } from 'expo-keep-awake'; // Uncomment after install

export const MAX_ACTIVE_TIMERS = 4;

const notify = (title: string, message: string) => {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
};

export function CountdownTimer() {
  const [formVisible, setFormVisible] = useState(false);

  const seeThrough = useTimerStore((s) => s.seeThrough);
  const toggleSeeThrough = useTimerStore((s) => s.toggleSeeThrough);
  const showStartCount = useTimerStore((s) => s.showStartCount);
  const toggleShowStartCount = useTimerStore((s) => s.toggleShowStartCount);
  const addTimer = useTimerStore((s) => s.addTimer);
  const incrementStartCount = useTimerStore((s) => s.incrementStartCount);
  const resetStartCount = useTimerStore((s) => s.resetStartCount);
  const savedTimers = useTimerStore((s) => s.savedTimers);

  const onFinish = useCallback((_c: Countdown) => {
    // Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const { countdowns, add, start, pause, reset, restart, remove, setFloatVisible } =
    useCountdowns({ onFinish });
  // useKeepAwake();

  const canAdd = countdowns.length < MAX_ACTIVE_TIMERS;
  const openSavedIds = countdowns
    .map((c) => c.savedTimerId)
    .filter((id): id is string => id !== null);

  const notifyLimit = () =>
    notify('Timer limit reached', `You can run up to ${MAX_ACTIVE_TIMERS} timers at the same time. Close one to open another.`);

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

  const handleSaveNew = (title: string, durationMs: number) => {
    const id = addTimer(title, durationMs);
    if (canAdd) add({ savedTimerId: id, label: title, durationMs });
  };

  const handleQuickStart = (durationMs: number) => {
    if (!canAdd) return notifyLimit();
    add({ savedTimerId: null, label: `Quick · ${durationLabel(durationMs)}`, durationMs, autoStart: true });
  };

  const startCountOf = (c: Countdown) =>
    savedTimers.find((t) => t.id === c.savedTimerId)?.startCount ?? 0;

  const anyActive = countdowns.some((c) => c.status === 'running' || c.status === 'paused');
  const containerOpacity = seeThrough && anyActive ? 0.6 : 1;

  return (
    <View style={[styles.container, { opacity: containerOpacity }]}>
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
              onRemove={() => remove(c.key)}
              onResetCounter={() => handleResetCounter(c)}
            />
          ))}
        </View>
      )}

      <View style={styles.controls}>
        {canAdd ? (
          <QuickTimePicker onStart={handleQuickStart} />
        ) : (
          <Text style={styles.limitText}>
            {MAX_ACTIVE_TIMERS} timers running — close one to add another
          </Text>
        )}
      </View>

      {/* ── Options ─────────────────────────────────────────── */}
      <View style={styles.options}>
        <View style={styles.optionRow}>
          <Text style={styles.optionLabel}>See-through mode</Text>
          <Switch
            value={seeThrough}
            onValueChange={toggleSeeThrough}
            trackColor={{ false: colors.surface, true: colors.accentDim }}
            thumbColor={seeThrough ? colors.accent : colors.textDim}
          />
        </View>
        <View style={styles.optionRow}>
          <Text style={styles.optionLabel}>Show start counter</Text>
          <Switch
            value={showStartCount}
            onValueChange={toggleShowStartCount}
            trackColor={{ false: colors.surface, true: colors.secondaryDim }}
            thumbColor={showStartCount ? colors.secondary : colors.textDim}
          />
        </View>
      </View>

      {/* ── Saved Timers ────────────────────────────────────── */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Saved Timers</Text>
          <TouchableOpacity onPress={() => setFormVisible(true)}>
            <Text style={styles.addBtn}>+ New</Text>
          </TouchableOpacity>
        </View>
        <SavedTimersList onSelectTimer={handleSelectTimer} activeIds={openSavedIds} />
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
            initialY={120 + index * 92}
            remainingMs={c.remainingMs}
            isRunning={c.status === 'running'}
            isFinished={c.status === 'finished'}
            seeThrough={seeThrough}
            onReset={() => reset(c.key)}
            onRestart={() => handleRestart(c)}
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
  optionLabel: {
    color: colors.textSecondary,
    fontSize: 15,
  },
});
