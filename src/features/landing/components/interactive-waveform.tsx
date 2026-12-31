"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";

interface InteractiveWaveformProps {
  colorA: string;
  colorB: string;
  frequency: number;
  temperature: number;
  topP: number;
  className?: string;
}

const BAR_COUNT = 40;

export function InteractiveWaveform({
  colorA,
  colorB,
  frequency,
  temperature,
  topP,
  className,
}: InteractiveWaveformProps) {
  const bars = useMemo(() => {
    return Array.from({ length: BAR_COUNT }, (_, i) => {
      const t = i / (BAR_COUNT - 1);
      const envelope = Math.sin(t * Math.PI);
      const waveA = Math.abs(Math.sin(t * Math.PI * (frequency + temperature * 1.4)));
      const waveB = Math.abs(Math.cos(t * Math.PI * (3.2 + topP * 2.5)));
      const height = 18 + (waveA * 0.58 + waveB * 0.42) * envelope * 78;
      return Math.round(Math.max(14, Math.min(96, height)));
    });
  }, [frequency, temperature, topP]);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-20 w-full items-center justify-between gap-0.5 overflow-hidden sm:gap-1",
        className,
      )}
    >
      {bars.map((height, i) => {
        const progress = i / (BAR_COUNT - 1);
        return (
          <span
            key={i}
            className="min-w-0.5 flex-1 rounded-full transition-all duration-300 ease-out"
            style={{
              height: `${height}%`,
              background: `linear-gradient(180deg, ${colorA}, ${colorB})`,
              opacity: 0.45 + Math.sin(progress * Math.PI) * 0.55,
            }}
          />
        );
      })}
    </div>
  );
}
