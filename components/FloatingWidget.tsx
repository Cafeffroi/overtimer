// components/FloatingWidget.tsx
import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  PanResponder,
  Animated,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { colors, radii, shadows } from '../utils/theme';
import { formatMs } from '../utils/formatTime';
import { RadialMenu, RadialMenuItem } from './RadialMenu';
import { useBlinkLoop } from '../hooks/useBlinkLoop';
import { t } from '../i18n';

const { width: SCREEN_W } = Dimensions.get('window');
const WIDGET_SIZE = 80;
const TAP_SLOP = 5;
const DOUBLE_TAP_MS = 300;

interface Props {
  label?: string;
  startCount?: number;
  initialY?: number;
  remainingMs: number;
  isRunning: boolean;
  isFinished: boolean;
  isAlerting?: boolean;
  bubbleOpacity: number;
  onReset: () => void;
  onDoubleTap: () => void;
  onTap?: () => void;
  onRestart: () => void;
  onAcknowledge?: () => void;
  onResetCounter: () => void;
  onDismiss: () => void;
}

const radialItems = (startCount: number): RadialMenuItem[] => [
  { id: 'reset', label: t.menuReset, icon: '↺', color: colors.secondaryLight + '30' },
  { id: 'resetCounter', label: t.menuResetCounter, icon: String(startCount), color: colors.warning + '30' },
  { id: 'dismiss', label: t.menuClose, icon: '✕', color: colors.danger + '30' },
];

export function FloatingWidget({
  label,
  startCount = 0,
  initialY = 120,
  remainingMs,
  isRunning,
  isFinished,
  isAlerting = false,
  bubbleOpacity,
  onReset,
  onDoubleTap,
  onTap,
  onRestart,
  onAcknowledge,
  onResetCounter,
  onDismiss,
}: Props) {
  const pan = useRef(new Animated.ValueXY({ x: SCREEN_W - WIDGET_SIZE - 16, y: initialY })).current;
  const anchorRef = useRef<View>(null);
  const [menuVisible, setMenuVisible] = useState(false);
  const [menuCenter, setMenuCenter] = useState({ x: 0, y: 0 });
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFired = useRef(false);
  const lastTapAt = useRef(0);
  const onDoubleTapRef = useRef(onDoubleTap);
  onDoubleTapRef.current = onDoubleTap;
  const onTapRef = useRef(onTap);
  onTapRef.current = onTap;
  const alertingRef = useRef(false);
  alertingRef.current = isFinished && isAlerting;
  const onAcknowledgeRef = useRef(onAcknowledge);
  onAcknowledgeRef.current = onAcknowledge;
  const alertBlink = useBlinkLoop(isFinished && isAlerting);
  const blinkAnim = useRef(new Animated.Value(1)).current;
  const [blinkDone, setBlinkDone] = useState(false);
  const prevFinished = useRef(false);

  useEffect(() => {
    if (isFinished && !prevFinished.current) {
      if (isAlerting) {
        setBlinkDone(true);
      } else {
        setBlinkDone(false);
        Animated.sequence([
          Animated.timing(blinkAnim, { toValue: 0.15, duration: 150, useNativeDriver: true }),
          Animated.timing(blinkAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
          Animated.timing(blinkAnim, { toValue: 0.15, duration: 150, useNativeDriver: true }),
          Animated.timing(blinkAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
          Animated.timing(blinkAnim, { toValue: 0.15, duration: 150, useNativeDriver: true }),
          Animated.timing(blinkAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
        ]).start(() => {
          setBlinkDone(true);
        });
      }
    }
    if (!isFinished) {
      setBlinkDone(false);
      blinkAnim.setValue(1);
    }
    prevFinished.current = isFinished;
  }, [isFinished, isAlerting, blinkAnim]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,

      onPanResponderGrant: () => {
        longPressFired.current = false;
        longPressTimer.current = setTimeout(() => {
          longPressFired.current = true;
          anchorRef.current?.measure((_x, _y, _w, _h, originX, originY) => {
            setMenuCenter({
              x: originX + (pan.x as any).__getValue() + WIDGET_SIZE / 2,
              y: originY + (pan.y as any).__getValue() + WIDGET_SIZE / 2,
            });
            setMenuVisible(true);
          });
        }, 600);

        pan.setOffset({
          x: (pan.x as any)._value,
          y: (pan.y as any)._value,
        });
        pan.setValue({ x: 0, y: 0 });
      },

      onPanResponderMove: (_, gesture) => {
        if (Math.abs(gesture.dx) > 5 || Math.abs(gesture.dy) > 5) {
          if (longPressTimer.current) {
            clearTimeout(longPressTimer.current);
            longPressTimer.current = null;
          }
        }
        Animated.event([null, { dx: pan.x, dy: pan.y }], {
          useNativeDriver: false,
        })(_, gesture);
      },

      onPanResponderRelease: (_, gesture) => {
        if (longPressTimer.current) {
          clearTimeout(longPressTimer.current);
          longPressTimer.current = null;
        }
        pan.flattenOffset();

        const isTap =
          !longPressFired.current &&
          Math.abs(gesture.dx) <= TAP_SLOP &&
          Math.abs(gesture.dy) <= TAP_SLOP;
        if (!isTap) {
          lastTapAt.current = 0;
          return;
        }
        if (alertingRef.current) {
          lastTapAt.current = 0;
          onAcknowledgeRef.current?.();
          return;
        }
        const now = Date.now();
        if (now - lastTapAt.current <= DOUBLE_TAP_MS) {
          lastTapAt.current = 0;
          onDoubleTapRef.current();
        } else {
          lastTapAt.current = now;
          onTapRef.current?.();
        }
      },
    })
  ).current;

  const handleRadialSelect = (id: string) => {
    if (id === 'reset') onReset();
    if (id === 'resetCounter') onResetCounter();
    if (id === 'dismiss') onDismiss();
  };

  const alertingNow = isFinished && isAlerting;
  const showRestart = isFinished && blinkDone && !alertingNow;
  const borderColor = isFinished ? colors.success : colors.accent;

  return (
    <>
      <View ref={anchorRef} style={styles.anchor} collapsable={false} pointerEvents="none" />
      <Animated.View
        style={[
          styles.widget,
          {
            transform: pan.getTranslateTransform(),
            opacity: alertingNow ? alertBlink : !isFinished ? bubbleOpacity : blinkAnim,
            borderColor,
          },
        ]}
        {...panResponder.panHandlers}
      >
        {showRestart ? (
          <TouchableOpacity
            style={styles.restartTouchable}
            onPress={onRestart}
            activeOpacity={0.7}
          >
            <Text style={styles.restartIcon}>▶</Text>
            <Text style={styles.restartLabel}>{t.restart}</Text>
          </TouchableOpacity>
        ) : (
          <>
            {label ? (
              <Text style={styles.label} numberOfLines={1}>
                {label}
              </Text>
            ) : null}
            <Text style={[styles.time, isFinished && styles.timeFinished]}>
              {formatMs(remainingMs)}
            </Text>
            {isRunning && <View style={styles.runningDot} />}
          </>
        )}
      </Animated.View>

      <RadialMenu
        visible={menuVisible}
        items={radialItems(startCount)}
        onSelect={handleRadialSelect}
        onClose={() => setMenuVisible(false)}
        centerX={menuCenter.x}
        centerY={menuCenter.y}
      />
    </>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 1,
    height: 1,
  },
  widget: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: WIDGET_SIZE,
    height: WIDGET_SIZE,
    borderRadius: WIDGET_SIZE / 2,
    backgroundColor: colors.bg + 'EE',
    borderWidth: 2,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
    ...shadows.glow,
  },
  time: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  timeFinished: {
    color: colors.success,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 9,
    fontWeight: '600',
    maxWidth: WIDGET_SIZE - 16,
    marginBottom: 1,
  },
  runningDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
    marginTop: 2,
  },
  restartTouchable: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
    borderRadius: WIDGET_SIZE / 2,
  },
  restartIcon: {
    color: colors.success,
    fontSize: 20,
  },
  restartLabel: {
    color: colors.success,
    fontSize: 9,
    fontWeight: '700',
    marginTop: 1,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});