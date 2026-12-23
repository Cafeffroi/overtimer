// components/QuickTimePicker.tsx
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Platform,
} from 'react-native';
import { colors, spacing, radii, shadows } from '../utils/theme';
import { toMs, compactDurationLabel } from '../utils/formatTime';
import { t } from '../i18n';

interface Props {
  onStart: (durationMs: number) => void;
}

const CUSTOM_ROW_HEIGHT = 48;

const PRESETS = [30_000, 60_000, 90_000, 120_000, 180_000, 300_000].map((ms) => ({
  label: compactDurationLabel(ms),
  ms,
}));

export function QuickTimePicker({ onStart }: Props) {
  const [showCustom, setShowCustom] = useState(false);
  const [minutes, setMinutes] = useState('1');
  const [seconds, setSeconds] = useState('30');
  const secRef = useRef<TextInput>(null);

  const customMs = toMs(0, parseInt(minutes, 10) || 0, parseInt(seconds, 10) || 0);

  const handleCustomStart = () => {
    if (customMs > 0) {
      onStart(customMs);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{t.quickStart}</Text>

      {/* Preset buttons */}
      <View style={styles.presets}>
        {PRESETS.map((p) => (
          <TouchableOpacity
            key={p.label}
            style={styles.presetBtn}
            onPress={() => onStart(p.ms)}
            activeOpacity={0.7}
          >
            <Text style={styles.presetText}>{p.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Custom toggle */}
      {!showCustom ? (
        <TouchableOpacity onPress={() => setShowCustom(true)}>
          <Text style={styles.customToggle}>{t.customTime}</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.customRow}>
          <View style={styles.customInput}>
            <TextInput
              style={styles.input}
              value={minutes}
              onChangeText={(t) => setMinutes(t.replace(/[^0-9]/g, ''))}
              keyboardType="number-pad"
              maxLength={2}
              selectTextOnFocus
              returnKeyType="next"
              onSubmitEditing={() => secRef.current?.focus()}
            />
            <Text style={styles.inputLabel}>{t.units.m}</Text>
          </View>
          <Text style={styles.inputSep}>:</Text>
          <View style={styles.customInput}>
            <TextInput
              ref={secRef}
              style={styles.input}
              value={seconds}
              onChangeText={(t) => setSeconds(t.replace(/[^0-9]/g, ''))}
              keyboardType="number-pad"
              maxLength={2}
              selectTextOnFocus
              returnKeyType="go"
              onSubmitEditing={handleCustomStart}
            />
            <Text style={styles.inputLabel}>{t.units.s}</Text>
          </View>
          <TouchableOpacity
            style={[styles.goBtn, customMs <= 0 && styles.goBtnDisabled]}
            onPress={handleCustomStart}
            disabled={customMs <= 0}
          >
            <Text style={styles.goText}>{t.go}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.md,
  },
  label: {
    color: colors.textDim,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  presetBtn: {
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.surface,
    borderRadius: radii.full,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 2,
  },
  presetText: {
    color: colors.accent,
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  customToggle: {
    color: colors.textDim,
    fontSize: 13,
    textDecorationLine: 'underline',
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  customInput: {
    alignItems: 'center',
  },
  input: {
    backgroundColor: colors.bgInput,
    borderRadius: radii.md,
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    textAlignVertical: 'center',
    width: 56,
    height: CUSTOM_ROW_HEIGHT,
    padding: 0,
    ...Platform.select({
      android: { textDecorationLine: 'none' },
      web: { outlineStyle: 'none' } as any,
    }),
  },
  inputLabel: {
    color: colors.textDim,
    fontSize: 11,
    marginTop: 2,
  },
  inputSep: {
    color: colors.textDim,
    fontSize: 22,
    lineHeight: CUSTOM_ROW_HEIGHT,
  },
  goBtn: {
    backgroundColor: colors.accent,
    borderRadius: radii.full,
    height: CUSTOM_ROW_HEIGHT,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    marginLeft: spacing.xs,
    ...shadows.glow,
  },
  goBtnDisabled: {
    opacity: 0.4,
  },
  goText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});