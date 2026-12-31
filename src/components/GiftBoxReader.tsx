"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { getSignatureFontClass } from "@/lib/constants";
import { getDomainLabel, getYouTubeVideoId } from "@/lib/youtube";
import { GiftBoxItem, GiftBoxPage } from "@/types";
import GiftParcel from "./GiftParcel";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileIcon,
  Gift,
  Link2,
  Sparkles,
} from "lucide-react";

interface GiftBoxReaderProps {
  boxId: string;
}

function renderLinkBlock(
  url: string,
  copiedUrl: string | null,
  onCopy: (u: string) => void
) {
  const ytId = getYouTubeVideoId(url);
  if (ytId) {
    return (
      <div className="space-y-2 border-[3px] border-[#1C1917] bg-[#1C1917] p-2 shadow-[4px_4px_0px_#000]">
        <div className="aspect-video w-full overflow-hidden">
          <iframe
            src={`https://www.youtube.com/embed/${ytId}`}
            title="YouTube video player"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
        <div className="flex items-center justify-between px-1 text-[#F5EFE6]">
          <span className="font-mono text-[10px] font-bold uppercase text-[#EAB308]">
            YouTube Player
          </span>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-mono text-[11px] font-bold underline hover:text-[#EAB308]"
          >
            Open on YouTube <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 border-[3px] border-[#1C1917] bg-[#E6D5B8] p-4 shadow-[4px_4px_0px_#1C1917]">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 bg-[#1C1917] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#EAB308]">
          <Link2 className="h-3 w-3" />
          {getDomainLabel(url)}
        </span>
        <span className="font-mono text-[10px] font-bold text-[#1C1917]/75">
          Opens in new tab — come back to finish your book!
        </span>
      </div>
      <p className="truncate font-mono text-xs font-bold text-[#C83E37]">
        {url}
      </p>
      <div className="flex flex-wrap gap-2">
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="tactile-btn-sm inline-flex items-center gap-1.5 bg-[#2D5A27] px-3.5 py-2 font-mono text-xs font-bold text-[#F5EFE6]"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Visit Website
        </a>
        <button
          type="button"
          onClick={() => onCopy(url)}
          className="tactile-btn-sm inline-flex items-center gap-1.5 bg-[#F5EFE6] px-3 py-2 font-mono text-xs font-bold text-[#1C1917]"
        >
          {copiedUrl === url ? (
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
  );
}

export default function GiftBoxReader({ boxId }: GiftBoxReaderProps) {
  const [box, setBox] = useState<GiftBoxItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [opened, setOpened] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setError("Supabase is not configured.");
      setLoading(false);
      return;
    }

    const supabase = getSupabaseClient();
    let cancelled = false;

    const loadBox = async () => {
      setLoading(true);
      const { data, error: fetchErr } = await supabase
        .from("gift_boxes")
        .select("*")
        .eq("id", boxId)
        .single();

      if (cancelled) return;
      if (fetchErr || !data) {
        setError("We couldn't find this Gift Box. Check the link!");
      } else {
        setBox(data as GiftBoxItem);
      }
      setLoading(false);
    };

    loadBox();
    return () => {
      cancelled = true;
    };
  }, [boxId]);

  const pages: GiftBoxPage[] = Array.isArray(box?.pages) ? box.pages : [];

  useEffect(() => {
    if (!opened) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        setPageIndex((i) => Math.min(pages.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        setPageIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [opened, pages.length]);

  const handleOpenBox = () => {
    confetti({
      particleCount: 90,
      spread: 80,
      origin: { y: 0.6 },
      colors: ["#C83E37", "#EAB308", "#2D5A27", "#F5EFE6"],
    });
    setOpened(true);
    setPageIndex(0);
  };

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      setTimeout(() => setCopiedUrl(null), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  if (loading) {
    return (
      <div className="bg-chalkboard-grain flex min-h-screen items-center justify-center p-6">
        <div className="cardstock px-6 py-4 font-display text-lg font-bold">
          Opening Gift Box...
        </div>
      </div>
    );
  }

  if (error || !box) {
    return (
      <div className="bg-chalkboard-grain flex min-h-screen items-center justify-center p-6">
        <div className="cardstock max-w-md p-6 text-center">
          <h1 className="font-display text-2xl font-black text-[#1C1917]">
            Gift Box Not Found
          </h1>
          <p className="mt-2 font-mono text-xs text-[#1C1917]/75">
            {error || "This link may be invalid."}
          </p>
          <Link
            href="/"
            className="tactile-btn mt-4 inline-flex items-center gap-2 bg-[#EAB308] px-4 py-2 font-display text-sm font-black text-[#1C1917]"
          >
            Go to Midnight Table
          </Link>
        </div>
      </div>
    );
  }

  const currentPage = pages[pageIndex];

  return (
    <div className="bg-chalkboard-grain min-h-screen px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-2xl space-y-5">
        {/* Top Bar */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="tactile-btn-sm inline-flex items-center gap-1.5 bg-[#E6D5B8] px-3 py-1.5 font-mono text-xs font-bold text-[#1C1917]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Midnight Table
          </Link>
          <span className="border-2 border-[#1C1917] bg-[#C83E37] px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-[#F5EFE6]">
            2027 Gift Box
          </span>
        </div>

        {!opened ? (
          <div className="cardstock space-y-5 p-6 sm:p-8">
            <div className="text-center">
              <span className="inline-block bg-[#EAB308] px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1C1917]">
                For {box.recipient_name}
              </span>
              <h1 className="mt-2 font-display text-3xl font-black text-[#1C1917] sm:text-4xl">
                {box.title}
              </h1>
              <p className="mt-1 font-mono text-xs text-[#1C1917]/75">
                Wrapped by {box.creator_name} • {pages.length}{" "}
                {pages.length === 1 ? "page" : "pages"} inside
              </p>
            </div>

            <GiftParcel
              wrapStyle={box.wrap_style}
              ribbonStyle={box.ribbon_style}
              stickers={Array.isArray(box.stamps) ? box.stamps : []}
              signature={box.signature}
              signatureFont={box.signature_font}
              fromName={box.creator_name}
            />

            <button
              type="button"
              onClick={handleOpenBox}
              className="tactile-btn flex w-full items-center justify-center gap-2 bg-[#2D5A27] px-6 py-4 font-display text-lg font-black text-[#F5EFE6]"
            >
              <BookOpen className="h-5 w-5" />
              Open Gift Box
            </button>
          </div>
        ) : (
          <div className="cardstock relative overflow-hidden p-5 pl-8 sm:p-7 sm:pl-10">
            {/* Book Spine Strip */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-4 border-r-[3px] border-[#1C1917] bg-[#C83E37]"
            />

            {/* Book Header */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-[#1C1917]/30 pb-3">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#1C1917]/70">
                  {box.title} • For {box.recipient_name}
                </p>
                {currentPage?.title && (
                  <h2 className="mt-0.5 font-display text-xl font-black text-[#1C1917] sm:text-2xl">
                    {currentPage.title}
                  </h2>
                )}
              </div>
              <span className="border-2 border-[#1C1917] bg-[#EAB308] px-2.5 py-0.5 font-mono text-xs font-bold text-[#1C1917]">
                Page {pageIndex + 1} / {pages.length}
              </span>
            </div>

            {/* Page Body */}
            {currentPage ? (
              <div key={currentPage.id} className="animate-gift-reveal space-y-4">
                {/* Page Stamps */}
                {Array.isArray(currentPage.stickers) &&
                  currentPage.stickers.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {currentPage.stickers.map((s, idx) => (
                        <span
                          key={`${s}-${idx}`}
                          className="border-2 border-[#1C1917] bg-[#E6D5B8] px-2 py-0.5 text-sm font-bold shadow-[2px_2px_0px_#1C1917]"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  )}

                {/* Gift Wrap Badge */}
                {currentPage.kind === "gift_wrap" && (
                  <div className="inline-flex items-center gap-1.5 border-2 border-[#1C1917] bg-[#E6D5B8] px-2.5 py-1 font-mono text-[11px] font-bold text-[#1C1917]">
                    <Gift className="h-3.5 w-3.5 text-[#C83E37]" />
                    Wrapped Gift Inside
                  </div>
                )}

                {/* Letter / Note */}
                {currentPage.message_text && (
                  <div className="border-[3px] border-[#1C1917] bg-[#E6D5B8] p-4 shadow-[3px_3px_0px_#1C1917]">
                    <p className="whitespace-pre-wrap break-words font-sans text-base leading-relaxed text-[#1C1917]">
                      {currentPage.message_text}
                    </p>
                    {currentPage.signature && (
                      <p
                        className={`mt-4 text-right text-2xl text-[#C83E37] ${getSignatureFontClass(
                          currentPage.signature_font || "caveat"
                        )}`}
                      >
                        — {currentPage.signature}
                      </p>
                    )}
                  </div>
                )}

                {/* Media (Photo / Video / Voice / File) */}
                {currentPage.media_url &&
                  currentPage.media_type !== "link" && (
                    <div className="space-y-2 border-[3px] border-[#1C1917] bg-[#E6D5B8]/65 p-3">
                      {currentPage.media_type === "image" && (
                        <img
                          src={currentPage.media_url}
                          alt={currentPage.title || "Gift photo"}
                          className="max-h-96 w-full border-2 border-[#1C1917] object-contain"
                        />
                      )}
                      {currentPage.media_type === "video" && (
                        <video
                          controls
                          src={currentPage.media_url}
                          className="max-h-96 w-full border-2 border-[#1C1917]"
                        />
                      )}
                      {currentPage.media_type === "audio" && (
                        <audio
                          controls
                          src={currentPage.media_url}
                          className="w-full"
                        />
                      )}
                      {currentPage.media_type === "file" && (
                        <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#1C1917]">
                          <FileIcon className="h-4 w-4" />
                          <span>Attached File</span>
                        </div>
                      )}

                      <a
                        href={currentPage.media_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        className="tactile-btn-sm inline-flex items-center gap-1.5 bg-[#F5EFE6] px-3 py-1.5 font-mono text-xs font-bold text-[#1C1917]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </a>
                    </div>
                  )}

                {/* YouTube / External Link */}
                {(currentPage.link_url ||
                  (currentPage.media_type === "link" &&
                    currentPage.media_url)) &&
                  renderLinkBlock(
                    (currentPage.link_url || currentPage.media_url)!,
                    copiedUrl,
                    handleCopy
                  )}
              </div>
            ) : (
              <p className="py-8 text-center font-mono text-xs text-[#1C1917]/70">
                This box has no pages.
              </p>
            )}

            {/* Book Page Turn Controls */}
            <div className="mt-6 flex items-center justify-between gap-2 border-t-2 border-dashed border-[#1C1917]/30 pt-4">
              <button
                type="button"
                onClick={() => {
                  if (pageIndex === 0) {
                    setOpened(false);
                  } else {
                    setPageIndex((i) => i - 1);
                  }
                }}
                className="tactile-btn-sm flex items-center gap-1.5 bg-[#E6D5B8] px-4 py-2 font-display text-sm font-bold text-[#1C1917]"
              >
                <ArrowLeft className="h-4 w-4" />
                {pageIndex === 0 ? "Cover" : "Prev Page"}
              </button>

              {pageIndex < pages.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setPageIndex((i) => i + 1)}
                  className="tactile-btn-sm flex items-center gap-1.5 bg-[#EAB308] px-4 py-2 font-display text-sm font-black text-[#1C1917]"
                >
                  Next Page
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 font-caveat text-xl font-bold text-[#2D5A27]">
                  <Sparkles className="h-4 w-4" />
                  Happy 2027!
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
