"use client";

import React, { useState } from "react";
import { formatClockTime } from "@/lib/time";
import { Clock, Flame, Gift, Lock, RotateCcw, Trash2 } from "lucide-react";

interface DevTestBarProps {
  targetMidnightMs: number;
  effectiveNowMs: number;
  isSimulated: boolean;
  onSetSimulatedTime: (simulatedMs: number) => void;
  onResetRealTime: () => void;
  onClearAllDatabase: () => Promise<void>;
}

export default function DevTestBar({
  targetMidnightMs,
  effectiveNowMs,
  isSimulated,
  onSetSimulatedTime,
  onResetRealTime,
  onClearAllDatabase,
}: DevTestBarProps) {
  const [timeInput, setTimeInput] = useState("23:44:50");
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [wiping, setWiping] = useState(false);

  const setOffsetBeforeMidnight = (secondsBeforeMidnight: number) => {
    onSetSimulatedTime(targetMidnightMs - secondsBeforeMidnight * 1000);
  };

  const handleApplyCustomTime = (val: string) => {
    setTimeInput(val);
    const parts = val.split(":").map(Number);
    if (parts.length < 2 || parts.some(Number.isNaN)) return;
    const [hh, mm, ss = 0] = parts;

    const d = new Date(targetMidnightMs);
    if (hh === 0 && mm < 30) {
      // Early morning Jan 1 (00:00 - 00:29)
      d.setHours(hh, mm, ss, 0);
    } else {
      // Dec 31 evening
      d.setDate(d.getDate() - 1);
      d.setHours(hh, mm, ss, 0);
    }
    onSetSimulatedTime(d.getTime());
  };

  return (
    <div className="fixed bottom-20 right-3 z-40 flex max-w-[calc(100vw-1.5rem)] flex-col gap-2 border-[3px] border-[#1C1917] bg-[#EAB308] p-2.5 text-[#1C1917] shadow-[4px_4px_0px_#000] md:bottom-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="bg-[#1C1917] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#EAB308]">
          CLOCK SIMULATOR
        </span>
        <span className="flex items-center gap-1 font-mono text-xs font-bold tabular-nums">
          <Clock className="h-3.5 w-3.5" />
          {formatClockTime(effectiveNowMs)}
          {isSimulated ? " (SIM)" : " (REAL)"}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setOffsetBeforeMidnight(20 * 60)}
          className="tactile-btn-sm flex items-center gap-1 bg-[#F5EFE6] px-2 py-1 font-mono text-[10px] font-bold text-[#1C1917]"
        >
          <Lock className="h-3 w-3" />
          11:40 PM
        </button>

        <button
          type="button"
          onClick={() => setOffsetBeforeMidnight(15 * 60)}
          className="tactile-btn-sm flex items-center gap-1 bg-[#2D5A27] px-2 py-1 font-mono text-[10px] font-bold text-[#F5EFE6]"
        >
          <Gift className="h-3 w-3" />
          11:45 PM
        </button>

        <button
          type="button"
          onClick={() => setOffsetBeforeMidnight(120)}
          className="tactile-btn-sm bg-[#E6D5B8] px-2 py-1 font-mono text-[10px] font-bold text-[#1C1917]"
          title="2s before The Final Countdown starts (23:58:02)"
        >
          11:58:00 (Song)
        </button>

        <button
          type="button"
          onClick={() => setOffsetBeforeMidnight(10)}
          className="tactile-btn-sm bg-[#E6D5B8] px-2 py-1 font-mono text-[10px] font-bold text-[#1C1917]"
        >
          11:59:50
        </button>

        <button
          type="button"
          onClick={() => setOffsetBeforeMidnight(0)}
          className="tactile-btn-sm flex items-center gap-1 bg-[#C83E37] px-2 py-1 font-mono text-[10px] font-bold text-[#F5EFE6]"
        >
          <Flame className="h-3 w-3" />
          Midnight
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        <input
          type="time"
          step="1"
          value={timeInput}
          onChange={(e) => handleApplyCustomTime(e.target.value)}
          className="border-2 border-[#1C1917] bg-[#F5EFE6] px-2 py-0.5 font-mono text-xs font-bold text-[#1C1917]"
          aria-label="Set simulated clock time"
        />
        <button
          type="button"
          onClick={() => handleApplyCustomTime(timeInput)}
          className="tactile-btn-sm bg-[#1C1917] px-2 py-1 font-mono text-[10px] font-bold text-[#F5EFE6]"
        >
          Set
        </button>
        {isSimulated && (
          <button
            type="button"
            onClick={onResetRealTime}
            className="tactile-btn-sm ml-auto flex items-center gap-1 bg-[#E6D5B8] px-2 py-1 font-mono text-[10px] font-bold text-[#1C1917]"
            title="Return to real clock"
          >
            <RotateCcw className="h-3 w-3" />
            Real
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t-2 border-dashed border-[#1C1917]/30 pt-2">
        <span className="font-mono text-[10px] font-bold text-[#1C1917]/75">
          PROD PREP:
        </span>
        {!confirmWipe ? (
          <button
            type="button"
            onClick={() => setConfirmWipe(true)}
            className="tactile-btn-sm flex items-center gap-1 bg-[#F5EFE6] px-2 py-1 font-mono text-[10px] font-bold text-[#C83E37]"
          >
            <Trash2 className="h-3 w-3" />
            Clear All DB Data
          </button>
        ) : (
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={wiping}
              onClick={async () => {
                setWiping(true);
                await onClearAllDatabase();
                setWiping(false);
                setConfirmWipe(false);
              }}
              className="tactile-btn-sm bg-[#C83E37] px-2 py-1 font-mono text-[10px] font-bold text-[#F5EFE6]"
            >
              {wiping ? "Clearing..." : "Confirm Wipe All"}
            </button>
            <button
              type="button"
              disabled={wiping}
              onClick={() => setConfirmWipe(false)}
              className="tactile-btn-sm bg-[#E6D5B8] px-2 py-1 font-mono text-[10px] font-bold text-[#1C1917]"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
