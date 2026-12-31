"use client";

import React, { useState } from "react";
import { PRESET_AVATARS } from "@/lib/constants";
import { UserProfile } from "@/types";
import { Sparkles } from "lucide-react";

interface OnboardingModalProps {
  onComplete: (profile: UserProfile) => void;
}

function generateUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function OnboardingModal({ onComplete }: OnboardingModalProps) {
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(PRESET_AVATARS[0]);
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please write your name on the guest card!");
      return;
    }
    if (trimmed.length > 24) {
      setError("Keep your name under 24 characters.");
      return;
    }
    onComplete({
      userId: generateUuid(),
      name: trimmed,
      avatar,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/90 p-4">
      <div className="cardstock relative w-full max-w-md p-6 md:p-8">
        {/* Masking tape decoration */}
        <div
          aria-hidden="true"
          className="masking-tape absolute -top-3.5 left-1/2 h-7 w-28 -translate-x-1/2 -rotate-2"
        />

        <div className="mb-5 flex items-center justify-between border-b-2 border-dashed border-[#1C1917]/30 pb-3">
          <div>
            <span className="inline-block bg-[#C83E37] px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#F5EFE6]">
              Guest Pass • NYE 2027
            </span>
            <h1 className="mt-1.5 font-display text-2xl font-black tracking-tight text-[#1C1917]">
              Pull Up a Chair!
            </h1>
          </div>
          <div className="flex h-12 w-12 items-center justify-center border-[3px] border-[#1C1917] bg-[#EAB308] text-2xl shadow-[3px_3px_0px_#1C1917]">
            {avatar}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="display-name"
              className="mb-1.5 block font-mono text-xs font-bold uppercase tracking-wider text-[#1C1917]"
            >
              Your Display Name
            </label>
            <input
              id="display-name"
              type="text"
              maxLength={24}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError("");
              }}
              placeholder="Enter your name"
              autoFocus
              className="w-full border-[3px] border-[#1C1917] bg-[#E6D5B8] px-3.5 py-2.5 text-base font-semibold text-[#1C1917] placeholder:text-[#1C1917]/50 focus:bg-[#F5EFE6] focus:outline-none"
            />
            {error && (
              <p className="mt-1.5 font-mono text-xs font-bold text-[#C83E37]">
                {error}
              </p>
            )}
          </div>

          <div>
            <span className="mb-2 block font-mono text-xs font-bold uppercase tracking-wider text-[#1C1917]">
              Pick Your Stamp Avatar
            </span>
            <div className="grid grid-cols-8 gap-2">
              {PRESET_AVATARS.map((item) => {
                const selected = avatar === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setAvatar(item)}
                    className={`tactile-btn-sm flex aspect-square items-center justify-center text-xl ${
                      selected
                        ? "bg-[#EAB308] ring-2 ring-[#1C1917] ring-offset-1"
                        : "bg-[#E6D5B8] hover:bg-[#F5EFE6]"
                    }`}
                    aria-label={`Select avatar ${item}`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="tactile-btn flex w-full items-center justify-center gap-2 bg-[#2D5A27] px-5 py-3 font-display text-lg font-bold text-[#F5EFE6]"
          >
            <Sparkles className="h-5 w-5" />
            Join the Midnight Table
          </button>

          <p className="text-center font-mono text-[11px] text-[#1C1917]/70">
            No login required. Saved locally on this device.
          </p>
        </form>
      </div>
    </div>
  );
}
