"use client";

import React, { useState } from "react";
import { GiftItem, UserProfile } from "@/types";
import { WRAP_STYLES } from "@/lib/constants";
import { Download, Gift, Sparkles, X } from "lucide-react";

interface KeepsakeCardModalProps {
  currentUser: UserProfile;
  receivedGifts: GiftItem[];
  onClose: () => void;
}

export default function KeepsakeCardModal({
  currentUser,
  receivedGifts,
  onClose,
}: KeepsakeCardModalProps) {
  const [downloading, setDownloading] = useState(false);

  const handleDownloadPng = () => {
    setDownloading(true);
    try {
      const width = 1080;
      const height = 1350;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // 1. Chalkboard Charcoal Outer Background
      ctx.fillStyle = "#1C1917";
      ctx.fillRect(0, 0, width, height);

      // 2. Warm Cream Cardstock Inner Sheet with Hard Shadow
      const pad = 56;
      const cardW = width - pad * 2;
      const cardH = height - pad * 2;

      ctx.fillStyle = "#000000";
      ctx.fillRect(pad + 14, pad + 14, cardW, cardH);

      ctx.fillStyle = "#F5EFE6";
      ctx.fillRect(pad, pad, cardW, cardH);
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#1C1917";
      ctx.strokeRect(pad, pad, cardW, cardH);

      // 3. "2027 PEOPLE" Stamp Badge (top-right tilted)
      ctx.save();
      ctx.translate(width - 210, 155);
      ctx.rotate(-0.08);
      ctx.fillStyle = "#000000";
      ctx.fillRect(-130 + 6, -42 + 6, 260, 84);
      ctx.fillStyle = "#C83E37";
      ctx.fillRect(-130, -42, 260, 84);
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#1C1917";
      ctx.strokeRect(-130, -42, 260, 84);
      ctx.fillStyle = "#F5EFE6";
      ctx.font = "900 32px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("2027 PEOPLE", 0, 2);
      ctx.restore();

      // 4. Header: Avatar + Name + Title
      ctx.fillStyle = "#1C1917";
      ctx.font = "bold 24px monospace";
      ctx.textAlign = "left";
      ctx.fillText("MIDNIGHT TABLE • NYE 2027", pad + 44, pad + 72);

      ctx.font = "900 58px Georgia, serif";
      ctx.fillText(`${currentUser.avatar} ${currentUser.name}`, pad + 44, pad + 145);

      ctx.fillStyle = "#2D5A27";
      ctx.font = "bold 26px sans-serif";
      ctx.fillText(
        `Received ${receivedGifts.length} ${
          receivedGifts.length === 1 ? "Midnight Gift" : "Midnight Gifts"
        }`,
        pad + 44,
        pad + 198
      );

      // Divider line
      ctx.beginPath();
      ctx.setLineDash([12, 10]);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(28,25,23,0.35)";
      ctx.moveTo(pad + 44, pad + 234);
      ctx.lineTo(width - pad - 44, pad + 234);
      ctx.stroke();
      ctx.setLineDash([]);

      // 5. Received Gifts Grid (up to 6 shown cleanly)
      const shownGifts = receivedGifts.slice(0, 6);
      if (shownGifts.length === 0) {
        ctx.fillStyle = "#E6D5B8";
        ctx.fillRect(pad + 44, pad + 280, cardW - 88, 220);
        ctx.lineWidth = 5;
        ctx.strokeStyle = "#1C1917";
        ctx.strokeRect(pad + 44, pad + 280, cardW - 88, 220);

        ctx.fillStyle = "#1C1917";
        ctx.font = "bold 32px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText("Happy New Year 2027!", width / 2, pad + 375);
        ctx.font = "22px monospace";
        ctx.fillText("Present at the table when the clock struck midnight.", width / 2, pad + 425);
      } else {
        const cols = 2;
        const gap = 28;
        const boxW = (cardW - 88 - gap) / cols;
        const boxH = 260;
        const startY = pad + 270;

        shownGifts.forEach((gift, idx) => {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const x = pad + 44 + col * (boxW + gap);
          const y = startY + row * (boxH + gap);

          const wrapSwatch =
            WRAP_STYLES.find((w) => w.id === gift.wrap_style)?.swatchColor ||
            "#D9B98A";

          // Hard shadow
          ctx.fillStyle = "#000000";
          ctx.fillRect(x + 8, y + 8, boxW, boxH);

          // Card surface
          ctx.fillStyle = wrapSwatch;
          ctx.fillRect(x, y, boxW, boxH);
          ctx.lineWidth = 5;
          ctx.strokeStyle = "#1C1917";
          ctx.strokeRect(x, y, boxW, boxH);

          // Ribbon cross
          ctx.fillStyle = "#C83E37";
          ctx.fillRect(x + boxW / 2 - 14, y, 28, boxH);
          ctx.fillRect(x, y + boxH / 2 - 14, boxW, 28);
          ctx.lineWidth = 3;
          ctx.strokeRect(x + boxW / 2 - 14, y, 28, boxH);
          ctx.strokeRect(x, y + boxH / 2 - 14, boxW, 28);

          // Name tag
          ctx.fillStyle = "#F5EFE6";
          ctx.fillRect(x + 18, y + boxH - 86, boxW - 36, 68);
          ctx.lineWidth = 4;
          ctx.strokeRect(x + 18, y + boxH - 86, boxW - 36, 68);

          ctx.fillStyle = "#1C1917";
          ctx.textAlign = "left";
          ctx.font = "bold 20px sans-serif";
          ctx.fillText(`From ${gift.sender_name}`, x + 32, y + boxH - 56);
          ctx.font = "italic 22px Georgia, serif";
          ctx.fillStyle = "#C83E37";
          ctx.fillText(
            (gift.signature || "Happy 2027!").slice(0, 22),
            x + 32,
            y + boxH - 30
          );
        });
      }

      // 6. Footer
      ctx.fillStyle = "#1C1917";
      ctx.textAlign = "center";
      ctx.font = "bold 22px monospace";
      ctx.fillText("HAPPY NEW YEAR 2027 • COLLECTED LIVE AT MIDNIGHT", width / 2, height - pad - 44);

      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `2027-people-${currentUser.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1C1917]/90 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="cardstock relative my-auto w-full max-w-md p-5 sm:p-6"
      >
        <button
          type="button"
          onClick={onClose}
          className="tactile-btn-sm absolute right-4 top-4 flex h-8 w-8 items-center justify-center bg-[#E6D5B8] text-[#1C1917]"
          aria-label="Close keepsake card"
        >
          <X className="h-4 w-4" />
        </button>

        {/* 2027 PEOPLE Stamp */}
        <div className="mb-4 flex items-start justify-between pr-10">
          <div>
            <span className="inline-block -rotate-2 border-2 border-[#1C1917] bg-[#C83E37] px-3 py-1 font-display text-sm font-black tracking-wider text-[#F5EFE6] shadow-[3px_3px_0px_#000]">
              2027 PEOPLE
            </span>
            <h2 className="mt-2 font-display text-2xl font-black text-[#1C1917]">
              {currentUser.avatar} {currentUser.name}
            </h2>
            <p className="font-mono text-xs text-[#2D5A27]">
              {receivedGifts.length} Midnight{" "}
              {receivedGifts.length === 1 ? "Gift" : "Gifts"} Received
            </p>
          </div>
        </div>

        {/* Gifts Preview */}
        {receivedGifts.length === 0 ? (
          <div className="border-2 border-dashed border-[#1C1917]/30 bg-[#E6D5B8] p-5 text-center">
            <Sparkles className="mx-auto h-6 w-6 text-[#C83E37]" />
            <p className="mt-1.5 font-display text-base font-bold text-[#1C1917]">
              Happy New Year 2027!
            </p>
            <p className="mt-0.5 font-mono text-xs text-[#1C1917]/75">
              You were here when the clock struck midnight.
            </p>
          </div>
        ) : (
          <div className="grid max-h-64 grid-cols-2 gap-2.5 overflow-y-auto pr-1">
            {receivedGifts.map((g) => (
              <div
                key={g.id}
                className="border-2 border-[#1C1917] bg-[#E6D5B8] p-2.5 shadow-[3px_3px_0px_#1C1917]"
              >
                <div className="flex items-center gap-1.5">
                  <Gift className="h-3.5 w-3.5 shrink-0 text-[#C83E37]" />
                  <span className="truncate font-sans text-xs font-bold text-[#1C1917]">
                    From {g.sender_name}
                  </span>
                </div>
                <p className="mt-1 truncate font-caveat text-base font-bold text-[#C83E37]">
                  {g.signature || "Happy 2027!"}
                </p>
              </div>
            ))}
          </div>
        )}

        <p className="mt-4 text-center font-mono text-[11px] text-[#1C1917]/70">
          Screenshot this card or download it as a PNG keepsake!
        </p>

        <button
          type="button"
          onClick={handleDownloadPng}
          disabled={downloading}
          className="tactile-btn mt-3 flex w-full items-center justify-center gap-2 bg-[#EAB308] px-5 py-3 font-display text-base font-black text-[#1C1917]"
        >
          <Download className="h-5 w-5" />
          {downloading ? "Creating Image..." : "Download 2027 PEOPLE Image"}
        </button>
      </div>
    </div>
  );
}
