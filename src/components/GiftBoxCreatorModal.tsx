"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  GIFT_STICKERS,
  MAX_FILE_SIZE_LABEL,
  RIBBON_STYLES,
  SIGNATURE_FONTS,
  WRAP_STYLES,
} from "@/lib/constants";
import { uploadMediaFile, validateFileSize } from "@/lib/storage";
import {
  GiftBoxPage,
  GiftItem,
  MediaType,
  RibbonStyleId,
  SignatureFontId,
  UserProfile,
  WrapStyleId,
} from "@/types";
import GiftParcel from "./GiftParcel";
import {
  BookOpen,
  Check,
  Link2,
  Mic,
  Paperclip,
  Plus,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react";

interface GiftBoxCreatorModalProps {
  currentUser: UserProfile;
  stashedGifts: GiftItem[];
  onClose: () => void;
  onCreateBox: (payload: {
    recipient_name: string;
    title: string;
    wrap_style: WrapStyleId;
    ribbon_style: RibbonStyleId;
    stamps: string[];
    signature: string;
    signature_font: SignatureFontId;
    pages: GiftBoxPage[];
  }) => Promise<void>;
}

export default function GiftBoxCreatorModal({
  currentUser,
  stashedGifts,
  onClose,
  onCreateBox,
}: GiftBoxCreatorModalProps) {
  const [title, setTitle] = useState("Midnight Memory Box");
  const [recipientName, setRecipientName] = useState("");
  const [wrapStyle, setWrapStyle] = useState<WrapStyleId>("starry-night");
  const [ribbonStyle, setRibbonStyle] = useState<RibbonStyleId>("marigold");
  const [stamps, setStamps] = useState<string[]>(["✨", "2027"]);
  const [signature, setSignature] = useState(currentUser.name);
  const [signatureFont, setSignatureFont] =
    useState<SignatureFontId>("caveat");

  // Selected stashed gifts to include
  const [selectedGiftIds, setSelectedGiftIds] = useState<string[]>([]);

  // Extra custom pages
  const [extraPages, setExtraPages] = useState<GiftBoxPage[]>([]);
  const [pageTitle, setPageTitle] = useState("");
  const [pageNote, setPageNote] = useState("");
  const [pageLink, setPageLink] = useState("");
  const [pageFile, setPageFile] = useState<File | null>(null);
  const [pageStamps, setPageStamps] = useState<string[]>(["💌"]);

  // Mic voice note for extra page
  const [voiceStatus, setVoiceStatus] = useState<
    "idle" | "recording" | "ready"
  >("idle");
  const [voiceSeconds, setVoiceSeconds] = useState(0);
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [voicePreviewUrl, setVoicePreviewUrl] = useState<string | null>(null);

  const [addingPage, setAddingPage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (voicePreviewUrl) URL.revokeObjectURL(voicePreviewUrl);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [voicePreviewUrl]);

  const clearVoice = () => {
    if (voicePreviewUrl) URL.revokeObjectURL(voicePreviewUrl);
    setVoicePreviewUrl(null);
    setVoiceBlob(null);
    setVoiceSeconds(0);
    setVoiceStatus("idle");
  };

  const startRecording = async () => {
    setError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Microphone is not supported in this browser.");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        const sizeErr = validateFileSize(blob);
        stream.getTracks().forEach((t) => t.stop());
        if (sizeErr) {
          setError(sizeErr);
          setVoiceStatus("idle");
          return;
        }
        setPageFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        setVoiceBlob(blob);
        setVoicePreviewUrl(URL.createObjectURL(blob));
        setVoiceStatus("ready");
      };

      recorderRef.current = recorder;
      recorder.start();
      setVoiceSeconds(0);
      setVoiceStatus("recording");
      timerRef.current = setInterval(() => setVoiceSeconds((s) => s + 1), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Microphone error.");
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    recorderRef.current?.stop();
  };

  const toggleGiftId = (id: string) => {
    setSelectedGiftIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleCoverStamp = (s: string) => {
    setStamps((prev) =>
      prev.includes(s)
        ? prev.filter((x) => x !== s)
        : prev.length < 6
        ? [...prev, s]
        : prev
    );
  };

  const togglePageStamp = (s: string) => {
    setPageStamps((prev) =>
      prev.includes(s)
        ? prev.filter((x) => x !== s)
        : prev.length < 4
        ? [...prev, s]
        : prev
    );
  };

  const handleAddExtraPage = async () => {
    setError(null);
    const tTitle = pageTitle.trim();
    const tNote = pageNote.trim();
    let tLink = pageLink.trim();

    if (!tTitle && !tNote && !tLink && !pageFile && !voiceBlob) {
      setError("Add a note, photo, video, voice note, or link for this page.");
      return;
    }

    if (tLink && !/^https?:\/\//i.test(tLink)) {
      tLink = `https://${tLink}`;
    }

    setAddingPage(true);
    try {
      let mediaUrl: string | null = null;
      let mediaType: MediaType | null = null;

      if (voiceBlob) {
        const ext = voiceBlob.type.includes("mp4") ? "mp4" : "webm";
        const up = await uploadMediaFile(
          voiceBlob,
          `box-voice-${Date.now()}.${ext}`,
          "audio"
        );
        mediaUrl = up.url;
        mediaType = "audio";
      } else if (pageFile) {
        const up = await uploadMediaFile(pageFile);
        mediaUrl = up.url;
        mediaType = up.mediaType;
      }

      const kind: GiftBoxPage["kind"] = mediaUrl
        ? "media"
        : tLink
        ? "link"
        : "note";

      const newPage: GiftBoxPage = {
        id: `pg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind,
        title: tTitle || undefined,
        message_text: tNote || null,
        media_url: mediaUrl,
        media_type: mediaType,
        link_url: tLink || null,
        stickers: pageStamps,
      };

      setExtraPages((prev) => [...prev, newPage]);
      setPageTitle("");
      setPageNote("");
      setPageLink("");
      setPageFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      clearVoice();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add page.");
    } finally {
      setAddingPage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Give your Gift Box a title.");
      return;
    }
    if (!recipientName.trim()) {
      setError("Enter who this Gift Box is for.");
      return;
    }

    const includedGiftPages: GiftBoxPage[] = stashedGifts
      .filter((g) => selectedGiftIds.includes(g.id))
      .map((g) => ({
        id: `gift-${g.id}`,
        kind: "gift_wrap",
        title: g.label,
        message_text: g.message_text,
        media_url: g.media_url,
        media_type: g.media_type,
        link_url: g.media_type === "link" ? g.media_url : null,
        wrap_style: g.wrap_style,
        ribbon_style: g.ribbon_style,
        stickers: Array.isArray(g.stickers) ? g.stickers : [],
        signature: g.signature,
        signature_font: g.signature_font,
      }));

    const allPages = [...includedGiftPages, ...extraPages];
    if (allPages.length === 0) {
      setError("Include at least 1 wrapped gift or extra page in your box!");
      return;
    }

    setSaving(true);
    try {
      await onCreateBox({
        recipient_name: recipientName.trim(),
        title: title.trim(),
        wrap_style: wrapStyle,
        ribbon_style: ribbonStyle,
        stamps,
        signature: signature.trim() || currentUser.name,
        signature_font: signatureFont,
        pages: allPages,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create box.");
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
        className="cardstock relative my-auto max-h-[92vh] w-full max-w-4xl overflow-y-auto p-5 sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between border-b-2 border-dashed border-[#1C1917]/30 pb-3">
          <div>
            <span className="inline-flex items-center gap-1 bg-[#2D5A27] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F5EFE6]">
              <BookOpen className="h-3 w-3" />
              Shareable Book Portal
            </span>
            <h2 className="mt-1 font-display text-2xl font-black text-[#1C1917]">
              Build a Gift Box
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="tactile-btn-sm flex h-9 w-9 items-center justify-center bg-[#E6D5B8] text-[#1C1917]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Top Grid: Cover Preview + Details */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#1C1917]/75">
                Box Cover Preview
              </span>
              <GiftParcel
                wrapStyle={wrapStyle}
                ribbonStyle={ribbonStyle}
                stickers={stamps}
                signature={signature}
                signatureFont={signatureFont}
                fromName={currentUser.name}
              />

              <div className="grid grid-cols-3 gap-1.5">
                {WRAP_STYLES.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setWrapStyle(w.id)}
                    className={`tactile-btn-sm flex items-center gap-1.5 px-2 py-1 font-mono text-[10px] font-bold ${
                      wrapStyle === w.id ? "bg-[#EAB308]" : "bg-[#F5EFE6]"
                    }`}
                  >
                    <span
                      className={`h-3.5 w-3.5 shrink-0 border border-[#1C1917] ${w.className}`}
                    />
                    <span className="truncate">{w.name}</span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {RIBBON_STYLES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRibbonStyle(r.id)}
                    className={`tactile-btn-sm flex items-center gap-1 px-2 py-1 font-mono text-[10px] font-bold ${
                      ribbonStyle === r.id
                        ? "bg-[#1C1917] text-[#F5EFE6]"
                        : "bg-[#F5EFE6] text-[#1C1917]"
                    }`}
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full border border-[#1C1917] ${r.bgClass}`}
                    />
                    {r.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block font-mono text-[11px] font-bold uppercase text-[#1C1917]">
                  Gift Box Title
                </label>
                <input
                  type="text"
                  maxLength={50}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full border-2 border-[#1C1917] bg-[#E6D5B8] px-3 py-2 font-sans text-sm font-semibold text-[#1C1917] focus:bg-[#F5EFE6] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] font-bold uppercase text-[#1C1917]">
                  Who is this for?
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Recipient's name"
                  className="w-full border-2 border-[#1C1917] bg-[#E6D5B8] px-3 py-2 font-sans text-sm font-semibold text-[#1C1917] focus:bg-[#F5EFE6] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] font-bold uppercase text-[#1C1917]">
                  Cover Signature
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  className="w-full border-2 border-[#1C1917] bg-[#E6D5B8] px-3 py-2 font-sans text-sm font-semibold text-[#1C1917] focus:bg-[#F5EFE6] focus:outline-none"
                />
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {SIGNATURE_FONTS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSignatureFont(f.id)}
                      className={`tactile-btn-sm py-1 text-sm ${f.className} ${
                        signatureFont === f.id ? "bg-[#EAB308]" : "bg-[#F5EFE6]"
                      }`}
                    >
                      {f.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1 block font-mono text-[11px] font-bold uppercase text-[#1C1917]">
                  Cover Stamps
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {GIFT_STICKERS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleCoverStamp(s)}
                      className={`tactile-btn-sm px-2 py-0.5 text-xs font-bold ${
                        stamps.includes(s) ? "bg-[#EAB308]" : "bg-[#E6D5B8]"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Section 1: Pick Stashed Gift Wraps */}
          <div className="border-t-2 border-dashed border-[#1C1917]/30 pt-4">
            <h3 className="font-display text-base font-black text-[#1C1917]">
              1. Include Wrapped Gifts from Your Stash ({selectedGiftIds.length} selected)
            </h3>
            {stashedGifts.length === 0 ? (
              <p className="mt-1 font-mono text-xs text-[#1C1917]/70">
                No stashed gift wraps yet — you can still add custom pages below!
              </p>
            ) : (
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {stashedGifts.map((g) => {
                  const checked = selectedGiftIds.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => toggleGiftId(g.id)}
                      className={`tactile-btn-sm flex items-center justify-between p-2.5 text-left ${
                        checked ? "bg-[#EAB308]" : "bg-[#E6D5B8]"
                      }`}
                    >
                      <span className="truncate font-sans text-xs font-bold text-[#1C1917]">
                        🎁 {g.label}
                      </span>
                      <span className="ml-2 flex h-5 w-5 shrink-0 items-center justify-center border-2 border-[#1C1917] bg-[#F5EFE6]">
                        {checked && <Check className="h-3.5 w-3.5 text-[#2D5A27]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section 2: Add Extra Pages (Photos, Videos, Voice Notes, YouTube/Links, Stamps) */}
          <div className="border-t-2 border-dashed border-[#1C1917]/30 pt-4">
            <h3 className="font-display text-base font-black text-[#1C1917]">
              2. Add Extra Book Pages ({extraPages.length} added)
            </h3>
            <p className="mb-3 font-mono text-[11px] text-[#1C1917]/70">
              Add photos, videos, voice notes, YouTube links, external websites, notes &amp; stamps.
            </p>

            <div className="space-y-3 border-2 border-[#1C1917] bg-[#E6D5B8]/65 p-3.5">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  value={pageTitle}
                  onChange={(e) => setPageTitle(e.target.value)}
                  placeholder="Page heading (optional)"
                  className="border-2 border-[#1C1917] bg-[#F5EFE6] px-3 py-1.5 font-sans text-sm text-[#1C1917] focus:outline-none"
                />
                <div className="flex items-center border-2 border-[#1C1917] bg-[#F5EFE6] px-2.5">
                  <Link2 className="mr-1.5 h-4 w-4 shrink-0 text-[#1C1917]/70" />
                  <input
                    type="text"
                    value={pageLink}
                    onChange={(e) => setPageLink(e.target.value)}
                    placeholder="YouTube or website URL (optional)"
                    className="w-full bg-transparent py-1.5 font-sans text-sm text-[#1C1917] focus:outline-none"
                  />
                </div>
              </div>

              <textarea
                rows={2}
                value={pageNote}
                onChange={(e) => setPageNote(e.target.value)}
                placeholder="Write a note or caption for this page..."
                className="w-full border-2 border-[#1C1917] bg-[#F5EFE6] p-2.5 font-sans text-sm text-[#1C1917] focus:outline-none"
              />

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*,audio/*,.pdf,.txt,.zip"
                  onChange={(e) => {
                    setError(null);
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const err = validateFileSize(f);
                    if (err) {
                      setError(err);
                      e.target.value = "";
                      return;
                    }
                    clearVoice();
                    setPageFile(f);
                  }}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={voiceStatus === "recording"}
                  className="tactile-btn-sm flex items-center gap-1.5 bg-[#F5EFE6] px-2.5 py-1.5 font-mono text-xs font-bold text-[#1C1917]"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  {pageFile ? pageFile.name : `Photo / Video (${MAX_FILE_SIZE_LABEL})`}
                </button>

                {voiceStatus === "idle" && (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="tactile-btn-sm flex items-center gap-1.5 bg-[#EAB308] px-2.5 py-1.5 font-mono text-xs font-bold text-[#1C1917]"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    Mic Voice Note
                  </button>
                )}

                {voiceStatus === "recording" && (
                  <div className="flex items-center gap-2 border-2 border-[#1C1917] bg-[#C83E37] px-2.5 py-1 text-[#F5EFE6]">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#EAB308]" />
                    <span className="font-mono text-xs font-bold">
                      {String(Math.floor(voiceSeconds / 60)).padStart(2, "0")}:
                      {String(voiceSeconds % 60).padStart(2, "0")}
                    </span>
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="tactile-btn-sm flex items-center gap-1 bg-[#F5EFE6] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1C1917]"
                    >
                      <Square className="h-3 w-3 fill-current" />
                      Stop
                    </button>
                  </div>
                )}

                <div className="ml-auto flex items-center gap-1">
                  {GIFT_STICKERS.slice(0, 6).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => togglePageStamp(s)}
                      className={`border border-[#1C1917] px-1.5 py-0.5 text-xs ${
                        pageStamps.includes(s) ? "bg-[#EAB308]" : "bg-[#F5EFE6]"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {voiceStatus === "ready" && voicePreviewUrl && (
                <div className="flex items-center gap-2 border-2 border-[#1C1917] bg-[#F5EFE6] p-2">
                  <audio controls src={voicePreviewUrl} className="h-8 flex-1" />
                  <button
                    type="button"
                    onClick={clearVoice}
                    className="text-[#C83E37]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleAddExtraPage}
                disabled={addingPage || voiceStatus === "recording"}
                className="tactile-btn-sm flex items-center gap-1.5 bg-[#1C1917] px-3.5 py-1.5 font-mono text-xs font-bold text-[#F5EFE6]"
              >
                <Plus className="h-3.5 w-3.5" />
                {addingPage ? "Uploading..." : "Add Page to Box"}
              </button>
            </div>

            {extraPages.length > 0 && (
              <div className="mt-3 space-y-1.5">
                {extraPages.map((pg, idx) => (
                  <div
                    key={pg.id}
                    className="flex items-center justify-between border-2 border-[#1C1917] bg-[#F5EFE6] px-3 py-1.5"
                  >
                    <span className="truncate font-mono text-xs font-bold text-[#1C1917]">
                      Page {idx + 1}:{" "}
                      {pg.title ||
                        pg.message_text?.slice(0, 32) ||
                        pg.media_type ||
                        pg.link_url ||
                        "Custom Page"}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setExtraPages((prev) =>
                          prev.filter((item) => item.id !== pg.id)
                        )
                      }
                      className="ml-2 text-[#C83E37]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <p className="border-2 border-[#1C1917] bg-[#C83E37]/15 p-2.5 font-mono text-xs font-bold text-[#C83E37]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving || addingPage}
            className="tactile-btn flex w-full items-center justify-center gap-2 bg-[#2D5A27] px-5 py-3.5 font-display text-base font-black text-[#F5EFE6]"
          >
            <Sparkles className="h-5 w-5" />
            {saving ? "Creating Gift Box..." : "Create Shareable Gift Box"}
          </button>
        </form>
      </div>
    </div>
  );
}
