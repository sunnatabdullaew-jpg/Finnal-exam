"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  PauseIcon,
  PlayIcon,
  ResetIcon,
  TimerIcon,
  VolumeIcon,
} from "./Icons";

interface RestTimerProps {
  externalTrigger?: {
    id: number;
    seconds: number;
    label: string;
    mode: "rest" | "plank";
  } | null;
}

function playBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Ignore audio errors on restricted browsers
  }
}

export default function RestTimer({ externalTrigger }: RestTimerProps) {
  const [totalSeconds, setTotalSeconds] = useState(60);
  const [remaining, setRemaining] = useState(60);
  const [running, setRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [label, setLabel] = useState("Отдых между подходами");
  const [mode, setMode] = useState<"rest" | "plank">("rest");
  const lastTriggerIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (
      externalTrigger &&
      externalTrigger.id !== lastTriggerIdRef.current
    ) {
      lastTriggerIdRef.current = externalTrigger.id;
      const secs = Math.max(10, externalTrigger.seconds);
      setTotalSeconds(secs);
      setRemaining(secs);
      setLabel(externalTrigger.label);
      setMode(externalTrigger.mode);
      setRunning(true);
    }
  }, [externalTrigger]);

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (soundEnabled) playBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [running, soundEnabled]);

  const selectPreset = (secs: number, nextMode: "rest" | "plank" = "rest") => {
    setTotalSeconds(secs);
    setRemaining(secs);
    setMode(nextMode);
    setLabel(nextMode === "plank" ? "Таймер планки" : "Отдых между подходами");
    setRunning(true);
  };

  const progress =
    totalSeconds > 0 ? Math.max(0, Math.min(1, remaining / totalSeconds)) : 0;
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const formatted = `${mins}:${secs.toString().padStart(2, "0")}`;

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0d0d14]/95 p-4 shadow-[0_10px_40px_rgba(0,0,0,0.45)] backdrop-blur-md">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${
              mode === "plank"
                ? "bg-fuchsia-500/20 text-fuchsia-300"
                : "bg-violet-500/20 text-violet-300"
            }`}
          >
            <TimerIcon className="w-4 h-4" />
          </span>
          <div>
            <p className="text-xs font-medium text-zinc-400">Таймер</p>
            <p className="text-sm font-semibold text-white leading-tight line-clamp-1">
              {label}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSoundEnabled((s) => !s)}
          aria-label={soundEnabled ? "Выключить звук" : "Включить звук"}
          className="rounded-lg border border-white/10 bg-white/5 p-2 text-zinc-300 transition hover:bg-white/10 hover:text-white"
        >
          <VolumeIcon muted={!soundEnabled} className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-4">
        {/* Circular progress ring */}
        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
          <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
            <circle
              cx="40"
              cy="40"
              r={radius}
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="6"
              fill="transparent"
            />
            <circle
              cx="40"
              cy="40"
              r={radius}
              stroke={
                remaining === 0
                  ? "#10b981"
                  : mode === "plank"
                  ? "#d946ef"
                  : "#8b5cf6"
              }
              strokeWidth="6"
              strokeLinecap="round"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-500 ease-linear"
            />
          </svg>
          <span
            className={`absolute font-mono text-lg font-bold tracking-tight ${
              remaining === 0 ? "text-emerald-400" : "text-white"
            }`}
          >
            {formatted}
          </span>
        </div>

        {/* Controls */}
        <div className="flex flex-1 flex-col gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (remaining === 0) setRemaining(totalSeconds);
                setRunning((r) => !r);
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-500 active:scale-[0.98]"
            >
              {running ? (
                <>
                  <PauseIcon className="w-3.5 h-3.5" /> Пауза
                </>
              ) : (
                <>
                  <PlayIcon className="w-3.5 h-3.5" />{" "}
                  {remaining === 0 ? "Повторить" : "Старт"}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setRemaining(totalSeconds);
              }}
              aria-label="Сброс таймера"
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-zinc-300 transition hover:bg-white/10 hover:text-white"
            >
              <ResetIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setTotalSeconds((t) => t + 15);
                setRemaining((r) => r + 15);
              }}
              className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white"
            >
              +15с
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {[30, 45, 60, 90].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => selectPreset(sec, "rest")}
                className={`rounded-lg py-1.5 text-[11px] font-medium transition ${
                  totalSeconds === sec && mode === "rest"
                    ? "bg-violet-500/25 text-violet-200 border border-violet-500/40"
                    : "bg-white/[0.04] text-zinc-400 border border-white/5 hover:text-white hover:bg-white/[0.08]"
                }`}
              >
                {sec}с
              </button>
            ))}
          </div>
        </div>
      </div>

      {remaining === 0 && (
        <p className="mt-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3 py-1.5 text-center text-xs font-medium text-emerald-300">
          {mode === "plank"
            ? "Отлично! Подход планки выполнен!"
            : "Время отдыха вышло — можно начинать следующий подход."}
        </p>
      )}
    </div>
  );
}
