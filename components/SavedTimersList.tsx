// components/SavedTimersList.tsx
import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
  Platform,
} from 'react-native';
import { colors, spacing, radii, shadows } from '../utils/theme';
import { durationLabel } from '../utils/formatTime';
import { SavedTimer, useTimerStore } from '../store/timerStore';
import { t } from '../i18n';

const CARD_WIDTH = 130;
const CARD_STEP = CARD_WIDTH + spacing.sm;
const EDGE_TOLERANCE = 4;

interface Props {
  onSelectTimer: (timer: SavedTimer) => void;
  activeIds?: string[];
}

export function SavedTimersList({ onSelectTimer, activeIds = [] }: Props) {
  const savedTimers = useTimerStore((s) => s.savedTimers);
  const removeTimer = useTimerStore((s) => s.removeTimer);
  const resetStartCount = useTimerStore((s) => s.resetStartCount);
  const showStartCount = useTimerStore((s) => s.showStartCount);

  const listRef = useRef<FlatList<SavedTimer>>(null);
  const [offset, setOffset] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [listWidth, setListWidth] = useState(0);
  const [rowWidth, setRowWidth] = useState(0);

  const overflows = rowWidth > 0 && contentWidth > rowWidth;
  const maxOffset = Math.max(0, contentWidth - listWidth);
  const moreLeft = overflows && offset > EDGE_TOLERANCE;
  const moreRight = overflows && offset < maxOffset - EDGE_TOLERANCE;

  const scrollPage = (direction: 1 | -1) => {
    const page = Math.max(1, Math.floor(listWidth / CARD_STEP)) * CARD_STEP;
    const target = Math.min(maxOffset, Math.max(0, offset + direction * page));
    listRef.current?.scrollToOffset({ offset: target, animated: true });
  };

  if (savedTimers.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyIcon}>📌</Text>
        <Text style={styles.emptyText}>{t.noSavedTimers}</Text>
        <Text style={styles.emptySubtext}>
          {t.noSavedTimersHint}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.row} onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}>
      {overflows && (
        <ScrollArrow icon="‹" label={t.scrollPrevious} visible={moreLeft} onPress={() => scrollPage(-1)} />
      )}
      <FlatList
        ref={listRef}
        style={styles.listView}
        onLayout={(e) => setListWidth(e.nativeEvent.layout.width)}
        onContentSizeChange={(width) => setContentWidth(width)}
        onScroll={(e) => setOffset(e.nativeEvent.contentOffset.x)}
        scrollEventThrottle={32}
        data={savedTimers}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.card, activeIds.includes(item.id) && styles.cardActive]}
            onPress={() => onSelectTimer(item)}
            activeOpacity={0.7}
          >
            {/* Delete button */}
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={() => {
                if (Platform.OS === 'web') {
                  if (window.confirm(t.deleteConfirmShort(item.title))) {
                    removeTimer(item.id);
                  }
                } else {
                  Alert.alert(
                    t.deleteTitle,
                    t.deleteConfirm(item.title),
                    [
                      { text: t.cancel, style: 'cancel' },
                      { text: t.delete, style: 'destructive', onPress: () => removeTimer(item.id) },
                    ]
                  );
                }
              }}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Text style={styles.deleteText}>✕</Text>
            </TouchableOpacity>

            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.cardDuration}>
              {durationLabel(item.durationMs)}
            </Text>

            {showStartCount && item.startCount > 0 && (
              <View style={styles.countBadge}>
                <Text style={styles.countText}>×{item.startCount}</Text>
                <TouchableOpacity
                  onPress={() => resetStartCount(item.id)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.resetCount}>↺</Text>
                </TouchableOpacity>
              </View>
            )}
          </TouchableOpacity>
        )}
      />
      {overflows && (
        <ScrollArrow icon="›" label={t.scrollNext} visible={moreRight} onPress={() => scrollPage(1)} />
      )}
    </View>
  );
}

function ScrollArrow({
  icon,
  label,
  visible,
  onPress,
}: {
  icon: string;
  label: string;
  visible: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.arrow, !visible && styles.arrowHidden]}
      onPress={onPress}
      disabled={!visible}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'yes' : 'no-hide-descendants'}
    >
      <Text style={styles.arrowText}>{icon}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  listView: {
    flex: 1,
  },
  arrow: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowHidden: {
    opacity: 0,
  },
  arrowText: {
    color: colors.accent,
    fontSize: 34,
    fontWeight: '700',
  },
  list: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: radii.lg,
    padding: spacing.md,
    width: CARD_WIDTH,
    borderWidth: 1,
    borderColor: colors.surface,
    position: 'relative',
    ...shadows.card,
  },
  cardActive: {
    borderColor: colors.accent,
  },
  deleteBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.danger + '20',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  deleteText: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 13,
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: spacing.xs,
    paddingRight: 20, // avoid overlap with delete button
  },
  cardDuration: {
    color: colors.accent,
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  countBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  countText: {
    color: colors.secondaryLight,
    fontSize: 13,
    fontWeight: '600',
  },
  resetCount: {
    color: colors.textDim,
    fontSize: 16,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  emptyIcon: {
    fontSize: 32,
    marginBottom: spacing.sm,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 16,
    fontWeight: '600',
  },
  emptySubtext: {
    color: colors.textDim,
    fontSize: 13,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
});