"use client";

import React, { useState } from "react";
import MidnightCelebration from "@/components/MidnightCelebration";
import { CountdownState, formatPad } from "@/lib/time";
import { UserProfile } from "@/types";
import { Gift, Inbox, Lock, Sparkles, Unlock } from "lucide-react";

interface CountdownHeaderProps {
  countdown: CountdownState;
  currentUser: UserProfile | null;
  stashCount: number;
  unopenedCount: number;
  musicSlot?: React.ReactNode;
  onOpenGiftCreator: () => void;
  onOpenStash: () => void;
  onOpenReceived: () => void;
}

export default function CountdownHeader({
  countdown,
  currentUser,
  stashCount,
  unopenedCount,
  musicSlot,
  onOpenGiftCreator,
  onOpenStash,
  onOpenReceived,
}: CountdownHeaderProps) {
  const [previewCelebrate] = useState(
    () =>
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).has("celebrate")
  );
  const [dismissedShow, setDismissedShow] = useState(false);
  const showShow = (countdown.isMidnight || previewCelebrate) && !dismissedShow;

  return (
    <header className="space-y-3">
      {showShow && (
        <MidnightCelebration
          guestName={currentUser?.name}
          onClose={() => setDismissedShow(true)}
        />
      )}

      {/* Top Bar: Brand + User Badge + Desktop Gift Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 -rotate-2 items-center justify-center border-[3px] border-[#1C1917] bg-[#C83E37] font-display text-lg font-black text-[#F5EFE6] shadow-[3px_3px_0px_#000]">
            27
          </div>
          <div>
            <h1 className="font-display text-xl font-black leading-none tracking-tight text-[#F5EFE6] sm:text-2xl">
              Midnight Table
            </h1>
            <p className="font-mono text-[11px] text-[#E6D5B8]">
              NYE 2027 • LIVE GATHERING
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {musicSlot}
          {/* Desktop quick access to Gift Stash & Received Gifts */}
          <div className="hidden items-center gap-2 md:flex">
            <button
              type="button"
              onClick={onOpenStash}
              className="tactile-btn-sm flex items-center gap-1.5 bg-[#E6D5B8] px-3 py-1.5 font-mono text-xs font-bold text-[#1C1917]"
            >
              <Gift className="h-4 w-4 text-[#C83E37]" />
              <span>Stash</span>
              <span className="border border-[#1C1917] bg-[#F5EFE6] px-1.5 py-0.5 text-[10px]">
                {stashCount}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenReceived}
              className="tactile-btn-sm relative flex items-center gap-1.5 bg-[#F5EFE6] px-3 py-1.5 font-mono text-xs font-bold text-[#1C1917]"
            >
              <Inbox className="h-4 w-4 text-[#2D5A27]" />
              <span>Received</span>
              {unopenedCount > 0 && (
                <span className="border border-[#1C1917] bg-[#C83E37] px-1.5 py-0.5 text-[10px] text-[#F5EFE6]">
                  {unopenedCount} new
                </span>
              )}
            </button>
          </div>

          {currentUser && (
            <div className="flex items-center gap-2 border-2 border-[#1C1917] bg-[#E6D5B8] px-2.5 py-1 text-[#1C1917] shadow-[3px_3px_0px_#000]">
              <span className="text-lg leading-none">{currentUser.avatar}</span>
              <span className="max-w-[110px] truncate font-sans text-xs font-bold">
                {currentUser.name}
              </span>
              <span
                className="h-2.5 w-2.5 rounded-full border border-[#1C1917] bg-[#2D5A27]"
                title="Online"
              />
            </div>
          )}
        </div>
      </div>

      {/* Countdown Stage Card */}
      {countdown.isMidnight ? (
        <div
          className="relative overflow-hidden border-[3px] border-[#1C1917] px-5 py-7 text-center shadow-[5px_5px_0px_#000] sm:py-9"
          style={{
            background:
              "radial-gradient(1px 1px at 12% 28%,#fff,transparent 100%),radial-gradient(1px 1px at 82% 18%,#fff,transparent 100%),radial-gradient(1.5px 1.5px at 68% 70%,#F3D48A,transparent 100%),radial-gradient(1px 1px at 28% 78%,#fff,transparent 100%),radial-gradient(ellipse at 50% 120%,#2A2350,#070B1D 60%,#02030A)",
          }}
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-2 border border-[#E2B455]/40" />
          <h2 className="font-display text-sm font-medium uppercase tracking-[.4em] text-[#FFF8EC] sm:text-lg">
            Happy New Year
          </h2>
          <p className="bg-gradient-to-b from-[#FFF4CF] via-[#E2B455] to-[#9C6B1E] bg-clip-text font-display text-6xl font-black leading-none text-transparent sm:text-7xl">
            2027
          </p>
          <p className="mt-2 font-sans text-xs text-[#FFF8EC]/75 sm:text-sm">
            Raise a glass, send your wishes, and unwrap your midnight parcels.
          </p>
          <button
            type="button"
            onClick={() => setDismissedShow(false)}
            className="relative mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#E2B455]/60 bg-white/5 px-5 py-2 font-sans text-[11px] font-semibold uppercase tracking-[.2em] text-[#F3D48A] hover:bg-[#E2B455]/15"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Watch the sky again
          </button>
        </div>
      ) : (
        <div className="cardstock relative p-4 sm:p-5">
          <div
            aria-hidden="true"
            className="masking-tape absolute -top-3 left-6 h-6 w-20 -rotate-2"
          />
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-[#1C1917] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#EAB308]">
                  Countdown to 2027
                </span>
                {countdown.isGiftingUnlocked ? (
                  <span className="inline-flex items-center gap-1 border border-[#1C1917] bg-[#2D5A27] px-2 py-0.5 font-mono text-[10px] font-bold text-[#F5EFE6]">
                    <Unlock className="h-3 w-3" />
                    Gifting Unlocked!
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 border border-[#1C1917] bg-[#E6D5B8] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1C1917]">
                    <Lock className="h-3 w-3" />
                    Gifts unlock 11:45 PM
                  </span>
                )}
              </div>
              <p className="mt-1 font-display text-lg font-bold text-[#1C1917] sm:text-xl">
                Until the clock strikes midnight
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {(countdown.days > 0
                ? [
                    { label: "DAYS", value: countdown.days },
                    { label: "HRS", value: countdown.hours },
                    { label: "MIN", value: countdown.minutes },
                  ]
                : [
                    { label: "HRS", value: countdown.hours },
                    { label: "MIN", value: countdown.minutes },
                    { label: "SEC", value: countdown.seconds },
                  ]
              ).map((unit) => (
                <div
                  key={unit.label}
                  className="flex min-w-[64px] flex-col items-center border-[3px] border-[#1C1917] bg-[#1C1917] px-2.5 py-2 text-[#F5EFE6] shadow-[3px_3px_0px_#C83E37] sm:min-w-[74px]"
                >
                  <span className="font-display text-2xl font-black leading-none tabular-nums sm:text-3xl">
                    {formatPad(unit.value)}
                  </span>
                  <span className="mt-1 font-mono text-[10px] font-bold tracking-widest text-[#EAB308]">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Prep-Early UX Banner (before 11:45 PM) */}
      {!countdown.isGiftingUnlocked && (
        <div className="kraft-card flex items-center justify-between gap-3 p-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="text-xl leading-none">🎁</span>
            <p className="font-sans text-xs font-semibold leading-snug text-[#1C1917] sm:text-sm">
              Gifts unlock at <span className="font-mono font-bold">11:45 PM</span> — wrap yours early!{" "}
              <span className="font-mono font-bold">({stashCount} ready)</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenGiftCreator}
            className="tactile-btn-sm shrink-0 bg-[#C83E37] px-3 py-1.5 font-display text-xs font-bold text-[#F5EFE6]"
          >
            + Wrap Gift
          </button>
        </div>
      )}
    </header>
  );
}