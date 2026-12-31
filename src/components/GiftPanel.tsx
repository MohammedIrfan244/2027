"use client";

import React from "react";
import { GiftItem, GiftPanelTab, PresenceUser } from "@/types";
import GiftParcel from "./GiftParcel";
import { Gift, Inbox, Lock, Plus, Send, Sparkles, Trash2, X } from "lucide-react";

interface GiftPanelProps {
  activeTab: GiftPanelTab;
  onChangeTab: (tab: GiftPanelTab) => void;
  isGiftingUnlocked: boolean;
  stashedGifts: GiftItem[];
  receivedGifts: GiftItem[];
  sendTarget: PresenceUser | null;
  onClearSendTarget: () => void;
  onOpenCreator: (directTarget?: PresenceUser | null) => void;
  onSendStashedGift: (gift: GiftItem, target: PresenceUser) => Promise<void>;
  onDeleteStashedGift: (giftId: string) => Promise<void>;
  onSelectReceivedGift: (gift: GiftItem) => void;
  onClose?: () => void;
}

export default function GiftPanel({
  activeTab,
  onChangeTab,
  isGiftingUnlocked,
  stashedGifts,
  receivedGifts,
  sendTarget,
  onClearSendTarget,
  onOpenCreator,
  onSendStashedGift,
  onDeleteStashedGift,
  onSelectReceivedGift,
  onClose,
}: GiftPanelProps) {
  const unopenedCount = receivedGifts.filter((g) => g.status === "sent").length;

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
        <div className="grid grid-cols-2 border-b-[3px] border-[#1C1917] bg-[#E6D5B8]">
          <button
            type="button"
            onClick={() => onChangeTab("stash")}
            className={`flex items-center justify-center gap-1.5 border-r-[3px] border-[#1C1917] px-3 py-2.5 font-display text-sm font-black ${
              activeTab === "stash"
                ? "bg-[#F5EFE6] text-[#1C1917]"
                : "bg-[#E6D5B8] text-[#1C1917]/70"
            }`}
          >
            <Gift className="h-4 w-4 text-[#C83E37]" />
            My Stash ({stashedGifts.length})
          </button>

          <button
            type="button"
            onClick={() => onChangeTab("received")}
            className={`flex items-center justify-center gap-1.5 px-3 py-2.5 font-display text-sm font-black ${
              activeTab === "received"
                ? "bg-[#F5EFE6] text-[#1C1917]"
                : "bg-[#E6D5B8] text-[#1C1917]/70"
            }`}
          >
            <Inbox className="h-4 w-4 text-[#2D5A27]" />
            Received
            {unopenedCount > 0 && (
              <span className="border border-[#1C1917] bg-[#C83E37] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#F5EFE6]">
                {unopenedCount}
              </span>
            )}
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
