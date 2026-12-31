"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AUDIO_CONFIG, getSpecialSongStartMs } from "@/lib/audioConfig";
import { Music, Volume2, VolumeX, X } from "lucide-react";

interface SystemMusicPlayerProps {
  entered: boolean;
  muted: boolean;
  onUnmute: () => void;
  effectiveNowMs: number;
  targetMidnightMs: number;
  onPlayingSpecialChange: (playing: boolean) => void;
}

export function SystemMusicPlayer({
  entered,
  muted,
  onUnmute,
  effectiveNowMs,
  targetMidnightMs,
  onPlayingSpecialChange,
}: SystemMusicPlayerProps) {
  const [specialPlayed, setSpecialPlayed] = useState(false);
  const [dismissedWarning, setDismissedWarning] = useState(false);

  const bgAudioRef = useRef<HTMLAudioElement | null>(null);
  const specialAudioRef = useRef<HTMLAudioElement | null>(null);
  const playingSpecialRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const specialStartMs = useMemo(
    () => getSpecialSongStartMs(targetMidnightMs),
    [targetMidnightMs]
  );

  // Initialize system audio elements once
  useEffect(() => {
    if (AUDIO_CONFIG.bgMusicUrl) {
      const bg = new Audio(AUDIO_CONFIG.bgMusicUrl);
      bg.loop = true;
      bg.volume = 0.45;
      bg.muted = muted;
      bgAudioRef.current = bg;
    }
    if (AUDIO_CONFIG.specialSongUrl) {
      const sp = new Audio(AUDIO_CONFIG.specialSongUrl);
      sp.crossOrigin = "anonymous";
      sp.loop = false;
      sp.volume = 1.0;
      sp.muted = muted;
      sp.onended = () => {
        playingSpecialRef.current = false;
        onPlayingSpecialChange(false);
        if (bgAudioRef.current) {
          bgAudioRef.current.play().catch(() => {});
        }
      };
      specialAudioRef.current = sp;
    }

    return () => {
      bgAudioRef.current?.pause();
      specialAudioRef.current?.pause();
      audioCtxRef.current?.close().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync mute state without ever stopping playback
  useEffect(() => {
    if (bgAudioRef.current) bgAudioRef.current.muted = muted;
    if (specialAudioRef.current) specialAudioRef.current.muted = muted;
  }, [muted]);

  // Start Track 1 automatically when user taps the 2027 wooden door
  useEffect(() => {
    if (!entered) return;

    // Attach Web Audio bass + volume boost to Track 2 inside the user gesture
    if (specialAudioRef.current && !audioCtxRef.current) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaElementSource(specialAudioRef.current);
          const bassFilter = ctx.createBiquadFilter();
          bassFilter.type = "lowshelf";
          bassFilter.frequency.value = 110;
          bassFilter.gain.value = 7; // +7 dB bass boost

          const boostGain = ctx.createGain();
          boostGain.gain.value = 1.45; // +45% volume boost

          source.connect(bassFilter);
          bassFilter.connect(boostGain);
          boostGain.connect(ctx.destination);
          audioCtxRef.current = ctx;
        }
      } catch {
        // Fallback to standard HTMLAudioElement playback
      }
    }

    if (audioCtxRef.current?.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }

    if (playingSpecialRef.current && specialAudioRef.current) {
      specialAudioRef.current.play().catch(() => {});
    } else if (bgAudioRef.current && bgAudioRef.current.paused) {
      bgAudioRef.current.play().catch(() => {});
    }
  }, [entered]);

  // Trigger Track 2 at specialStartMs (even if muted, so unmuting stays in sync)
  useEffect(() => {
    if (
      !entered ||
      specialPlayed ||
      !specialStartMs ||
      !specialAudioRef.current
    ) {
      return;
    }

    const diff = effectiveNowMs - specialStartMs;
    if (diff >= 0 && diff < 10 * 60 * 1000) {
      setSpecialPlayed(true);
      playingSpecialRef.current = true;
      onPlayingSpecialChange(true);
      bgAudioRef.current?.pause();
      specialAudioRef.current.currentTime = 0;
      specialAudioRef.current.play().catch(() => {});
    }
  }, [
    entered,
    specialPlayed,
    specialStartMs,
    effectiveNowMs,
    onPlayingSpecialChange,
  ]);

  // Whimsical warning at 11:55 PM onwards if muted
  const msToMidnight = targetMidnightMs - effectiveNowMs;
  const is1155OrLater = msToMidnight <= 5 * 60 * 1000;
  const showWhimsicalWarning =
    entered && muted && is1155OrLater && !dismissedWarning;

  if (!showWhimsicalWarning) return null;

  return (
    <div className="fixed bottom-20 left-1/2 z-40 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 md:bottom-6">
      <div className="cardstock relative bg-[#EAB308] p-3.5">
        <button
          type="button"
          onClick={() => setDismissedWarning(true)}
          className="absolute right-2 top-2 p-1 text-[#1C1917]/70 hover:text-[#1C1917]"
          aria-label="Dismiss reminder"
        >
          <X className="h-4 w-4" />
        </button>
        <p className="pr-6 font-display text-sm font-black text-[#1C1917]">
          Psst! Midnight is right around the corner ✨
        </p>
        <p className="mt-0.5 font-sans text-xs font-semibold text-[#1C1917]/85">
          Unmute your sound so you can hear the New Year song &amp; wishes!
        </p>
        <button
          type="button"
          onClick={() => {
            onUnmute();
            setDismissedWarning(true);
          }}
          className="tactile-btn-sm mt-2.5 inline-flex items-center gap-1.5 bg-[#2D5A27] px-3 py-1.5 font-mono text-xs font-bold text-[#F5EFE6]"
        >
          <Volume2 className="h-3.5 w-3.5" />
          Unmute Sound
        </button>
      </div>
    </div>
  );
}

interface MusicMuteButtonProps {
  muted: boolean;
  playingSpecial: boolean;
  onToggleMute: () => void;
}

export function MusicMuteButton({
  muted,
  playingSpecial,
  onToggleMute,
}: MusicMuteButtonProps) {
  const hasAnyTrack = Boolean(
    AUDIO_CONFIG.bgMusicUrl || AUDIO_CONFIG.specialSongUrl
  );
  if (!hasAnyTrack) return null;

  return (
    <button
      type="button"
      onClick={onToggleMute}
      title={muted ? "Unmute sound" : "Mute sound"}
      className={`tactile-btn-sm flex items-center gap-1.5 px-2.5 py-1 font-mono text-xs font-bold ${
        muted
          ? "bg-[#E6D5B8] text-[#1C1917]/80"
          : "bg-[#EAB308] text-[#1C1917]"
      }`}
    >
      {muted ? (
        <VolumeX className="h-3.5 w-3.5 text-[#C83E37]" />
      ) : playingSpecial ? (
        <Music className="h-3.5 w-3.5 animate-bounce text-[#C83E37]" />
      ) : (
        <Volume2 className="h-3.5 w-3.5 text-[#2D5A27]" />
      )}
      <span className="hidden sm:inline">
        {muted ? "Muted" : playingSpecial ? "Special Song" : "Sound On"}
      </span>
    </button>
  );
}
