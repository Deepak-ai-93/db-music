'use client';

import React, { useEffect, useState } from 'react';
import { audioEngine } from '@/lib/audio-engine';
import { cn } from '@/lib/utils';

interface EqualizerBarsProps {
  isPlaying: boolean;
  count?: number;
  className?: string;
  barClassName?: string;
}

export function EqualizerBars({
  isPlaying,
  count = 18,
  className,
  barClassName,
}: EqualizerBarsProps) {
  const [levels, setLevels] = useState<number[]>(() =>
    Array.from({ length: count }, () => 0.2)
  );

  useEffect(() => {
    if (!isPlaying) return;

    let rafId = 0;
    let lastUpdate = 0;

    const tick = (now: number) => {
      if (now - lastUpdate > 65) {
        lastUpdate = now;
        setLevels(audioEngine.getFrequencyBars(count));
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, count]);

  return (
    <div
      aria-hidden="true"
      className={cn('flex items-end justify-between gap-1 h-5', className)}
    >
      {Array.from({ length: count }).map((_, idx) => {
        const level = isPlaying ? (levels[idx] ?? 0.2) : 0.18;
        return (
          <span
            key={idx}
            className={cn(
              'flex-1 max-w-[4px] h-full rounded-full transition-transform duration-100 ease-out origin-bottom',
              idx % 3 === 0 ? 'bg-primary/80' : 'bg-primary-container',
              barClassName
            )}
            style={{
              transform: `scaleY(${Math.max(0.16, Math.min(1, level)).toFixed(2)})`,
            }}
          />
        );
      })}
    </div>
  );
}
