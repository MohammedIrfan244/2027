"use client";

import React from "react";
import {
  getRibbonConfig,
  getSignatureFontClass,
  getWrapClass,
} from "@/lib/constants";

interface GiftParcelProps {
  wrapStyle: string;
  ribbonStyle: string;
  stickers: string[];
  signature: string;
  signatureFont: string;
  fromName?: string;
  compact?: boolean;
}

const STICKER_POSITIONS = [
  "top-2.5 left-2.5 -rotate-12",
  "top-2.5 right-2.5 rotate-12",
  "bottom-12 left-3 rotate-6",
  "bottom-12 right-3 -rotate-6",
  "top-1/3 left-3 -rotate-6",
  "top-1/3 right-3 rotate-6",
];

export default function GiftParcel({
  wrapStyle,
  ribbonStyle,
  stickers,
  signature,
  signatureFont,
  fromName,
  compact = false,
}: GiftParcelProps) {
  const wrapClass = getWrapClass(wrapStyle);
  const ribbon = getRibbonConfig(ribbonStyle);
  const fontClass = getSignatureFontClass(signatureFont);

  return (
    <div
      className={`relative overflow-hidden border-[3px] border-[#1C1917] shadow-[5px_5px_0px_#000] ${wrapClass} ${
        compact ? "h-44 w-full" : "h-60 w-full"
      }`}
    >
      {/* Vertical Ribbon */}
      <div
        aria-hidden="true"
        className={`absolute inset-y-0 left-1/2 w-7 -translate-x-1/2 border-x-2 border-[#1C1917] ${ribbon.bgClass}`}
      />
      {/* Horizontal Ribbon */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-1/2 h-7 -translate-y-1/2 border-y-2 border-[#1C1917] ${ribbon.bgClass}`}
      />

      {/* Chunky Wax Seal / Stamp in Center */}
      <div
        aria-hidden="true"
        className={`absolute left-1/2 top-1/2 z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] border-[#1C1917] font-display text-xs font-black shadow-[2px_2px_0px_#000] ${ribbon.sealClass}`}
      >
        2027
      </div>

      {/* Decorative Stickers */}
      {stickers.slice(0, 6).map((sticker, idx) => (
        <span
          key={`${sticker}-${idx}`}
          className={`pointer-events-none absolute z-10 select-none border-2 border-[#1C1917] bg-[#F5EFE6] px-1.5 py-0.5 text-sm font-bold text-[#1C1917] shadow-[2px_2px_0px_#000] ${
            STICKER_POSITIONS[idx % STICKER_POSITIONS.length]
          }`}
        >
          {sticker}
        </span>
      ))}

      {/* Pinned Paper Name Tag with Handwritten Signature */}
      <div className="absolute bottom-2.5 right-2.5 z-20 max-w-[78%] -rotate-2 border-2 border-[#1C1917] bg-[#F5EFE6] px-3 py-1.5 text-[#1C1917] shadow-[3px_3px_0px_#000]">
        <div
          aria-hidden="true"
          className="absolute -top-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-[#1C1917] bg-[#C83E37]"
        />
        {fromName && (
          <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#1C1917]/70">
            From {fromName}
          </p>
        )}
        <p
          className={`truncate text-lg leading-tight text-[#1C1917] ${fontClass}`}
        >
          {signature || "Happy 2027!"}
        </p>
      </div>
    </div>
  );
}
