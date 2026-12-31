"use client";

import React, { useEffect, useState } from "react";
import { PresenceUser } from "@/types";
import { Gift, Lock, MessageSquare, Sparkles, X } from "lucide-react";

interface PresenceStageProps {
  onlineUsers: PresenceUser[];
  currentUserId: string;
  isGiftingUnlocked: boolean;
  onSendWish: (target: PresenceUser) => void;
  onOpenDm: (target: PresenceUser) => void;
  onOpenGiftFlow: (target: PresenceUser) => void;
}

interface MenuState {
  user: PresenceUser;
  x: number;
  y: number;
  isMobileSheet: boolean;
}

export default function PresenceStage({
  onlineUsers,
  currentUserId,
  isGiftingUnlocked,
  onSendWish,
  onOpenDm,
  onOpenGiftFlow,
}: PresenceStageProps) {
  const [menu, setMenu] = useState<MenuState | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const handleAvatarInteract = (
    e: React.MouseEvent<HTMLButtonElement>,
    user: PresenceUser
  ) => {
    e.preventDefault();
    if (user.userId === currentUserId) return;

    const isMobile =
      typeof window !== "undefined" && window.innerWidth < 768;

    if (isMobile) {
      setMenu({ user, x: 0, y: 0, isMobileSheet: true });
      return;
    }

    const menuWidth = 240;
    const menuHeight = 210;
    const x = Math.min(e.clientX, window.innerWidth - menuWidth - 16);
    const y = Math.min(e.clientY, window.innerHeight - menuHeight - 16);

    setMenu({
      user,
      x: Math.max(12, x),
      y: Math.max(12, y),
      isMobileSheet: false,
    });
  };

  const otherCount = onlineUsers.filter(
    (u) => u.userId !== currentUserId
  ).length;

  return (
    <section className="cardstock relative p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2 border-b-2 border-dashed border-[#1C1917]/25 pb-2.5">
        <div>
          <h2 className="font-display text-lg font-black text-[#1C1917] sm:text-xl">
            Who&apos;s Here
          </h2>
          <p className="font-mono text-[11px] text-[#1C1917]/70">
            Tap someone to Wish, DM, or Gift
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 border-2 border-[#1C1917] bg-[#2D5A27] px-2.5 py-1 font-mono text-xs font-bold text-[#F5EFE6]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#EAB308]" />
          {onlineUsers.length} Online
        </span>
      </div>

      {onlineUsers.length === 0 ? (
        <div className="border-2 border-dashed border-[#1C1917]/30 bg-[#E6D5B8]/60 p-8 text-center">
          <p className="font-display text-base font-bold text-[#1C1917]">
            Setting the table...
          </p>
          <p className="mt-1 font-mono text-xs text-[#1C1917]/70">
            Waiting for Realtime Presence connection.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {onlineUsers.map((user, idx) => {
            const isSelf = user.userId === currentUserId;
            const tilt =
              idx % 3 === 0
                ? "-rotate-1"
                : idx % 3 === 1
                ? "rotate-1"
                : "rotate-0";

            return (
              <button
                key={user.userId}
                type="button"
                onClick={(e) => handleAvatarInteract(e, user)}
                onContextMenu={(e) => handleAvatarInteract(e, user)}
                disabled={isSelf}
                className={`group relative flex flex-col items-center border-[3px] border-[#1C1917] p-3 text-center transition-transform ${tilt} ${
                  isSelf
                    ? "cursor-default bg-[#EAB308]/40 shadow-[3px_3px_0px_#1C1917]"
                    : "cursor-pointer bg-[#E6D5B8] shadow-[4px_4px_0px_#1C1917] hover:-translate-y-0.5 hover:rotate-0 hover:bg-[#F5EFE6] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
                }`}
              >
                <div className="relative mb-2 flex h-14 w-14 items-center justify-center border-[3px] border-[#1C1917] bg-[#F5EFE6] text-3xl shadow-[2px_2px_0px_#1C1917]">
                  {user.avatar}
                  <span
                    className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-[#1C1917] bg-[#2D5A27]"
                    title="Online"
                  />
                </div>
                <span className="w-full truncate font-sans text-sm font-bold text-[#1C1917]">
                  {user.name}
                </span>
                <span className="mt-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#1C1917]/60">
                  {isSelf ? "You" : "Tap"}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {otherCount === 0 && onlineUsers.length > 0 && (
        <p className="mt-3 border-t-2 border-dashed border-[#1C1917]/20 pt-2.5 text-center font-mono text-xs text-[#1C1917]/70">
          Open this link in another tab or share with friends to see more guests!
        </p>
      )}

      {/* Interactive User Menu (Desktop Popover OR Mobile Bottom Sheet) */}
      {menu && (
        <div
          className="fixed inset-0 z-50 bg-[#1C1917]/40 md:bg-transparent"
          onClick={() => setMenu(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={
              menu.isMobileSheet
                ? undefined
                : { left: `${menu.x}px`, top: `${menu.y}px` }
            }
            className={
              menu.isMobileSheet
                ? "cardstock fixed inset-x-0 bottom-0 z-50 rounded-none border-b-0 p-5 pb-8"
                : "cardstock fixed z-50 w-60 p-3"
            }
          >
            <div className="mb-3 flex items-center justify-between border-b-2 border-dashed border-[#1C1917]/30 pb-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center border-2 border-[#1C1917] bg-[#EAB308] text-lg">
                  {menu.user.avatar}
                </span>
                <span className="truncate font-display text-base font-bold text-[#1C1917]">
                  {menu.user.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMenu(null)}
                className="p-1 text-[#1C1917]/70 hover:text-[#1C1917]"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  const target = menu.user;
                  setMenu(null);
                  onSendWish(target);
                }}
                className="tactile-btn-sm flex w-full items-center gap-2.5 bg-[#EAB308] px-3 py-2 text-left font-sans text-sm font-bold text-[#1C1917]"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>Send New Year Wish</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = menu.user;
                  setMenu(null);
                  onOpenDm(target);
                }}
                className="tactile-btn-sm flex w-full items-center gap-2.5 bg-[#F5EFE6] px-3 py-2 text-left font-sans text-sm font-bold text-[#1C1917] hover:bg-[#E6D5B8]"
              >
                <MessageSquare className="h-4 w-4 shrink-0 text-[#2D5A27]" />
                <span>Private DM</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = menu.user;
                  setMenu(null);
                  onOpenGiftFlow(target);
                }}
                className={`tactile-btn-sm flex w-full items-center justify-between gap-2 px-3 py-2 text-left font-sans text-sm font-bold ${
                  isGiftingUnlocked
                    ? "bg-[#C83E37] text-[#F5EFE6]"
                    : "bg-[#E6D5B8] text-[#1C1917]"
                }`}
              >
                <span className="flex items-center gap-2">
                  {isGiftingUnlocked ? (
                    <Gift className="h-4 w-4 shrink-0" />
                  ) : (
                    <Lock className="h-4 w-4 shrink-0 text-[#C83E37]" />
                  )}
                  <span>Send Gift</span>
                </span>
                {!isGiftingUnlocked && (
                  <span className="border border-[#1C1917] bg-[#F5EFE6] px-1.5 py-0.5 font-mono text-[9px] text-[#1C1917]">
                    11:45 PM
                  </span>
                )}
              </button>

              {!isGiftingUnlocked && (
                <p className="font-mono text-[10px] leading-tight text-[#1C1917]/70">
                  Unlocks at 11:45 PM — Prep in Stash first!
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
