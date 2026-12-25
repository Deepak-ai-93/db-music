'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Disc3 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Playlist, Track } from '@/lib/types';

interface ArtworkProps {
  src?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallbackLabel?: string;
  variant?: Track['coverVariant'];
}

const VARIANT_GRADIENTS: Record<NonNullable<Track['coverVariant']>, string> = {
  amber: 'from-[#3a2011] via-[#1c1614] to-[#0e0e0e]',
  obsidian: 'from-[#282625] via-[#191818] to-[#0e0e0e]',
  mercury: 'from-[#20272d] via-[#17191a] to-[#0e0e0e]',
  brass: 'from-[#342514] via-[#1b1714] to-[#0e0e0e]',
  eclipse: 'from-[#3d1c0c] via-[#1b1513] to-[#0e0e0e]',
  aluminum: 'from-[#2b2928] via-[#1c1b1b] to-[#111010]',
};

export function Artwork({
  src,
  alt,
  className,
  imgClassName,
  fallbackLabel,
  variant = 'amber',
}: ArtworkProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          'relative flex items-center justify-center bg-gradient-to-br overflow-hidden select-none',
          VARIANT_GRADIENTS[variant],
          className
        )}
        role="img"
        aria-label={alt}
      >
        <div className="flex flex-col items-center gap-1.5 text-primary-container/75">
          <Disc3 className="w-6 h-6" strokeWidth={1.5} />
          {fallbackLabel && (
            <span className="text-[10px] font-medium tracking-wide text-on-surface-variant px-2 truncate max-w-full">
              {fallbackLabel}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden bg-surface-container-lowest', className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 768px) 100vw, 420px"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn('object-cover', imgClassName)}
      />
    </div>
  );
}

interface PlaylistCoverProps {
  playlist: Playlist;
  tracksById: Map<string, Track>;
  className?: string;
}

export function PlaylistCover({ playlist, tracksById, className }: PlaylistCoverProps) {
  const firstFour = playlist.trackIds
    .map((id) => tracksById.get(id))
    .filter((t): t is Track => Boolean(t))
    .slice(0, 4);

  if (playlist.coverMode === 'single' && playlist.singleCoverUrl) {
    return (
      <Artwork
        src={playlist.singleCoverUrl}
        alt={`${playlist.name} playlist cover`}
        fallbackLabel={playlist.name}
        className={cn('aspect-square w-full rounded-lg', className)}
      />
    );
  }

  if (firstFour.length >= 4) {
    return (
      <div
        className={cn(
          'aspect-square w-full rounded-lg overflow-hidden grid grid-cols-2 grid-rows-2 gap-0.5 bg-surface-container-lowest',
          className
        )}
      >
        {firstFour.map((track, idx) => (
          <Artwork
            key={`${playlist.id}-${track.id}-${idx}`}
            src={track.coverUrl}
            alt={track.title}
            variant={track.coverVariant}
            className="w-full h-full"
          />
        ))}
      </div>
    );
  }

  const single = firstFour[0];
  return (
    <Artwork
      src={single?.coverUrl ?? playlist.singleCoverUrl}
      alt={`${playlist.name} playlist cover`}
      fallbackLabel={playlist.name}
      variant={single?.coverVariant ?? 'amber'}
      className={cn('aspect-square w-full rounded-lg', className)}
    />
  );
}
