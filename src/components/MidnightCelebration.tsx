"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PartyPopper, Volume2, VolumeX } from "lucide-react";

interface MidnightCelebrationProps {
  guestName?: string;
  onClose: () => void;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  color: string;
  size: number;
  gravity: number;
  drag: number;
  twinkle: boolean;
}

const COLORS = ["#FF5A4F", "#FFC928", "#6FDB5A", "#FFF4E0", "#FF8FD0", "#5CC8FF"];
const MAX_SPARKS = 2200;

const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];
const rand = (min: number, max: number) => min + Math.random() * (max - min);

export default function MidnightCelebration({
  guestName,
  onClose,
}: MidnightCelebrationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(muted);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  // People with "reduce motion" on get a still card and can opt in.
  const [animate, setAnimate] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  // Escape to close, lock page scroll, restore focus afterwards
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, []);

  // Fireworks + sound
  useEffect(() => {
    const canvas = canvasRef.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g || !animate) return;

    let width = 0;
    let height = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    /* ---------- Sound ---------- */
    let audio: AudioContext | null = null;
    let noise: AudioBuffer | null = null;
    let chimed = false;
    let lastBoom = 0;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      audio = new Ctx();
      noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    } catch {
      // No audio support: the visuals still run
    }

    const chime = () => {
      if (!audio || chimed || mutedRef.current || audio.state !== "running") return;
      chimed = true;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const t = audio!.currentTime + i * 0.12;
        const osc = audio!.createOscillator();
        const gain = audio!.createGain();
        osc.type = "triangle";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
        osc.connect(gain).connect(audio!.destination);
        osc.start(t);
        osc.stop(t + 0.7);
      });
    };

    const boom = () => {
      if (!audio || !noise || mutedRef.current || audio.state !== "running") return;
      const t = audio.currentTime;
      if (t - lastBoom < 0.18) return;
      lastBoom = t;
      const src = audio.createBufferSource();
      const filter = audio.createBiquadFilter();
      const gain = audio.createGain();
      src.buffer = noise;
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(rand(500, 1100), t);
      filter.frequency.exponentialRampToValueAtTime(80, t + 0.8);
      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      src.connect(filter).connect(gain).connect(audio.destination);
      src.start(t);
      src.stop(t + 0.95);
    };

    // Browsers may block sound until the first tap or key press
    const unlock = () => {
      audio?.resume().then(chime).catch(() => {});
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    unlock();

    /* ---------- Fireworks ---------- */
    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const timers: number[] = [];

    const launch = (xRatio = rand(0.08, 0.92)) => {
      if (document.hidden) return;
      const targetY = height * rand(0.08, 0.42);
      rockets.push({
        x: width * xRatio,
        y: height + 10,
        vx: rand(-0.8, 0.8),
        vy: -Math.sqrt(2 * 0.14 * (height - targetY)),
        targetY,
        color: pick(),
      });
    };

    const explode = (r: Rocket) => {
      boom();
      const type = Math.floor(Math.random() * 4); // peony, ring, willow, double
      const scale = Math.max(0.75, Math.min(1.4, Math.min(width, height) / 600));
      const count = type === 1 ? 60 : 130;
      const second = pick();

      for (let i = 0; i < count && sparks.length < MAX_SPARKS; i++) {
        const angle = type === 1 ? (i / count) * Math.PI * 2 : rand(0, Math.PI * 2);
        const inner = type === 3 && i % 3 === 0;
        const willow = type === 2;
        const speed =
          (type === 1 ? 6 : inner ? rand(1, 3) : rand(1.5, 7.5)) * scale;
        sparks.push({
          x: r.x,
          y: r.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          decay: willow ? rand(0.006, 0.01) : rand(0.01, 0.019),
          color: willow ? "#FFC928" : inner ? second : r.color,
          size: rand(1.4, 2.8),
          gravity: willow ? 0.045 : 0.06,
          drag: willow ? 0.955 : 0.965,
          twinkle: willow || inner,
        });
      }
    };

    // Opening volley, then a steady show with a big finale every 12 seconds
    [0.5, 0.2, 0.8, 0.35, 0.65].forEach((x, i) => {
      timers.push(window.setTimeout(() => launch(x), 500 + i * 220));
    });
    const steady = window.setInterval(() => {
      launch();
      if (Math.random() < 0.5) launch();
    }, 650);
    const finale = window.setInterval(() => {
      for (let i = 0; i < 10; i++) {
        timers.push(window.setTimeout(() => launch(0.08 + i * 0.093), i * 110));
      }
    }, 12000);

    let frame = 0;
    let last = performance.now();
    const draw = (now: number) => {
      // Same speed on 60Hz and 120Hz screens
      const dt = Math.max(0, Math.min((now - last) / 16.67, 2.5));
      last = now;

      // Fade previous frame to leave glowing trails
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = `rgba(0,0,0,${1 - Math.pow(0.78, dt)})`;
      g.fillRect(0, 0, width, height);
      g.globalCompositeOperation = "lighter";

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += 0.14 * dt;
        g.fillStyle = "#FFF4E0";
        g.beginPath();
        g.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
        g.fill();
        if (r.y <= r.targetY || r.vy >= 0) {
          rockets.splice(i, 1);
          explode(r);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        const drag = Math.pow(s.drag, dt);
        s.vx *= drag;
        s.vy = s.vy * drag + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= s.decay * dt;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        const flicker = s.twinkle && Math.random() < 0.3 ? 0.25 : 1;
        g.globalAlpha = s.life * flicker;
        g.fillStyle = s.color;
        g.beginPath();
        g.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      clearInterval(steady);
      clearInterval(finale);
      timers.forEach(clearTimeout);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      audio?.close().catch(() => {});
    };
  }, [animate]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Happy New Year 2027"
      className="mc-fade fixed inset-0 z-[9999] overflow-hidden bg-[#07050A]/95"
    >
      <style>{`
        @keyframes mc-fade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes mc-slam {
          0% { opacity: 0; transform: scale(2.4) }
          70% { opacity: 1; transform: scale(.94) }
          100% { opacity: 1; transform: scale(1) }
        }
        @keyframes mc-glow {
          0%, 100% { text-shadow: 4px 4px 0 #C83E37, 0 0 24px rgba(234,179,8,.45) }
          50% { text-shadow: 4px 4px 0 #C83E37, 0 0 56px rgba(234,179,8,.95) }
        }
        .mc-fade { animation: mc-fade 1s ease both }
        .mc-slam { animation: mc-slam .9s cubic-bezier(.2,.8,.2,1) both }
        .mc-glow { animation: mc-glow 2.4s ease-in-out infinite; text-shadow: 4px 4px 0 #C83E37 }
        @media (prefers-reduced-motion: reduce) {
          .mc-slam, .mc-glow { animation: none }
        }
      `}</style>

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      <button
        type="button"
        onClick={() => setMuted((m) => !m)}
        aria-label={muted ? "Turn sound on" : "Turn sound off"}
        className="absolute right-4 top-4 z-10 border-2 border-[#F5EFE6] bg-[#1C1917] p-2 text-[#F5EFE6]"
      >
        {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
      </button>

      {/* Scrolls on very short screens so the close button stays reachable */}
      <div className="relative flex h-full overflow-y-auto p-5 text-center">
        <div
          className="m-auto flex flex-col items-center px-4 py-6"
          style={{
            background:
              "radial-gradient(closest-side, rgba(7,5,10,.8), rgba(7,5,10,0))",
          }}
        >
          <div className="mc-slam -rotate-2 border-[3px] border-[#1C1917] bg-[#C83E37] px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-widest text-[#F5EFE6] shadow-[4px_4px_0px_#000]">
            ✦ Midnight Arrived ✦
          </div>

          <h2
            className="mc-slam mt-5 font-display font-black leading-[0.95] tracking-tight text-[#F5EFE6]"
            style={{ fontSize: "clamp(2.6rem, 11vw, 6.5rem)", animationDelay: ".25s" }}
          >
            Happy
            <br />
            New Year
          </h2>

          <div
            className="mc-slam font-display font-black leading-none text-[#EAB308]"
            style={{ fontSize: "clamp(4.5rem, 22vw, 12rem)", animationDelay: ".6s" }}
          >
            <span className="mc-glow">2027</span>
          </div>

          <p className="mt-4 max-w-md font-display text-xl font-bold text-[#F5EFE6] sm:text-2xl">
            To everyone at the table, and all your loved ones 🥂
          </p>
          <p className="mt-2 max-w-md font-sans text-sm font-semibold text-[#E6D5B8]">
            {guestName ? `Cheers, ${guestName}! ` : "Cheers! "}
            May your year be full of health, joy and good company.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="tactile-btn-sm flex items-center gap-2 bg-[#EAB308] px-5 py-2.5 font-display text-sm font-black text-[#1C1917]"
            >
              <PartyPopper className="h-4 w-4" />
              Back to the table
            </button>
            {!animate && (
              <button
                type="button"
                onClick={() => setAnimate(true)}
                className="tactile-btn-sm bg-[#F5EFE6] px-5 py-2.5 font-display text-sm font-black text-[#1C1917]"
              >
                Play fireworks
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}