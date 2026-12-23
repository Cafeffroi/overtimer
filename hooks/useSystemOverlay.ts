import { useCallback, useEffect, useMemo, useRef } from 'react';
import { AppState } from 'react-native';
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
    patch: Pick<Countdown, 'status' | 'remainingMs' | 'endTime' | 'alerting'>,
  ) => void;
  onExternalRestart: (countdown: Countdown) => void;
}

export function useSystemOverlay({ countdowns, applyExternal, onExternalRestart }: Options) {
  const floatOverApps = useTimerStore((s) => s.floatOverApps);
  const setFloatOverApps = useTimerStore((s) => s.setFloatOverApps);
  const vibrateOnFinish = useTimerStore((s) => s.vibrateOnFinish);
  const seeThrough = useTimerStore((s) => s.seeThrough);
  const awaitingPermission = useRef(false);

  const countdownsRef = useRef(countdowns);
  countdownsRef.current = countdowns;
  const handlersRef = useRef({ applyExternal, onExternalRestart });
  handlersRef.current = { applyExternal, onExternalRestart };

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
        ]),
      ),
    [countdowns],
  );

  useEffect(() => {
    if (!overlaySupported) return;
    const list = countdownsRef.current;
    const active = list.filter((c) => c.floatVisible && c.status !== 'idle').length;
    syncOverlay({
      enabled: floatOverApps,
      vibrateOnFinish,
      seeThrough,
      notificationTitle: 'OverTimer',
      notificationBody: t.notificationActive(active),
      restartLabel: t.restart,
      timers: list.map((c) => ({
        key: c.key,
        label: c.label,
        totalMs: c.totalMs,
        remainingMs: c.remainingMs,
        status: c.status,
        endTime: c.endTime,
        alerting: c.alerting,
        floatVisible: c.floatVisible,
      })),
    });
  }, [signature, floatOverApps, vibrateOnFinish, seeThrough]);

  useEffect(() => {
    const sub = addOverlayActionListener((e: OverlayAction) => {
      const countdown = countdownsRef.current.find((c) => c.key === e.key);
      if (!countdown) return;
      handlersRef.current.applyExternal(e.key, {
        status: e.status,
        remainingMs: e.remainingMs,
        endTime: e.endTime,
        alerting: e.alerting,
      });
      if (e.action === 'restart') handlersRef.current.onExternalRestart(countdown);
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
        if (granted) setFloatOverApps(true);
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
    } else {
      awaitingPermission.current = true;
      requestOverlayPermission();
    }
  }, [floatOverApps, setFloatOverApps]);

  return { overlaySupported, floatOverApps, toggleFloatOverApps };
}
