export type SimMode = "real" | "custom";

export interface CountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  isGiftingUnlocked: boolean;
  isMidnight: boolean;
}

export function getTargetMidnightMs(): number {
  const override = process.env.NEXT_PUBLIC_NYE_TIME;
  if (override) {
    const parsed = new Date(override).getTime();
    if (!Number.isNaN(parsed)) return parsed;
  }
  // Local time 2027-01-01T00:00:00
  return new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
}

export function computeCountdown(
  effectiveNowMs: number,
  targetMidnightMs: number
): CountdownState {
  const diff = Math.max(0, targetMidnightMs - effectiveNowMs);
  const unlockWindowMs = 15 * 60 * 1000; // 11:45 PM (15 min before midnight)

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    totalMs: diff,
    isGiftingUnlocked: diff <= unlockWindowMs,
    isMidnight: diff === 0,
  };
}

export function formatPad(n: number): string {
  return String(n).padStart(2, "0");
}

export function formatMessageTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function formatClockTime(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
