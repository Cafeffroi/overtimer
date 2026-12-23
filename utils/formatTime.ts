// utils/formatTime.ts
import { t } from '../i18n';

/** Pad number to 2 digits */
export const pad = (n: number): string => n.toString().padStart(2, '0');

/** Format milliseconds to HH:MM:SS */
export const formatMs = (ms: number): string => {
  const totalSeconds = Math.floor(ms / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${pad(h)}:${pad(m)}:${pad(s)}`;
  return `${pad(m)}:${pad(s)}`;
};

/** Convert h/m/s to total milliseconds */
export const toMs = (hours: number, minutes: number, seconds: number): number =>
  (hours * 3600 + minutes * 60 + seconds) * 1000;

/** Convert total milliseconds to h/m/s */
export const fromMs = (ms: number): { hours: number; minutes: number; seconds: number } => {
  const totalSeconds = Math.floor(ms / 1000);
  return {
    hours: Math.floor(totalSeconds / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
};

/** Human-friendly duration label (e.g. "1m 30s") */
export const durationLabel = (ms: number): string => {
  const { hours, minutes, seconds } = fromMs(ms);
  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours}${t.units.h}`);
  if (minutes > 0) parts.push(`${minutes}${t.units.m}`);
  if (seconds > 0 || parts.length === 0) parts.push(`${seconds}${t.units.s}`);
  return parts.join(' ');
};

export const compactDurationLabel = (ms: number): string => {
  const { minutes, seconds } = fromMs(ms);
  if (minutes === 0) return `${seconds}${t.units.s}`;
  return `${minutes}${t.units.m}${seconds > 0 ? pad(seconds) : ''}`;
};
