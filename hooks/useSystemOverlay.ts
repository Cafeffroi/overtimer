import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Alert, AppState, PermissionsAndroid, Platform } from 'react-native';
import {
  addOverlayActionListener,
  canDrawOverlays,
  OverlayAction,
  overlaySupported,
  requestOverlayPermission,
  syncOverlay,
} from '../modules/overtimer-overlay';
import { Countdown } from './useCountdowns';
import { useTimerStore } from '../store/timerStore';
import { t } from '../i18n';

interface Options {
  countdowns: Countdown[];
  applyExternal: (
    key: string,
    patch: Pick<Countdown, 'status' | 'remainingMs' | 'endTime' | 'alerting' | 'floatVisible'>,
  ) => void;
  onExternalRestart: (countdown: Countdown) => void;
  onExternalResetCounter: (countdown: Countdown) => void;
  startCountOf: (countdown: Countdown) => number;
}

const requestNotificationPermission = () => {
  if (Platform.OS !== 'android' || Platform.Version < 33) return;
  PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).catch(() => {});
};

export function useSystemOverlay({
  countdowns,
  applyExternal,
  onExternalRestart,
  onExternalResetCounter,
  startCountOf,
}: Options) {
  const floatOverApps = useTimerStore((s) => s.floatOverApps);
  const setFloatOverApps = useTimerStore((s) => s.setFloatOverApps);
  const vibrateOnFinish = useTimerStore((s) => s.vibrateOnFinish);
  const bubbleOpacity = useTimerStore((s) => s.bubbleOpacity);
  const loaded = useTimerStore((s) => s.loaded);
  const overlayPrompted = useTimerStore((s) => s.overlayPrompted);
  const markOverlayPrompted = useTimerStore((s) => s.markOverlayPrompted);
  const awaitingPermission = useRef(false);
  const promptShown = useRef(false);

  const countdownsRef = useRef(countdowns);
  countdownsRef.current = countdowns;
  const handlersRef = useRef({ applyExternal, onExternalRestart, onExternalResetCounter });
  handlersRef.current = { applyExternal, onExternalRestart, onExternalResetCounter };
  const startCountOfRef = useRef(startCountOf);
  startCountOfRef.current = startCountOf;

  const signature = useMemo(
    () =>
      JSON.stringify(
        countdowns.map((c) => [
          c.key,
          c.label,
          c.status,
          c.endTime,
          c.alerting,
          c.floatVisible,
          c.status === 'running' ? 0 : c.remainingMs,
          startCountOf(c),
        ]),
      ),
    [countdowns, startCountOf],
  );

  useEffect(() => {
    if (!overlaySupported) return;
    const list = countdownsRef.current;
    const active = list.filter((c) => c.floatVisible && c.status !== 'idle').length;
    syncOverlay({
      enabled: floatOverApps,
      vibrateOnFinish,
      bubbleOpacity,
      notificationTitle: 'OverTimer',
      notificationBody: t.notificationActive(active),
      restartLabel: t.restart,
      menuResetLabel: t.menuReset,
      menuResetCounterLabel: t.menuResetCounter,
      menuCloseLabel: t.menuClose,
      timers: list.map((c) => ({
        key: c.key,
        label: c.label,
        totalMs: c.totalMs,
        remainingMs: c.remainingMs,
        status: c.status,
        endTime: c.endTime,
        alerting: c.alerting,
        floatVisible: c.floatVisible,
        startCount: startCountOfRef.current(c),
      })),
    });
  }, [signature, floatOverApps, vibrateOnFinish, bubbleOpacity]);

  useEffect(() => {
    const sub = addOverlayActionListener((e: OverlayAction) => {
      const countdown = countdownsRef.current.find((c) => c.key === e.key);
      if (!countdown) return;
      handlersRef.current.applyExternal(e.key, {
        status: e.status,
        remainingMs: e.remainingMs,
        endTime: e.endTime,
        alerting: e.alerting,
        floatVisible: e.floatVisible,
      });
      if (e.action === 'restart') handlersRef.current.onExternalRestart(countdown);
      if (e.action === 'resetCounter') handlersRef.current.onExternalResetCounter(countdown);
    });
    return () => sub?.remove();
  }, []);

  useEffect(() => {
    if (!overlaySupported) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const granted = canDrawOverlays();
      if (awaitingPermission.current) {
        awaitingPermission.current = false;
        if (granted) {
          setFloatOverApps(true);
          requestNotificationPermission();
        }
      } else if (!granted && floatOverApps) {
        setFloatOverApps(false);
      }
    });
    return () => sub.remove();
  }, [floatOverApps, setFloatOverApps]);

  const toggleFloatOverApps = useCallback(() => {
    if (floatOverApps) {
      setFloatOverApps(false);
    } else if (canDrawOverlays()) {
      setFloatOverApps(true);
      requestNotificationPermission();
    } else {
      awaitingPermission.current = true;
      requestOverlayPermission();
    }
  }, [floatOverApps, setFloatOverApps]);

  useEffect(() => {
    if (!overlaySupported || !loaded || overlayPrompted || floatOverApps || promptShown.current) return;
    promptShown.current = true;
    Alert.alert(t.overlayPromptTitle, t.overlayPromptMessage, [
      { text: t.overlayPromptLater, style: 'cancel', onPress: markOverlayPrompted },
      {
        text: t.overlayPromptEnable,
        onPress: () => {
          markOverlayPrompted();
          toggleFloatOverApps();
        },
      },
    ]);
  }, [loaded, overlayPrompted, floatOverApps, markOverlayPrompted, toggleFloatOverApps]);

  return { overlaySupported, floatOverApps, toggleFloatOverApps };
}
