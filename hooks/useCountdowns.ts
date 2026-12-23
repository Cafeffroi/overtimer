import { useCallback, useEffect, useRef, useState } from "react";

export type CountdownStatus = "idle" | "running" | "paused" | "finished";

export interface Countdown {
  key: string;
  savedTimerId: string | null;
  label: string;
  totalMs: number;
  remainingMs: number;
  status: CountdownStatus;
  endTime: number;
  floatVisible: boolean;
  alerting: boolean;
}

interface AddCountdownInput {
  savedTimerId: string | null;
  label: string;
  durationMs: number;
  autoStart?: boolean;
}

interface UseCountdownsOptions {
  onFinish?: (countdown: Countdown) => void;
  alertOnFinish?: boolean;
}

let keySeq = 0;

export function useCountdowns(options?: UseCountdownsOptions) {
  const [countdowns, setCountdowns] = useState<Countdown[]>([]);
  const ref = useRef<Countdown[]>([]);
  const onFinishRef = useRef(options?.onFinish);
  onFinishRef.current = options?.onFinish;
  const alertOnFinishRef = useRef(options?.alertOnFinish ?? false);
  alertOnFinishRef.current = options?.alertOnFinish ?? false;

  const commit = useCallback((next: Countdown[]) => {
    ref.current = next;
    setCountdowns(next);
  }, []);

  const update = useCallback(
    (key: string, fn: (c: Countdown) => Countdown) => {
      commit(ref.current.map((c) => (c.key === key ? fn(c) : c)));
    },
    [commit],
  );

  const hasRunning = countdowns.some((c) => c.status === "running");

  useEffect(() => {
    if (!hasRunning) return;
    const id = setInterval(() => {
      const now = Date.now();
      const finished: Countdown[] = [];
      const next = ref.current.map((c) => {
        if (c.status !== "running") return c;
        const remainingMs = Math.max(0, c.endTime - now);
        if (remainingMs > 0) return { ...c, remainingMs };
        const done: Countdown = {
          ...c,
          remainingMs: 0,
          status: "finished",
          alerting: alertOnFinishRef.current,
        };
        finished.push(done);
        return done;
      });
      commit(next);
      finished.forEach((c) => onFinishRef.current?.(c));
    }, 50);
    return () => clearInterval(id);
  }, [hasRunning, commit]);

  const add = useCallback(
    ({ savedTimerId, label, durationMs, autoStart = false }: AddCountdownInput) => {
      const key = `cd-${Date.now()}-${keySeq++}`;
      commit([
        ...ref.current,
        {
          key,
          savedTimerId,
          label,
          totalMs: durationMs,
          remainingMs: durationMs,
          status: autoStart ? "running" : "idle",
          endTime: autoStart ? Date.now() + durationMs : 0,
          floatVisible: autoStart,
          alerting: false,
        },
      ]);
      return key;
    },
    [commit],
  );

  const start = useCallback(
    (key: string) =>
      update(key, (c) =>
        c.remainingMs <= 0 || c.status === "running"
          ? c
          : {
              ...c,
              status: "running",
              endTime: Date.now() + c.remainingMs,
              floatVisible: c.status === "idle" ? true : c.floatVisible,
            },
      ),
    [update],
  );

  const pause = useCallback(
    (key: string) =>
      update(key, (c) =>
        c.status !== "running"
          ? c
          : { ...c, status: "paused", remainingMs: Math.max(0, c.endTime - Date.now()) },
      ),
    [update],
  );

  const reset = useCallback(
    (key: string) =>
      update(key, (c) => ({ ...c, status: "idle", remainingMs: c.totalMs, alerting: false })),
    [update],
  );

  const rewind = useCallback(
    (key: string) =>
      update(key, (c) => ({ ...c, status: "paused", remainingMs: c.totalMs, alerting: false })),
    [update],
  );

  const restart = useCallback(
    (key: string) =>
      update(key, (c) => ({
        ...c,
        status: "running",
        remainingMs: c.totalMs,
        endTime: Date.now() + c.totalMs,
        alerting: false,
      })),
    [update],
  );

  const acknowledge = useCallback(
    (key: string) => update(key, (c) => ({ ...c, alerting: false })),
    [update],
  );

  const applyExternal = useCallback(
    (key: string, patch: Pick<Countdown, "status" | "remainingMs" | "endTime" | "alerting" | "floatVisible">) =>
      update(key, (c) => ({ ...c, ...patch })),
    [update],
  );

  const remove = useCallback(
    (key: string) => commit(ref.current.filter((c) => c.key !== key)),
    [commit],
  );

  const setFloatVisible = useCallback(
    (key: string, floatVisible: boolean) => update(key, (c) => ({ ...c, floatVisible })),
    [update],
  );

  return {
    countdowns,
    add,
    start,
    pause,
    reset,
    rewind,
    restart,
    acknowledge,
    applyExternal,
    remove,
    setFloatVisible,
  };
}
