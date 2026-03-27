import { useCallback, useEffect, useMemo, useState } from "react";

export type TimerPhase = "focus" | "break";

const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return minutes + ":" + seconds;
}

export function useTimer() {
  const [phase, setPhase] = useState<TimerPhase>("focus");
  const [secondsLeft, setSecondsLeft] = useState<number>(FOCUS_SECONDS);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [completedFocusSessions, setCompletedFocusSessions] = useState<number>(0);

  const currentPhaseSeconds = phase === "focus" ? FOCUS_SECONDS : BREAK_SECONDS;

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const id = window.setInterval(() => {
      setSecondsLeft((prev: number) => {
        if (prev > 1) {
          return prev - 1;
        }

        if (phase === "focus") {
          setCompletedFocusSessions((value) => value + 1);
        }

        const nextPhase: TimerPhase = phase === "focus" ? "break" : "focus";
        setPhase(nextPhase);
        return nextPhase === "focus" ? FOCUS_SECONDS : BREAK_SECONDS;
      });
    }, 1000);

    return () => {
      window.clearInterval(id);
    };
  }, [isRunning, phase]);

  const formattedTime = useMemo(() => formatTime(secondsLeft), [secondsLeft]);

  const start = useCallback(() => {
    setIsRunning(true);
  }, []);

  const pause = useCallback(() => {
    setIsRunning(false);
  }, []);

  const reset = useCallback(() => {
    setIsRunning(false);
    setSecondsLeft(currentPhaseSeconds);
  }, [currentPhaseSeconds]);

  const skipToFocus = useCallback(() => {
    setIsRunning(false);
    setPhase("focus");
    setSecondsLeft(FOCUS_SECONDS);
  }, []);

  const skipToBreak = useCallback(() => {
    setIsRunning(false);
    setPhase("break");
    setSecondsLeft(BREAK_SECONDS);
  }, []);

  return {
    phase,
    isRunning,
    secondsLeft,
    formattedTime,
    completedFocusSessions,
    start,
    pause,
    reset,
    skipToFocus,
    skipToBreak,
  };
}
