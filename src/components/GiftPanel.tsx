"use client";

import React, { useState } from "react";
import { GiftBoxItem, GiftItem, GiftPanelTab, PresenceUser } from "@/types";
import GiftParcel from "./GiftParcel";
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Gift,
  Inbox,
  Lock,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

interface GiftPanelProps {
  activeTab: GiftPanelTab;
  onChangeTab: (tab: GiftPanelTab) => void;
  isGiftingUnlocked: boolean;
  stashedGifts: GiftItem[];
  receivedGifts: GiftItem[];
  giftBoxes: GiftBoxItem[];
  sendTarget: PresenceUser | null;
  onClearSendTarget: () => void;
  onOpenCreator: (directTarget?: PresenceUser | null) => void;
  onOpenBoxCreator: () => void;
  onSendStashedGift: (gift: GiftItem, target: PresenceUser) => Promise<void>;
  onDeleteStashedGift: (giftId: string) => Promise<void>;
  onDeleteGiftBox: (boxId: string) => Promise<void>;
  onSelectReceivedGift: (gift: GiftItem) => void;
  onClose?: () => void;
}

export default function GiftPanel({
  activeTab,
  onChangeTab,
  isGiftingUnlocked,
  stashedGifts,
  receivedGifts,
  giftBoxes,
  sendTarget,
  onClearSendTarget,
  onOpenCreator,
  onOpenBoxCreator,
  onSendStashedGift,
  onDeleteStashedGift,
  onDeleteGiftBox,
  onSelectReceivedGift,
  onClose,
}: GiftPanelProps) {
  const [copiedBoxId, setCopiedBoxId] = useState<string | null>(null);
  const unopenedCount = receivedGifts.filter((g) => g.status === "sent").length;

  const handleCopyBoxLink = async (boxId: string) => {
    const url = `${window.location.origin}/box/${boxId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedBoxId(boxId);
      setTimeout(() => setCopiedBoxId(null), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <section className="cardstock flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b-[3px] border-[#1C1917] bg-[#E6D5B8] px-4 py-3">
        <div className="flex items-center gap-2">
          <Gift className="h-5 w-5 text-[#C83E37]" />
          <h2 className="font-display text-lg font-black text-[#1C1917]">
            {sendTarget
              ? `Pick a Gift for ${sendTarget.name}`
              : "Gift Table"}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {sendTarget && (
            <button
              type="button"
              onClick={onClearSendTarget}
              className="tactile-btn-sm bg-[#F5EFE6] px-2 py-1 font-mono text-[11px] font-bold text-[#1C1917]"
            >
              Cancel Send
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="tactile-btn-sm flex h-8 w-8 items-center justify-center bg-[#F5EFE6] text-[#1C1917]"
              aria-label="Close gifts panel"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      {!sendTarget && (
        <div className="grid grid-cols-3 border-b-[3px] border-[#1C1917] bg-[#E6D5B8]">
          <button
            type="button"
            onClick={() => onChangeTab("stash")}
            className={`flex items-center justify-center gap-1 border-r-[3px] border-[#1C1917] px-2 py-2.5 font-display text-xs font-black sm:text-sm ${
              activeTab === "stash"
                ? "bg-[#F5EFE6] text-[#1C1917]"
                : "bg-[#E6D5B8] text-[#1C1917]/70"
            }`}
          >
            <Gift className="h-4 w-4 shrink-0 text-[#C83E37]" />
            <span>Stash ({stashedGifts.length})</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab("received")}
            className={`flex items-center justify-center gap-1 border-r-[3px] border-[#1C1917] px-2 py-2.5 font-display text-xs font-black sm:text-sm ${
              activeTab === "received"
                ? "bg-[#F5EFE6] text-[#1C1917]"
                : "bg-[#E6D5B8] text-[#1C1917]/70"
            }`}
          >
            <Inbox className="h-4 w-4 shrink-0 text-[#2D5A27]" />
            <span>Inbox</span>
            {unopenedCount > 0 && (
              <span className="border border-[#1C1917] bg-[#C83E37] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#F5EFE6]">
                {unopenedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onChangeTab("boxes")}
            className={`flex items-center justify-center gap-1 px-2 py-2.5 font-display text-xs font-black sm:text-sm ${
              activeTab === "boxes"
                ? "bg-[#F5EFE6] text-[#1C1917]"
                : "bg-[#E6D5B8] text-[#1C1917]/70"
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0 text-[#1C1917]" />
            <span>Boxes ({giftBoxes.length})</span>
          </button>
        </div>
      )}

      {/* Content */}
      <div className="p-4">
        {activeTab === "stash" || sendTarget ? (
          <div className="space-y-4">
            {!isGiftingUnlocked && (
              <div className="flex items-start gap-2.5 border-2 border-[#1C1917] bg-[#EAB308]/45 p-3">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#C83E37]" />
                <p className="font-sans text-xs font-bold leading-snug text-[#1C1917]">
                  Gifting is only available from 11:45 PM onwards — wrap some
                  gifts for your friends in the meantime!
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs text-[#1C1917]/75">
                {sendTarget
                  ? `Tap any wrapped gift below to send a copy to ${sendTarget.name}.`
                  : "Wrap gifts early — they stay in your stash so you can send them to multiple friends!"}
              </p>
              <button
                type="button"
                onClick={() => onOpenCreator(sendTarget)}
                className="tactile-btn-sm flex items-center gap-1.5 bg-[#C83E37] px-3 py-1.5 font-display text-xs font-bold text-[#F5EFE6]"
              >
                <Plus className="h-4 w-4" />
                {sendTarget ? "Create Quick Gift" : "Create a Gift"}
              </button>
            </div>

            {stashedGifts.length === 0 ? (
              <div className="border-2 border-dashed border-[#1C1917]/30 bg-[#E6D5B8]/50 p-6 text-center">
                <p className="font-display text-base font-bold text-[#1C1917]">
                  {sendTarget
                    ? "Your Gift Stash is empty!"
                    : "No wrapped gifts in your stash yet."}
                </p>
                <p className="mt-1 font-mono text-xs text-[#1C1917]/70">
                  {sendTarget
                    ? `Create a quick gift right now to send to ${sendTarget.name}.`
                    : "Click 'Create a Gift' to wrap a letter or photo."}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenCreator(sendTarget)}
                  className="tactile-btn mt-4 inline-flex items-center gap-2 bg-[#EAB308] px-4 py-2 font-display text-sm font-black text-[#1C1917]"
                >
                  <Sparkles className="h-4 w-4" />
                  {sendTarget
                    ? `Create & Send to ${sendTarget.name}`
                    : "Wrap Your First Gift"}
                </button>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {stashedGifts.map((gift, idx) => (
                  <div
                    key={gift.id}
                    className={`border-[3px] border-[#1C1917] bg-[#E6D5B8] p-3 shadow-[4px_4px_0px_#1C1917] ${
                      idx % 2 === 0 ? "-rotate-1" : "rotate-1"
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="truncate font-display text-sm font-black text-[#1C1917]">
                        {gift.label}
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="border border-[#1C1917] bg-[#F5EFE6] px-1.5 py-0.5 font-mono text-[10px] font-bold">
                          REUSABLE
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteStashedGift(gift.id)}
                          title="Delete from stash"
                          className="border border-[#1C1917] bg-[#F5EFE6] p-0.5 text-[#C83E37] hover:bg-[#C83E37] hover:text-[#F5EFE6]"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <GiftParcel
                      wrapStyle={gift.wrap_style}
                      ribbonStyle={gift.ribbon_style}
                      stickers={
                        Array.isArray(gift.stickers) ? gift.stickers : []
                      }
                      signature={gift.signature}
                      signatureFont={gift.signature_font}
                      compact
                    />

                    {sendTarget && (
                      <button
                        type="button"
                        onClick={() => onSendStashedGift(gift, sendTarget)}
                        className="tactile-btn-sm mt-3 flex w-full items-center justify-center gap-1.5 bg-[#2D5A27] px-3 py-2 font-display text-sm font-bold text-[#F5EFE6]"
                      >
                        <Send className="h-4 w-4" />
                        Send to {sendTarget.name}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === "boxes" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs text-[#1C1917]/75">
                Bundle gift wraps, photos, videos &amp; voice notes into a
                shareable flipbook link!
              </p>
              <button
                type="button"
                onClick={onOpenBoxCreator}
                className="tactile-btn-sm flex items-center gap-1.5 bg-[#2D5A27] px-3 py-1.5 font-display text-xs font-bold text-[#F5EFE6]"
              >
                <Plus className="h-4 w-4" />
                Create Gift Box
              </button>
            </div>

            {giftBoxes.length === 0 ? (
              <div className="border-2 border-dashed border-[#1C1917]/30 bg-[#E6D5B8]/50 p-6 text-center">
                <p className="font-display text-base font-bold text-[#1C1917]">
                  No Gift Boxes yet
                </p>
                <p className="mt-1 font-mono text-xs text-[#1C1917]/70">
                  Create a Gift Box to get a shareable book link for anyone.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {giftBoxes.map((box) => (
                  <div
                    key={box.id}
                    className="border-[3px] border-[#1C1917] bg-[#E6D5B8] p-3 shadow-[4px_4px_0px_#1C1917]"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-black text-[#1C1917]">
                          {box.title}
                        </p>
                        <p className="truncate font-mono text-[10px] text-[#1C1917]/70">
                          For {box.recipient_name} •{" "}
                          {Array.isArray(box.pages) ? box.pages.length : 0}{" "}
                          pages
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteGiftBox(box.id)}
                        className="border border-[#1C1917] bg-[#F5EFE6] p-1 text-[#C83E37] hover:bg-[#C83E37] hover:text-[#F5EFE6]"
                        title="Delete Gift Box"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyBoxLink(box.id)}
                        className="tactile-btn-sm flex flex-1 items-center justify-center gap-1 bg-[#EAB308] px-2.5 py-1.5 font-mono text-xs font-bold text-[#1C1917]"
                      >
                        {copiedBoxId === box.id ? (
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
                      <a
                        href={`/box/${box.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tactile-btn-sm flex items-center gap-1 bg-[#F5EFE6] px-2.5 py-1.5 font-mono text-xs font-bold text-[#1C1917]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {receivedGifts.length === 0 ? (
              <div className="border-2 border-dashed border-[#1C1917]/30 bg-[#E6D5B8]/50 p-8 text-center">
                <p className="font-display text-base font-bold text-[#1C1917]">
                  No gifts received yet
                </p>
                <p className="mt-1 font-mono text-xs text-[#1C1917]/70">
                  Gifts sent to you after 11:45 PM will appear right here.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {receivedGifts.map((gift, idx) => {
                  const isUnopened = gift.status === "sent";
                  return (
                    <button
                      key={gift.id}
                      type="button"
                      onClick={() => onSelectReceivedGift(gift)}
                      className={`tactile-btn bg-[#E6D5B8] p-3 text-left ${
                        idx % 2 === 0 ? "-rotate-1" : "rotate-1"
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="truncate font-display text-sm font-black text-[#1C1917]">
                          From {gift.sender_name}
                        </span>
                        <span
                          className={`border border-[#1C1917] px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                            isUnopened
                              ? "bg-[#C83E37] text-[#F5EFE6]"
                              : "bg-[#2D5A27] text-[#F5EFE6]"
                          }`}
                        >
                          {isUnopened ? "UNOPENED" : "OPENED"}
                        </span>
                      </div>

                      <GiftParcel
                        wrapStyle={gift.wrap_style}
                        ribbonStyle={gift.ribbon_style}
                        stickers={
                          Array.isArray(gift.stickers) ? gift.stickers : []
                        }
                        signature={gift.signature}
                        signatureFont={gift.signature_font}
                        fromName={gift.sender_name}
                        compact
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
