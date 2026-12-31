"use client";

import React, { useEffect, useRef, useState } from "react";
import { uploadMediaFile } from "@/lib/storage";
import { Mic, Send, Square, Trash2 } from "lucide-react";

interface VoiceRecorderProps {
  onSendVoice: (mediaUrl: string) => Promise<void>;
  disabled?: boolean;
}

export default function VoiceRecorder({
  onSendVoice,
  disabled,
}: VoiceRecorderProps) {
  const [status, setStatus] = useState<"idle" | "recording" | "preview">(
    "idle"
  );
  const [seconds, setSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [previewUrl]);

  const startRecording = async () => {
    setError(null);
    try {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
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
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setPreviewUrl(url);
        setStatus("preview");
        stream.getTracks().forEach((t) => t.stop());
      };

      recorderRef.current = recorder;
      recorder.start();
      setSeconds(0);
      setStatus("recording");
      timerRef.current = setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not access microphone."
      );
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    recorderRef.current?.stop();
  };

  const cancelPreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setAudioBlob(null);
    setSeconds(0);
    setError(null);
    setStatus("idle");
  };

  const handleSend = async () => {
    if (!audioBlob) return;
    setUploading(true);
    setError(null);
    try {
      const ext = audioBlob.type.includes("mp4") ? "mp4" : "webm";
      const { url } = await uploadMediaFile(
        audioBlob,
        `voice-${Date.now()}.${ext}`,
        "audio"
      );
      await onSendVoice(url);
      cancelPreview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload voice.");
    } finally {
      setUploading(false);
    }
  };

  const formatDuration = (s: number) => {
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  };

  if (status === "idle") {
    return (
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={startRecording}
          disabled={disabled}
          title="Record a voice message"
          className="tactile-btn-sm flex h-10 w-10 items-center justify-center bg-[#E6D5B8] text-[#1C1917] hover:bg-[#EAB308]"
        >
          <Mic className="h-4 w-4" />
        </button>
        {error && (
          <span className="font-mono text-[10px] font-bold text-[#C83E37]">
            {error}
          </span>
        )}
      </div>
    );
  }

  if (status === "recording") {
    return (
      <div className="flex items-center gap-2 border-2 border-[#1C1917] bg-[#C83E37] px-2.5 py-1 text-[#F5EFE6]">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#EAB308]" />
        <span className="font-mono text-xs font-bold tabular-nums">
          {formatDuration(seconds)}
        </span>
        <button
          type="button"
          onClick={stopRecording}
          className="tactile-btn-sm flex items-center gap-1 bg-[#F5EFE6] px-2 py-1 font-mono text-[11px] font-bold text-[#1C1917]"
        >
          <Square className="h-3 w-3 fill-current" />
          Stop
        </button>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-2 border-2 border-[#1C1917] bg-[#E6D5B8] p-2">
      <div className="flex items-center gap-2">
        {previewUrl && (
          <audio controls src={previewUrl} className="h-8 max-w-full flex-1" />
        )}
        <button
          type="button"
          onClick={cancelPreview}
          disabled={uploading}
          className="tactile-btn-sm flex h-8 w-8 shrink-0 items-center justify-center bg-[#F5EFE6] text-[#C83E37]"
          title="Discard voice note"
        >
          <Trash2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleSend}
          disabled={uploading}
          className="tactile-btn-sm flex h-8 shrink-0 items-center gap-1 bg-[#2D5A27] px-2.5 font-mono text-xs font-bold text-[#F5EFE6]"
        >
          <Send className="h-3.5 w-3.5" />
          {uploading ? "..." : "Send"}
        </button>
      </div>
      {error && (
        <p className="font-mono text-[10px] font-bold text-[#C83E37]">{error}</p>
      )}
    </div>
  );
}
