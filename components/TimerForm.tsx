// components/TimerForm.tsx
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  StyleSheet,
  Modal,
  Platform,
} from 'react-native';
import { colors, spacing, radii, shadows } from '../utils/theme';
import { toMs, durationLabel } from '../utils/formatTime';
import { t } from '../i18n';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSave: (title: string, durationMs: number) => void;
  initial?: { title: string; hours: number; minutes: number; seconds: number };
}

export function TimerForm({ visible, onClose, onSave, initial }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [hours, setHours] = useState(initial?.hours ?? 0);
  const [minutes, setMinutes] = useState(initial?.minutes ?? 1);
  const [seconds, setSeconds] = useState(initial?.seconds ?? 30);

  const durationMs = toMs(hours, minutes, seconds);
  const isValid = durationMs > 0;

  const handleSave = () => {
    if (!isValid) return;
    const finalTitle = title.trim() || durationLabel(durationMs);
    onSave(finalTitle, durationMs);
    setTitle('');
    setHours(0);
    setMinutes(1);
    setSeconds(30);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t.cancel} />
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <Text style={styles.heading}>{t.newTimer}</Text>

          <Text style={styles.label}>{t.titleOptional}</Text>
          <TextInput
            style={styles.input}
            placeholder={t.titlePlaceholder}
            placeholderTextColor={colors.textDim}
            value={title}
            onChangeText={setTitle}
            maxLength={40}
          />

          <Text style={styles.label}>{t.duration}</Text>
          <View style={styles.pickerRow}>
            <NumberPicker value={hours} onChange={setHours} max={23} label={t.units.h} />
            <Text style={styles.pickerSeparator}>:</Text>
            <NumberPicker value={minutes} onChange={setMinutes} max={59} label={t.units.m} />
            <Text style={styles.pickerSeparator}>:</Text>
            <NumberPicker value={seconds} onChange={setSeconds} max={59} label={t.units.s} />
          </View>

          {isValid && (
            <Text style={styles.preview}>{durationLabel(durationMs)}</Text>
          )}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.btnCancel} onPress={onClose}>
              <Text style={styles.btnCancelText}>{t.cancel}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btnSave, !isValid && styles.btnDisabled]}
              onPress={handleSave}
              disabled={!isValid}
            >
              <Text style={styles.btnSaveText}>{t.saveTimer}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ── NumberPicker: tap to type, arrows to increment ──────────────

function NumberPicker({
  value,
  onChange,
  max,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  max: number;
  label: string;
}) {
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState('');
  const inputRef = useRef<TextInput>(null);

  const increment = () => onChange(value >= max ? 0 : value + 1);
  const decrement = () => onChange(value <= 0 ? max : value - 1);

  const startEditing = () => {
    setEditText(value.toString());
    setEditing(true);
    // Small delay to ensure the TextInput is mounted before focusing
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const finishEditing = () => {
    setEditing(false);
    const parsed = parseInt(editText, 10);
    if (!isNaN(parsed)) {
      onChange(Math.max(0, Math.min(max, parsed)));
    }
  };

  return (
    <View style={styles.picker}>
      <TouchableOpacity onPress={increment} style={styles.pickerBtn}>
        <Text style={styles.pickerArrow}>▲</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.pickerValue}
        onPress={startEditing}
        activeOpacity={0.7}
      >
        {editing ? (
          <TextInput
            ref={inputRef}
            style={styles.pickerInput}
            value={editText}
            onChangeText={(text) => {
              // Allow only digits
              const clean = text.replace(/[^0-9]/g, '');
              setEditText(clean);
            }}
            onBlur={finishEditing}
            onSubmitEditing={finishEditing}
            keyboardType="number-pad"
            maxLength={2}
            selectTextOnFocus
            returnKeyType="done"
          />
        ) : (
          <Text style={styles.pickerNumber} numberOfLines={1}>
            {value.toString().padStart(2, '0')}
          </Text>
        )}
        <Text style={styles.pickerLabel}>{label}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={decrement} style={styles.pickerBtn}>
        <Text style={styles.pickerArrow}>▼</Text>
      </TouchableOpacity>
    </View>
  );
}

// ── Styles ──────────────────────────────────────────────────────

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.bgCard,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    ...shadows.card,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.textDim,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  heading: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
    marginBottom: spacing.lg,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  input: {
    backgroundColor: colors.bgInput,
    borderRadius: radii.md,
    color: colors.textPrimary,
    fontSize: 16,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  picker: {
    alignItems: 'center',
    width: 80,
  },
  pickerBtn: {
    padding: spacing.sm,
  },
  pickerArrow: {
    color: colors.accent,
    fontSize: 18,
  },
  pickerValue: {
    alignItems: 'center',
    backgroundColor: colors.bgInput,
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    width: 72,
  },
  pickerNumber: {
    color: colors.textPrimary,
    fontSize: 28,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  pickerInput: {
    color: colors.textPrimary,
    fontSize: 28,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    padding: 0,
    width: 60,
    // Remove underline on Android
    ...Platform.select({
      android: { textDecorationLine: 'none' },
      web: { outlineStyle: 'none' } as any,
    }),
  },
  pickerLabel: {
    color: colors.textDim,
    fontSize: 11,
    marginTop: 2,
  },
  pickerSeparator: {
    color: colors.textDim,
    fontSize: 28,
    marginHorizontal: spacing.xs,
  },
  preview: {
    color: colors.accent,
    fontSize: 14,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  btnCancel: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingVertical: spacing.sm + 4,
    alignItems: 'center',
  },
  btnCancelText: {
    color: colors.textSecondary,
    fontSize: 16,
    fontWeight: '600',
  },
  btnSave: {
    flex: 2,
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    paddingVertical: spacing.sm + 4,
    alignItems: 'center',
  },
  btnSaveText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.4,
  },
});