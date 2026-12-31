"use client";

import React from "react";
import { WishPayload } from "@/types";
import { Sparkles, X } from "lucide-react";

interface WishOverlayProps {
  wishes: WishPayload[];
  onDismiss: (id: string) => void;
}

export default function WishOverlay({ wishes, onDismiss }: WishOverlayProps) {
  if (wishes.length === 0) return null;

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3">
      {wishes.map((wish) => (
        <div
          key={wish.id}
          className="postage-stamp stamp-perforation animate-stamp-drop pointer-events-auto relative p-5"
        >
          <button
            type="button"
            onClick={() => onDismiss(wish.id)}
            className="absolute right-3 top-3 border border-[#1C1917] bg-[#E6D5B8] p-0.5 text-[#1C1917] hover:bg-[#C83E37] hover:text-[#F5EFE6]"
            aria-label="Dismiss wish"
          >
            <X className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center border-[3px] border-[#1C1917] bg-[#EAB308] text-2xl shadow-[2px_2px_0px_#1C1917]">
              {wish.senderAvatar}
            </div>
            <div className="pr-4">
              <div className="inline-flex items-center gap-1 bg-[#C83E37] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#F5EFE6]">
                <Sparkles className="h-3 w-3" />
                Live Wish Stamp
              </div>
              <p className="mt-1.5 font-display text-lg font-black leading-tight text-[#1C1917]">
                Happy New Year!
              </p>
              <p className="mt-0.5 font-caveat text-xl font-bold text-[#C83E37]">
                — by {wish.senderName}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
