// store/timerStore.ts
// Drop-in replacement for Zustand using React Context + AsyncStorage.
// All components keep using useTimerStore() exactly the same way.

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

// ── Types ───────────────────────────────────────────────────────

export interface SavedTimer {
  id: string;
  title: string;
  durationMs: number;
  startCount: number;
  createdAt: string;
  lastUsedAt: string | null;
}

interface TimerState {
  savedTimers: SavedTimer[];
  bubbleOpacity: number;
  showStartCount: boolean;
  vibrateOnFinish: boolean;
  floatOverApps: boolean;
  overlayPrompted: boolean;
}

interface TimerActions {
  addTimer: (title: string, durationMs: number) => string;
  removeTimer: (id: string) => void;
  updateTimer: (
    id: string,
    updates: Partial<Pick<SavedTimer, "title" | "durationMs">>,
  ) => void;
  incrementStartCount: (id: string) => void;
  resetStartCount: (id: string) => void;
  setBubbleOpacity: (value: number) => void;
  toggleShowStartCount: () => void;
  toggleVibrateOnFinish: () => void;
  setFloatOverApps: (value: boolean) => void;
  markOverlayPrompted: () => void;
}

type TimerStore = TimerState & TimerActions & { loaded: boolean };

// ── Helpers ─────────────────────────────────────────────────────

const generateId = (): string =>
  Date.now().toString(36) + Math.random().toString(36).substring(2, 8);

const STORAGE_KEY = "float-timer-storage";

export const MIN_BUBBLE_OPACITY = 0.1;

const defaultState: TimerState = {
  savedTimers: [],
  bubbleOpacity: 1,
  showStartCount: true,
  vibrateOnFinish: false,
  floatOverApps: false,
  overlayPrompted: false,
};

// ── Context ─────────────────────────────────────────────────────

const TimerContext = createContext<TimerStore | null>(null);

// ── Provider ────────────────────────────────────────────────────

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<TimerState>(defaultState);
  const [loaded, setLoaded] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Load from AsyncStorage on mount
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          const { chronometerHistory: _legacy, seeThrough, ...parsed } = JSON.parse(raw);
          const migrated = seeThrough ? { bubbleOpacity: 0.75 } : {};
          setState((prev) => ({ ...prev, ...migrated, ...parsed }));
        } catch {}
      }
      setLoaded(true);
    });
  }, []);

  // Persist to AsyncStorage on change
  useEffect(() => {
    if (loaded) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
    }
  }, [state, loaded]);

  // ── Actions ─────────────────────────────────────────────────

  const addTimer = useCallback((title: string, durationMs: number): string => {
    const id = generateId();
    setState((s) => ({
      ...s,
      savedTimers: [
        ...s.savedTimers,
        {
          id,
          title,
          durationMs,
          startCount: 0,
          createdAt: new Date().toISOString(),
          lastUsedAt: null,
        },
      ],
    }));
    return id;
  }, []);

  const removeTimer = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      savedTimers: s.savedTimers.filter((t) => t.id !== id),
    }));
  }, []);

  const updateTimer = useCallback(
    (
      id: string,
      updates: Partial<Pick<SavedTimer, "title" | "durationMs">>,
    ) => {
      setState((s) => ({
        ...s,
        savedTimers: s.savedTimers.map((t) =>
          t.id === id ? { ...t, ...updates } : t,
        ),
      }));
    },
    [],
  );

  const incrementStartCount = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      savedTimers: s.savedTimers.map((t) =>
        t.id === id
          ? {
              ...t,
              startCount: t.startCount + 1,
              lastUsedAt: new Date().toISOString(),
            }
          : t,
      ),
    }));
  }, []);

  const resetStartCount = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      savedTimers: s.savedTimers.map((t) =>
        t.id === id ? { ...t, startCount: 0 } : t,
      ),
    }));
  }, []);

  const setBubbleOpacity = useCallback((value: number) => {
    const bubbleOpacity = Math.min(1, Math.max(MIN_BUBBLE_OPACITY, Math.round(value * 100) / 100));
    setState((s) => ({ ...s, bubbleOpacity }));
  }, []);

  const toggleShowStartCount = useCallback(() => {
    setState((s) => ({ ...s, showStartCount: !s.showStartCount }));
  }, []);

  const toggleVibrateOnFinish = useCallback(() => {
    setState((s) => ({ ...s, vibrateOnFinish: !s.vibrateOnFinish }));
  }, []);

  const setFloatOverApps = useCallback((value: boolean) => {
    setState((s) => ({ ...s, floatOverApps: value }));
  }, []);

  const markOverlayPrompted = useCallback(() => {
    setState((s) => ({ ...s, overlayPrompted: true }));
  }, []);

  const store: TimerStore = {
    ...state,
    loaded,
    addTimer,
    removeTimer,
    updateTimer,
    incrementStartCount,
    resetStartCount,
    setBubbleOpacity,
    toggleShowStartCount,
    toggleVibrateOnFinish,
    setFloatOverApps,
    markOverlayPrompted,
  };

  return React.createElement(TimerContext.Provider, { value: store }, children);
}

// ── Hook (drop-in replacement for Zustand's useTimerStore) ──────

export function useTimerStore<T = TimerStore>(
  selector?: (state: TimerStore) => T,
): T {
  const store = useContext(TimerContext);
  if (!store) {
    throw new Error("useTimerStore must be used within a TimerProvider");
  }
  if (selector) {
    return selector(store);
  }
  return store as unknown as T;
}
