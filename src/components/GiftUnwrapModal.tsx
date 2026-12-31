"use client";

import React, { useState } from "react";
import confetti from "canvas-confetti";
import { GiftItem } from "@/types";
import { getSignatureFontClass } from "@/lib/constants";
import GiftParcel from "./GiftParcel";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileIcon,
  Gift,
  Link2,
  Sparkles,
  X,
} from "lucide-react";

interface GiftUnwrapModalProps {
  gift: GiftItem;
  onClose: () => void;
  onMarkOpened: (giftId: string) => Promise<void>;
}

const URL_REGEX = /(https?:\/\/[^\s]+)/g;

function renderMessageWithLinks(
  text: string,
  copiedUrl: string | null,
  onCopy: (url: string) => void
) {
  const parts = text.split(URL_REGEX);
  return parts.map((part, idx) => {
    if (/^https?:\/\//i.test(part)) {
      return (
        <span
          key={`${part}-${idx}`}
          className="inline-flex flex-wrap items-center gap-1.5 align-baseline"
        >
          <a
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#C83E37] underline decoration-2 underline-offset-2 hover:text-[#2D5A27]"
          >
            {part}
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
          <button
            type="button"
            onClick={() => onCopy(part)}
            className="inline-flex items-center gap-1 border border-[#1C1917] bg-[#F5EFE6] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#1C1917] hover:bg-[#EAB308]"
          >
            {copiedUrl === part ? (
              <>
                <Check className="h-2.5 w-2.5 text-[#2D5A27]" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-2.5 w-2.5" />
                Copy
              </>
            )}
          </button>
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function GiftUnwrapModal({
  gift,
  onClose,
  onMarkOpened,
}: GiftUnwrapModalProps) {
  const [unwrapping, setUnwrapping] = useState(false);
  const [isOpened, setIsOpened] = useState(gift.status === "opened");
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const fontClass = getSignatureFontClass(gift.signature_font);

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      setTimeout(() => setCopiedUrl(null), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleUnwrap = async () => {
    setUnwrapping(true);
    confetti({
      particleCount: 80,
      spread: 75,
      origin: { y: 0.6 },
      colors: ["#C83E37", "#EAB308", "#2D5A27", "#F5EFE6"],
    });

    setTimeout(async () => {
      await onMarkOpened(gift.id);
      setIsOpened(true);
      setUnwrapping(false);
    }, 380);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1C1917]/85 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="cardstock relative my-auto w-full max-w-lg p-5 sm:p-7"
      >
        <button
          type="button"
          onClick={onClose}
          className="tactile-btn-sm absolute right-4 top-4 flex h-8 w-8 items-center justify-center bg-[#E6D5B8] text-[#1C1917]"
          aria-label="Close gift"
        >
          <X className="h-4 w-4" />
        </button>

        {!isOpened ? (
          <div
            className={`space-y-5 transition-all duration-300 ${
              unwrapping ? "scale-105 opacity-40" : "scale-100 opacity-100"
            }`}
          >
            <div>
              <span className="inline-block bg-[#C83E37] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F5EFE6]">
                Wrapped Parcel
              </span>
              <h2 className="mt-1 font-display text-2xl font-black text-[#1C1917]">
                From {gift.sender_name}
              </h2>
            </div>

            <GiftParcel
              wrapStyle={gift.wrap_style}
              ribbonStyle={gift.ribbon_style}
              stickers={Array.isArray(gift.stickers) ? gift.stickers : []}
              signature={gift.signature}
              signatureFont={gift.signature_font}
              fromName={gift.sender_name}
            />

            <button
              type="button"
              onClick={handleUnwrap}
              disabled={unwrapping}
              className="tactile-btn flex w-full items-center justify-center gap-2 bg-[#EAB308] px-5 py-3.5 font-display text-lg font-black text-[#1C1917]"
            >
              <Gift className="h-5 w-5" />
              {unwrapping ? "Unwrapping..." : "Unwrap Gift!"}
            </button>
          </div>
        ) : (
          <div className="animate-gift-reveal space-y-4">
            <div className="border-b-2 border-dashed border-[#1C1917]/30 pb-3 pr-8">
              <span className="inline-flex items-center gap-1 bg-[#2D5A27] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F5EFE6]">
                <Sparkles className="h-3 w-3" />
                Unwrapped
              </span>
              <h2 className="mt-1 font-display text-2xl font-black text-[#1C1917]">
                A Gift from {gift.sender_name}
              </h2>
            </div>

            {gift.message_text && (
              <div className="border-[3px] border-[#1C1917] bg-[#E6D5B8] p-4 shadow-[3px_3px_0px_#1C1917]">
                <p className="whitespace-pre-wrap break-words font-sans text-base leading-relaxed text-[#1C1917]">
                  {renderMessageWithLinks(
                    gift.message_text,
                    copiedUrl,
                    handleCopy
                  )}
                </p>
                <p
                  className={`mt-4 text-right text-2xl text-[#C83E37] ${fontClass}`}
                >
                  — {gift.signature}
                </p>
              </div>
            )}

            {gift.media_url && gift.media_type === "link" && (
              <div className="space-y-2.5 border-[3px] border-[#1C1917] bg-[#E6D5B8] p-3.5 shadow-[3px_3px_0px_#1C1917]">
                <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#1C1917]/75">
                  <Link2 className="h-4 w-4 text-[#C83E37]" />
                  Attached Gift Link
                </div>
                <a
                  href={gift.media_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block truncate border-2 border-[#1C1917] bg-[#F5EFE6] px-3 py-2 font-mono text-xs font-bold text-[#C83E37] underline hover:bg-[#EAB308]/35"
                >
                  {gift.media_url}
                </a>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={gift.media_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tactile-btn-sm inline-flex items-center gap-1.5 bg-[#2D5A27] px-3 py-1.5 font-mono text-xs font-bold text-[#F5EFE6]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open in New Tab
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopy(gift.media_url!)}
                    className="tactile-btn-sm inline-flex items-center gap-1.5 bg-[#F5EFE6] px-3 py-1.5 font-mono text-xs font-bold text-[#1C1917]"
                  >
                    {copiedUrl === gift.media_url ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#2D5A27]" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Link
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {gift.media_url && gift.media_type !== "link" && (
              <div className="space-y-2 border-[3px] border-[#1C1917] bg-[#E6D5B8]/60 p-3">
                {gift.media_type === "image" && (
                  <img
                    src={gift.media_url}
                    alt="Gift attachment"
                    className="max-h-72 w-full border-2 border-[#1C1917] object-contain"
                  />
                )}
                {gift.media_type === "video" && (
                  <video
                    controls
                    src={gift.media_url}
                    className="max-h-72 w-full border-2 border-[#1C1917]"
                  />
                )}
                {gift.media_type === "audio" && (
                  <audio controls src={gift.media_url} className="w-full" />
                )}
                {gift.media_type === "file" && (
                  <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#1C1917]">
                    <FileIcon className="h-4 w-4" />
                    <span>Attached Gift File</span>
                  </div>
                )}

                <a
                  href={gift.media_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="tactile-btn-sm inline-flex items-center gap-1.5 bg-[#F5EFE6] px-3 py-1.5 font-mono text-xs font-bold text-[#1C1917]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Media
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
