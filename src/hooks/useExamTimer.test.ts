import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useExamTimer } from "./useExamTimer";

const advance = (milliseconds: number) =>
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });

describe("useExamTimer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("ne décompte pas tant qu’il n’est pas démarré", () => {
    const onTimeout = vi.fn();
    const { result } = renderHook(() => useExamTimer(onTimeout));

    advance(5000);

    expect(result.current.timeLeft).toBe(0);
    expect(onTimeout).not.toHaveBeenCalled();
  });

  it("décompte le temps écoulé depuis le démarrage", () => {
    const { result } = renderHook(() => useExamTimer(vi.fn()));

    act(() => result.current.start(15));
    advance(3200);

    expect(result.current.timeLeft).toBe(12);
    expect(result.current.timeTotal).toBe(15);
  });

  it("utilise la durée donnée au démarrage", () => {
    const onTimeout = vi.fn();
    const { result } = renderHook(() => useExamTimer(onTimeout));

    act(() => result.current.start(60));
    advance(15000);

    expect(result.current.timeLeft).toBe(45);
    expect(onTimeout).not.toHaveBeenCalled();
  });

  it("signale la fin du temps une seule fois", () => {
    const onTimeout = vi.fn();
    const { result } = renderHook(() => useExamTimer(onTimeout));

    act(() => result.current.start(15));
    advance(15000);

    expect(result.current.timeLeft).toBe(0);
    expect(result.current.isRunning).toBe(false);
    expect(onTimeout).toHaveBeenCalledTimes(1);

    advance(5000);
    expect(onTimeout).toHaveBeenCalledTimes(1);
  });

  it("reprend au temps restant après une pause", () => {
    const { result } = renderHook(() => useExamTimer(vi.fn()));

    act(() => result.current.start(15));
    advance(4000);
    act(() => result.current.pause());
    advance(10000);

    expect(result.current.timeLeft).toBe(11);

    act(() => result.current.resume());
    advance(1000);

    expect(result.current.timeLeft).toBe(10);
  });

  it("utilise la dernière version du rappel reçu", () => {
    const first = vi.fn();
    const last = vi.fn();
    const { result, rerender } = renderHook(
      ({ onTimeout }) => useExamTimer(onTimeout),
      { initialProps: { onTimeout: first } }
    );

    act(() => result.current.start(15));
    rerender({ onTimeout: last });
    advance(15000);

    expect(first).not.toHaveBeenCalled();
    expect(last).toHaveBeenCalledTimes(1);
  });

  it("repart pour une durée complète à chaque démarrage", () => {
    const { result } = renderHook(() => useExamTimer(vi.fn()));

    act(() => result.current.start(15));
    advance(9000);
    act(() => result.current.start(15));

    expect(result.current.timeLeft).toBe(15);

    advance(9000);
    expect(result.current.timeLeft).toBe(6);
  });
});
