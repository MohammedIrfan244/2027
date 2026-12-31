"use client";

import React, { useState } from "react";
import { Sparkles } from "lucide-react";

interface WoodenDoorScreenProps {
  guestName: string;
  onEnter: () => void;
}

export default function WoodenDoorScreen({
  guestName,
  onEnter,
}: WoodenDoorScreenProps) {
  const [opening, setOpening] = useState(false);

  const handleTap = () => {
    if (opening) return;
    setOpening(true);
    onEnter();
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#1C1917] p-6 transition-opacity duration-500 ${
        opening ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <p className="mb-4 font-mono text-xs font-bold uppercase tracking-widest text-[#EAB308]">
        Welcome, {guestName}
      </p>

      {/* Cartoony Wooden Door */}
      <button
        type="button"
        onClick={handleTap}
        aria-label="Tap the 2027 wooden door to enter"
        className={`group relative flex h-[380px] w-[240px] flex-col items-center justify-between border-[4px] border-[#1C1917] bg-[#8B5A2B] p-5 shadow-[8px_8px_0px_#000] transition-transform duration-500 sm:h-[420px] sm:w-[270px] ${
          opening ? "-rotate-y-45 scale-105" : "hover:-translate-y-1 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
        }`}
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, #8B5A2B 0px, #8B5A2B 44px, #6F4423 44px, #6F4423 48px)",
        }}
      >
        {/* Brass 2027 Plaque */}
        <div className="mt-2 border-[3px] border-[#1C1917] bg-[#EAB308] px-5 py-2 shadow-[3px_3px_0px_#1C1917]">
          <span className="font-display text-3xl font-black tracking-tight text-[#1C1917]">
            2027
          </span>
        </div>

        {/* Upper Wood Panel */}
        <div className="h-24 w-full border-[3px] border-[#1C1917] bg-[#754922]/85 shadow-inner" />

        {/* Brass Doorknob */}
        <div className="flex w-full items-center justify-end pr-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full border-[3px] border-[#1C1917] bg-[#EAB308] shadow-[2px_2px_0px_#1C1917]">
            <div className="h-2 w-2 rounded-full bg-[#1C1917]" />
          </div>
        </div>

        {/* Lower Wood Panel */}
        <div className="h-24 w-full border-[3px] border-[#1C1917] bg-[#754922]/85 shadow-inner" />

        {/* Festive Wreath / Tag */}
        <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap border-[3px] border-[#1C1917] bg-[#F5EFE6] px-4 py-1.5 font-display text-sm font-black text-[#1C1917] shadow-[3px_3px_0px_#000]">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-[#C83E37]" />
            Tap Door to Enter
          </span>
        </div>
      </button>

      <p className="mt-8 font-mono text-[11px] text-[#E6D5B8]/80">
        Sound turns on when you step inside
      </p>
    </div>
  );
}
