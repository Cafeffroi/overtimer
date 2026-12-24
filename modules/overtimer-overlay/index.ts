import { requireOptionalNativeModule } from 'expo';
import type { EventSubscription } from 'expo-modules-core';

export type OverlayStatus = 'idle' | 'running' | 'paused' | 'finished';

export interface OverlayTimer {
  key: string;
  label: string;
  totalMs: number;
  remainingMs: number;
  status: OverlayStatus;
  endTime: number;
  alerting: boolean;
  floatVisible: boolean;
  startCount: number;
}

export interface OverlaySyncPayload {
  enabled: boolean;
  vibrateOnFinish: boolean;
  bubbleOpacity: number;
  notificationTitle: string;
  notificationBody: string;
  restartLabel: string;
  menuResetLabel: string;
  menuResetCounterLabel: string;
  menuCloseLabel: string;
  timers: OverlayTimer[];
}

export type OverlayActionName =
  | 'pause'
  | 'resume'
  | 'rewind'
  | 'restart'
  | 'acknowledge'
  | 'finish'
  | 'reset'
  | 'resetCounter'
  | 'dismiss';

export interface OverlayAction {
  action: OverlayActionName;
  key: string;
  status: OverlayStatus;
  remainingMs: number;
  endTime: number;
  alerting: boolean;
  floatVisible: boolean;
}

interface NativeOverlay {
  canDrawOverlays(): boolean;
  requestPermission(): void;
  sync(payload: OverlaySyncPayload): void;
  addListener(event: 'onAction', listener: (e: OverlayAction) => void): EventSubscription;
}

const native = requireOptionalNativeModule<NativeOverlay>('OvertimerOverlay');

export const overlaySupported = native !== null;

export const canDrawOverlays = () => native?.canDrawOverlays() ?? false;

export const requestOverlayPermission = () => native?.requestPermission();

export const syncOverlay = (payload: OverlaySyncPayload) => native?.sync(payload);

export const addOverlayActionListener = (listener: (e: OverlayAction) => void) =>
  native?.addListener('onAction', listener);
