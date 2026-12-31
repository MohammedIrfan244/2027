"use client";

import React, { useRef, useState } from "react";
import {
  GIFT_STICKERS,
  MAX_FILE_SIZE_LABEL,
  RIBBON_STYLES,
  SIGNATURE_FONTS,
  WRAP_STYLES,
} from "@/lib/constants";
import { uploadMediaFile, validateFileSize } from "@/lib/storage";
import {
  MediaType,
  PresenceUser,
  RibbonStyleId,
  SignatureFontId,
  UserProfile,
  WrapStyleId,
} from "@/types";
import GiftParcel from "./GiftParcel";
import { Link2, Paperclip, Sparkles, X } from "lucide-react";

interface GiftCreatorModalProps {
  currentUser: UserProfile;
  directRecipient?: PresenceUser | null;
  onClose: () => void;
  onSaveGift: (payload: {
    label: string;
    wrap_style: WrapStyleId;
    ribbon_style: RibbonStyleId;
    stickers: string[];
    signature: string;
    signature_font: SignatureFontId;
    message_text: string | null;
    media_url: string | null;
    media_type: MediaType | null;
    recipient?: PresenceUser | null;
  }) => Promise<void>;
}

export default function GiftCreatorModal({
  currentUser,
  directRecipient,
  onClose,
  onSaveGift,
}: GiftCreatorModalProps) {
  const [label, setLabel] = useState(
    directRecipient ? `For ${directRecipient.name}` : ""
  );
  const [messageText, setMessageText] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [wrapStyle, setWrapStyle] = useState<WrapStyleId>("kraft");
  const [ribbonStyle, setRibbonStyle] = useState<RibbonStyleId>("crimson");
  const [stickers, setStickers] = useState<string[]>(["✨", "🥂"]);
  const [signature, setSignature] = useState(currentUser.name);
  const [signatureFont, setSignatureFont] =
    useState<SignatureFontId>("caveat");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const toggleSticker = (s: string) => {
    setStickers((prev) =>
      prev.includes(s)
        ? prev.filter((item) => item !== s)
        : prev.length < 6
        ? [...prev, s]
        : prev
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeErr = validateFileSize(file);
    if (sizeErr) {
      setError(sizeErr);
      e.target.value = "";
      return;
    }
    setMediaFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedLabel = label.trim();
    const trimmedMsg = messageText.trim();
    const trimmedLink = linkUrl.trim();

    if (!trimmedLabel) {
      setError("Give this gift a short name so you recognize it.");
      return;
    }
    if (!trimmedMsg && !mediaFile && !trimmedLink) {
      setError("Add a letter, a link, or attach a media file inside the gift!");
      return;
    }

    let normalizedLink = trimmedLink;
    if (normalizedLink && !/^https?:\/\//i.test(normalizedLink)) {
      normalizedLink = `https://${normalizedLink}`;
    }

    setSaving(true);
    try {
      let mediaUrl: string | null = null;
      let mediaType: MediaType | null = null;
      let finalMsg = trimmedMsg;

      if (mediaFile) {
        const uploaded = await uploadMediaFile(mediaFile);
        mediaUrl = uploaded.url;
        mediaType = uploaded.mediaType;
        if (normalizedLink) {
          finalMsg = finalMsg
            ? `${finalMsg}\n\n${normalizedLink}`
            : normalizedLink;
        }
      } else if (normalizedLink) {
        mediaUrl = normalizedLink;
        mediaType = "link";
      }

      await onSaveGift({
        label: trimmedLabel,
        wrap_style: wrapStyle,
        ribbon_style: ribbonStyle,
        stickers,
        signature: signature.trim() || currentUser.name,
        signature_font: signatureFont,
        message_text: finalMsg || null,
        media_url: mediaUrl,
        media_type: mediaType,
        recipient: directRecipient ?? null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save gift.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1C1917]/85 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="cardstock relative my-auto max-h-[92vh] w-full max-w-3xl overflow-y-auto p-5 sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between border-b-2 border-dashed border-[#1C1917]/30 pb-3">
          <div>
            <span className="inline-block bg-[#C83E37] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F5EFE6]">
              {directRecipient
                ? `Quick Gift → ${directRecipient.name}`
                : "Gift Wrapping Bench"}
            </span>
            <h2 className="mt-1 font-display text-2xl font-black text-[#1C1917]">
              Wrap a Midnight Parcel
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="tactile-btn-sm flex h-9 w-9 items-center justify-center bg-[#E6D5B8] text-[#1C1917]"
            aria-label="Close gift creator"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-6 md:grid-cols-2">
          {/* Left Column: Live Visual Preview + Signature */}
          <div className="space-y-4">
            <div>
              <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#1C1917]/75">
                Live Parcel Preview
              </span>
              <GiftParcel
                wrapStyle={wrapStyle}
                ribbonStyle={ribbonStyle}
                stickers={stickers}
                signature={signature}
                signatureFont={signatureFont}
                fromName={currentUser.name}
              />
            </div>

            <div>
              <label className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#1C1917]">
                Handwritten Tag Signature
              </label>
              <input
                type="text"
                maxLength={32}
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                placeholder="Your signature"
                className="w-full border-2 border-[#1C1917] bg-[#E6D5B8] px-3 py-2 font-sans text-sm font-semibold text-[#1C1917] focus:bg-[#F5EFE6] focus:outline-none"
              />
              <div className="mt-2 grid grid-cols-3 gap-2">
                {SIGNATURE_FONTS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSignatureFont(f.id)}
                    className={`tactile-btn-sm px-2 py-1.5 text-base ${f.className} ${
                      signatureFont === f.id
                        ? "bg-[#EAB308] text-[#1C1917]"
                        : "bg-[#F5EFE6] text-[#1C1917]"
                    }`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#1C1917]">
                Stickers & Stamps (up to 6)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {GIFT_STICKERS.map((s) => {
                  const active = stickers.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleSticker(s)}
                      className={`tactile-btn-sm px-2.5 py-1 text-sm font-bold ${
                        active
                          ? "bg-[#EAB308] text-[#1C1917]"
                          : "bg-[#E6D5B8] text-[#1C1917]/75"
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Content, Wrap, Ribbon */}
          <div className="space-y-4">
            <div>
              <label className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#1C1917]">
                Gift Name (only you see this)
              </label>
              <input
                type="text"
                maxLength={40}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Midnight surprise"
                className="w-full border-2 border-[#1C1917] bg-[#E6D5B8] px-3 py-2 font-sans text-sm font-semibold text-[#1C1917] focus:bg-[#F5EFE6] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#1C1917]">
                Letter / Card Inside
              </label>
              <textarea
                rows={4}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Write your New Year's letter..."
                className="w-full border-2 border-[#1C1917] bg-[#E6D5B8] p-3 font-sans text-sm text-[#1C1917] focus:bg-[#F5EFE6] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#1C1917]">
                Attach a Link (Optional)
              </label>
              <div className="flex items-center border-2 border-[#1C1917] bg-[#E6D5B8] px-3 focus-within:bg-[#F5EFE6]">
                <Link2 className="mr-2 h-4 w-4 shrink-0 text-[#1C1917]/70" />
                <input
                  type="text"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://... (playlist, album, video)"
                  className="w-full bg-transparent py-2 font-sans text-sm text-[#1C1917] placeholder:text-[#1C1917]/50 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <span className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#1C1917]">
                Attach Media (Optional, max {MAX_FILE_SIZE_LABEL})
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*,audio/*,.pdf,.txt,.zip"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="tactile-btn-sm flex items-center gap-1.5 bg-[#E6D5B8] px-3 py-1.5 font-mono text-xs font-bold text-[#1C1917]"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  {mediaFile ? "Change File" : "Attach Photo / Video / Audio"}
                </button>
                {mediaFile && (
                  <button
                    type="button"
                    onClick={() => {
                      setMediaFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="font-mono text-xs font-bold text-[#C83E37] underline"
                  >
                    Remove
                  </button>
                )}
              </div>
              {mediaFile && (
                <p className="mt-1 truncate font-mono text-[11px] text-[#2D5A27]">
                  ✓ {mediaFile.name} (
                  {(mediaFile.size / (1024 * 1024)).toFixed(2)} MB)
                </p>
              )}
            </div>

            <div>
              <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#1C1917]">
                Wrapping Paper
              </span>
              <div className="grid grid-cols-3 gap-2">
                {WRAP_STYLES.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setWrapStyle(w.id)}
                    className={`tactile-btn-sm flex items-center gap-2 px-2 py-1.5 text-left font-mono text-[11px] font-bold ${
                      wrapStyle === w.id
                        ? "bg-[#EAB308] text-[#1C1917]"
                        : "bg-[#F5EFE6] text-[#1C1917]"
                    }`}
                  >
                    <span
                      className={`h-4 w-4 shrink-0 border border-[#1C1917] ${w.className}`}
                    />
                    <span className="truncate">{w.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#1C1917]">
                Ribbon & Wax Seal
              </span>
              <div className="flex flex-wrap gap-2">
                {RIBBON_STYLES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRibbonStyle(r.id)}
                    className={`tactile-btn-sm flex items-center gap-1.5 px-2.5 py-1 font-mono text-[11px] font-bold ${
                      ribbonStyle === r.id
                        ? "bg-[#1C1917] text-[#F5EFE6]"
                        : "bg-[#F5EFE6] text-[#1C1917]"
                    }`}
                  >
                    <span
                      className={`h-3 w-3 rounded-full border border-[#1C1917] ${r.bgClass}`}
                    />
                    {r.name}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p className="border-2 border-[#1C1917] bg-[#C83E37]/15 p-2 font-mono text-xs font-bold text-[#C83E37]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="tactile-btn flex w-full items-center justify-center gap-2 bg-[#2D5A27] px-5 py-3 font-display text-base font-black text-[#F5EFE6]"
            >
              <Sparkles className="h-4 w-4" />
              {saving
                ? "Wrapping..."
                : directRecipient
                ? `Wrap & Send to ${directRecipient.name}`
                : "Save to My Stash"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
