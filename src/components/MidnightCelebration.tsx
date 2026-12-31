"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Volume2, VolumeX } from "lucide-react";

interface MidnightCelebrationProps {
  guestName?: string;
  onClose: () => void;
}

type Kind = "peony" | "chrysanthemum" | "willow" | "ring" | "palm" | "crackle";

interface Shell {
  x: number; y: number; vx: number; vy: number;
  targetY: number; depth: number; kind: Kind; rgb: string;
}

interface Star {
  x: number; y: number; px: number; py: number; vx: number; vy: number;
  life: number; decay: number; rgb: string; fadeTo: string | null;
  width: number; gravity: number; drag: number;
  glitter: boolean; crackle: boolean;
}

interface Flash { x: number; y: number; r: number; life: number; rgb: string }
interface Smoke { x: number; y: number; r: number; life: number }

const RGB = [
  "255,72,66",   // red
  "255,190,64",  // gold
  "80,235,130",  // emerald
  "90,170,255",  // sapphire
  "205,120,255", // violet
  "255,236,214", // silver
];
const KINDS: Kind[] = ["peony", "peony", "chrysanthemum", "willow", "ring", "palm", "crackle"];
const GOLD = "255,186,72";
const MAX_STARS = 3200;
const G = 0.11;

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** Soft coloured glow, drawn once per colour and reused (much faster than shadowBlur). */
function glowSprite(rgb: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.18, `rgba(${rgb},.85)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return c;
}

/** Palm-lined far shore, painted once. */
function paintShore(w: number, h: number, horizon: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = g.strokeStyle = "#020308";
  g.beginPath();
  g.moveTo(0, horizon);
  for (let x = 0; x <= w + 24; x += 24) g.lineTo(x, horizon - rand(4, 16));
  g.lineTo(w, horizon);
  g.fill();
  g.lineCap = "round";
  const palms = Math.round(w / 70);
  for (let i = 0; i < palms; i++) {
    const x = rand(0, w);
    // taller at the edges so the middle stays open
    const edge = Math.abs(x / w - 0.5) * 2;
    const tall = h * rand(0.025, 0.05) + h * 0.07 * edge * edge;
    const lean = rand(-0.25, 0.25) * tall;
    const tx = x + lean;
    const ty = horizon - tall;
    g.lineWidth = Math.max(1.5, tall * 0.045);
    g.beginPath();
    g.moveTo(x, horizon);
    g.quadraticCurveTo(x + lean * 0.2, horizon - tall * 0.6, tx, ty);
    g.stroke();
    for (let f = 0; f < 7; f++) {
      const a = -Math.PI + (f / 6) * Math.PI + rand(-0.15, 0.15);
      const len = tall * rand(0.32, 0.48);
      const ex = tx + Math.cos(a) * len;
      const ey = ty + Math.sin(a) * len * 0.5 + len * 0.3;
      g.beginPath();
      g.moveTo(tx, ty);
      g.quadraticCurveTo(tx + Math.cos(a) * len * 0.6, ty + Math.sin(a) * len * 0.7 - len * 0.2, ex, ey);
      g.stroke();
    }
  }
  return c;
}

export default function MidnightCelebration({
  guestName,
  onClose,
}: MidnightCelebrationProps) {
  const skyRef = useRef<HTMLCanvasElement>(null);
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

  // Sky, fireworks and sound
  useEffect(() => {
    const sky = skyRef.current;
    const fx = canvasRef.current;
    const bg = sky?.getContext("2d");
    const g = fx?.getContext("2d");
    if (!sky || !fx || !bg || !g) return;

    let width = 0;
    let height = 0;
    let horizon = 0;
    let shore: HTMLCanvasElement;
    let twinkles: { x: number; y: number; r: number; p: number }[] = [];
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      horizon = Math.round(height * 0.84);
      for (const c of [sky, fx]) {
        c.width = width * dpr;
        c.height = height * dpr;
        c.getContext("2d")!.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      shore = paintShore(width, height, horizon);
      twinkles = Array.from({ length: Math.round((width * horizon) / 5500) }, () => ({
        x: rand(0, width),
        y: rand(0, horizon * 0.9),
        r: rand(0.3, 1.2),
        p: rand(0, 6.28),
      }));
      if (!animate) drawSky(0, 0);
    };

    const sprites = new Map<string, HTMLCanvasElement>();
    const sprite = (rgb: string) => {
      let s = sprites.get(rgb);
      if (!s) sprites.set(rgb, (s = glowSprite(rgb)));
      return s;
    };

    const shells: Shell[] = [];
    const stars: Star[] = [];
    const flashes: Flash[] = [];
    const smoke: Smoke[] = [];

    function drawSky(now: number, dt: number) {
      const c = bg!;
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = 1;
      const night = c.createLinearGradient(0, 0, 0, horizon);
      night.addColorStop(0, "#02030A");
      night.addColorStop(0.65, "#081028");
      night.addColorStop(1, "#1B1A38");
      c.fillStyle = night;
      c.fillRect(0, 0, width, height);

      c.fillStyle = "#DCE6FF";
      for (const t of twinkles) {
        c.globalAlpha = 0.35 + 0.3 * Math.sin(now / 700 + t.p);
        c.fillRect(t.x, t.y, t.r, t.r);
      }
      c.globalAlpha = 1;

      // drifting smoke, then the sky lighting up around each burst
      for (let i = smoke.length - 1; i >= 0; i--) {
        const m = smoke[i];
        m.life -= 0.004 * dt;
        m.r += 0.25 * dt;
        m.x += 0.15 * dt;
        if (m.life <= 0) { smoke.splice(i, 1); continue; }
        c.globalAlpha = m.life * 0.07;
        c.drawImage(sprite("150,160,190"), m.x - m.r, m.y - m.r, m.r * 2, m.r * 2);
      }
      c.globalCompositeOperation = "lighter";
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.life -= 0.022 * dt;
        if (f.life <= 0) { flashes.splice(i, 1); continue; }
        c.globalAlpha = f.life * f.life * 0.3;
        c.drawImage(sprite(f.rgb), f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
      }
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";

      // water
      const water = c.createLinearGradient(0, horizon, 0, height);
      water.addColorStop(0, "#0A0F24");
      water.addColorStop(1, "#010207");
      c.fillStyle = water;
      c.fillRect(0, horizon, width, height - horizon);

      // rippled mirror image of the fireworks
      const scale = fx!.width / width;
      c.globalCompositeOperation = "lighter";
      for (let y = 0; y < height - horizon; y += 3) {
        const from = horizon - y * 2.4 - 3;
        if (from < 0) break;
        c.globalAlpha = 0.9 * (1 - y / (height - horizon));
        const wobble = Math.sin(y * 0.35 + now / 260) * (1 + y * 0.06);
        c.drawImage(fx!, 0, from * scale, fx!.width, 3 * scale, wobble, horizon + y, width, 2.6);
      }
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
      c.drawImage(shore, 0, 0, width, height);
    }

    resize();
    window.addEventListener("resize", resize);
    if (!animate) return () => window.removeEventListener("resize", resize);

    /* ---------- Sound ---------- */
    let audio: AudioContext | null = null;
    let out: AudioNode | null = null;
    let noise: AudioBuffer | null = null;
    let chimed = false;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      audio = new Ctx();
      const comp = audio.createDynamicsCompressor();
      comp.connect(audio.destination);
      out = comp;
      noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    } catch {
      // No audio support: the visuals still run
    }
    const live = () => !!audio && !mutedRef.current && audio.state === "running";

    const hiss = (type: BiquadFilterType, from: number, to: number, vol: number, delay: number, len: number) => {
      if (!live()) return;
      const t = audio!.currentTime + delay;
      const src = audio!.createBufferSource();
      const filter = audio!.createBiquadFilter();
      const gain = audio!.createGain();
      src.buffer = noise;
      filter.type = type;
      filter.frequency.setValueAtTime(from, t);
      filter.frequency.exponentialRampToValueAtTime(to, t + len);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + len);
      src.connect(filter).connect(gain).connect(out!);
      src.start(t, rand(0, 0.5));
      src.stop(t + len);
    };

    const chime = () => {
      if (chimed || !live()) return;
      chimed = true;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const t = audio!.currentTime + i * 0.12;
        const osc = audio!.createOscillator();
        const gain = audio!.createGain();
        osc.type = "triangle";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.14, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
        osc.connect(gain).connect(out!);
        osc.start(t);
        osc.stop(t + 1);
      });
    };
    // Browsers may block sound until the first tap or key press
    const unlock = () => {
      audio?.resume().then(chime).catch(() => {});
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    unlock();

    /* ---------- Fireworks ---------- */
    const timers: number[] = [];

    const launch = (xRatio = rand(0.1, 0.9), kind: Kind = pick(KINDS), depth = rand(0.6, 1.15)) => {
      if (document.hidden) return;
      const targetY = horizon * rand(0.1, 0.45);
      shells.push({
        x: width * xRatio,
        y: horizon,
        vx: rand(-0.5, 0.5),
        vy: -Math.sqrt(2 * G * (horizon - targetY)),
        targetY,
        depth,
        kind,
        rgb: kind === "willow" || kind === "palm" ? GOLD : pick(RGB),
      });
      hiss("bandpass", 500, 1800, 0.05 * depth, 0, 0.7);
    };

    const add = (star: Star) => {
      if (stars.length < MAX_STARS) stars.push(star);
    };

    const explode = (s: Shell) => {
      const size = Math.max(0.6, Math.min(1.7, Math.min(width, height) / 620)) * s.depth;
      flashes.push({ x: s.x, y: s.y, r: 340 * size, life: 1, rgb: s.rgb });
      smoke.push({ x: s.x, y: s.y, r: 60 * size, life: 1 });

      // distant shells are heard a little later and softer
      const delay = Math.max(0, 1.15 - s.depth) * 0.8;
      hiss("lowpass", 900 * s.depth, 45, 0.6 * s.depth, delay, 1.6);
      if (s.kind === "crackle" || s.kind === "willow") {
        for (let i = 0; i < 18; i++) hiss("highpass", 3000, 5000, 0.07, delay + rand(0.7, 1.7), 0.04);
      }

      const second = pick(RGB);
      const count = { peony: 150, chrysanthemum: 170, willow: 130, ring: 72, palm: 16, crackle: 110 }[s.kind];
      for (let i = 0; i < count; i++) {
        const angle =
          s.kind === "ring" || s.kind === "palm"
            ? (i / count) * Math.PI * 2 + rand(-0.04, 0.04)
            : rand(0, Math.PI * 2);
        // projecting a sphere: more stars near the rim gives a 3D shell
        let speed = Math.sqrt(1 - Math.pow(rand(-1, 1), 2)) * 7;
        if (s.kind === "ring") speed = 6;
        if (s.kind === "palm") speed = rand(5, 7);
        speed *= size * rand(0.93, 1.07);

        const star: Star = {
          x: s.x, y: s.y, px: s.x, py: s.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1, decay: rand(0.009, 0.014), rgb: s.rgb, fadeTo: null,
          width: 2 * s.depth, gravity: 0.04, drag: 0.962,
          glitter: false, crackle: false,
        };
        if (s.kind === "peony") star.fadeTo = second;
        if (s.kind === "chrysanthemum") { star.glitter = true; star.decay = rand(0.008, 0.012); }
        if (s.kind === "willow") { star.decay = rand(0.0045, 0.007); star.drag = 0.95; star.gravity = 0.038; star.glitter = true; star.width = 1.5 * s.depth; }
        if (s.kind === "palm") { star.width = 5 * s.depth; star.decay = 0.009; star.gravity = 0.07; star.glitter = true; }
        if (s.kind === "crackle") star.crackle = true;
        add(star);
      }
    };

    const volley = () => {
      for (let i = 0; i < 9; i++) {
        timers.push(window.setTimeout(() => launch(0.1 + i * 0.1, "chrysanthemum"), i * 120));
      }
      timers.push(window.setTimeout(() => {
        [0.22, 0.5, 0.78].forEach((x) => launch(x, "willow", 1.2));
      }, 1600));
    };

    // One big opening shell, a slow build, then a finale every 18 seconds
    timers.push(window.setTimeout(() => launch(0.5, "chrysanthemum", 1.3), 100));
    timers.push(window.setTimeout(() => { launch(0.22, "peony", 1); launch(0.78, "peony", 1); }, 1700));
    timers.push(window.setTimeout(volley, 4000));
    let steady = 0;
    timers.push(window.setTimeout(() => {
      steady = window.setInterval(() => {
        launch();
        if (Math.random() < 0.3) launch();
      }, 800);
    }, 6000));
    const finale = window.setInterval(volley, 18000);

    let frame = 0;
    let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.max(0, Math.min((now - last) / 16.67, 2.5));
      last = now;

      // fade the last frame: this is what leaves the long trails
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = `rgba(0,0,0,${1 - Math.pow(0.84, dt)})`;
      g.fillRect(0, 0, width, height);
      g.globalCompositeOperation = "lighter";
      g.lineCap = "round";

      for (let i = shells.length - 1; i >= 0; i--) {
        const s = shells[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += G * dt;
        g.globalAlpha = 0.9;
        g.drawImage(sprite(GOLD), s.x - 6, s.y - 6, 12, 12);
        if (Math.random() < 0.8) {
          const ex = s.x + rand(-2, 2);
          const ey = s.y + rand(4, 14);
          add({
            x: ex, y: ey, px: ex, py: ey, vx: rand(-0.3, 0.3), vy: rand(0.3, 1.2),
            life: 0.7, decay: 0.035, rgb: GOLD, fadeTo: null, width: 1,
            gravity: 0.03, drag: 0.97, glitter: true, crackle: false,
          });
        }
        if (s.y <= s.targetY || s.vy >= 0) {
          shells.splice(i, 1);
          explode(s);
        }
      }

      for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i];
        const drag = Math.pow(s.drag, dt);
        s.px = s.x;
        s.py = s.y;
        s.vx *= drag;
        s.vy = s.vy * drag + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= s.decay * dt;
        if (s.life <= 0) {
          stars.splice(i, 1);
          if (s.crackle) {
            g.globalAlpha = 1;
            g.drawImage(sprite("255,236,214"), s.x - 7, s.y - 7, 14, 14);
          }
          continue;
        }
        const rgb = s.fadeTo && s.life < 0.5 ? s.fadeTo : s.rgb;
        g.globalAlpha = Math.min(1, s.life * 1.5);
        g.strokeStyle = `rgb(${rgb})`;
        g.lineWidth = s.width * (0.4 + 0.6 * s.life);
        g.beginPath();
        g.moveTo(s.px, s.py);
        g.lineTo(s.x, s.y);
        g.stroke();
        if (s.life > 0.55) g.drawImage(sprite(rgb), s.x - 4, s.y - 4, 8, 8);
        if (s.glitter && Math.random() < 0.06) {
          g.drawImage(sprite("255,236,214"), s.x + rand(-4, 4) - 3, s.y + rand(-4, 4) - 3, 6, 6);
        }
      }
      g.globalAlpha = 1;
      drawSky(now, dt);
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
      className="mc-fade fixed inset-0 z-[9999] overflow-hidden bg-[#02030A]"
    >
      <style>{`
        @keyframes mc-fade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes mc-rise {
          from { opacity: 0; transform: translateY(22px); filter: blur(10px) }
          to { opacity: 1; transform: none; filter: blur(0) }
        }
        @keyframes mc-shine { to { background-position: -200% 0 } }
        .mc-fade { animation: mc-fade 1.4s ease both }
        .mc-rise { animation: mc-rise 1.6s cubic-bezier(.2,.7,.2,1) both }
        .mc-gold {
          background: linear-gradient(90deg, #9C6B1E 0%, #F3D48A 22%, #FFF8E1 32%, #E2B455 45%, #9C6B1E 62%, #F3D48A 82%, #9C6B1E 100%);
          background-size: 200% 100%;
          -webkit-background-clip: text; background-clip: text; color: transparent;
          animation: mc-shine 7s linear infinite;
          filter: drop-shadow(0 4px 24px rgba(243,212,138,.35));
        }
        @media (prefers-reduced-motion: reduce) { .mc-rise, .mc-gold { animation: none } }
      `}</style>

      <canvas ref={skyRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full mix-blend-screen" />

      <button
        type="button"
        onClick={() => setMuted((m) => !m)}
        aria-label={muted ? "Turn sound on" : "Turn sound off"}
        className="absolute right-4 top-4 z-10 rounded-full border border-white/20 bg-white/5 p-2.5 text-white/80 backdrop-blur-md hover:bg-white/15"
      >
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>

      {/* Scrolls on very short screens so the close button stays reachable */}
      <div className="relative flex h-full overflow-y-auto p-5 text-center">
        <div
          className="m-auto flex flex-col items-center px-8 py-10"
          style={{ background: "radial-gradient(closest-side, rgba(2,3,10,.65), rgba(2,3,10,0))" }}
        >
          <h2
            className="mc-rise font-display font-medium uppercase text-[#FFF8EC]"
            style={{ fontSize: "clamp(1.1rem, 4.2vw, 2.4rem)", letterSpacing: ".42em", paddingLeft: ".42em", animationDelay: "1.2s" }}
          >
            Happy New Year
          </h2>

          <div
            className="mc-rise font-display font-black leading-none"
            style={{ fontSize: "clamp(5.5rem, 27vw, 15rem)", animationDelay: "1.8s" }}
          >
            <span className="mc-gold">2027</span>
          </div>

          <div className="mc-rise flex flex-col items-center" style={{ animationDelay: "2.8s" }}>
            <div className="h-px w-40 bg-gradient-to-r from-transparent via-[#E2B455] to-transparent" />
            <p className="mt-4 max-w-md font-sans text-base text-[#FFF8EC] sm:text-lg">
              To everyone at the table, and all your loved ones.
            </p>
            <p className="mt-1 max-w-md font-sans text-sm text-[#FFF8EC]/70">
              {guestName ? `Cheers, ${guestName}. ` : "Cheers. "}
              May your year be bright.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                className="rounded-full border border-[#E2B455]/60 bg-white/5 px-6 py-2.5 font-sans text-xs font-semibold uppercase tracking-[.2em] text-[#F3D48A] backdrop-blur-md hover:bg-[#E2B455]/15"
              >
                Back to the table
              </button>
              {!animate && (
                <button
                  type="button"
                  onClick={() => setAnimate(true)}
                  className="rounded-full border border-white/30 px-6 py-2.5 font-sans text-xs font-semibold uppercase tracking-[.2em] text-white"
                >
                  Play fireworks
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}