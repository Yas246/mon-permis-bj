"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface ExamTimer {
  /** Secondes restantes, arrondies au supérieur. */
  timeLeft: number;
  /** Durée accordée à la question en cours. */
  timeTotal: number;
  /** Vrai tant que le chronomètre avance. */
  isRunning: boolean;
  /** Repart pour la durée donnée. */
  start: (seconds: number) => void;
  /** Arrête le chronomètre en mémorisant le temps restant. */
  pause: () => void;
  /** Reprend au temps restant au moment de la pause. */
  resume: () => void;
}

/**
 * Chronomètre d'examen basé sur l'horloge (et non sur un nombre de ticks) :
 * il ne dérive pas, et une pause reprend au temps restant.
 * Ne s'arrête pas tout seul : à la fin du temps, il appelle `onTimeout`,
 * à charge de l'appelant de repartir (ou de terminer l'examen).
 */
export function useExamTimer(onTimeout: () => void): ExamTimer {
  const [timeLeft, setTimeLeft] = useState(0);
  const [timeTotal, setTimeTotal] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const deadlineRef = useRef(0);
  const remainingRef = useRef(0);

  // Toujours la dernière version du rappel.
  const onTimeoutRef = useRef(onTimeout);
  useEffect(() => {
    onTimeoutRef.current = onTimeout;
  }, [onTimeout]);

  useEffect(() => {
    if (!isRunning) return;

    const tick = () => {
      const remaining = Math.max(0, deadlineRef.current - Date.now());
      remainingRef.current = remaining;
      setTimeLeft(Math.ceil(remaining / 1000));
      if (remaining === 0) {
        setIsRunning(false);
        onTimeoutRef.current();
      }
    };

    const intervalId = window.setInterval(tick, 200);
    return () => window.clearInterval(intervalId);
  }, [isRunning]);

  const start = useCallback((seconds: number) => {
    deadlineRef.current = Date.now() + seconds * 1000;
    remainingRef.current = seconds * 1000;
    setTimeTotal(seconds);
    setTimeLeft(seconds);
    setIsRunning(true);
  }, []);

  const pause = useCallback(() => {
    // Temps restant au moment précis de la pause.
    remainingRef.current = Math.max(0, deadlineRef.current - Date.now());
    setIsRunning(false);
  }, []);

  const resume = useCallback(() => {
    if (remainingRef.current <= 0) return;
    deadlineRef.current = Date.now() + remainingRef.current;
    setIsRunning(true);
  }, []);

  return { timeLeft, timeTotal, isRunning, start, pause, resume };
}
